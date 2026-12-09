---
title: 選單（Rust 版）
icon: square-menu
component:
  layer: layer2
  group: menus-tabs
  order: 40
  rust: Menu
  rust_parts: [MenuItem, SubMenu]
---

# Menu 選單（Rust 版）

`Menu` 是 Rust crate 較舊的選單容器：一個 `<ul role="menu">`，其類別清單來自調色板（`hk-menu`，加上 inline / mode / compact / popover 標記），子節點是列。`MenuItem` 是一列，`SubMenu` 是可折疊的列群組。本頁記載的是一個**Rust crate 原生元件（鏡像之前的原件）**——它讓既有 Rust 頁面繼續建得起來；新表面應該用 Vue 選單 [HkMenu](./menu.md)。

`MenuItem` 與 `SubMenu` 沒有自己的頁面；它們在這裡與使其情境化的容器一同記載。

- 共用的名字正是陷阱。[HkMenu](./menu.md) 是建在下拉表面上的僅限 Vue 串接選單；這個 `Menu` 是帶自己列元件的行內 Rust 清單，而 **Vue 裡沒有任何東西鏡像它**。
- 遷移已經渲染這種形狀的 Rust 頁面時用它：靜態、永遠可見的動作或連結清單。要從觸發器開啟的選單，用 Vue 的 [HkMenu](./menu.md)；要沒有自己的列的選單容器，用當前的 [MenuPanel](./menu-panel.md)。
- 活選單所需的子狀態——哪一列是作用中的、哪個群組是開的——在這些元件內部被閉包捕捉；宿主什麼都看不到。依賴選取之前請先讀第三節。

## 匯入

```rust
use hikari_components::*;          // Menu, MenuItem, SubMenu, MenuMode, MenuItemHeight
use hikari_components::prelude::*; // MenuProps, MenuItemProps, SubMenuProps, rsx!, VNode, Icon, MdiIcon
```

每一個都是取自己 props 結構的普通函式：`Menu(MenuProps { … })`、`MenuItem(MenuItemProps { … })`、`SubMenu(SubMenuProps { … })`。三個 props 結構在 prelude 裡；`MenuMode` 與 `MenuItemHeight` 不在。除了 `MenuItem::height` 與 `SubMenu::height`，每個欄位都有預設值——那兩者沒有宣告 `#[default]`，所以列的 `rsx!` 區塊必須指名高度（`MenuItemHeight::Default` 或兩個密度變體之一）。

`Menu` 與 `SubMenu` 都取 `children` 元素。在 `Menu` 與 `SubMenu` 上**裸寫**它（`children: rsx! { … }`）；在任一個外面包 `Some(…)` 是型別錯誤。

## 容器、模式與密度

`Menu` 在它的 `<ul>` 上建一個類別清單：`hk-menu`，`inline` 時 `hk-menu-inline`，模式類別（預設 `hk-menu-vertical`，`MenuMode::Horizontal` 下 `hk-menu-horizontal`），`compact` 時 `hk-menu-compact`，`in_popover` 時 `hk-menu-popover`，然後是 `class`。`<ul>` 帶 `role="menu"` 並原樣渲染 `children`——容器不加自己的列、分隔線或標題。

