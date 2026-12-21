---
title: 三維小地圖
icon: map-pinned
component:
  layer: layer3
  group: canvas-visualization
  order: 661
  parent: board-3d
  vue: HkMinimap3D
  rust: Minimap3D
---

# Minimap3D 三維小地圖

`HkMinimap3D` 是 [Board3D](./board-3d.md) 的立體角落小地圖：場景的第二個小視圖，顯示主攝影機字形、視平面框與每個物件一個標記，加上縮放條、滑桿彈出與折疊可負擔性。它屬於 board-3d 複合元件，預設由畫板掛載。

卡片有兩種模式，而它們是不同的儀器。`mode="map"` 是上面所述的渲染器。`mode="gizmo"` 是**視圖控制器**——一個只憑主攝影機姿態以 SVG 畫出的導覽球，外加一個視野欄——所以沒有第二個 GL context 活著；條上的切換器隨時在兩者之間切換。

### 何時使用

- 你很少自己掛載它：[Board3D](./board-3d.md) 在 `ready` 且未 `failed` 時把它停在右下角，並以自己的 `minimap` prop 閘控。
- 節點圖上的 2D 小地圖是它父家族上另一個元件——[Board](./board.md) 下的 `Minimap`。
- Rust 鏡像擁有卡片外觀與控制器的數學；地圖攝影機、標記網格與 GL 表面歸宿主（見第三節）。

## 匯入

```tsx
import { HkMinimap3D, type Board3DEngine } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Minimap3D, Minimap3DMode, Minimap3DCamera, Minimap3DBallRect
use hikari_components::prelude::*; // Minimap3DProps, rsx!, VNode, Element, EventHandler
```

`HkMinimap3D` 取必填的 `engine`——[Board3D](./board-3d.md) 從 `ready` 發出的 `Board3DEngine`——別的都不是必填。那個要求是真的：setup 立刻讀 `engine.camera`、`engine.controls` 與 `engine.objects()`，所以佔位物件會在掛載時拋出。想要這張卡片的宿主掛一個畫板，並把發出的 engine 傳下去；Vue 元件沒有無引擎的形態。Rust 鏡像完全不取 engine：渲染器、場景圖、控制器與 GL 表面都是宿主狀態，所以地圖攝影機改以受控 props 到達。

`collapsible` 在縮放條裡長出最小化按鈕；`defaultCollapsed` 直接掛進折好的地圖圖示狀態，那種情況下渲染器在第一次展開時惰性初始化——掛載時就折疊的地圖完全不建 GL 表面。`defaultMode` 選起始模式。 `zoomControls`（預設 `true`）讓條上留著 − / 百分比 / + 三件；主視圖是透視 3D 相機的消費者會把它關掉——百分比是小地圖相機自己的自動適配半徑，從不隨主相機的縮放而變。重設、模式開關與折疊按鈕在兩種模式下都留下。

```hikari tsx
import { HkBoard3D, type Board3DEngine } from "@celestia-island/hikari";
import { shallowRef } from "vue";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const engine = shallowRef<Board3DEngine | null>(null);

export default () => (
  <div style={stage}>
    <HkBoard3D
      minimap
      minimapCollapsible
      onReady={(next: Board3DEngine) => { engine.value = next; }}
    />
  </div>
);
```

## 地圖模式：縮放階梯、滑桿與重設

縮放階梯從 50% 到 250%、每階 15%，100% 表示「全部放得下」、愈高愈近；`zoomPercent` 夾限進那個範圍，而非有限值讀作 100。條上分三個席位：重設與模式按鈕在最左端，退一階/進一階對分列置中的百分比標籤兩側、構成一組，折疊按鈕在最右端。按百分比標籤開啟滑桿彈出，其兩端以階梯邊界標示，而它的滑桿是家族其餘部分所用的同一個 sm 滑桿。 設了 `zoomControls={false}` 後，百分比標籤與縮小/放大對離開條上；重設、模式與折疊按鈕留下。

重設按鈕是一個控制按鈕，不屬於縮放三件套：它在兩種模式與 `zoomControls={false}` 下都留在條上。它把地平線放平（滾轉回 0°）、還原板掛載時的鏡頭（即使它落在控制器的 10°–120° 階梯之外也一樣，收窄由宿主的 `applyCameraConfig` 負責）、關閉滑桿彈出、把縮放階梯落回 100%、重新播種小地圖視角，然後呼叫宿主的 `onReset`。掛載鏡頭若落在 (0°, 180°) 之外則無法有意義地還原，回落到預設 45°。唯讀板（`controls.enabled === false`）從不被寫入，但宿主的回呼照常執行；SCADA 3D 拾版時在那裡接自己的相機 fit。

