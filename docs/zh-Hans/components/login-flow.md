---
title: 登录流程
icon: log-in
component:
  layer: layer3
  group: auth-identity
  order: 600
  vue: HkLoginFlow
---

# LoginFlow 登录流程

- 凭据主体是 [HkSignInCard](./sign-in-card.md)，以 `bare` 模式挂载，这样当只有主体变化时，外框、页头和标签页都不会消散；
- 步进验证主体是 [HkMfaVerifyCard](./mfa-verify-card.md)，同样在 `bare` 模式下，承载已公布的因素梯队；
- 单提供方与多提供方的 `sso` 渠道都渲染 [HkAuthChannelList](./auth-channel-list.md)——每个目的地一整行通栏，绝不把若干行堆在表单下面。

- 当一次部署让用户从不止一个入口登录（一个 cloud 账号、一个组织漏斗、一个 OAuth 提供方），并且想要家族统一的卡片而不是各应用自己的登录屏时，用它。
- 这个组件掌管**一切视觉，而与后端无关**：没有端点，没有 URL 拼接，没有因素策略。宿主保留自己的鉴权客户端，通过 props 与事件驱动面板。
- 如果卡片要独立存在——一个重新索要密码的设置对话框、一个邀请接受表单——就单独挂 [HkSignInCard](./sign-in-card.md)；流程多出来的那套机构只有在需要编排渠道或第二因素时才回本。

## 导入

```tsx
import {
  HkLoginFlow,
  type HkLoginChannel,
  type HkLoginCredentialsChannel,
  type HkLoginSsoChannel,
  type HkLoginSsoProvider,
} from "@celestia-island/hikari";
```

`HkLoginFlow` 仅 Vue 有：`packages/components/src` 不提供 `LoginFlow` 镜像，所以 Rust 一侧在这一批里没有对应物（见本页末尾的说明）。`HkLoginChannel` 是以 `mode` 为判别键的可辨识联合：`"credentials"` 取卡片形状的字段，`"sso"` 取行形状的字段外加一个可选的 `providers` 列表。

## 渠道与分段组

只有一条的渠道列表渲染为普通卡片，不出现分段组——孤零零的一段读起来像坏掉的开关。两条及以上会把药丸组渲染在主体上方，而这个组是**唯一**的切换器：每个非主入口都是自己的渠道，绝不是表单下的一行。选中受 `modelValue` 控制；按下时以被按下的键发出 `update:modelValue`，流程自己从不改动它。匹配不到任何渠道的键回退到第一个，而不是什么都不渲染。

分段标签永远来自面板自己的词汇，绝不来自服务器给的显示名：先是显式的 `label`，否则对常规的 `cloud` / `org` 键取 `hikari::loginFlow.channelCloud` / `channelOrg` 本地化文案，再否则就是原始的键。

```hikari tsx
import { HkLoginFlow, type HkLoginChannel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  {
    key: "cloud",
    mode: "credentials",
    title: "Sign in",
    subtitle: "Continue with your Celestia account",
    usernamePlaceholder: "name@example.com",
    usernameType: "email",
    usernameAutocomplete: "email",
    initialUsername: "ada",
    passwordField: false,
    submitLabel: "Continue",
  },
  {
    key: "org",
    mode: "sso",
    title: "Organization login",
    icon: null,
    buttonLabel: "Continue to your organization",
    href: "https://example.com/oauth/org",
  },
];

export default () => (
  <div style={frame}>
    <HkLoginFlow channels={channels} modelValue="cloud" />
  </div>
);
```

`credentials` 渠道逐字段映射到 [HkSignInCard](./sign-in-card.md)：`usernameType`、`usernamePlaceholder`、`usernameAutocomplete`、`submitLabel`、`passwordField` 与 `disabled` 原样转发，而 `account-submit` 携带 `(channel, username, password)`。`passwordField` 默认为 **false**——账号优先是本家族的姿态，所以开场卡片只收集账号名，密码在步进验证时作为已公布因素中的一项被验证。

`sso` 渠道经由 [HkAuthChannelList](./auth-channel-list.md) 渲染一行，并发出 `sso-click(channel)`；带 `providers` 时改为每个提供方一行，并发出 `provider-select(channel, provider)`。带 `href` 的行是真正的链接：事件先发，导航不被阻止。

## 步骤与步进验证主体

