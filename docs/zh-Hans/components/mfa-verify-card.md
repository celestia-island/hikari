---
title: 多因素验证卡片
icon: shield-user
component:
  layer: layer3
  group: auth-identity
  order: 602
  vue: HkMfaVerifyCard
  rust: MfaVerifyCard
  parent: login-flow
---

# MfaVerifyCard 多因素验证卡片

- 这个面已有自己的外框时单独挂载它，宿主外框已经存在时传 `bare`；[LoginFlow](./login-flow.md) 用的是裸形态，好让它周围的卡片永不消散。
- 卡片驱动后端公布的第二个因素；第一个因素是 [SignInCard](./sign-in-card.md) 的地盘，而备选登录目的地的列表是 [AuthChannelList](./auth-channel-list.md)。
- 与账号卡片不同：它证明的是一个因素，从不证明名字与密码，而且它自己不保留任何后端知识。

## 导入

```tsx
import { HkMfaVerifyCard, type HkMfaFactor } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MfaVerifyCard, MfaProof, MfaStep
use hikari_components::prelude::*; // MfaVerifyCardProps, rsx!, VNode
```

Rust 形态是一个普通函数 `MfaVerifyCard(MfaVerifyCardProps { … })`。`factors` 是一列已公布的种类；`HkMfaFactor` 是 `"passkey" | "totp" | "sms" | "password"` 的联合，而 Rust 侧同样的槽位是 `MfaStep::{Otp, Recovery}`。

## 因素选择器与证明字段

`factors` 是已公布的梯队。未知种类被过滤掉，卡片按梯队顺序挑选起始因素——passkey，然后 TOTP，然后 SMS，然后 password——所以只要存在抗钓鱼因素，它总在最前。空列表渲染一张没有选择器的卡片，而不是一张死卡片；当部署只公布一个因素时，`showFactorPicker={false}` 是正确选择：字段上方一个单选项选择器只是装饰。

`passkey` 以空字符串证明（WebAuthn 仪式由宿主执行，并且留在消费侧）；`totp` 与 `sms` 是六格代码行，而 `sms` 额外得到分离的 3+3 形状与重发动作；`password` 是文本字段，刻意排在最后——兜底选择，只要存在更强的东西就永远不会是被高亮的默认项。修剪后的证明不到六字符前提交被拦住，守卫在 `loading` 或 `disabled` 时同样拦。

```hikari tsx
import { HkMfaVerifyCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "380px" };

export default () => (
  <div style={frame}>
    <HkMfaVerifyCard factors={["passkey", "totp", "sms", "password"]} accountName="ada" />
    <HkMfaVerifyCard factors={["sms"]} accountName="ada" showFactorPicker={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:380px",
        MfaVerifyCard {
            step: MfaStep::Otp,
            account_name: "ada".to_string(),
        }
        MfaVerifyCard {
            step: MfaStep::Otp,
            sms: true,
            account_name: "ada".to_string(),
            code: "123456".to_string(),
        }
    }
}
```

镜像的选择器以它们各自的本地化标签（`Verification code` / `Recovery code`）提供它的两个步骤，用 `ClockOutline` 与 `FileEdit` 字形代替 Vue 的 `KeyRound` 与 `FilePenLine`；Rust 卡片上的 `sms` 与 Vue 的 `sms` 分支一样带着分隔符与重发行。下面的骨架展示 Vue 卡片如何推导自己的页头文案——以及为什么因素选择器的措辞是契约的一部分：

```hikari tsx
import { HkMfaVerifyCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "380px" };

export default () => (
  <div style={frame}>
    <HkMfaVerifyCard
      factors={["totp"]}
      accountName="ada"
      title="One more step"
      subtitle="Open your authenticator app and enter the code"
    />
  </div>
);
```

```hikari rust
rsx! {
    MfaVerifyCard {
        step: MfaStep::Otp,
        account_name: "ada".to_string(),
        title: Some("One more step".to_string()),
        subtitle: Some("Open your authenticator app and enter the code".to_string()),
    }
}
```

`title` / `subtitle` 覆盖原样胜过推导出的文案，而 Rust 侧只要覆盖存在就按原样使用，即便是空字符串。镜像的页头行是 `AuthCard` 的，与 [SignInCard](./sign-in-card.md) 渲染的是同一个。

## 错误、重发与双证明流程

卡片**没有自己的错误 prop**：Vue 侧唯一的提示面是 `passkeyRetryHint`，即通行密钥动作下方的一条警告提醒（一次失败的作用域仪式，把人引向选择器里的其他条目）。被拒的代码由宿主渲染——把消息写在卡片上方或写进宿主自己的横幅，然后调用卡片暴露的 `clearProof()`，让下一次尝试从空字段开始。`resending` 把重发标签（仅 SMS 分支）换成忙碌动词。

