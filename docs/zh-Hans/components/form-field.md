---
title: FormField 表单字段
icon: form
component:
  layer: layer1
  group: text-inputs
  order: 160
  rust: FormField
---

# FormField 表单字段

`FormField` 是迁移期的旧组件：一列内容，把标签、你作为 children 传进来的控件、以及收尾的一行文字（帮助文本或错误信息）叠在一起，并给标签刷上状态墨色。这类旧组件是为已有页面保留的迁移表面；新代码请优先用 [Input](./input.md)，它的 `label`、`hint`、`error` 与 `required` 三个 prop 就在字段内部承担同样的「标签 / 信息行 / 必填标记」三件套。

- 页面里有几种不同的控件要共用一个「标签 + 信息行」外壳、正在迁移时用它——children 可以是任何节点，不只文本字段。
- 单纯的文本或数字字段，[Input](./input.md) 与 [NumberInput](./number-input.md) 自己就会渲染标签和信息行。
- 状态不做任何校验：`status` 只决定标签和框的墨色，由你根据自己的校验结果设置。

## 导入

```rust
use hikari_components::*;          // FormField, FormFieldStatus
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 形式是一个普通函数 `FormField(FormFieldProps { … })`。在 `rsx!` 里每个 prop 都可以省略——省略的 prop 取默认值。children 是字段的默认插槽。下面的示例省略了本页刚展示过的导入。

## 标签、必填标记与帮助文本

`label` 渲染标签；空字符串表示「完全没有标签」。`required` 在它后面加一个红色星号。`help_text` 在控件下方渲染一行文字。children 就是你放在这两者之间的内容。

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

## 状态与错误行

`status` 用四种墨色之一给标签和外层刷色：`FormFieldStatus::Default`（默认）、`Error`、`Warning` 与 `Success`。信息行只要设置了 `help_text` 就显示它；只有 `help_text` 未设置时才显示 `error_message`（错误的墨色本身不会压掉帮助文本）。`show_status` 保持默认（`true`）时，只要 `error_message` 有值这一行就出现；关掉它则隐藏这一行、保留墨色。示例显式传了 `help_text: None`，好让每条结论都能说话。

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

## 帮助文本与信息行的取舍，以及任意子控件

`help_text` 压过 `error_message`：两者都设置时只渲染帮助行。因此常驻说明放帮助文本、当下的判定放信息行，想让判定说话时就要清掉帮助文本。children 是插槽，所以一个字段既可以装开关、复选框，也可以装一个列表——什么都行。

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

**属性** — `FormField`

| 属性 | 类型 | 默认值 | 说明 |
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

## 注意事项

- 收尾那一行只放一条信息：帮助文本与错误信息共用一个位置，且帮助文本永远优先。必须同时展示两者的字段得自己再加一行。
- `status` 只是表现层。这个组件里没有任何东西会去看 children 或判断值是否合法。
- `show_status` 只控制信息行的开关；无论它如何，状态墨色都留在标签上，而且只要 `help_text` 有值就仍然优先。
- 信息行无论状态如何都带 `hk-form-field-error-msg` 类——区分警告与成功的是标签上的墨色，信息行本身不做区分。
- children 原样渲染：没有任何标签与它们建立程序化关联，也不会生成 id。
- `class` 与 `style` 落在外层上。

## 无障碍

- 标签是一个不带 `for` 的 `<label>` 元素，因此并没有绑定到子控件。给子控件自己的 `id` 并显式关联，或者用 `aria-labelledby`，或者用一个自带名称的控件。
- 必填标记只是一个 `*` 字形：纯视觉。请在控件本身上设 `required`，让辅助技术知道。
- 信息行没有作为描述接到控件上；有需要时用子控件上的 `aria-describedby` 连起来。
- 状态墨色是纯颜色的——信息文字也必须说明哪里不对。

## 相关组件

- [Input](./input.md)——现行的文本字段，自带标签、提示、错误行与必填标记。
- [NumberInput](./number-input.md)——带尾部步进列的数字字段。
