---
title: 错误落地页
icon: octagon-x
component:
  layer: layer3
  group: status-feedback
  order: 90
  vue: HkErrorLanding
  rust: ErrorLanding
---

# ErrorLanding

`HkErrorLanding` 是全家族共用的那一张错误卡片。它画出色调图标、作为胶囊的线上错误码和/或 HTTP 状态、一条标题、一段描述、一个常开的原始详情窗格，以及一行动作——要么作为整视口页面（`variant="page"`，默认值），要么作为填满捕获它的那个区域的内联卡片（`variant="inline"`）。

- 独立的错误页或路由级接管用 `page`；卡片住在面板里时用 `inline`——[ErrorBoundary](./error-boundary.md) 就是它的内置客户。
- 卡片只做呈现，且与路由无关：它从不碰路由器，所以单页应用浮层、对话框与服务端渲染的错误页都能挂载它。
- 宿主本来要翻译的东西都是预先翻译好传进来的（`title`、`description`），内置动作的措辞也来自宿主；组件只翻译自己的标签。

`ErrorLanding` 是 Rust 镜像，位于 crate 的 `theme` 模块里。

## 导入

Rust 导入必须点名：crate 根的 `pub use theme::{ … }` 列的是主题 API，而不是这张卡片，所以光靠 `use hikari_components::*` 会让 `ErrorLanding` 悬空，而 `rsx! { theme::ErrorLanding { … } }` 又解析不了（`rsx!` 的组件区块接受标识符，不是路径）。两者都已对门禁验证过。和它的兄弟一样，镜像接收属性结构体，所以围栏把它渲染成 `{ErrorLanding(ErrorLandingProps { … })}`。

```tsx
import { HkErrorLanding, type HErrorTone, type HErrorLandingVariant } from "@celestia-island/hikari";
```

```rust
// The mirror lives in the crate's `theme` module, not at its root.
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingTone, ErrorLandingVariant};
```

## page 与 inline，以及常驻详情框

`variant` 取 `"page"`（整视口背景——用于独立错误页与浮层）或 `"inline"`（没有背景；卡片填满宿主区域的高度而不是视口，于是同一张卡片在捕获它的任何面板里居中）。

`fill` 只在 `inline` 上有意义，组件也强制执行这一点：`is-fill` 类在 `fill` 为真**且**变体是内联时才加上，镜像的是 Vue 的复合判断。Fill 把卡片重新安置成一块定高 flex 面板里可伸缩的区域：它长进剩余空间，并把详情框压到下限，所以比面板高的卡片永远不会把页面推进滚动。宿主则要把自己那一半担保兑现：以 flex 子元素、带着确定的高度来布局这张卡片。

详情窗格从不随内容伸缩：它是一个**固定的常驻框**（取 9rem 与约 20vh 中较大者），折叠或展开一个 JSON 节点只改变框里渲染的东西。很长的 stack 在框内滚动，而不是把卡片撑长。这是一次刻意的回退——随内容伸缩的框曾让整张错误卡片在移动端于折叠状态之间跳动。

`page` 变体在这里是被刻意框住的：它占据整个视口，而在文档舞台里一个不框住的实例会盖住整张页面。

```hikari tsx
import { HkErrorLanding } from "@celestia-island/hikari";

export default () => (
  <div style={{ height: "420px", overflow: "hidden", border: "1px solid #ccc", borderRadius: "8px" }}>
    <HkErrorLanding
      variant="inline"
      title="This page could not be loaded"
      description="The route answered with a malformed payload. Nothing was changed on your side."
      code="invalid_payload"
      status={422}
      copyText={"invalid_payload\n\nThe route answered with a malformed payload."}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingVariant};
rsx! {
    div { style: "height:420px;overflow:hidden;border:1px solid #ccc;border-radius:8px",
        {ErrorLanding(ErrorLandingProps {
            variant: ErrorLandingVariant::Inline,
            title: "This page could not be loaded".to_string(),
            description: "The route answered with a malformed payload. Nothing was changed on your side.".to_string(),
            code: "invalid_payload".to_string(),
            status: Some(422),
            copy_text: "invalid_payload\n\nThe route answered with a malformed payload.".to_string(),
            ..Default::default()
        })}
    }
}
```

## 色调、胶囊与复制动作

`tone` 取 `"error"`（默认值）、`"warning"` 或 `"info"`。它驱动图标（error 与 warning 用 `TriangleAlert`，info 用 `Info`）、根节点上的 `is-{tone}` 类，以及——这一点最容易漏——**错误码胶囊的徽标变体**，所以胶囊、图标与卡片的底色永远说的是同一种严重度。

