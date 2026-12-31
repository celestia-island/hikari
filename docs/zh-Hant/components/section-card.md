---
title: 區段卡片
icon: square
component:
  layer: layer2
  group: scroll-layout
  order: 60
  vue: HkSectionCard
  rust: SectionCard
---

# SectionCard 區段卡片

`HkSectionCard` 是標準帶標題區段：一個標題配選填提示行，上方一張持內容體的卡片，加上卡片下方選填的註腳行。它存在是為了讓由好幾個清單組成的頁面——設定分類、標籤面板、儀表板——從同一定義得到標題到內容體的節奏與提示字體，而不是每個呼叫方手搓自己的邊距。

- 沒有標題的裸表面請用 [HkCard](./card.md)；若卡片就是整個面板而說明只是單純 `title`，卡片本身已足夠。
- 兩個不需標題的區塊之間的規線，請用 [HkDivider](./divider.md)。
- 當頁面層級腳手架在重新整理期間讓有資料的列留在畫面上時，這個區段會在 `loading` 為真時替換它的內容體——見下方狀態備註。

## 匯入

```tsx
import { HkSectionCard } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SectionCard, SectionCardProps, SectionHeadingLevel
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

Rust 形態是普通函式 `SectionCard(SectionCardProps { … })`。在 `rsx!` 裡每個 prop 都可以省略；`title` 是唯一沒有 `#[default]` 的欄位，而它自己的預設是空字串，所以省略的標題渲染空的標題元素而不是什麼都不渲染。

## 標題、提示與計數

`title` 是必填的。`hint` 是標題下方的解釋行——每個區段以前自己拼出來的「這個清單是為什麼」文案。`level` 只選標題元素（`h2`、預設 `h3`，或說明不該加入文件大綱時的 `div`）；視覺尺寸由頁首樣式固定。`count` 以標題旁的尾端徽章渲染。`dense` 為密集面板收緊頁首間距。

區段只擁有區段內的節奏（標題區塊，然後卡片）。區段*之間*的間隙歸頁面：數個兄弟需要父層自己的 `gap`，因為這個元件依設計不加外部邊距——因此範例裡是 flex 直欄。

```hikari tsx
import { HkSectionCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const page: CSSProperties = { display: "flex", flexDirection: "column", gap: "24px" };

export default () => (
  <div style={page}>
    <HkSectionCard title="Deployments" hint="One row per release, newest first." count="3">
      <p>The last release went out twelve minutes ago.</p>
    </HkSectionCard>
    <HkSectionCard title="Constraints" level="h2" dense>
      <p>Dense headers suit panels that already sit inside a card.</p>
    </HkSectionCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px",
        SectionCard {
            title: "Deployments".to_string(),
            hint: Some("One row per release, newest first.".to_string()),
            count: Some("3".to_string()),
            p { "The last release went out twelve minutes ago." }
        }
        SectionCard {
            title: "Constraints".to_string(),
            level: SectionHeadingLevel::H2,
            dense: true,
            p { "Dense headers suit panels that already sit inside a card." }
        }
    }
}
```

## 插槽：圖示、動作、描述與頁腳

`icon` 是前導字形，`actions` 是標題旁靠右的簇——在 Vue 裡兩者都經由頁首的插槽，所以 `v-slots` 才是帶型別的形式。`description` 插槽是非文字提示的頁首回落，且只在 `hint` prop 未設時渲染，與頁首裡「prop 優先」的規則完全一樣。`footer` 插槽以同樣節奏在卡片下方加尾端註記，所以那些註記不再需要逐消費者邊距。

Rust 鏡像裡同樣四個是 `Element` 插槽；頁首的圖示尺寸歸宿主自己，所以請以頁首所用的尺寸（15 單位）建字形，而不是期待它被注入。

```hikari tsx
import { HkSectionCard } from "@celestia-island/hikari";
import { HkButton } from "@celestia-island/hikari";
import { HkIcon } from "@celestia-island/hikari";
import type { Component, CSSProperties } from "vue";

const page: CSSProperties = { display: "flex", flexDirection: "column", gap: "24px" };
const exportIcon: Component = () => <HkIcon name="Layers" size={16} />;

export default () => (
  <div style={page}>
    <HkSectionCard
      title="Exports"
      hint="Runs nightly at 02:00 UTC."
      icon={exportIcon}
      v-slots={{
        actions: () => <HkButton size="sm" variant="secondary">Run now</HkButton>,
        footer: () => <p>Every file lands in the shared bucket under the tenant prefix.</p>,
      }}
    >
      <p>Two exports are queued.</p>
    </HkSectionCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px",
        SectionCard {
            title: "Exports".to_string(),
            hint: Some("Runs nightly at 02:00 UTC.".to_string()),
            icon: Some(rsx! { Icon { icon: MdiIcon::Layers, size: 16 } }),
            actions: Some(rsx! { button { "Run now" } }),
            footer: Some(rsx! { p { "Every file lands in the shared bucket under the tenant prefix." } }),
            p { "Two exports are queued." }
        }
    }
}
```

## 狀態與內容體內距

內容體有三種狀態：`error` 以警示替換它，`loading` 以置中轉圈替換它，否則渲染預設插槽。兩者都設時 `error` 勝，而空字串算作沒有錯誤——狀態跟隨 JavaScript 的真值。兩個駐留狀態都搭*有內距*的卡片（狀態是內容，不是表格），而正常內容體遵循 `padded`，它預設 `false`，因為表格自帶儲存格內距，應該貼齊卡片。

`loading` 在它為真時就替換內容體。那是與頁面層級腳手架刻意的差異，後者只替換空的內容體並在重新整理期間讓有資料的列留在畫面上：請為區段的首次載入傳 `loading`，而不是每次重新抓取，否則重新整理會清掉使用者正在讀的清單。