`step` 是宿主的梯队状态：`"account"` 显示渠道主体，`"verify"` 把卡片自身的内容换成 [HkMfaVerifyCard](./mfa-verify-card.md)。这次替换以步骤为键，所以整个面板——页头文案与主体——在一个从不重新挂载的外框内交叉淡入，页头文案也切换到步进验证的词汇（`hkMfaVerifyTitle` / `hkMfaVerifySubtitle`）。当账号步骤的 `title` / `subtitle` 会读起来像卡死在登录页时，用 `verifyTitle` / `verifySubtitle` 重新品牌那个页头。

`credentials` 渠道永远有第二步。`sso` 渠道从构造上没有——`step="verify"` 会把账号主体渲染成兜底态，**除非**宿主传了一张因素表，这正是仅 SSO 的部署处理 `mfa_pending` 交接的方式。在梯队作答之前，传一个空的 `verifyFactors`；一旦作答，同一张卡片就能在任何渠道上渲染真正的步进验证。

`verifyFactors` 是已公布的梯队，`verifyProven` 为一个双凭据账号钉住已证明的因素，`verifyLoading` / `verifyResending` 是在飞标志，而 `passkeyRetryHint` / `verifyShowFactorPicker` 原样转发。事件向上回传一层：`verify(kind, proof)`、`verify-resend`、`verify-back`。`logoSrc` 供给页头的徽标框。

```hikari tsx
import { HkLoginFlow, type HkLoginChannel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  {
    key: "cloud",
    mode: "credentials",
    title: "Sign in",
    subtitle: "Continue with your Celestia account",
    usernameType: "email",
    initialUsername: "ada",
    passwordField: false,
  },
];

export default () => (
  <div style={frame}>
    <HkLoginFlow
      channels={channels}
      modelValue="cloud"
      step="verify"
      verifyFactors={["totp", "password"]}
      verifyAccountName="ada"
    />
  </div>
);
```

上面两个示例是流程的两代形态。第二个是用户在账号名被接受之后看到的东西：同一个外框、同一张卡片，不同的页头（"Verify account"），以及出现在凭据表单原位置的因素选择器。

## 在飞提交

`loading` 是凭据提交的在飞状态，它向下传进 [HkSignInCard](./sign-in-card.md)，后者禁用两个字段并驱动提交按钮的忙碌外观——流程本身不额外渲染转圈。`initialUsername` 是凭据主体的种子，并且能在账号 → 验证 → 返回的往返中存活：用户走回来时主体会重新挂载，所以已输入的账号名通过 prop 传递，而不是随主体一起消亡。逐渠道的 `initialUsername` 覆盖流程级种子，这让组织漏斗可以从空开始，而 cloud 渠道仍保留记住的账号名。

出于焦点与布局的考虑，流程在两次替换之前都会先让离场的那一代失焦：渠道切换只让被切走的主体失焦（被激活的标签页保留焦点），步骤切换则让整个面板失焦，因为入场的步进验证主体会用 `autofocus` 自己抢占光标。

```hikari tsx
import { HkLoginFlow, type HkLoginChannel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  { key: "cloud", mode: "credentials", usernameType: "email", initialUsername: "ada", passwordField: false },
  { key: "sso", mode: "sso", icon: null, buttonLabel: "Continue with the central login" },
];

export default () => (
  <div style={frame}>
    <HkLoginFlow channels={channels} modelValue="cloud" loading />
  </div>
);
```

## 一次完整的登录

这个交互示例把整套契约放在一处：宿主持有渠道、步骤与在飞标志；面板只上报意图。`account-submit` 是宿主调用自己鉴权端点的地方；`verify` 是它证明因素并决定是否继续的地方。流程里没有任何东西知道后端是什么。

```hikari tsx
import { HkLoginFlow, type HkLoginChannel, type HkMfaFactor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  { key: "cloud", mode: "credentials", title: "Sign in", initialUsername: "ada", passwordField: false },
  { key: "org", mode: "sso", title: "Organization login", icon: null, buttonLabel: "Continue to your organization" },
];

const channel = ref("cloud");
const step = ref<"account" | "verify">("account");
const pending = ref(false);
const account = ref("");
const factors = ref<string[]>([]);

function begin(_channel: string, username: string, _password: string): void {
  account.value = username;
  factors.value = ["totp"];
  step.value = "verify";
}

function verify(_kind: HkMfaFactor, _proof: string): void {
  pending.value = true;
  step.value = "account";
  pending.value = false;
}

export default () => (
  <div style={frame}>
    <HkLoginFlow
      channels={channels}
      modelValue={channel.value}
      onUpdate:modelValue={(key: string) => { channel.value = key; }}
      step={step.value}
      loading={pending.value}
      initialUsername={account.value}
      verifyFactors={factors.value}
      verifyAccountName={account.value}
      onAccount-submit={begin}
      onVerify={verify}
      onVerify-back={() => { step.value = "account"; }}
    />
  </div>
);
```

