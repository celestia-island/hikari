---
title: 登录卡片
icon: user
component:
  layer: layer3
  group: auth-identity
  order: 601
  vue: HkSignInCard
  rust: SignInCard
  parent: login-flow
---

# SignInCard 登录卡片

`HkSignInCard` 属于 [LoginFlow](./login-flow.md)：它是凭据主体——一个用户名字段、一个可选的密码字段与一个块级提交——流程为每个 `credentials` 渠道把它挂载进自己的卡片外框里。它本身也是一张完整的卡片，所以设置对话框或邀请表单可以只要一个名字和一个密码，而不必把渠道那一套机构一起带来。

- 这个面已有自己的外框时，单独挂载它；宿主外框已经存在、只应该换掉主体时，传 `bare`——[LoginFlow](./login-flow.md) 正是这样用它。
- 卡片收集值并发出意图；它从不和后端说话，所以每个应用保留自己的鉴权客户端，而视觉语言保持一致。
- 第二因素是 [MfaVerifyCard](./mfa-verify-card.md)；每个提供方一行的列表是 [AuthChannelList](./auth-channel-list.md)。

## 导入

```tsx
import { HkSignInCard } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SignInCard
use hikari_components::prelude::*; // SignInCardProps, SignInSubmit, rsx!, VNode
```

Rust 形态是一个普通函数 `SignInCard(SignInCardProps { … })`。两个字段在 prop 结构体里无条件存在（`title` 与 `username_type` 带默认值），所以省略某个字段是取默认而不是错误。唯一的结构性差异在第二节里写清：Vue 把两个字符串放在 ref 里，镜像完全受控。

## 双字段卡片与账号优先卡片

`passwordField`（默认 `true`）决定密码字段到底存不存在。账号优先的流程传 `false`：字段被**省略**，而不是隐藏，所以没有任何凭据管理器会提议保存一个卡片从不收集的密码。此时 `submit` 以空密码触发，真正的证明发生在宿主的下一步里。

卡片在忙碌（`loading` 或 `disabled`）、用户名为空、或者——仅在 `passwordField` 打开时——密码为空时拒绝提交。用户名在发出前被修剪；密码原样传递。提交按钮的守卫与它自己的 `disabled` 表达式相同，另加它自己 `loading` prop 带来的在飞状态。

```hikari tsx
import { HkSignInCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "360px" };

export default () => (
  <div style={frame}>
    <HkSignInCard
      title="Sign in"
      subtitle="Continue with your account"
      initialUsername="ada"
      submitLabel="Sign in"
    />
    <HkSignInCard
      title="Continue"
      subtitle="We will ask for your password on the next step"
      usernameType="email"
      usernamePlaceholder="name@example.com"
      passwordField={false}
      submitLabel="Continue"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:360px",
        SignInCard {
            title: "Sign in".to_string(),
            subtitle: Some("Continue with your account".to_string()),
            username: "ada".to_string(),
            submit_label: Some("Sign in".to_string()),
        }
        SignInCard {
            title: "Continue".to_string(),
            subtitle: Some("We will ask for your password on the next step".to_string()),
            username_type: "email".to_string(),
            username_placeholder: Some("name@example.com".to_string()),
            password_field: false,
            submit_label: Some("Continue".to_string()),
        }
    }
}
```

`[D]` 两种形态的差异在于字符串住在哪里。Vue 把 `username` 与 `password` 放在本地 ref 里，第一个由 `initialUsername` 播种，并发 `submit(username, password)`。镜像**完全受控**：宿主拥有两个字符串，经由 `on_username_change` / `on_password_change` 收到每一次击键，意图以 `SignInSubmit { username, password }` 的形式抵达 `on_submit`。所以 `initialUsername` 没有 Rust 对应物——传值*就是*播种。因此一张从未被输入过的卡片在两种形态下都渲染出空的密码框，上面那一对正是这样。

## 自动填充、占位符与页头

`usernameAutocomplete` 与 `passwordAutocomplete` 以可空方式解析：显式 token 胜出，未设置的走 hikari 的运行时凭据策略——浏览器里是标准浏览器 token（`username` / `current-password`），原生外壳里是抑制 token。知道得更清楚的宿主自己传 token。

`usernamePlaceholder`、`submitLabel` 与密码占位符回退到 `hikari::signIn.*` 的本地化文案，所以没有写任何文案的卡片仍然以当前语言可读。`usernameType` 把字段切成 `"email"` 以用于标识符登录。`title`、`subtitle` 与 `logoSrc` 构建外壳页头；`logo` 是胜过 `logoSrc` 的插槽。

