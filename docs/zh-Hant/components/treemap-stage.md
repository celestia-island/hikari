---
title: 矩形樹圖舞台
icon: scaling
component:
  layer: layer3
  group: canvas-visualization
  order: 500
  vue: HkTreemapStage
  rust: TreemapStage
---

# TreemapStage 矩形樹圖舞台

`HkTreemapStage` 是**可點擊縮放進去**的矩形樹圖。點一個群組格會鑽進去——它的子節點在全畫布重新排版，所以本來只是薄片的格子突然有空間放標籤、中繼資訊與巢狀結構——而一條麵包屑加一個浮動返回控制項出現，好讓你爬回去。點葉節點發出選取而不是下鑽。

舞台不是第二個渲染器：它重用 `HkTreemap` 的純版面（squarify、主題砂漿）與它的格子外觀，逐字不改，而它永遠匯入 `HkTreemap` 而不是反過來。那個方向是刻意且不尋常的：函式庫的複合零件通常由父層掛載，而這裡**舞台依賴圖表**，因為舞台是圖表加上攝影機與下鑽路徑。兩頁都沒有在對方上設 `parent`——見第一節末尾的備註。

- 沒有下鑽、沒有攝影機、也沒有可用鍵盤啟動格子的靜態圖表是 [Treemap](./treemap.md)。當組合是被讀的而不是被操作時用它。
- 想要可展開列的樹而不是面積編碼的階層是 `Tree` / `DragDropTree`。
- Rust 形態 `TreemapStage` 保持同樣的版面與格子外觀；攝影機與下鑽路徑變成受控 props，而小地圖與縮放條沒有對應物。

## 匯入

```tsx
import { HkTreemapStage, type HkTreemapNode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TreemapStage, TreemapNode
use hikari_components::prelude::*; // TreemapStageProps, rsx!, VNode
```

`HkTreemapStage` 是 barrel 為這個模組的預設匯出（別名 `HTreemapStage`）；它取圖表所取的同樣 `HkTreemapNode` 形狀，那是上面所述依賴的匯入層級跡象。`TreemapStage` 是 crate 根的普通函式 `TreemapStage(TreemapStageProps { … })`，而 `TreemapStageProps` 在 prelude 而 `TreemapNode` 不在。

## 下鑽、預覽與麵包屑

每個格子都是可啟動控制項：群組點擊**下鑽**、葉節點**選取**（以葉節點 id 發出 `select`）。兩條路徑也在鍵盤上——格子是 `role="button"` 配 `tabindex="0"` 並以 `preventDefault` 處理 Enter 與 Space，所以整個下鑽互動有鍵盤等價物。

大到可再分的群組**就地**把子節點畫成非互動預覽，所以操作者在選擇下鑽之前就看到組合的一部分。門檻兩側相同：群組從 120×90 縮放像素起畫預覽、90×70 以下遞迴、深度 3 停、並強制 2px 最小——而預覽用與標籤同樣的縮放感知階梯，所以在更高縮放級變大的群組也揭露它的內部。

在根層**沒有頁首也沒有標題**。一旦下鑽，`header` 帶 `nav` 麵包屑出現：以 `ariaLabel` 標示的根按鈕，然後每跳一個 `span` 含分隔符與該跳的按鈕，最後一個帶 `data-last` 與 `aria-current="page"`。按任何碎屑把路徑截到那個深度。右下簇（小地圖旁）的浮動返回控制項退一層。

```hikari tsx
import { HkTreemapStage, type HkTreemapNode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const nodes: HkTreemapNode[] = [
  {
    id: "api",
    label: "api",
    value: 0,
    color: "#3b82f6",
    children: [
      { id: "api-edge", label: "edge-proxy", value: 40 },
      { id: "api-bill", label: "billing", value: 24 },
    ],
  },
  { id: "web", label: "web", value: 36, color: "#6366f1" },
];

export default () => (
  <div style={frame}>
    <HkTreemapStage nodes={nodes} />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreemapNode {
        id: "api".to_string(),
        label: "api".to_string(),
        value: 0.0,
        color: Some("#3b82f6".to_string()),
        children: Some(vec![
            TreemapNode { id: "api-edge".to_string(), label: "edge-proxy".to_string(), value: 40.0, ..Default::default() },
            TreemapNode { id: "api-bill".to_string(), label: "billing".to_string(), value: 24.0, ..Default::default() },
        ]),
        ..Default::default()
    },
    TreemapNode { id: "web".to_string(), label: "web".to_string(), value: 36.0, color: Some("#6366f1".to_string()), ..Default::default() },
];
rsx! {
    TreemapStage { nodes, width: 480.0, height: 240.0 }
}
```

兩張卡片都在**根**層，那是快照誠實的極限：Rust 形態是靜止影像，所以除非宿主傳一個，它無法展示下鑽過的層。它展示的是預覽——`api` 群組格已經把自己兩個子節點畫在自身內，作為 `data-depth="0"` 的 `hk-treemap-stage__nested-cell` 區塊——而那些預覽正是讓群組在你點它之前看起來可下鑽的東西。TSX 卡片裡按 `api` 會移到那一層，而麵包屑出現。

