---
title: PasswordSurface 密码表面
icon: lock-keyhole
component:
  layer: layer1
  group: text-inputs
  order: 130
  rust: PasswordSurface
---

# PasswordSurface 密码表面

`PasswordSurface` 是 Rust crate 里的带框密码输入：一把锁的前置位、一块点阵、三条叠加文字道（占位提示 / 已输入提示 / 全选提示）、一个被遮罩的 `<input>`、可选的强度圆点或显示眼睛，以及框下方一对提示行（大写锁定与全角字符）。它就是密码字段背后的渲染引擎，而它显示的每一个状态都是一份由宿主掌管的状态。

- 表单需要收集一个密文、并且宿主能自己持有字段状态（`value`、`visible` 与 `PasswordFeedback` 状态包）时，用它。
- 字段自己的外框、标签、错误行与提示行不属于这个表面——需要这些的宿主自己在它外面组装外框。
- 它旁边那些纯函数（`password_level`、`password_validation`、`password_candidates`）本身就好用：可以拿来做校验清单或建议列表，不必渲染表面。

该组件的 Vue 源文件未包含在包 barrel 的公开导出中，因此本页只记录 Rust 形式。

## 导入

```rust
use hikari_components::*;          // PasswordSurface, PasswordSize, PasswordTrailing, PasswordRevealTrigger
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, PasswordSurfaceProps
```

Rust 形式是一个普通函数 `PasswordSurface(PasswordSurfaceProps { … })`。在 `rsx!` 里每个 prop 都可以省略——省略的 prop 取默认值。下面的示例省略了本页刚展示过的导入。

## 尺寸、状态与提示

`size` 在三种框高里选一种（`PasswordSize::Sm`、`Md`——默认——与 `Lg`）；`error` 涂上错误墨色；`disabled` 与 `readonly` 抵达原生元素；`required` 标记必填。叠加文字道跟随 `feedback` 状态包：聚焦的字段显示聚焦态占位文字，有值但未聚焦的字段显示已输入提示，`caps_lock` / `full_width` 则让框下方那两条提示行出现。

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;max-width:28rem",
        PasswordSurface {
            placeholder: Some("Password".to_string()),
            feedback: PasswordFeedback { focused: true, ..PasswordFeedback::default() },
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            name: Some("password".to_string()),
            feedback: PasswordFeedback { caps_lock: true, ..PasswordFeedback::default() },
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            feedback: PasswordFeedback { full_width: true, ..PasswordFeedback::default() },
        }
        PasswordSurface {
            size: PasswordSize::Lg,
            placeholder: Some("Too short".to_string()),
            error: true,
            required: true,
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            disabled: true,
            placeholder: Some("Disabled".to_string()),
        }
    }
}
```

## 尾部动作与显示

`trailing` 决定右端放什么：`PasswordTrailing::Eye`（默认）渲染显示眼睛，`PasswordTrailing::Strength` 渲染带工具提示的红绿灯圆点，`PasswordTrailing::None` 两者都不渲染。圆点只在字段有值时出现，其等级来自宿主给的 `host_strength`，没有时取内置的 `password_level`。

表面自己从不翻转显示状态：一次按下通过 `on_visibility_change` 发布请求的状态，由宿主存进 `visible`；`visible` 为真时眼睛换成带斜杠的图标并带上 `data-revealing`。`reveal_trigger` 决定这次按下是按住（`PasswordRevealTrigger::Hold`，默认）还是点按切换。显示出来的字符是宿主内容（`reveal_content`），只在 `visible` 时渲染。

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;max-width:28rem",
        PasswordSurface { value: "hunter2".to_string(), size: PasswordSize::Sm }
        PasswordSurface { value: "hunter2".to_string(), reveal_trigger: PasswordRevealTrigger::Toggle }
        PasswordSurface {
            value: "hunter2".to_string(),
            size: PasswordSize::Lg,
            visible: true,
            reveal_content: Some(rsx! { span { class: "host-reveal", "hunter2" } }),
        }
        PasswordSurface { value: "Password1".to_string(), trailing: PasswordTrailing::Strength }
        PasswordSurface { value: "Password1".to_string(), trailing: PasswordTrailing::Strength, size: PasswordSize::Sm }
        PasswordSurface { value: "Str0ng!Passw0rd".to_string(), trailing: PasswordTrailing::Strength, size: PasswordSize::Lg }
        PasswordSurface { value: "hunter2".to_string(), trailing: PasswordTrailing::None }
    }
}
```

