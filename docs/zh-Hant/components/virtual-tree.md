---
title: 虛擬樹
icon: align-vertical-space-around
component:
  layer: layer2
  group: trees
  order: 50
  vue: HkVirtualTree
  rust: VirtualTree
---

# VirtualTree

`HkVirtualTree`（Vue）與 `VirtualTree`（Rust）是同一個舊版視窗化裝置立在 crate 邊界兩側的兩半：一個給很大、已全部展開的樹用的捲動視窗區。兩半都把整個 `data` 樹攤成一份 `(node, depth)` 對清單，把間隔物尺寸設為 `rows × item_height`，並只渲染捲動視窗內的列加上上下 `overscan` 額外列——各以 `top: index × item_height` 與 `padding-left: depth × 24px` 釘住。prop 表面是同樣的六個欄位（`data`、`height`、`itemHeight` / `item_height`、`overscan`、`class`，以及捲動回報：Vue 的 `onScroll` prop 對上 Rust 的 `on_scroll`）。它是舊版對等的鏡像：它存在是為了讓 Rust 頁面與 Vue 頁面畫出同樣的視窗，而不是給新表面挑的。

- **它不折疊。** 每個節點永遠展開——攤平走訪無條件遞迴進每個子節點，而元件不擁有開啟集合、沒有雪佛龍、沒有切換。它是視窗化裝置，不是樹控制項。
- 要帶折疊、選取與鍵盤游標的真樹請用 [Tree](./tree.md)；JSON 負載請用 [JsonTree](./json-tree.md)；舊版逐節點標記請用 [TreeNode](./tree-node.md)。

## 匯入

```tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // VirtualTree, VirtualTreeNodeData, VirtualScrollComponent
use hikari_components::prelude::*; // VirtualTreeProps, rsx!, VNode
```

`VirtualTree` 是普通函式 `VirtualTree(VirtualTreeProps { … })`。`VirtualTreeNodeData`（資料型別）**不在** prelude——請從 crate 根取。在 `rsx!` 裡除了 `data` 每個 prop 都可以省略：`height` 預設 `"400px"`、`item_height` 預設 `32`、`overscan` 預設 `5`、`on_scroll` 預設 `None`。Vue 形態以 Vue 的拼法接收同樣欄位，且要求 `data`。

## 視窗，以及它如何移動

`height` 是 CSS 字串而不是數字：兩半都為視窗區的行內樣式逐字保留它，同時也解析它來算放得下幾列（`container_height / item_height`，向上取整）。解析是 Rust 形態的 `height.parse::<f64>().unwrap_or(400.0)`，Vue 半鏡像了**完整的 `f64` 語法**：**無單位**的十進位（可帶指數）解析得了，`inf` / `infinity` / `nan`（大小寫不敏感、可帶正負號）也行——`"NaN"` 解析成 NaN，`"inf"` 解析成 ±Infinity；其餘一切——預設的 `"400px"`、所有帶單位的（`"60vh"`、`"24rem"`）與空字串——解析失敗，回落到 `400.0`。之後的計算鏡像 Rust 的 `as usize` 飽和轉換：NaN/±Inf 算出的列數會飽和——`"NaN"` 的高度只剩 `overscan` 墊列可見，`"inf"` 的高度把視窗擴到整棵樹。Vue 半跑同一套語法與同一套飽和，所以就算遇到這些奇異值，兩個視窗也同樣移動。間隔物由攤平後的列數定尺寸，所以捲動條反映整棵樹，即使 DOM 裡只有一窗的列。

捲動是兩半用不同配線到達同一個數的地方：位置是 signal/ref，寫它的處理器是視窗區的捲動事件。Rust 處理器**只為 `wasm32` 編譯**（它經平台輔助項 `get_scroll_top_by_selector(".hk-virtual-tree-viewport")` 讀偏移），所以在任何其他目標上它的視窗永不前進；Vue 這一半綁原生 `scroll` 事件並直接讀 `scrollTop`，所以同一個回呼（`onScroll` / `on_scroll`，攜帶偏移）在任何瀏覽器都可用，而在伺服器上根本不觸發。兩個視窗算術是同樣三行：`start = floor(scrollTop / item_height)`、可見列數 `ceil(window / item_height)`，以及兩端補上的 `overscan` 列。

