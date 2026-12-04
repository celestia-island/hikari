---
title: MenuSection 菜單分組
icon: list-collapse
component:
  layer: layer2
  group: menus-tabs
  order: 80
  vue: HkMenuSection
  rust: MenuSection
---

# MenuSection 菜單分組

`HkMenuSection` 是具名的選單列串：列上方一個小說明，包在由 `label` 命名的 `role="group"` 盒子裡。說明是函式庫統一選單項目文法的其中一條帶（下重節奏，好讓說明讀作下方各列的頭，而不是其中一員），而這個元件是它的唯一標記——以前這個說明在每個呼叫點都被手造，各帶自己的內縮。

- 裡面的列是宿主寫的任何東西：[MenuActionItem](./menu-action-item.md) 列、導覽列、手建按鈕。區段只把它們分組並加上說明。
- 說明就是群組的無障礙名稱，所以它遵循標準分組規則：群組宣告名稱，而可見的帶從輔助技術中隱藏，只留每個群組一次播報而不是兩次。
- 使用者選單上方的身分列是 [MenuIdentityItem](./menu-identity-item.md)；互動導覽列是 [NavItem](./nav-item.md)。

## 匯入

```tsx
import { HkMenuSection } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MenuSection, menu_section_caption_visible
use hikari_components::prelude::*; // MenuSectionProps, rsx!, VNode
```

Rust 形態是普通函式 `MenuSection(MenuSectionProps { … })`，而 `MenuSectionProps` 在 prelude 裡。Vue 的 `label` 在那裡也是 `label`，`#label` 插槽是 `caption: Option<Element>`（`Some(rsx! { … })`），而預設插槽是 `children`。

Vue 裡 `label` 是必填的；Rust 結構可 `Default` 建構，所以那個要求在欄位上記載而不是強制——省略 `label` 會渲染空的說明與空的 `aria-label`，那恰恰是這個元件存在要防止的無名群組。

包裝不帶自己的外觀——說明擁有那條帶。這個元件也不附自己的樣式表：`HkMenuSection.tsx` 不匯入 scss，而兩個類別名（`.hk-menu-section`、`.hk-menu-section-label`）由函式庫的全域管理 token 規則綁到選單項目文法，所以手動渲染同樣類別的宿主與這個元件共用同一份宣告。Rust 鏡像遵循同樣規則，也不註冊自己的樣式表（第二份副本會把規則發兩次）。

## 說明文字，以及覆寫它的插槽

`label` 同時做兩件事：它是群組的無障礙名稱（`role="group"` 包裝上的 `aria-label`），也是預設可見說明文字。`#label` 插槽（Rust 的 `caption`）只取代*可見*文字——一個計數、一個徽章、更豐富的標記——而 `aria-label` 保留 prop 的純字串。

只有當插槽帶有可見的東西時才被採用。空白文字、只有空白的字串、空片段或只有註解的片段，全回落到 prop 文字，所以條件性說明永不留下有內距的空 `aria-hidden` 帶。Vue 在渲染函式裡用 `hasVisibleContent` 做那個判斷（不是快取 computed，它的 vnode 會在父層重新渲染時過期）；Rust 把同樣的走訪移植為 `menu_section_caption_visible`，少了註解節點那一格——Rust vdom 沒有註解節點，所以那個分支在那裡不可能發生。

```hikari tsx
import { HkMenuActionItem, HkMenuSection, iconByName } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };

export default {
  setup() {
    return () => (
      <div style={list}>
        <HkMenuSection label="Temp spaces">
          <HkMenuActionItem label="Scratch" icon={iconByName("FolderOpen")} />
          <HkMenuActionItem label="Sandbox" icon={iconByName("Box")} />
        </HkMenuSection>
        <HkMenuSection label="Long-term">
          <HkMenuActionItem label="Production" icon={iconByName("Layers")} />
        </HkMenuSection>
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:4px;width:240px",
        MenuSection {
            label: "Temp spaces".to_string(),
            div { class: "hk-menu-action-item", "Scratch" }
            div { class: "hk-menu-action-item", "Sandbox" }
        }
        MenuSection {
            label: "Long-term".to_string(),
            div { class: "hk-menu-action-item", "Production" }
        }
    }
}
```

