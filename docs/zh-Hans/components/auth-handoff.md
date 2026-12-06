---
title: 认证交接
icon: log-out
component:
  layer: layer3
  group: auth-identity
  order: 30
  vue: HkAuthHandoff
---

# AuthHandoff

`HkAuthHandoff` 是**不是**表单的那种登录屏：浏览器离开前往中央登录之前的中继启动页、交换回调时的「处理中」状态，以及四个终态——成功、失败、已过期、无权限。它就是认证卡片的那套语法（logo、标题、描述）挂在 [AuthScreen](./auth-screen.md) 上，完全由一个 `status` prop 驱动。

- 任何没有字段的登录步骤都用它：单点登录跳转、OAuth 回调处理器、令牌交换已经结束后用户落地的那一页。
- 它是一个**受控**组件：既不构造 URL，也不读取令牌。宿主传入 `href`（或在 `redirect` 事件里自己导航），并决定 `retry` 与 `back` 各自意味着什么。
- 带字段的界面是 [AuthCard](./auth-card.md)；本组件永远只画状态。

本组件**仅 Vue**——Rust crate 没有 `AuthHandoff` 镜像。

## 导入

`status` 是唯一必填的 prop；其余都有默认值，而正是这些默认值让组件能自行跑起来：`title` 回退到 `hikari::authHandoff.*` 文案包里的状态文案，`delayMs` 是 `0`，`actions` 在 `failed` / `expired` / `forbidden` 时回退为 `["back"]`，其余三个状态则回退成没有按钮。

```tsx
import {
  HkAuthHandoff,
  type HkAuthHandoffAction,
  type HkAuthHandoffStatus,
} from "@celestia-island/hikari";
```

## 六种状态

`status` 取 `"redirecting" | "completing" | "success" | "failed" | "expired" | "forbidden"`，它决定三件互相独立的事：

- **文案**——默认标题来自文案包（"Redirecting to sign-in…"、"Completing sign-in…"、"Signed in"、"Sign-in could not be completed"、"Your session expired. Sign in to continue."、"You do not have access to this page"）。传 `title` 会整体覆盖它；传 `description` 则在它下面加一行。
- **live region**——`redirecting` 与 `completing` 是瞬态：根节点是 `role="status"` 加 `aria-live="polite"`，并带 `is-transient` 类，主体里画一个居中的加载指示器。`success`、`failed`、`expired` 与 `forbidden` 是终态：没有加载指示器，而三个拒绝态把根节点换成 `role="alert"`。
- **主体**——瞬态状态画加载指示器；`success` 画一枚成功标记（用同一份文案包命名），且只在同时还传了 `title` 时才画；其余情况画动作行。

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";

export default () => (
  <HkAuthHandoff
    status="forbidden"
    title="Administrators only"
    description="This page needs the admin role. Ask a workspace owner to grant it."
    onBack={() => { window.location.assign("/"); }}
  />
);
```

根节点还带 `hk-auth-handoff--<status>`，所以宿主的样式表可以针对单个状态。拒绝态（失败、已过期、无权限）的描述不会作为副标题渲染：它渲染成一条错误 [Alert](./alert.md)，并把其中的 live region 关掉，因为根节点已经负责播报。

因为外壳声明了 `min-height: 100dvh`，那一列里的每张卡片都是一个页面大小的块；宿主同一时刻只挂载其中一个，只在像本文这样的文档里才把它们叠起来。

### `forbidden`——已登录，但无权进入这一面

`forbidden` 面向的是**已经登录**、却仍然不能进入这一面的调用者：仅管理员可见的页面、不属于他的租户、套餐里没有的功能。它刻意复用 `failed` 的外壳与卡片语法（一个组件，不另造第二个「无权限」面），并遵循家族的错误语法：标题、一行可读说明、一个恢复动作。默认动作只有 `["back"]`——重试不能授予权限，所以对「再来一次就能通过」的拒绝，重试是宿主显式选择（`actions={["retry", "back"]}`）。

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={stack}>
    <HkAuthHandoff status="redirecting" title="Redirecting to sign-in…" />
    <HkAuthHandoff status="completing" title="Completing sign-in…" />
  </div>
);
```