地圖攝影機在主攝影機周圍的球面上環繞，種子選得好讓第一幀就已顯示有用的角度；拖曳掃過它，而重新貼合節流到 300 ms，所以移動中的場景不會每幀重新貼合。主攝影機的字形與視平面框搭在輔助層上，所以標記對著場景解析而字形在上方保持可讀。

`[D]` 在 Rust 一側**滾輪不步進階梯**，即使事件是具型別的且帶真的 `deltaY`：那個綁定只是為了阻止頁面捲動並讓手勢離開畫板。宿主經由 `zoom_percent` 與 `on_zoom_to` 驅動縮放，而按鈕與滑桿仍會步進。`[D]` 重設按鈕把 Vue 的三項事實回報成三次呼叫：`on_reset`、`on_zoom_to(100)` 與 `on_slider_open_change(false)`。

```hikari tsx
import { HkBoard3D, type Board3DEngine } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };

export default () => (
  <div style={stage}>
    <HkBoard3D
      minimap
      minimapDefaultCollapsed
      onReady={(engine: Board3DEngine) => { void engine; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:320px",
        Minimap3D {
            canvas: None,
            zoom_percent: 100.0,
            collapsible: true,
        }
    }
}
```

## 導覽球模式：導覽球與 FOV 欄

控制器是一個帶外環、輪廓、三軸與六個手柄的球——每個軸端一個，由後往前繪——加上一個翻滾圓點。手柄是 `role="button"`，帶 `aria-disabled` 與無障礙名稱；外環是地平線翻滾的拖曳表面。畫板真的飛不過去的軸端 —— 比如極角窗夠不到那個視圖，就像轉台地球儀沒有極點視圖 —— 會帶 `data-reachable="false"`、變暗、退出 Tab 順序並被播報為停用：一個看起來能用卻按了沒反應的控件會被讀成壞了，所以卡片直接說明場景有哪些視圖。同一塊 200×110 畫面上，外環兩側各有一條弧互為鏡像：視野角弧在行末側（它的欄以度數讀出鏡頭），滾轉弧在行首側（它的欄讀出地平線滾轉）。兩條弧都是 `role="slider"` 軌道，各帶一欄數值、一套鍵盤契約與絕對拖曳。兩種模式的條形狀現在一致：控制器原本的滾轉三件組已退役，模式按鈕變成「Show minimap」。

滾轉弧是一條 −180° 到 +180° 的絕對梯級，直接點名角度——按下或拖曳在發生的那一幀就設定滾轉（控制器透過 `applyCameraConfig` 驅動宿主自己的控制項更新，所以按需繪製的宿主也立刻重繪，而不是等下一次無關的變更），鍵盤以 1° / 4° 步進、兩端是 Home / End，而 ±180° 接縫的讀數保留使用者走到的符號，因為兩者是同一個姿態。`steerable` 是球所反映的東西——畫板不接受操控時，控制器退化為讀數：沒有手勢、沒有外環抓取區、兩條弧都停用。

`[D]` 操控是**回報，永不執行**：Vue 就地改動畫板自己的 `OrbitControls`、`camera.up` 與引擎飛行；鏡像發出控制器呼叫會取的、已解析的數字（`on_steer` 對 `rotateLeft` / `rotateUp`，`on_dolly` 對滾輪，`on_fov` 對 `applyCameraConfig`，`on_axis_view` 對軸端輕觸，`on_roll` / `on_roll_to` 對外環與滾轉弧）。宿主保留極角窗並決定軸視圖是否可達。鏡像沒有極角窗可讀，所以問不了那個問題：只要畫板可操控**並且掛了 `on_axis_view` 處理器**，它畫的每個軸端都是 `data-reachable="true"`，否則六個全是 `false` —— 它透過 `on_axis_view` 回報輕觸，讓宿主來定；同一個布林值同時驅動它們的 `tabindex` / `aria-disabled`。自己接管吸附的 Vue 宿主定義 `engine.axisView(axis, sign)` —— 這個鉤子一在場就接管全部六個軸端：控制器擺平地平線、交出這次按下（不發吸附飛行；每次按下都會有的那次飛行取消 `flyTo(..., 0)` 仍會跑），並把每個軸端都標為可達，因為這個問題已經由宿主接手了（一個會為自己的飛行放寬極角窗的執行時，能飛到窗口單方面說不可達的視圖）。

