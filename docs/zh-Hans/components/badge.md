---
title: Badge 徽标
icon: badge
component:
  layer: layer1
  group: data-display
  order: 20
  vue: HkBadge
  rust: Badge
---

# Badge 徽标

`HkBadge` 是按色调编码的小标签：一个胶囊（或方块、或裸点），给一段内容打上状态标记——计数、版本号、"beta"、在线指示——而且不接受点击。它的色彩模型由变量驱动：`variant` 成套设定文字、背景与边框三个通道，`color` / `bgColor` / `borderColor` 则可以单独覆盖其中任意一个。

- 带 ×、按一下就把自己移除的芯片（令牌、筛选、已选项）是 [Tag](./tag.md)。
- 钉在别的元素角落上的计数或色点是 [HkCornerBadge](./corner-badge.md)。
- 承载一个人的照片或首字母的身份标签是 [HkAvatar](./avatar.md)。

## 导入

```tsx
import { HkBadge } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Badge, BadgeVariant, BadgeSize
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 一侧是普通函数 `Badge(BadgeProps { … })`。在 `rsx!` 里每个 prop 都可以省略，组件的子节点就是徽标文字——`Badge { "Beta" }` 渲染出的标记与 `<HkBadge>Beta</HkBadge>` 相同。

## 色调

七种色调：`default`（朴素的灰色胶囊）、`primary`、`success`、`error`、`warning`、`info` 与 `muted`。每一种同时设定三个颜色通道，并且都取自主题调色板，所以换了主题时它们会一起换色。

```hikari tsx
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkBadge>Default</HkBadge>
    <HkBadge variant="primary">Primary</HkBadge>
    <HkBadge variant="success">Success</HkBadge>
    <HkBadge variant="warning">Warning</HkBadge>
    <HkBadge variant="error">Error</HkBadge>
    <HkBadge variant="info">Info</HkBadge>
    <HkBadge variant="muted">Muted</HkBadge>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Badge { "Default" }
        Badge { variant: BadgeVariant::Primary, "Primary" }
        Badge { variant: BadgeVariant::Success, "Success" }
        Badge { variant: BadgeVariant::Warning, "Warning" }
        Badge { variant: BadgeVariant::Error, "Error" }
        Badge { variant: BadgeVariant::Info, "Info" }
        Badge { variant: BadgeVariant::Muted, "Muted" }
    }
}
```

## 尺寸、形状与字体

`size` 两档，`sm` 与 `md`（默认），由 `data-size` 承载。`pill` 默认为 true；`pill={false}` 得到直角芯片。`mono` 把标签切到等宽字体，`uppercase` 将它转为大写并略微加宽字距——版本标签或代码这类内容正好用得上。

```hikari tsx
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkBadge size="sm">Small</HkBadge>
    <HkBadge>Medium</HkBadge>
    <HkBadge pill={false}>Square</HkBadge>
    <HkBadge mono>v0.55.530</HkBadge>
    <HkBadge uppercase variant="info">Beta</HkBadge>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Badge { size: BadgeSize::Sm, "Small" }
        Badge { "Medium" }
        Badge { pill: false, "Square" }
        Badge { mono: true, "v0.55.530" }
        Badge { uppercase: true, variant: BadgeVariant::Info, "Beta" }
    }
}
```

## 圆点与颜色覆盖

`dot` 在文字前放一个小圆标记；完全没有内容时，徽标就收成一个裸点——此时它会去掉内边距、边框与背景，剩下的是指示点本身，而不是套在空胶囊里的点。Vue 一侧的 `pulse` 让这个点做呼吸式动画（进行中 / 活动状态）；它只在同时有 `dot` 时生效，而宿主的 `prefers-reduced-motion` 生效时点保持静止。

三个颜色 prop 写入 `--hk-badge-text` / `--hk-badge-bg` / `--hk-badge-border` 三个自定义属性，所以它们恰好覆盖色调的某一个通道，另外两个不受影响。

```hikari tsx
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkBadge variant="success" dot>Online</HkBadge>
    <HkBadge variant="error" dot pulse>Live</HkBadge>
    <HkBadge variant="success" dot />
    <HkBadge color="#7c3aed" bgColor="#f3e8ff" borderColor="#d8b4fe">Custom ink</HkBadge>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Badge { variant: BadgeVariant::Success, dot: true, "Online" }
        Badge { variant: BadgeVariant::Error, dot: true, "Live" }
        Badge { variant: BadgeVariant::Success, dot: true }
        Badge {
            color: Some("#7c3aed".to_string()),
            bg_color: Some("#f3e8ff".to_string()),
            border_color: Some("#d8b4fe".to_string()),
            "Custom ink"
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
| `variant` | `String as PropType<BadgeVariant>` | `"default"` | — |
| `dot` | `Boolean` | `false` | — |
| `pulse` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |
| `mono` | `Boolean` | `false` | — |
| `uppercase` | `Boolean` | `false` | — |
| `pill` | `Boolean` | `true` | — |
| `color` | `String` | `undefined` | — |
| `bgColor` | `String` | `undefined` | — |
| `borderColor` | `String` | `undefined` | — |

### Rust

**属性** — `Badge`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `variant` | `BadgeVariant` | `BadgeVariant::Default` | — |
| `dot` | `bool` | `false` | Render the leading dot marker. |
| `size` | `BadgeSize` | `BadgeSize::Md` | — |
| `mono` | `bool` | `false` | Monospace ink (`data-mono`). |
| `uppercase` | `bool` | `false` | Uppercase ink (`data-uppercase`). |
| `pill` | `bool` | `true` | Pill radius (Vue default true; `false` emits `data-pill="false"`). |
| `color` | `Option<String>` | `None` | `--hk-badge-text` override. |
| `bg_color` | `Option<String>` | `None` | `--hk-badge-bg` override. |
| `border_color` | `Option<String>` | `None` | `--hk-badge-border` override. |
| `children` | `Element` | `(empty)` | The badge content (Vue: the default slot). |

<!-- api:end -->

## 无障碍

- 徽标是一个 `<span>`：没有 role、不可聚焦、也不接受点击，因此永远不进入 Tab 顺序。
- 可访问内容就是文字——色调颜色从来不是。只靠绿色底色表达「成功」的徽标，被朗读出来的只有「成功」这个词本身，所以请把含义写进文字。
- 没有文字的圆点渲染成一个空标记，属于装饰；它不朗读任何内容，这是有意的。如果圆点是该状态的唯一载体，请把状态写进周边文字。
- `uppercase` 只是视觉变换：文本节点对辅助技术与复制粘贴保留原始大小写。

## 相关组件

- [Tag](./tag.md)——可移除的芯片，带可选关闭按钮。
- [HkCornerBadge](./corner-badge.md)——锚定在别的元素角落上的色点或计数。
- [HkAvatar](./avatar.md)——圆形的身份标签。
