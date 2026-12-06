---
title: 動作列
icon: bolt
component:
  layer: layer3
  group: page-scaffold
  order: 430
  vue: HkActionBar
  rust: ActionBar
---

# ActionBar 動作列

`HkActionBar` 是這個函式庫裡最小的元件，也是自身主張最少的一個：它渲染**一個**帶行內 `gap` 與預設插槽的 `div.hk-action-bar`，別無他物。它存在的理由，是讓一列動作有穩定的類別鉤子與共用的間距，而不必每個宿主都重新發明一個 flex 容器——裡面的按鈕是你的，按鈕之間的間距是元件唯一的 prop。

整個 Vue 元件是十五行，整個 Rust 鏡像是一個 `rsx!` 節點；沒有狀態、沒有 emit、沒有變體、沒有樣式表。重點正在於此：這條列沒有樣式表也不加任何 CSS，`hk-action-bar` 是給宿主樣式用的類別鉤子，而元件唯一做出的視覺陳述就是 `gap`。

- 在某一列上**懸停時出現**的按鈕列是 `HoverRevealAction`；住在卡片頁首裡的是 `SectionCard` 的 `actions` 插槽。
- 帶插槽、排序與渲染器的頁面層動作簇，是 `useActionBar` 加上 `ActionBarRenderer`——一套由 composable 驅動的系統，不是這個容器。
- 畫布上方單一的浮動停靠列是 `DockBar`；狀態燈頁腳是 [ConnectionStatus](./connection-status.md)。

## 匯入

```tsx
import { HkActionBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ActionBarProps
use hikari_components::prelude::*; // rsx!, VNode
use hikari_components::theme::ActionBar; // the component fn itself
```

Vue 一側從 barrel 以兩種拼法匯出這個元件——`HkActionBar` 與舊別名 `HActionBar`——所以兩種名字都能通過型別檢查。Rust 一側就彆扭了：`ActionBar` 住在 `theme::` 下，**沒有**在 crate 根重新匯出，所以只靠 `use hikari_components::*` 是讓元件區塊的名字進入作用域的。在 `rsx!` 區塊裡的解法，是在呼叫之前寫一條區塊層級的 `use`，完全如本頁每個範例的 Rust 圍欄所寫：

```rust
use hikari_components::theme::ActionBar;
rsx! { ActionBar { gap: "0.75rem".to_string(), children: rsx! { } } }
```

`ActionBarProps` **在** prelude 裡，所以只有函式藏在 `theme::` 後面。這個不對稱值得在它害你編譯失敗之前先知道：`use hikari_components::theme::ActionBar;` 解析出元件，而 `ActionBarProps` 仍來自 prelude。（已在此 worktree 上驗證：上面的圍欄寫法可用 `docs_fences.py check-rust` 編譯；把 `theme::ActionBar { … }` 寫成元件區塊則不行——`rsx!` 的標籤接受裸識別字。）

## 列，以及它的間距

`gap` 在兩側都是 `String`，預設值相同，皆為 `"0.5rem"`，而且它被**逐字**寫進元素的行內樣式——`gap:{gap}`，不驗證、不強制單位。所以 `gap: "1.5rem"`、`gap: "12px"` 與 `gap: "var(--space-8)"` 都能用（CSS 自訂屬性是合法的 gap 值），而瀏覽器看不懂的值會被瀏覽器丟掉，與手寫 style 屬性裡的情況完全相同。

這條列**不**自己設定 `display`——元件的行內樣式只有 `gap`，別無其他，Vue 樹與 vendored 鏡像裡也都沒有 `hk-action-bar` 規則。所以這個元素在*有人*給它樣式之前就是普通區塊：裡面放兩個按鈕時，它們會在預設區塊排版下垂直堆疊，只有宿主規則（或把這條列包進自家外觀的消費者）才會得到一列。不要單憑元件就假設「bar」意指「row」；需要時自己加上類別。

```hikari tsx
import { HkActionBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };

export default () => (
  <div style={frame}>
    <HkActionBar>
      <HkButton variant="secondary">Cancel</HkButton>
      <HkButton variant="primary">Save</HkButton>
    </HkActionBar>
  </div>
);
```

```hikari rust
use hikari_components::theme::ActionBar;
rsx! {
    div { style: "width:420px",
        ActionBar {
            gap: "0.75rem".to_string(),
            children: rsx! {
                button { "Cancel" }
                button { "Save" }
            },
        }
    }
}
```

TSX 卡片用的是真的函式庫按鈕；Rust 卡片用單純的 `<button>` 元素，因為本頁講的是容器，而鏡像自己的範例標記停留在容器的層級。要緊的是共有的部分：兩張卡片都是同一個 `.hk-action-bar`，行內 `gap:0.75rem`，裡面兩個子節點。

