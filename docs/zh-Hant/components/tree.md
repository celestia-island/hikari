---
title: 樹
icon: list-tree
component:
  layer: layer2
  group: trees
  order: 10
  vue: HkTree
  rust: Tree
---

# Tree 樹

`HkTree` 是函式庫的巢狀列視圖：你交給它節點陣列（`{ id, label, children }` 加四個繪製欄位），它為每個可見節點渲染一個 `div.hk-tree-row`，只遞迴進開著的節點。每列是一個雪佛龍切換、選填前導圖示與標籤——或者帶 `tag` / `tagLabel` 時，標籤旁或取代標籤的語氣晶片。**同一份樣式表**兩側都出貨（`HkTree.scss`，vendored 進 Rust crate 並防漂移），所以兩種形態畫得一樣。

- 內容是 **JSON** 的節點——帶型別提示與點擊複製地顯示物件或陣列——是 [JsonTree](./json-tree.md)；本頁是一般列樹。
- 舊版樹表面（[TreeNode](./tree-node.md)、[VirtualTree](./virtual-tree.md)、[DragDropTree](./drag-drop-tree.md)）是各自帶資料型別的獨立元件，如今每一種都以舊版對等的鏡像形態在**兩半**出貨（`HkTreeNode` / `TreeNode`、`HkVirtualTree` / `VirtualTree`、`HkDragDropTree` / `DragDropTree`）——存在是為了讓 Rust 頁面與 Vue 頁面畫出同樣的列，而不是新表面的首選。
- 列文法與 [NavItem](./nav-item.md) 用於側欄連結的是同一套——雪佛龍格、由 `data-size` 階梯決定尺寸的圖示格（14/16/18px）、省略號標籤——但導覽列導覽而樹列展開。

## 匯入

```tsx
import { HkTree, type TreeNode, type TreeSize } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Tree, TreeItem, TreeSize, TreeSelectionState
use hikari_components::prelude::*; // TreeProps, rsx!, VNode, Icon, MdiIcon
```

Rust 形態是普通函式 `Tree(TreeProps { … })`，而它是**受控**元件：Vue 把開啟集合留在本機 `ref<Set>`，鏡像把它當 `expanded_keys` prop 接收並經由 `on_toggle` 回報每次轉換。`TreeItem`（列資料）與 `tree_*` 輔助項只由 crate 根發布——它們**不在** prelude，所以上方匯入區塊要緊。在 `rsx!` 裡每個 prop 都可以省略，包括 `nodes`；空樹渲染根，別的沒有。

## 展開與收合

Vue 裡開啟集合是私有的：`expanded` 是 setup 時建立的 `ref<Set<string>>`，雪佛龍按壓翻轉它並以節點負載發出 `toggle`，而除了 `defaultExpandAll` 沒有 prop 能讀或種下它——後者**一次**種下**每個父節點**：走訪在掛載時跑、`nodes` 改變時再跑，但 `ensureExpanded` 在集合非空時立刻退出（`if (expanded.value.size > 0) return;`）。手工全收合，下一次 `nodes` 更新會重新展開整棵樹；就地改陣列，`watch` 根本不會觸發。

鏡像也保不住那個集合（`use_signal` 每次渲染都配一個新 signal），所以 `expanded_keys` 是狀態而 `on_toggle` 交給你被按那列的 **id**。摺疊本身是**原生**的（W289）：可展開節點渲染為 `<details class="hk-tree-node" [open]>`，整列落在 `<summary class="hk-tree-row">` 上，子節點在 `div.hk-tree-children` 裡，所以靜態 `render_to_html()` 內嵌——文件頁也在內——無需執行期即可摺疊，含鍵盤。`summary` 自帶的 `onclick` 與原生摺疊並存、從不阻止它：執行期宿主仍收到該列的 `on_select` + `on_active_change`，並且在 `expand_on_click` 下收到摺疊（或延遲 `on_load`）請求，然後重繪它的受控幀；靜態內嵌丟掉處理器、讓瀏覽器去摺。與 Vue 逐狀態樹的一個有意 DOM 差異：關閉節點的子節點**始終在 DOM 裡**（關閉的 `<details>` 原生隱藏它們）——這正是靜態頁面可摺疊的前提。Vue 的 `defaultExpandAll` 沒有 prop 對應件——受控元件無法自己種下——所以呼叫一次 `tree_expandable_keys(&nodes)` 並把結果當 `expanded_keys` 傳；那是 Vue 所跑的同一趟文件順序走訪，而它包含一個還沒載入任何東西的延遲父節點。

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import { FileCode, FolderOpen, Package } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "280px" };