```hikari tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: VirtualTreeNodeData[] = [
  {
    id: "app",
    title: "App",
    disabled: false,
    children: [
      { id: "app-api", title: "API", disabled: false, children: [] },
      { id: "app-worker", title: "Worker", disabled: false, children: [] },
    ],
  },
  { id: "docs", title: "Docs", disabled: false, children: [] },
];
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkVirtualTree data={data} height="120px" itemHeight={32} />
  </div>
);
```

```hikari rust
let data = vec![
    VirtualTreeNodeData { id: "app".to_string(), title: "App".to_string(), disabled: false, children: vec![
        VirtualTreeNodeData { id: "app-api".to_string(), title: "API".to_string(), disabled: false, children: Vec::new() },
        VirtualTreeNodeData { id: "app-worker".to_string(), title: "Worker".to_string(), disabled: false, children: Vec::new() },
    ] },
    VirtualTreeNodeData { id: "docs".to_string(), title: "Docs".to_string(), disabled: false, children: Vec::new() },
];
rsx! {
    VirtualTree { data, height: "120px".to_string(), item_height: 32, class: String::new() }
}
```

快照是靜止圖：沒有捲動，視窗停在偏移 0，而可見槽下方的列根本沒建。

## 列、深度與終於對上的樣式表

一列是帶**與根相同**類別 `hk-virtual-tree` 的 `div`，加上行內絕對定位與持節點 id 的 `data-key` 屬性；裡面 `span.hk-tree-node-content` 持標題。所以根與列共用一個類別名，只能靠根的行內 `overflow: hidden; height: …` 與根上沒有 `data-key` 分辨。深度只到達行內 `padding-left`，所以嵌套是視覺的。`disabled` 加上 `hk-tree-node-disabled` 而**不**阻止該列渲染：列上根本沒有點擊處理器，所以停用節點與啟用節點只有著色可分辨。

在大樹面前用這個之前，列查找值得知道：每個可見列，元件都在整個攤平清單裡搜該節點的 id 以還原它的索引——每次渲染每個可見列一次 O(n) 掃描，所以成本隨樹長大，那正是這個元件該避免的事。重複的 id 在兩半裡都塌到第一次出現的槽上。

**樣式表的歷史：** crate 自己的樣式表（`styles/components/virtual-scroll.scss`）為這個元件從不發出的 `hk-virtual-scroll-*` 名字設定樣式——這個不匹配讓 Rust 的列一直沒被畫。那份舊樣式表已隨鏡像波退役，Rust 這一半現在直接從註冊表編譯 vendored 鏡像樣式表（`vue-mirror/components/HkVirtualTree.scss`）：匹配執行期標記的那份樣式表是這個家族唯一的繪製來源，兩半都從它渲染。

```hikari tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: VirtualTreeNodeData[] = [
  {
    id: "top",
    title: "Root",
    disabled: false,
    children: [
      { id: "child", title: "Child", disabled: false, children: [] },
      { id: "off", title: "Disabled child", disabled: true, children: [] },
    ],
  },
];
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkVirtualTree data={data} height="160px" itemHeight={36} overscan={5} />
    <HkVirtualTree data={data} height="160px" itemHeight={36} overscan={0} class="host-virtual" />
  </div>
);
```

```hikari rust
let data = vec![
    VirtualTreeNodeData { id: "top".to_string(), title: "Root".to_string(), disabled: false, children: vec![
        VirtualTreeNodeData { id: "child".to_string(), title: "Child".to_string(), disabled: false, children: Vec::new() },
        VirtualTreeNodeData { id: "off".to_string(), title: "Disabled child".to_string(), disabled: true, children: Vec::new() },
    ] },
];
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        VirtualTree { data: data.clone(), height: "160px".to_string(), item_height: 36, overscan: 5, class: String::new() }
        VirtualTree { data, height: "160px".to_string(), item_height: 36, overscan: 0, class: "host-virtual".to_string() }
    }
}
```

## 呼叫方該規劃的行為