`code` 渲染成一枚 mono `sm` 徽标，带上落地页自己的 `__code` 类；`status` 渲染成一枚 mono 弱化徽标，读作 `HTTP {status}`。两者都可以缺席；两者都缺席时根本没有 meta 行。空字符串 `code` 视为缺席——胶囊整个略去，绝不会渲染成空的。

内置复制动作是这套设计的标准做法：传 `copyText`（宿主想放上剪贴板的完整错误信息），卡片就会放一个 "Copy error details" 按钮作为**第一个**动作，位置在 `actions` 插槽所渲染的一切左侧。空的 `copyText` 会禁用它。Vue 走的是共用的「剪贴板加提示条」路径，而按钮的文字永远不变为 "Copied"——提示条是唯一的反馈。`copyLabel` 可覆盖措辞。

`[D]` Rust 镜像没有剪贴板：按钮发出 `on_copy`，由宿主执行写入并负责全部反馈，标签与字形保持不变，因为没有已复制状态可镜像。

```hikari tsx
import { HkErrorLanding } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={stack}>
    <div style={{ height: "260px", overflow: "hidden" }}>
      <HkErrorLanding variant="inline" tone="info" title="Signed out" description="Your session ended in another tab." code="session_ended" />
    </div>
    <div style={{ height: "260px", overflow: "hidden" }}>
      <HkErrorLanding variant="inline" tone="warning" title="Quota almost spent" description="This workspace has used 92% of its monthly quota." status={429} copyText="HTTP 429 quota" />
    </div>
  </div>
);
```

```hikari rust
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingTone, ErrorLandingVariant};
rsx! {
    div { style: "display:grid;gap:16px",
        div { style: "height:260px;overflow:hidden",
            {ErrorLanding(ErrorLandingProps {
                variant: ErrorLandingVariant::Inline,
                tone: ErrorLandingTone::Info,
                title: "Signed out".to_string(),
                description: "Your session ended in another tab.".to_string(),
                code: "session_ended".to_string(),
                ..Default::default()
            })}
        }
        div { style: "height:260px;overflow:hidden",
            {ErrorLanding(ErrorLandingProps {
                variant: ErrorLandingVariant::Inline,
                tone: ErrorLandingTone::Warning,
                title: "Quota almost spent".to_string(),
                description: "This workspace has used 92% of its monthly quota.".to_string(),
                status: Some(429),
                copy_text: "HTTP 429 quota".to_string(),
                ..Default::default()
            })}
        }
    }
}
```

## 详情、动作与命名契约

默认插槽**就是**原始详情窗格：宿主提供它时，卡片渲染那个常驻框，并在插槽内容上方给出 "Raw error details" 标签。没有插槽就根本没有详情区块。宿主通常在那里渲染一棵 [JsonTree](./json-tree.md)。

`actions` 插槽渲染在内置复制按钮之后，位于一个 `aria-live="polite"` 的行里。这一行在插槽存在**或** `copyText` 非空时出现，所以只有复制功能的卡片同样有自己的一行。`brand` 插槽渲染在卡片最顶端、图标之上，且没有自己的包装器。

有三个标签属于组件自身、由文案包翻译：默认标题（`title` 为空时的 "Something went wrong"——用的是真值判断，所以 `title: ""` 会回退）、详情标签，以及复制按钮的标签。其余一切——包括 `description`——都按原样采用。

`[D]` 两个值得在写样式之前知道的镜像差异：打包的图标集里没有 lucide 的 `Braces` 或 `Copy` 字形，所以详情标签用 `MdiIcon::Code`、复制按钮用 `MdiIcon::ContentCopy`；而 Vue 卡片挂在详情窗格两个轴上的覆盖式滚动条在 Rust 里没有对应物——窗格照样能滚（来自样式表的 `overflow: auto`），只是没有画出来的滚动条滑块。

