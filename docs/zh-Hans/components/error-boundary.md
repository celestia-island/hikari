---
title: 错误边界
icon: shield-alert
component:
  layer: layer3
  group: status-feedback
  order: 80
  vue: HkErrorBoundary
  rust: ErrorBoundary
---

# ErrorBoundary

`HkErrorBoundary` 是内联的崩溃护栏：它包住一棵子树，捕获后代在渲染期间或生命周期钩子里抛出的任何东西，阻止错误继续向外传播，并把子树换成共用的错误落地页——整页接管所用的同一张卡片，处在其 `inline` 变体——内含一枚色调图标、作为胶囊的错误名、消息、固定高度详情窗格里原始的 name / message / stack，以及一个重试按钮。

`ErrorBoundary` 是 Rust 镜像。它**不是**捕获器：Rust 形态是一个受控的错误插槽，因为该框架没有错误捕获钩子。

- 任何可能独立出错的子树周围都用它——设置面板、数据面板、第三方组件——这样一次崩溃只牺牲一个区域，而不是整页。
- 整页则用页面级兄弟 [ErrorLanding](./error-landing.md) 的 `page` 变体；对于根本没有被捕获的错误，挂载 `createErrorReporting`，让 [ErrorReportingOverlay](./error-reporting-overlay.md) 接管。
- 边界渲染的是落地页，而不是自造的降级界面：全家族的外观是同一套设计，想要另一张卡片的宿主传 `fallback`。

## 导入

这段 Rust 导入是刻意写长的。`ErrorBoundary` 声明在 `theme/error_boundary.rs` 里，而 crate 根自己的 `pub use theme::{ … }` 只重新导出主题 **API**（`ThemeProvider`、各调色板、注册表），不包含本组件，所以 `use hikari_components::*` 与裸写的 `ErrorBoundary { … }` 都引不进它。两种写法都对着门禁试过，都不行：

- 在示例包装器的 glob 之上裸写 `ErrorBoundary { … }`——`error[E0425]: cannot find function, tuple struct or tuple variant `ErrorBoundary` in this scope`；
- `rsx! { hikari_components::theme::ErrorBoundary { … } }`——组件名处报 `error: unexpected token`（`rsx!` 的组件区块接受的是标识符，不是路径）。

```tsx
import { HkErrorBoundary } from "@celestia-island/hikari";
```

可行的是在 `rsx!` 之前加一句块级 `use hikari_components::theme::ErrorBoundary;`，本页的每个围栏都这么做。该函数接收自己的属性结构体，所以围栏里也会写出 `ErrorBoundaryProps`——它在 prelude 里，示例把它和函数一起导入，好让围栏不论包装器 glob 了什么都读起来一样。

与组件标签不同，镜像以属性结构体为参数，所以本页的每个 Rust 围栏都把它当作子表达式渲染——`{ErrorBoundary(ErrorBoundaryProps { … })}`——而不是 `ErrorBoundary { … }` 区块。带花括号的表达式写法能编译并画出卡片（已对门禁验证；树内 `status_bar.rs` 与 `admin_table_page.rs` 用的也是这个形状）。

```rust
// The mirror lives in the crate's `theme` module, not at its root.
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{BoundaryError, error_boundary_capture};
```

## 捕获模型：Vue 捕获，Rust 接收

在 Vue 里，捕获由边界负责。`onErrorCaptured` 拦截后代的渲染错误，以 `[ErrorBoundary:<name>]` 记录，存进一个本地 ref，并返回 `false` 阻止传播。ref 非空期间，组件渲染降级界面（或内置的落地页）而不是插槽；`retry()` 清空 ref，插槽重新渲染。

`[D]` Rust 形态把边界变成**受控的错误插槽**：由宿主捕获、转成字符串，并通过 `error` 注入，而 `error: None` 原样渲染子节点——精确对应 Vue 的「未捕获错误」分支。`on_retry` 是重试动词：Vue 的 `retry()` 清空本地 ref，这里则由宿主在回调触发时把 `error` 清回 `None`。`console.error` 那条面包屑同样归宿主；镜像只渲染，不记录日志。

`BoundaryError { name, message, stack }` 是捕获后的形状，`error_boundary_capture(name, message, stack)` 是 Vue 的规范化：空的 `name` 变成 `"Error"`，非 `Error` 的抛出物到达时就是这样。

```hikari tsx
import { HkErrorBoundary } from "@celestia-island/hikari";

const Boom = () => {
  throw new Error("The settings pane could not load its schema.");
};

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkErrorBoundary name="settings" errorTitle="Settings unavailable">
      <Boom />
    </HkErrorBoundary>
  </div>
);
```