## 攝影機：縮放、平移與小地圖

攝影機縮放並平移格子層。縮放條掛在右下角可收合的小地圖上，在 50% 與 200% 之間以 10% 級步進；拖小地圖平移；滾輪以指標的本機畫布點縮放。更大的級放大格子，那會把更多格子推過標籤／中繼階梯的地板——「縮放時細節出現」是版面的性質，不是另一個渲染器的。

小地圖預設**收合**成它的半透明地圖圖示按鈕（懸停使它不透明），而它縮放條裡的最小化按鈕把它折回。`zoomPercent` 與 `minimapCollapsed` 都可選填受控：傳它們從外部驅動攝影機，省略則元件擁有狀態並仍發出 `update:zoomPercent` / `update:minimapCollapsed`。

```hikari tsx
import { HkTreemapStage, type HkTreemapNode } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const zoom = ref(100);
const nodes: HkTreemapNode[] = [
  {
    id: "api",
    label: "api",
    value: 0,
    color: "#3b82f6",
    children: [
      { id: "api-edge", label: "edge-proxy", value: 40 },
      { id: "api-bill", label: "billing", value: 24 },
    ],
  },
  { id: "web", label: "web", value: 36, color: "#6366f1" },
];

export default () => (
  <div style={frame}>
    <HkTreemapStage
      nodes={nodes}
      v-model:zoomPercent={zoom.value}
      onSelect={(id: string) => { void id; }}
    />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreemapNode {
        id: "api".to_string(),
        label: "api".to_string(),
        value: 0.0,
        color: Some("#3b82f6".to_string()),
        children: Some(vec![
            TreemapNode { id: "api-edge".to_string(), label: "edge-proxy".to_string(), value: 40.0, ..Default::default() },
            TreemapNode { id: "api-bill".to_string(), label: "billing".to_string(), value: 24.0, ..Default::default() },
        ]),
        ..Default::default()
    },
    TreemapNode { id: "web".to_string(), label: "web".to_string(), value: 36.0, color: Some("#6366f1".to_string()), ..Default::default() },
];
rsx! {
    TreemapStage {
        nodes,
        width: 480.0,
        height: 240.0,
        drill_path: vec!["api".to_string()],
        zoom_percent: 150.0,
        pan_x: 0.0,
        pan_y: 0.0,
    }
}
```

這一對是第一對無法展示的下鑽狀態。Rust 卡片被交給 `drill_path: ["api"]`，所以它渲染下鑽過的層：帶麵包屑的 `header`（根碎屑「Treemap」，然後帶 `aria-current="page"` 的 `api` 碎屑）、在全畫布重新排版的兩個子節點，以及浮動返回按鈕。TSX 卡片以**外部受控的縮放**保持同樣資料，展示另一個協定——`v-model:zoomPercent` 把攝影機交給宿主，而 `onSelect` 回報葉節點啟動。

**[D] 攝影機與下鑽路徑在 Rust 是 props、在 Vue 是 refs。** Vue 內部擁有 `drillPath`、`zoom` 與 `pan` 並只發出縮放／收合協定；鏡像在 crate 裡任何地方都沒有 signal 狀態，所以宿主擁有它們，而元件暴露啟動邊緣：`on_drill`（群組被啟動——把這個 id 附加到 `drill_path`）、`on_select`（葉節點被啟動）與 `on_pop`（碎屑或返回按鈕要求 `drill_path[..len]`）。純輔助項 `treemap_stage_resolve_drill`、`treemap_stage_rescale_pan`、`treemap_stage_step_zoom` 與 `treemap_stage_clamp_zoom` 讓宿主精確重現 Vue 行為，包括「移除一躍的刷新會截斷路徑並重設攝影機」規則——那變成明確的宿主決定而不是 watcher。

## 鏡像留給宿主的東西

舞台有三塊沒有 Rust 對應物，而每一塊都是刻意的缺席而不是疏漏：

- **沒有小地圖也沒有縮放條。** `HkMinimap` 這一波沒有鏡像，而滾輪手勢需要 crate 不擁有的 `drawnScale` / 指標幾何。所以 `minimap_collapsed` 只驅動**返回按鈕的邏輯內縮**（`12 + (30|160) + 8`），宿主在那個角落掛自己的控制簇時得到 Vue 的精確放置；級以 `TREEMAP_STAGE_MIN_ZOOM` / `TREEMAP_STAGE_MAX_ZOOM` / `TREEMAP_STAGE_STEP_ZOOM` 匯出。
- **沒有量測 API。** Vue 量畫布（`clientWidth` / `clientHeight`）；鏡像把盒子當 `width` / `height` props 接收（預設各 320）。請傳真實渲染寬度。
- **沒有逐格提示。** Vue 把每個格子包進 `HkTooltip`；鏡像 `Tooltip` 無法當絕對格子框架，所以格子在 `aria-label` 旁帶原生 `title`——同樣文字，平台呈現。

i18n key 遵循這一層其餘部分的同樣模式：Vue 讀 `hikari::treemap.drillPath` / `hikari::treemap.back`，鏡像讀 `components.hk.treemap.*`，以同樣英文回落（「Drill path」、「Back」）。