如果拒绝是以错误码形式返回的，配合共享码表读起来更顺：`description={oauthErrorLine(code, t)}`（见 [登录模式](./layer3/login-modes.md#登录错误码)）。

## 跳转契约

`redirecting` 是唯一位于自己动手的状态。挂载时——以及此后每当 `status`、`href` 或 `delayMs` 变化时——组件会为 `delayMs` 毫秒装一个计时器，然后：

1. 带着目标发出 `redirect`（`href`，未给出时是空字符串）；
2. 读取处理器的返回值。`emit()` 没法把返回值递回来，所以组件直接从自己的 vnode 上调用那个原始监听器，而**`false` 就是否决**——要取消，处理器必须 `return false`；
3. 若没有任何否决且 `href` 已设置，就赋值 `window.location`。

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";
import { ref } from "vue";

const target = ref("/login");
const note = ref("Navigation is vetoed below, so this panel stays put.");

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkAuthHandoff
      status="redirecting"
      href={target.value}
      delayMs={60000}
      description={note.value}
      onRedirect={(href: string) => {
        note.value = `Would have navigated to ${href}`;
        return false;
      }}
    />
  </div>
);
```

没有 `href` 时，组件自己不导航，由宿主在它的 `redirect` 处理器里完成跳转。计时器在卸载时清除，所以一个已经被导航离开的启动页不会稍后再触发一次。

`[D]` `redirect` 的否决只对直接返回的 `false` 生效：写成带块体、什么都不返回的箭头函数不会否决，而经过一层吞掉返回值的包装注册的处理器同样会失去否决权。

## 动作、插槽与 retry / back 动词

`actions` 是内置按钮的列表，按渲染顺序排列，取值来自 `"retry" | "back"`。每个按钮变成一个 [Button](./button.md)，标签来自文案包（"Try again" / "Back to sign in"）；只有在失败 / 过期 / 无权限的默认形态里，第一个按钮读作 `primary`，其余一律是 `secondary`。

`actions` 插槽直接胜出：宿主提供它时，内置列表根本不渲染。`header` 与 `footer` 被转发给外壳，品牌条或一组链接就是这样加入交接页的。

`retry` 与 `back` 都是普通事件。它们意味着什么完全由宿主决定——重试通常会重跑那次交换，返回通常路由到登录页。

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";
import { ref } from "vue";

const status = ref<"failed" | "expired" | "forbidden">("failed");
const trail = ref("no action yet");

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <div style={{ display: "flex", gap: "8px" }}>
      <button type="button" onClick={() => { status.value = "failed"; }}>failed</button>
      <button type="button" onClick={() => { status.value = "expired"; }}>expired</button>
      <button type="button" onClick={() => { status.value = "forbidden"; }}>forbidden</button>
      <span>{trail.value}</span>
    </div>
    <HkAuthHandoff
      status={status.value}
      description="The provider did not return a usable assertion."
      onRetry={() => { trail.value = "retry"; }}
      onBack={() => { trail.value = "back"; }}
    />
  </div>
);
```

## The screen is optional

