---
title: 认证卡片
icon: id-card-lanyard
component:
  layer: layer3
  group: auth-identity
  order: 10
  vue: HkAuthCard
  rust: AuthCard
---

# AuthCard

`HkAuthCard` 是 Celestia 每一个登录界面所画的那层外壳：居中排布的页头（可选的 logo、标题、可选的副标题）压在一个单列表单主体之上，外加一条可选的页脚带，用来放表单下方的那些行——记住我、协议同意、"创建账户"链接。它只管卡片框架与平滑高度过渡，从不管任何一个字段。

`AuthCard` 是这层外壳的 Rust 镜像，位于 `hikari_components::auth`（可从 crate 根访问，与 `theme::` 下的镜像不同）。

- 当这个界面**本身就是**一张表单时用它：登录、注册、首次运行设置。没有表单的屏幕——中继启动页、回调交换、终态成功页——是 [AuthHandoff](./auth-handoff.md)，它在 [AuthScreen](./auth-screen.md) 里画出同一套 `.s-auth-card` 语法。
- 卡片是**框架**，不是表单系统：字段、校验提示条与提交按钮都是宿主自己的标记，而卡片的插槽布局就是全部契约（页头 / 主体 / 页脚，见下文）。
- 卡片**不自带样式表**。它的几何来自 `packages/vue/src/styles/admin-tokens.scss` 里的 `s-*` 认证词汇；渲染 Rust 表单的宿主必须加载 `vue-admin-tokens` 那层外观，卡片才画得出来。

## 导入

Rust 形态是普通函数 `AuthCard(AuthCardProps { … })`；在 `rsx!` 里则是元素写法 `AuthCard { … }`。四个插槽一一对应：Vue 的 `logo` 插槽是 `logo`，默认插槽是 `children`（它有默认值，所以是裸的 `Element`——写 `children: rsx! { … }`，而不是 `Some(…)`），`footer` 就是 `footer`，类型为 `Option<Element>`，所以这一个要写 `Some(rsx! { … })`。

```tsx
import { HkAuthCard } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AuthCard
use hikari_components::prelude::*; // AuthCardProps, rsx!, VNode
```

## 框架，以及每个插槽拿到什么

根节点是一个包装器 `div.s-auth-card-height`，里面套着 `div.s-auth-card`——包装器只为下一节讲的高度契约存在，别无他用。卡片内部的行是固定的：`div.s-auth-header`（logo、`h1.s-auth-title`，以及仅当副标题非空时才有的 `p.s-auth-subtitle`）、放主体的 `div.s-auth-form`，以及给了页脚插槽时的 `div.s-auth-footer`。

`footer` 是一个 flex **列**，宽度按其最宽的一行取，并在卡片里居中：插槽的每个子节点各占一行，各行共享同一条左边缘。必须读作一行的内容只能写成单个子元素——两个顶层子节点永远不会共处一行。表单与页脚之间那个已退役的 `methods` 区块已经没了（登录方式的选择属于流程的分段组，永远不是堆在表单下方的行）。

宽度上限是一个自定义属性 `--hk-auth-card-max-width`（回退 `28rem`）：在任意祖先上设置它，就能一次性给所有认证界面加上限。

```hikari tsx
import { HkAuthCard, HkButton, HkCheckbox, HkInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const field: CSSProperties = { display: "grid", gap: "12px" };
const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center" };

export default () => (
  <HkAuthCard
    title="Sign in"
    subtitle="Continue to your workspace"
    v-slots={{
      logo: () => <span style={{ fontWeight: "700" }}>Celestia</span>,
      default: () => (
        <div style={field}>
          <HkInput label="Email" type="email" placeholder="you@example.com" />
          <HkButton variant="primary" block>Continue</HkButton>
        </div>
      ),
      footer: () => [
        <span style={row}>
          <HkCheckbox modelValue={false} label="Remember me" />
        </span>,
        <a href="#reset">Forgot your password?</a>,
      ],
    }}
  />
);
```

