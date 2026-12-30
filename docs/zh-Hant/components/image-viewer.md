---
title: 圖片查看器
icon: scan-eye
component:
  layer: layer3
  group: media-viewer
  order: 630
  vue: HkImageViewer
  rust: ImageViewer
---

# ImageViewer 圖片查看器

- 總覽與縮放外觀是 [Minimap](./minimap.md)，在圖片載入後立刻掛在 canvas 下——檢視停在貼合時總覽地圖也在，縮放條上有隱藏按鈕，折疊後的卡片縮成一個小地圖按鈕；
- 攝影機模型本身（貼合、縮放下限、平移夾限、游標）是兩側共用的契約，而 Rust 鏡像把它匯出成純函式；
- [HkImageLightbox](./image-lightbox.md) 為滿視窗的情況承載這個檢視器，而 [HkImagePreview](./image-preview.md) 是開啟其中一個的方磚。

- 當像素要緊、而容器比圖片小時用它：截圖、掃描、圖解、需要檢視的照片。
- 單純屬於版面的圖片，`<img>` 才是正確元素；檢視器靠縮放與平移掙得它的位置。
- 啟動一個檢視器是有成本的：量測、手勢、一個小地圖。縮圖格不該每格掛一個。

## 匯入

```tsx
import { HkImageViewer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ImageViewer, image_viewer_fit_scale, image_viewer_center_pan
use hikari_components::prelude::*; // ImageViewerProps, rsx!, VNode
```

Vue 要求 `src`；`alt` 預設 `""`。Rust 形態是普通函式 `ImageViewer(ImageViewerProps { … })`，而且——與大多數鏡像不同——它把整個攝影機當 props 取，因為它不擁有狀態。

## 攝影機：貼合、縮放與平移

`fit = min(1, cw / iw, ch / ih)`——絕不放大——既是靜止縮放也是縮放下限；`MAX_ZOOM`（8）是上限。平移被夾限，好讓比視窗區大的已繪圖片永不露出空隙（它可以在 `viewport - drawn` 與 `0` 之間移動），而貼得下的則置中。靜止狀態就是那個置中的貼合，而初始貼合／置中放置從不動畫：在每次載入驅動的定位提交之前，transform 滑行保持解除上膛。

Vue 自己的手勢：滾輪以游標為中心縮放，雙擊在貼合與 `min(MAX_ZOOM, fit * 3)` 之間跳，拖曳平移，而雙指觸控捏合以中點為中心縮放。它們全都寫同三個攝影機數字。

```hikari tsx
import { HkImageViewer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "520px" };

export default () => (
  <div style={column}>
    <div style={{ width: "520px", height: "320px" }}>
      <HkImageViewer src="https://example.com/screenshot.png" alt="Build dashboard" />
    </div>
    <div style={{ width: "260px", height: "160px" }}>
      <HkImageViewer src="https://example.com/scan.png" alt="Scanned page" />
    </div>
  </div>
);
```

```hikari rust
let fit = image_viewer_fit_scale(1600.0, 900.0, 520.0, 320.0, 0);
rsx! {
    div { style: "display:grid;gap:24px;width:520px",
        ImageViewer {
            src: "https://example.com/screenshot.png".to_string(),
            alt: "Build dashboard".to_string(),
            content_width: 1600.0,
            content_height: 900.0,
            viewport_width: 520.0,
            viewport_height: 320.0,
            loading: false,
            style: "width:520px;height:320px".to_string(),
        }
        ImageViewer {
            src: "https://example.com/scan.png".to_string(),
            alt: "Scanned page".to_string(),
            content_width: 1600.0,
            content_height: 900.0,
            viewport_width: 260.0,
            viewport_height: 160.0,
            loading: false,
            style: "width:260px;height:160px".to_string(),
        }
    }
}
```

`[D]` 鏡像把攝影機當 props 取，因為它不擁有狀態：`scale` 是 `Option<f64>`，`None`（預設）表示「Vue 的靜止攝影機」——貼合縮放——而 `Some(zoom)` 是明確請求，在渲染時夾限進 `[fit, 8]`。`loading` 是 Vue 的 `loaded` **反相**，因為 Rust prop 無法在不對首次渲染說謊的情況下預設 `true`：`loading: true`（預設）就是 Vue 的初始狀態。視窗區與內容盒也是 props——Vue 量 `clientWidth` 與 `naturalWidth`，那在該宿主裡元件做不到——而任一邊為零表示「未知」，回落到 `fit = 1` 與未夾限的平移。

