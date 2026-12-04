---
title: FormField 表單欄位
icon: form
component:
  layer: layer1
  group: text-inputs
  order: 160
  rust: FormField
---

# FormField 表單欄位

`FormField` 是一個舊版遷移表面：一欄堆疊說明、你作為子節點傳入的任何控制項，以及一行收尾文字——輔助文字或錯誤訊息。它還以狀態墨色畫出說明。這些是為既有頁面保留的舊版遷移表面；新程式碼應該偏好 [Input](./input.md)，它的 `label`、`hint`、`error` 與 `required` props 在欄位自己裡面承載同樣的說明／訊息／必填標記三件套。

- 遷移一個把好幾種不同控制項包在同一個說明加訊息外殼裡的頁面時用它——子節點可以是任何節點，不只是文字欄位。
- 純文字或數字欄位，[Input](./input.md) 與 [NumberInput](./number-input.md) 已經渲染自己的說明與訊息行。
- 狀態不驗證任何東西：`status` 只選說明與盒子的墨色；由你從自己的驗證設定它。

## 匯入

```rust
use hikari_components::*;          // FormField, FormFieldStatus
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 形態是普通函式 `FormField(FormFieldProps { … })`。在 `rsx!` 裡每個 prop 都可以省略——省略的 prop 取預設值。子節點是欄位的預設插槽。下面的範例省略了本頁剛才示範的匯入。

## 標籤、必填標記與輔助文字

`label` 渲染說明；空字串表示「完全沒有說明」。`required` 在它後面附加一個紅星號。`help_text` 在控制項下方渲染一行。子節點就是你在它們之間放的任何東西。

```hikari rust
rsx! {
    div { style: "max-width:28rem",
        FormField {
            label: "Email".to_string(),
            required: true,
            help_text: Some("We only use it for sign-in.".to_string()),
            children: rsx! {
                input { placeholder: "name@example.com", style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
        FormField {
            label: "Nickname".to_string(),
            children: rsx! {
                input { placeholder: "Optional", style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
    }
}
```

## 狀態與錯誤行

`status` 以四種墨色之一畫說明與包裝：`FormFieldStatus::Default`（預設）、`Error`、`Warning` 與 `Success`。訊息行在有設定 `help_text` 時顯示它；只有 `help_text` 未設定時才顯示 `error_message`（單獨的錯誤墨色永不壓下輔助文字）。`show_status` 留在預設（`true`）時，那一行在有設定 `error_message` 時出現；關掉它會藏起那一行但保留墨色。範例傳 `help_text: None`，所以每一種判決都是說話的那個。

```hikari rust
rsx! {
    div { style: "max-width:28rem",
        FormField {
            label: "Password".to_string(),
            status: FormFieldStatus::Error,
            help_text: None,
            error_message: Some("Must be at least 8 characters.".to_string()),
            children: rsx! {
                input { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
        FormField {
            label: "Storage path".to_string(),
            status: FormFieldStatus::Warning,
            help_text: None,
            error_message: Some("This path is on a slow volume.".to_string()),
            children: rsx! {
                input { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
        FormField {
            label: "API key".to_string(),
            status: FormFieldStatus::Success,
            help_text: None,
            error_message: Some("Key verified.".to_string()),
            children: rsx! {
                input { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
    }
}
```

## 輔助文字對上訊息，以及任何控制項作為子節點

`help_text` 勝過 `error_message`：兩者都設定時，只渲染輔助行。那讓輔助文字成為常駐指示的位置，而訊息行是當前判決的位置，也意味著你想讓判決說話時要清掉輔助文字。子節點是插槽，所以欄位可以放開關、核取方塊、清單——任何東西。

```hikari rust
rsx! {
    div { style: "max-width:28rem",
        FormField {
            label: "Display name".to_string(),
            help_text: Some("Shown to other people.".to_string()),
            error_message: Some("This line never renders while the help text is set.".to_string()),
            children: rsx! {
                input { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
        FormField {
            label: "Notifications".to_string(),
            children: rsx! {
                div { style: "display:flex;gap:12px;align-items:center",
                    Checkbox { checked: true, "Email me about releases" }
                }
            },
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**屬性** — `FormField`

| 屬性 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `label` | `String` | `""` | — |
| `required` | `bool` | `false` | — |
| `help_text` | `Option<String>` | `None` | — |
| `error_message` | `Option<String>` | `None` | — |
| `status` | `FormFieldStatus` | `FormFieldStatus::Default` | — |
| `show_status` | `bool` | `true` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## 備註

- 收尾行只放一個訊息，不是兩個：輔助文字與錯誤訊息共用插槽，而輔助文字永遠勝出。必須同時顯示兩者的欄位，需要自己的第二行。
- `status` 是呈現性的。這個元件裡沒有任何東西檢查子節點或判斷值是否有效。
- `show_status` 只閘控訊息行；狀態墨色兩種情況下都留在說明上，而 `help_text` 在設定時仍勝出。
- 訊息行永遠帶 `hk-form-field-error-msg` 類別，不論狀態是什麼——區別警告與成功的是說明上的墨色，那一行本身不會。
- 子節點照給的渲染：沒有說明以程式化方式與它們關聯，也沒有生成 id。
- `class` 與 `style` 落在包裝上。

## 無障礙

- 說明是沒有 `for` 的 `<label>` 元素，所以它沒有綁到子控制項。請給子節點自己的 `id` 與明確關聯，或用 `aria-labelledby`，或用會自己命名的控制項。
- 必填標記是 `*` 字形：它只是視覺的。請在控制項本身設 `required`，好讓輔助技術知道。
- 訊息行沒有接成控制項的描述；要緊時，請在子節點上用 `aria-describedby` 連接它。
- 狀態墨色只有顏色——訊息文字也必須說出哪裡不對。

## 相關元件

- [Input](./input.md) —— 帶自己說明、提示、錯誤行與必填標記的當前文字欄位。
- [NumberInput](./number-input.md) —— 帶尾端步進欄的數字欄位。
