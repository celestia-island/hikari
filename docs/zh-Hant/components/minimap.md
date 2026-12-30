---
title: 小地圖
icon: map
component:
  layer: layer3
  group: media-viewer
  order: 632
  vue: HkMinimap
  rust: Minimap
  parent: image-viewer
---

# Minimap 小地圖

- 在 [ImageViewer](./image-viewer.md) 裡它是整個工作階段的 canvas 下方導覽器，並帶 `collapsible` 供使用者隱藏；檢視器不再在貼合時退回只有工具列的形態（使用者指示 2026-12-30），只有工具列的形態如今是宿主的明確選用。
- 用自己的攝影機模型把它單獨掛在任何表面之上——canvas、3D 場景、畫板——餵 `zoom` / `panX` / `panY` 並處理 `zoomTo` / `reset` / `panDelta`。
- 沒有 `imageSrc`、沒有框、也沒有 `toolbarOnly` 時它什麼都不渲染；沒有話可說的地圖不畫出來。

## 匯入

```tsx
import { HkMinimap, type MinimapBox, type MinimapRect } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Minimap, MinimapBox, MinimapRect, MinimapPoint
use hikari_components::prelude::*; // MinimapProps, MinimapZoomRequest, rsx!, VNode
```

Rust 形態是普通函式 `Minimap(MinimapProps { … })`。在 Vue 裡框的型別是 `{ id, bounds: { x, y, w, h }, color }`；在 Rust 裡同樣的形狀是 `MinimapBox { id, bounds: MinimapRect, … }`，而中心點是 `Option<MinimapPoint>`。`content_bounds` 與縮放治理都帶預設值，所以空的元件區塊仍渲染可用的工具列。

## 地圖、框與視窗區矩形

畫出的地圖是固定 200×110 的 viewBox。它顯示的世界矩形是內容在每個軸上被 `max(content * 0.5, viewport * 0.3)` 的過平移撐開後、以 `min(sx, sy)` 貼合並在較短的軸上置中——那個過平移就是讓視窗區矩形能走到內容邊緣之外而不離開地圖的東西。`overpan` 就是這個外擴量，以內容尺寸的比例表示：預設 `0.5`，`0` 則只顯示內容本身，這正是圖片導覽器想要的（它的視窗區矩形離不開圖片，於是圖片會填滿卡片而不是只占四分之一）；視窗區下限隨該比例縮放——視窗區的 60% 乘以 `overpan`，預設時為 30%。每個框是它自己顏色、28% 不透明度的圓角矩形；中心點是帶陰影的小實心圓；視窗區是 85% 不透明度的虛線、不填充矩形，由攝影機推導（`left = -panX / zoom`，然後投影）。

```hikari tsx
import { HkMinimap } from "@celestia-island/hikari";

export default () => (
  <HkMinimap
    boxes={[{ id: "floor", bounds: { x: 0, y: 0, w: 400, h: 300 }, color: "#4f7cff" }]}
    hubPos={{ x: 120, y: 120 }}
    zoom={2}
    panX={-100}
    panY={-60}
    viewportWidth={800}
    viewportHeight={600}
    contentBounds={{ x: 0, y: 0, w: 1200, h: 800 }}
    zoomPercent={200}
    showReset
    collapsible
  />
);
```

```hikari rust
rsx! {
    Minimap {
        boxes: vec![MinimapBox {
            id: "floor".to_string(),
            bounds: MinimapRect { x: 0.0, y: 0.0, w: 400.0, h: 300.0 },
            color: "#4f7cff".to_string(),
        }],
        hub_pos: Some(MinimapPoint { x: 120.0, y: 120.0 }),
        zoom: 2.0,
        pan_x: -100.0,
        pan_y: -60.0,
        viewport_width: 800.0,
        viewport_height: 600.0,
        content_bounds: MinimapRect { x: 0.0, y: 0.0, w: 1200.0, h: 800.0 },
        zoom_percent: 200.0,
        show_reset: true,
    }
}
```

`[D]` Rust 地圖是經由 `display: contents` 宿主上 `dangerous_inner_html` 渲染的單一受信任標記字串，因為宿主堆疊在 HTML 命名空間裡建元素，而 `rsx!` 的 `svg { … }` 子節點永不畫出來。進入那份標記的每個消費者字串（`color`、`imageSrc`）都做屬性轉義，而數字由同一個輔助項格式化，它讓百分比標籤保留 `100` 而不是 Rust 的 `100.0`。

## 圖片背景，以及只有工具列的形態

`imageSrc` 把地圖變成圖片導覽器：圖片填滿它的 `imageBounds`（回落到 `contentBounds`），而框畫在它上面。那是檢視器所用的形狀，也正是為什麼一旦設了 `imageSrc`，即使沒有框地圖也會渲染：圖片本身就是內容。

