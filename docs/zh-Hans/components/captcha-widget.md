---
title: CaptchaWidget 验证码组件
icon: shield-question-mark
component:
  layer: layer3
  order: 50
  vue: HkCaptchaWidget
  rust: CaptchaWidget
---

# CaptchaWidget

`HkCaptchaWidget` 是与供应商无关的静默验证码盒子：`provider` 选协议（Cloudflare Turnstile 或 Google reCAPTCHA），`siteKey` 是站点密钥，组件会惰性加载供应商的 CDN 脚本——每个 URL 只加载一次——把挑战渲染进自己的宿主元素，并在挑战成功时发出校验令牌。

`CaptchaWidget` 是同一个盒子的 Rust 镜像，但它是**纯渲染器**：没有脚本、没有 iframe、没有供应商。挑战由宿主提供。

- 只要某个表单必须用验证码把关，就用它；而当这道校验应当在提交时出现、而不是内嵌在表单里时，优先用对话框宿主 [CaptchaModal](./captcha-modal.md)。
- 空 `siteKey`（或 `disabled`）模式是一种真实的部署形态，而不是退化情形：没有密钥时组件渲染一块虚线占位区，说明本部署未配置验证，并且什么都不发出。因此一次部署可以先不带验证码供应商上线，之后再打开。
- 当校验必须在不依赖供应商 CDN 的条件下运行——嵌入式宿主、离线控制台，或一个没有 DOM 的 waku——Rust 形态就是该选的形态。

## 导入

`CaptchaWidget` 是普通函数 `CaptchaWidget(CaptchaWidgetProps { … })`；在 `rsx!` 里元素写法是 `CaptchaWidget { … }`，每个 prop 都可以省略。Rust 的 `site_key` 默认是 `""`，也就是 Vue 的占位模式——所以一个空的 `CaptchaWidget {  }` 会渲染那条提示，与 `<HkCaptchaWidget siteKey="" />` 完全一样。

```tsx
import { HkCaptchaWidget, type HkCaptchaProvider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CaptchaWidget, CaptchaChallenge, CaptchaProvider, CaptchaState
use hikari_components::prelude::*; // CaptchaWidgetProps, rsx!, VNode
```

## 占位模式，以及两种供应商协议

在 Vue 里，`siteKey: ""` **或** `disabled: true` 会把组件放进空操作占位模式：`div.s-captcha-widget.s-captcha-widget-placeholder` 里放一枚盾牌告警字形，以及提示 "Verification is not configured for this deployment (no site key provided)"。什么都不加载，也什么都不发出。

在供应商模式里，组件会：

1. 解析脚本 URL——给了 `scriptUrl` 就用它，否则用供应商的官方 CDN URL（`turnstile` → `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit`，`recaptcha` → `https://www.google.com/recaptcha/api.js?render=explicit`）；
2. 为它追加一个 `<script async defer>`，并按 URL 共享同一个 promise，页面上的所有实例共用；
3. 把组件渲染进 `div.s-captcha-widget-host`，并把供应商的令牌回调接到 `verify`；
4. 卸载时移除它渲染的那个供应商组件。

```hikari tsx
import { HkCaptchaWidget, type HkCaptchaProvider } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const provider = ref<HkCaptchaProvider>("turnstile");
const token = ref("");
const failure = ref("");
const stack: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={stack}>
    <HkCaptchaWidget
      siteKey=""
      provider={provider.value}
      onVerify={(value: string) => { token.value = value; }}
      onError={(message: string) => { failure.value = message; }}
    />
    <HkCaptchaWidget siteKey="1x00000000000000000000AA" disabled provider="turnstile" />
    <span>{token.value ? `token: ${token.value}` : failure.value || "no token yet"}</span>
  </div>
);
```

未知的 `provider` 值——配置里的笔误——会在碰到脚本之前抛出，消息经 `error` 送达（"no script URL for captcha provider \"…\""）。这是刻意为之：赋一个 `undefined` URL 会让浏览器去取 `<origin>/undefined`，然后报一个假加载失败。