const nodes = [
  { id: "app", label: "App", icon: Package, children: [
    { id: "app-api", label: "API", icon: FileCode },
    { id: "app-worker", label: "Worker", icon: FolderOpen, children: [
      { id: "app-worker-jobs", label: "Jobs" },
    ] },
  ] },
  { id: "docs", label: "Docs", icon: FileCode },
];

export default () => (
  <div style={frame}>
    <HkTree nodes={nodes} defaultExpandAll />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreeItem::new("app", "App").icon(MdiIcon::Package).children(vec![
        TreeItem::new("app-api", "API").icon(MdiIcon::FileEdit),
        TreeItem::new("app-worker", "Worker").icon(MdiIcon::Layers).children(vec![
            TreeItem::new("app-worker-jobs", "Jobs"),
        ]),
    ]),
    TreeItem::new("docs", "Docs").icon(MdiIcon::FileEdit),
];
// `defaultExpandAll` equivalent: every parent, in document order.
let open = tree_expandable_keys(&nodes);
rsx! {
    Tree { nodes, expanded_keys: open }
}
```

上面的快照是靜止圖：Rust 形態畫出交給它的開啟狀態，不執行任何*處理器*。因為摺疊是原生 `<details>`，在瀏覽器裡按下容器的 summary 確實會打開它；兩個狀態仍作為兩幀展示，好讓靜態讀者都看到。

## 點擊行為與選取

列按壓以節點負載發出 `select`；`expandOnClick` 時它**也**切換父節點，所以同一次按壓同時選取與開啟。雪佛龍按壓是分開的並停止傳播（列處理器永看不到它），所以雪佛龍按壓切換而不選取。

鏡像保留兩個名字但把負載改成列 **id**（`on_select` / `on_toggle`，都是 `EventHandler<String>`），並加上 Vue 沒有的選取狀態：Vue 只發出，什麼都不畫也不保持集合。`selected_keys` 是受控 prop，已選列回報 `data-selected` 與 `aria-selected="true"`，而父節點經由 `tree_selection_state` 把子樹捲成 `data-selection="all|partial"`。兩個標記都對繪製無作用——標準樣式表沒有已選列或核取方塊規則——所以列上沒有核取方塊標記；請取用子類別自己畫那個狀態。

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "280px" };

const nodes = [
  { id: "app", label: "App", children: [
    { id: "app-api", label: "API" },
    { id: "app-worker", label: "Worker" },
  ] },
  { id: "docs", label: "Docs" },
];

export default () => (
  <div style={frame}>
    <HkTree nodes={nodes} expandOnClick />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreeItem::new("app", "App").children(vec![
        TreeItem::new("app-api", "API"),
        TreeItem::new("app-worker", "Worker"),
    ]),
    TreeItem::new("docs", "Docs"),
];
rsx! {
    Tree {
        nodes,
        expand_on_click: true,
        expanded_keys: vec!["app".to_string()],
        selected_keys: vec!["app-api".to_string()],
    }
}
```

## 狀態、晶片與尺寸

`status` 是自由格式繪製 token，以 `data-status` 落在列上；樣式表知道其中六個——`completed`（變暗、標籤劃線）、`failed`（危險文字）、`in_progress` / `running`（中等字重）、`warning`（警告文字）與 `muted`（變暗）——任何其他字串就是無作用。`tag` 把標籤本身變成晶片、`tagLabel` 保留純標籤並在前面加晶片；兩者都設時 `tagLabel` 勝。`size` 是 `xs` / `sm` / `md`，兩側都預設 **`sm`**（列高 22 / 28 / 34px，標籤 0.75 / 0.75 / 0.875rem）。

Rust 一側差的是型別而不是行為：`icon` 是具型別的 `MdiIcon`，以 Vue 的 `size: 13` 畫出而不是元件；`TreeItem` 的子節點是 `Vec<TreeItem>` 而不是選填陣列；而舊版 `TreeNodeData::disabled` 欄位不見了——Vue 用 `status` 表達「非作用中」，那是樣式表真的會畫的。

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "300px", display: "grid", gap: "16px" };

const nodes = [
  { id: "run", label: "Build", status: "running", tagLabel: "v2" },
  { id: "done", label: "Lint", status: "completed" },
  { id: "fail", label: "Tests", status: "failed" },
  { id: "note", label: "Draft", status: "muted", tag: true },
];