`default_active` 種下一個沒有列會讀的 signal，`mode` 與 `compact` 是兩個呈現開關，而 `glow` / `in_popover` 只經由 `MenuItem` 所讀的 context 旅行（見下）。`on_select` 有宣告卻從不被呼叫：沒有列向它回報選取。

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        Menu {
            default_active: "inbox".to_string(),
            inline: true,
            children: rsx! {
                MenuItem {
                    item_key: "inbox".to_string(),
                    icon: Some(rsx! { Icon { icon: MdiIcon::Mail, size: 16 } }),
                    children: rsx! { span { "Inbox" } },
                }
                MenuItem {
                    item_key: "starred".to_string(),
                    icon: Some(rsx! { Icon { icon: MdiIcon::Star, size: 16 } }),
                    children: rsx! { span { "Starred" } },
                }
                MenuItem {
                    item_key: "snoozed".to_string(),
                    disabled: true,
                    children: rsx! { span { "Snoozed" } },
                }
            },
            glow: true,
        }
        Menu {
            mode: MenuMode::Horizontal,
            compact: true,
            children: rsx! {
                MenuItem { item_key: "file".to_string(), children: rsx! { span { "File" } } }
                MenuItem { item_key: "edit".to_string(), children: rsx! { span { "Edit" } } }
            },
            in_popover: true,
        }
    }
}
```

## 列：`MenuItem` 與 `SubMenu`

`MenuItem` 渲染 `li.hk-menu-item[role="menuitem"]`，`data-key` = `item_key`，停用旗標以（非標準的）屬性 `aria_disabled` = `"true"` / `"false"` 表達，一個點擊處理器，而裡面一個 `div.hk-menu-item-inner` 持有包住 `icon` 的選填 `span.hk-menu-item-icon` 與包住 `children` 的 `span.hk-menu-item-content`。`class` 接在列自己的類別之後，`height` 加上 `hk-menu-height-default` / `-compact` / `-extra-compact` 之一。

列的點擊只在它未停用時執行：它以滑鼠事件呼叫 `onclick`，然後——若這一列位於帶 `request_close` 的 `Menu` 裡——呼叫那個關閉回呼。那是列參與的唯一選單層級行為，而它存在是為了彈出層情形：在彈出層裡按下的列會關掉彈出層。

`SubMenu` 渲染 `li.hk-menu-submenu[role="none"]`，帶 `data-key`、一條標題帶與一個巢狀 `<ul role="menu">`。標題帶是 `div`（不是按鈕），帶高度類別、同樣的 `aria_disabled` 屬性、選填圖示、一個帶 `title` 的 `span`，以及一個開著時朝下、關著時朝右的 `Arrow` 字形。按標題會切換一個由 `default_expanded` 種下的 signal，除非群組停用。巢狀清單的可見性以行內寫出：`display: block` / `none`、`opacity` 1 / 0、`translateX(0)` / `translateX(-8px)`，加上固定的 `padding-left: 1em`——而它的 `aria-hidden` 跟隨開啟狀態。

`item_key` 與 `level` 被攜帶但不用於版面：巢狀是宿主的 `children`，不是 `level`。

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:280px",
        Menu {
            children: rsx! {
                MenuItem {
                    item_key: "profile".to_string(),
                    height: MenuItemHeight::Default,
                    children: rsx! { span { "Profile" } },
                }
                MenuItem {
                    item_key: "api".to_string(),
                    height: MenuItemHeight::Compact,
                    children: rsx! { span { "API keys" } },
                }
                SubMenu {
                    item_key: "more".to_string(),
                    title: "More".to_string(),
                    children: rsx! {
                        MenuItem { item_key: "archive".to_string(), children: rsx! { span { "Archive" } } }
                        MenuItem { item_key: "trash".to_string(), children: rsx! { span { "Trash" } } }
                    },
                }
            },
        }
        Menu {
            compact: true,
            children: rsx! {
                MenuItem {
                    item_key: "dense".to_string(),
                    height: MenuItemHeight::ExtraCompact,
                    children: rsx! { span { "Extra compact row" } },
                }
            },
        }
    }
}
```

`default_expanded` 預設 `false`，所以上面兩個群組都渲染關閉的巢狀清單；設成 `true`（如下一個範例的第一個群組）就能看到列。再度關閉得靠使用者按壓，而快照從不執行它。

## 宿主到不了的狀態

三塊狀態住在這些元件裡且沒有暴露：

- **開啟的群組。** `SubMenu` 擁有自己的 signal；一次按壓翻轉它，而沒有任何東西回報新值。宿主無法讀取群組是否開著、無法從外部打開它，也無法保存這個選擇。
- **選取。** `Menu::default_active` 種下一個沒有列會讀的 signal，而 `MenuItem` 沒有 `active` prop、也沒有作用中類別：沒有列能看起來被選中。`on_select` 從不被呼叫，所以宿主必須擁有自己的「當前列」概念，並在 `class` 或列的 `children` 裡畫出來。
- **光暈。** `MenuItem::glow` 與 `Menu::glow` / `Menu::in_popover` 決定這一列是否被包進 `Glow` 外觀：`should_glow` 是列自己的旗標 OR（選單在彈出層裡 AND 選單的光暈啟用）。`SubMenu` 的標題永遠經過光暈包裝，而它的包裝也丟掉 `MenuItem` 包裝所設的 `block` 旗標，所以兩個包裝形狀並不完全相同。