## 載入、游標與旋轉

`<img>` 立即掛載並帶 `.is-loading` 直到它自己的 `load` 觸發；期間轉圈蓋在上面。圖片區的行內游標是推導的，不是手工設樣式：貼合時 `zoom-in`、縮放後 `grab`、拖曳中 `grabbing`。`alt` 文字原樣轉發，所以在畫廊上的檢視器讓每一幀有自己的描述。

```hikari tsx
import { HkImageViewer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "400px", height: "300px" };

export default () => (
  <div style={frame}>
    <HkImageViewer src="https://example.com/diagram.svg" alt="Deployment topology" />
  </div>
);
```

```hikari rust
let fit = image_viewer_fit_scale(2400.0, 1200.0, 400.0, 300.0, 0);
let zoomed = image_viewer_clamp_scale(fit * 2.0, fit);
let (pan_x, pan_y) = image_viewer_clamp_pan(
    2400.0 * zoomed,
    1200.0 * zoomed,
    400.0,
    300.0,
    0.0,
    0.0,
);
rsx! {
    ImageViewer {
        src: "https://example.com/diagram.svg".to_string(),
        alt: "Deployment topology".to_string(),
        content_width: 2400.0,
        content_height: 1200.0,
        viewport_width: 400.0,
        viewport_height: 300.0,
        scale: Some(zoomed),
        offset_x: pan_x,
        offset_y: pan_y,
        loading: false,
        style: "width:400px;height:300px".to_string(),
    }
}
```

Rust 那一對以 `setZoom` + `clampPan` 的方式計算攝影機，所以框架顯示錨在夾限角落的 2 倍檢視，而不是任意偏移。`rotation_turns` 是 Rust 側擴充：`0`（預設）逐位元產生 Vue 的 transform 字串，而非零的四分之一圈會旋轉已繪圖片**以及**貼合／平移盒，那正是帶 EXIF 標記的照片或方向切換所需的。Vue 沒有旋轉 prop。

## 宿主控制項與小地圖

在 Vue 裡檢視器在圖片載入後立刻在 canvas 下渲染 [Minimap](./minimap.md)，並把攝影機與內容邊界餵給它。整個工作階段卡片都保持完整——貼合時總覽地圖也在，此時虛線視窗區矩形只是蓋住整張縮圖而已（使用者指示 2026-12-30，取代先前貼合時只留工具列的形態：使用者要的是導覽器常駐，而非預設折疊）——而且它是 `collapsible` 的：縮放條的行尾端席位把它隱藏，折疊態就是把它喚回的小地圖按鈕。檢視器傳給小地圖的是 `overpan={0}`：圖片導覽器從不需要圖片之外的空間——平移被夾在圖片之內，視窗區矩形離不開它——而沒有歷史上那半個內容的過平移，縮圖會填滿 200×110 的卡片，而不是只占四分之一。

Rust 鏡像自己不組合小地圖——那套接線是 Vue 的，而且它用無狀態元件取不到的即時量測讀取容器——所以它改為暴露 `controls` 插槽：宿主在同一位置掛載它想要的任何導覽器。宿主所需的攝影機數學已匯出——`image_viewer_wheel_scale`、`image_viewer_anchor_pan`、`image_viewer_double_click_target`、`image_viewer_transform`——所以宿主可以實作手勢並把數字交回。

```hikari tsx
import { HkImageViewer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px", height: "360px" };

export default () => (
  <div style={frame}>
    <HkImageViewer src="https://example.com/blueprint.png" alt="Floor plan" />
  </div>
);
```

```hikari rust
rsx! {
    ImageViewer {
        src: "https://example.com/blueprint.png".to_string(),
        alt: "Floor plan".to_string(),
        content_width: 1920.0,
        content_height: 1080.0,
        viewport_width: 520.0,
        viewport_height: 360.0,
        loading: false,
        style: "width:520px;height:360px".to_string(),
        controls: Some(rsx! {
            Minimap {
                zoom_percent: 100.0,
                toolbar_only: true,
                show_reset: true,
            }
        }),
    }
}
```

