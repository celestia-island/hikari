---
title: TokenInput Token 預算輸入
icon: circuit-board
component:
  layer: layer1
  group: text-inputs
  order: 80
  vue: HkTokenInput
  rust: TokenInput
---

# TokenInput Token 預算輸入

`HkTokenInput` 是獨立的 token 預算編輯器：一個顯示當前計數的值段（「128K」、「1.5M」，未設時「—」）加上單位後綴下拉（`auto` / `K` / `M` / `B`）。它自己不帶外觀，所以宿主把它放進任何插槽——最常見是滑桿欄位的尾端插槽，那裡的組合歸宿主。

- 規範十進位文字的金額是 [HkMoneyInput](./money-input.md)；token 預算是帶單位的絕對數字，不是格式化的貨幣。
- 排序的標籤 key 集合是 [HkTagInput](./tag-input.md)。
- `{{ token }}` 填充模板是 [HkTemplateField](./template-field.md)。

## 匯入

```tsx
import { HkTokenInput, compactTokenCount, type TokenUnit } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TokenInput, TokenUnitChoice, ParsedTokenCommit, …
use hikari_components::prelude::*; // rsx!, VNode, SelectOption, EventHandler
```

`modelValue` 是絕對計數（`null` = 未設），而 `update:modelValue` / `update:unit` 是宿主必須套用的兩個寫入。

## 顯示單位

`unit="auto"` 把值壓成它的自然量級；明確的單位會除法並附加它的字母，所以 `1500000` 依後綴讀成 `1500K`、`1.5M` 或 `2.5B`。`format` 以宿主自己的 `(value, unit) => string` 函式覆寫內建壓縮。

```hikari tsx
import { type CSSProperties } from "vue";
import { HkTokenInput } from "@celestia-island/hikari";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "20rem" };

export default () => (
  <div style={column}>
    <HkTokenInput modelValue={1500000} unit="auto" ariaLabel="Token budget" />
    <HkTokenInput modelValue={1500000} unit="K" ariaLabel="Token budget in thousands" />
    <HkTokenInput modelValue={null} ariaLabel="Token budget, unset" />
    <HkTokenInput modelValue={256000} disabled ariaLabel="Token budget, disabled" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:20rem",
        TokenInput { model_value: Some(1_500_000.0), unit: TokenUnitChoice::Auto, aria_label: Some("Token budget".to_string()) }
        TokenInput { model_value: Some(1_500_000.0), unit: TokenUnitChoice::Kilo, aria_label: Some("Token budget in thousands".to_string()) }
        TokenInput { aria_label: Some("Token budget, unset".to_string()) }
        TokenInput { model_value: Some(256_000.0), disabled: true, aria_label: Some("Token budget, disabled".to_string()) }
    }
}
```

未設的值渲染長破折號；單位挑選器是共用的 `Select` 組合，所以它自帶觸發器與彈出層。

## 宿主格式化器

`format` 勝過每個內建分支——把 `compactTokenCount` 包進包裝以加後綴，或回傳表面所需的任何字串。在 Rust 鏡像裡 `format` 是 `Callback`，因為 Vue 的函式 prop 帶回傳值。

```hikari tsx
import { type CSSProperties } from "vue";
import { HkTokenInput, compactTokenCount } from "@celestia-island/hikari";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "20rem" };
const tokens = (value: number | null) => (value == null ? "not set" : `${compactTokenCount(value)} tokens`);

export default () => (
  <div style={column}>
    <HkTokenInput modelValue={128000} format={tokens} ariaLabel="Compact budget" />
    <HkTokenInput modelValue={null} format={tokens} ariaLabel="Budget, unset" />
  </div>
);
```

```hikari rust
let tokens = Callback::new(|(value, _unit): (Option<f64>, TokenUnitChoice)| match value {
    None => "not set".to_string(),
    Some(value) => format!("{} tokens", compact_token_count(Some(value))),
});
rsx! {
    div { style: "display:grid;gap:16px;max-width:20rem",
        TokenInput { model_value: Some(128_000.0), format: Some(tokens.clone()), aria_label: Some("Compact budget".to_string()) }
        TokenInput { format: Some(tokens), aria_label: Some("Budget, unset".to_string()) }
    }
}
```

## 編輯行為