```hikari tsx
import { HkBoard3D, type Board3DEngine } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };

export default () => (
  <div style={stage}>
    <HkBoard3D
      minimap
      minimapDefaultMode="gizmo"
      onReady={(engine: Board3DEngine) => { void engine; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:320px",
        Minimap3D {
            canvas: None,
            mode: Minimap3DMode::Gizmo,
            steerable: true,
            roll_deg: 0.0,
        }
    }
}
```

## 折疊、外觀契約與宿主擁有的表面

折疊在卡片的位置渲染一顆小地圖圖示按鈕；按它展開。拖曳進行中條會藏起自己，而縮放外觀標記自己的手勢，所以按條永不上膛環繞。

`[D]` 每個 3D API 都歸宿主，逐一而言：第二個 `PerspectiveCamera`（fov 48、near 0.1、far 10000）、輔助層字形、視平面框、逐物件標記網格與它們的顏色、`addPostRender` / `removePostRender`，以及卸載時 `dispose()` + `forceContextLoss()`。鏡像在宿主未注入畫布時渲染 Vue 裸的 `canvas.hk-minimap3d-canvas` 外殼，帶同樣的 `width`/`height` 屬性，所以以類別解析該元素的宿主仍找得到它。

`[D]` 兩側的標籤來源不同但措辭相同：Vue 硬寫 `zoomToolbar.*` 字面量，而鏡像經由 `t()` 讀 `components.hk.minimap3d.*` 與 `components.hk.zoomToolbar.resetView`，以那些相同的字作為回落，所以英文 DOM 完全一致。`[D]` Rust 一側沒有文件層級的彈出關閉，也沒有指標捕獲：滑桿彈出的 Escape 與外部點擊歸宿主，而離開卡片的拖曳在指標回來之前停止。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        Minimap3D { canvas: None, collapsed: true, collapsible: true }
        Minimap3D { canvas: None, slider_open: true, zoom_percent: 115.0 }
    }
}
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `engine` | `Object as PropType<Minimap3DEngine>` | — | ✓ |
| `collapsible` | `Boolean` | `false` | — |
| `defaultCollapsed` | `Boolean` | `false` | — |
| `defaultMode` | `String as PropType<Minimap3DMode>` | `"map"` | — |
| `zoomControls` | `Boolean` | `true` | — |
| `onReset` | `Function as PropType<() => void>` | `undefined` | — |

### Rust

