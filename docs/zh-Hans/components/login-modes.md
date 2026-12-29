---
title: 登录模式
icon: git-fork
component:
  layer: layer3
  group: auth-identity
  order: 604
  vue: HkLoginFlow
  parent: login-flow
---

# 登录模式

Hikari 提供同一套登录流程（`HkLoginFlow`），并在它周围提供三样东西，让每个 Celestia 前端都能从服务端的登录策略文档挂载相同的登录界面：发现适配器、跳转屏幕，以及可以成为真实链接的频道行。

```mermaid
flowchart LR
  D[登录策略文档] --> A[hkLoginPlanFromDiscovery]
  A -->|local / federated| F[HkLoginFlow]
  A -->|relay| S[HkAuthHandoff status=redirecting]
  S --> R[中央登录]
  R -->|回调| C[HkAuthHandoff status=completing]
  C -->|成功| O[HkAuthHandoff status=success]
  C -->|失败| X[HkAuthHandoff status=failed / expired]
  C -->|已登录但无权| F[HkAuthHandoff status=forbidden]
```

## 三种模式

| 模式 | 密码表单 | 提供方行 | 宿主挂载的内容 |
| --- | --- | --- | --- |
| `local` | 一个凭据频道 | `oauth` 以外的所有入口类型（目前为 `passkey`、`custom`） | 单频道的 `HkLoginFlow`，没有分段组 |
| `federated`，`password: true` | 一个凭据频道 | 全部方法（`oauth`、`passkey`、`custom`）各自成为一个 `sso` 频道，与凭据频道并列——**不在表单下方堆叠任何行** | 每个方法一个频道、凭据频道在首位 |
| `federated`，`password: false` | 无 | 每个方法各自成为一个 `sso` 频道 | 每个方法一个频道的 `HkLoginFlow` |
| `relay` | 无 | 无 | **不挂载 `HkLoginFlow`**——由 `HkAuthHandoff` 跳转到中央登录 |

## 发现适配器

`loginDiscovery.ts` 是一组纯函数：没有响应式、不请求接口、不拼接 URL。类型与线上文档逐字段对应（`version`、`mode`、`password`、`methods[]`、`relay`）。

```tsx
import {
  hkLoginPlanFromDiscovery,
  type HkLoginDiscovery,
  type HkLoginPlan,
} from "@celestia-island/hikari";

// 服务端给什么就是什么：version、mode、password、methods[]、relay?。
declare const policy: HkLoginDiscovery;

const plan: HkLoginPlan = hkLoginPlanFromDiscovery(policy, {
  credentialsKey: "cloud",      // 默认 "cloud"
  credentialsLabel: "Celestia", // 可选的分段标签
});
const channel = plan.defaultChannel ?? "";
```

`plan.channels` 就是主机传给 `HkLoginFlow` 的 `v-model` 种子；挂载本身是
`<HkLoginFlow channels={plan.channels} modelValue={channel} … />`。

`copy` 只有这两个字段。**没有 `divider`**：分割线设施随 2026-11-26 的方法选择语法一并退役，传入即为类型错误——其它登录方式是频道，不是表单下面的一段。

| 导出 | 结果 |
| --- | --- |
| `hkLoginPlanFromDiscovery(doc, copy?)` | `{ mode, channels, defaultChannel }`；relay 模式下 `channels` 为 `[]`、`defaultChannel` 为 `null` |
| `hkRelayEntryHref(doc, returnTo?)` | 非 relay 模式返回 `null`；否则返回入口 URL，仅当返回地址是同源路径时才追加 |
| `hkIsSameOriginPath(raw)` | `/x` 为 `true`；`//host`、`/`、相对或绝对 URL，以及含反斜杠、控制字符或改变显示的格式字符的路径为 `false`（与 kirino 对导航目标的规则相同） |

未知方法类型以及 `id` 为空的方法会被忽略——适配器绝不会因为看不懂文档而抛错。

## 跳转屏幕

`HkAuthHandoff` 是"不是表单"的登录屏幕：relay 启动页、回调交换，以及终态。它构建在 `HkAuthScreen` 之上，并沿用认证卡片的语法（logo、标题、描述）。

```tsx
<HkAuthHandoff
  status={state}                 // "redirecting" | "completing" | "success" | "failed" | "expired" | "forbidden"
  logoSrc="/logo.svg"
  href={entryHref ?? undefined}  // redirecting：跳转目标
  delayMs={600}
  onRedirect={(href) => allow(href)}  // 返回 false 可取消
  onRetry={() => restart()}
  onBack={() => router.push("/login")}
/>
```