The component brings its own screen by default: `HkAuthScreen` around the card, which is where the `min-height: 100dvh`, the header strip and the footer come from. A host that **already** owns the page — an app shell with its own `<main>`, a login page that wraps the card in its own `AuthScreen`, a stage that swaps hand-off states in place — passes `screen={false}`; leaving the default on nests two shells, which is two `100dvh` rows and a second `<main>` landmark in one document (celestia-erp #403 R2/R3: 996px of page in a 900px viewport).

`screen={false}` renders the card and nothing else:

- the same state root — `hk-auth-handoff--<status>`, the `is-transient` class, `role="status"` / `role="alert"` and the polite live region — so every status, action and announcement behaves exactly as it does on the full screen;
- **no** `HkAuthScreen`, therefore **no** `<main>`, no header strip, no footer and no `100dvh` of its own; the card is the only element the component renders;
- the `header` and `footer` slots are not rendered — there is no shell to feed, so that chrome belongs on your screen. The `actions` slot still lands, because it belongs to the card.

The live region stays the card's own: the card is the element that changes when `status` changes, so the host screen needs none — and must not wrap a second one around it, or every flip is announced twice.

```hikari tsx
import { HkAuthHandoff, HkAuthScreen } from "@celestia-island/hikari";
import { ref } from "vue";

const status = ref<"failed" | "expired" | "forbidden">("failed");

export default () => (
  <HkAuthScreen>
    {{
      header: () => <strong>Workspace</strong>,
      default: () => (
        <HkAuthHandoff status={status.value} screen={false} onBack={() => { /* route away */ }} />
      ),
    }}
  </HkAuthScreen>
);
```

The same shape inside a host shell that brings its OWN landmark is the erp case — the host's `<main>` is the only one on the page:

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";

export default () => (
  <main class="app-stage">
    <HkAuthHandoff status="forbidden" screen={false} description="This page needs the admin role." />
  </main>
);
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `status` | `String as PropType<HkAuthHandoffStatus>` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `description` | `String` | `undefined` | — |
| `logoSrc` | `String` | `undefined` | — |
| `href` | `String` | `undefined` | — |
| `delayMs` | `Number` | `0` | — |
| `actions` | `Array as PropType<readonly HkAuthHandoffAction[]>` | `undefined` | — |
| `screen` | `Boolean` | `true` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `redirect` | `string` |
| `retry` | — |
| `back` | — |

<!-- api:end -->

## 无障碍

- live region 在卡片的根节点上，它的礼貌级别跟随状态：瞬态时是 `polite`，成功时什么都不额外加，失败、已过期与无权限则是 `role="alert"`（隐含 assertive）。失败的描述刻意**不**开启第二个 live region——它里面的错误提示用了 `ownsLiveRegion={false}`——于是一次状态翻转只播报一次。
- 各状态之间 `role="status"` 与 `role="alert"` 都出自同一个元素，所以一次状态变化是元素的角色与文字同时变化。在已挂载的实例上切换 `status` 的宿主，每次变化得到一次播报；按状态重新挂载的宿主，每次都得到一个新的 region。
- logo 在构造上就是装饰性的：它是带 `alt=""` 与 `aria-hidden="true"` 的 `<img>`，所以它永远不会跟标题抢卡片的无障碍名称。
- 成功标记是卡片里的纯文本，不是 live region，所以它只在焦点或阅读顺序到达它时，作为卡片主体的一部分被播报。
- 动作按钮是普通按钮，按阅读顺序排在主体之后。没有任何焦点管理：挂载时不聚焦任何东西，卸载时也不恢复任何东西，所以以命令方式导航的宿主应当考虑离开后焦点落到目标页面的哪里。
- 瞬态状态画的加载指示器是一个既无角色也无文字的 `<div>`：它是装饰，播报来自卡片自己的 live region。跳转挂起期间卡片上没有「忙碌」状态。
- 重定向计时器对辅助技术不可见——没有任何东西播报「N 秒后跳转」。需要这一点的宿主应当把自绘的倒计时放进 `description`，并让 `delayMs` 与它保持同步。

## 相关组件

- [AuthScreen](./auth-screen.md)——这个屏幕所基于的外壳。
- [AuthCard](./auth-card.md)——同一套卡片语法，用于带字段的界面。
- [Alert](./alert.md)——失败、已过期或无权限的交接页用来渲染其描述的那条错误行。
- [登录模式](./layer3/login-modes.md#登录错误码)——RFC 6749 / OIDC 错误码表与 `oauthErrorText`。
- [Button](./button.md)——内置 `retry` / `back` 动作变成的那个按钮。