## 插槽与取值约定

调用方的插槽保持 Vue 形式的优先级：`prefix` 胜过 `prefix_icon`，两者任一把内置的锁换掉；`suffix` 胜过 `suffix_icon`，两者任一让内置的眼睛或圆点退场。`class` 与 `style` 落在框本身。

取值在往外走时会被清理。`on_value_change` 收到的是这次编辑之后字段应当持有的内容：`pending_clear` 置位时，已存的密码只是一个占位，在它之后继续输入只保留新尾巴；全角字符（与源码一致，一次一个）被丢掉，并由 `on_feedback_change` 报告为 `full_width`。

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;max-width:28rem",
        PasswordSurface {
            prefix: Some(rsx! { span { class: "host-prefix", "PIN" } }),
            placeholder: Some("PIN".to_string()),
            id: Some("pin".to_string()),
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            suffix: Some(rsx! { span { class: "host-suffix", "suffix" } }),
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            on_value_change: Some(EventHandler::new(|_value: String| {})),
            on_visibility_change: Some(EventHandler::new(|_visible: bool| {})),
            on_feedback_change: Some(EventHandler::new(|_feedback: PasswordFeedback| {})),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**属性** — `PasswordSurface`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `value` | `String` | `""` | The controlled value (Vue: `modelValue`). |
| `visible` | `bool` | `false` | The controlled reveal state (Vue: the internal `revealing` ref). |
| `feedback` | `PasswordFeedback` | `Default::default()` | The controlled transient flag bundle (focus, caps-lock, full-width, all-selected, pending-clear). |
| `placeholder` | `Option<String>` | `None` | Idle placeholder text (Vue: `placeholder`). |
| `disabled` | `bool` | `false` | — |
| `readonly` | `bool` | `false` | — |
| `required` | `bool` | `false` | — |
| `error` | `bool` | `false` | Error ink on the box (Vue: `error`; the message itself is HkInput's). |
| `name` | `Option<String>` | `None` | Native `name` attribute. |
| `autocomplete` | `Option<String>` | `None` | Native `autocomplete`; `None` renders Vue's browser default `"off"` (see &#91;D6&#93; — the runtime credential policy is the host's call). |
| `id` | `Option<String>` | `None` | The id the invisible input owns (Vue: `id`; no id is generated). |
| `size` | `PasswordSize` | `PasswordSize::Md` | — |
| `trailing` | `PasswordTrailing` | `PasswordTrailing::Eye` | — |
| `reveal_trigger` | `PasswordRevealTrigger` | `PasswordRevealTrigger::Hold` | Reveal interaction mode (hold / toggle). |
| `reveal_strategy` | `PasswordRevealStrategy` | `PasswordRevealStrategy::Filter` | What the reveal paints (Vue: `revealStrategy`, default `filter`). |
| `placeholder_variant` | `PasswordPlaceholderVariant` | `PasswordPlaceholderVariant::Marquee` | The placeholder's overflow strategy (Vue: `placeholderVariant`, shipped through `HkInput` on the password path). |
| `reveal_auto_hide_ms` | `u32` | `8000` | Toggle mode only (Vue: `revealAutoHideMs`, default 8000, `0` disables): the delay published through `on_auto_hide` when a toggle reveal is pressed. |
| `on_auto_hide` | `Option<EventHandler<Option<u32>>>` | `None` | The auto-hide INTENT: `Some(ms)` = hide the reveal after this delay, `None` = disarm. |
| `host_strength` | `Option<PasswordLevel>` | `None` | The host classifier's verdict (Vue: the `strengthEvaluator` prop, &#91;D5&#93;); `None` uses `password_level`. |
| `submit_on_enter` | `Option<EventHandler<()>>` | `None` | Submit intent on a modifier-free Enter (Vue: `submitOnEnter`). |
| `prefix` | `Option<Element>` | `None` | Prefix slot (Vue: `#prefix`); wins over `prefix_icon` and replaces the built-in lock. |
| `prefix_icon` | `Option<Element>` | `None` | Prefix icon slot (Vue: `#prefixIcon`). |
| `suffix` | `Option<Element>` | `None` | Suffix slot (Vue: `#suffix`); wins over `suffix_icon` and stands the built-in eye / strength dot down. |
| `suffix_icon` | `Option<Element>` | `None` | Suffix icon slot (Vue: `#suffixIcon`). |
| `reveal_content` | `Option<Element>` | `None` | The revealed glyphs, rendered while `visible` (the canvas replacement, &#91;D1&#93;). |
| `class` | `String` | `""` | Host class, appended to `.hk-pwd-box`. |
| `input_attrs` | `Vec<(String, String)>` | `[]` | Host attributes set on the invisible `<input class="hk-pwd-input">` by name, after the component's own — this is Vue's `{...restAttrs}` landing spot (`HkPasswordSurface.tsx`: the spread sits on the input, after `class="hk-pwd-input"`), and it is the element that must carry them: an `aria-label` on the box `div` names nothing, a textbox is named on the textbox. |
| `attrs` | `Vec<(String, String)>` | `[]` | Host attributes set on the BOX (`.hk-pwd-box`) — the mirror's own affordance for styling hooks that belong to the surface chrome (`data-*`, `title`). |
| `style` | `String` | `""` | Host style attribute on `.hk-pwd-box` (Vue: the fallthrough `style`). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Vue: `update:modelValue`, emitted with the sanitized value. |
| `on_feedback_change` | `Option<EventHandler<PasswordFeedback>>` | `None` | The flag transitions the surface can derive itself (input / focus / blur): store the bundle and pass it back in. |
| `on_visibility_change` | `Option<EventHandler<bool>>` | `None` | The reveal intent (`true` = show, `false` = hide). |
| `on_clear` | `Option<EventHandler<()>>` | `None` | The blur-hint click: clear the value and focus the field. |
| `on_focus_request` | `Option<EventHandler<()>>` | `None` | A placeholder tap: focus the field (Vue calls `input.focus()`). |
| `on_focus` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `focus` emit. |
| `on_blur` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `blur` emit. |
| `on_keydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Vue: the `keydown` emit, forwarded after the Enter interception. |

<!-- api:end -->

## 注意事项

- 表面自己不存任何东西。所有瞬时标志都在 `PasswordFeedback` 状态包里（`focused`、`caps_lock`、`full_width`、`all_selected`、`pending_clear`）：组件推导输入、聚焦与失焦的转换并通过 `on_feedback_change` 发布，宿主把状态包原样传回来。
- 大写锁定与全选反馈由宿主观察：两个 crate 的键盘事件都不带修饰键状态，也没有选区 API，所以这两个标志经由 `feedback` 传入。
- 点阵是静态 SVG 而不是 canvas，因此没有涟漪、没有呼吸动画、没有逐帧抖动。它用 `currentColor` 绘制。
- 显示出来的字符是宿主的 `reveal_content`；元素本身从不把原生 `input` 切成 `type="text"`。
- 没有文档级监听器：按住显示也会在框自身的松开与移出边界上结束，所以把指针拖出框会提前结束——但永远不会卡住，也不会比要求的更久可见。
- 回车提交是 `submit_on_enter`，只在无修饰键、且不在输入法组字中的回车时触发。
- 表面旁边的纯函数值得直接用：`password_level`（`Weak` / `Fair` / `Strong`）、`password_rule_table` / `password_validation`（密码与确认对的第一条失败规则）、`password_candidates`（确定性的建议生成器——同一个种子得到同一份列表）。
- 该组件的 Vue 源文件未包含在包 barrel 的公开导出中，所以本页没有 Vue 页签。

## 无障碍

- 框是一个真正的 `<input type="password">`，带 `autocomplete`（默认 `"off"`）、`data-1p-ignore` 与 `data-lpignore`，让密码管理器让路，流程由宿主掌管。
- 眼睛是一个 `<button type="button">`，带随触发模式变化的本地化 `aria-label`：点按切换是 “Show password” / “Hide password”，按住是 “Hold to show password”。它可以用 Space 或 Enter 操作，按住不放的自动重复会被忽略。
- 强度圆点带 `role="img"` 与形如 “Password strength: Fair” 的 `aria-label`；点阵本身是 `aria-hidden` 的装饰。
- `placeholder` 缺省时回退到目录里的 “Enter your password”；占位文字只是提示不是名称——请给字段配一个可见或程序化的标签。

## 相关组件

- [Input](./input.md)——通用文本字段：标签、提示、错误行、多行与数字模式。
- [SearchInput](./search-input.md)——裸搜索字段，自带前置图标与清除入口。
- [NumberInput](./number-input.md)——带步进列的数字框。