## 只有一個 prop，以及穿透規則

`gap` 是兩側唯一宣告的 prop，而 Rust 的 `children: Element` 沒有預設值——省略 `children` 會以 `` `children` is required but was not provided `` 這個訊息 panic，而不是渲染一條空的列。Vue 一側預設插槽是選用的，空插槽渲染的是仍帶 gap 的空 `.hk-action-bar` div，也就是一條無害的零高度列。

因為元件沒宣告別的，**其餘每個屬性都會穿透**：`class`、`id`、`role`、`aria-label`、`data-*` 與事件監聽器都原封不動落到根 div 上。這就是這個元件刻意留下的逃生口——這條列刻意不附樣式表，所以主題化與命名都是宿主的事，而穿透是唯一的通道。

```hikari tsx
import { HkActionBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "420px" };

export default () => (
  <div style={frame}>
    <HkActionBar gap="0.25rem" aria-label="Dialog actions">
      <HkButton variant="ghost" size="sm">Later</HkButton>
      <HkButton variant="primary" size="sm">Confirm</HkButton>
    </HkActionBar>
    <HkActionBar gap="1.5rem">
      <HkButton variant="secondary">Discard</HkButton>
      <HkButton variant="secondary">Duplicate</HkButton>
      <HkButton variant="primary">Publish</HkButton>
    </HkActionBar>
  </div>
);
```

```hikari rust
use hikari_components::theme::ActionBar;
rsx! {
    div { style: "display:grid;gap:12px;width:420px",
        ActionBar {
            gap: "0.25rem".to_string(),
            children: rsx! {
                button { "Later" }
                button { "Confirm" }
            },
        }
        ActionBar {
            gap: "1.5rem".to_string(),
            children: rsx! {
                button { "Discard" }
                button { "Duplicate" }
                button { "Publish" }
            },
        }
    }
}
```

**[D]** 第一張卡片的 `aria-label` 只在 Vue 有效。Vue 透過一般的穿透，把未宣告的 `aria-label` 寫到根節點上，所以這條列可以被命名——但 `role` 在型別意義上**不是**未宣告的：`vue-tsc` 會以 `TS2322 ... Property 'role' does not exist on type ... HkActionBar` 拒絕 `<HkActionBar role="group">`，因為 JSX 元件型別只接受宣告過的 props。執行期這個屬性仍會到達 DOM；只是型別檢查不讓你在 TSX 裡寫它。所以具名群組在兩側都需要把 `role` 套在元件外面（一層包裝 `div`）。鏡像只宣告 `gap` / `children`，別無其他——沒有 `class`、沒有 `style`、沒有屬性袋——所以 Rust 宿主無法透過元件給這條列命名或加上類別。若 Rust 頁面需要群組地標，就把這條列包進一個帶 `role` 與 `aria-label` 的 `div`；內層的列不變。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `gap` | `String` | `"0.5rem"` | — |

### Rust

**屬性** — `ActionBar`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `gap` | `String` | `"0.5rem".to_string()` | Row gutter between the slotted actions (Vue default `"0.5rem"`). |
| `children` | `Element` | `(empty)` | The actions themselves (Vue: the default slot). |

<!-- api:end -->

## 無障礙

- 這條列是普通的 `<div>`：沒有角色、沒有地標、沒有 Tab 停靠點，也沒有自己的名稱。焦點順序就是裡面按鈕的順序，所以四個動作的列就是四個停靠點，別的都沒有。
- 為它命名是宿主的動作，而在 TSX 裡無法在元件上設定 `role`（見「只有一個 prop，以及穿透規則」）：把這條列包進 `div role="group" aria-label="Dialog actions"`，或只傳 `aria-label` 並接受這條列有名字但不是群組。Rust 一側完全沒有穿透——包裝是唯一的路。
- 元件裡沒有任何東西是視覺隱藏、裝飾性或會被播報的；沒有圖示、沒有文字、沒有即時區域。螢幕閱讀器在焦點進入這條列時所說的，全部來自子節點。
- 鍵盤存取完全屬於子節點：這條列不鎖焦點、不加方向鍵導航、也不管理漫遊 tabindex。想要單一 Tab 停靠點與方向鍵的工具列，必須自己帶上這套行為。
- `gap` 行內樣式純屬呈現，對輔助技術沒有任何語意。

## 相關元件

- [ConnectionStatus](./connection-status.md) —— 這一層另一個 `theme::` 容器：一條組出狀態藥丸而非動作列的頁腳帶。