双证明账号传 `proven`：已被证明的那种因素戴着成功标记、不能再次被选中，而卡片推导的标题与副标题切换到"再验证一次"的措辞。

```hikari tsx
import { HkMfaVerifyCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "380px" };

export default () => (
  <div style={frame}>
    <HkMfaVerifyCard factors={["totp", "sms"]} accountName="ada" passkeyRetryHint="Your authenticator did not respond — try another method" />
    <HkMfaVerifyCard factors={["totp", "sms"]} proven="totp" accountName="ada" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:380px",
        MfaVerifyCard {
            step: MfaStep::Otp,
            account_name: "ada".to_string(),
            error_code: Some("invalid_code".to_string()),
        }
        MfaVerifyCard {
            step: MfaStep::Otp,
            account_name: "ada".to_string(),
            resending: true,
            resend_remaining: Some(30),
        }
    }
}
```

`[D]` 两种形态的差别在于拒绝被渲染在哪里。镜像拥有错误带：宿主的文本经由 `error`（它胜出），或服务器代码经由 `error_code`，宽容地映射——`invalid_code`、`invalid-code` 与 `INVALID_CODE` 指的是同一种失败——到无效代码、已过期、限流、锁定、网络与兜底，所以拒绝永远不会静默。Vue 没有这样的带；它唯一的提醒就是上面那条通行密钥提示。

`[D]` 它们在第二张卡片能说什么上也不同。Vue 用 `proven` 把已证明的因素钉住；镜像把同样的想法建模成两步状态机——恢复码*就是*兜底证明——所以它没有 `proven` prop、没有第二步措辞、没有成功标记。重发冷却是 Rust 侧宿主驱动的：无状态组件里没有定时器，所以卡片把 `resend_remaining` 当作受控数字收下、只负责格式化它（`Resend in 30s`），由宿主递减。

卡片在 Rust 侧保持**没有**任何内部状态，这是这笔交易的另一半。Vue 拥有选中的因素与两个证明字段，并通过组件 ref 暴露 `clearProof()` / `focusPassword()` / `selectedFactor()`；镜像把 `step`、`code` 与 `recovery_code` 当作 props 收下并上报每一次变化（`on_step_change`、`on_code_change`、`on_recovery_change`），所以清掉一次被拒的证明是写 prop 而不是调 ref，而 `autofocus` 因为缺少焦点操作而被丢掉。

## 宿主外框里的裸主体

`bare` 只渲染步进验证主体——选择器、错误带、证明字段、提交与返回——没有卡片外框、没有页头。[LoginFlow](./login-flow.md) 就是需要它的消费方：它的账号 → 验证移动是同一张卡片内的替换，所以页头文案来自宿主，外框原地不动。主体渲染为片段，好让宿主的 `.s-auth-form` 块继续拥有列节奏，而 `bare` 在 setup 时读一次——要切换它请重新挂载。

```hikari tsx
import { HkMfaVerifyCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const shell: CSSProperties = {
  width: "380px",
  padding: "24px",
  borderRadius: "16px",
  border: "1px solid rgba(127,127,127,0.25)",
  display: "grid",
  gap: "16px",
};

export default () => (
  <div style={shell}>
    <h2 style={{ margin: 0, fontSize: "18px" }}>Verify account</h2>
    <HkMfaVerifyCard bare factors={["totp", "password"]} accountName="ada" autofocus />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:380px;padding:24px;border-radius:16px;border:1px solid rgba(127,127,127,0.25);display:grid;gap:16px",
        h2 { style: "margin:0;font-size:18px", "Verify account" }
        MfaVerifyCard {
            step: MfaStep::Otp,
            account_name: "ada".to_string(),
            code: "123456".to_string(),
            on_back: Some(event_handler(move |_unit: ()| {})),
        }
    }
}
```

`[D]` 镜像里没有 `bare` 开关：它总是组合 `AuthCard`，所以这一对里的 Rust 卡片在宿主的盒子里自带页头，而 Vue 主体不带。上面那个 Rust 回调是为了展示接线形状才挂上的——`on_back` 收一个 unit 事件——而它产出的快照从不执行它。