`toolbarOnly` 丟掉地圖並保留縮放條。它存在的情況只有一種：視窗區矩形在靜止時毫無資訊、卻仍欠使用者縮放控制的宿主。檢視器過去會在貼合縮放時選用它；自 2026-12-30 起它改為讓整張卡片常駐並保持 `collapsible`，所以這個形態成了宿主的明確選擇。

```hikari tsx
import { HkMinimap } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "24px", width: "520px" }}>
    <HkMinimap
      imageSrc="https://example.com/floor-plan.png"
      imageBounds={{ x: 0, y: 0, w: 1920, h: 1080 }}
      zoom={1.5}
      panX={-200}
      panY={-120}
      viewportWidth={520}
      viewportHeight={360}
      contentBounds={{ x: 0, y: 0, w: 1920, h: 1080 }}
      zoomPercent={150}
      minZoomPercent={30}
      maxZoomPercent={800}
      showReset
    />
    <HkMinimap toolbarOnly zoomPercent={100} minZoomPercent={30} maxZoomPercent={800} showReset />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:520px",
        Minimap {
            image_src: Some("https://example.com/floor-plan.png".to_string()),
            image_bounds: Some(MinimapRect { x: 0.0, y: 0.0, w: 1920.0, h: 1080.0 }),
            zoom: 1.5,
            pan_x: -200.0,
            pan_y: -120.0,
            viewport_width: 520.0,
            viewport_height: 360.0,
            content_bounds: MinimapRect { x: 0.0, y: 0.0, w: 1920.0, h: 1080.0 },
            zoom_percent: 150.0,
            min_zoom_percent: 30.0,
            max_zoom_percent: 800.0,
            show_reset: true,
        }
        Minimap {
            toolbar_only: true,
            zoom_percent: 100.0,
            min_zoom_percent: 30.0,
            max_zoom_percent: 800.0,
            show_reset: true,
        }
    }
}
```

上面的治理是 30%–800% 攝影機，那是 `MAX_ZOOM` 為 8、貼合尺度很小的檢視器所需的：預設範圍是 50%–200% 攝影機、5% 階，而有更寬原生範圍的宿主覆寫三者。

## 縮放條與它的滑桿

條上分三個席位：重設按鈕（prop 允許時）在最左端，± 縮放對分列置中的百分比標籤兩側、構成一組，折疊按鈕（prop 允許時）在最右端。`zoomStepPercent` 步進按鈕，夾限進 `[minZoomPercent, maxZoomPercent]`；按鈕在範圍端經由 `canZoomIn` / `canZoomOut` 停用自己，那是宿主在攝影機地板是動態時所算的。

標籤是從條往上開啟滑桿彈出的按鈕。`zoomTo` 帶 `source`：`"step"` 給 ± 按鈕，一個**相對**的一階請求，消費者可以方向性地套用；`"slider"` 給彈出，一個**絕對**目標，消費者必須落上、永不推過。滑桿本身只由 min/max 界定——閘控按鈕的端點刻意不閘控它，所以地板是動態的宿主在自己 `zoomTo` 處理器裡夾限。

```hikari tsx
import { HkMinimap } from "@celestia-island/hikari";
import { ref } from "vue";

const zoom = ref(100);
const log = ref("—");

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "320px" }}>
    <HkMinimap
      toolbarOnly
      zoomPercent={zoom.value}
      zoomStepPercent={10}
      minZoomPercent={50}
      maxZoomPercent={200}
      showReset
      onZoomTo={(percent: number, source?: "slider" | "step") => {
        zoom.value = percent;
        log.value = `${source ?? "slider"} → ${percent}%`;
      }}
      onReset={() => { zoom.value = 100; log.value = "reset"; }}
    />
    <p style={{ margin: 0, fontSize: "13px" }}>{log.value}</p>
  </div>
);
```

```hikari rust
rsx! {
    Minimap {
        toolbar_only: true,
        zoom_percent: 110.0,
        zoom_step_percent: 10.0,
        min_zoom_percent: 50.0,
        max_zoom_percent: 200.0,
        show_reset: true,
        on_zoom_to: Some(event_handler(move |request: MinimapZoomRequest| {
            let _ = (request.percent, request.source);
        })),
        on_reset: Some(event_handler(move |_event: MouseEvent| {})),
        on_collapsed_change: Some(event_handler(move |_collapsed: bool| {})),
    }
}
```