```hikari tsx
import { HkSignInCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "360px" };

export default () => (
  <div style={frame}>
    <HkSignInCard
      title="Sign in"
      usernameType="email"
      usernamePlaceholder="name@example.com"
      usernameAutocomplete="email"
      passwordAutocomplete="current-password"
      initialUsername="ada@example.com"
    />
    <HkSignInCard title="Sign in" loading initialUsername="ada" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:360px",
        SignInCard {
            title: "Sign in".to_string(),
            username_type: "email".to_string(),
            username_placeholder: Some("name@example.com".to_string()),
            username_autocomplete: Some("email".to_string()),
            password_autocomplete: Some("current-password".to_string()),
            username: "ada@example.com".to_string(),
        }
        SignInCard {
            title: "Sign in".to_string(),
            loading: true,
            username: "ada".to_string(),
            password: "correct horse battery".to_string(),
        }
    }
}
```

`loading` 是宿主的在飞标志：它禁用**两个**字段（不只是按钮），并驱动提交按钮的忙碌外观。上面第二张卡片就是那个状态。`[D]` Vue 的密码字段是 `HkInput variant="password"`——hikari 的点阵表面，带按住显示的眼镜——而镜像渲染的是朴素 `Input` 配原生 `type="password"`，因为那个表面没有 Rust 镜像；`name` / `autocomplete` / `placeholder` 契约完全一致。

## 宿主外框里的裸主体

`bare` 只渲染凭据片段——`<form>` 加页脚块，带同样的包裹类——没有卡片外壳、没有页头、没有 `top` 插槽。那正是 [LoginFlow](./login-flow.md) 挂进它稳定外框里的形状：切换渠道必须让主体交叉淡入，绝不消散它周围的外壳。`bare` 在 setup 时读一次，像一个静态形状：要切换它请重新挂载，而不是翻转 ref。

```hikari tsx
import { HkSignInCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const shell: CSSProperties = {
  width: "360px",
  padding: "24px",
  borderRadius: "16px",
  border: "1px solid rgba(127,127,127,0.25)",
  display: "grid",
  gap: "16px",
};

export default () => (
  <div style={shell}>
    <h2 style={{ margin: 0, fontSize: "18px" }}>Sign in</h2>
    <HkSignInCard
      bare
      initialUsername="ada"
      usernameType="email"
      passwordField={false}
      submitLabel="Continue"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px;padding:24px;border-radius:16px;border:1px solid rgba(127,127,127,0.25);display:grid;gap:16px",
        h2 { style: "margin:0;font-size:18px", "Sign in" }
        SignInCard {
            title: "Sign in".to_string(),
            username: "ada".to_string(),
            username_type: "email".to_string(),
            password_field: false,
            submit_label: Some("Continue".to_string()),
        }
    }
}
```

`[D]` 镜像没有 `bare` 开关，因为它总是组合完整卡片：拥有自己外框的 Rust 宿主自己挂页头，让 `SignInCard` 在它里面画卡片，或者直接画表单。上面那一对展示的是诚实的对比——Vue 主体坐在宿主的页头里，Rust 卡片自带页头——而不是假装两个 DOM 形状一样。

`top` 插槽渲染在卡片页头与表单之间、**在** `<form>` 之外，所以它里面的标签页或 SSO 按下永远不会提交；`usernameIcon` 覆盖用户名字段里的用户字形，而 `footer` 渲染在提交按钮下方。两者都只在宿主传入时才转发给外壳，所以永远不会出现空的带内边距的带。

```hikari tsx
import { HkSignInCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkSignInCard
      title="Sign in"
      initialUsername="ada"
      v-slots={{
        top: () => <p style={{ margin: 0, fontSize: "13px" }}>Use the account your administrator gave you.</p>,
        footer: () => <p style={{ margin: 0, fontSize: "12px" }}>By continuing you accept the terms of use.</p>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SignInCard {
            title: "Sign in".to_string(),
            username: "ada".to_string(),
            top: Some(rsx! { p { style: "margin:0;font-size:13px", "Use the account your administrator gave you." } }),
            footer: Some(rsx! { p { style: "margin:0;font-size:12px", "By continuing you accept the terms of use." } }),
        }
    }
}
```

Rust 侧两个插槽都是 `Option<Element>`，所以要 `Some(rsx! { … })` 包裹；镜像只在宿主传入时才转发，所以永远不会渲染空的带内边距的带。

