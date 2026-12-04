---
title: NavItem 導航項
icon: square-chevron-right
component:
  layer: layer2
  group: navigation
  order: 20
  vue: HkNavItem
  rust: NavItem
---

# NavItem 導覽項

`HkNavItem` 是導覽清單的一列——而它依這一列*是什麼*挑元素：頁內動作是 `<button>`、目的地是 `<a>`、或子節點是片段連結的手風琴群組。三個分支共用一套列文法（度量 token 來自函式庫的選單項目樣式表），所以由這些列組成的側欄，不論每列連到哪裡，都保持同一個高度、圖示格與懸停底色。

- 一列是一個目的地或一個群組。把列疊成應用側欄、替你設定作用中路由並發出導覽事件的帶是 [NavSidebar](./nav-sidebar.md)。
- 一疊列所在的捲動面板是 [Sidebar](./sidebar.md)；本頁只涵蓋列。
- 尾端雪佛龍是函式庫圖示集的右雪佛龍，在群組開啟時旋轉四分之一圈；群組控制項就是這一列本身，不是另外的展開按鈕。

## 匯入

```tsx
import { HkNavItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // NavItem, NavItemChild, NavItemKind
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon, EventHandler, MouseEvent
```

Rust 形態是普通函式 `NavItem(NavItemProps { … })`。在 `rsx!` 裡每個 prop 都可以省略。鏡像把 Vue 的 `children` 陣列 prop 改名為 `sub_items`——`children` 保留它的插槽意義（Vue 的預設插槽）——而它把兩塊 Vue 內部狀態搬到 props 上，那是下方第三節的主題。

## 一列渲染哪個元素

分支以固定順序決定：非空的子列清單勝過 `to`，`to` 勝過 `href`，而兩者都沒有的列是單純按鈕。那個分支不只影響標記：

- `to` 分支在 `active` 時帶 `aria-current="page"`，`href` 分支不帶；
- 兩個錨點分支都發出 `click`，而停用錨點保留它的 `href` 形狀但變暗並吞掉按壓（`aria-disabled` 加上樣式表的閘門），停用按鈕則帶原生 `disabled` 屬性，因此被 Tab 順序跳過；
- 群組分支在它的按鈕周圍渲染包裝 `div`，而子節點只在群組開著時存在。

每個 `to` / `href` 都過函式庫的 URL 允許清單（`http:`、`https:`、`mailto:`、`tel:`、`/` 開頭的根路徑、`#` 片段與 `./` / `../` 通過；其他任何東西變成無作用的 `"#"`）。子列是例外：它們永遠連到同一份文件的 `#<child.id>`，因為片段帶不了 scheme。

```hikari tsx
import { HkNavItem } from "@celestia-island/hikari";
import { Cable, LayoutDashboard } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", maxWidth: "240px" };

export default () => (
  <div style={list}>
    <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }}>
      Overview
    </HkNavItem>
    <HkNavItem href="https://example.com/docs">Docs</HkNavItem>
    <HkNavItem disabled v-slots={{ icon: () => <Cable size={16} /> }}>
      Connections
    </HkNavItem>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:4px;max-width:240px",
        NavItem {
            active: true,
            to: Some("/dashboard".to_string()),
            icon_slot: Some(rsx! { Icon { icon: MdiIcon::ViewDashboard, size: 16 } }),
            "Overview"
        }
        NavItem {
            href: Some("https://example.com/docs".to_string()),
            "Docs"
        }
        NavItem {
            disabled: true,
            icon_slot: Some(rsx! { Icon { icon: MdiIcon::SwapHorizontal, size: 16 } }),
            "Connections"
        }
    }
}
```

## 圖示與標籤插槽

列的內容是兩個插槽，各自只在帶東西時包進自己的 span：`icon` 放前導字形，`default` 放標籤。樣式表擁有圖示格（16px）並對標籤做省略號，所以長名稱被截斷而不是把列撐寬。