`logo` 是一个插槽（页头的标记），`top` 与 `below` 渲染在卡片自身外框之外——上方一条告知，下方一条法律声明——而 `usernameIcon` / `footer` 只在宿主传入时转发给凭据主体，因为无条件转发会遮住主体自己的兜底。

外层已经拥有边框的宿主——例如把本流程装进对话框主体的宿主——传 `framed={false}`：卡片保留自己的宽度上限、居中与内间距，只去掉自身的背景、边框、圆角、阴影和入场动画。

**仅 Vue。** `HkLoginFlow` 没有 Rust 孪生：`packages/components/src` 既没有 `login_flow.rs` 也没有 `pub fn LoginFlow`，所以 Rust 宿主得自己用 [SignInCard](./sign-in-card.md) 与 [MfaVerifyCard](./mfa-verify-card.md) 拼出同一个界面——那两件才是确实存在的镜像。因此本页的每一对 Rust 示例都是因为事实不存在而缺席，不是漏写，而上面的行为描述只针对 Vue 实现。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `channels` | `asPropType<HkLoginChannel[]>(Array)` | — | ✓ |
| `modelValue` | `String` | — | ✓ |
| `step` | <code>String as PropType&lt;"account" &#124; "verify"&gt;</code> | `"account"` | — |
| `loading` | `Boolean` | `false` | — |
| `logoSrc` | `String` | `undefined` | — |
| `title` | `String` | `undefined` | — |
| `subtitle` | `String` | `undefined` | — |
| `verifyTitle` | `String` | `undefined` | — |
| `verifySubtitle` | `String` | `undefined` | — |
| `initialUsername` | `String` | `""` | — |
| `verifyFactors` | `Array as PropType<readonly string[]>` | `() => []` | — |
| `verifyProven` | `String` | `undefined` | — |
| `verifyAccountName` | `String` | `""` | — |
| `verifyLoading` | `Boolean` | `false` | — |
| `verifyResending` | `Boolean` | `false` | — |
| `passkeyRetryHint` | `String` | `undefined` | — |
| `verifyShowFactorPicker` | `Boolean` | `true` | — |
| `framed` | `Boolean` | `true` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `string` |
| `account-submit` | `string, string, string` |
| `sso-click` | `string` |
| `provider-select` | `string, string` |
| `verify` | `HkMfaFactor, string` |
| `verify-resend` | — |
| `verify-back` | — |

<!-- api:end -->

## 无障碍

- 分段组是 HkTabs 的药丸条：一个 `tablist`，带方向键导航，而被激活的标签页在渠道切换后仍保留焦点，因为切换只让主体失焦。
- 卡片是一个 `<div>` 外框，自身没有 `role`。读屏遇到页头（`h1.s-auth-title`），然后是表单或梯队——没有任何地标把这个面板归组，所以需要一个的宿主得在流程外面包一层自己的带标签区域。
- 步骤切换会先让面板内任何持有焦点的东西失焦，然后入场的步进验证主体抢占光标。纯通行密钥账号没有文本字段，所以流程把焦点放在通行密钥动作上，而不是留在 `<body>` 上。
- 页头文案是推导出来的，绝不跨步骤继承：把登录标题冻结在步进验证主体之上，正是验证步骤词汇存在的理由。给面板做品牌的宿主也应传 `verifyTitle` / `verifySubtitle`，好让两代形态读起来像同一个产品。
- 渠道带 `href` 时，渠道行是真正的 `<a>` 元素，所以中键点击、ctrl 点击与爬虫都能工作；被禁用的行丢掉 `href` 并保留 `aria-disabled="true"`，因为锚点无法原生禁用。

## 相关组件

- [SignInCard](./sign-in-card.md) — 每个 `credentials` 渠道背后的凭据主体，也是本面板以 `bare` 模式挂载的那张卡片。
