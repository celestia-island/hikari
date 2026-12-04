---
title: MenuPanel 菜單面板
icon: panel-right-open
component:
  layer: layer2
  group: menus-tabs
  order: 50
  vue: HkMenuPanel
  rust: MenuPanel
---

# MenuPanel 菜單面板

`HkMenuPanel` 是可分離的選單容器：一個 `div`，把它的列排成直欄，並擁有一個選單清單老是搞錯的版面約束。管理端抽屜疊了三層內距（抽屜內容體、側欄面板、導覽列），所以手建的頁腳選單以前需要逐應用 CSS，才能把左緣與上方的導覽項目對齊。面板改為擁有它：它以與導覽列相同的行內內縮加內距，而它的列帶導覽列自己的內距，所以選單列不論面板放在哪裡都落在導覽文字邊上。

- Vue 形態是純外殼：不依賴抽屜或彈出層，沒有狀態，沒有 emit。把它放進抽屜頁腳、彈出層內容體、下拉層，或任何其他宿主，作為列的垂直清單。
- 列是其他元件：[MenuActionItem](./menu-action-item.md) 表示動作，[MenuIdentityItem](./menu-identity-item.md) 表示人或工作區標頭，[MenuSection](./menu-section.md) 表示具名的一串。
- 要從觸發器開啟並串接的選單，用 [HkMenu](./menu.md)——它畫自己的列，不使用這個面板。Rust crate 較舊的行內選單是 [Menu (legacy)](./menu-legacy.md)。

## 匯入

```tsx
import { HkMenuPanel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MenuPanel
use hikari_components::prelude::*; // MenuPanelProps, rsx!, VNode
```

Rust 形態是普通函式 `MenuPanel(MenuPanelProps { … })`。在 `rsx!` 裡每個 prop 都可以省略：`label` 預設 `None`（完全不寫 `aria-label` 屬性，與 Vue 的 `undefined` 相符），`children` 預設空 vnode。兩種形態附同一份樣式表，所以類別名是字面且相同的：兩側都是 `.hk-menu-list`。

## 外殼，以及樣式表擁有什麼

兩種形態渲染同樣的三樣東西，別無其他：一個類別為 `hk-menu-list` 的 `div`、`role="menu"`，以及 `aria-label`——只在 `label` 非 nullish 時寫出——包住宿主傳入的任何列。

所有看得見的東西都來自樣式表：

- 面板是 4px 間距的 flex 直欄，所以列緊密堆疊而宿主不必加間距；
- 它的行內內距是 `--hk-menu-panel-inset`（預設 12px，垂直 8px），那是導覽側欄內容體自己的內縮——覆寫 token 就能把面板重新錨到不同的容器；
- 面板以自己的 4px 列節奏重新發布 `--hk-menu-section-gap`，所以搬進面板的 [MenuSection](./menu-section.md) 與周圍的列相配，而不是用區段文法較小的預設。

空的 `label` 會被**保留**，不是丟掉：Vue 對 `""` 寫 `aria-label=""`，而 Rust 形態對 `Some("")` 做同樣的事——只有 `None` 省略屬性。

```hikari tsx
import { HkMenuActionItem, HkMenuIdentityItem, HkMenuPanel, HkMenuSection } from "@celestia-island/hikari";
import { HelpCircle, LogOut, Settings, Shield } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "272px", background: "#ffffff" };

export default () => (
  <div style={frame}>
    <HkMenuPanel label="Account menu">
      <HkMenuIdentityItem name="Ada Lovelace" subtitle="ada@example.com" />
      <HkMenuSection label="Workspace">
        <HkMenuActionItem label="Settings" icon={<Settings size={14} />} />
        <HkMenuActionItem label="Permissions" icon={<Shield size={14} />} />
      </HkMenuSection>
      <HkMenuSection label="Support">
        <HkMenuActionItem label="Help" icon={<HelpCircle size={14} />} />
        <HkMenuActionItem label="Log out" icon={<LogOut size={14} />} danger />
      </HkMenuSection>
    </HkMenuPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:272px;background:#ffffff",
        MenuPanel {
            label: Some("Account menu".to_string()),
            MenuIdentityItem {
                name: "Ada Lovelace".to_string(),
                subtitle: "ada@example.com".to_string(),
            }
            MenuSection {
                label: "Workspace".to_string(),
                children: rsx! {
                    button { class: "hk-menu-action-item", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Settings" }
                    }
                    button { class: "hk-menu-action-item", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Permissions" }
                    }
                },
            }
            MenuSection {
                label: "Support".to_string(),
                children: rsx! {
                    button { class: "hk-menu-action-item", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Help" }
                    }
                    button { class: "hk-menu-action-item hk-menu-action-item--danger", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Log out" }
                    }
                },
            }
        }
    }
}
```