```hikari rust
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{error_boundary_capture, ErrorBoundaryProps};
let err = error_boundary_capture("Error", "The settings pane could not load its schema.", "");
rsx! {
    div { style: "display:grid;gap:12px",
        {ErrorBoundary(ErrorBoundaryProps {
            name: "settings".to_string(),
            error: Some(err),
            error_title: "Settings unavailable".to_string(),
            ..Default::default()
        })}
    }
}
```

## 降级界面包含什么

没有 `fallback` prop 时，内置落地页是 `inline` 模式下的 [ErrorLanding](./error-landing.md)，喂给它的数据如下：

- `title`——`errorTitle`，或翻译后的默认值 "Something went wrong"；
- `description`——错误的 `message`；
- `code`——错误的 `name`，渲染成色调匹配的胶囊；
- `copyText`——格式化后的错误，`Name: message`，有 stack 时再加一个空行和 stack，交给落地页内置的复制动作（其标签可由 `copyErrorLabel` 覆盖）；
- 详情插槽——`{ name, message, stack?, boundary? }` 的一棵 [JsonTree](./json-tree.md)，其中 `boundary` 只在边界有一个不是 `"unknown"` 的名字时出现；
- 动作行——一个 `Retry` 按钮，其标签可由 `retryLabel` 覆盖。

```hikari tsx
import { HkErrorBoundary } from "@celestia-island/hikari";

const Boom = () => {
  throw new TypeError("rows.filter is not a function");
};

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkErrorBoundary
      name="member-list"
      retryLabel="Reload the list"
      copyErrorLabel="Copy the report"
      fallback={(formatted: string, retry: () => void) => (
        <div style={{ display: "grid", gap: "8px", padding: "12px", border: "1px solid #ccc", borderRadius: "8px" }}>
          <strong>The member list crashed.</strong>
          <code style={{ whiteSpace: "pre-wrap" }}>{formatted}</code>
          <button type="button" onClick={retry}>Try the list again</button>
        </div>
      )}
    >
      <Boom />
    </HkErrorBoundary>
  </div>
);
```

`[D]` 重试按钮的字形是 `MdiIcon::Loading`，打包进来的 lucide `loader-circle` 标记——所固定的发布版里没有 `RefreshCw`。而且落地页的复制动作在这个运行时里没有剪贴板：它发出 `on_copy`，由 Rust 宿主执行写入并负责反馈。

`fallback` 会替换整张卡片。Vue 里它是 `(formattedError, retry)` 的函数——重试闭包被递进来，所以宿主的卡片无需接触边界就能重试。`[D]` Rust 里它只接收格式化后的错误：`Option<Rc<dyn Fn(&str) -> Element>>`，重试动词和捕获本身一样归宿主。

两个降级界面是刻意做成不同形状的：Vue 的接收格式化文本与重试闭包，Rust 的接收文本、自己构建卡片。两者都不是镜像缺陷——闭包类型不同是有意为之。

```hikari rust
use std::rc::Rc;
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{
    error_boundary_capture, ErrorBoundaryProps, ErrorLanding, ErrorLandingProps, ErrorLandingVariant,
};
let err = error_boundary_capture("TypeError", "rows.filter is not a function", "");
rsx! {
    div { style: "display:grid;gap:12px",
        {ErrorBoundary(ErrorBoundaryProps {
            name: "member-list".to_string(),
            error: Some(err),
            fallback: Some(Rc::new(|_formatted: &str| {
                ErrorLanding(ErrorLandingProps {
                    variant: ErrorLandingVariant::Inline,
                    title: "The member list crashed.".to_string(),
                    ..Default::default()
                })
            })),
            ..Default::default()
        })}
    }
}
```

## 健康状态、恢复与详情记录

边界健康时原样渲染默认插槽——没有包装器、没有占位、没有额外的 `div`。这对 CSS 很重要：一个插在 flex 父元素与子元素之间的边界，在出错之前完全不改变布局。

恢复由调用方负责，两种语言都是如此，但机制不同。Vue 里 `retry()` 是内部的，内置按钮直接调用它；宿主的 `fallback` 把它作为第二个参数收到。Rust 里组件内部没有任何东西知道那个错误，所以内置的 Retry 按钮只调用 `on_retry`，宿主得自己重置信号。响应式归宿主：一直渲染 `error: Some(…)` 的边界就会一直渲染那张卡片。

