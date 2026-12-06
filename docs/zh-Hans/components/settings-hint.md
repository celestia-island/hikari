---
title: 设置提示
icon: lightbulb
component:
  layer: layer3
  group: onboarding-system
  order: 684
  parent: settings-dialog
  vue: HkSettingsHint
  rust: SettingsHint
---

# SettingsHint 设置提示

`HkSettingsHint` 是设置面板里控件下方的小号低饱和解释行：一个 `p` 元素，就是宿主否则会塞进标签提示或占位符里的那句话。它是设置词汇里最小的成员——卡片的 `SettingsGroup`、有标题块的 `SettingsSub`——它存在的意义在于让"这个控件为什么存在"与"改了它会发生什么"在面板里读作普通散文，而不是躲在图标后面。

- 用于那种不属于控件标签、又长得放不进提示属性的后果或警告："Applies to every outgoing request"、"Requires a workspace restart"。
- 不要把它当错误通道：提示是静态文本，没有实时区域、没有状态 role，所以校验消息属于字段自己的错误面，不在这里。
- 它刻意不是提示气泡也不是弹层——什么都不打开、什么都不悬停、什么都不能获焦。

## 导入

```tsx
import { HkSettingsHint } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsHintProps, VNode, VText
use tairitsu_vdom::VElement;        // wrappers around the component call
```

`HkSettingsHint` 以自身名字与 `HSettingsHint` 从 Vue barrel 导出。Rust 侧 `SettingsHint` 是一个 **`theme::` 成员**，只有 `SettingsHintProps` 在 prelude 里，所以直接拼法一编译就失败：

- `use hikari_components::theme::SettingsHint;` + `rsx! { SettingsHint { … } }` → `error: could not find SettingsHint in this scope`——`rsx!` 是对着 prelude 的 props 集合解析组件块的，那里只有 props 类型。
- `rsx! { theme::SettingsHint { … } }`，以及别名形式 `use hikari_components::theme as th;` + `th::SettingsHint` → 在 `::` 处 `error: unexpected token`；组件块接受裸标识符，不是路径。

本页能编译的拼法是调用：`hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps { … })` 放在一个返回 `VNode` 的辅助函数里，作为真实元素的 `{expr}` 子节点嵌入。每个示例开头那句通配的 `use hikari_components::*;` 正是遮蔽任何后写重新导入的东西，所以没有别名能修好那两种失败形式。

## 控件下方的一句话

组件只收一个 prop，且只有一个：`children`。它渲染 `<p class="hk-settings-hint">`，把那个内容放进去，别的什么都没有——没有包裹 `div`、没有图标、没有隐藏的实时区域节点。这就是全部 API 面，而且是刻意的：提示是文本，而*哪段*文本属于宿主的一切决定都由宿主做。

那个类把这一行放进样式表的低饱和、较小字号里。比一句话更丰富的东西——一个链接、一段代码示例、一对取值——作为子节点仍然可用（段落是普通流内容），但一个发觉自己在提示里放块的宿主，通常其实是在找 `SettingsSub`。

```hikari tsx
import { HkSettingsHint } from "@celestia-island/hikari";

export default () => <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>;
```

```hikari rust
fn hint() -> VNode {
    let line = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Applies to every outgoing request.",
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![line])
}
rsx! { div { {hint()} } }
```

两张卡片是同一个段落。Vue 里文本是默认插槽；镜像里是 `children`，这就是 Rust 卡片把它写成一个具名字段的原因。

## 摆放：字段下方还是块下方

提示紧跟在它所解释的控件后面、在同一个块里，所以阅读顺序是控件 → 后果。当一串字段下方累积了好几条提示，这一串通常需要一个 `SettingsSub` 标题，好让这一组解释有个名字；一个带着五条无名低饱和行的面板，比一个带两段有标题段落的更难扫。

把提示放在控件*前面*是另一种陈述——它成为这个块的引导句而不是字段的脚注。两者都有效；无效的是一种必需行为只在提示里被陈述，因为低饱和文本容易被跳过。