| 属性 | 默认值 | 效果 |
| --- | --- | --- |
| `status` | 必填 | `redirecting` / `completing`：加载指示器与礼貌的实时区域；`failed` / `expired` / `forbidden`：`role="alert"` |
| `title` / `description` | `undefined` | 覆盖 `hikari::authHandoff.*` 中的状态文案；默认没有描述 |
| `logoSrc` | `undefined` | 不显示 logo |
| `href` | `undefined` | 传入时组件在 `delayMs` 后跳转；不传时由宿主在 `redirect` 时跳转 |
| `delayMs` | `0` | 启动页展示多久后再跳转 |
| `actions` | `failed` / `expired` / `forbidden` 为 `["back"]`，其余为 `[]` | 内置按钮；`actions` 插槽会替换它们。需要「重试」的宿主自己传——`failed` 默认永不渲染重试 |

事件：`redirect(href)`、`retry()`、`back()`。插槽：`header`、`footer`（转发给 `HkAuthScreen`）、`actions`。

### 已登录，但无权进入这一面

`forbidden` 是第六个状态，也是唯一一个与「交换」无关的状态：用户**已经登录**，但这一面对该账号不开放（仅管理员可见的页面、不属于他的租户、套餐里没有的功能）。它刻意复用 `failed` 的外壳与卡片语法——不新建组件——宿主可以依赖的差别只有三处：

- **文案** — `hikari::authHandoff.forbidden`（"你没有访问此页面的权限"，11 语齐全）；`title` / `description` 照常覆盖。
- **播报** — 根节点 `role="alert"`；传了 `description` 就渲染成图标引导的错误 alert，与 `failed` 完全一致。
- **恢复** — 默认动作只有 `["back"]`。重试不能授予权限，所以组件不提供重试；拒绝是暂时性的宿主（比如用户还能自己切租户）自己传 `actions={["retry", "back"]}`。

```tsx
import { HkAuthHandoff } from "@celestia-island/hikari";

export default () => (
  <HkAuthHandoff
    status="forbidden"
    title="仅管理员可见"
    description="本页需要管理员角色，请联系工作区所有者授予。"
    onBack={() => router.push("/")}
  />
);
```

六个状态一句话分清：`redirecting` / `completing` = 进行中（加载指示器 + 礼貌实时区域）；`success` = 完成，无动作；`failed` / `expired` / `forbidden` = 被拒绝（alert 区域，默认只有「返回」）。

## 登录错误码

每个走完 OAuth / OIDC 往返的前端都会在线上拿到一个错误码：要么是身份提供方的（`access_denied`、`invalid_scope`……），要么是 relay 自己的（`unlinked`、`already_linked`……）。hikari 为两者提供**同一张表**，用户不管失败出在哪一层，读到的都是同一类句子：

```tsx
import { oauthErrorCodeFromQuery, oauthErrorLine, oauthErrorText, useI18n } from "@celestia-island/hikari";

const { t } = useI18n();
const code = oauthErrorCodeFromQuery(window.location.search);   // 先读 `error`，再读 `oauth_error`
const text = oauthErrorText(code, t);                           // 应用当前语言的可读句子
```

| 导出 | 结果 |
| --- | --- |
| `OAUTH_ERROR_CODES` | RFC 6749 §4.1.2.1 的规范集：`invalid_request`、`unauthorized_client`、`access_denied`、`unsupported_response_type`、`invalid_scope`、`server_error`、`temporarily_unavailable` |
| `OIDC_ERROR_CODES` | OpenID Connect Core §3.1.2.6 的补充：`login_required`、`consent_required`、`interaction_required`、`account_selection_required`、`registration_not_supported` |
| `TOKEN_ENDPOINT_ERROR_CODES` | RFC 6749 §5.2 的令牌端点集——中转层在服务端完成换取，再由它自己把结果转发出来：`invalid_client`、`invalid_grant`、`unsupported_grant_type` |
| `JAR_ERROR_CODES` | RFC 9101 §7 的签名请求对象集——恰好四个，该节只定义这四个：`invalid_request_uri`、`invalid_request_object`、`request_not_supported`、`request_uri_not_supported` |
| `BEARER_ERROR_CODES` | RFC 6750 中受 Bearer 保护的资源在跳转过程中返回的集：`invalid_token`、`insufficient_scope` |
| `OIDC_REQUEST_NOT_SUPPORTED_CODE` | `request_not_supported_oidc`——OpenID Connect 对 RFC 9101 的 `request_not_supported` 的同名拼写。两条都进表；OIDC 这条加了命名空间，因为 `hikari::oauthError.*` 家族放不下两个同名键 |
| `HIKARI_HANDOFF_ERROR_CODES` | 家族自己的跳转原因——ayane 后端写进 `?oauth_error=` 的**全部**线上取值：`denied`、`state`、`code`、`binding`、`mismatch_provider`、`token`、`identity`、`unreachable`、`unlinked`、`already_linked`、`link_failed`、`store`、`unconfigured`、`unknown_provider`、`not_configured` |
| `KNOWN_OAUTH_ERROR_CODES` | 以上全部并集——37 个码，无重复 |
| `oauthErrorText(code, t?)` | 可读句子；不传翻译器时给英文。宽松的线上拼写（`" access_denied "`、`"Access_Denied"`）会折叠到对应码 |
| `oauthErrorLine(code, t?)` | 与 `oauthErrorText` 同一句（别名；宿主要打日志时可从 `oauthErrorCodeLabel` 取原始值） |
| `oauthErrorKey(code)` | 句子背后的 `hikari::oauthError.*` 键 |
| `oauthErrorCodeLabel(code)` | 屏幕上应打印的原始码（`""` / `null` / `undefined` 为空白） |
| `oauthErrorCodeFromQuery(query)` | 从回调 URL 取码：先 `error`，再 `oauth_error` |

