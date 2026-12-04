---
title: Splash 启动屏
icon: rocket
component:
  layer: layer3
  order: 380
  vue: HkSplash
  rust: Splash
---

# Splash 启动屏

`HkSplash` 是占满视口的品牌化启动屏：一个 logo、一个标题、可选的副标题与描述、一个状态徽标、一行动作，以及一条页脚带。它是产品在「应用本身就是那条消息」时展示的表面——一条维护通知、一页「即将上线」、一块离线屏、一则版本发布公告。

- 这个组件是**静态构图**：样式表里没有任何 `@keyframes`、也没有任何 `transition`，所以没有东西在动，也没有东西藏在一份 JS 时间线背后。你渲染出来的，就是快照拍到的。
- 状态徽标是唯一一处状态：`status` 取 `online` / `offline` / `loading` / `coming-soon` 之一（默认 `coming-soon`），并映射到一个固定的徽标变体。
- 带重试路径的错误页是 `HkErrorLanding`；装饰性的主题部件是 [ThemeDecor](./theme-decor.md)。

## 导入

```tsx
import { HkSplash } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;
use hikari_components::prelude::*; // SplashProps, rsx!, VNode
use hikari_components::theme::{Splash, SplashStatus};
```

Rust 的 `Splash` 住在 **`theme::`** 里，所以裸名字不在 crate glob 中。为了钉清这一点，这棵树按四种方式编译过：

| 写法 | 结果 |
| --- | --- |
| 只带 crate / prelude glob 的 `rsx! { Splash { … } }` | **失败**——`E0425: cannot find function, tuple struct or tuple variant \`Splash\` in this scope` |
| `rsx! { theme::Splash { … } }` | **失败**——`error: unexpected token` |
| `use hikari_components::theme::Splash;` 再加 `rsx! { Splash { … } }` | **能编译** |
| `use hikari_components::theme::splash::{Splash, SplashStatus};` 再加裸标签 | **能编译** |

`SplashProps` **确实**在 prelude 里（主题的 props 结构体在那里被重新导出），所以只有函数与状态枚举需要具名导入。

## Logo、标题、副标题与描述插槽

`logo` 是一个图片 URL；`title` 是标题，同时也是 logo 的 `alt`。标题是那个**永远**会渲染的元素——`title` 未设时回落到 `title` 插槽，两者都没有时它是一个空的 `h1`，这就是为什么一个没有标题的启动屏仍然有正确的标题结构（以及一个空标题等待填写）。

`subtitle` 是标题下面的一行。更长的东西归 `description` 插槽，它作为自由内容渲染在副标题之下。`logo`、`subtitle` 与 `title` 在**两边**都做真值判断：空字符串什么都不渲染，所以数据驱动的启动屏可以为「没有 logo」传 `""`，而不必在宿主里分支。

```hikari tsx
import { HkSplash } from "@celestia-island/hikari";

export default () => (
  <HkSplash
    logo="/logos/hikari.webp"
    title="Hikari"
    subtitle="Console for the island"
    status="coming-soon"
    statusLabel="Preview"
    v-slots={{
      description: () => <p>The console is in preview. Everything you see is live, and nothing is final.</p>,
      actions: () => (
        <a href="#signup">Join the preview</a>
      ),
      footer: () => <span>Build 41 · 2026</span>,
    }}
  />
);
```

```hikari rust
use hikari_components::theme::splash::{Splash, SplashStatus};
rsx! {
    Splash {
        logo: Some("/logos/hikari.webp".to_string()),
        title: Some("Hikari".to_string()),
        subtitle: Some("Console for the island".to_string()),
        status: SplashStatus::ComingSoon,
        status_label: "Preview".to_string(),
        description: Some(rsx! {
            p { "The console is in preview. Everything you see is live, and nothing is final." }
        }),
        actions: Some(rsx! {
            Button { variant: ButtonVariant::Primary, "Join the preview" }
        }),
        footer: Some(rsx! { span { "Build 41 · 2026" } }),
    }
}
```

## 状态徽标与两条标签通道

`status` 通过一张固定的表选定徽标变体：`online` → success，`offline` → error，`loading` → warning，`coming-soon` → primary。任何无法识别的值也会落到 primary，因为查表时带着 `|| "primary"` 守卫——Vue 里 `status` 字符串打错字，显示的是一个 primary 徽标，而不是抛错。Rust 的 `SplashStatus` 枚举只有那四个真实 token，所以那条守卫是通过 `splash_badge_variant(raw)` 生效的，而不是通过 prop。

**可见文字**在有 `statusLabel` 时用它，否则用原始 token（`online`、`offline`、`loading`、`coming-soon`）。这是 API 在两边都面向用户的唯一一处：一个把「coming-soon」带连字符显示出来的产品，是把 token 显示出来了，不是打错了。

`statusLabel` 两边都有；`status` 在 Rust 一侧是枚举（`SplashStatus::Offline`），在 Vue 一侧是字符串联合类型。

```hikari tsx
import { HkSplash } from "@celestia-island/hikari";

const statuses = ["online", "offline", "loading", "coming-soon"] as const;

export default () => (
  <div style={{ display: "grid", gap: "24px" }}>
    {statuses.map((status) => (
      <HkSplash key={status} title={`Status: ${status}`} status={status} />
    ))}
  </div>
);
```

