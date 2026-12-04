---
title: SearchInput 搜尋輸入框
icon: search
component:
  layer: layer1
  group: text-inputs
  order: 30
  vue: HkSearchInput
  rust: SearchInput
---

# SearchInput 搜尋輸入框

`HkSearchInput` 是裸搜尋欄位：左邊一個放大鏡字形、一個原生 `type="search"` 元素，以及欄位持有文字時出現的清除按鈕。它是一個盒子加一個欄位，沒有說明、沒有提示、沒有錯誤行——那是清單頁首或命令列想要的形狀，不是表單列想要的形狀。

- 表單裡帶標籤的欄位，請用帶 `#prefixIcon` 放大鏡的 [HkInput](./input.md)。
- 開啟命令面板的頁面外觀搜尋入口，請偏好面板的觸發器而不是常開欄位。
- 篩選資料表格時，保留這個欄位但用簡短的 `debounce` 綁它。

## 匯入

```tsx
import { HkSearchInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SearchInput, SearchInputSize
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 形態是普通函式 `SearchInput(SearchInputProps { … })`。與 Vue 不同，它的 `debounce` prop 被接受但無作用：鏡像只在 Enter 發出 `search`，把去抖視窗留給宿主。

## 尺寸

三個級距——`sm`、`md`（預設）、`lg`——由 `hk-search-input-{size}` 承載。`sm` 適合密集工具列，`lg` 適合滿寬的主視覺搜尋。

```hikari tsx
import { HkSearchInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkSearchInput modelValue="" placeholder="Small" size="sm" />
    <HkSearchInput modelValue="" placeholder="Medium" />
    <HkSearchInput modelValue="" placeholder="Large" size="lg" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        SearchInput {
            placeholder: Some("Small".to_string()),
            size: SearchInputSize::Sm,
        }
        SearchInput { placeholder: Some("Medium".to_string()) }
        SearchInput {
            placeholder: Some("Large".to_string()),
            size: SearchInputSize::Lg,
        }
    }
}
```

## 清除按鈕

尾端按鈕只在欄位持有文字且啟用時渲染。按下它以空字串發出 `update:modelValue`，然後 `clear`；在 Vue 裡欄位重新聚焦，讓使用者立刻打下一次查詢。自己命名按鈕請傳 `clearAriaLabel`——它預設本地化的「Clear search」。

```hikari tsx
import { HkSearchInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };
const query = ref("invoice");

export default () => (
  <div style={column}>
    <HkSearchInput
      modelValue={query.value}
      onUpdate:modelValue={(value) => (query.value = value)}
      onClear={() => (query.value = "")}
      placeholder="Search invoices"
      clearAriaLabel="Clear the invoice query"
    />
    <HkSearchInput modelValue="" placeholder="Nothing typed, nothing to clear" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        SearchInput {
            model_value: "invoice".to_string(),
            placeholder: Some("Search invoices".to_string()),
            clear_aria_label: "Clear the invoice query".to_string(),
        }
        SearchInput { placeholder: Some("Nothing typed, nothing to clear".to_string()) }
    }
}
```

## 去抖與停用

Vue 觀察 `modelValue` 並在每次變更時發出 `search`——該 prop 大於 0 時經由 `debounce` 毫秒的 `setTimeout`——並在 Enter 時沖刷待決計時器。Rust 鏡像不從鍵事件讀欄位值，所以它的 Enter 傳受控的 `model_value`，永不放計時器。停用的欄位一次拿掉尺寸標記的互動性、清除按鈕與所有輸入。鏡像的圍欄只涵蓋欄位本身：`debounce` 在那裡被接受但無作用，而 Last-search 計數器是 Vue 一側的互動，靜態快照執行不了。

```hikari tsx
import { HkSearchInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center" };
const hits = ref("—");

export default () => (
  <div style={row}>
    <div style={{ width: "220px" }}>
      <HkSearchInput
        modelValue=""
        placeholder="Debounced search"
        debounce={250}
        onSearch={(value) => (hits.value = value || "—")}
      />
    </div>
    <div style={{ width: "220px" }}>
      <HkSearchInput modelValue="locked" disabled />
    </div>
    <span>Last search: {hits.value}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;flex-wrap:wrap;align-items:center",
        div { style: "width:220px",
            SearchInput {
                placeholder: Some("Debounced search".to_string()),
            }
        }
        div { style: "width:220px",
            SearchInput { model_value: "locked".to_string(), disabled: true }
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
| `modelValue` | `String` | `""` | — |
| `placeholder` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `debounce` | `Number` | `0` | — |
| `clearAriaLabel` | `String` | `""` | — |
| `role` | `String` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `string` |
| `search` | `string` |
| `clear` | — |

### Rust

**屬性** — `SearchInput`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""` (controlled). |
| `placeholder` | `Option<String>` | `None` | Native placeholder; `None` falls back to the i18n default exactly like Vue's `placeholder ?? t("hikari::searchInput.placeholder", "Search…")`. |
| `disabled` | `bool` | `false` | — |
| `size` | `SearchInputSize` | `SearchInputSize::Md` | Size step (`hk-search-input-{size}`). |
| `debounce` | `f64` | `0.0` | Vue's `debounce` (ms). |
| `clear_aria_label` | `String` | `""` | Vue's `clearAriaLabel`; the empty default falls back to the i18n string, exactly Vue's <code>clearAriaLabel &#124;&#124; t(...)</code>. |
| `oninput` | `Option<EventHandler<String>>` | `None` | Vue: `update:modelValue` — the field's new text. |
| `onsearch` | `Option<EventHandler<String>>` | `None` | Vue: the `search` emit (the mirror fires it on Enter only). |
| `onclear` | `Option<EventHandler<()>>` | `None` | Vue: the `clear` emit (after the clearing `update:modelValue`). |

<!-- api:end -->

## 無障礙

- 欄位是原生 `<input type="search">`，所以輔助技術把它播報為搜尋框，而手機鍵盤提供搜尋鍵。它沒有說明，所以請給它名稱：元素上的 `aria-label`，或以 `for` / `id` 接上的可見標籤。
- 在 Vue 裡每個未宣告屬性落在欄位而不是盒子——`aria-label`、`aria-controls`、`aria-activedescendant` 與 `role="combobox"`（`role` 需以 prop 宣告）都到達 input。`class` 與 `style` 留在盒子上。Rust 鏡像沒有屬性袋：欄位攜帶它所渲染的屬性。
- 清除按鈕由 `clearAriaLabel`（或本地化預設）命名，並刻意移出 Tab 順序（`tabindex="-1"`）：Escape 或鍵盤自己的清除讓欄位保持聚焦，而 Tab 過欄位永不停在它上面。
- `search` 在每次變更時觸發，也不是即時區域：請在來源處去抖它，而不是期待欄位節流。
- 請標這個欄位，不只是它的盒子：盒子是外觀，欄位才是控制項。

## 相關元件

- [HkInput](./input.md) —— 帶標籤的欄位，以放大鏡作為它的 `#prefixIcon`。
- [HkNumberInput](./number-input.md) —— 帶步進欄的數值欄位。
- [HkPhoneInput](./phone-input.md) —— 左附件是國別選擇器的欄位。
- [HkOtpInput](./otp-input.md) —— 一次性代碼用的每字一格。
