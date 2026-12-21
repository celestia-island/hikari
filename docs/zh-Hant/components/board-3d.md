---
title: 三維畫板
icon: boxes
component:
  layer: layer3
  group: canvas-visualization
  order: 660
  vue: HkBoard3D
  rust: Board3D
---

# Board3D 三維畫板

`HkBoard3D` 是這個家族的 3D 場景表面：一個帶 canvas 的容器、一個可軌道環繞／縮放／平移的世界攝影機、錨定在世界座標的 HTML 標籤晶片、一張選填的立體小地圖，以及給頁面自有外觀的覆蓋層。每個類場景的頁面都建在它之上。

這個畫板擁有場景的*手感*——攝影機策略、軌道窗、貼合與飛行的數學、拾取、主題同步——而頁面擁有內容。它對 [Board](./board.md) 的關係，就像 3D 場景對 2D 節點圖：同樣的「表面擁有攝影機，頁面擁有物件」分割，只是換成真的 Three.js 渲染器。

這是一個**複合元件**。它的兩個子元件各有自己的頁面：

- [Minimap3D](./minimap-3d.md) —— 畫板停靠在右下角的立體小地圖。
- [StarSystem](./star-system.md) —— 建在這個畫板上的現成恆星／行星／衛星場景。

### 何時使用

- 當內容是世界座標上、透過可移動攝影機觀看的物件時用它：3D 拓撲、作業場景、模型檢視器。
- 2D 節點圖是 [Board](./board.md)；任意 DOM 之上的攝影機是 [NodeCanvas](./node-canvas.md)；給宿主自有渲染器的單純滿版畫布是 [BlankCanvas](./blank-canvas.md)。
- Rust crate 是 WASI 目標：它擁有每一段算術與表面——canvas 插槽、標籤層、受控的外觀——但沒有 WebGL、沒有場景、沒有拾取。第二節就是那個分割。

畫板自帶頁面內卡片的圓角：根元素依主題的 `--radius-lg` 取圓角並裁切自己的圖層，宿主不必再包一層圓角容器。需要全出血用法時在畫板（Vue）或其祖先元素上設 `--hk-surface-radius: 0`——Rust 形態沒有 style prop，經宿主類別或包裝元素設置。

## 匯入

```tsx
import { HkBoard3D, BOARD3D_HELPERS_LAYER, BOARD3D_MAIN_LAYER, type Board3DEngine, type Board3DObjectDef } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Board3D, Board3dLabel, Board3dCameraPose, Board3dPointerPick
use hikari_components::prelude::*; // Board3DProps, rsx!, VNode, Element, EventHandler
```

Rust 元件是普通函式 `Board3D(Board3DProps { … })`，位於 crate 根並帶著它的值型別。有兩個 props 是必填的，因為它們沒有預設值也不是 `Option`：`minimap_slot`（一個 `Element`，掛在停靠區）與 `children`（覆蓋層）。省略任一個都是編譯錯誤，所以沒有小地圖的畫板仍要傳東西——一個空片段或一行佔位。

Vue 一側有兩個匯出是層號而不是 props：`BOARD3D_MAIN_LAYER` 與 `BOARD3D_HELPERS_LAYER` 是畫板自己使用的渲染層，匯出它們是為了讓宿主自己的輔助物件也能採用同樣的分層。

## 表面、攝影機與兩側

Vue 在掛載時建出 `THREE.WebGLRenderer`、`PerspectiveCamera` 與 `OrbitControls`，跑一個幀迴圈，對已註冊物件做光線投射拾取，並擁有整個 GPU 生命週期。`fov`、`initialPosition`、`initialTarget`、`minDistance`、`maxDistance`、`enablePan` 與 `transparentBackground` 在**掛載後是靜態的**——攝影機只建構一次，所以改任何一個都需要重新掛載。

`[D]` Rust 鏡像完全沒有這些。它的 canvas 是一個**插槽**：宿主用 `canvas_id` 取得元素，開自己的 context，並持有場景、內容與光線投射。交換來的是，鏡像把每個判斷都匯出成純函式——`board3d_resolved_pose`（兩個夾限都已套用）、`board3d_orbit_window` 與 `board3d_orbit_elevation_window`（正規化後的窗）、飛行姿態（`board3d_fly_pose`、`board3d_focus_pose`、`board3d_frame_pose`、`board3d_topdown_pose`）、拾取轉換（`board3d_pointer_ndc`）與裁切公式（`board3d_clipping_planes`）——所以宿主能逐位元重現 Vue 的攝影機。

`ready` 是閘控小地圖停靠的東西；`failed` 把表面換成回落插槽（或一則本地化說明），而 `error` 帶宿主捕捉到的任何訊息。Vue 的 `ready(engine)` emit 與它的 `error` emit 沒有直接對應物：沒有引擎手柄可以交出去。