**關於這一對頁面的備註。** `HkTreemapStage` 匯入 `HkTreemap`；反向永不成立。因此兩頁在導覽裡是**平的兄弟**——`order` 490 與 500，都沒有 `parent`——而不是複合元件與它的子件。複合群組會暗示舞台是圖表的一部分，而依賴跑的是另一個方向：圖表是可重用的版面核心而舞台是建於其上的表面。若你在找格子遵守的版面規則，它們記載於 [Treemap](./treemap.md)；若你想操作那個組合，你在正確的頁面。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `nodes` | `Array as PropType<HkTreemapNode[]>` | `() => []` | — |
| `valueFormatter` | `Function as PropType<HkTreemapValueFormatter>` | `undefined` | — |
| `emptyText` | `String` | `"No data"` | — |
| `ariaLabel` | `String` | `"Treemap"` | — |
| `zoomPercent` | `Number` | `undefined` | — |
| `minimapCollapsed` | `Boolean` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:zoomPercent` | `number` |
| `update:minimapCollapsed` | `boolean` |
| `select` | `string` |

### Rust

**屬性** — `TreemapStage`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `nodes` | `Vec<TreemapNode>` | `[]` | Caller-supplied tree (Vue: `nodes`, default `[]`). |
| `width` | `f64` | `320.0` | Canvas WIDTH in px (Vue measures the canvas; see the header). |
| `height` | `f64` | `320.0` | Canvas HEIGHT in px (Vue measures the canvas; see the header). |
| `drill_path` | `Vec<String>` | `[]` | The controlled drill path: ids from the root down to the shown level (Vue owns this internally). |
| `zoom_percent` | `f64` | `TREEMAP_STAGE_DEFAULT_ZOOM (100.0)` | The camera's zoom percent, clamped to 50–200 on render. |
| `pan_x` | `f64` | `0.0` | The camera's pan in canvas-local px. |
| `pan_y` | `f64` | `0.0` | — |
| `minimap_collapsed` | `bool` | `true` | Whether the (host-owned) minimap cluster is folded — it only moves the back button's inset here (see the header). |
| `empty_text` | `String` | `"No data".to_string()` | Text of the empty state (Vue: `emptyText`). |
| `aria_label` | `String` | `"Treemap".to_string()` | Accessible name of the canvas, and the ROOT breadcrumb's label (Vue: `ariaLabel`). |
| `value_formatter` | `Option<Callback<f64, String>>` | `None` | Value formatter (Vue: `valueFormatter`); `None` is Vue's default. |
| `on_drill` | `Option<EventHandler<String>>` | `None` | A GROUP cell was activated: append this id to `drill_path` (Vue: `pushDrill`'s drill branch). |
| `on_select` | `Option<EventHandler<String>>` | `None` | A LEAF cell was activated (Vue: `pushDrill`'s select emit). |
| `on_pop` | `Option<EventHandler<usize>>` | `None` | A breadcrumb / the back button asked for `drill_path[..len]` (Vue: `popTo`). |

<!-- api:end -->

## 無障礙

- 畫布是 `role="application"`，由 `ariaLabel` 命名（預設「Treemap」）。那是強角色——它告訴輔助技術宿主擁有互動模型——而它在這裡是誠實的，因為舞台真的攔截方向鍵、Enter 與 Space，而不是留給瀏覽器的捲動與按鈕語意。
- 每個格子是 `role="button"` 配 `tabindex="0"`，名稱是格子的完整文字（`label: value · percent`），而 Enter / Space 以 `preventDefault` 啟動它。群組下鑽、葉節點選取，而兩者從外面無法分辨——螢幕閱讀器使用者被告知「api: 64 · 64%, button」，只有結果揭露它是哪一種。
- 群組格裡的巢狀預覽區塊兩側都是 `aria-hidden="true"`，所以預覽永不把你即將鑽進去的子節點播報加倍。
- 麵包屑是 `aria-label`「Drill path」的 `nav`；分隔符是 `aria-hidden`，而當前層的碎屑帶 `aria-current="page"`。每個碎屑是真按鈕，所以爬出去是普通的 Tab 加 Enter 路徑，而返回控制項是額外的，不是唯一出路。
- 返回控制項是名稱只有 `aria-label`「Back」的按鈕；雪佛龍字形是裝飾。
- 空狀態是文字：完全沒有資料時是 `.hk-treemap__empty`，而下鑽層變空（子節點在刷新後全消失的群組）時是舞台層級的 `.hk-treemap-stage__empty`。兩者作為普通文字被播報。
- 縮放與平移在兩個實作都沒有鍵盤等價物——縮放條與小地圖是指標可負擔性，而滾輪僅限指標。鍵盤使用者能下鑽與回來，但不能改變攝影機；若頁面依賴特定級才可讀，請從宿主設 `zoomPercent` 而不是要求使用者捲動。

## 相關元件

- [Treemap](./treemap.md) —— 這個舞台所建於其上的靜態圖表：同樣的版面核心、同樣的格子外觀，以及它繼承的 aria 摘要。