`[D]` Vue 發出 `zoomTo(percent, source)`；鏡像把兩者折成一個 `MinimapZoomRequest { percent, source }`，一個 `MinimapZoomSource::{Step, Slider}`。滑桿彈出在 Rust 是**受控**的（`slider_open` + `on_slider_open_change`），因為 crate 沒有文件層級監聽器接縫：Vue 在彈出開著時於 `document` 上安裝捕獲階段的 `pointerdown` / `keydown` 監聽器、標籤切換它、而真的地圖拖曳關閉它——鏡像保留切換與拖曳關閉，但把 Escape 與外部點擊留給宿主。

折疊在 Rust 一側也受控：Vue 的 `collapsed` 在不受控形態是 `undefined`（元件擁有旗標），而鏡像把 `collapsed` 當 prop 接收並在 `on_collapsed_change` 上回報意圖。折疊也像 Vue 一樣關閉彈出。

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:320px",
        Minimap {
            boxes: vec![MinimapBox {
                id: "layer".to_string(),
                bounds: MinimapRect { x: 0.0, y: 0.0, w: 400.0, h: 300.0 },
                color: "#4f7cff".to_string(),
            }],
            collapsible: true,
            slider_open: true,
            zoom_percent: 125.0,
            min_zoom_percent: 50.0,
            max_zoom_percent: 200.0,
        }
        Minimap { collapsible: true, collapsed: true }
    }
}
```

上面第二張地圖是折疊的可負擔性：一顆小的半透明地圖圖示按鈕坐在卡片原本的位置，它的按壓在 `on_collapsed_change` 上回報 `false`，好讓宿主再展開它。

**快照限制。** Rust 圍欄為交給它的狀態渲染靜止外觀——地圖、條，以及 `slider_open` 設著時的彈出——而沒有處理器執行，所以快照永不展示進行中的拖曳或宿主為回應按壓而開啟的彈出。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `boxes` | `Array as PropType<MinimapBox[]>` | `() => []` | — |
| `hubPos` | <code>Object as PropType&lt;{ x: number; y: number } &#124; null&gt;</code> | `null` | — |
| `imageSrc` | `String` | `undefined` | — |
| `imageBounds` | <code>Object as PropType&lt;MinimapRect &#124; undefined&gt;</code> | `undefined` | — |
| `zoom` | `Number` | `1` | — |
| `panX` | `Number` | `0` | — |
| `panY` | `Number` | `0` | — |
| `viewportWidth` | `Number` | `800` | — |
| `viewportHeight` | `Number` | `600` | — |
| `contentBounds` | `Object as PropType<MinimapRect>` | `() => ({ x: 0, y: 0, w: 1200, h: 800 })` | — |
| `overpan` | `Number` | `0.5` | — |
| `zoomPercent` | `Number` | `100` | — |
| `canZoomIn` | `Boolean` | `true` | — |
| `canZoomOut` | `Boolean` | `true` | — |
| `zoomStepPercent` | `Number` | `5` | — |
| `minZoomPercent` | `Number` | `50` | — |
| `maxZoomPercent` | `Number` | `200` | — |
| `showReset` | `Boolean` | `false` | — |
| `toolbarOnly` | `Boolean` | `false` | — |
| `collapsible` | `Boolean` | `false` | — |
| `collapsed` | `Boolean` | `undefined` | — |
| `onZoomTo` | <code>Function as PropType&lt;(percent: number, source?: "slider" &#124; "step") =&gt; void&gt;</code> | `undefined` | — |
| `onReset` | `Function as PropType<() => void>` | `undefined` | — |
| `onPanDelta` | `Function as PropType<(dx: number, dy: number) => void>` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:collapsed` | `boolean` |
| `zoomTo` | <code>number, "slider" &#124; "step"</code> |
| `reset` | — |
| `panDelta` | `number, number` |

### Rust