`autofocus` 在卡片挂载时、以及选中变化时把焦点放到**台上的**因素上：代码与密码分支是证明字段，完全没有字段的分支是通行密钥动作。这东西存在，是因为一张只给文本字段设焦点的卡片会让纯通行密钥账号的光标留在 `<body>` 上，而宿主把这张卡片换进另一个主体后就没有地方可交还焦点了。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `factors` | `Array as PropType<readonly string[]>` | `() => []` | — |
| `proven` | `String` | `undefined` | — |
| `accountName` | `String` | `""` | — |
| `title` | `String` | `undefined` | — |
| `subtitle` | `String` | `undefined` | — |
| `logoSrc` | `String` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `resending` | `Boolean` | `false` | — |
| `passkeyRetryHint` | `String` | `undefined` | — |
| `autofocus` | `Boolean` | `false` | — |
| `showFactorPicker` | `Boolean` | `true` | — |
| `bare` | `Boolean` | `false` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `verify` | `HkMfaFactor, string` |
| `resend` | — |
| `back` | — |

### Rust

**属性** — `MfaVerifyCard`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `step` | `MfaStep` | `MfaStep::Otp` | The proof on stage (Vue: the local `selected` ref, controlled here). |
| `code` | `String` | `""` | The OTP code (Vue: `code`). |
| `recovery_code` | `String` | `""` | The recovery code (Vue owns this in `password` for its non-code arm). |
| `account_name` | `String` | `""` | The account being verified — drives the "verifying {name}" subtitle (Vue: `accountName`). |
| `title` | `Option<String>` | `None` | Title override; unset keeps the bundle's verify wording. |
| `subtitle` | `Option<String>` | `None` | Subtitle override; unset keeps the account-aware derivation. |
| `logo` | `Option<Element>` | `None` | Card header logo (Vue: the `logo` slot — see the `logoSrc` delta). |
| `sms` | `bool` | `false` | The SMS arm of the OTP step: the separated 3+3 cell shape, the SMS hint and the resend row (Vue: `selected === "sms"`). |
| `loading` | `bool` | `false` | External in-flight state; disables the actions and the proof field. |
| `disabled` | `bool` | `false` | Extra guard on top of the in-flight checks. |
| `resending` | `bool` | `false` | In-flight state of the resend action (swaps its label for the busy verb, exactly like Vue). |
| `resend_remaining` | `Option<u32>` | `None` | Seconds left on the resend cooldown (the wave's controlled countdown: `Some(0)` / `None` mean "ready", any `> 0` blocks the press). |
| `error` | `Option<String>` | `None` | Host-localized error text; wins over `MfaVerifyCardProps::error_code`. |
| `error_code` | `Option<String>` | `None` | The server's rejection code, mapped through `mfa_error_from_code`. |
| `on_verify` | `Option<EventHandler<MfaProof>>` | `None` | The user asks to prove the active step (Vue: the `verify` emit). |
| `on_step_change` | `Option<EventHandler<MfaStep>>` | `None` | The picker moved to another step (Vue: `update:modelValue`). |
| `on_code_change` | `Option<EventHandler<String>>` | `None` | The OTP code changed (Vue: `update:modelValue` on the OtpInput). |
| `on_recovery_change` | `Option<EventHandler<String>>` | `None` | The recovery code changed. |
| `on_resend` | `Option<EventHandler<()>>` | `None` | SMS resend requested (only wired on the `sms` arm). |
| `on_back` | `Option<EventHandler<()>>` | `None` | Abandon the step-up (Vue: the `back` emit). |

<!-- api:end -->

## 无障碍

- 选择器是滑块模式的图标组：`role="radiogroup"`，`aria-label` 取自卡片标题，每个条目是带 `aria-checked`、`data-key` 与本地化 `aria-label` 的 `role="radio"` 按钮——字形是 `aria-hidden` 的装饰，所以标签就是完整的名称。
- 代码行是名为 "Verification code" 的 `role="group"`，它的格子各自标为 "Digit 1" … "Digit 6"，行下方的提示通过 `aria-describedby` 接线——读屏按这个顺序听到这一行、位置与指示。
- 错误带是 `role="alert"`，所以被拒的证明会被宣告而不移动焦点；里面的字形是装饰。
- `disabled` 与在飞状态抵达证明字段与提交；两种形态里选择器在加载期间都保持可用，所以选错了因素的用户仍然能切换。
- `autofocus` 是为键盘路径存在的：步骤切换之后，入场的主体抢占光标（字段，或通行密钥动作），而不是把它留在 `<body>` 上。
- 通行密钥分支渲染的是没有文本字段的动作；它的无障碍名称来自本地化的因素标签，而不是字形。

## 相关组件

- [LoginFlow](./login-flow.md) — 这张卡片作为其步进验证主体的面板；它推导页头文案并把梯队递下来。