按值段會要求精確度編輯器（Rust 鏡像的 `editor_open`）；編輯器的算術遵循固定語意：它以值的自然量級開啟、單位翻轉把同一個絕對預算重新表達（`1.5M` ⇄ `1500K`）而不是重新縮放、刻意清空的欄位取消設定，而暫時無法解析的過渡態（「1e」、「-」）什麼都不提交。Rust 鏡像把那套代數暴露成自由函式——`seed_editor_unit`、`rescale_editor_text`、`parse_editor_commit`、`switch_unit_expression`——宿主側編輯器可以重用；Vue 形態在自己的內部保持同樣行為。

Vue 形態在自適應對話框（桌機是可拖曳視窗／手機是底板）裡掛載編輯器，並接受 `#editor` 插槽作為自訂內容體。Rust 鏡像這一波沒有對話框宿主：值按鈕只發出 `onupdate_editor_open(true)` 而宿主渲染內容體——上面的純函式就是那個編輯器的全部算術。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | <code>Number as () =&gt; number &#124; null</code> | `null` | — |
| `unit` | <code>String as () =&gt; "auto" &#124; TokenUnit</code> | `"auto"` | — |
| `disabled` | `Boolean` | `false` | — |
| `editorTitle` | `String` | `undefined` | — |
| `format` | <code>Function as PropType&lt;(value: number &#124; null, unit: "auto" &#124; TokenUnit) =&gt; string&gt;</code> | `undefined` | — |
| `ariaLabel` | `String` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | <code>number &#124; null</code> |
| `update:unit` | <code>"auto" &#124; TokenUnit</code> |

### Rust

**屬性** — `TokenInput`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `model_value` | `Option<f64>` | `None` | Vue: `modelValue` — the absolute token count; `None` = unset (`null`). |
| `unit` | `TokenUnitChoice` | `TokenUnitChoice::Auto` | Vue: `unit`, default `auto`. |
| `disabled` | `bool` | `false` | — |
| `editor_title` | `Option<String>` | `None` | The precision editor's title (Vue: `editorTitle`); falls back to `t("hikari::tokenField.editValue", "Edit value")`. |
| `aria_label` | `Option<String>` | `None` | Accessible name of the whole group (Vue: `ariaLabel`). |
| `format` | `Option<Callback<(Option<f64>, TokenUnitChoice), String>>` | `None` | Vue's `format` — a host display formatter `(value, unit) => string` that wins over the built-in compaction. |
| `editor_open` | `bool` | `false` | The precision editor's open flag (Vue: the local `editorOpen` ref); the dialog body itself is host-side (see the deltas). |
| `unit_open` | `bool` | `false` | The nested unit picker's open flag (the mirrored `Select`'s controlled contract; Vue's HkSelect owns this internally). |
| `unit_highlighted_index` | `i32` | `-1` | The nested unit picker's highlight index (`-1` = none), same contract. |
| `onupdate_model_value` | `Option<EventHandler<Option<f64>>>` | `None` | Vue: `update:modelValue` (fired by the host's editor, using the pure commit rules this module exposes). |
| `onupdate_unit` | `Option<EventHandler<TokenUnitChoice>>` | `None` | Vue: `update:unit` — the suffix picker asked for another unit. |
| `onupdate_editor_open` | `Option<EventHandler<bool>>` | `None` | The value button asked to open the precision editor (Vue: `openEditor`). |
| `on_unit_open_change` | `Option<EventHandler<bool>>` | `None` | Nested unit picker: `update:open`. |
| `on_unit_highlight_change` | `Option<EventHandler<i32>>` | `None` | Nested unit picker: the highlight moved. |

<!-- api:end -->

## 無障礙

- 根是由 `ariaLabel` 命名的 `role="group"`；請給它一個，因為值段本身是字形加數字的觸發器。
- 值觸發器是真 `<button>`，帶 `aria-haspopup="dialog"`，而它的無障礙名稱是 `"{editor title}: {display}"`——所以未設的欄位被播報成「Edit value: —」而不是空控制項。
- 後綴下拉是共用選取，帶自己的觸發器語意與鍵盤導覽。

## 相關元件

- [HkMoneyInput](./money-input.md) —— 規範十進位文字上的貨幣金額。
- [HkTagInput](./tag-input.md) —— 帶可搜尋目錄的排序標籤欄位。
- [HkTemplateField](./template-field.md) —— `{{ token }}` 填充模板的編輯器。
- [HkPlaceholderMarquee](./placeholder-marquee.md) —— 放不下的佔位所用的溢出策略。