**屬性** — `Minimap`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `boxes` | `Vec<MinimapBox>` | `[]` | The content blocks to draw (Vue: `boxes`, default `[]`). |
| `hub_pos` | `Option<MinimapPoint>` | `None` | The hub marker (Vue: `hubPos`, default `null`). |
| `image_src` | `Option<String>` | `None` | Optional background image source (Vue: `imageSrc`); when set the map renders even with no boxes (image-navigator form). |
| `image_bounds` | `Option<MinimapRect>` | `None` | The background image's world rect (Vue: `imageBounds`, falling back to `MinimapProps::content_bounds` like `imageBounds ?? contentBounds`). |
| `zoom` | `f64` | `1.0` | The main surface's camera scale (`translate(panX, panY) scale(zoom)`). |
| `pan_x` | `f64` | `0.0` | The main surface's camera pan, inline axis. |
| `pan_y` | `f64` | `0.0` | The main surface's camera pan, block axis. |
| `viewport_width` | `f64` | `800.0` | The viewport's width in px (Vue measures it; the host passes it). |
| `viewport_height` | `f64` | `600.0` | The viewport's height in px. |
| `content_bounds` | `MinimapRect` | `MINIMAP_DEFAULT_CONTENT_BOUNDS (MinimapRect { x: 0.0, y: 0.0, w: 1200.0, h: 800.0, })` | The pannable content's world rect (Vue: `contentBounds`). |
| `overpan` | `f64` | `MINIMAP_DEFAULT_OVERPAN (MINIMAP_OVERPAN_CONTENT_RATIO)` | Overpan around the content on every side, as a fraction of the content's extent (Vue: `overpan`, default 0.5 — half the content again on each side, floored at 60% of the viewport's extent times the same fraction, i.e. 30% at the default). |
| `zoom_percent` | `f64` | `MINIMAP_DEFAULT_ZOOM_PERCENT (100.0)` | The zoom bar's current percent (Vue: `zoomPercent`). |
| `can_zoom_in` | `bool` | `true` | Extra zoom-in allowance (Vue: `canZoomIn`). |
| `can_zoom_out` | `bool` | `true` | Extra zoom-out allowance (Vue: `canZoomOut`). |
| `zoom_step_percent` | `f64` | `MINIMAP_ZOOM_STEP_PERCENT (5.0)` | The zoom bar's fixed step (Vue: `zoomStepPercent`). |
| `min_zoom_percent` | `f64` | `MINIMAP_MIN_ZOOM_PERCENT (50.0)` | The zoom bar's floor (Vue: `minZoomPercent`). |
| `max_zoom_percent` | `f64` | `MINIMAP_MAX_ZOOM_PERCENT (200.0)` | The zoom bar's ceiling (Vue: `maxZoomPercent`). |
| `show_reset` | `bool` | `false` | Render the reset button (Vue: `showReset`). |
| `toolbar_only` | `bool` | `false` | Render the zoom bar alone, with no overview map (Vue: `toolbarOnly`). |
| `collapsible` | `bool` | `false` | Render the minimize button (Vue: `collapsible`). |
| `collapsed` | `bool` | `false` | The collapsed state (Vue: `collapsed`; controlled here, see the header) — the card folds into the semi-transparent map-icon button. |
| `slider_open` | `bool` | `false` | Whether the slider pop is open (Vue's internal `sliderOpen`; controlled here, see the header). |
| `on_zoom_to` | `Option<EventHandler<MinimapZoomRequest>>` | `None` | Zoom request — a clamped percent plus the gesture source (Vue: `zoomTo`). |
| `on_reset` | `Option<EventHandler<MouseEvent>>` | `None` | Reset intent (Vue: `reset`). |
| `on_pan_delta` | `Option<EventHandler<(f64, f64)>>` | `None` | Pan request in world px (Vue: `panDelta`). |
| `on_collapsed_change` | `Option<EventHandler<bool>>` | `None` | Collapse intent (Vue: `update:collapsed`). |
| `on_slider_open_change` | `Option<EventHandler<bool>>` | `None` | Slider-pop open/close intent (Vue's local `sliderOpen` writes). |

<!-- api:end -->

## 無障礙

- 縮放條是一列原生 `<button>`，各自以本地化 `aria-label` 命名（「Zoom out」、「Zoom in」、「Reset view」、「Hide minimap」）；字形是 `aria-hidden` 裝飾。
- 百分比標籤是帶 `aria-haspopup="dialog"` 與 `aria-expanded` 的按鈕，所以螢幕閱讀器知道它會開啟某東西、以及那東西是否開著。彈出的滑桿是普通滑桿，以縮放級為值。
- 階按鈕在範圍端停用自己——原生 `disabled`，所以狀態成立期間它離開 Tab 順序；重設按鈕在不提供時是缺席而不是停用，那對「沒有東西可重設」是誠實的形狀。
- 地圖本身是裝飾：`svg` 不帶角色、不帶標題、不帶文字替代，而裡面的形狀不可達。攝影機的真實狀態是標籤裡的百分比，那是螢幕閱讀器使用者唯一聽到的數字。
- 折疊可負擔性是一顆名為「Show minimap」的按鈕，其可見內容是 `aria-hidden` 的地圖字形——所以標籤就是全部名稱，字形永不被讀成文字。
- 兩條指標路徑在 Rust 鏡像都僅限滑鼠：卡片綁 `mousedown` / `mousemove` / `mouseup`，所以觸控不產生拖曳，而離開卡片的拖曳在指標回來之前停止發出（卡片自己的 `mouseup` 與 `buttons == 0` 守衛仍會結束它）。縮放按鈕是兩側可用鍵盤到達的路徑，平移留在宿主的表面上。

## 相關元件

- [ImageViewer](./image-viewer.md) —— 這份地圖所導覽的檢視器，也是兩者共用的攝影機模型。
