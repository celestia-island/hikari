---
title: Avatar 头像
icon: circle-user-round
component:
  layer: layer1
  group: data-display
  order: 10
  vue: HkAvatar
  rust: Avatar
---

# Avatar 头像

`HkAvatar` 是身份标签：一块圆形、固定尺寸的表面，要么显示一张图片，要么回落到姓名的首字母。它是本库唯一的头像语法——圆形轮廓、首字母块、加载失败闩锁都在这里，所以名册、列表行与账号界面渲染同一个人的方式完全一致。凡是表示一个人或一个组织、且本身不带动作的地方，都用它。

- 头像本身就是打开菜单的触发器时，用 [HkAvatarButton](./avatar-button.md)：它组合的正是这个头像，另外加上按钮语义。
- 钉在头像角落上的计数或色点是 [HkCornerBadge](./corner-badge.md)，不是本组件的变体。
- 用来标注一行属性的短小元数据（类型、状态）用 [Badge](./badge.md) 或 [Tag](./tag.md)，而不是头像。

## 导入

```tsx
import { HkAvatar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Avatar, AvatarSize
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 一侧是普通函数 `Avatar(AvatarProps { … })`。在 `rsx!` 里每个 prop 都可以省略，省略即取默认值；组件的子节点完全不会被渲染——头像的内容只由 `src` 与 `name` 推导。

## 尺寸

三档——`sm`、`md`（默认）与 `lg`，由 `hk-avatar-{size}` 承载：分别为 32px、40px、48px 见方，首字母块的字号同步跟随。

```hikari tsx
import { HkAvatar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkAvatar size="sm" name="Ada Lovelace" />
    <HkAvatar name="Grace Hopper" />
    <HkAvatar size="lg" name="Alan Turing" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        Avatar { size: AvatarSize::Sm, name: Some("Ada Lovelace".to_string()) }
        Avatar { name: Some("Grace Hopper".to_string()) }
        Avatar { size: AvatarSize::Lg, name: Some("Alan Turing".to_string()) }
    }
}
```

## 图片与首字母回落

给了 `src` 就渲染 `<img>`，`alt` 为 `name`；没有 `src`——或者那张图片加载失败之后——就渲染姓名首字符（转大写）的 `span.hk-avatar-fallback` 块。回落取的是 JavaScript 计字法下 `name` 的第一个字符；`name` 缺失时回落到本地化的 `?` 占位符。

加载失败闩锁按 URL 记忆：404 会把坏图换成与「没有 src」分支完全相同的首字母块，而把 `src` 指向新 URL 会给图片一次全新的尝试。这正是名册不会露出浏览器破图图标的原因。Rust 一侧给什么 `src` 就渲染什么——它不持有加载状态，所以快照里显示的是图片。

```hikari tsx
import { HkAvatar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkAvatar
      src="data:image/svg+xml;utf8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22%3E%3Crect width=%2240%22 height=%2240%22 fill=%22%237c9cff%22/%3E%3C/svg%3E"
      name="Ada Lovelace"
    />
    <HkAvatar name="格蕾丝·霍珀" />
    <HkAvatar />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        Avatar { src: Some("data:image/svg+xml;utf8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22%3E%3Crect width=%2240%22 height=%2240%22 fill=%22%237c9cff%22/%3E%3C/svg%3E".to_string()), name: Some("Ada Lovelace".to_string()) }
        Avatar { name: Some("格蕾丝·霍珀".to_string()) }
        Avatar {}
    }
}
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `src` | `String` | — | — |
| `name` | `String` | — | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

### Rust

**属性** — `Avatar`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `src` | `Option<String>` | `None` | Image source; when absent the initial fallback renders. |
| `name` | `Option<String>` | `None` | User name (also the image `alt`). |
| `size` | `AvatarSize` | `AvatarSize::Md` | — |

<!-- api:end -->

## 无障碍

- 有图片时头像近似中性：`<img alt>` 为 `name`，于是人名只被朗读一次，且该块不需要额外标签。
- 没有图片时回落块就是纯文本——可访问名变成那一个首字母。当一行里区分两个人的只有首字母时，请把完整姓名放进该行自己的文本，别让首字母成为唯一被朗读的内容。
- 头像不可聚焦、没有交互语义；要把它做成触发器是 [HkAvatarButton](./avatar-button.md) 的职责，键盘相关的说明在那个页面。

## 相关组件

- [HkAvatarButton](./avatar-button.md)——同一个圆形头像，用作菜单触发器。
- [HkCornerBadge](./corner-badge.md)——钉在头像角落上的色点、计数或标签。
- [HkBadge](./badge.md)——按色调编码的小标签，用于元数据而非身份。
