---
title: 登录渠道列表
icon: rows-2
component:
  layer: layer3
  group: auth-identity
  order: 603
  vue: HkAuthChannelList
  parent: login-flow
---

# AuthChannelList 登录渠道列表

- 只要目的地是被点名的、而不是被猜的，就用它：这一行写明渠道的名字，而它所取代的小方块图标把那个名字藏在悬停提示后面。
- 控件契约与鉴权套件其余部分相同——列表从不和后端说话。宿主注入 `methods` 并处理 `select(key)`，或者给某一行一个 `href`，让这一行自己导航。
- 它父件的其他主体是凭据用的 [SignInCard](./sign-in-card.md) 与步进验证用的 [MfaVerifyCard](./mfa-verify-card.md)。

## 导入

```tsx
import { HkAuthChannelList, type HkAuthChannelListEntry } from "@celestia-island/hikari";
```

`HkAuthChannelList` 仅 Vue 有：`packages/components/src` 不提供 `AuthChannelList` 镜像，也没有 `pub fn AuthChannelList`，所以本页的 Rust 一侧在这一批里没有对应物。一个条目是 `{ key, label, icon?, disabled?, href? }`。

## 行、名字与标记

每个条目变成一行。标记是可选的预构建 vnode——品牌 SVG、`<img>`、宿主渲染的任何东西——它带 `aria-hidden`，所以缺图标时槽位留空，标签仍然承载整行。标签既是可见的名字，也是这一行的无障碍名称。

没有 `href` 的行是 `<button type="button">`：按下它发出 `select(key)`，由宿主自己导航。带 `href` 的行是真正的 `<a>` 元素，所以中键点击、ctrl 点击与爬虫都能工作；`select(key)` 先同步触发——在浏览器跟随链接之前——并且默认导航**不被**阻止。

```hikari tsx
import { HkAuthChannelList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", width: "360px" };
const methods = [
  { key: "cloud", label: "Celestia Cloud", href: "https://example.com/oauth/cloud" },
  { key: "github", label: "GitHub", href: "https://example.com/oauth/github" },
  { key: "feishu", label: "Feishu", disabled: true },
];

export default () => (
  <div style={column}>
    <HkAuthChannelList methods={methods} />
  </div>
);
```

列表刻意是朴素的装饰：每个渠道一行带边框，由 token 驱动、感知深色模式，没有方形外框也没有悬停揭示。它取代了小图标方块，成为登录流程目的地按钮的形态，因为方块把渠道名字藏在提示后面，而一行把它说出来。

## 被禁用的目的地

条目上的 `disabled` 把这一行移出动作，却不把它移出视野——部署可能想在飞书还在接线时显示它存在。被禁用的按钮行带原生 `disabled` 属性；被禁用的*链接*行不能（锚点没有原生禁用态），所以它完全丢掉 `href` 并保留 `aria-disabled="true"`，让这个状态仍被宣告。两种情况下按下处理函数都是惰性的。

```hikari tsx
import { HkAuthChannelList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { width: "360px" };
const methods = [
  { key: "passkey", label: "Passkey", disabled: true },
  { key: "totp", label: "Authenticator app", disabled: true },
  { key: "recovery", label: "Recovery code" },
];

export default () => (
  <div style={column}>
    <HkAuthChannelList methods={methods} />
  </div>
);
```

## 一行还是多行

列表在两种形状里是同一个组件，这就是 [LoginFlow](./login-flow.md) 不需要第二个的原因。单提供方的 `sso` 渠道只传一个条目——这一行点名目的地，`sso-click` 把宿主送去做它的 OAuth URL。多提供方的渠道把每个提供方映射成一个条目，`provider-select` 携带 `(channel, provider)`。

```hikari tsx
import { HkAuthChannelList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", width: "360px" };

export default () => (
  <div style={column}>
    <HkAuthChannelList methods={[{ key: "org", label: "Continue to your organization" }]} />
    <HkAuthChannelList
      methods={[
        { key: "github", label: "GitHub" },
        { key: "qq", label: "QQ" },
      ]}
    />
  </div>
);
```

**仅 Vue。** 这个组件没有 Rust 孪生，所以本页每个示例都只有 TSX；需要同样列表的 Rust 宿主自己构建这些行，并回链到 [SignInCard](./sign-in-card.md) 与 [MfaVerifyCard](./mfa-verify-card.md)——那两件才是确实存在的鉴权镜像。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `methods` | `Array as () => HkAuthChannelListEntry[]` | — | ✓ |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `select` | `string` |

<!-- api:end -->

## 无障碍

- 每一行的无障碍名称是它的 `label`，作为 `aria-label` 设在控件自身上，所以可见文本与朗读出的名称不可能漂移。
- 提供方标记包在一个 `aria-hidden` 的 span 里：品牌字形对名称毫无贡献，没有标记的行与有标记的行读起来完全一样。
- 一行是原生控件——`<button type="button">` 或 `<a href>`——所以它在 Tab 顺序里，用 Enter 与 Space（按钮）或 Enter（链接）激活，并通过浏览器自己的链接手势在新标签页打开。
- 被禁用的行要么原生 `disabled`（按钮），要么无 `href` 且带 `aria-disabled="true"`（链接）；两种形状下按下都是惰性的，但这一行仍可读，所以状态是被宣告的，而不是意味着这一行消失了。
- 列表是一列普通控件，不是 `role="list"`：没有可宣告的列表语义，在这里是正确的——这些行是备选，不是序列，读屏用户一路 Tab 会一个接一个听到目的地。

## 相关组件

- [LoginFlow](./login-flow.md) — 为每个 `sso` 渠道渲染本列表的面板，单提供方与多提供方都一样。