Rust 那一對把 **[Minimap](./minimap.md)** 鏡像掛進 `controls` 插槽——那是唯一有 Rust 對應件的導覽器——那正是宿主重現 Vue 組合會做的事。`[D]` 指標處理有一處值得知道的差異：鏡像綁真的 `pointerdown` / `pointermove` / `pointerup` / `pointercancel` 鏈並轉發具型別事件，但在 canvas **外面**的釋放在那裡沒有 `pointerup`（元件側沒有捕獲），所以它從第一個回報 `buttons == 0` 的 `pointermove` 復原——而且只在宿主保持 `dragging: true` 時，那正是讓那次復原可行的契約。

**快照限制。** Rust 圍欄渲染交給它的靜止攝影機：`<img>` 以其 transform 與游標存在，`loading: false` 之後轉圈消失，而快照裡永不執行任何手勢處理器。

## 覆蓋層：在影像空間裡作畫

`overlay` 槽是宿主**用圖片自身的像素座標**作畫的地方——選區控制點、筆畫、標記——不必重新實作相機。它的包裝層乘載與 `<img>` **同一條**變換（同一個計算出來的字串：同樣的平移、縮放與已武裝的滑動），所以槽裡畫的一切都跟著它所標註的像素穿越每一個手勢。槽收到 `{ width, height, zoom }`：自然尺寸是座標系，`zoom` 是相機縮放——把介面元素按 `1 / zoom` 定尺寸，控制點和筆畫在螢幕上就保持恆定。

```hikari tsx
import { HkImageViewer, type HkImageViewerOverlaySlotProps } from "@celestia-island/hikari";

// A frame drawn around a region of interest, in image pixels.
export default () => (
  <HkImageViewer src="https://example.com/scan.png" alt="Scanned page">
    {{ overlay: ({ width, height }: HkImageViewerOverlaySlotProps) => (
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%" style="display: block">
        <rect x={120} y={80} width={300} height={200} fill="none" stroke="#e11d48" stroke-width={4} />
      </svg>
    ) }}
  </HkImageViewer>
);
```

指標契約：包裝層**對指標透明**。未繪製區域上的指標落到圖片上，照舊平移；槽內容用 `pointer-events: auto` 選入，而落在選入內容上的指標**從不平移檢視器、也從不被它捕獲**（除非內容把區域交還回去——見下文）——那個手勢歸消費者——同時滾輪縮放、雙擊縮放與雙指捏合在任何位置都照常可用（正在描繪的消費者會看到第二個 `pointerdown`，可自行取消筆畫）。覆蓋層只在圖片載入完成後掛載（沒有尺寸的座標系無從談起），並在 `src` 變化時隨之卸下，直到新圖片解析完成。

 包裝層在**捕獲階段**追蹤選入的指標，所以消費者可以在自己的內容上停止傳播——被吞掉的 `pointerup` 不會留下幽靈手指——而消費者自己取得並釋放的捕獲歸它自己：檢視器從不 retire 它沒有捕獲的指標。槽在每次相機渲染時被重新呼叫（每個平移 / 縮放幀都傳入新的 props），所以請把繪製狀態放在子元件或槽之外，不要放在槽閉包裡；取消筆畫的消費者要監聽的第二個 `pointerdown` 從檢視器容器及以上都可見，手指落在消費者自己的元素上時該元素也可見；不在事件路徑上的元素（沒被命中的槽內容）看不到。

選入的內容也可以把一塊區域**交還**給檢視器：帶 `data-hk-viewer-pan` 的元素（或直到包裝層為止的某個祖先）。落在那裡的指標會平移並被捕獲，與落在圖片上一模一樣——手會抓住它——同時消費者仍然看得到冒泡的按壓（可以藉它取消選取）。包裝層戴著圖片自己的游標（貼合時 `zoom-in`、縮放後 `grab`、平移中 `grabbing`），所以讓游標繼承的槽內容讀起來就是同一塊表面；[ImageAnnotator](./image-annotator.md) 的 `select` 工具就是這樣標出自己的空白區。

`[D]` 覆蓋層僅 Vue 有：Rust 鏡像尚無對應的槽——鏡像的 `controls` 面是小地圖的席位，不是繪圖層。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `alt` | `String` | `""` | — |

### Rust