Rust 形态只把 `provider` 当**数据**携带：它落到 `data-provider` 上，从不做任何选择，因为根本不加载脚本。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        CaptchaWidget { site_key: String::new() }
        CaptchaWidget { site_key: "1x00000000000000000000AA".to_string(), disabled: true }
    }
}
```

## Rust 形态：宿主提供的挑战

在 Vue 挂载供应商 iframe 的地方，Rust 镜像画的是宿主提供的挑战：

- `challenges` 是一组 `CaptchaChallenge { glyphs, seed, width, height }`。由 `attempt` 选中的条目（索引 `attempt % len`）被渲染成一段**自带全部资源的 SVG**：一层淡色底、四道由种子决定的噪声笔画、二十四个由种子决定的斑点，以及每个字形一个 `<text>`，位置、大小与旋转都由种子决定。同一个种子永远画出同一帧，所以这个组件不需要 DOM 就能被测试。
- `challenge_content` 是一个插槽，当宿主想把自己的标记放进宿主盒子时，它优先于 `challenges`。
- `attempt` **轮换**挑战，而不是调用供应商的重置。把它加一就会推进索引——同一个「提交失败后强制换一道新挑战」的意图，用数据表达。

```hikari rust
let current = vec![
    CaptchaChallenge::new("7K2M", 11),
    CaptchaChallenge::new("Q4XR", 12),
];
rsx! {
    div { style: "display:grid;gap:12px",
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: current.clone(),
            attempt: 0,
            state: CaptchaState::Idle,
        }
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: current,
            attempt: 1,
            state: CaptchaState::Loading,
        }
    }
}
```

- `state` 是受控的视觉状态——`idle` / `loading` / `verified` / `error`——以 `data-state` 发布在根节点上。`loading` 还会额外画 `p.s-captcha-widget-loading`。

盒子每边被限制在 32 到 4096 CSS 像素之间，所以一个手滑的 `0` 不会把它塌掉，一个巨大的值也不会把布局撑爆。默认是 200×60。

## 令牌、重置，以及两侧各自留给宿主的东西

Vue 的令牌是一次性的：提交失败之后，宿主把 `attempt` 加一，这会用它渲染时所记录的那个组件 id 调用供应商的 `reset()`。在组件不存在时改 `attempt` 什么也不做——没有东西可重置。

表单仍然从占位模式起步，因为空 `site_key` 在两侧都是占位判断——Rust 宿主只会在非空密钥（任何稳定字符串均可；镜像从不会把它发到任何地方）的同时注入挑战。

Rust 形态完全没有令牌。`[D]` `verify` 与 `error` 事件在 Rust 里没有来自组件内部的来源，因为组件内部没有任何东西能真正执行一道挑战；它们属于宿主自己的提交通路。实际做法是：Rust 宿主在自己的字段里向操作员索要答案，拿它对 `challenges[attempt % len]` 做比对，然后通过 `state`（以及自己的消息通道）把结果发布回来，同时为下一次重试把 `attempt` 加一。`scriptUrl` 不属于 Rust 表面，而 Rust 一侧的 `disabled` 只意味着「渲染占位区」——Vue 的 `disabled` 在有密钥时还会阻止供应商渲染。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:22rem",
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: vec![CaptchaChallenge::new("AB34", 7)],
            state: CaptchaState::Verified,
        }
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: vec![CaptchaChallenge::new("AB34", 7)],
            state: CaptchaState::Error,
        }
        CaptchaWidget { site_key: String::new(), class: "host-slot".to_string() }
    }
}
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `siteKey` | `String` | — | ✓ |
| `provider` | `String as PropType<HkCaptchaProvider>` | `"turnstile"` | — |
| `scriptUrl` | `String` | `undefined` | — |
| `attempt` | `Number` | `0` | — |
| `disabled` | `Boolean` | `false` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `verify` | `string` |
| `error` | `string` |

### Rust

**Props** — `CaptchaWidget`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `site_key` | `String` | `""` | Vue: `siteKey` (required there; the Rust default `""` is Vue's no-op placeholder mode). |
| `provider` | `CaptchaProvider` | `CaptchaProvider::Turnstile` | The provider protocol this deployment targets (data only, &#91;D1&#93;). |
| `attempt` | `u32` | `0` | Bump to force a fresh challenge (Vue: the provider `reset`, &#91;D3&#93;). |
| `disabled` | `bool` | `false` | Enter the no-op placeholder mode regardless of the site key. |
| `challenges` | `Vec<CaptchaChallenge>` | `[]` | The host's challenge list; `attempt` selects the current entry (&#91;D2&#93;). |
| `state` | `CaptchaState` | `CaptchaState::Idle` | The controlled visual state (Vue: `loading` + the provider callbacks). |
| `challenge_content` | `Option<Element>` | `None` | A host-painted challenge that wins over `challenges` (&#91;D2&#93;). |
| `class` | `String` | `""` | Host class, appended to the root. |

<!-- api:end -->

## 无障碍

- 占位盒子是一段紧挨装饰性字形的纯文本：提示说明了验证为何缺席，所以屏幕阅读器用户不会对表单是否完整感到困惑。
- Rust 的挑战 SVG 是 `role="img"`，带一个通用无障碍名称（"Verification challenge"）。答案从不写进任何属性——画出来的字形就是挑战本身——所以辅助技术无法从标记里读出解法。
- 加载行是组件里的静态文字，不是 live region：除非宿主自己渲染状态，否则脚本加载缓慢时什么都不会播报。
- 供应商组件渲染在自己的 iframe 里，所以它内部的键盘路径与无障碍名称都归供应商所有。本库既不在里面困住焦点，也不给它命名。
- Rust 组件不添加任何自己的可聚焦元素：答案输入框是宿主的，提交控件以及它们的焦点顺序也是。
- `state` 只驱动 `data-state`——视觉色调——不添加任何 ARIA 状态。必须播报「已通过」/「失败」的宿主，在自己的 live region 里做这件事。

## 相关组件

- [CaptchaModal](./captcha-modal.md)——本组件的对话框宿主，在提交时打开。
- [AuthSubmitButton](./auth-submit-button.md)——提交控件，它在认证挑战的生命周期中获取验证码令牌。