```hikari tsx
import { HkSectionCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const page: CSSProperties = { display: "flex", flexDirection: "column", gap: "24px" };

export default () => (
  <div style={page}>
    <HkSectionCard title="Failed to load" error="The export service did not answer.">
      <p>This paragraph is replaced by the alert above.</p>
    </HkSectionCard>
    <HkSectionCard title="Loading" loading>
      <p>This paragraph is replaced while the section is in flight.</p>
    </HkSectionCard>
    <HkSectionCard title="Padded body" padded>
      <p>Prose needs its own inset; a table would sit flush instead.</p>
    </HkSectionCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px",
        SectionCard {
            title: "Failed to load".to_string(),
            error: Some("The export service did not answer.".to_string()),
            p { "This paragraph is replaced by the alert above." }
        }
        SectionCard {
            title: "Loading".to_string(),
            loading: true,
            p { "This paragraph is replaced while the section is in flight." }
        }
        SectionCard {
            title: "Padded body".to_string(),
            padded: true,
            p { "Prose needs its own inset; a table would sit flush instead." }
        }
    }
}
```

## 新增動詞

`add` 透傳標題的標準局部新增動詞：一個 24px ghost 加號按鈕排在標題動作叢集最前。它的可存取名稱預設取區段 `title`，`addLabel` 可覆寫，`addDisabled` 將其停用，點擊送出攜帶滑鼠事件的 `add`——區段不必再在 `actions` 插槽裡手搭這個按鈕。Rust 鏡像中的同一動詞是 `add`、`add_disabled`、`add_label` 與 `on_add`。

自訂 `actions` 渲染在新增按鈕之後，沒有 `add` 或 `actions` 時標題不渲染動作區。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `title` | `String` | — | ✓ |
| `hint` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `level` | <code>String as PropType&lt;"h2" &#124; "h3" &#124; "div"&gt;</code> | `"h3"` | — |
| `count` | `String` | `undefined` | — |
| `dense` | `Boolean` | `false` | — |
| `error` | `String` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `padded` | `Boolean` | `false` | — |
| `add` | `Boolean` | `false` | — |
| `addDisabled` | `Boolean` | `false` | — |
| `addLabel` | `String` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `add` | `MouseEvent` |

### Rust

**屬性** — `SectionCard`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Section heading (Vue: required; the Rust default is the empty title, which still renders the heading element). |
| `hint` | `Option<String>` | `None` | Explanatory line under the heading — the standard place for the "what this list is for" copy. |
| `icon` | `Option<Element>` | `None` | Leading glyph slot (Vue: a component HkSectionHeader mounts at size 15; see the header delta). |
| `level` | `SectionHeadingLevel` | `SectionHeadingLevel::H3` | Heading element: h2 / h3 (default) / div. |
| `count` | `Option<String>` | `None` | Trailing count beside the title (e.g. "3"). |
| `dense` | `bool` | `false` | Tighter header spacing for dense panels. |
| `error` | `Option<String>` | `None` | Hard failure: replaces the body with an alert (empty string = no error, Vue truthiness). |
| `loading` | `bool` | `false` | In-flight: replaces the body with a centred spinner — pass it for the FIRST load, not every refetch, or it blanks a table the user is reading (the documented difference from the scaffold). |
| `padded` | `bool` | `false` | Body padding for non-table content (tables stay flush). |
| `add` | `bool` | `false` | Standard local-add verb (Vue: `add`): render the 24px ghost plus button in the header's action cluster. |
| `add_disabled` | `bool` | `false` | Disable the add verb's button (Vue: `addDisabled`). |
| `add_label` | `Option<String>` | `None` | Accessible name override for the add verb (Vue: `addLabel`); defaults to the section title. |
| `on_add` | `Option<EventHandler<MouseEvent>>` | `None` | Add-verb click handler (Vue: the `add` emit). |
| `actions` | `Option<Element>` | `None` | Right-aligned cluster beside the title (Vue: the header's `actions` slot). |
| `description` | `Option<Element>` | `None` | Description fallback when `hint` is unset (Vue: the header's `description` slot). |
| `footer` | `Option<Element>` | `None` | Trailing notes under the card (placeholder grammars, "what this list feeds" details) with the same rhythm. |
| `children` | `Element` | `(empty)` | The section body (Vue: the default slot). |

<!-- api:end -->

## 無障礙

- 標題是包住標題文字的真 `h2` 或 `h3` 元素，所以它加入文件大綱；`level` 就是區段嵌套在已有自己標題的頁面裡時，讓大綱保持合理的那個。`level="div"` 渲染沒有大綱條目的視覺標題——只在周圍結構已經命名該群組時用它。
- 區段元素是 `<section>`，那在沒有無障礙名稱時是泛用區域；為它命名意味著給標題正確的級別，好讓它落進大綱，而不是依賴包裝。
- 描述行是標題下的 `<p>`，不是它名稱的一部分：螢幕閱讀器使用者先聽到標題，再聽到提示。
- `count` 是標題旁的純 span，所以它被讀成標題文字的一部分（「Deployments 3」）；請保持簡短。`error` 與 `loading` 都替換內容體而不是蓋在它上面，所以狀態成立期間沒有過期東西留在無障礙樹裡。

## 相關元件

- [HkCard](./card.md) —— 這個區段所包住的帶框表面，帶自己的內距與捲動選項。
- [HkDivider](./divider.md) —— 裸規線，用於不需標題的分隔。
- `HkTable` —— 通常填滿貼齊、無內距內容體的清單。
- [HkAlert](./alert.md) —— `error` 狀態所渲染的警示。
