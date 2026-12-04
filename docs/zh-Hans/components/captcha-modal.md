---
title: CaptchaModal 验证码对话框
icon: shield-check
component:
  layer: layer3
  order: 60
  vue: HkCaptchaModal
  rust: CaptchaModal
---

# CaptchaModal

`HkCaptchaModal` 是 [CaptchaWidget](./captcha-widget.md) 的对话框宿主：一个按需打开的 [Modal](./modal.md) 框架——通常是在提交时——里面用一行提示渲染供应商组件，转发校验令牌，并在供应商报告错误时自行关闭，好让调用方展示自己的消息。

`CaptchaModal` 是 Rust 镜像：同一个框架、同一行提示，挑战由宿主提供。

- 当这道校验应当在某一刻打断流程（一次提交，一个已经填完的表单上的「继续」）而不是在表单里占地方时，用对话框。
- 当验证码是表单自身布局的一部分、访客应当尽早看到时，用内嵌的组件。
- 默认宽度是 `30rem`——比框架默认的 `32rem` 窄一档，好让挑战落在一张更紧的卡片里。

## 导入

`CaptchaModal` 是普通函数 `CaptchaModal(CaptchaModalProps { … })`；在 `rsx!` 里元素写法是 `CaptchaModal { … }`。它画的框架就是已经做过镜像的 `feedback::Modal`，所以它的标记与 Vue 框架的标记共享 `hk-modal*` 这些类。

```tsx
import { HkCaptchaModal } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CaptchaModal, CaptchaChallenge, CaptchaProvider, CaptchaState
use hikari_components::prelude::*; // CaptchaModalProps, rsx!, VNode
```

## 打开、关闭与提示行

`modelValue`（Vue）/ `open`（Rust）是唯一的状态，而且它是受控的：对话框从不自己打开。Vue 只在 `modelValue` 为真时才渲染内部组件；Rust 框架在 `open` 为假时直接返回空 vnode。关闭请求只有一条路径——✕、遮罩按压或 Escape——组件到此为止。

Vue 把这个请求重新发成 `update:modelValue(false)`，并在组件报告错误时**自行**关闭，所以一次失败的挑战不会在屏幕上留下一个带着死组件的对话框。`[D]` Rust 形态通过 `on_open_change(false)` 报告每一个关闭请求，但从不自行关闭：组件里没有供应商，也就没有错误通道可反应，所以由宿主判定一次尝试失败，并由它自己关闭框架。

提示行是固定文案——"Complete the verification below to continue"——不是 prop。标题是 prop，但未设置的标题不等于空字符串：它回退到 "Security check"，而 Vue 的取值判断是 nullish，所以显式传入的空标题会保持为空。

```hikari tsx
import { HkCaptchaModal } from "@celestia-island/hikari";

export default () => (
  <HkCaptchaModal
    modelValue
    siteKey=""
    title="Security check"
    onUpdate:modelValue={() => {}}
  />
);
```

```hikari rust
rsx! {
    CaptchaModal {
        open: true,
        site_key: String::new(),
    }
}
```

## 框架转发了什么

Vue 把四个 prop 转发给组件——`siteKey`、`provider`、`scriptUrl` 与 `attempt`——并把它的 `verify` 事件原样重新发出。没有 `disabled` 的转发：对话框没有办法禁用组件，所以没有密钥的部署走占位模式。

Rust 形态转发的则是宿主侧的那套挑战词汇：`challenges`、`attempt`、`state` 与 `challenge_content` 都到达组件，`site_key` / `provider` 作为数据随行。`[D]` `scriptUrl` 不属于 Rust 表面，而 `verify` / `error` 在这里也不是事件——答题路径归宿主。

`[D]` Rust 形态多了一个 Vue 没有的**子插槽**：在提示与组件之后、渲染进 `.s-captcha-modal` 里的内容。答案输入框与提交按钮就放在这里，因为 Vue 的答题界面住在供应商的 iframe 里，不需要通道。框架还会把组件的视觉状态以 `data-state` 发布在 `.s-captcha-modal` 上，这一点 Vue 没有。

```hikari tsx
import { HkCaptchaModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const attempt = ref(0);
const last = ref("no token yet");

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button type="button" onClick={() => { attempt.value += 1; last.value = `attempt ${attempt.value}`; }}>
      Force a fresh challenge
    </button>
    <span>{last.value}</span>
    <HkCaptchaModal
      modelValue={open.value}
      siteKey=""
      attempt={attempt.value}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onVerify={(token: string) => { last.value = `token ${token}`; }}
      onError={(message: string) => { last.value = `error ${message}`; }}
    />
  </div>
);
```

```hikari rust
let close = use_signal(|| true);
rsx! {
    CaptchaModal {
        open: true,
        site_key: "host-issued".to_string(),
        challenges: vec![CaptchaChallenge::new("H7Q2", 21)],
        attempt: 0,
        state: CaptchaState::Idle,
        width: "30rem".to_string(),
        on_open_change: Some(event_handler(move |_value: bool| close.set(false))),
    }
}
```