**屬性** — `Minimap3D`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `canvas` | `Option<Element>` | `None` | The HOST's render canvas (see the header). |
| `collapsed` | `bool` | `false` | The folded state (Vue: the local `collapsed` ref seeded by `defaultCollapsed`); controlled here. |
| `collapsible` | `bool` | `false` | Grow the minimize button in the zoom bar (Vue: `collapsible`). |
| `slider_open` | `bool` | `false` | Whether the slider pop is open (Vue's local `sliderOpen`); controlled here (see the header). |
| `zoom_percent` | `f64` | `MINIMAP_3D_DEFAULT_ZOOM_PERCENT (100.0)` | The map ladder's current rung (Vue's local `zoomPercent` ref). |
| `theta` | `f64` | `0.0` | The map eye's azimuth on the sphere centred on the main camera (Vue's local `theta`; seed it with `minimap_3d_seed_angles`). |
| `phi` | `f64` | `MINIMAP_3D_DEFAULT_POLAR (1.1)` | The map eye's polar angle (Vue's local `phi`, seeded at `1.1`). |
| `on_zoom_to` | `Option<EventHandler<f64>>` | `None` | Zoom request with an already clamped percent (Vue: the wheel / ± / slider writes into `zoomPercent`). |
| `on_orbit` | `Option<EventHandler<(f64, f64)>>` | `None` | Orbit request with the running `(theta, phi)` (Vue: the drag mutation). |
| `on_reset` | `Option<EventHandler<MouseEvent>>` | `None` | Reset intent (user ruling 2026-12-20: the button is a control in BOTH modes). |
| `on_collapsed_change` | `Option<EventHandler<bool>>` | `None` | Collapse intent (Vue's `toggleCollapsed`). |
| `on_slider_open_change` | `Option<EventHandler<bool>>` | `None` | Slider-pop open/close intent (Vue's local `sliderOpen` writes). |
| `mode` | `Minimap3DMode` | `Minimap3DMode::Map` | Which form the card is in (Vue's local `mode` ref, seeded by `defaultMode`); controlled here — echo `on_mode_change` back. |
| `on_mode_change` | `Option<EventHandler<Minimap3DMode>>` | `None` | Mode-switch intent with the mode being switched TO (Vue's `toggleMode`). |
| `camera` | `Minimap3DCamera` | `Default::default()` | The main camera's pose — the controller draws the ball and the FOV read-out from it (Vue reads `engine.camera` every frame). |
| `steerable` | `bool` | `true` | Whether the board accepts steering (Vue: `controls.enabled !== false`). |
| `roll_deg` | `f64` | `0.0` | The horizon roll in degrees, as the bar prints it. |
| `ball_rect` | `Option<Minimap3DBallRect>` | `None` | The navigation ball's client rect, so a press maps into ball units (Vue: `ballRef.getBoundingClientRect()`). |
| `on_steer` | `Option<EventHandler<(f64, f64)>>` | `None` | A ball drag, in CSS px (Vue: `controls.rotateLeft` / `rotateUp` via `minimap_3d_gizmo_orbit_angles`). |
| `on_roll` | `Option<EventHandler<f64>>` | `None` | A ring drag's swept angle in degrees, already wrapped (Vue: `rollBy`). |
| `on_roll_to` | `Option<EventHandler<f64>>` | `None` | An absolute roll target, already clamped to the ladder (Vue: the roll arc's `pickRoll`). |
| `on_axis_view` | `Option<EventHandler<(u8, i8)>>` | `None` | An axis-end tap: <code>(axis 0&#124;1&#124;2, sign ±1)</code>. |
| `on_fov` | `Option<EventHandler<f64>>` | `None` | A clamped field-of-view target (Vue: `applyCameraConfig({ fov })`). |
| `on_dolly` | `Option<EventHandler<GizmoDollyRequest>>` | `None` | A wheel dolly request (Vue: `controls.dollyIn` / `dollyOut`). |
| `on_cancel_flight` | `Option<EventHandler<()>>` | `None` | The engine's tween cancel, fired once per press (Vue: `cancelFlight` — `flyTo(current pose, 0)`). |

<!-- api:end -->

## 無障礙

- 每顆條按鈕都帶無障礙名稱與相符的 `title`，模式按鈕按點擊所帶來之物讀作「Show view controller」或「Show minimap」；重設按鈕保留「Reset view」，僅地圖可見的縮放控制保留「Zoom out」/「Zoom in」/「Zoom level」，控制器的兩條弧各有自己的 slider 名稱（「Roll」、「Field of view」）。
- 百分比標籤是帶 `aria-haspopup="dialog"` 與追蹤滑桿彈出的 `aria-expanded` 的按鈕，所以彈出被宣告為展開控制而不是憑空出現。
- 滑桿彈出兩端的尺度標籤是 `aria-hidden`，因為滑桿本身承載值與範圍；它們只是視覺 context。
- 凍結狀態是一顆名為「Show minimap」的按鈕——那個狀態裡正好一個控制項，而它只做一件事。
- 導覽球逐一發出 `role="button"`、`tabindex` 與 `aria-disabled`，所以軸端對輔助技術揭露。`[D]` 它們在 Rust 一側**無法用鍵盤啟動**：球以單一受信任標記字串到達，所以掛不上逐節點鍵監聽器。在手柄容差範圍內的按下與放開會觸發 `on_axis_view`；想要鍵盤對等的宿主，自己擁有它重新發出之 SVG 的鍵處理。
- 平移總覽、拖曳球與拖曳外環是兩側都沒有鍵盤等價物的拖曳手勢；條上的按鈕是可用鍵盤到達的子集，這就是它們帶名稱的原因。
- 卡片是更大指標儀器裡的指標儀器：畫板本身不可聚焦，所以除非宿主在畫板的覆蓋層裡提供自己的控制項，這裡沒有任何東西能不用指標到達。

## 相關元件

- [Board3D](./board-3d.md) —— 這份小地圖所屬的場景表面，也是預設停靠它的元件。