```hikari tsx
import { HkErrorLanding, HkButton, HkJsonTree } from "@celestia-island/hikari";

export default () => (
  <div style={{ height: "420px", overflow: "hidden" }}>
    <HkErrorLanding
      variant="inline"
      title="The export failed"
      description="Two of nine pages could not be rendered."
      code="partial_export"
      copyText={"partial_export\n\nTwo of nine pages could not be rendered.\n\npage 3: timeout\npage 7: malformed table"}
      v-slots={{
        default: () => (
          <HkJsonTree
            ariaLabel="export error details"
            value={{ code: "partial_export", pages: [3, 7] }}
          />
        ),
        actions: () => <HkButton size="sm" variant="secondary">Retry export</HkButton>,
      }}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingVariant};
rsx! {
    div { style: "height:420px;overflow:hidden",
        {ErrorLanding(ErrorLandingProps {
            variant: ErrorLandingVariant::Inline,
            title: "The export failed".to_string(),
            description: "Two of nine pages could not be rendered.".to_string(),
            code: "partial_export".to_string(),
            copy_text: "partial_export\n\nTwo of nine pages could not be rendered.".to_string(),
            children: Some(rsx! {
                JsonTree {
                    aria_label: Some("export error details".to_string()),
                }
            }),
            actions: Some(rsx! {
                Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Retry export" }
            }),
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
| `title` | `String` | `""` | — |
| `description` | `String` | `""` | — |
| `code` | `String` | `""` | — |
| `status` | `Number` | `undefined` | — |
| `copyText` | `String` | `""` | — |
| `copyLabel` | `String` | `""` | — |
| `tone` | `String as PropType<HErrorTone>` | `"error"` | — |
| `variant` | `String as PropType<HErrorLandingVariant>` | `"page"` | — |
| `fill` | `Boolean` | `false` | — |

### Rust

**属性** — `ErrorLanding`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Pre-translated headline; empty falls back to the bundle default. |
| `description` | `String` | `""` | Pre-translated secondary text; newlines render as line breaks (the sheet's `white-space: pre-line`). |
| `code` | `String` | `""` | Wire error code chip (e.g. `unknown_provider`); empty omits the chip. |
| `status` | `Option<i32>` | `None` | HTTP status chip (e.g. 400); `None` omits the chip. |
| `copy_text` | `String` | `""` | Full error info the built-in copy action hands to the host (empty disables the action). |
| `copy_label` | `String` | `""` | Wording override for the built-in copy button; empty uses the bundle. |
| `tone` | `ErrorLandingTone` | `ErrorLandingTone::Error` | Visual severity (Vue default `error`). |
| `variant` | `ErrorLandingVariant` | `ErrorLandingVariant::Page` | Layout variant (Vue default `page`). |
| `fill` | `bool` | `false` | Fill seating — grow into a definite-height flex pane and let the details frame compress (inline variant only, like Vue). |
| `brand` | `Option<Element>` | `None` | Brand slot content, rendered at the card's top edge. |
| `children` | `Option<Element>` | `None` | The raw-details slot (Vue: the default slot — hosts render a JSON tree there). |
| `actions` | `Option<Element>` | `None` | Host action buttons, seated AFTER the built-in copy action. |
| `on_copy` | `Option<EventHandler<()>>` | `None` | The built-in copy verb — the host performs the actual clipboard write AND owns all copy feedback (see the header deltas). |

<!-- api:end -->

## 无障碍

- 标题是 `h1`。通常正是 `inline` 变体被嵌进一个已经有 `h1` 的页面里，而在那里它会产生第二个顶层标题——卡片待在面板里时请检查大纲。
- 色调图标在一个带 `aria-hidden="true"` 的 `div` 里，所以严重度由 `is-{tone}` 类与胶囊颜色承载，而不是由一个标签承载——屏幕阅读器用户听到的是错误码文字，而不是「错误」。
- 错误码与状态胶囊是徽标，也就是文字；mono 的 `data-mono` 属性只是呈现。它们上面没有 `aria-live`，所以已挂载卡片上的状态变化不会被播报。
- 动作行是 `aria-live="polite"`，这正是复制确认或新增动作会被播报的原因。注意复制按钮自身的标签从不变化；如果会有播报，那是宿主的提示条。
- 用换行写的 `description` 会被样式表以 `white-space: pre-line` 渲染，所以多行诊断在屏幕上保留换行；辅助技术仍把它读作一个文本块。
- 详情窗格是一块固定高度的滚动区域，没有 `tabindex`：键盘用户只能通过内容自身可聚焦的元素到达其内容，而不用鼠标的用户无法滚动一段没有任何可聚焦元素的 stack。它上面的标签是 `aria-hidden`，所以窗格本身没有被播报的名称。
- Vue 把家族共用的覆盖式滚动条挂在窗格的两个轴上。Rust 卡片滚动时没有画出来的滑块：窗格的键盘与屏幕阅读器行为相同，缺的只是可见的提示。

## 相关组件

- [ErrorBoundary](./error-boundary.md)——渲染本卡片内联变体的内联崩溃护栏。
- [ErrorReportingOverlay](./error-reporting-overlay.md)——建立在本卡片之上的整视口接管。
- [JsonTree](./json-tree.md)——原始详情窗格的常见内容。
- [Badge](./badge.md)——错误码与状态渲染成的那个胶囊。