- **每個節點都可見。** 沒有方式篩選、折疊或隱藏分支；要顯示部分樹，請交進剪過的 `data`。
- **視窗在資料已知之前就定好了尺寸——高度一變兩半就分道。** Rust 半把 `container_height` 一次釘死（memo 不再讀 `height`），執行期改 `height` 不會重新推導可見列數；Vue 半對 `height` 反應式地重新解析（`computed`），同樣的改動會移動它的視窗。
- **捲動回報由環境閘控。** Rust 這一半只在 wasm 下回報；Vue 這一半在每次真的捲動事件上回報。靜態快照在兩半裡都渲染視窗零——那就是本頁沒有互動範例的原因。
- **偏移是逐節點的，不是逐視窗的。** 可見列從它們在攤平清單裡的絕對索引渲染，所以切片是**所有**列的視窗、從捲動偏移附近開始——起始之上的 `overscan` 列每次渲染都包含，而比視窗短的樹完整渲染。
- **沒有載入或空狀態。** 空 `data` 在兩半裡都渲染帶零高間隔物的外殼。

```hikari tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: VirtualTreeNodeData[] = Array.from({ length: 12 }, (_, index) => ({
  id: `node-${index}`,
  title: `Row ${index}`,
  disabled: false,
  children: [],
}));
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkVirtualTree data={data} height="96px" itemHeight={24} />
    <HkVirtualTree data={data} height="96px" itemHeight={24} />
  </div>
);
```

```hikari rust
let data = (0..12)
    .map(|index| VirtualTreeNodeData {
        id: format!("node-{index}"),
        title: format!("Row {index}"),
        disabled: false,
        children: Vec::new(),
    })
    .collect::<Vec<_>>();
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        VirtualTree { data: data.clone(), height: "96px".to_string(), item_height: 24, class: String::new() }
        VirtualTree { data, height: "96px".to_string(), item_height: 24, class: String::new() }
    }
}
```

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `data` | `Array as PropType<VirtualTreeNodeData[]>` | — | ✓ |
| `height` | `String` | `"400px"` | — |
| `itemHeight` | `Number` | `32` | — |
| `overscan` | `Number` | `5` | — |
| `class` | `String` | `""` | — |
| `onScroll` | `Function as PropType<(scrollTop: number) => void>` | `undefined` | — |

### Rust

**屬性** — `VirtualTree`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `data` | `Vec<VirtualTreeNodeData>` | `[]` | — |
| `height` | `String` | `"400px".to_string()` | — |
| `item_height` | `u32` | `32` | — |
| `overscan` | `u32` | `5` | — |
| `class` | `String` | `""` | — |
| `on_scroll` | `Option<EventHandler<f64>>` | `None` | — |

<!-- api:end -->

## 無障礙

- **根不是具名區域。** 根是沒有 `role="tree"`、沒有 `aria-label` 的純 `div.hk-virtual-tree`；列同樣不帶 `role="treeitem"` 也沒有 `aria-level`。螢幕閱讀器得到的是含文字的 `div` 串，嵌套只由內距表達——而列共用根的類別名，所以連宿主側選擇器也無法在沒有 `data-key` 之下分辨兩者。
- **視窗區不是鍵盤使用者進得去的捲動區域。** 捲動器是 `overflow-y: auto` 而沒有 `tabindex` 的 `div.hk-virtual-tree-viewport`，所以它不是焦點停靠點；視窗還沒渲染的列根本不在無障礙樹裡——被播報的內容隨指標使用者捲動而變。
- **沒有列可聚焦，也沒有東西被選取或展開。** 任何地方都沒有 `aria-selected`、`aria-expanded` 或 `aria-disabled`，而 `disabled` 由無作用的類別名承載，所以停用節點被播報得與啟用節點一模一樣。
- 間隔物（`position:absolute; height: rows × item_height; pointer-events: none`）是空 `div`；它對讀者無害，但它是唯一告訴頁面清單有多長的元素，而它不被暴露。
- 因為 DOM 裡只有可見視窗存在，**頁內尋找與螢幕閱讀器的「全部讀出」只看到清單的一小部分**。可存取的大清單，宿主需要自己的控制項（篩選、分頁器）而不是純虛擬化器。

## 相關元件

- [Tree](./tree.md) —— 支援的樹，帶折疊、選取與鍵盤游標。
- [TreeNode](./tree-node.md) —— 這個元件所攤平的舊版節點標記。
- [JsonTree](./json-tree.md) —— JSON 檢視器，帶真的 `role="tree"` 根。
- [DragDropTree](./drag-drop-tree.md) —— 同一套樹資料想法上的舊版重排表面。
