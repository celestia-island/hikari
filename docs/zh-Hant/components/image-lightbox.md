---
title: ImageLightbox 圖片燈箱
icon: expand
component:
  layer: layer2
  group: dialogs
  order: 70
  vue: HkImageLightbox
  rust: ImageLightbox
---

# ImageLightbox 圖片燈箱

`HkImageLightbox` 是單一圖片的沉浸式全螢幕檢視器——縮圖點擊放大背後的表面。它是完全由標準零件組成的「特殊對話框」：[Modal](./modal.md) 框架，以 `closable: false` 開啟，承載一個圖片檢視器，加上一顆浮動關閉晶片，蓋在填滿視窗的舞台之上。

- 當使用者要求看圖片本身時用它：放大超過版面、在截圖上平移。對於屬於整個應用而不是某一項目的圖片，[Modal](./modal.md) 是更明確的宿主——它會說明圖片為何在那裡。
- 裡面的檢視器擁有攝影機；本頁只涵蓋框架、它的外觀與它的關閉契約。
- Rust 的 `ImageLightbox` 是同一個框架的元件形態，**就地**渲染——快照靜態畫出開啟狀態，而攝影機是受控的 `viewer` props 結構而不是內部狀態。

## 匯入

```tsx
import { HkImageLightbox } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ImageLightbox
use hikari_components::prelude::*; // ImageLightboxProps, ImageViewerProps, rsx!, VNode, EventHandler
```

Rust 形態是普通函式 `ImageLightbox(ImageLightboxProps { … })`。在 `rsx!` 裡每個 prop 都可以省略；`open` 預設 `false`，而關閉的燈箱什麼都不渲染。

## 開啟狀態與兩條關閉路徑

Vue 上 `modelValue` 是唯一的狀態（Rust 是 `open`）。✕ 晶片以 `false` 發出 `update:modelValue`；別的沒有。與 [Modal](./modal.md) 不同，框架以 `closable={false}` 開啟，所以遮罩與框架自己的 Escape 處理器是無作用的——在圖片周圍暗區的一次誤觸不會把檢視器丟掉。

Vue 搭配一個 `window` 層級的 `keydown` 監聽器，在 `modelValue` 為 true 期間安裝，關閉與卸載時移除。它在動作之前讀 `event.defaultPrevented`，所以已消費 Escape 的巢狀控制項保留它——與 [Modal](./modal.md) 所記載的優先序規則相同。

**[D]** Rust 形態完全沒有頁面全域監聽器：平台層只暴露元素作用域的監聽器，也沒有卸載鉤子可收回視窗層級的那一個。所以 `on_close` 只承載 ✕，而 Rust 宿主從自己的表面處理 Escape。

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";

export default () => (
  <HkImageLightbox
    modelValue
    src="/media/screenshot-wide.svg"
    alt="Settings panel with the theme picker open"
    onUpdate:modelValue={() => {}}
  />
);
```

```hikari rust
rsx! {
    ImageLightbox {
        open: true,
        src: "/media/screenshot-wide.svg".to_string(),
        alt: "Settings panel with the theme picker open".to_string(),
    }
}
```

兩張卡片都靜態畫出開啟的框架：快照從不執行關閉路徑，所以 ✕ 晶片只在那裡被畫出。在 TSX 卡片裡，快照渲染期間沒有任何東西回應按壓——把 `onUpdate:modelValue` 接到 `ref`（見互動範例），晶片與 Escape 就都能關掉它。

## 框架：寬度、沉浸式版面與關閉晶片

框架是 [Modal](./modal.md)，帶 `contentClass="hk-image-lightbox"`（Rust：`content_class`）、`width="min(96vw, 80rem)"`、沒有標題列，而 `surfaceTitle` 設為本地化的「Image viewer」——沒有標題列的表面仍需要無障礙名稱。樣式表把對話框的內容體鏈攤平成純 flex，好讓舞台填滿視窗，而舞台類別 `hk-image-lightbox-stage` 承載檢視器與關閉晶片。

晶片同時帶兩組類別：共用的 `.hk-window-close` 外觀與燈箱自己的定位／墨色類別 `hk-image-lightbox-close`。它的墨色來自 [IconButton](./icon-button.md)（32px、ghost）；字形是 16px 的 `close`。沒有 ✕ 在（缺席的）頁首裡，因為對話框不可關閉。

**[D]** Rust 形態不接受 `class` 接縫：沉浸式外觀類別必須搭在對話框框架上，而 Vue 也硬寫了它，所以重新設定樣式要走樣式表自己的變數或巢狀的 `viewer` props，永不走宿主類別。

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";

export default () => (
  <HkImageLightbox
    modelValue
    src="/media/chart-quarterly.svg"
    alt="Quarterly revenue by region"
    onUpdate:modelValue={() => {}}
  />
);
```