```hikari rust
rsx! {
    AuthCard {
        title: "Sign in".to_string(),
        subtitle: Some("Continue to your workspace".to_string()),
        logo: Some(rsx! { span { style: "font-weight:700", "Celestia" } }),
        children: rsx! {
            div { style: "display:grid;gap:12px",
                Input {
                    label: Some("Email".to_string()),
                    input_type: Some("email".to_string()),
                    placeholder: Some("you@example.com".to_string()),
                }
                Button { variant: ButtonVariant::Primary, block: true, "Continue" }
            }
        },
        footer: Some(rsx! {
            span { style: "display:flex;gap:8px;align-items:center",
                Checkbox { checked: false, label: Some("Remember me".to_string()) }
            }
            a { href: "#reset", "Forgot your password?" }
        }),
    }
}
```

## 平滑高度契约

卡片的内容由消费方驱动——通道标签会切换主体、校验提示条会出现、切换语言会重排标签——否则它的高度就会在两套布局之间硬跳。包装器持有一个显式的 `height`，并向卡片的自然高度过渡：

- **挂载**：包装器在不可能进入动画状态时用 `offsetHeight` 播种高度，因此首次绘制永远不播动画；
- 卡片上（不是包装器上）的 `ResizeObserver` 在内容驱动的变化时触发；小于 1px 的变化被忽略，这样取整噪声无法引发循环；
- 真正的变化会加上 `s-auth-card--measuring`——这是唯一施加 `overflow: hidden` 的地方——然后重写高度，由 CSS 过渡驱动包装器；
- 裁剪由包装器自己的 `transitionend`（`propertyName === "height"`）解除；如果这个事件始终不来，则由 450 ms 的兜底计时器解除。两次动画之间卡片不带裁剪，所以静止时它的阴影、焦点环与浮层永远不会被切掉；
- `prefers-reduced-motion: reduce` 会禁用过渡，于是观察者直接写入高度，**不**开启测量窗口（为兜底而保留的裁剪会切掉阴影，因为没有任何动画来掩盖它）。

```hikari tsx
import { HkAuthCard } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "16px" }}>
    <HkAuthCard title="Animated" subtitle="The wrapper tracks the natural height">
      <p>Short body.</p>
    </HkAuthCard>
    <HkAuthCard smoothHeight={false} title="Static" subtitle="Height changes snap">
      <p>Short body.</p>
    </HkAuthCard>
  </div>
);
```

`smoothHeight: false` 完全退出这套机制：包装器照常渲染（DOM 形状保持稳定），但不装高度样式、不装观察者、不装监听器。这个 prop **只在挂载时读一次**——运行期的切换被忽略，所以要换值请用改过的 `:key` 重新挂载。没有 `ResizeObserver` 时，组件以同样方式降级。

