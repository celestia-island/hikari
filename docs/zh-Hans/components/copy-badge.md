---
title: CopyBadge 可复制徽标
icon: copy
component:
  layer: layer1
  group: data-display
  order: 160
  vue: HkCopyBadge
  rust: CopyBadge
---

# CopyBadge 可复制徽标

`HkCopyBadge` 是可交互标签的家族标准：一个禁止选中文本、改为点击复制的徽标，悬停提示「Click to copy」。所有徽标都关闭文本选中；它补齐这份契约的另外两半——悬停提示与复制本身，走共享的 clipboard-with-toast 路径，因此每个宿主都用同一条本地化 toast 确认。

- 渲染出来的标签本身就是默认载荷；当值得复制的字符串与显示内容不同时（短显示 id 对应更长的真实 id），传 `value`。
- 只做标签的徽标是 [HkTag](./tag.md)；状态读数是 [HkStatusPill](./status-pill.md)。可复制徽标是其中唯一的**按钮**。
- `action` 会彻底替换点击行为（打开面板、跳转记录）。只有当悬停提示不再声称复制时才诚实——请同时传 `tooltip`。

## 导入

```tsx
import { HkCopyBadge } from "@celestia-island/hikari";
```

```rust
use hikari_components::theme::copy_badge::CopyBadge; // under `theme::copy_badge`, not at the crate root
use hikari_components::prelude::*;                   // rsx!, VNode, Callback, BadgeVariant, BadgeSize
```

Rust 的导入刻意写成完整路径：`CopyBadge` 声明在 `theme/copy_badge.rs`，crate 根并没有重新导出它——`theme/mod.rs` 转出了该模块的条目，但根上的 `pub use theme::{ … }` 只列了主题 API，所以 `use hikari_components::*` 和 `use hikari_components::theme::CopyBadge` 都带不进来。Rust 一侧无状态、也不持有剪贴板：`on_copy` 接收解析后的载荷，写入与确认 toast 都由宿主完成。

## 复制面

点击先阻止冒泡——可选中行里的标签复制自己而不会选中整行——然后再复制。键盘路径是 Enter 或空格，先阻止默认（避免滚动）、阻止冒泡，再走同一次激活。`value` 原样保留空白；空字符串 `value` 什么也不复制；不传 `value` 时载荷是去掉首尾空白的标签。

只有 TSX 围栏能现场演示交互：点击下面的徽标，载荷就会经共享的 clipboard-with-toast 路径复制。

```hikari tsx
import { HkCopyBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkCopyBadge>acct_9f2c41</HkCopyBadge>
    <HkCopyBadge value="build_7c3e91aa4f2b">build_7c3e</HkCopyBadge>
    <HkCopyBadge variant="primary">#release-055</HkCopyBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::copy_badge::CopyBadge;
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        CopyBadge { label: "acct_9f2c41".to_string() }
        CopyBadge {
            label: "build_7c3e".to_string(),
            value: Some("build_7c3e91aa4f2b".to_string()),
        }
        CopyBadge { label: "#release-055".to_string(), variant: BadgeVariant::Primary }
    }
}
```

Rust 围栏渲染的是静态徽标面：快照无法执行点击，所以那里的复制路径是 `on_copy` 槽——由宿主接入，并由宿主负责写剪贴板与弹 toast。

## 徽标解剖

`variant` 与 `size` 就是 `HkBadge` 自己的令牌（`default` / `primary` / `success` / `error` / `warning` / `info` / `muted`，以及 `sm` / `md`），所以胶囊与旁边的徽标一致。`mono` 把标签换成等宽字体，`uppercase` 转大写，`pill`（默认开）做全圆角，`dot` 加上前置状态圆点——没有文本时会退化成纯圆点徽标。`color`、`bgColor`、`borderColor` 通过徽标的 CSS 变量覆盖色调。

```hikari tsx
import { HkCopyBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkCopyBadge variant="success" size="sm">ready</HkCopyBadge>
    <HkCopyBadge variant="warning" dot>degraded</HkCopyBadge>
    <HkCopyBadge variant="info" mono>trace_4a91</HkCopyBadge>
    <HkCopyBadge variant="muted" uppercase pill={false}>edge-2</HkCopyBadge>
    <HkCopyBadge bgColor="#eef2ff" color="#3730a3">themed</HkCopyBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::copy_badge::CopyBadge;
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        CopyBadge { label: "ready".to_string(), variant: BadgeVariant::Success, size: BadgeSize::Sm }
        CopyBadge { label: "degraded".to_string(), variant: BadgeVariant::Warning, dot: true }
        CopyBadge { label: "trace_4a91".to_string(), variant: BadgeVariant::Info, mono: true }
        CopyBadge {
            label: "edge-2".to_string(),
            variant: BadgeVariant::Muted,
            uppercase: true,
            pill: false,
        }
        CopyBadge {
            label: "themed".to_string(),
            bg_color: Some("#eef2ff".to_string()),
            color: Some("#3730a3".to_string()),
        }
    }
}
```