子列有自己的第三格：`badge`，一顆推到行尾的小藥丸。徽章只存在於子列——Vue 的 `NavItemChild` 是唯一讀它的地方——所以需要計數的頂層列，請把計數放進標籤插槽。

在 Rust 鏡像裡圖示是具型別的 `MdiIcon` 而不是元件，而 `icon_slot: Some(empty_vnode())` 刻意保留一個空圖示格，那是 Vue 的插槽存在性測試在插槽函式什麼都沒回傳時的行為。

```hikari tsx
import { HkNavItem } from "@celestia-island/hikari";
import { FolderOpen, Layers } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", maxWidth: "240px" };

export default () => (
  <div style={list}>
    <HkNavItem
      children={[
        { id: "alpha", label: "Alpha", active: true, badge: "3" },
        { id: "beta", label: "Beta" },
      ]}
    >
      Environments
    </HkNavItem>
    <HkNavItem v-slots={{ icon: () => <FolderOpen size={16} /> }}>Exports</HkNavItem>
    <HkNavItem v-slots={{ icon: () => <Layers size={16} /> }}>A label long enough to be truncated by the row</HkNavItem>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:4px;max-width:240px",
        NavItem {
            sub_items: vec![
                NavItemChild { id: "alpha".to_string(), label: "Alpha".to_string(), active: true, badge: Some("3".to_string()), ..Default::default() },
                NavItemChild { id: "beta".to_string(), label: "Beta".to_string(), ..Default::default() },
            ],
            "Environments"
        }
        NavItem {
            icon_slot: Some(rsx! { Icon { icon: MdiIcon::BookOpen, size: 16 } }),
            "Exports"
        }
        NavItem {
            icon_slot: Some(rsx! { Icon { icon: MdiIcon::Layers, size: 16 } }),
            "A label long enough to be truncated by the row"
        }
    }
}
```

## 手風琴群組，以及驅動它的兩種方式

在 Vue 裡手風琴群組的開啟狀態是私有的：元件持有起始為關閉的 `expanded` ref，群組按鈕翻轉它，而子列出現在群組裡面。外面的任何東西都讀不到那個狀態，也沒有事件回報翻轉——按鈕按壓也永不到達 `click` emit（執行的是群組自己的處理器而不是列的處理器）。所以必須知道群組是否開著的宿主，在 Vue 無法從這個元件拿到；它用自帶子清單重新渲染群組，或使用自己的手風琴標記。

Rust 鏡像無法把那狀態留在元件裡——框架的元件內容體鉤子是渲染作用域的——所以它把旗標暴露成受控 prop：`expanded` 說明群組是否以開啟狀態渲染，而按壓以它*將會*取的值（`!expanded`）呼叫 `on_toggle`。宿主儲存那個旗標並傳回來。同樣的約束帶來另外兩處鏡像差異：Vue 測子陣列的存在性，所以空 `[]` 仍渲染手風琴外殼，而鏡像測空（Rust 的 `Vec` 分不出「缺席」與「空」）；而箭頭字形是函式庫圖示的標記，掛在對繪製無作用的宿主上，那是渲染細節而不是行為差異。

因為鏡像不擁有狀態，帶 `sub_items` 且 `expanded: false` 的 `NavItem` 在下面的快照裡渲染收合外殼與沒有子節點——在宿主翻轉旗標之前，雪佛龍是兩列之間唯一看得見的差別。

```hikari tsx
import { HkNavItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", maxWidth: "240px" };

export default () => (
  <div style={list}>
    <HkNavItem
      children={[
        { id: "alpha", label: "Alpha", active: true, badge: "3" },
        { id: "beta", label: "Beta" },
      ]}
    >
      Environments
    </HkNavItem>
    <HkNavItem children={[]}>An empty group still renders the shell</HkNavItem>
  </div>
);
```

