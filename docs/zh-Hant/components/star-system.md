---
title: 星系場景
icon: orbit
component:
  layer: layer3
  group: canvas-visualization
  order: 662
  parent: board-3d
  vue: HkStarSystem
  rust: StarSystem
---

# StarSystem 星系場景

`HkStarSystem` 是現成的 3D 業務場景：中樞坐在原點與黃金角環上作為星系恆星，節點像行星繞它們運行，而每個天體帶一個標籤晶片，顯示名稱、狀態與細節。它屬於 board-3d 複合元件，因為它只渲染 [Board3D](./board-3d.md)——根、畫布插槽、標籤層與覆蓋層全都是畫板的。

宿主擁有名冊與選取；元件擁有確定性的**版面**：哪顆行星屬於哪顆恆星、它的軌道半徑、週期與自轉。那個分割就是重點——版面永不猜拓撲，它從 id 的穩定雜湊推導位置，所以同一份名冊永遠畫出同一個場景。

### 何時使用

- 當頁面顯示機隊、叢集或任何當成星系比當成圖更易讀的主輻拓撲時用它。
- 只有畫板加上頁面自己的物件是 [Board3D](./board-3d.md)；它停靠的角落小地圖是 [Minimap3D](./minimap-3d.md)。
- 2D 拓撲是 [Board](./board.md)；這個元件是場景，不是圖編輯器。

## 匯入

```tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StarSystem, StarSystemBodyInput, StarSystemRole
use hikari_components::prelude::*; // StarSystemProps, rsx!, VNode, Element, EventHandler
```

`bodies` 兩側都必填，是版面唯一需要的輸入。Vue 一側每個天體是 `{ id, label, role, status, online, endpointCount?, detail? }`，`role` 是 `"star"` 或 `"planet"`；Rust 一側是帶 `role: StarSystemRole` 的 `StarSystemBodyInput` 與同樣的欄位，其中 `endpoint_count: u32` 與 `detail: String` 是位置參數。除了 id 之外每個欄位都是版面複製到晶片上的資料，而不是它詮釋的東西——除了 `role`，那決定恆星或行星，以及 `endpoint_count`，那畫出衛星系統。

`minimap_slot` 在 Rust 鏡像必填，掛載宿主的 [Minimap3D](./minimap-3d.md)；`children` 是覆蓋層。

## 版面文法

一個中樞坐在原點作為星系恆星。多個中樞取黃金角環——間隙寬到沒有兩顆恆星相疊。行星以自己 id 的穩定雜湊指派給恆星，那只是版面而永不是拓撲；它的軌道半徑來自它在該恆星子嗣中的順序，所以半徑在一個星系內永不碰撞。週期是 Kepler 風味（`T ∝ r^1.5`），而自轉隨層級縮放，所以外行星明顯比內行星花更久。

雜湊從 Vue 原始碼逐位元移植，包括它最後一次乘法是 JavaScript 的雙精度乘法，其四捨五入的乘積決定低位。那要緊：一個「更乾淨」的整數雜湊會把行星指派到不同的恆星，而兩個預覽會對同一份名冊不一致。

衛星逐天體封頂——有六十個站點的中樞不得把場景埋進碎石——而標籤晶片仍回報真實數量。

```hikari tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const bodies: HkStarSystemBodyInput[] = [
  { id: "hub-a", label: "Hub A", role: "star", status: "Online", online: true, endpointCount: 3, detail: "10 nodes" },
  { id: "node-1", label: "Node 1", role: "planet", status: "Online", online: true, endpointCount: 0, detail: "" },
  { id: "node-2", label: "Node 2", role: "planet", status: "Degraded", online: true, endpointCount: 2, detail: "1 alert" },
];

export default () => (
  <div style={stage}>
    <HkStarSystem bodies={bodies} />
  </div>
);
```

```hikari rust
let bodies = vec![
    StarSystemBodyInput { id: "hub-a".to_string(), label: "Hub A".to_string(), role: StarSystemRole::Star, status: "Online".to_string(), online: true, endpoint_count: 3, detail: "10 nodes".to_string() },
    StarSystemBodyInput { id: "node-1".to_string(), label: "Node 1".to_string(), role: StarSystemRole::Planet, status: "Online".to_string(), online: true, endpoint_count: 0, detail: String::new() },
];
rsx! {
    div { style: "width:480px;height:280px",
        StarSystem {
            bodies: bodies,
            width: 480.0,
            height: 280.0,
            minimap_slot: rsx! { span { "" } },
        }
    }
}
```

