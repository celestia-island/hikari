---
title: CornerBadge 角标
icon: badge-plus
component:
  layer: layer1
  group: data-display
  order: 60
  vue: HkCornerBadge
  rust: CornerBadge
---

# CornerBadge 角标

`HkCornerBadge` 是锚定标记：一个色点、一个带 `N+` 上限的通知计数，或一小段自定义文字，落在默认插槽内容的一个角上——或者落在它旁边。各宿主手搓过的「触发器上的徽标」都收敛到了它；它默认是装饰性的：只把锚点已经表达的状态可视化，只有给了 `label` 它才会朗读任何内容。

- 插槽是**锚点**，从来不是标签文字。把标签文本塞进插槽会让每个被锚定子元素自己的文字漏进徽标，那正是本组件要终结的 bug。
- 独立、处在内容流里的状态胶囊用 [Badge](./badge.md)；可移除的实体芯片用 [Tag](./tag.md)。

## 导入

```tsx
import { HkCornerBadge } from "@celestia-island/hikari";
```

```rust
use hikari_components::theme::CornerBadge;  // not in the crate root, see the note below
use hikari_components::prelude::*;          // rsx!, VNode
```

Rust 镜像位于 `hikari_components::theme` 下——本页的组件在 crate 的 theme 模块里，不在 crate 根，所以 `use hikari_components::*;` 不会把 `CornerBadge` 带入作用域，必须从它所在的模块导入这个名字。`CornerBadgeVariant` 与 `CornerBadgePlacement` 两个枚举也从同一个模块一起引入；每个示例都重复这条导入，因为示例是各自独立编译的。

`rsx!` 的组件块只认标识符、不认路径：`theme::CornerBadge { … }` 解析不了。导入必须写成 `rsx!` 之前的块级 `use`——正如示例所示。

Rust 一侧是普通函数 `CornerBadge(CornerBadgeProps { … })`。在 `rsx!` 里每个 prop 都可以省略，组件的子节点是锚点。

## 计数、上限与自定义文字

`count` 渲染数字。`0` 会隐藏标记，除非给了 `showZero`——这是通知语义——超过 `max` 的计数渲染为 `{max}+`；正好等于 `max` 则渲染原数。没有计数时，`text` 就是标签；空字符串会隐藏标记。计数形式优先于 `text`。

标记本身在没给 `label` 时是 `aria-hidden` 的，所以这里的计数只是一种视觉主张：在宿主为它命名之前，它不朗读任何内容。

```hikari tsx
import { HkCornerBadge } from "@celestia-island/hikari";
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "32px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkCornerBadge count={3}>
      <HkBadge variant="primary">Inbox</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge count={128} max={99} label="128 unread messages">
      <HkBadge variant="primary">Unread</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge text="beta" variant="info">
      <HkBadge>Release</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge count={0}>
      <HkBadge>Zero</HkBadge>
    </HkCornerBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::{CornerBadge, CornerBadgePlacement, CornerBadgeVariant, CornerBadgeProps};
rsx! {
    div { style: "display:flex;gap:32px;align-items:center",
        CornerBadge { count: Some(3),
            Badge { variant: BadgeVariant::Primary, "Inbox" }
        }
        CornerBadge { count: Some(128), max: Some(99),
            Badge { variant: BadgeVariant::Primary, "Unread" }
        }
        CornerBadge { text: Some("beta".to_string()), variant: CornerBadgeVariant::Info,
            Badge { "Release" }
        }
        CornerBadge { count: Some(0),
            Badge { "Zero" }
        }
    }
}
```

## 色点

`dot` 渲染裸点形式——那种红绿灯式的标记——完全不带文字。只要设了 `dot` 它就会显示，即使文字解析把计数隐藏了也一样，此时标记保持色点自己的几何。

```hikari tsx
import { HkCornerBadge } from "@celestia-island/hikari";
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "32px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkCornerBadge dot variant="success">
      <HkBadge>Online</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge dot variant="error" label="Degraded">
      <HkBadge>Degraded</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge dot>
      <HkBadge>Idle</HkBadge>
    </HkCornerBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::{CornerBadge, CornerBadgePlacement, CornerBadgeVariant, CornerBadgeProps};
rsx! {
    div { style: "display:flex;gap:32px;align-items:center",
        CornerBadge { dot: true, variant: CornerBadgeVariant::Success,
            Badge { "Online" }
        }
        CornerBadge { dot: true, variant: CornerBadgeVariant::Error, label: Some("Degraded".to_string()),
            Badge { "Degraded" }
        }
        CornerBadge { dot: true,
            Badge { "Idle" }
        }
    }
}
```