```hikari rust
let toggles = EventHandler::new(|_expanded: bool| {});

rsx! {
    div { style: "display:grid;gap:4px;max-width:240px",
        NavItem {
            sub_items: vec![
                NavItemChild { id: "alpha".to_string(), label: "Alpha".to_string(), active: true, badge: Some("3".to_string()), ..Default::default() },
                NavItemChild { id: "beta".to_string(), label: "Beta".to_string(), ..Default::default() },
            ],
            expanded: true,
            on_toggle: Some(toggles.clone()),
            "Environments"
        }
        NavItem {
            sub_items: vec![
                NavItemChild { id: "alpha".to_string(), label: "Alpha".to_string(), active: true, badge: Some("3".to_string()), ..Default::default() },
                NavItemChild { id: "beta".to_string(), label: "Beta".to_string(), ..Default::default() },
            ],
            on_toggle: Some(toggles.clone()),
            "Environments (collapsed)"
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
| `active` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `to` | `String` | `undefined` | — |
| `href` | `String` | `undefined` | — |
| `children` | `Array as PropType<NavItemChild[]>` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**屬性** — `NavItem`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `active` | `bool` | `false` | Vue: `active` (the row is the current route). |
| `disabled` | `bool` | `false` | Vue: `disabled`. |
| `to` | `Option<String>` | `None` | Vue: `to` — the route target; renders an anchor that also carries `aria-current="page"` while active. |
| `href` | `Option<String>` | `None` | Vue: `href` — a link target without `aria-current`. |
| `sub_items` | `Vec<NavItemChild>` | `[]` | Vue: the `children` ARRAY prop — the child rows of the accordion branch (see the header delta on the rename). |
| `expanded` | `bool` | `false` | The accordion flag (Vue: the local `expanded` ref); controlled here. |
| `icon_slot` | `Option<Element>` | `None` | The icon slot (Vue: `slots.icon`). |
| `children` | `Element` | `(empty)` | The default slot (Vue: `slots.default`, the row label). |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | The `click` emit (Vue: `emits: { click }`). |
| `on_toggle` | `Option<EventHandler<bool>>` | `None` | The accordion toggle; it fires with the NEW value (Vue's group button flips its own ref instead of emitting). |
| `class` | `String` | `""` | Fallthrough host class (Vue: the `class` attr merge on the branch root). |

<!-- api:end -->

## 無障礙

- 元素跟隨這一列的工作，所以原生語意免費得到：按鈕用 Enter 或 Space 按、連結用 Enter 跟隨，而停用狀態經由 `disabled`（按鈕）或 `aria-disabled`（錨點）到達輔助技術。
- `to` 列的 `active` 加上 `aria-current="page"`。`href` 列或純按鈕上的同一個 `active` 只改視覺——那些分支沒有當前頁語意——所以標示當前位置的列應該用 `to` 建。
- 群組按鈕是由標籤插槽標示的 `<button type="button">`，而雪佛龍以類別旋轉而不是被播報；按鈕在兩種形態都不帶 `aria-expanded`，所以手風琴群組的開關狀態今天只是視覺的。
- 焦點環畫在列自己的盒子裡（`outline-offset: -2px`），那讓坐在內縮子節點區裡的子列仍看得見它。
- 停用錨點雖無法跟隨，仍在 Tab 順序裡；停用按鈕不在。一列不可用而不是到不了時，請刻意挑分支。

## 相關元件

- [NavSidebar](./nav-sidebar.md) —— 這些列的現成帶，帶路由比對與導覽事件。
- [Sidebar](./sidebar.md) —— 持有一疊列的捲動面板，帶選填的圖示軌道。
- [Breadcrumb](./breadcrumb.md) —— 橫向軌跡，用於頁面之上的階層而不是頁內的導覽。
- [SidebarRailToggle](./sidebar-rail-toggle.md) —— 把一疊列收合到圖示軌道的圓形控制項。