## 標籤、選取與攝影機

每個天體的晶片顯示 `label · status · detail`，以中點連接並略過空的部分；名冊的核心晶片預設說「Core」。晶片是畫板 CSS2D 標籤的 DOM 對應件，所以它們作為文字坐在頁面的無障礙樹裡並可點擊選取。選取發出 `update:selectedId`；明確點擊已選天體仍會重新置中攝影機，只有**取消選取**是冪等的。天體離開名冊的選取被清掉並以 `null` 發出。

攝影機是畫板的，由這個元件釘住：`fov` 45、距離視窗 3 … 420、透明背景與初始眼位 `[22, -19, 34]`。選取是明確的時候場景飛行，但**重新掛載在沒有飛行的情況下還原游標**——場景 → 清單 → 場景的往返不得劫持攝影機。Vue 也暴露 `focusBody(id)` 與 `frameFleet(ms)`，給想直接驅動那些飛行的宿主。

`[D]` 兩側以不同方式攜帶場景。Vue 在畫板的引擎上建 `holographicFleetScene`——多面體、光環、衛星、軌道環、燈光——並自己處置每個 GPU 資源。Rust 鏡像組合鏡像畫板表面，交給它機隊會用的攝影機加上投影後的晶片；宿主畫天體所需的一切都匯出（`star_system_build_spec`、`star_system_body_position_at`、`star_system_satellite_orbit`、`star_system_fleet_enclosure`、`star_system_focus_flight_pose`、`star_system_apply_follow`）。

```hikari tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const selected = ref<string | null>("node-1");
const bodies: HkStarSystemBodyInput[] = [
  { id: "hub-a", label: "Hub A", role: "star", status: "Online", online: true, endpointCount: 3 },
  { id: "node-1", label: "Node 1", role: "planet", status: "Online", online: true },
];

export default () => (
  <div style={stage}>
    <HkStarSystem
      bodies={bodies}
      selectedId={selected.value}
      onUpdate:selectedId={(id: string | null) => { selected.value = id; }}
    />
  </div>
);
```

```hikari rust
let bodies = vec![
    StarSystemBodyInput { id: "hub-a".to_string(), label: "Hub A".to_string(), role: StarSystemRole::Star, status: "Online".to_string(), online: true, endpoint_count: 3, detail: String::new() },
    StarSystemBodyInput { id: "node-1".to_string(), label: "Node 1".to_string(), role: StarSystemRole::Planet, status: "Online".to_string(), online: true, endpoint_count: 0, detail: String::new() },
];
rsx! {
    div { style: "width:480px;height:280px",
        StarSystem {
            bodies: bodies,
            selected_id: Some("node-1".to_string()),
            width: 480.0,
            height: 280.0,
            minimap_slot: rsx! { span { "" } },
        }
    }
}
```

## 時鐘、晶片格式化器，以及什麼歸宿主

Vue 的場景跑在畫板的動畫迴圈上，並在 `elapsed` 擺出每個天體；帧來自渲染器，所以宿主唯一的工作是名冊。`makeLabel` 與 `makeCoreLabel` 讓宿主鑄自己的晶片元素——本地化、加料、帶自己的點擊行為——而預設建出帶連接文字的 `div.hk-star-system-chip`。

`[D]` Rust 鏡像把三者都取代：`t` 是**受控 prop**（場景開始以來的秒數），所以投影、錨點與取景都是 `(bodies, t)` 的純函式；而 `label_formatter` 是天體 → 字串的回呼，因為 WASI 渲染器無法鑄 DOM 節點。晶片的外觀（`.hk-star-system-chip[.is-core]`）兩側都歸樣式表且相同。

`[D]` 消失選取的 watcher 在 Rust 一側變成純判斷式（`star_system_selected_still_exists`），所以宿主自己的 reducer 套用它而不需 watcher。`[D]` Rust 的 `bodies` 清單每次渲染都重新排版——確定性版面讓那很便宜——而 Vue 只在名冊參照改變時重建場景。

```hikari tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const bodies: HkStarSystemBodyInput[] = [
  { id: "hub-a", label: "Hub A", role: "star", status: "Online", online: true, endpointCount: 2 },
];

export default () => (
  <div style={stage}>
    <HkStarSystem bodies={bodies} selectedId={null} onUpdate:selectedId={() => {}} />
  </div>
);
```