```hikari tsx
import { HkBoard3D, type Board3DEngine } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };

export default () => (
  <div style={stage}>
    <HkBoard3D
      onReady={(engine: Board3DEngine) => { void engine; }}
      initialPosition={[22, 16, 26]}
      transparentBackground
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:480px;height:280px",
        Board3D {
            width: 480.0,
            height: 280.0,
            transparent_background: true,
            minimap_slot: rsx! { span { "" } },
        }
    }
}
```

## 軌道窗、標籤與覆蓋層

攝影機的距離窗是 `minDistance` / `maxDistance`（預設 2 … 600）；反向的窗會被正規化。仰角窗是 `minPolarAngle` / `maxPolarAngle`，以場景 `+Y` 軸起算的角度，預設是完整的 0…180° 球。**相等的兩個值會把仰角釘住，只留下方位角作為唯一的軌道軸**——地球儀選擇器所需的轉盤——而反向的窗以同樣方式正規化。畫板不是 `interactive` 時，在 Rust 一側兩個窗都放寬到全範圍，因為由外部驅動的攝影機絕不能被對抗。

標籤是錨定在世界座標的晶片：宿主註冊一個物件並給它一個 `label` 元素與 `labelOffset`，畫板為每個 id 保留一個 `CSS2DObject`，所以重新註冊會取代晶片而不是堆疊一個。在 Rust 一側標籤以資料形式送達——`Board3dLabel { id, text, anchor, offset, class }`——並以同樣的數學投影；錨點離開視錐的晶片會取 `display:none`，而不是被移除。

覆蓋層是預設插槽：頁面自己的外觀，鋪在 canvas 上，由樣式表讓子節點重新選擇啟用指標事件。`[D]` Rust 的停靠區是普通無類別容器——它掛載宿主的小地圖內容，什麼都不加——因為 Vue 的 `HkMinimap3D` 根已經帶 `hk-minimap hk-minimap3d` 類別，而同類別的包裝會產生 Vue 從不產生的 DOM。

```hikari tsx
import { HkBoard3D } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const chrome: CSSProperties = { position: "absolute", inset: "0 0 auto 0", padding: "8px" };

export default () => (
  <div style={stage}>
    <HkBoard3D interactive={false} minimap={false} minPolarAngle={60} maxPolarAngle={60}>
      <div style={chrome}>Turntable: elevation locked at 60°.</div>
    </HkBoard3D>
  </div>
);
```

```hikari rust
let labels = vec![
    Board3dLabel {
        id: "gate".to_string(),
        text: "Gate".to_string(),
        anchor: [0.0, 0.0, 0.0],
        offset: [0.0, 0.0, 0.0],
        class: String::new(),
    },
];
rsx! {
    div { style: "width:480px;height:280px",
        Board3D {
            width: 480.0,
            height: 280.0,
            labels: labels,
            minimap_slot: rsx! { span { "" } },
            children: rsx! { div { "Overlay chrome" } },
        }
    }
}
```

## 拾取、懸停與小地圖停靠

Vue 擁有拾取：它保留一個 `lastHover`，在懸停與點擊時光線投射，套用 4 px 曼哈頓距離的按壓到放開容差，好讓拖曳不算點擊，並以已註冊的 id 發出 `objectClick` / `objectHover`。一次拖曳會取消任何進行中的攝影機飛行。

`[D]` Rust 鏡像無法光線投射，所以它改為發出**探針**：`on_pick` 帶 `Board3dPointerPick { client_x, client_y, ndc }`，其中 `ndc` 只在宿主提供了 `canvas_rect` 時存在（Vue 則即時讀邊界矩形）。`on_pointer_move` 與 `on_pointer_leave` 帶同類的事實，而 `on_label_click` 回報晶片被啟動。對宿主 id 的子到根解析是 `board3d_pick_resolve`。這一切都綁在**滑鼠家族**（`mousedown` / `mouseup` / `mousemove`，一個常數指標 id），所以觸控螢幕產生不出 `mousemove` 序列，觸控軌道環繞不可用；拖出 canvas 的按壓會失去它的放開事件，由根自己的 `mouseup` 取消。

小地圖停靠在右下角，並在畫板就緒後掛載 [Minimap3D](./minimap-3d.md)。`minimapCollapsible` 給它收合的可負擔性，`minimapDefaultCollapsed` 讓它以收合狀態掛載（渲染器接著在第一次展開時才惰性初始化，所以掛載時收合的地圖永遠不建 GL 表面），而 `minimapDefaultMode` 選擇立體地圖或導覽球。`[D]` 在 Rust 一側，這三個是宿主轉發給自己小地圖內容的設定——`minimap_collapsible`、`minimap_default_collapsed` 與 `minimap_default_mode` 完全不會到達任何 DOM 屬性。