## 宽度、标题与底下的框架

`width` 接受框架自己的预设（`xs` 20rem、`sm` 32rem、`md` 40rem、`lg` 56rem、`xl` 72rem）或任何 CSS `max-width` 值；默认是 `30rem`，这就是验证码卡片比普通对话框略窄的原因。该值会被框架限制在 `min(<value>, calc(100% - 2 * var(--viewport-gutter, 16px)))`，而在手机上框架会作为底部抽屉停靠。

`[D]` 框架在 Rust 里留给宿主的那些东西，对话框全都继承：没有 `<Teleport>`，所以这个表面就地渲染、用 `position: fixed`，并且不能待在带 transform 或 `contain` 的祖先里；没有超出宿主层叠上下文的 z 带；没有焦点陷阱；没有离场过渡，因此也没有 `afterLeave`。

```hikari tsx
import { HkCaptchaModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(false);
const trail: string[] = [];

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button type="button" onClick={() => { open.value = true; }}>Verify to continue</button>
    <HkCaptchaModal
      modelValue={open.value}
      siteKey=""
      title="One more check"
      width="sm"
      onUpdate:modelValue={(value: boolean) => { open.value = value; trail.push(String(value)); }}
      onError={(message: string) => { trail.push(message); }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        CaptchaModal {
            open: true,
            title: Some("One more check".to_string()),
            site_key: String::new(),
            width: "sm".to_string(),
        }
        CaptchaModal { open: false, site_key: String::new() }
    }
}
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `siteKey` | `String` | — | ✓ |
| `provider` | `String as PropType<HkCaptchaProvider>` | `"turnstile"` | — |
| `scriptUrl` | `String` | `undefined` | — |
| `attempt` | `Number` | `0` | — |
| `title` | `String` | `undefined` | — |
| `width` | `String as PropType<ModalWidth>` | `"30rem"` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:modelValue` | `boolean` |
| `verify` | `string` |
| `error` | `string` |

### Rust

**Props** — `CaptchaModal`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `title` | `Option<String>` | `None` | Header title; unset falls back to the catalog's "Security check" (Vue: `title ?? t(...)`). |
| `width` | `String` | `"30rem".to_string()` | Named preset (`xs`…`xl`) or any CSS max-width (Vue's `HkCaptchaModal` default is `30rem`). |
| `site_key` | `String` | `""` | Forwarded to the widget (Vue: `siteKey`). |
| `provider` | `CaptchaProvider` | `CaptchaProvider::Turnstile` | Forwarded to the widget (Vue: `provider`). |
| `attempt` | `u32` | `0` | Forwarded to the widget: bumping it rotates the challenge (&#91;D3&#93; of the widget mirror). |
| `challenges` | `Vec<CaptchaChallenge>` | `[]` | Forwarded to the widget: the host's challenge list. |
| `state` | `CaptchaState` | `CaptchaState::Idle` | Forwarded to the widget: the controlled visual state. |
| `challenge_content` | `Option<Element>` | `None` | Forwarded to the widget: a host-painted challenge that wins over `challenges`. |
| `children` | `Element` | `(empty)` | Host content rendered inside `.s-captcha-modal` after the widget (&#91;D4&#93;): the answer field / submit button the provider iframe used to own. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the requested open state (Vue: `update:modelValue`); the modal only ever requests `false` (✕, overlay click or Esc), and the host owns `open`. |

<!-- api:end -->

## 无障碍

- 框架是 `role="dialog"` 加 `aria-modal="true"`，无障碍名称取自标题。一个标题为空又没有回退的验证码对话框会变成未命名——正是回退到 "Security check" 才避免了这种意外。
- Vue 运行对话框的焦点陷阱：Tab 留在框架内，打开时焦点移进去，关闭时还给打开它的元素。Rust 框架带了 ARIA 属性与 `tabindex="-1"`，但没有陷阱、没有焦点管理，所以 Rust 宿主得自己放置并恢复焦点。
- Escape 只有在 `closable`（默认值）为真时才到达框架。Vue 里这个键在根节点读取，并让位给已经调用过 `preventDefault` 的嵌套控件；Rust 里没有陷阱，它只在焦点位于对话框内时才看得到。
- 因为供应商渲染在各自的 iframe 里，挑战内部的键盘路径归 Cloudflare 或 Google 所有。对话框与组件都不在它周围添加地标或标签。
- 出错时的自动关闭是静默的：没有任何东西播报对话框已经消失。需要可听见失败消息的宿主，应在关闭之后自己渲染一个 live region。
- Rust 的子插槽是答案输入框所在之处，而那个字段是 Rust 形态里唯一能用键盘到达的验证码输入——请给它一个真正的 `<label>`，而不是一个占位符。

## 相关组件

- [CaptchaWidget](./captcha-widget.md)——本对话框所承载的组件，也是内嵌的替代方案。
- [Modal](./modal.md)——底下的那个框架，自带宽度、内边距与关闭契约。
- [AuthSubmitButton](./auth-submit-button.md)——在提交时打开本对话框的提交控件。