```hikari tsx
import { HkInput, HkSettingsHint, HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <HkSettingsSub title="Proxy">
    <HkInput label="Proxy host" modelValue="proxy.internal.example" />
    <HkSettingsHint>Leave blank to use the system proxy.</HkSettingsHint>
    <HkInput label="Bypass list" modelValue="localhost, 127.0.0.1" />
    <HkSettingsHint>Comma-separated hosts; wildcards are not supported.</HkSettingsHint>
  </HkSettingsSub>
);
```

```hikari rust
fn proxy_block() -> VNode {
    let first = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Leave blank to use the system proxy.",
        )),
    });
    let second = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Comma-separated hosts; wildcards are not supported.",
        )),
    });
    let proxy = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Proxy".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            rsx! {
                Input {
                    label: Some("Proxy host".to_string()),
                    model_value: "proxy.internal.example".to_string(),
                }
            },
            first,
            rsx! {
                Input {
                    label: Some("Bypass list".to_string()),
                    model_value: "localhost, 127.0.0.1".to_string(),
                }
            },
            second,
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![proxy])
}
rsx! { div { {proxy_block()} } }
```

这一对坐在同一段有标题的段落里，每条提示正对着自己的标签下方——阅读顺序才是重点。Rust 卡片把标签交给 `Input` 的 `label` prop——与 TSX 形态用的是同一个字段组件。

## 文本、调性与镜像的差异

提示刻意是单色的。没有调性 prop、没有严重度、没有图标：样式表那抹低饱和的颜色是唯一信号，意义必须由句子承载。需要在面板里放警告的宿主应当用文字说出来（"Changing this restarts the workspace"），而不是指望组件给它上色——如果那个警告是可操作的，它就该待在动作旁边，而不是低饱和文本里。

**[D]** 两处与 Vue 侧有记录的差异。镜像在组件旁边提供了一个纯渲染器 `settings_hint_node(children)`，好让宿主在树外构建出一模一样的一行，而且它把子 vnode 原样透传，而不是重新包裹文本。与这套词汇其余部分一样，`.hk-settings-hint` 样式随对话框或主体注册的设置样式表到来——在两者都不挂载的页面上渲染的提示就是一个普通段落。

```hikari tsx
import { HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkSettingsHint>Changing the transport restarts the workspace.</HkSettingsHint>
    <HkSettingsHint>
      Two sentences still fit: the first states the consequence, the second states the exception.
    </HkSettingsHint>
  </div>
);
```

```hikari rust
fn hints() -> VNode {
    let restart = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Changing the transport restarts the workspace.",
        )),
    });
    let longer = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Two sentences still fit: the first states the consequence, the second states the exception.",
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![restart, longer])
}
rsx! { div { {hints()} } }
```

两张卡片展示了两种现实长度：一个分句与一对句子。比这更长的东西在面板里读作散文，大概更该放在面板所链接的文档里。

<!-- api:start -->
## API

### Vue

### Rust

**属性** — `SettingsHint`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## 无障碍

- 提示是没有 role、没有 `aria-live`、不可获焦的 `<p>`。它按文档顺序在它所跟随的控件之后被读出，这正是摆放要紧的原因：在控件之前被读到的提示解释的是错误的东西。
- 它没有作为描述接到控件上——没有 `aria-describedby` 关系，也没有 id 约定。想让读屏把解释跟字段一起宣告的宿主必须自己设 `aria-describedby`，并通过包一层给提示包裹一个 id，因为组件不渲染任何 id。
- 因为文本只靠样式变低饱和，那句话在无障碍树里仍是完整强度；低饱和是视觉处理，不是暴露决定。
- 不要把它当错误或状态通道：它没有实时区域，所以换进去的消息不会被宣告。校验反馈属于字段自己的错误面。
- 单内容契约意味着宿主无法意外放进一个 `<button>` 还指望它被宣告为动作——那会是一个段落里的按钮。块需要控件时用 `SettingsSub`。

## 相关组件

- [SettingsDialog](./settings-dialog.md) — 这些行注释其面板的设置窗口，也是注册赋予提示低饱和字面的设置样式表的组件。
