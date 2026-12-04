---
title: Textarea 多行文字框
icon: text-align-start
component:
  layer: layer1
  group: text-inputs
  order: 20
  vue: HkTextarea
  rust: Textarea
---

# Textarea 多行文字框

`HkTextarea` 是獨立的多行編輯器：薄包裝裡的原生 `<textarea>`，帶列數、選填自動長大、原生 `maxLength` 上限與下方的 `count / max` 行。它不帶說明、不帶附件、不帶訊息行——那些外觀屬於 [HkInput](./input.md) 的 textarea 分支。

- 要說明、附件或錯誤行，請用帶 `type="textarea"` 的 [HkInput](./input.md)。
- 單行輸入請用 [HkInput](./input.md)。
- 應對公開上限逐字計數的長散文，就是這個元件：`showCount` 加 `maxLength`。

## 匯入

```tsx
import { HkTextarea } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Textarea
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 形態是普通函式 `Textarea(TextareaProps { … })`。它的 `rows` 預設是 4——`HkInput` 的 textarea 分支預設 3——所以獨立編輯器比帶框變體起始高一列。

## 列數與自動長大

`rows` 設定可見高度；`autoGrow` 讓編輯器隨內容長大。在 Vue 裡每次輸入之後與寬度變更時量高度（經由 `ResizeObserver` 的 `scrollHeight`）；Rust 鏡像只能打開樣式表的自動長大面容（`resize: none; overflow: hidden`），所以想要會長的欄位的宿主自己釘高度。

```hikari tsx
import { HkTextarea } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const text = ref("");

export default () => (
  <div style={column}>
    <HkTextarea modelValue={text.value} onUpdate:modelValue={(value) => (text.value = value)} rows={3} placeholder="Three rows" />
    <HkTextarea modelValue="" rows={6} placeholder="Six rows" />
    <HkTextarea
      modelValue="This one grows as you type."
      autoGrow
      placeholder="Auto-grow"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Textarea { rows: 3, placeholder: Some("Three rows".to_string()) }
        Textarea { rows: 6, placeholder: Some("Six rows".to_string()) }
        Textarea {
            model_value: "This one grows as you type.".to_string(),
            auto_grow: true,
            placeholder: Some("Auto-grow".to_string()),
        }
    }
}
```

## 計數器與上限

有 `maxLength` 與 `showCount` 時包裝在編輯器下方渲染 `count / max`，而值超過上限後計數轉紅。兩種形態的計數都是值的 `String.length`——UTF-16 碼元，所以像 emoji 這樣的星界字元計 2。

```hikari tsx
import { HkTextarea } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkTextarea modelValue="" maxLength={280} showCount placeholder="Within the limit" />
    <HkTextarea modelValue="This sentence is already past the limit of thirty characters." maxLength={30} showCount />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Textarea {
            model_value: String::new(),
            max_length: Some(280),
            show_count: true,
            placeholder: Some("Within the limit".to_string()),
        }
        Textarea {
            model_value: "This sentence is already past the limit of thirty characters.".to_string(),
            max_length: Some(30),
            show_count: true,
        }
    }
}
```

## 停用

停用的編輯器變暗且不可聚焦、不可編輯，但它的文字保持可讀可選；包裝帶樣式表所鍵的 `hk-textarea-disabled` 標記。

```hikari tsx
import { HkTextarea } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkTextarea modelValue="Submitted on 2026-11-18 and locked." rows={3} disabled />
    <HkTextarea modelValue="" rows={3} placeholder="Still editable" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Textarea {
            model_value: "Submitted on 2026-11-18 and locked.".to_string(),
            rows: 3,
            disabled: true,
        }
        Textarea { rows: 3, placeholder: Some("Still editable".to_string()) }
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
| `rows` | `Number` | `4` | — |
| `autoGrow` | `Boolean` | `false` | — |
| `maxLength` | `Number` | `undefined` | — |
| `showCount` | `Boolean` | `false` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**屬性** — `Textarea`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""`. |
| `placeholder` | `Option<String>` | `None` | Native placeholder (Vue default undefined). |
| `disabled` | `bool` | `false` | — |
| `rows` | `u32` | `4` | Visible row count (Vue: `rows`, default 4). |
| `auto_grow` | `bool` | `false` | Auto-grow opt-in (Vue: `autoGrow`); see the header delta — the mirror can only carry the sheet's autogrow face, not the measured height. |
| `max_length` | `Option<u32>` | `None` | Native `maxlength` cap (Vue: `maxLength`, default undefined). |
| `show_count` | `bool` | `false` | Render the `count / max` line (Vue: `showCount`). |
| `class` | `String` | `""` | — |
| `oninput` | `Option<EventHandler<String>>` | `None` | Fires with the field's new text (Vue: `update:modelValue`). |
| `onchange` | `Option<EventHandler<ChangeEvent>>` | `None` | Vue: the `change` emit (a listener the attrs spread brings along). |
| `attrs` | `Vec<(String, String)>` | `[]` | Attributes set on the field element by name, after the component's own — `title`, `data-*`, `aria-*`, test hooks (Vue: the attrs spread on the element). |
| `bare` | `bool` | `false` | Render the field element alone: no wrapper, no counter line, `class` on the element and none of the sheet's own classes — the host draws the chrome and keeps the event wiring. |

<!-- api:end -->

## 無障礙

- 編輯器是原生 `<textarea>`，所以用 Tab 取焦點並接受每個平台文字快捷鍵。兩種形態的 `value` 都搭元素的 `value` 屬性，所以輔助技術讀到宿主交進來的東西。
- 這個元件不渲染說明，所以請從宿主給它名稱：旁邊的 `<label>`（帶 `for` 與相符的 `id`），或元素上的 `ariaLabel`——說明屬於盒子外觀時請經由 [HkInput](./input.md) 傳 `label`。
- 計數器是兄弟 `div` 裡的純文字而不是即時區域：打字時什麼都不播報，那讓長貼上不被打斷。硬上限要緊時請自己播報上限。
- 原生捲動條是刻意保留的——活插入點、IME 組合與拖曳選取需要瀏覽器自己的捲動器。

## 相關元件

- [HkInput](./input.md) —— 帶框欄位，多行帶說明編輯器用 `type="textarea"`。
- [HkSearchInput](./search-input.md) —— 單行搜尋欄位。
- [HkOtpInput](./otp-input.md) —— 另一個發布完成邊緣的欄位。
