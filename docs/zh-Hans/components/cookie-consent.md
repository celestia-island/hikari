---
title: Cookie 同意
icon: cookie
component:
  layer: layer3
  group: onboarding-system
  order: 70
  vue: HkCookieConsent
  rust: CookieConsent
---

# CookieConsent

`HkCookieConsent` 是最小的 GDPR Cookie 提示：一小行文字加一个接受动词，在访客接受之前显示一次，接受之后只剩下一枚小小的 Cookie 字形作为已确认的标记。它就是整条横幅——没有偏好设置对话框、没有类别列表，也没有策略编辑器。

`CookieConsent` 是这条提示的 Rust 镜像，但它是**受控的**：Vue 读 `localStorage` 并猜测时区，而 Rust 形态把 `visible` / `accepted` 当作 prop 接收，并通过回调报告每一次选择。

- 当部署只需要一行同意提示、别的都不要时用它。真正的同意管理表面——类别、开关、持久化的策略文档——是宿主自己的对话框；Rust 形态甚至还为它预留了一个 `customize` 动词。
- 这条提示不是 toast、不是对话框，也不是页面布局里的横幅区域：它是一个行内 `span`，放在哪里由宿主决定。
- Vue 一侧这条提示的可见性确实与时间有关——它在挂载时决定，依据是存储与时区——所以在把它接进页面页脚之前，请先读下面的「The Europe gate, and the storage key」。

## 导入

`HkCookieConsent` **完全不接受任何 prop**，完全靠自己的状态渲染。Rust 形态把同样的状态当作 prop 接收——`visible`、`accepted`、`text` 以及三个标签覆盖项——外加三个回调：`on_accept`、`on_reject` 与 `on_customize`。

```tsx
import { HkCookieConsent } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CookieConsent
use hikari_components::prelude::*; // CookieConsentProps, rsx!, VNode
```

## 欧洲闸门与存储键

Vue 在挂载时决定一切：

1. 读 `localStorage["hikari-cookies-accepted"]`，把确切的字符串 `"1"` 视为已接受；
2. 若未接受，读 `Intl.DateTimeFormat().resolvedOptions().timeZone`，只在时区名以 `"Europe/"` 开头时显示提示；
3. 接受时把 `"1"` 写回同一个键，翻转本地的已接受标志并隐藏提示。

```hikari tsx
import { HkCookieConsent } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "8px" }}>
    <HkCookieConsent />
  </div>
);
```

在 `Europe/*` 之外什么都不渲染，也什么都不写入。键是 hikari 自己的命名空间（`hikari-cookies-accepted`）；上游 plana-legacy 的原始实现用的是 `plana-cookies-accepted`，所以从旧层迁移过来的宿主会先经历一次「未接受」。

`[D]` Rust 形态什么都不做：`visible` 与 `accepted` 以 prop 形式到达，存储、欧洲判定与策略决策都归宿主。正因如此，这条提示在没有浏览器时也能渲染。渲染闸门有一条值得记住的顺序规则——**accepted 优先于 visible**：接受之后仍把 `visible: true` 留着的宿主，同样会折叠成那个标记。

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px",
        CookieConsent { visible: true }
        CookieConsent {
            visible: false,
            accepted: true,
        }
    }
}
```

## 三种渲染模式

组件恰好有三种输出，由两个标志决定：

| 模式 | 标志 | 输出 |

| --- | --- | --- |

| 隐藏 | `visible: false`、`accepted: false` | 什么都没有 |

| 提示 | `visible: true`、`accepted: false` | 带文字与动词的 `span.s-cookie-consent` |

| 已接受 | `accepted: true` | 单独一枚 12px 的弱化 Cookie 字形 |

Vue 里的提示模式是一个文字子节点加一个按钮：文案包里的 "This site uses cookies"，以及一个标签为 "OK" 的接受按钮。两者都在同一个 `<span>` 里，所以这条提示可以待在页脚的一行或状态栏里而不打断流——它不是定位式的横幅。

已接受的标记是 `svg.s-cookie-consent-icon`，以成功色、`opacity: 0.5` 绘制，并带 `cursor: default`。它标记的是「已确认」，点它什么也不会发生。

```hikari tsx
import { HkCookieConsent } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <p>Footer line above the notice:</p>
    <HkCookieConsent />
    <p>Footer line below the notice.</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        p { "Footer line above the notice:" }
        CookieConsent { visible: true, text: Some("This site uses cookies".to_string()) }
        p { "Footer line below the notice." }
    }
}
```

## 接受、拒绝与自定义

Vue 只提供**一个动词**：接受。Rust 形态提供三个，因为一条没有拒绝路径的同意横幅，严格说算不上同意横幅：

- `accept` 总是渲染；
- `reject` 总是渲染；
- `customize` **只在** `on_customize` 接上时才渲染——一个没接线的按钮就是个死按钮。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:32rem",
        CookieConsent {
            visible: true,
            accept_label: Some("Accept all".to_string()),
            reject_label: Some("Reject all".to_string()),
        }
        CookieConsent {
            visible: true,
            customize_label: Some("Preferences".to_string()),
            on_customize: Some(event_handler(move |()| {})),
        }
        CookieConsent {
            visible: true,
            accepted: true,
        }
    }
}
```

