---
title: ImagePreview 圖片預覽
icon: images
component:
  layer: layer2
  group: fields
  order: 130
  vue: HkImagePreview
  rust: ImagePreview
---

# ImagePreview 圖片預覽

`HkImagePreview` 是內建三種狀態的縮圖方磚：圖片載入時是閃爍加轉圈的佔位、載入後是圖片本身、失敗時是帶 Retry 按鈕的破圖面板。有 `zoomable`（預設開）時方磚是一顆開啟原尺寸檢視的按鈕，而整個方磚只在像素真的到位之後才攜帶放大可負擔性。

- 只要縮圖可能失敗就用它——遠端 URL、使用者上傳、主題壁紙——好讓壞掉的圖片退化為誠實的面板而不是空盒子。
- 單純屬於版面的圖片（頭像、標誌）請用 [HkImage](./image.md)；在畫廊上開滿視窗檢視器，請用 [HkImageLightbox](./image-lightbox.md)。
- Vue 在方磚裡內附自己的燈箱；Rust 鏡像改為回報請求——見下方的 `[D]` 備註。

## 匯入

```tsx
import { HkImagePreview, type ImagePreviewObjectFit } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ImagePreview, ImagePreviewStatus, ImagePreviewObjectFit
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 形態是普通函式 `ImagePreview(ImagePreviewProps { … })`。在 `rsx!` 裡每個 prop 都可以省略；這裡 `src` 與 `alt` 預設空字串，因為 Rust props 必須能在無參數下建構（Vue 宣告 `src` 必填）。

`[D]` 這些狀態在 Rust 裡是受控的。Vue 把 `status` 與重試的 `attempt` 放在 refs；tairitsu 0.5.22 沒有逐實例元件狀態，所以鏡像把 `status: ImagePreviewStatus` 當 prop 接收、經由 `on_load` / `on_error` 回報圖片自己的 `load` / `error` 事件，並讓宿主翻轉它。

## 載入中、已載入與錯誤

初始狀態是 `loading`：`<img>` 已掛載但標上 `.is-pending`（淡化），而覆蓋層在樣式表所畫的骨架上顯示小轉圈。`load` 時方磚移到 `loaded`——待定類別落下，而 `zoomable` 開著時方磚變成帶 `tabindex="0"` 的 `role="button"`。`error` 時 `<img>` 整個從樹上移除，所以重試不可能是重播那個壞掉的元素：破圖字形、本地化的「Couldn’t load image」文案與一顆 ghost Retry 按鈕取代它，而 `error` emit 每次失敗觸發一次。

`ratio` 是塑造方磚的 CSS `aspect-ratio` 值（預設 `16 / 9`），`objectFit` 是 `cover`（預設）或 `contain`。`src` 變更把狀態重設為 `loading`；`zoomable` 為 false 的方磚永不成為按鈕，也永不開啟任何東西。

```hikari tsx
import { HkImagePreview } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "12px", maxWidth: "560px" };

export default () => (
  <div style={row}>
    <HkImagePreview
      src="https://picsum.photos/seed/atlas/640/360"
      alt="Atlas cover"
      ratio="16 / 9"
      onError={() => {}}
      onOpen={() => {}}
    />
    <HkImagePreview
      src="https://picsum.photos/seed/atlas/640/360"
      alt="Contained, not zoomable"
      ratio="1 / 1"
      objectFit="contain"
      zoomable={false}
    />
    <HkImagePreview src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt="One transparent pixel" ratio="4 / 3" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;grid-template-columns:repeat(3,1fr);gap:12px;max-width:560px",
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "Atlas cover".to_string(),
            status: ImagePreviewStatus::Loaded,
        }
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "Contained, not zoomable".to_string(),
            ratio: "1 / 1".to_string(),
            object_fit: ImagePreviewObjectFit::Contain,
            zoomable: false,
            status: ImagePreviewStatus::Loaded,
        }
        ImagePreview {
            src: String::new(),
            alt: "Broken source".to_string(),
            ratio: "4 / 3".to_string(),
            status: ImagePreviewStatus::Error,
        }
    }
}
```

Rust 卡片從你傳的 props 畫出：前兩個是 `Loaded`（第一個也是按鈕，第二個不是），第三個是 `Error` 並顯示完全沒有 `<img>` 的重試面板。渲染期間什麼都不抓、也沒有處理器執行——那正是讓快照確定性的原因。

## 重試，以及重新載入通道

在 Vue 裡，Retry 把狀態重設為 `loading` 並把內部 `attempt` 計數器加一；`<img>` 以 `src` 加上該計數器為 key，所以它被銷毀並重建，那會讓瀏覽器重新請求 URL，而不是重播快取的失敗。那個細節要緊：暫時性網路失敗之後重試之所以有用，只是因為元素是新的。

`[D]` tairitsu 沒有帶 key 的子節點 diff 來強迫那次重建，所以鏡像把 `attempt` 當 prop 接收，並在 URL 後附加 `hk-retry` 查詢參數——同樣的「真的再抓一次」意圖，在 DOM 裡看得見。不透明 URL（`data:`、`blob:`、裸 `#` 片段）帶不了查詢，會被原樣留下，所以 data URL 無法經由這條通道重試。`on_retry` 回報按壓；宿主把 `attempt` 加一並把 `status` 設回 `loading`。

```hikari rust
rsx! {
    div { style: "display:grid;grid-template-columns:repeat(2,1fr);gap:12px;max-width:420px",
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "First attempt".to_string(),
            status: ImagePreviewStatus::Loaded,
            attempt: 0,
        }
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "Retried".to_string(),
            status: ImagePreviewStatus::Error,
            attempt: 2,
        }
    }
}
```