export default () => (
  <div style={frame}>
    <HkTree nodes={nodes} size="sm" />
    <HkTree nodes={nodes} size="md" />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreeItem::new("run", "Build").status("running").tag_label("v2"),
    TreeItem::new("done", "Lint").status("completed"),
    TreeItem::new("fail", "Tests").status("failed"),
    TreeItem::new("note", "Draft").status("muted").tag(),
];
rsx! {
    div { style: "width:300px;display:grid;gap:16px",
        Tree { nodes: nodes.clone(), size: TreeSize::Sm }
        Tree { nodes, size: TreeSize::Md }
    }
}
```

## 互動：雪佛龍，以及鏡像加的游標

Vue 完全沒有鍵盤支援：樹根不取焦點、列是純 `div`，而打開節點的唯一方式是它的雪佛龍。鏡像在可聚焦根上加標準樹游標（`role="tree"`、`tabindex="0"`、`aria-activedescendant` 指向宿主前綴的列 id）：ArrowDown / ArrowUp 走過扁平清單不繞回，ArrowRight 打開關著的父節點、否則步進開著的，ArrowLeft 關掉開著的父節點、否則步出到它，Home / End 跳兩端，Enter 或 Space 選取。解析住在 `tree_keydown_action` 並經由 `on_active_change` 回報；`id_prefix` 在多棵樹共用一頁時讓列 id 保持唯一。

列點擊也回報作用中列，所以游標跟隨指標，而宿主永不必分別接兩者。Rust 形態裡這兩個回報（`on_select`，再 `on_active_change`）對容器列掛在 summary 的 `onclick` 上、對葉列掛在列 `div` 的 `onclick` 上；在 `expand_on_click` 下，容器點擊還會請求摺疊（`on_toggle`），或對尚未載入任何東西的父節點請求延遲載入（`on_load`）。

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "8px", width: "280px" };
const logLine: CSSProperties = { fontFamily: "var(--font-mono)", fontSize: "12px" };

const nodes = [
  { id: "app", label: "App", children: [
    { id: "app-api", label: "API" },
    { id: "app-worker", label: "Worker", children: [{ id: "jobs", label: "Jobs" }] },
  ] },
  { id: "docs", label: "Docs" },
];

const log = ref("press a chevron");

export default () => (
  <div style={frame}>
    <div style={logLine}>{log.value}</div>
    <HkTree
      nodes={nodes}
      onToggle={(node: { id: string }) => { log.value = `toggle ${node.id}`; }}
      onSelect={(node: { id: string }) => { log.value = `select ${node.id}`; }}
    />
  </div>
);
```

Rust 形態只是宣告式的——快照不執行處理器——所以同樣的狀態靠傳宿主本來會存的 props 到達。原生 `<details>` 摺疊是靜態快照在瀏覽器裡*確實*會回應的唯一互動；其餘一切（選取、啟用、受控摺疊）都需要執行期宿主。

## 延遲載入與可見清單

延遲載入是鏡像擴充：Vue 永遠收到整棵樹。以 `.expandable()` 建的節點宣告為還沒載入任何東西的父節點、渲染父雪佛龍，而對它的**擴充請求**在 `lazy` 開著時發出 `on_load` 一次——那是唯一的抓取觸發器。`loading_keys` 把正在抓取的列標為 `data-loading`，那是對繪製無作用的（樣式表沒有轉圈）。元件裡什麼都不配也不記：宿主填 `children` 並丟掉 key。`tree_ancestor_path` 給節點的祖先好讓宿主打開通往它的鏈；`tree_subtree_keys` 給節點的整個子樹，那是選取捲起所消費的。

