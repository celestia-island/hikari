---
title: PersistentToast 常驻提示
icon: bell-ring
component:
  layer: layer2
  group: popovers
  order: 200
  vue: HkPersistentToast
  rust: PersistentToast
---

# PersistentToast 常驻提示

`HkPersistentToast` 是控件条上的常驻状态芯片：一个 tone 图标（或一个转圈）加一个宁可截断也不折行的标签、一个可选的旁置 ✕，以及——当存在 `detail` 插槽时——一张富卡片，在悬停或聚焦时从芯片下方展开，并可以用点击钉住。它从不自动消失：条件成立期间（一次进行中的加载、一次上游故障）由宿主挂载它，条件解除时卸载。

- 当状态属于**控件条**而不属于页面内容时用它——一个标题栏加载芯片、一个状态条故障指示——而且详情值得比一个提示更多。
- 应当自行消失的瞬态消息是 [Toast](./toast.md)；流程在等的询问是 [BlockingToast](./blocking-toast.md)；这样一排带「+N」溢出的芯片是 [PersistentToastGroup](./persistent-toast-group.md)。
- 没有 `detail` 插槽时芯片就是一个普通 `span`——带图标的状态文本，没什么可悬停，也没什么可聚焦。

## 导入

```tsx
import { HkPersistentToast } from "@celestia-island/hikari";
import type { PersistentToastTone } from "@celestia-island/hikari";
```
```rust
use hikari_components::*;          // PersistentToast, PersistentToastTone, use_portal, PersistentToastComponent,
                                   // persistent_toast_card_style, persistent_toast_wrap_style,
                                   // persistent_toast_is_escape
use hikari_components::prelude::*; // PersistentToastProps, rsx!, VNode, EventHandler
```

Vue 组件有两个导出名：弃用的 `HPersistentToast` 与 `HkPersistentToast`——请导入 `Hk` 拼写。Rust 形态是 `PersistentToast(PersistentToastProps { … })`。

在围栏之外芯片是直接调用的——`PersistentToast(PersistentToastProps { … })`。在 `rsx!` 块里，`PersistentToast { … }` 只有不传 `detail` 时才编得过：指针到达芯片时会打开那张卡片，而那条路径调用 `use_portal()`，它会 `expect()` 芯片之上有一个 `PortalProvider`。所以没有 provider 的围栏会在运行时以 `called `Option::unwrap()` on a `None` value` 失败（panic 点是 `use_context::<PortalContext>().expect("PortalContext not found")`）。

## Tone、标签与 ✕

Vue 声明五种 tone；Rust 声明四种——`loading` 渲染样式表的 CSS 转圈，`warning` / `error` 是警报三角，`info` 是信息字形。标签截断，从不折行——芯片是控件，长文本不能把标题栏重排。`iconOnly` 整个去掉标签 span，把标签移到芯片的无障碍名称里，供窄条使用。`dismissible` 把 ✕ 渲染成芯片的**兄弟**按钮、绝不是子节点（按钮套按钮是死标记），并发出 `dismiss`。

```hikari tsx
import { HkPersistentToast } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkPersistentToast tone="loading" label="Loading stats" />
    <HkPersistentToast tone="success" label="All services healthy" />
    <HkPersistentToast tone="warning" label="Upstream fault" dismissible />
    <HkPersistentToast tone="error" label="Persistence unavailable" dismissible />
  </div>
);
```
```hikari rust
rsx! {
    div {
        PersistentToast { tone: PersistentToastTone::Loading, label: "Loading stats".to_string() }
        PersistentToast { tone: PersistentToastTone::Info, label: "All services healthy".to_string() }
        PersistentToast {
            tone: PersistentToastTone::Warning,
            label: "Upstream fault".to_string(),
            dismissible: true,
        }
        PersistentToast {
            tone: PersistentToastTone::Error,
            label: "Persistence unavailable".to_string(),
            dismissible: true,
        }
    }
}
```

两张卡片里是同样的四个芯片：一个转圈、两个信息字形、一个警报三角——以及两个可关闭芯片上的 ✕。在 TSX 卡片里按一下 ✕，芯片毫无反应：关闭是**宿主**的决定（`dismiss` 只是告诉它用户提出了要求），而文档页没有宿主。

## 详情卡片：悬停、钉住、Escape

有了 `detail` 插槽，芯片就变成一个**按钮**。悬停它 `openDelay`（150 ms）或聚焦它，会打开锚定在芯片下方、行尾对齐的卡片；把指针移到卡片上会取消关闭定时器，离开则重新起算 `closeGrace`（250 ms）。点击会**钉住**卡片：钉住的卡片无视移出，只在自己的 Escape、点击芯片或外部点击时关闭。包裹层带 `role="status"` + `aria-live="polite"`，所以标签变化会播报而不抢焦点——这正是标题栏加载芯片所依赖的性质。

```hikari tsx
import { HkPersistentToast } from "@celestia-island/hikari";

export default () => (
  <HkPersistentToast
    tone="error"
    label="Upstream fault"
    dismissible
    detailLabel="Fault detail"
    v-slots={{ detail: () => <p>Retrying in 30 seconds.</p> }}
  />
);
```
```hikari rust
rsx! {
    div {
        PersistentToast {
            tone: PersistentToastTone::Error,
            label: "Upstream fault".to_string(),
            dismissible: true,
            detail_label: "Fault detail".to_string(),
            detail: Some(rsx! {
                p { "Retrying in 30 seconds." }
            }),
        }
    }
}
```