## 位置与偏移

六种位置分成两族。`top-right`、`top-left`、`bottom-right`（默认）与 `bottom-left` **盖在**锚点上：标记以角为中心，一半越过边缘。`right` 与 `left` 把标记放进外层容器的流里、紧挨锚点并纵向居中，于是锚点自身的盒与文字永远不会被盖住——这是按钮组与标签页触发器的默认用法。

`offset` 是额外让出的像素数。在角上它把标记从角上推开；在侧边它加进共用间距里。`0`——默认值——表示「就压在角上」，此时完全不写自定义属性。

```hikari tsx
import { HkCornerBadge } from "@celestia-island/hikari";
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "32px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkCornerBadge count={2} placement="top-right">
      <HkBadge>Sessions</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge count={2} placement="bottom-left" offset={4}>
      <HkBadge>Sessions</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge count={2} placement="right">
      <HkBadge>Filters</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge text="5h" placement="left">
      <HkBadge>Range</HkBadge>
    </HkCornerBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::{CornerBadge, CornerBadgePlacement, CornerBadgeVariant, CornerBadgeProps};
rsx! {
    div { style: "display:flex;gap:32px;align-items:center",
        CornerBadge { count: Some(2), placement: CornerBadgePlacement::TopRight,
            Badge { "Sessions" }
        }
        CornerBadge { count: Some(2), placement: CornerBadgePlacement::BottomLeft, offset: 4,
            Badge { "Sessions" }
        }
        CornerBadge { count: Some(2), placement: CornerBadgePlacement::Right,
            Badge { "Filters" }
        }
        CornerBadge { text: Some("5h".to_string()), placement: CornerBadgePlacement::Left,
            Badge { "Range" }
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
| `variant` | `String as PropType<CornerBadgeVariant>` | `"primary"` | — |
| `dot` | `Boolean` | `false` | — |
| `count` | `Number` | `undefined` | — |
| `max` | `Number` | `undefined` | — |
| `showZero` | `Boolean` | `false` | — |
| `text` | `String` | `undefined` | — |
| `placement` | `String as PropType<CornerBadgePlacement>` | `"bottom-right"` | — |
| `offset` | `Number` | `0` | — |
| `label` | `String` | `undefined` | — |

### Rust

**属性** — `CornerBadge`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `variant` | `CornerBadgeVariant` | `CornerBadgeVariant::Primary` | — |
| `dot` | `bool` | `false` | Bare dot form (the green/red/traffic light) — renders no text. |
| `count` | `Option<i64>` | `None` | Count form: the number, or `{max}+` past `max`, hidden at `0` unless `show_zero`. |
| `max` | `Option<i64>` | `None` | — |
| `show_zero` | `bool` | `false` | — |
| `text` | `Option<String>` | `None` | Custom label text (the pill form). |
| `placement` | `CornerBadgePlacement` | `CornerBadgePlacement::BottomRight` | Where the mark hangs (Vue: `placement`; the three corner families overlay, `Right`/`Left` sit beside the anchor). |
| `offset` | `i64` | `0` | Extra clearance in px. |
| `label` | `Option<String>` | `None` | Accessible name; without it the mark is decorative (`aria-hidden`). |
| `children` | `Element` | `(empty)` | The anchored child (Vue: the default slot). |

<!-- api:end -->

## 无障碍

- 不给 `label` 时标记是 `aria-hidden="true"` 的装饰：它被完全跳过，这在锚点已经表达了同一件事时是正确的。当计数没有别的地方可以朗读时，请给 `label`——此时标记会变成带该 `aria-label` 的 `role="img"`，那是计数通向屏幕阅读器的唯一路径。
- 标记设了 `pointer-events: none` 且不可聚焦，所以它永远不会从锚点那里抢走点击或 Tab 停靠点。
- 侧边位置（`right` / `left`）在文档顺序里排在锚点之后；样式表在 `left` 时把它挪到锚点之前，却不改动 DOM，所以请让标签自身就说得通。
- 标签应当读起来是一个完整短语——「128 条未读消息」而不是「128」，后者只会被朗读成一个没有主语的光秃数字。

## 相关组件

- [Badge](./badge.md)——独立的按色调编码标签，用于内容流而不是某个锚点的角落。
- [Tag](./tag.md)——可移除的实体芯片。
- [HkAvatar](./avatar.md)——通常承载这个标记的圆形身份标签。