## 禁用面与动作面

`disabled` 彻底去掉交互：没有 tooltip、没有手型光标、没有按钮语义——渲染的是纯惰性徽标面，并移除仅用于复制的类，样式表的光标与焦点规则也不再生效。`action` 用回调替换复制，且必须自带 `tooltip`，否则悬停提示会继续声称复制。

```hikari tsx
import { HkCopyBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };
const open = () => window.alert("The host opens its own panel here.");

export default () => (
  <div style={row}>
    <HkCopyBadge disabled>acct_9f2c41</HkCopyBadge>
    <HkCopyBadge action={open} tooltip="Open the run panel">#run-4a91</HkCopyBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::copy_badge::CopyBadge;
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        CopyBadge { label: "acct_9f2c41".to_string(), disabled: true }
        CopyBadge {
            label: "#run-4a91".to_string(),
            action: Some(Callback::new(|_unit: ()| {})),
            tooltip: Some("Open the run panel".to_string()),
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
| `value` | `String` | `undefined` | — |
| `tooltip` | `String` | `undefined` | — |
| `action` | `Function as PropType<() => void>` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `variant` | `String as PropType<BadgeVariant>` | `"default"` | — |
| `dot` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |
| `mono` | `Boolean` | `false` | — |
| `uppercase` | `Boolean` | `false` | — |
| `pill` | `Boolean` | `true` | — |
| `color` | `String` | `undefined` | — |
| `bgColor` | `String` | `undefined` | — |
| `borderColor` | `String` | `undefined` | — |

### Rust

**属性** — `CopyBadge`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `value` | `Option<String>` | `None` | What a click copies; `None` falls back to the rendered `label` (Vue: the badge root's `textContent`, trimmed). |
| `tooltip` | `Option<String>` | `None` | Tooltip override; `None` uses the localized "Click to copy". |
| `action` | `Option<Callback<()>>` | `None` | Swaps the click behavior outright (must come with a custom `tooltip` so the hint stops claiming copy — Vue warns otherwise). |
| `disabled` | `bool` | `false` | Render the inert badge face: no tooltip, no click, no cursor. |
| `variant` | `BadgeVariant` | `BadgeVariant::Default` | — |
| `dot` | `bool` | `false` | — |
| `size` | `BadgeSize` | `BadgeSize::Md` | — |
| `mono` | `bool` | `false` | — |
| `uppercase` | `bool` | `false` | — |
| `pill` | `bool` | `true` | — |
| `color` | `Option<String>` | `None` | — |
| `bg_color` | `Option<String>` | `None` | — |
| `border_color` | `Option<String>` | `None` | — |
| `label` | `String` | `""` | The rendered badge text (also the default copy payload base). |
| `class` | `String` | `""` | Host class merged onto the badge root (Vue: `attrs.class`). |
| `on_copy` | `Option<Callback<String>>` | `None` | Copy sink — receives the resolved payload (wasip2 has no clipboard; see the CLIPBOARD delta). |

<!-- api:end -->

## 无障碍

- 标签是真正的按钮：`role="button"`、`tabindex="0"`，Enter / 空格都会先 preventDefault 与 stopPropagation 再激活，所以可选中行里的标签既不会选中行、也不会滚动行。
- 点击在复制之前阻止冒泡；把标签包在可点击卡片里是安全的。
- Vue 中 tooltip 弹层可见时通过 `aria-describedby` 关联到徽标，聚焦时提示会被播报；Rust 镜像的 `Tooltip` 把这条关联放在包装层，徽标层没有。
- 禁用面不保留按钮语义也没有 tooltip，因此不会被播报为可操作——状态必须写在文本里。
- `.hk-badge` 在基类上禁止选中文本，所以从周围正文拖选时不可能把可复制徽标选中一半。

## 相关组件

- [HkTag](./tag.md) —— 同一个胶囊，但没有复制契约，用于用户可关闭的筛选与选择。
- [HkStatusPill](./status-pill.md) —— 带圆点与文字的健康状态读出。
- [HkShareBar](./share-bar.md) —— 占比行；它的 Rust 镜像使用同一个 `on_copy` 槽。
- [Comment](./comment.md) —— 评论块，可复制的账号通常出现在作者旁边。