两张卡片都展示**关闭**的那一面——带 ✕ 的芯片——因为卡片的打开状态是交互，不是标记：悬停或点击 TSX 芯片就能看到那张卡，而它由 `detail` 插槽渲染。Rust 卡片把它的 `detail` 留在同一份文档里；快照没法打开它。

> **Rust 差异，源码里写明的。** 镜像用 CSS 而不是布局读取来定位卡片：包裹层是 `position: relative`，卡片是 `position: absolute; top: calc(100% + 6px); inset-inline-end: 0`，所以行尾对齐的 6 px 间隙不需要 `getBoundingClientRect` 也能保住，而 8 px 的视口夹紧与 resize 监听器都没了。卡片留在芯片的包裹层里，而不是传送到 overlay 根——那会把一个 `div` 嵌套进包裹层的 `span`。**没有 document 级监听器接缝**，所以被钉住的卡片在点击芯片、芯片聚焦时按 Escape、或芯片失焦时关闭——而不是外部点击。卡片保留 Vue 的 `hii-dropdown-content` 类名，但不保留它所命名的玻璃表面（那张样式表是 Vue 侧的），所以它只按本样式表的几何来画。而且芯片字形无法像 lucide svg 那样携带 `aria-hidden`。

> **Rust 缺口。** 只设置 `.to_string()`/枚举字段的 `rsx!` 行（上面和下面的芯片）编得过；还传 `detail:` 的行也能编译，但它的卡片除非芯片之上坐着一个 `PortalProvider`，否则不可达。`PersistentToastTone` 没有 `Success` 变体——Vue 的 `tone="success"`（一个对勾字形和 `hk-persistent-toast--success` 样式表规则）没有 Rust 孪生，所以那里的成功芯片是用 `Info` 画的。交互状态住在一个以 `instance_key` 为键的模块注册表里（回落键是 `tone|label`），因为逐渲染的信号会重置掉触发这次渲染的那个状态本身。一根控件条上 tone **和**标签都相同的两个芯片共享它们的打开 / 钉住状态，而一个在卡片打开期间标签发生变化的芯片会丢掉那个打开状态——这种情况可能发生时请传 `instance_key`。`PersistentToast` 也没有 `icon_only` 对应物：`iconOnly` 是仅 Vue 的 prop。

```hikari rust
rsx! {
    div {
        PersistentToast {
            tone: PersistentToastTone::Loading,
            label: "Loading stats".to_string(),
            instance_key: "stats".to_string(),
        }
        PersistentToast {
            tone: PersistentToastTone::Loading,
            label: "Loading stats".to_string(),
            instance_key: "stats-archive".to_string(),
        }
    }
}
```

两个 tone 与标签都相同的芯片，被 `instance_key` 隔开——没有它，悬停第一个会同时打开两张卡片。Vue 没有这样的接缝，因为每个芯片拥有自己的组件实例。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `tone` | `String as PropType<PersistentToastTone>` | `"info"` | — |
| `label` | `String` | `""` | — |
| `detailLabel` | `String` | `""` | — |
| `dismissible` | `Boolean` | `false` | — |
| `openDelay` | `Number` | `150` | — |
| `closeGrace` | `Number` | `250` | — |
| `iconOnly` | `Boolean` | `false` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `dismiss` | — |

### Rust

**属性** — `PersistentToast`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `tone` | `PersistentToastTone` | `PersistentToastTone::Info` | Chip tone: `loading` renders the spinner, the rest a static glyph. |
| `label` | `String` | `""` | Text beside the icon (truncates, never wraps). |
| `detail_label` | `String` | `""` | `aria-label` of the detail card (Vue: `detailLabel`). |
| `dismissible` | `bool` | `false` | Render the ✕ affordance beside the chip and fire `Self::on_dismiss`. |
| `open_delay` | `u32` | `150` | Hover delay before the card opens (ms). |
| `close_grace` | `u32` | `250` | Grace period before the card closes after a hover-out (ms). |
| `detail` | `Option<Element>` | `None` | The card content (Vue: the `detail` slot). |
| `on_dismiss` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the ✕ is clicked (Vue: the `dismiss` emit). |
| `instance_key` | `String` | `""` | Interaction-state identity (see the STATE HOME delta). |

<!-- api:end -->

## 无障碍

- 包裹层是一个活动区域（`role="status"`、`aria-live="polite"`）：芯片坐在条里期间发生的标签变化只被礼貌地播报一次，不移动焦点。
- 可交互的芯片是一个真 `button`，带 `aria-expanded`、`aria-haspopup` 与指向卡片 id 的 `aria-controls`，所以控件类型、打开状态和它拥有的弹层都被陈述出来。不可交互的芯片是一个 `span`——正确地不可聚焦。
- 在 `iconOnly` 模式下标签移进 `aria-label`，所以芯片只显示字形时仍保住名字。
- ✕ 是一个兄弟图标按钮，带 i18n 的 `Dismiss` 名称；卡片是一个 `role="group"`，其名称是 `detailLabel`（若有给出）——是 group 而不是 dialog，因为它从不困住交互。
- 卡片既能被悬停**也**能被聚焦打开，点击则钉住它，所以键盘与触摸用户得到与鼠标用户相同的卡片。
- tone 字形是装饰性的；标签承载意义。不要只靠 tone：在标签里说清楚条件是什么。

## 相关组件

- [PersistentToastGroup](./persistent-toast-group.md)——这样一排带「+N」溢出的芯片。
- [Toast](./toast.md)——自行退休的消息所用的瞬态栈。
- [BlockingToast](./blocking-toast.md)——等待答案的询问。
- [IconButton](./icon-button.md)——关闭所骑的 ghost ✕。