`request_close` 是選單上的 `Callback<()>`，每個已啟用的 `MenuItem` 在自己的處理器之後呼叫它；`SubMenu` 既不讀它也不往下傳，所以群組裡的列不會關閉選單。

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:280px",
        Menu {
            children: rsx! {
                SubMenu {
                    item_key: "open".to_string(),
                    title: "Open by default".to_string(),
                    default_expanded: true,
                    children: rsx! {
                        MenuItem { item_key: "child".to_string(), children: rsx! { span { "A nested row" } } }
                    },
                }
                SubMenu {
                    item_key: "shut".to_string(),
                    title: "Shut by default".to_string(),
                    default_expanded: false,
                    children: rsx! {
                        MenuItem { item_key: "hidden".to_string(), children: rsx! { span { "Hidden until pressed" } } }
                    },
                }
            },
        }
        Menu {
            in_popover: true,
            glow: true,
            request_close: Some(Callback::new(|_unit: ()| {})),
            children: rsx! {
                MenuItem {
                    item_key: "logout".to_string(),
                    glow: true,
                    children: rsx! { span { "Log out" } },
                }
            },
        }
    }
}
```

兩個群組只差在 `default_expanded`：第一個以 `display: block` 渲染巢狀清單，第二個以 `display: none` 與 `aria-hidden="true"`。那個旗標就是全部的差別——沒有動畫，也沒有量測。

<!-- api:start -->
## API

### Rust

**屬性** — `Menu`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `default_active` | `String` | `""` | — |
| `inline` | `bool` | `false` | — |
| `mode` | `MenuMode` | `MenuMode::Vertical` | — |
| `compact` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |
| `on_select` | `Option<EventHandler<String>>` | `None` | — |
| `in_popover` | `bool` | `false` | — |
| `glow` | `bool` | `false` | — |
| `request_close` | `Option<Callback<()>>` | `None` | — |


**屬性** — `MenuItem`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `item_key` | `String` | `"".to_string()` | — |
| `disabled` | `bool` | `false` | — |
| `icon` | `Option<Element>` | `None` | — |
| `children` | `Element` | `VNode::empty()` | — |
| `class` | `String` | `"".to_string()` | — |
| `level` | `u32` | `0` | — |
| `height` | `MenuItemHeight` | `MenuItemHeight::Default` | — |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `glow` | `bool` | `false` | — |


**屬性** — `SubMenu`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `item_key` | `String` | `""` | — |
| `title` | `String` | `""` | — |
| `icon` | `Option<Element>` | `None` | — |
| `disabled` | `bool` | `false` | — |
| `default_expanded` | `bool` | `false` | — |
| `level` | `u32` | `0` | — |
| `height` | `MenuItemHeight` | `MenuItemHeight::Default` | — |
| `children` | `Element` | `(empty)` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## 無障礙

- 容器是真正的 `ul[role="menu"]`，每個 `MenuItem` 是 `li[role="menuitem"]`，而 `SubMenu` 是包著標題帶與巢狀 `ul[role="menu"]` 的 `li[role="none"]`。角色都在，但沒有任何東西實作它們承諾的行為：沒有方向鍵導覽、沒有漫遊 `tabindex`、沒有 `aria-activedescendant`、沒有焦點管理，也沒有 Menu 鍵處理。鍵盤使用者只有宿主讓列可聚焦時才到得了。
- `SubMenu` 標題是 `div`，不是按鈕：它沒有角色、沒有 `tabindex`、沒有鍵盤啟動，所以群組只能用指標打開。它的開啟狀態也不被播報——巢狀清單帶 `aria-hidden`，但標題不帶 `aria-expanded`，也不控制 `aria-controls` 目標。
- 停用旗標以屬性 **`aria_disabled`** 到達 DOM——底線，因為那就是渲染所寫的——所以輔助技術完全看不到 `aria-disabled`；列的點擊處理器確實檢查旗標，但元素仍可聚焦，DOM 裡也沒有任何東西向螢幕閱讀器陳述該狀態，所以停用的列在視覺上變暗，其餘一切沉默。
- `SubMenu` 標題裡的箭頭字形是沒有 `aria-hidden` 的行內 SVG，所以螢幕閱讀器可能停在它上面卻什麼都不唸。
- 列發光時，光暈包裝在 `li` 與它的內容之間插入一個 `div`；那只是呈現，但宿主用 `:first-child` 式選擇器為列設樣式時，那是多出來的一個元素要算。

## 相關元件

- [HkMenu](./menu.md) —— 當前的選單，Vue 側：串接彈出層或行內側欄變體，不是這個元件的鏡像。
- [MenuPanel](./menu-panel.md) —— 兩種語言裡今天的選單容器，當清單是單純、永遠開啟的列面板時。
- [MenuActionItem](./menu-action-item.md) —— 選單動作的當前列文法，帶圖示格與這個表面所缺的狀態。
- [NavItem](./nav-item.md) —— 依「這一列是什麼」挑元素的導覽列，若清單是路由而不是動作時。