```hikari rust
let nodes = vec![
    TreeItem::new("app", "App").children(vec![
        TreeItem::new("app-api", "API"),
        TreeItem::new("app-worker", "Worker").expandable(),
    ]),
    TreeItem::new("docs", "Docs"),
];
let loaded = vec![tree_subtree_keys(&nodes[0])];
rsx! {
    div { style: "display:grid;gap:16px",
        Tree {
            nodes: nodes.clone(),
            lazy: true,
            expanded_keys: vec!["app".to_string()],
            loading_keys: loaded[0].clone(),
        }
        Tree {
            nodes,
            lazy: true,
            expanded_keys: vec!["app".to_string()],
            loading_keys: loaded[0].clone(),
            id_prefix: "second-".to_string(),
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
| `nodes` | `Array as PropType<TreeNode[]>` | `() => []` | — |
| `size` | `String as PropType<TreeSize>` | `"sm"` | — |
| `defaultExpandAll` | `Boolean` | `false` | — |
| `indent` | `Number` | `16` | — |
| `expandOnClick` | `Boolean` | `false` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `select` | `TreeNode` |
| `toggle` | `TreeNode` |

### Rust

**屬性** — `Tree`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `nodes` | `Vec<TreeItem>` | `[]` | The roots (Vue: `nodes`, default `[]`). |
| `size` | `TreeSize` | `TreeSize::Sm` | Size step, carried as the root's `data-size`. |
| `indent` | `u32` | `16` | Indent step in px (Vue: `indent`, default 16). |
| `expand_on_click` | `bool` | `false` | A row click also toggles a parent (Vue: `expandOnClick`). |
| `expanded_keys` | `Vec<String>` | `[]` | Controlled open ids (Vue: the local `expanded` set). |
| `selected_keys` | `Vec<String>` | `[]` | Controlled selected ids (mirror extension — Vue emits `select` only). |
| `active_key` | `Option<String>` | `None` | The keyboard cursor's row (mirror extension). |
| `lazy` | `bool` | `false` | Lazy-load shell: an expansion request on an unloaded parent emits `TreeProps::on_load`. |
| `loading_keys` | `Vec<String>` | `[]` | Rows whose children the host is fetching (`data-loading`). |
| `id_prefix` | `String` | `""` | Prefix for the row ids (`id_prefix + item.id`), so several trees on one page keep `aria-activedescendant` unique. |
| `on_toggle` | `Option<EventHandler<String>>` | `None` | Fires with the toggled row id (Vue: the `toggle` emit, node payload). |
| `on_select` | `Option<EventHandler<String>>` | `None` | Fires with the selected row id (Vue: the `select` emit, node payload). |
| `on_active_change` | `Option<EventHandler<String>>` | `None` | Fires with the row id the cursor moved to (mirror extension). |
| `on_load` | `Option<EventHandler<String>>` | `None` | Fires with a lazy parent's id when its children should be fetched (mirror extension). |
| `class` | `String` | `""` | Appended to `div.hk-tree`. |

<!-- api:end -->

## 無障礙

- 根是 `role="tree"` 配 `tabindex="0"` 且沒有自己的無障礙名稱——沒有 `aria-label` prop，所以樹被播報為無名樹。請從周圍標題命名它，或在它上方的宿主標記裡放標籤。
- 每列是帶 `aria-level` 的 `role="treeitem"`。開著節點的子節點住在 `div.hk-tree-children` 裡且**包進** `role="group"`（ARIA 樹狀結構 `treeitem > group > treeitem`），所以輔助技術既得到層號，也得到一個宣告的群組邊界；導引線是裝飾 CSS。
- 雪佛龍 `span` 兩種形態都沒有 `aria-expanded` 也沒有標籤：開啟狀態是 `data-open` 屬性與旋轉的字形，那只是視覺的。**Rust 裡容器列是原生 `<summary aria-expanded>`**：可聚焦、可用 Enter / Space 摺疊、從 `<details>` 元件自身的語意播報（靜態內嵌在使用者摺疊時不會重新同步 `aria-expanded` 屬性——原生 disclosure 的播報才是權威的），此外還有樹游標（ArrowRight / ArrowLeft）。Vue 裡列是純 `div`、完全沒有鍵盤路徑——Rust 鏡像在這一點上領先於 Vue 半邊。
- Vue 裡樹中沒有東西可聚焦——根不取 Tab 停靠點，列也不是控制項——所以 Vue 樹僅限指標。鏡像的可聚焦根、`aria-activedescendant` 與游標是可存取的路径，而 `aria-selected` / `data-selected` 是唯一被播報的選取事實。
- 圖示格是沒有標籤的裝飾字形，而狀態列只以其標籤文字被播報：`completed` / `failed` / `muted` 永不變成詞，所以需要狀態被說出的宿主必須把它放進標籤或兄弟文字。

## 相關元件

- [JsonTree](./json-tree.md) —— 同一套列文法用在 JSON 負載上：容器、型別提示與點擊複製。
- [NavItem](./nav-item.md) —— 側欄列，帶連結與手風琴分支而不是樹語意。
- [TreeNode](./tree-node.md) —— 舊版節點，帶自己的箭頭／內容／標籤零件，在兩半上鏡像（`HkTreeNode` / `TreeNode`）。
- [DragDropTree](./drag-drop-tree.md) —— 舊版重排表面，在兩半上鏡像（`HkDragDropTree` / `DragDropTree`），當列除了打開還要能移動時。