第二個方磚顯示錯誤面板，而它*將會*請求的 URL 是 `src` 加 `&hk-retry=2`——錯誤狀態隱藏 `<img>`，所以參數只有在宿主把 `status` 翻回去之後才看得見。`ratio` 以原始 CSS 值傳入，而空值完全省略 style 屬性（Vue 對 `aspect-ratio: ""` 不渲染宣告）。

## 互動

點擊已載入、可縮放的方磚會開啟 Vue 內附的燈箱並發出 `open`；Enter 與 Space 從鍵盤做同樣的事，而兩者都先呼叫 `preventDefault`。下面的卡片把縮放狀態留在父層，好讓 emit 看得見：方磚本身只是請求。

```hikari tsx
import { HkImagePreview } from "@celestia-island/hikari";
import { ref } from "vue";

const opened = ref(0);

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "420px" }}>
    <HkImagePreview
      src="https://picsum.photos/seed/atlas/640/360"
      alt="Atlas cover"
      ratio="16 / 9"
      onOpen={() => { opened.value += 1; }}
      onError={() => {}}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>Opened {opened.value} time(s) — click the tile, or focus it and press Enter.</p>
  </div>
);
```

`[D]` Rust 方磚不掛載燈箱：鏡像無法擁有 Vue 放在方磚旁的 `lightboxOpen` 狀態。兩條受閘控的路徑（點擊與 Enter/Space，各自以 `zoomable && status == Loaded` 閘控）都經由 `on_open` 回報，由你的宿主以自己的 `open` 掛載 [HkImageLightbox](./image-lightbox.md)。方磚自己的外觀——游標、`role`、`tabindex`、`aria-label`、焦點環——不變。

## 無障礙

- 方磚只在真的能放大之後才成為按鈕：`loaded` 狀態且 `zoomable` 開時才有 `role="button"`、`tabindex="0"` 與來自 i18n key `hikari::imagePreview.enlarge`（「View larger」）的無障礙名稱，其他情況都沒有。Rust 鏡像從同一個閘門發出它們，所以 `zoomable: false` 的方磚不會留下角色、Tab 停靠點或名稱。
- Enter 與 Space 在方磚上明確處理，兩者都在開啟前 `preventDefault`，所以瀏覽器不會在 Space 上同時捲動。
- `alt` 是圖片的文字替代，要求有意義——方磚的名稱是「View larger」標籤，但裡面的 `<img>` 仍為輔助技術攜帶 `alt`。空 `alt` 讓圖片變成裝飾，只留下按鈕名稱。
- 狀態變更是看得見的，不是被說出來的：轉圈與錯誤面板不帶 `aria-live`，所以載入失敗只有在使用者已經在探索該方磚時才被播報。失敗要緊時請自己播報（一個輕提示或狀態行）。
- Retry 是方磚裡的真按鈕——方磚顯示錯誤狀態後即可用 Tab 到達，而那時方磚本身已不再是按鈕。

## 相關元件

- [HkImage](./image.md) —— 純圖片元素，當沒有載入或錯誤外觀要擁有時。
- [HkImageLightbox](./image-lightbox.md) —— Rust 方磚把 `on_open` 交給它的原尺寸檢視器。
- [HkFileField](./file-field.md) —— 挑出圖片預覽所要顯示之檔案的欄位。
- [HkSkeleton](./skeleton.md) —— 載入狀態背後的佔位原語。
- [HkSpinner](./spinner.md) —— 載入覆蓋層所畫的小指示。
- [HkSliderField](./slider-field.md) —— 欄位家族的活列，當預覽坐在可編輯值旁邊時。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `alt` | `String` | `""` | — |
| `ratio` | `String` | `"16 / 9"` | — |
| `zoomable` | `Boolean` | `true` | — |
| `objectFit` | `String as PropType<ImagePreviewObjectFit>` | `"cover"` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `open` | — |
| `error` | — |

### Rust

**屬性** — `ImagePreview`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `src` | `String` | `""` | Image URL (Vue: `src`, required there; empty string = unset). |
| `alt` | `String` | `""` | Alternate text (Vue default `""`). |
| `ratio` | `String` | `IMAGE_PREVIEW_DEFAULT_RATIO.to_string()` | CSS aspect-ratio value shaping the tile (Vue default `"16 / 9"`). |
| `zoomable` | `bool` | `true` | Click / Enter / Space open the enlarge affordance (Vue default true). |
| `object_fit` | `ImagePreviewObjectFit` | `ImagePreviewObjectFit::Cover` | `object-fit` for the thumbnail (Vue default `cover`). |
| `status` | `ImagePreviewStatus` | `ImagePreviewStatus::Loading` | Load state (Vue's internal `status` ref; controlled here). |
| `attempt` | `u32` | `0` | Retry counter (&#91;D&#93; reload channel): 0 requests `src` verbatim, later values append a `hk-retry` query parameter. |
| `class` | `String` | `""` | Host class appended after the `.hk-image-preview*` family. |
| `on_load` | `Option<EventHandler<()>>` | `None` | The image finished loading (the host flips `status` to loaded). |
| `on_error` | `Option<EventHandler<()>>` | `None` | The image failed (the host flips `status` to error). |
| `on_retry` | `Option<EventHandler<()>>` | `None` | Retry pressed (the host resets `status` and bumps `attempt`). |
| `on_open` | `Option<EventHandler<()>>` | `None` | The tile asked to enlarge (Vue's `open` emit; the host mounts the lightbox — see the header's &#91;D&#93;). |

<!-- api:end -->
- [HkFilePickerField](./file-picker-field.md) —— 欄位家族裡帶同樣雙面表面的手足頁。
- [HkFileBrowserDialog](./file-browser-dialog.md) —— 欄位家族裡帶同樣雙面表面的手足頁。