```hikari rust
rsx! {
    ImageLightbox {
        open: true,
        src: "/media/chart-quarterly.svg".to_string(),
        alt: "Quarterly revenue by region".to_string(),
    }
}
```

兩張卡片的框架完全相同——全螢幕暗色舞台，圖片貼合，關閉晶片浮在頂部行尾角落附近。它在裡面做什麼是下一節的事。

## 框架底下的檢視器，以及攝影機歸誰

Vue 硬寫 `<HImageViewer src alt />` 並讓檢視器擁有自己的攝影機：縮放、平移與載入狀態都住在裡面。Rust 鏡像做不到——這個版本的元件沒有逐實例狀態——所以 `ImageViewerProps` 以**受控 prop** 傳遞。`ImageLightboxProps.viewer` 帶攝影機（`scale`、偏移、拖曳旗標）、載入旗標與手勢透傳；燈箱掛載檢視器時在其上注入自己的 `src` / `alt`，所以即使巢狀結構仍持有過期路徑，燈箱仍是唯一的圖片來源。

那也意味著鏡像無法自己重新載入圖片：`viewer.loading` 預設 `true`（Vue 的預載狀態），而想讓轉圈消失的宿主寫 `viewer: ImageViewerProps { loading: false, ..Default::default() }`。快照顯示 props 所描述的狀態——上面第一張卡片是預載，下面那張是已載入、已縮放的圖片。

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Open viewer</button>
    <HkImageLightbox
      modelValue={open.value}
      src="/media/floor-plan.svg"
      alt="Floor plan of the second storey"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    ImageLightbox {
        open: true,
        src: "/media/floor-plan.svg".to_string(),
        alt: "Floor plan of the second storey".to_string(),
        viewer: ImageViewerProps {
            loading: false,
            ..Default::default()
        },
    }
}
```

TSX 卡片開真正的檢視器（按「Open viewer」，然後 ✕ 或 Escape 關閉它）；它的檢視器自己載入圖片並擁有縮放。Rust 卡片以已載入狀態宣告同一框架，並把攝影機留在靜止貼合——檢視器自己的 prop 表面（攝影機、偏移、載入旗標）記載於 `packages/components/src/display/image_viewer.rs`。

## 互動

互動範例把開啟旗標放在 `ref` 裡；`update:modelValue` 是元件唯一的對外通道，所以圖片是否在畫面上永遠由宿主決定。這張卡片的 Rust 一側是上面的宣告式形狀：快照不執行任何處理器。

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const open = ref(false);
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { open.value = true; }}>Enlarge</button>
    <span>Click the ✕ or press Escape to return.</span>
    <HkImageLightbox
      modelValue={open.value}
      src="/media/poster.svg"
      alt="Launch poster"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `alt` | `String` | `""` | — |
| `modelValue` | `Boolean` | — | ✓ |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `boolean` |

### Rust

**屬性** — `ImageLightbox`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `src` | `String` | `""` | Image URL (Vue: `src`, required there; empty string = unset). |
| `alt` | `String` | `""` | Alternate text (Vue default `""`). |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `viewer` | `ImageViewerProps` | `Default::default()` | The bundled viewer's props (camera, load flags, gesture pass-throughs). |
| `on_close` | `Option<EventHandler<()>>` | `None` | The user asked to close (✕). |

<!-- api:end -->

## 無障礙

- 框架是 `role="dialog"` 且 `aria-modal="true"`，它的 `aria-label` 是本地化的「Image viewer」（Vue 是 `surfaceTitle`，Rust 是同一個字串）——燈箱沒有可見標題，所以那個標籤是唯一的名稱。
- 關閉晶片是帶 `aria-label`「Close」（本地化）的真按鈕。它是框架內唯一可用鍵盤到達的動詞；[IconButton](./icon-button.md) 給它焦點環。
- 遮罩依構造就是無作用的：`closable={false}` 時它不是關閉路徑，所以在圖片周圍的指標輕觸對鍵盤與指標使用者都是空操作。
- Tab 焦點在開啟時移進框架、關閉時回到開啟者——那是 [Modal](./modal.md) 的焦點陷阱，不是這個元件自己的程式碼。在 Rust 裡沒有陷阱也沒有焦點管理：宿主放置焦點並還原它。
- `alt` 在 Vue 是必填，在 Rust 預設 `""`。請傳明眼讀者會從圖片得到的句子；空 `alt` 只對純裝飾圖片是對的——而直接從縮圖開啟的燈箱通常有縮圖自己的 alt 文字可重用。

## 相關元件

- [Modal](./modal.md) —— 這個表面所建於其上的框架，帶焦點陷阱與 z 帶。
- [Image](./image.md) —— 行內圖片，也是檢視器自己 props 的入口。
- [IconButton](./icon-button.md) —— 關閉晶片的外觀與墨色。
- [Drawer](./drawer.md) —— 檢視器不該蓋住頁面時的邊緣停靠替代方案。
