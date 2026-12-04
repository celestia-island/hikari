---
title: Label 標籤文字
icon: type-outline
component:
  layer: layer1
  group: typography
  order: 50
  vue: HkLabel
  rust: Label
---

# Label 標籤文字

`HkLabel` 是統一的標籤／文字外殼：一個 `span.hk-label.hk-label-{size}`，每個顯示標籤位置的控制項都把文字畫進它——核取方塊列、單選列、開關列，以及登入表單下方的同意行。純文字經由 `text`；任何更豐富的（同意條款裡的連結、圖示、混合強調）經由預設插槽。兩者都落在同一個外殼，所以樸素的「Remember login」與帶可點連結的同意條款讀起來有同樣的字體、字級與顏色。

- *欄位上方*的說明是欄位自己的 `label` prop——見 [HkInput](./input.md)；`HkLabel` 是已經有自己盒子的控制項的文字。
- 命名整個面板內容的標籤是標題，不是這個外殼。
- 可關閉晶片是 [Tag](./tag.md)；這個外殼不帶關閉可負擔性。

## 匯入

```tsx
import { HkLabel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Label, LabelSize
use hikari_components::prelude::*; // rsx!, VNode, empty_vnode
```

Rust 形態是普通函式 `Label(LabelProps { … })`。像 Vue 形態一樣，它既沒有 `text` 也沒有插槽內容時完全不渲染，而兩者都有時插槽優先於 `text`。

兩種形態都在 crate 根與 prelude 裡，所以範例用函式庫自己的 glob 匯入就能編譯，不需要額外匯入行。

## 尺寸

三個級距，由 `hk-label-sm` / `hk-label-md` / `hk-label-lg` 承載：`sm` 是樣式表的最小階、`md`（預設）是基礎階、`lg` 是中階。尺寸只改字級——行高與墨色仍來自基礎規則，所以同一行混合尺寸的一列保持共同基線。

```hikari tsx
import { HkLabel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkLabel text="Small label" size="sm" />
    <HkLabel text="Medium label" />
    <HkLabel text="Large label" size="lg" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px",
        Label { text: Some("Small label".to_string()),
            size: LabelSize::Sm
        }
        Label { text: Some("Medium label".to_string()) }
        Label { text: Some("Large label".to_string()),
            size: LabelSize::Lg
        }
    }
}
```

## 文字或插槽

`text` 是純文字路徑：它被轉義並寫進外殼，所以翻譯字串或使用者名稱可以放進來而不必解析標記。預設插槽是豐富路徑：連結、圖示、幾段不同強調的文字——外殼兩種方式都維持它的排版，那正是只擁有一個標籤元件的重點。

```hikari tsx
import { HkLabel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "8px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkLabel text="Remember login" />
    <HkLabel>
      I have read and agree to the <a href="#terms">User Agreement</a>
    </HkLabel>
    <HkLabel size="md">
      Prices include tax. <strong>Final amount</strong> is shown at checkout.
    </HkLabel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:420px",
        Label { text: Some("Remember login".to_string()) }
        Label {
            "I have read and agree to the "
            a { href: "#terms", "User Agreement" }
        }
        Label { size: LabelSize::Sm,
            "Prices include tax. "
            strong { "Final amount" }
            " is shown at checkout."
        }
    }
}
```

第二個區塊裡的連結是唯一被認可的豐富元素：樣式表以主色強調畫錨點，並在懸停與聚焦時加底線，所以同意連結不必宿主 CSS 就看得見可互動。在 Rust 裡，只有插槽而沒有 `text` 的區塊，會經由同一個「兩者都不存在」檢查傳遞 `empty_vnode()` 式的空——有內容時外殼就渲染。

## 空狀態

既沒有 `text` 也沒有插槽內容時，元件**什麼都不**渲染：Vue 從渲染函式回傳 `null`，而 Rust 鏡像回傳空 vnode。那是刻意的——父層條件性填滿（`v-if` 式）的標籤插槽不會留下空盒子、不會留下多餘邊距，也不會留下一個供版面計數的匿名 `<span>`。

```hikari tsx
import { HkLabel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkLabel text="Visible" />
    <HkLabel />
    <HkLabel text="" />
    <HkLabel size="sm" />
    <span>kept on one line</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center",
        Label { text: Some("Visible".to_string()) }
        Label {}
        Label { text: Some(String::new()) }
        Label { size: LabelSize::Sm }
        span { "kept on one line" }
    }
}
```

空字串在兩側都算缺席（Vue 測 `!!props.text`，鏡像測 `!text.is_empty()`），所以 `text=""` 與完全沒有 `text` 行為相同。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `text` | `String` | `undefined` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

### Rust

**屬性** — `Label`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `text` | `Option<String>` | `None` | Plain-text label; rendered as-is (escaped) inside the shell. |
| `size` | `LabelSize` | `LabelSize::Md` | — |
| `children` | `Element` | `(empty)` | Rich content (links/icons/emphasis) — wins over `text` when present (Vue: `hasSlot ? slots.default!() : props.text`). |

<!-- api:end -->

## 無障礙

- 外殼是 `<span>`：它不是 label 元素，也不可聚焦。它不讓核取方塊或開關變成可點擊，也**不**與它旁邊的控制項關聯。必須以文字作為標籤的控制項，需要圍住或緊鄰外殼的真正 `<label>`（或你自己的 `aria-labelledby` 指向外殼）——設計系統的控制項在自己的元件裡承載那套接線。
- 請讓可見文字作為控制項的名稱：螢幕閱讀器依文件順序讀外殼內的文字，所以同意條款裡的連結可達並被播報為連結，而句子其餘部分讀作文字。
- 不要用這個外殼當標題或地標說明：它不帶標題角色，所以只由標籤組成的頁面沒有大綱。請用真正的標題，讓排版跟隨頁面。
- 尺寸只是視覺的；三個級距都以自己的尺寸被讀出，所以 `sm` 標籤仍是完整名稱——但觸控表面上的一列 `sm` 會給它所命名的控制項較小的輕觸目標。請把 `sm` 配上寬鬆的列高，而不是配小控制項。

## 相關元件

- [HkInput](./input.md) —— 說明是真正 `<label>` 的欄位，也是這個外殼所不做事項的對照。
- [HkIcon](./icon.md) —— 騎在標籤插槽裡的字形。
- [HkKbd](./kbd.md) —— 坐在同樣這些列尾端的快捷鍵提示。
- [Tag](./tag.md) —— 晶片，用於 token 而不是標籤文字。