详情记录是纯的、可测试的——`name` 与 `message` 始终有，`stack` 只在存在时才有，`boundary` 只在名字不是 `"unknown"` 时才有。正是这条规则让默认名字干脆不出现这个键，而不是写成 `"boundary": "unknown"`。

Rust 卡片渲染的是健康分支（快照是在 `healthy` 为假时生成的），这也就是 `retry()` 清空 ref 之后 Vue 走的同一个「插槽原样」分支。

```hikari tsx
import { HkErrorBoundary } from "@celestia-island/hikari";
import { ref } from "vue";

const failing = ref(true);

const Flaky = () => {
  if (failing.value) throw new Error("Transient failure");
  return <p>The pane rendered after a retry.</p>;
};

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button type="button" onClick={() => { failing.value = !failing.value; }}>
      {failing.value ? "Break it again" : "Retry state"}
    </button>
    <HkErrorBoundary name="flaky-pane">
      <Flaky />
    </HkErrorBoundary>
  </div>
);
```

```hikari rust
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{error_boundary_capture, ErrorBoundaryProps};
let healthy = use_signal(|| false);
let retry = healthy.clone();
let err = error_boundary_capture("Error", "Transient failure", "at Flaky (pane.tsx:12:9)");
rsx! {
    div { style: "display:grid;gap:12px",
        {ErrorBoundary(ErrorBoundaryProps {
            name: "flaky-pane".to_string(),
            error: if healthy.read() { None } else { Some(err) },
            on_retry: Some(event_handler(move |()| retry.set(true))),
            children: rsx! { p { "The pane rendered after a retry." } },
            ..Default::default()
        })}
    }
}
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `name` | `String` | `"unknown"` | — |
| `fallback` | `Function as PropType<(err: string, retry: () => void) => VNode>` | `undefined` | — |
| `errorTitle` | `String` | `""` | — |
| `copyErrorLabel` | `String` | `""` | — |
| `retryLabel` | `String` | `""` | — |

### Rust

**属性** — `ErrorBoundary`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `name` | `String` | `"unknown".to_string()` | Boundary identity, reported as `boundary` in the details record (Vue default `"unknown"`, which omits the key). |
| `error` | `Option<BoundaryError>` | `None` | The host-captured error (see the header). |
| `error_title` | `String` | `String::new()` | Headline override for the built-in landing (Vue: `errorTitle`; empty falls back to the landing's own default title). |
| `copy_error_label` | `String` | `String::new()` | Wording override for the landing's built-in copy action (Vue: `copyErrorLabel`). |
| `retry_label` | `String` | `String::new()` | Retry button label override (Vue: `retryLabel`). |
| `fallback` | `Option<Rc<dyn Fn(&str) -> Element>>` | `None` | Host fallback renderer, fed the formatted error (Vue: `fallback(err, retry)` — the retry closure is host-owned here, see the header). |
| `children` | `Element` | `VNode::default()` | The guarded subtree (Vue: the default slot). |
| `on_retry` | `Option<EventHandler<()>>` | `None` | The retry verb — the host clears `error` when it fires. |

<!-- api:end -->

## 无障碍

- 降级界面是内容，不是对话框：落地页的 `inline` 变体没有遮罩、没有焦点陷阱，也没有 `role="alert"`。没有任何东西播报这次崩溃——屏幕阅读器用户只有重新读这个区域才会发现它。必须播报的宿主，应当把边界包进一个 polite live region。
- 色调图标是装饰性的（`aria-hidden`），错误名胶囊渲染为文字，所以技术名称只被读一次。
- 详情窗格的标签（"Raw error details"）本身是 `aria-hidden`；里面的树提供了结构。窗格是固定高度并可滚动的，所以很长的 stack 够得到，但要在卡片内部滚动，而不是在页面里滚动。
- Retry 按钮是带真实标签的普通按钮，按阅读顺序排在消息之后。失败时不聚焦任何东西——崩溃不把焦点移到任何地方，所以键盘用户停在原处，而那可能是一个已经不存在的控件。
- Rust 里 `error` 为 `Some` 时整棵子树干脆不存在：子节点不渲染也不隐藏，所以崩溃树里的任何东西都不会留在无障碍树里。
- 详情记录里的 `boundary` 键是一份报告唯一能说明崩溃发生在哪里的地方；一个留着默认名字的边界产出的记录完全不带位置。

## 相关组件

- [ErrorLanding](./error-landing.md)——边界渲染的那张卡片，取其内联变体。
- [ErrorReportingOverlay](./error-reporting-overlay.md)——同一张落地页，作为整视口接管，用于无人捕获的错误。
- [JsonTree](./json-tree.md)——原始详情窗格里的查看器。