Rust crate 沒有 [MenuActionItem](./menu-action-item.md) 的鏡像，所以 Rust 範例手寫帶文法類別的列——那正是文法所設計的情形：自己渲染這些類別的宿主與元件共用同一份宣告。元件自己的樣式表出於同樣理由刻意是空的；同一份規則的第二份副本會讓它們加倍。

## 不只是文字的說明

插槽的全部用途就是 prop 表達不了的說明——「Spaces」加一個計數，或一個名稱加一個徽章。它附帶兩條規則：內容必須不可互動（它渲染在 `aria-hidden` 帶裡，所以那裡的可聚焦節點是 `aria-hidden` 焦點違規），而它的可見文字不得與 prop 矛盾，因為 prop 仍是輔助技術所播報的東西。

```hikari tsx
import { HkMenuActionItem, HkMenuSection } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };
const count: CSSProperties = { marginLeft: "6px", color: "#8a929e" };

export default {
  setup() {
    return () => (
      <div style={list}>
        <HkMenuSection
          label="Spaces"
          v-slots={{ label: () => <span>Spaces<span style={count}>3</span></span> }}
        >
          <HkMenuActionItem label="Personal" active />
          <HkMenuActionItem label="Team" />
          <HkMenuActionItem label="Archive" />
        </HkMenuSection>
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:4px;width:240px",
        MenuSection {
            label: "Spaces".to_string(),
            caption: Some(rsx! {
                span {
                    "Spaces"
                    span { style: "margin-left:6px;color:#8a929e", "3" }
                }
            }),
            div { class: "hk-menu-action-item", "Personal" }
            div { class: "hk-menu-action-item", "Team" }
            div { class: "hk-menu-action-item", "Archive" }
        }
    }
}
```

## 節奏從哪裡來

包裝是 flex 直欄，其間距鏡像父選單自己的列節奏——預設 2px，而選單自己所用的面板類別發布 4px。兩個疊起來的區段取 6px 堆疊邊距，好讓兩串具名列讀作兩個群組而不是一長串。這裡沒有任何水平內距：表面的內縮是列所收到的唯一內縮，而說明的行內內縮刻意比列小一點點，好讓它剛好懸在列的圖示欄左側。

若你的清單以邊距而不是間距分隔列，請把區段的間距 token 設為 `0` 並保留你的邊距；它們在包裝內仍會套用。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |

### Rust

**屬性** — `MenuSection`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `label` | `String` | `""` | Accessible group name AND the default visible caption text (Vue: `label`, REQUIRED — a Rust props struct is `Default`-constructible, so the required-ness is documented rather than enforced). |
| `caption` | `Option<Element>` | `None` | Richer visible caption content — a badge, a count (Vue: the `#label` slot). |
| `children` | `Element` | `(empty)` | The captioned rows (Vue: the default slot). |

<!-- api:end -->

## 無障礙

- 包裝是帶 `role="group"` 與等於 `label` 的 `aria-label` 的 `div`，所以輔助技術在它的列之前宣告群組名，而就算盒子只畫一條說明，分組仍存活。
- 可見的說明帶是 `aria-hidden="true"`。那是刻意的——群組已經宣告名稱，留下那條帶會讓說明被讀兩次——也正是 `#label` 插槽不得放任何可聚焦東西的原因：`aria-hidden` 子樹裡的可聚焦節點是 `aria-hidden` 焦點違規。
- 說明不帶 `text-transform`。大小寫歸翻譯者，而插槽在 prop 說「Spaces」時渲染「spaces」，是所見與所播報之間的不一致。
- 區段不是清單：它的列不因為在它裡面就成為 `role="option"` 或 `role="menuitem"`，也沒有寫 `aria-activedescendant`。列的語意來自列本身，而選單層級的鍵盤處理來自選單容器。
- 在 Rust 裡發出同樣的結構，只是少一種情形：vdom 沒有註解節點，所以 Vue 裡編譯成註解 vnode 的說明（空的 `v-if` 根）產不出來——其餘可見性規則（空白文字、空或巢狀片段、任何元素）逐字移植。

## 相關元件

- [MenuActionItem](./menu-action-item.md) —— 這個區段所加說明的列。
- [MenuIdentityItem](./menu-identity-item.md) —— 通常坐在第一個區段之上的身分區塊。
- [NavItem](./nav-item.md) —— 導覽列，當那串列屬於側欄而不是彈出選單時。
- [NavSidebar](./nav-sidebar.md) —— 整條導覽帶，當分組是應用自己的導覽而不是選單區段時。