**屬性** — `ImageViewer`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `src` | `String` | `""` | Image URL (Vue: `src`, required there; Rust props must be `Default`-constructible, so an empty string is the "unset" value). |
| `alt` | `String` | `""` | Alternate text (Vue default `""`). |
| `scale` | `Option<f64>` | `None` | Camera zoom (Vue's `zoom`). |
| `offset_x` | `f64` | `0.0` | Camera pan X in container px (Vue's `panX`), clamped at render time. |
| `offset_y` | `f64` | `0.0` | Camera pan Y in container px (Vue's `panY`), clamped at render time. |
| `rotation_turns` | `u8` | `0` | Quarter turns of host-side rotation (&#91;D&#93; extension; `0` = Vue). |
| `loading` | `bool` | `true` | Vue's `!loaded`: render the spinner, fade the image in and report "not zoomed" while the load is pending. |
| `animatable` | `bool` | `false` | Vue's `.is-animatable`: arm the transform glide (see the header &#91;D&#93;). |
| `dragging` | `bool` | `false` | Vue's `dragging` flag. |
| `content_width` | `f64` | `0.0` | Natural image width in px (Vue: `naturalWidth`). |
| `content_height` | `f64` | `0.0` | Natural image height in px (Vue: `naturalHeight`). |
| `viewport_width` | `f64` | `0.0` | Container width in px (Vue: `clientWidth`). |
| `viewport_height` | `f64` | `0.0` | Container height in px (Vue: `clientHeight`). |
| `class` | `String` | `""` | Host class appended after `hk-image-viewer`. |
| `style` | `String` | `""` | Host style attribute (Vue attribute fallthrough; omitted when empty). |
| `controls` | `Option<Element>` | `None` | Host control surface (&#91;D&#93; stand-in for Vue's `HkMinimap`), rendered inside the canvas once the load has settled. |
| `on_load` | `Option<EventHandler<()>>` | `None` | The image finished loading (Vue's `load` handler) — the host flips `loading` from here. |
| `on_error` | `Option<EventHandler<()>>` | `None` | The image failed (Vue surfaces no error UI; see the header). |
| `on_wheel` | `Option<EventHandler<WheelEvent>>` | `None` | Wheel pass-through (Vue: `passive:false` + `preventDefault` + zoom). |
| `on_pointer_down` | `Option<EventHandler<PointerEvent>>` | `None` | Pointerdown pass-through (Vue: registers the pointer + captures it). |
| `on_pointer_move` | `Option<EventHandler<PointerEvent>>` | `None` | Pointermove pass-through (Vue: panned / pinch frames). |
| `on_pointer_up` | `Option<EventHandler<PointerEvent>>` | `None` | Pointerup pass-through (Vue: retires the pointer). |
| `on_pointer_cancel` | `Option<EventHandler<PointerEvent>>` | `None` | Pointercancel pass-through (Vue: retires the pointer). |
| `on_lost_pointer_capture` | `Option<EventHandler<PointerEvent>>` | `None` | Capture-loss pass-through. |
| `on_double_click` | `Option<EventHandler<MouseEvent>>` | `None` | Double-click pass-through (Vue: `setZoom` to `image_viewer_double_click_target`, anchored at the pointer). |

<!-- api:end -->

## 無障礙

- `<img>` 原樣攜帶 `alt`，所以檢視器的無障礙內容正是宿主所寫的描述——空 `alt` 讓它變成裝飾，那在已經在別處命名該圖片的燈箱裡是正確的選擇。
- canvas 不可聚焦，而手勢是指標驅動的：鍵盤使用者無法平移或縮放它。小地圖的按鈕（[Minimap](./minimap.md)）是可用鍵盤到達的縮放路徑，而需要鍵盤平移的宿主必須自己加控制項。
- 載入轉圈沒有文字標籤；圖片在還沒有像素時被播報是誠實的狀態，而錯誤也不會被渲染成獨立表面——`error` 處理器回報失敗，由宿主決定顯示什麼。
- 推導出的游標只是視覺可負擔性——它永不成為任何東西的無障礙名稱——所以手勢不會改變螢幕閱讀器讀到的東西。
- 縮放以視覺與小地圖的百分比讀數表達；canvas 本身沒有 `aria-valuenow`，所以螢幕閱讀器使用者從導覽器的標籤得知縮放級，而不是從圖片。

## 相關元件

- [Minimap](./minimap.md) —— 這個檢視器掛在 canvas 下的總覽與縮放外觀，也是 Rust 宿主能自己插槽的唯一導覽器。