重定向背后的这三组 RFC 码之所以在表里，是因为服务端中转会**转发**它们：中转层自己换取令牌，所以身份提供方的 §5.2 结论从不会以重定向形式到达浏览器——中转层改用它自己的 `error` 字段再发一次。JAR 被拒（§9101）以及跳转过程中受 Bearer 保护的调用（§6750）同理。这样到达的码是真实的线上取值，不是服务端怪癖，所以这三组都读作句子，而不是"未知登录错误"。

每个码在 11 语里都有自己的句子。**未知码 fail-open 但不吞掉**：渲染通用句并**保留原码**——"未知登录错误（xyz123）"——因为报得出码的工单可诊断，"它就是失败了"的工单不可诊断。任何一句文案都不带 `{code}` 占位符：原码由函数自己拼上去，所以即使 `t` 不做具名插值（hikari 自己的 `useI18n().t` 就不做）也不会在屏幕上露出花括号。在跳转屏幕上把它作为 `description` 渲染即可：

```tsx
import { HkAuthHandoff, oauthErrorCodeFromQuery, oauthErrorLine, useI18n } from "@celestia-island/hikari";

export default () => {
  const { t } = useI18n();
  const code = oauthErrorCodeFromQuery(window.location.search);
  return (
    <HkAuthHandoff
      status="failed"
      description={oauthErrorLine(code, t)}
      onBack={() => { window.location.assign("/login"); }}
    />
  );
};
```

表里还没有的码，请把 `oauthErrorCodeLabel(code)` 的原始值一起上报（或送进错误上报）——那是通用句给不了的那一半。

## 链接行

`HkAuthChannelListEntry`——以及转发它的 `HkLoginSsoChannel`——可以带 `href`。此时该行渲染为真实的 `<a href>`：中键、Ctrl 点击可用，爬虫也能看到目标。`select(key)`（或 `sso-click`）仍会先触发，且绝不会阻止导航。禁用的链接没有 `href`，与禁用按钮一样被跳过，并带有 `aria-disabled="true"`。不传 `href` 时该行仍是 `<button type="button">`，与之前一致。

## 宿主职责

- 在服务端校验登录策略文档；hikari 信任传入的内容。
- relay 模式下不要挂载 `HkLoginFlow`——挂载 `HkAuthHandoff`。
- 只传同源路径作为返回地址；可使用 `hkIsSameOriginPath` 或你自己的白名单。
- 行的 `href` 同样必须是同源路径（文档在服务端校验）；hikari 不做检查。

## 内置中央身份提供方行的默认呈现

中央身份提供方（登录策略文档里的 `provider: "erp"`）在线上协议里没有自己的名字和图标，于是每个宿主各写各的——行里一个裸 `erp`，或者手写一个「Celestia ID」却没有图标。hikari 把这两样默认值一并提供：

- **名字** —— `hkCentralAuthName()`，或你手写的那句 `t(HK_CENTRAL_AUTH_NAME_KEY, HK_CENTRAL_AUTH_NAME_EN)`（`hikari::loginFlow.providerCelestiaAuth`，11 种语言均已提供）。优先用 `hkCentralAuthName()`：它读的是 hikari 自己的语言上下文，即使宿主的 i18n 目录没有合并 `hikari::` 键也照样是本地语言。请在渲染函数或 `computed` 里调用，不要在模块顶层取值。
- **图标** —— `hkCentralAuthMarkSrc`，一条 64×64 的内嵌 WebP data URI。按 16×16 渲染；源图自带边距，保证与周围图标视觉大小一致。

运营者的自设永远优先：部署配置里给出的 provider `label` 或 `icon` 不会被替换。只有当 label 退化为 id 时才用内置名（判断用 `hkProviderLabelIsId`），只有服务端没给 icon 时才用内置图标。没有配置该 provider 的部署毫无变化——自部署默认仍是本地账密登录。

另有一条渲染规则来自 hand-off：跳转（sso）通道本来没有第二步，所以对它传 `step="verify"` 会作为兜底渲染账号主体。宿主若从 OAuth 回调收到了二次验证因子表并传入 `verifyFactors`，该 sso 通道便会像账密通道一样渲染验证步骤——否则「仅 SSO + 启用 MFA」的部署会走死。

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