## 列：誰有鏡像，誰沒有

面板自己的表面在兩側相同；列則不然。

- `MenuIdentityItem` 與 `MenuSection` 在這個 crate 裡有 Rust 鏡像，共用這些樣式表，所以上面的 Rust 範例直接使用它們，而兩個預覽畫出同樣的標頭列與同樣的具名帶。
- `MenuActionItem`**沒有** Rust 鏡像。在 Rust 面板裡，動作列是宿主標記：一顆帶動作列類別的 `button`，那正是上面的圍欄所用的。那不是面板能補的缺口——面板只排列，從不畫列。
- Vue 列發出它的 `click` 並自己處理 `disabled`；Rust 列是宿主放在那裡的任何元素，所以那裡的停用動作列意味著宿主自己按鈕上的 `disabled` 屬性（或省略處理器）。

```hikari tsx
import { HkMenuActionItem, HkMenuPanel } from "@celestia-island/hikari";
import { Archive, Copy, Star, Trash2 } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "240px", background: "#ffffff" };

export default () => (
  <div style={frame}>
    <HkMenuPanel label="Row actions">
      <HkMenuActionItem label="Star" icon={<Star size={14} />} />
      <HkMenuActionItem label="Duplicate" icon={<Copy size={14} />} />
      <HkMenuActionItem label="Archive" icon={<Archive size={14} />} active />
      <HkMenuActionItem label="Delete" icon={<Trash2 size={14} />} danger />
      <HkMenuActionItem label="Restore" icon={<Archive size={14} />} disabled />
    </HkMenuPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:240px;background:#ffffff",
        MenuPanel {
            label: Some("Row actions".to_string()),
            button { class: "hk-menu-action-item", role: "menuitem",
                span { class: "hk-menu-action-item__label", "Star" }
            }
            button { class: "hk-menu-action-item", role: "menuitem",
                span { class: "hk-menu-action-item__label", "Duplicate" }
            }
            button { class: "hk-menu-action-item", role: "menuitem", "data-active": "true",
                span { class: "hk-menu-action-item__label", "Archive" }
            }
            button { class: "hk-menu-action-item hk-menu-action-item--danger", role: "menuitem", "data-danger": "true",
                span { class: "hk-menu-action-item__label", "Delete" }
            }
            button { class: "hk-menu-action-item", role: "menuitem", disabled: true,
                span { class: "hk-menu-action-item__label", "Restore" }
            }
        }
    }
}
```

`active` / `danger` / `disabled` 面容是共用選單項目文法的 `[data-active]` / `[data-danger]` / 原生 `disabled` 屬性——在 Rust 裡它們歸宿主蓋上，這就是為什麼圍欄手寫它們。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `label` | `String` | `undefined` | — |

### Rust

**屬性** — `MenuPanel`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `label` | `Option<String>` | `None` | Accessible label for the menu list (Vue: `label`, default undefined). |
| `children` | `Element` | `(empty)` | The menu rows (Vue: the default slot — `HkMenuActionItem`, `HkMenuIdentityItem`, `HkMenuSection`…, in host order). |

<!-- api:end -->

## 無障礙

- 面板就是選單表面：`role="menu"`，有給 `label` 時由它命名。無名面板就是無名選單——請傳標籤（「Account menu」、「Row actions」），好讓螢幕閱讀器分辨同一頁上的幾份清單。
- 角色帶著一份外殼沒有實作的鍵盤契約：沒有方向鍵導覽、沒有 `tabindex` 管理、沒有 `aria-activedescendant`。宿主的列提供存在的任何鍵盤行為，這就是為什麼動作列應該是真正的 `button` 而不是 `div`。
- 空的 `label` 仍寫 `aria-label=""`，那會以空字串命名選單，而不是留它無名——沒有話可說時請省略 prop，不要傳 `""`。
- 在 Rust 一側外殼渲染完全相同的屬性，所以同樣三點適用；那裡的列是宿主標記，帶自己的角色。

## 相關元件

- [MenuActionItem](./menu-action-item.md) —— 面板通常所填的動作列。
- [MenuIdentityItem](./menu-identity-item.md) —— 身分標頭列，Rust 裡有鏡像。
- [MenuSection](./menu-section.md) —— 具名的列串，它會接下面板的 `--hk-menu-section-gap`。
- [HkMenu](./menu.md) —— 串接、觸發器驅動的選單；不是建在這個面板上。