```hikari tsx
import { HkBoard3D, HkMinimap3D } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };

export default () => (
  <div style={stage}>
    <HkBoard3D minimap minimapCollapsible minimapDefaultMode="gizmo" hoverBox={false} />
  </div>
);
```

```hikari rust
use hikari_components::*;

rsx! {
    div { style: "width:480px;height:280px",
        Board3D {
            width: 480.0,
            height: 280.0,
            ready: true,
            minimap_slot: rsx! { Minimap3D { canvas: None } },
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `interactive` | `Boolean` | `true` | — |
| `minimap` | `Boolean` | `true` | — |
| `minimapCollapsible` | `Boolean` | `false` | — |
| `minimapDefaultCollapsed` | `Boolean` | `false` | — |
| `minimapDefaultMode` | `String as PropType<Minimap3DMode>` | `"map"` | — |
| `zoomControls` | `Boolean` | `true` | — |
| `fov` | `Number` | `45` | — |
| `initialPosition` | `asPropType<[number, number, number]>(Array)` | `() => [22, 16, 26]` | — |
| `initialTarget` | `asPropType<[number, number, number]>(Array)` | `() => [0, 0, 0]` | — |
| `minDistance` | `Number` | `2` | — |
| `maxDistance` | `Number` | `600` | — |
| `enablePan` | `Boolean` | `true` | — |
| `minPolarAngle` | `Number` | `0` | — |
| `maxPolarAngle` | `Number` | `180` | — |
| `lighting` | `Object as PropType<LightingRigOptions>` | `() => ({})` | — |
| `autoClipping` | `Boolean` | `false` | — |
| `hoverBox` | `Boolean` | `true` | — |
| `transparentBackground` | `Boolean` | `false` | — |
| `paused` | `Boolean` | `false` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `ready` | `Board3DEngine` |
| `objectClick` | `string` |
| `objectHover` | <code>string &#124; null</code> |
| `error` | `string` |

### Rust

**屬性** — `Board3D`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `class` | `String` | `""` | Extra classes the HOST composer carries onto the root (Vue: attr fallthrough onto the single root; Rust: rendered after the root classes). |
| `interactive` | `bool` | `true` | Wire the orbit/zoom/pan gestures and the interactive distance window (Vue: `interactive`). |
| `minimap` | `bool` | `true` | Dock the minimap in the corner (Vue: `minimap`). |
| `minimap_collapsible` | `bool` | `false` | Give the minimap the collapse affordance (Vue: `minimapCollapsible`). |
| `minimap_default_collapsed` | `bool` | `false` | Mount the minimap already folded (Vue: `minimapDefaultCollapsed`). |
| `minimap_default_mode` | `Minimap3DMode` | `Minimap3DMode::Map` | Which form the minimap mounts in (Vue: `minimapDefaultMode` — `"map"` or `"gizmo"`, the navigation controller). |
| `fov` | `f64` | `BOARD3D_DEFAULT_FOV (45.0)` | Vertical field of view in degrees; a degenerate value falls back to 45 (Vue's `init()` guard). |
| `camera_position` | `[f64; 3]` | `BOARD3D_DEFAULT_POSITION` | The controlled eye (Vue: `initialPosition` — static after mount there, because OrbitControls owns the live value). |
| `camera_target` | `[f64; 3]` | `BOARD3D_DEFAULT_TARGET` | The controlled orbit pivot (Vue: `initialTarget` / `controls.target`). |
| `min_distance` | `f64` | `BOARD3D_DEFAULT_MIN_DISTANCE (2.0)` | Orbit distance window (Vue: `minDistance` / `maxDistance`; a reversed window is normalised). |
| `max_distance` | `f64` | `BOARD3D_DEFAULT_MAX_DISTANCE (600.0)` | — |
| `min_polar_angle` | `f64` | `BOARD3D_DEFAULT_MIN_POLAR_ANGLE (0.0)` | Orbit elevation window in DEGREES from the scene's +Y axis (OrbitControls' polar angle; Vue: `minPolarAngle` / `maxPolarAngle`, default the full 0…180° sphere). |
| `max_polar_angle` | `f64` | `BOARD3D_DEFAULT_MAX_POLAR_ANGLE (180.0)` | — |
| `enable_pan` | `bool` | `true` | Wire two-finger / right-drag panning (Vue: `enablePan`). |
| `auto_clipping` | `bool` | `false` | Keep the near/far planes clipped to the framed extent (Vue: `autoClipping`; the formula is `board3d_clipping_planes`). |
| `hover_box` | `bool` | `true` | Wrap the hovered object in the 8-corner frame (Vue: `hoverBox`). |
| `transparent_background` | `bool` | `false` | Clear the canvas to transparent so the page's backdrop shows through (Vue: `transparentBackground`, mirrored as the root's inline `background: transparent`). |
| `paused` | `bool` | `false` | Freeze the frame loop (Vue: `paused`). |
| `ready` | `bool` | `false` | The host has attached its renderer (Vue: `engineRef.value`). |
| `failed` | `bool` | `false` | No WebGL (or the host's renderer never came up) — the board renders the fallback slot / note instead of the live surface (Vue: `failed`). |
| `error` | `Option<String>` | `None` | The failure message the host caught (Vue: the `error` emit payload). |
| `unavailable_text` | `Option<String>` | `None` | Override for the localized fallback note (Vue: `t("hikari::board3d.unavailable", …)`). |
| `width` | `f64` | `0.0` | Canvas WIDTH in CSS px (Vue: `ResizeObserver` on the container; the mirror cannot measure, so the host passes it). |
| `height` | `f64` | `0.0` | Canvas HEIGHT in CSS px (see `width`). |
| `canvas_rect` | `Option<Board3dCanvasRect>` | `None` | The canvas box in drawn pixels, for the pick probe's NDC conversion (Vue: `getBoundingClientRect()` at pick time). |
| `canvas_id` | `Option<String>` | `None` | The canvas element's DOM id, so the host can acquire the element and open its own context on it. |
| `labels` | `Vec<Board3dLabel>` | `[]` | World-anchored label chips (Vue: `setObject({ label, labelOffset })`). |
| `hover_id` | `Option<String>` | `None` | The controlled hovered id (Vue: `lastHover`). |
| `selection_id` | `Option<String>` | `None` | The controlled selected id (Vue: `engine.setSelection(id)`). |
| `instance_key` | `String` | `""` | The host's pointer delegate key (Vue's per-mount closure). |
| `fallback` | `Option<Element>` | `None` | Fallback slot (Vue: `slots.fallback`). |
| `minimap_slot` | `Element` | `(empty)` | Minimap slot: the mirror owns the DOCK (a plain classless container — see the header's composition delta), the host owns the map (Vue mounts `HkMinimap3D` here; the mirrored card is `scene::minimap_3d`). |
| `children` | `Element` | `(empty)` | Default slot: the page's own chrome, laid over the canvas (Vue: the `.hk-board3d-overlay` layer). |
| `on_pick` | `Option<EventHandler<Board3dPointerPick>>` | `None` | A click landed on the board: Vue raycasts here and emits `objectClick` with the registered id; the mirror hands the host the probe. |
| `on_pointer_move` | `Option<EventHandler<Board3dPointerPick>>` | `None` | The pointer moved over the board (Vue: `hoverDirty` → next-frame pick). |
| `on_pointer_leave` | `Option<EventHandler<()>>` | `None` | The pointer left the BOARD (the container, not the canvas — so moving onto a label chip does not drop the hover). |
| `on_label_click` | `Option<EventHandler<String>>` | `None` | A label chip was activated (Vue: the chip's own `click` listener). |

<!-- api:end -->

## 無障礙

- 畫板在兩側都是**沒有角色、沒有無障礙名稱、沒有 tabindex** 的視覺表面：它是一個含 `canvas` 的 `div`。螢幕閱讀器使用者能以文字到達標籤晶片，卻得不到「存在 3D 場景」的宣告，而鍵盤使用者無法聚焦它。
- 標籤晶片才是無障礙內容：Vue 附上宿主自己的元素（所以語意由宿主決定），而 Rust 鏡像把 `text` 投影進一個帶宿主 `class` 的 `div`。給已註冊的元素真正的文字，並在它是可負擔性時給它真正的角色——畫板只加 `hk-board3d-label`。
- 所有攝影機互動——軌道環繞、縮放、平移、拾取——在兩側都是純指標的，而 Rust 一側還僅限滑鼠家族，所以觸控或鍵盤使用者沒有通往攝影機的路。需要這條路的宿主應該在覆蓋層插槽裡渲染自己的控制項。
- 回落說明（「3D is unavailable on this device」）是 `div` 裡的純文字；它不是即時區域，所以在掛載後把 `failed` 翻過去的宿主應該自己宣告這個變更。
- 小地圖也是指標儀器：它的按鈕帶無障礙名稱，但平移總覽與拖曳導覽球是拖曳手勢。見 [Minimap3D](./minimap-3d.md)。
- Vue 的主題同步經由文件元素上的 `MutationObserver` 發生，所以場景會跟著明／暗切換走，宿主什麼都不用做；Rust 一側從宿主取已解析的顏色，宿主自己的主題監聽器就該放那裡。

## 相關元件

- [Minimap3D](./minimap-3d.md) —— 這個畫板停靠的角落小地圖，帶它的縮放條、滑桿彈出與導覽球。
