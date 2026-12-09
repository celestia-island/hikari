---
title: 導航側欄
icon: panel-left
component:
  layer: layer2
  group: navigation
  order: 30
  vue: HkNavSidebar
  rust: NavSidebar
---

# NavSidebar 導覽側欄

`HkNavSidebar` 是現成的導覽帶：每個應用路由給一個條目，它就每條渲染一列、標記路由等於當前路由的那一列，並把按壓回報成帶目標路由的導覽事件。它是從路由陣列到可用側欄的最短路徑——列是 [NavItem](./nav-item.md)，所以這條帶繼承那套列文法，而它周圍的面板是 [Sidebar](./sidebar.md)。

- 當導覽是你的——群組、頁首、頁腳、可收合的圖示軌道——請在 [Sidebar](./sidebar.md) 裡直接用 [NavItem](./nav-item.md) 建列；這個元件永遠渲染一份扁平清單。
- 這條帶的路由以純字串比較，所以它適合自己擁有路由的宿主。頁面之上的祖先軌跡是 [Breadcrumb](./breadcrumb.md) 的事。
- 它有兩個 prop 不做名字所暗示的事——`collapsed` 在 Vue 什麼都不改，而 Rust 形態渲染沒有面板的帶。兩者都在下方記載，而不是留給你發現。

## 匯入