`[D]` Rust 的 `AuthCard` 接受 `smooth_height`，但它是**惰性的**：镜像里没有逐元素的 ref 加观察者配对，所以高度不会被播种，高度变化直接硬跳。`.s-auth-card-height` 包装器仍然渲染，所以那些把 `.s-auth-card` 当作直接子元素命名的宿主选择器照常工作，而样式表里的过渡与减少动效退出在没有它时也无害。

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        AuthCard {
            title: "Animated".to_string(),
            subtitle: Some("The wrapper tracks the natural height".to_string()),
            children: rsx! { p { "Short body." } },
        }
        AuthCard {
            title: "Static".to_string(),
            subtitle: Some("Height changes snap".to_string()),
            smooth_height: false,
            children: rsx! { p { "Short body." } },
        }
    }
}
```

## 宽度上限：一个属性，三个预设

Vue **只**以自定义属性的形式公布这个上限。Rust 形态多了 `max_width`，它接受 `sm`（22rem）、`md`（规范的 `28rem`）或 `lg`（36rem），或任何原样透传的 CSS `max-width` 值；镜像解析出预设并把同一个 `--hk-auth-card-max-width` 以内联样式写到包装器上，所以包装器与卡片在构造上就锁在同一个数字上。空白或只有空格的 `max_width` 视为未设置：根本不输出 `style` 属性，由样式表的 `28rem` 回退接管——与 Vue 把该属性设为空是同一形态。

`class` 是显式的 Rust prop，追加到包装器上（Vue 是把 `attrs.class` 落到同一个位置）；已退役的裸 `style` 透传由 `max_width` 取代。

```hikari tsx
import { HkAuthCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const three: CSSProperties = { display: "grid", gap: "16px", gridTemplateColumns: "repeat(3, minmax(0, 1fr))" };

export default () => (
  <div style={three}>
    <HkAuthCard title="Default" subtitle="28rem">
      <p>Body.</p>
    </HkAuthCard>
    <HkAuthCard title="Capped" subtitle="The sheet's own cap">
      <p>Body.</p>
    </HkAuthCard>
    <HkAuthCard title="Footer" subtitle="Rows share one left edge" v-slots={{ footer: () => <span>Terms</span> }}>
      <p>Body.</p>
    </HkAuthCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;grid-template-columns:repeat(3,minmax(0,1fr))",
        AuthCard {
            title: "Default".to_string(),
            subtitle: Some("28rem".to_string()),
            children: rsx! { p { "Body." } },
        }
        AuthCard {
            title: "Capped".to_string(),
            subtitle: Some("18rem via the property".to_string()),
            max_width: Some("18rem".to_string()),
            children: rsx! { p { "Body." } },
        }
        AuthCard {
            title: "Footer".to_string(),
            subtitle: Some("Rows share one left edge".to_string()),
            children: rsx! { p { "Body." } },
            footer: Some(rsx! { span { "Terms" } }),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `title` | `String` | — | ✓ |
| `subtitle` | `String` | `""` | — |
| `smoothHeight` | `Boolean` | `true` | — |

### Rust

**属性** — `AuthCard`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Header title (Vue: `title`, required). |
| `subtitle` | `Option<String>` | `None` | Header subtitle; empty/absent renders no line. |
| `logo` | `Option<Element>` | `None` | Header logo slot (Vue: the `logo` slot), rendered before the title inside `.s-auth-header`. |
| `children` | `Element` | `(empty)` | Card body — Vue's default slot, rendered inside `.s-auth-form`. |
| `footer` | `Option<Element>` | `None` | The `footer` slot: one centered row per child under the card body. |
| `smooth_height` | `bool` | `true` | Vue: `smoothHeight` (default true). |
| `max_width` | `Option<String>` | `None` | Card cap: a preset name (`sm` / `md` / `lg`) or any CSS `max-width` value; unset keeps the sheet's own `28rem` fallback. |
| `class` | `String` | `""` | Host class, appended to the `.s-auth-card-height` wrapper (Vue falls `attrs.class` through to the root element). |

<!-- api:end -->

## 无障碍

- 页头就是卡片的标题：`title` 变成 `h1`，所以一个只有一个认证卡片的页面恰有一个顶层标题。已经自带 `h1` 的界面（带自己页面标题的外壳）会得到第二个——卡片没有标题层级旋钮。
- `subtitle` 是 `<p>` 而非标题，为空时整个跳过，所以空字符串永远不会在无障碍树里留下一个空段落。
- 卡片不添加任何地标、也不添加自己的 ARIA 角色：命名与分组来自宿主放进去的内容。把主体包进真正的 `<form>` 才能获得表单语义；页脚是一个普通 `div`，它的行就是宿主写的那些。
- 同一个页头里，logo 插槽渲染在 `h1` **之前**，所以文字 logo 会先于标题被读出。`<img>` logo 需要自己的 `alt`；装饰性标记应取 `alt=""` 以便被跳过。
- `--hk-auth-card-max-width` 只改变绘制的宽度；它不附带任何重排契约，卡片也从不内部滚动——过长的页脚会让卡片变高，而不是变得可滚动。
- 平滑高度的包装器是带过渡的普通 `div`。它的测量裁剪最多持续一次过渡（或 450 ms），且静止时从不生效，因此它隐藏聚焦元素的时间不会长于那段动画——无论从无障碍树还是从指针的角度看都是如此。

## 相关组件

- [AuthScreen](./auth-screen.md)——整页外壳，把这张卡片居中夹在页头条与合规页脚之间。
- [AuthHandoff](./auth-handoff.md)——无表单的登录屏（跳转中、处理中、成功、失败、已过期）。
- [AuthSubmitButton](./auth-submit-button.md)——属于卡片主体的提交控件。