**源码怪癖。** Vue prop 把 `title` 记成必填（"Card title (shell mode). Unused in `bare` mode"），却把它声明为 `default: ""`，而独立卡片总是把它传给 `HkAuthCard`——所以一张没有标题的卡片会渲染出空的 `<h1 class="s-auth-title"></h1>` 而不是失败。那是缺陷，不是受支持的行为：外壳模式下务必传 `title`。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `""` | — |
| `logoSrc` | `String` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `usernameAutocomplete` | `String` | `undefined` | — |
| `passwordAutocomplete` | `String` | `undefined` | — |
| `submitLabel` | `String` | `undefined` | — |
| `usernameType` | `String` | `"text"` | — |
| `usernamePlaceholder` | `String` | `undefined` | — |
| `passwordField` | `Boolean` | `true` | — |
| `initialUsername` | `String` | `""` | — |
| `bare` | `Boolean` | `false` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `submit` | `string, string` |

### Rust

**属性** — `SignInCard`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Card title (Vue: `title`, required). |
| `subtitle` | `Option<String>` | `None` | Card subtitle; empty/absent renders no line. |
| `logo_src` | `Option<String>` | `None` | Logo image URL (Vue: `logoSrc`); ignored when `logo` is set. |
| `logo` | `Option<Element>` | `None` | Logo slot (Vue: the `logo` slot) — wins over `logo_src`, like Vue. |
| `loading` | `bool` | `false` | External in-flight state; disables both fields and drives the submit button's loading look. |
| `disabled` | `bool` | `false` | Extra guard on top of the built-in empty-field gate (Vue: `disabled`). |
| `top` | `Option<Element>` | `None` | Content between the card header and the credential form (Vue: the `top` slot). |
| `username` | `String` | `""` | Controlled username value (Vue: the local `username` ref, seeded by `initialUsername`). |
| `password` | `String` | `""` | Controlled password value (Vue: the local `password` ref, always ""). |
| `username_placeholder` | `Option<String>` | `None` | Username placeholder; `None` falls back to the locale string. |
| `username_type` | `String` | `"text".to_string()` | Native username field type (Vue: `usernameType`, default `"text"`); switch to `"email"` for identifier logins. |
| `username_autocomplete` | `Option<String>` | `None` | Username autocomplete token; `None` uses the browser default (`username`). |
| `password_autocomplete` | `Option<String>` | `None` | Password autocomplete token; `None` uses the browser default (`current-password`). |
| `submit_label` | `Option<String>` | `None` | Submit caption; `None` falls back to the locale string. |
| `password_field` | `bool` | `true` | Render the password field at all (Vue: `passwordField`, default true). |
| `footer` | `Option<Element>` | `None` | Footer slot (remember-me, protocol links, …), forwarded to the card. |
| `on_username_change` | `Option<EventHandler<String>>` | `None` | Field updates (Vue: `update:modelValue` on each `HkInput`) — the host owns the values. |
| `on_password_change` | `Option<EventHandler<String>>` | `None` | Password field updates (Vue: `update:modelValue`). |
| `on_submit` | `Option<EventHandler<SignInSubmit>>` | `None` | The credential intent (Vue: the `submit` emit). |
| `class` | `String` | `""` | Host class, appended to the card's `.s-auth-card-height` wrapper (Vue falls `attrs.class` through to the root). |

<!-- api:end -->

## 无障碍

- 凭据字段住在真正的 `<form class="s-auth-credentials">` 里，它的提交处理函数取消默认行为并调用卡片自己的守卫——在两个字段里任一按 Enter 与按按钮走同一个检查，所以两条路径不可能互相矛盾。
- 两个字段都带 `name` 属性（`signin-username` / `signin-password`）与显式的 `autocomplete` token，这正是让密码管理器正确填写它们的东西；账号优先模式下密码输入根本不存在，所以管理器永远不会被提议一个卡片不会发送的字段。
- 提交按钮是原生 `<button>`，无障碍名称就是它可见的标签；没有会与文本漂移的单独 `aria-label`。`disabled` 是原生属性，所以忙碌状态把它移出 Tab 顺序——在飞状态也通过按钮自己的加载呈现传达。
- 页头是一个 `h1`（卡片标题）后跟一个可选段落；字段有占位符，但外壳页头没有链接到它们的 `aria-labelledby`，所以在一页上渲染多张鉴权卡片的宿主应给每张一个可区分的 `title`。
- `bare` 模式下片段完全没有页头；表单的无障碍名称那时完全取决于宿主自己的标记，这就是 [LoginFlow](./login-flow.md) 在裸主体上方渲染页头的原因。

## 相关组件

- [LoginFlow](./login-flow.md) — 这张卡片作为其凭据主体的面板；它以 `bare` 模式挂载本卡片，并掌管它周围的渠道切换与步进验证替换。