```hikari rust
let bodies = vec![
    StarSystemBodyInput { id: "hub-a".to_string(), label: "Hub A".to_string(), role: StarSystemRole::Star, status: "Online".to_string(), online: true, endpoint_count: 2, detail: String::new() },
];
rsx! {
    div { style: "width:480px;height:280px",
        StarSystem {
            bodies: bodies,
            t: 12.0,
            core_label: "Registry core".to_string(),
            width: 480.0,
            height: 280.0,
            minimap_slot: rsx! { span { "" } },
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
| `bodies` | `Array as PropType<readonly StarSystemBodyInput[]>` | — | ✓ |
| `selectedId` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `makeLabel` | `Function as PropType<(body: FleetBodySpec) => HTMLElement>` | `undefined` | — |
| `makeCoreLabel` | `Function as PropType<() => HTMLElement>` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:selectedId` | <code>string &#124; null</code> |

### Rust

**屬性** — `StarSystem`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `bodies` | `Vec<StarSystemBodyInput>` | `[]` | The host's roster — every field is caller-owned data. |
| `selected_id` | `Option<String>` | `None` | Controlled selection. |
| `t` | `f64` | `0.0` | Seconds since scene start (Vue: the board's `elapsed`). |
| `core_label` | `String` | `STAR_SYSTEM_CORE_LABEL.to_string()` | The registry core chip's text (Vue's `defaultCoreLabel` writes "Core"). |
| `label_formatter` | `Option<Callback<StarSystemBody, String>>` | `None` | The mirror of `makeLabel`: a body → the chip's TEXT (Vue returns an element). |
| `camera_position` | `[f64; 3]` | `STAR_SYSTEM_INITIAL_POSITION` | The controlled camera eye (Vue passes `initialPosition={[22, -19, 34]}`). |
| `camera_target` | `[f64; 3]` | `STAR_SYSTEM_INITIAL_TARGET` | The controlled orbit pivot. |
| `width` | `f64` | `0.0` | Canvas WIDTH in CSS px (Vue measures the board; the mirror cannot). |
| `height` | `f64` | `0.0` | Canvas HEIGHT in CSS px (see `width`). |
| `canvas_id` | `Option<String>` | `None` | The canvas element's DOM id (the host canvas slot). |
| `ready` | `bool` | `false` | The host has attached its renderer (gates the board's minimap dock). |
| `minimap` | `bool` | `true` | Dock the host's minimap (Vue mounts `HkMinimap3D`; only docked when a slot is actually supplied). |
| `instance_key` | `String` | `""` | The gesture registry key passed through to the board. |
| `children` | `Element` | `(empty)` | Page chrome laid over the sky (Vue: `slots.default`). |
| `minimap_slot` | `Element` | `(empty)` | The host's minimap. |
| `fallback` | `Option<Element>` | `None` | The board's no-WebGL fallback (Vue: `slots.fallback`). |
| `on_select` | `Option<EventHandler<Option<String>>>` | `None` | A body (or the core) asked to be selected; `None` clears the selection (Vue: `update:selectedId`). |

<!-- api:end -->

## 無障礙

- 場景繼承畫板的無障礙性：根上**沒有角色、沒有名稱、沒有 tabindex**，而所有攝影機互動僅限指標。晶片是螢幕閱讀器唯一到達的內容。
- 晶片是真 DOM 文字（`label · status · detail`），所以讀者聽到每個天體的身分與狀態，即使天體本身是 3D 網格。Vue 的 `makeLabel` 讓宿主放更強的形狀（標題、按鈕）；Rust 的 `label_formatter` 只回傳文字，所以它的晶片無法自帶角色。
- 晶片可點擊選取，那讓它們成為沒有鍵盤路徑的指標可負擔性；需要從鍵盤選取的宿主應該在覆蓋層插槽渲染自己的名冊並從它驅動 `selectedId`。
- 沒有即時區域播報選取變更或天體離線——`online` 只改變繪製。回報狀態轉換的宿主應該在自己的外觀裡、覆蓋層內做。
- 畫板所停靠的小地圖在每顆按鈕上自帶名稱；見 [Minimap3D](./minimap-3d.md)。
- `failed` 時畫板換成它的回落插槽，由宿主提供；請讓那個插槽是真正的訊息而不是空元素，因為沒有東西播報那次交換。

## 相關元件

- [Board3D](./board-3d.md) —— 這個場景所渲染於其上的 3D 表面，也是記載攝影機、標籤層與拾取契約的頁面。