```hikari rust
use hikari_components::theme::splash::{Splash, SplashStatus};
rsx! {
    div { style: "display:grid;gap:24px",
        Splash { title: Some("Status: online".to_string()), status: SplashStatus::Online }
        Splash { title: Some("Status: offline".to_string()), status: SplashStatus::Offline }
        Splash { title: Some("Status: loading".to_string()), status: SplashStatus::Loading }
        Splash { title: Some("Status: coming-soon".to_string()), status: SplashStatus::ComingSoon }
    }
}
```

这四个启动屏中的每一个都占满整个视口，因为根是一整屏的页面构图而不是一个盒子。所以把一个示例里两个叠起来只是文档里的形状——真实页面上只有一个启动屏。

## 页脚带与标题的回落

`footer` 是一个插槽，在构图底部、居中的 `<main>` 之外渲染一条 `<footer>` 带。它是放构建号、法务声明行或一排链接的地方——属于页面「家具」而不属于那条消息的内容。`actions` 是 `<main>` 里的一行，位于状态徽标之下，接受任何节点：一个按钮、一个链接、一个小表单。

`title`（prop）压过 `title` 插槽。插槽的存在，是为了让宿主能渲染一个带样式的字标，又不放弃 prop 在 logo 上那个 `alt` 行为；prop 一经设定，插槽在两边都被完全忽略。

```hikari tsx
import { HkSplash } from "@celestia-island/hikari";

export default () => (
  <HkSplash
    subtitle="Scheduled maintenance ends at 04:00 UTC"
    status="loading"
    statusLabel="Maintenance"
    v-slots={{
      title: () => <span>Back in an hour</span>,
      actions: () => (
        <div style={{ display: "flex", gap: "8px" }}>
          <button type="button">Check status</button>
          <button type="button">Notify me</button>
        </div>
      ),
      footer: () => <span>hikari.island · status page</span>,
    }}
  />
);
```

```hikari rust
use hikari_components::theme::splash::{Splash, SplashStatus};
rsx! {
    Splash {
        subtitle: Some("Scheduled maintenance ends at 04:00 UTC".to_string()),
        status: SplashStatus::Loading,
        status_label: "Maintenance".to_string(),
        title_slot: Some(rsx! {
            span { "Back in an hour" }
        }),
        actions: Some(rsx! {
            div { style: "display:flex;gap:8px",
                Button { "Check status" }
                Button { "Notify me" }
            }
        }),
        footer: Some(rsx! { span { "hikari.island · status page" } }),
    }
}
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `logo` | `String` | `""` | — |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `""` | — |
| `status` | <code>String as PropType&lt;"online" &#124; "offline" &#124; "loading" &#124; "coming-soon"&gt;</code> | `"coming-soon"` | — |
| `statusLabel` | `String` | `""` | — |

### Rust

**Props** — `Splash`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `logo` | `Option<String>` | `None` | Logo image source; `None`/empty skips the `img` entirely. |
| `title` | `Option<String>` | `None` | Heading text; wins over the `title` slot (Vue: <code>props.title &#124;&#124;</code>). |
| `subtitle` | `Option<String>` | `None` | Subtitle line; `None`/empty skips the `p`. |
| `status` | `SplashStatus` | `SplashStatus::ComingSoon` | — |
| `status_label` | `String` | `""` | Badge text override (Vue default `""` → falls back to the token). |
| `title_slot` | `Option<Element>` | `None` | Heading fallback (Vue: the `title` slot). |
| `description` | `Option<Element>` | `None` | Extra copy under the subtitle (Vue: the `description` slot). |
| `actions` | `Option<Element>` | `None` | Action row under the status badge (Vue: the `actions` slot). |
| `footer` | `Option<Element>` | `None` | Bottom band content (Vue: the `footer` slot). |

<!-- api:end -->

## 无障碍

- 标题是真正的 `h1`，而且它是永远存在的那个元素，所以页面总有顶层标题——当 `title` 与插槽都没填时它是个空的。真实页面上绝不要让它空着。
- logo 的 `alt` 是标题，没有标题时回落到本地化的「Logo」（`hikari::logo.fallbackAlt` / `components.hk.logo.fallbackAlt`）。一张重复了旁边 `h1` 文字的 logo 图会被播报两次；要么传一个标题让 alt 重复它，要么接受这份重复——组件并不把这张图标成装饰性。
- 状态徽标是视觉性的：徽标变体承载颜色，文字是 `statusLabel` 或原始 token。这里没有 `role="status"`、也没有活动区域，所以状态变化不会被播报——一个从「loading」翻到「online」的启动屏，需要宿主移动焦点或主动播报。
- 页脚渲染为 `<footer>` 元素，只有当启动屏是页面顶层时它才是 `contentinfo`。嵌在别的 article 或 section 里，它就变成有作用域的页脚。
- 构图里没有任何东西在挂载时取得焦点，动作行是普通内容：请在它里面放一个真正的控件，而不要指望启动屏本身可键盘导航。

## 相关组件

- [ThemeDecor](./theme-decor.md)——用于想在某页上摆一个装饰性部件、而不是用一条消息取代整页的主题。