```tsx
import { HkNavSidebar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // NavSidebar, NavSidebarItem
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 形態是普通函式 `NavSidebar(NavSidebarProps { … })`；Vue 的 `navItems` prop 在那裡是 `items`。在 `rsx!` 裡每個 prop 都可以省略，而省略的清單渲染空帶。

## 項目、作用中路由與徽章

每個條目是 `{ key, icon, label, route, disabled?, badge? }`。`icon` 是*名稱*——元件自己圖示表的二十個 key 之一（`chart`、`plug`、`bot`、`cpu`、`zap`、`folder`、`radio`、`monitor`、`box`、`link`、`key`、`shield`、`bar`、`gauge`、`mic`、`settings`、`panels`、`bell`、`share`、`manifest`）——不是字形元件的名字；表外的 key 不畫圖示但保留空圖示格，所以標籤保持對齊。

`currentRoute` 以完全字串相等與每個條目的 `route` 比較：沒有前綴比對、沒有尾斜線正規化，所以 `/dashboard/` 與 `/dashboard` 是不同的路由。按壓以被按條目的路由發出 `navigate`——這條帶自己永不改作用中列，所以是否讓路由生效由宿主決定。

`badge` 在標籤之後渲染一顆小藥丸，無障礙名稱是「‹badge› pending」（「3 pending」）。徽章字串為空時它被略過。在 Vue 裡那個標籤文字是硬寫英文；Rust 形態經由翻譯 bundle 渲染同樣的文字（`components.hk.navSidebar.badgePending`，`"{badge} pending"`），所以那裡的宿主可以翻譯它。

```hikari tsx
import { HkNavSidebar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const items = [
  { key: "overview", icon: "chart", label: "Overview", route: "/dashboard", badge: "3" },
  { key: "connections", icon: "plug", label: "Connections", route: "/connections" },
  { key: "keys", icon: "key", label: "API keys", route: "/keys" },
  { key: "billing", icon: "gauge", label: "Billing", route: "/billing", disabled: true },
  { key: "mystery", icon: "nope", label: "Unknown icon key", route: "/mystery" },
];
const frame: CSSProperties = { width: "224px" };

export default () => (
  <div style={frame}>
    <HkNavSidebar navItems={items} currentRoute="/dashboard" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:224px",
        NavSidebar {
            items: vec![
                NavSidebarItem { key: "overview".to_string(), icon: "chart".to_string(), label: "Overview".to_string(), route: "/dashboard".to_string(), badge: Some("3".to_string()), ..Default::default() },
                NavSidebarItem { key: "connections".to_string(), icon: "plug".to_string(), label: "Connections".to_string(), route: "/connections".to_string(), ..Default::default() },
                NavSidebarItem { key: "keys".to_string(), icon: "key".to_string(), label: "API keys".to_string(), route: "/keys".to_string(), ..Default::default() },
                NavSidebarItem { key: "billing".to_string(), icon: "gauge".to_string(), label: "Billing".to_string(), route: "/billing".to_string(), disabled: true, ..Default::default() },
                NavSidebarItem { key: "mystery".to_string(), icon: "nope".to_string(), label: "Unknown icon key".to_string(), route: "/mystery".to_string(), ..Default::default() },
            ],
            current_route: "/dashboard".to_string(),
        }
    }
}
```

## 面板，以及為什麼 `collapsed` 什麼都不做

在 Vue 裡這條帶掛在 `<HSidebar width="224px">` 裡：面板外觀、捲動內容體與框線是 [Sidebar](./sidebar.md) 的，而這個元件只提供 `<nav>` 與它的列。那個寬度是元件裡的字面量，所以這條帶在宿主給它的任何欄裡永遠 224px 寬。

`collapsed` 在這個元件上宣告，然後從未穿進面板——Vue 的渲染只傳 `width`，別的沒有。所以不論旗標怎麼說，這條帶都維持滿寬、標籤可見，而 Rust 形態為表面對等保留這個 prop 並重現同樣的渲染，而不是發明一個 Vue 形態無法展示的收合版面。要圖示軌道，請用 [Sidebar](./sidebar.md) 自己的軌道（它的 `collapsible` / `collapsed` props），或自己建列。

Rust 形態**不**渲染面板：crate 的 `Sidebar` 是一個 Rust crate 原生元件（鏡像之前的原件），所以 `HkSidebar` 的鏡像還不能拿來組合。`NavSidebar` 只渲染 Vue 嵌在面板裡的 `<nav>` 帶，把面板留給宿主，並把它必須用的寬度匯出為 `nav_sidebar_panel_width()`（`"224px"`）。

```hikari tsx
import { HkNavSidebar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const items = [
  { key: "overview", icon: "chart", label: "Overview", route: "/dashboard" },
  { key: "settings", icon: "settings", label: "Settings", route: "/settings" },
];
const frame: CSSProperties = { display: "grid", gap: "16px", width: "224px" };

export default () => (
  <div style={frame}>
    <HkNavSidebar navItems={items} currentRoute="/dashboard" />
    <HkNavSidebar navItems={items} currentRoute="/dashboard" collapsed />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:224px",
        NavSidebar {
            items: vec![
                NavSidebarItem { key: "overview".to_string(), icon: "chart".to_string(), label: "Overview".to_string(), route: "/dashboard".to_string(), ..Default::default() },
                NavSidebarItem { key: "settings".to_string(), icon: "settings".to_string(), label: "Settings".to_string(), route: "/settings".to_string(), ..Default::default() },
            ],
            current_route: "/dashboard".to_string(),
        }
        NavSidebar {
            items: vec![
                NavSidebarItem { key: "overview".to_string(), icon: "chart".to_string(), label: "Overview".to_string(), route: "/dashboard".to_string(), ..Default::default() },
                NavSidebarItem { key: "settings".to_string(), icon: "settings".to_string(), label: "Settings".to_string(), route: "/settings".to_string(), ..Default::default() },
            ],
            current_route: "/dashboard".to_string(),
            collapsed: true,
        }
    }
}
```

上面兩列刻意相同：`collapsed` 在兩側都是無作用的。

## 圖示，以及兩套詞彙

Vue 把每個條目的圖示 key 解析成 lucide 元件，所以這條帶畫出那個集所帶的任何東西。Rust 鏡像把同樣二十個 key 解析到 crate 刻意很小的 `MdiIcon` 列舉：九個是精確對應（`zap`、`mic`、`settings`、`panels`、`bell`、`box`、`chart`、`bar`、`manifest`），其餘十一個是最小集有的最近字形——`plug` 是雙向箭頭、`folder` 是打開的書、`radio` 是右箭頭、`monitor` 是分欄、`link` 是分支、`key` 是標籤、`shield` 是勾選圓、`share` 是水平展開，而 `cpu` / `bot` 是立方體與對話泡。未知 key 在兩側都落空並留下空圖示格。`nav_sidebar_icon(key)` 是那個純對映，供需要把同一個字形放在別處的宿主使用。

```hikari tsx
import { HkNavSidebar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const items = [
  { key: "chart", icon: "chart", label: "Overview", route: "/" },
  { key: "plug", icon: "plug", label: "Connections", route: "/connections" },
  { key: "folder", icon: "folder", label: "Exports", route: "/exports" },
  { key: "bell", icon: "bell", label: "Notifications", route: "/notifications" },
];
const frame: CSSProperties = { width: "224px" };

export default () => (
  <div style={frame}>
    <HkNavSidebar navItems={items} currentRoute="/connections" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:224px",
        NavSidebar {
            items: vec![
                NavSidebarItem { key: "chart".to_string(), icon: "chart".to_string(), label: "Overview".to_string(), route: "/".to_string(), ..Default::default() },
                NavSidebarItem { key: "plug".to_string(), icon: "plug".to_string(), label: "Connections".to_string(), route: "/connections".to_string(), ..Default::default() },
                NavSidebarItem { key: "folder".to_string(), icon: "folder".to_string(), label: "Exports".to_string(), route: "/exports".to_string(), ..Default::default() },
                NavSidebarItem { key: "bell".to_string(), icon: "bell".to_string(), label: "Notifications".to_string(), route: "/notifications".to_string(), ..Default::default() },
            ],
            current_route: "/connections".to_string(),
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
| `navItems` | `Array as PropType<NavItem[]>` | — | ✓ |
| `currentRoute` | `String` | — | ✓ |
| `collapsed` | `Boolean` | `false` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `navigate` | — |

### Rust

**屬性** — `NavSidebar`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `items` | `Vec<NavSidebarItem>` | `[]` | Vue: `navItems` (required upstream; an empty list renders an empty band). |
| `current_route` | `String` | `""` | Vue: `currentRoute` (required upstream) — the row whose `route` equals it is the active one. |
| `collapsed` | `bool` | `false` | Vue: `collapsed` — see the header delta: declared upstream and never threaded into the panel, so it changes nothing in the render. |
| `on_navigate` | `Option<EventHandler<String>>` | `None` | The `navigate` emit (Vue: `emits: ["navigate"]`, payload `route`). |
| `class` | `String` | `""` | Host class for the band (Vue: attribute fallthrough on `<nav>`). |

<!-- api:end -->

## 無障礙

- 這條帶是 `<nav>` 地標。它在兩側都不帶自己的無障礙名稱，而它的列是按鈕而不是連結，所以「導覽」是按下一顆之後改變頁面的按鈕：輔助技術不把它播報為頁面之間的導覽。
- 作用中列以視覺與 `data-active` 標示，但不用 `aria-current`——那個屬性屬於 [NavItem](./nav-item.md) 的 `to` 分支，而這條帶不用它。所以當前路由只是顏色與字重的變化。
- `disabled` 條目渲染原生停用的按鈕，所以被 Tab 順序跳過並被播報為停用。（在 [NavItem](./nav-item.md) 的錨點分支裡，同一個旗標讓列保持可聚焦。）
- 徽章藥丸不帶 `aria-hidden`；它的無障礙名稱（「3 pending」）來自藥丸上的 `aria-label`，所以計數在標籤之後被讀出，而不是作為標籤的一部分。
- Rust 形態只貢獻 `<nav>` 與它的列：宿主圍在它外面的任何地標，以及面板自己的捲動與焦點行為，都是宿主的責任。

## 相關元件

- [NavItem](./nav-item.md) —— 這條帶所由組成的單一列，帶它的手風琴群組與錨點形態。
- [Sidebar](./sidebar.md) —— Vue 這條帶所掛載的面板與圖示軌道。
- [SidebarRailToggle](./sidebar-rail-toggle.md) —— 把面板收合到圖示軌道的圓形控制項。
- [Breadcrumb](./breadcrumb.md) —— 頁面之上的軌跡，用於階層而不是應用導覽。
- [ModalBreadcrumb](./modal-breadcrumb.md) —— 視窗鏈條帶，當所說的導覽是已開覆蓋層的堆疊時。