三个动词穿同一套 class，`.s-cookie-consent-ok`（样式表只定义了一种文字动作声部：透明背景、主墨色、半粗），靠各自的 `data-action` 令牌（`accept` / `reject` / `customize`）区分。没有为多出来的动词另造新 class——一个没有样式的拒绝按钮会是一个看不见的控件。渲染顺序是 reject、accept，然后 customize。

每个标签与提示文字都默认取自 crate 的文案包，并可按 prop 覆盖。想要一套**偏好设置**流程的 Rust 宿主，接上 `on_customize`，打开自己的对话框，然后——因为镜像不保留任何状态——自己把结果写进 `accepted` / `visible`。

<!-- api:start -->
## API

### Vue

### Rust

**属性** — `CookieConsent`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `visible` | `bool` | `false` | The notice is on stage (Vue: the local `show` ref, promoted to a prop). |
| `accepted` | `bool` | `false` | The visitor already chose (Vue: the local `accepted` ref; the host persists it). |
| `text` | `Option<String>` | `None` | Notice copy override; unset keeps the bundle's text. |
| `accept_label` | `Option<String>` | `None` | Accept verb label override (Vue's default is "OK"). |
| `reject_label` | `Option<String>` | `None` | Reject verb label override (wave addition, see the header). |
| `customize_label` | `Option<String>` | `None` | Customize verb label override (rendered only when `on_customize` is wired). |
| `on_accept` | `Option<EventHandler<()>>` | `None` | The visitor consented. |
| `on_reject` | `Option<EventHandler<()>>` | `None` | The visitor refused the optional categories. |
| `on_customize` | `Option<EventHandler<()>>` | `None` | The visitor asked for the preferences surface (host-side dialog). |

<!-- api:end -->

## 无障碍

- 提示模式是文字后面跟真正的 `<button type="button">` 元素：动词按阅读顺序可用键盘到达，并带着自己的可见标签作为无障碍名称。Rust 的按钮显式设置了 `type="button"`，所以一条挂在 `<form>` 里的提示永远不会变成意外的提交者。
- 这里**没有 live region，也没有 banner 角色**。提示在宿主挂载它时出现，屏幕阅读器只有导航到那里才能触及它。必须播报它的宿主，应当把它挂在自己的 polite live region 里。
- 已接受的标记是带 `aria-hidden="true"` 的 SVG 字形，所以一旦接受，屏幕阅读器用户就完全失去了这条提示——任何地方都没有「cookies 已接受」的文字。
- 提示颜色是 `--text-2xs`（0.625rem）下的 `rgb(var(--color-muted))`：字号阶梯里最小的一档，弱墨色。它是法律脚注，不是访客被期望一眼读到的内容。
- 接受按钮的焦点环是显式的（`outline: 2px solid`，偏移 2px）；reject 与 customize 两个动词共享同一个 class，因此也共享这个环。
- 没有任何焦点陷阱，也没有创建任何模态，所以这条提示从不阻断页面——访客可以无视它继续干活。

## 相关组件

- [AuthScreen](./auth-screen.md)——认证页外壳，它的页脚以同样的方式承载部署的合规信息。
- [Alert](./alert.md)——内联消息组件，用于通知需要图标与色调的场合。
