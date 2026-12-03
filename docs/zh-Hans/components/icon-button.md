---
title: IconButton 图标按钮
icon: mouse-pointer
component:
  layer: layer1
  group: buttons
  order: 20
  vue: HkIconButton
  rust: IconButton
---

# IconButton 图标按钮

`HkIconButton` 是界面装饰行通用的方形纯图标触发器：工具栏、页头、列表行、对话框头部。它有从 16px 到 40px 的六档方形尺寸和五种墨色，还可以自带一个状态圆点。

- 几个相关联的图标按钮作为一个控件工作——视图切换、开关集合、紧凑工具栏——应当放进 [HkIconButtonGroup](./icon-button-group.md)，它会补上提示文字和共享的轨道。
- 只有图标的文字按钮也会收缩成同样的方块；如果文字以后可能回来，仍然用 [Button](./button.md)。

## 导入

```tsx
import { HkIconButton } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // IconButton, IconButtonVariant, IconButtonSize
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## 变体

变体即墨色：`ghost`（默认）只画图标，`primary`、`secondary`、`danger`、`success` 填充方块。图标按钮必须有无障碍名称——传入 `aria-label`。

```hikari tsx
import { HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkIconButton icon="Plus" aria-label="Add" />
    <HkIconButton icon="Plus" variant="primary" aria-label="Add" />
    <HkIconButton icon="Plus" variant="secondary" aria-label="Add" />
    <HkIconButton icon="Plus" variant="danger" aria-label="Remove" />
    <HkIconButton icon="Plus" variant="success" aria-label="Approve" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        IconButton { icon: Some(MdiIcon::Plus), aria_label: Some("Add".to_string()) }
        IconButton { icon: Some(MdiIcon::Plus), variant: IconButtonVariant::Primary, aria_label: Some("Add".to_string()) }
        IconButton { icon: Some(MdiIcon::Plus), variant: IconButtonVariant::Secondary, aria_label: Some("Add".to_string()) }
        IconButton { icon: Some(MdiIcon::Plus), variant: IconButtonVariant::Danger, aria_label: Some("Remove".to_string()) }
        IconButton { icon: Some(MdiIcon::Plus), variant: IconButtonVariant::Success, aria_label: Some("Approve".to_string()) }
    }
}
```

## 尺寸

六档像素尺寸：16、24、28、32（默认）、36、40。28px 这一步与页头装饰一致；图标随方块一起放大。Vue 一侧的 `icon` 是图标注册表里的名字（lucide 的导出名，如 `"Search"`）；Rust 一侧是类型化的 `MdiIcon`。

```hikari tsx
import { HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkIconButton icon="Search" size={16} aria-label="Search" />
    <HkIconButton icon="Search" size={24} aria-label="Search" />
    <HkIconButton icon="Search" size={28} aria-label="Search" />
    <HkIconButton icon="Search" size={32} aria-label="Search" />
    <HkIconButton icon="Search" size={36} aria-label="Search" />
    <HkIconButton icon="Search" size={40} aria-label="Search" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        IconButton { icon: Some(MdiIcon::Magnify), size: IconButtonSize::S16, aria_label: Some("Search".to_string()) }
        IconButton { icon: Some(MdiIcon::Magnify), size: IconButtonSize::S24, aria_label: Some("Search".to_string()) }
        IconButton { icon: Some(MdiIcon::Magnify), size: IconButtonSize::S28, aria_label: Some("Search".to_string()) }
        IconButton { icon: Some(MdiIcon::Magnify), size: IconButtonSize::S32, aria_label: Some("Search".to_string()) }
        IconButton { icon: Some(MdiIcon::Magnify), size: IconButtonSize::S36, aria_label: Some("Search".to_string()) }
        IconButton { icon: Some(MdiIcon::Magnify), size: IconButtonSize::S40, aria_label: Some("Search".to_string()) }
    }
}
```

## 状态圆点与禁用

`dot` 在按钮自己的方块内、右下角画一个小状态标记；`dotVariant` 选它的色调。除非用 `dotLabel` 给出名称，否则这个圆点只是装饰。原生的 `title` 会在悬停时加一个工具提示——它不是无障碍名称，所以是对 `aria-label` 的补充而不是替代。Rust 一侧 `title` 是显式的 prop；Vue 一侧组件声明的 prop 里没有它，所以 TSX 示例没有用它。

```hikari tsx
import { HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkIconButton icon="Bell" aria-label="Notifications" dot dotLabel="3 unread" />
    <HkIconButton icon="Bell" aria-label="Alerts" dot dotVariant="error" />
    <HkIconButton icon="Pencil" aria-label="Rename" disabled />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        IconButton {
            icon: Some(MdiIcon::Bell),
            aria_label: Some("Notifications".to_string()),
            dot: true,
            dot_label: Some("3 unread".to_string()),
        }
        IconButton {
            icon: Some(MdiIcon::Bell),
            aria_label: Some("Alerts".to_string()),
            dot: true,
            dot_variant: IconButtonDotVariant::Error,
        }
        IconButton { icon: Some(MdiIcon::Pencil), aria_label: Some("Rename".to_string()), disabled: true }
    }
}
```

## 自带图标

默认插槽优先于 `icon` prop，所以任何可渲染的图标都能放进这个方块——自定义 SVG、图片组件、另一套图标。

```hikari tsx
import { HkIcon, HkIconButton } from "@celestia-island/hikari";

export default () => (
  <HkIconButton aria-label="Information">
    <HkIcon name="Info" size={20} />
  </HkIconButton>
);
```

```hikari rust
rsx! {
    IconButton {
        aria_label: Some("Information".to_string()),
        children: rsx! { Icon { icon: MdiIcon::Information, size: 20 } },
    }
}
```

## 交互

`click` 携带原生的 `MouseEvent`。这个示例是一个静音开关：图标、墨色和无障碍名称都跟随同一份状态。

```hikari tsx
import { ref } from "vue";
import { HkIconButton } from "@celestia-island/hikari";

export default () => {
  const muted = ref(false);
  return (
    <HkIconButton
      icon={muted.value ? "VolumeX" : "Volume2"}
      variant={muted.value ? "primary" : "ghost"}
      aria-label={muted.value ? "Unmute" : "Mute"}
      onClick={() => {
        muted.value = !muted.value;
      }}
    />
  );
};
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `icon` | `String` | `""` | — |
| `variant` | <code>String as PropType&lt;"ghost" &#124; "primary" &#124; "secondary" &#124; "danger" &#124; "success"&gt;</code> | `"ghost"` | — |
| `size` | <code>Number as PropType&lt;16 &#124; 24 &#124; 28 &#124; 32 &#124; 36 &#124; 40&gt;</code> | `32` | — |
| `disabled` | `Boolean` | `false` | — |
| `dot` | `Boolean` | `false` | — |
| `dotVariant` | `String as PropType<CornerBadgeVariant>` | `"success"` | — |
| `dotLabel` | `String` | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**属性** — `IconButton`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `icon` | `Option<MdiIcon>` | `None` | The glyph (Rust: a typed MDI icon — Vue passes a name string through `HIcon`). |
| `variant` | `IconButtonVariant` | `IconButtonVariant::Ghost` | Ink (`hk-icon-button-{variant}`). |
| `size` | `IconButtonSize` | `IconButtonSize::S32` | Box step (`hk-icon-button-{size}`). |
| `disabled` | `bool` | `false` | Native `disabled`. |
| `dot` | `bool` | `false` | Button-owned status dot (`.hk-icon-button-dot`), laid out INSIDE the button's own box so the mark and the control read as one silhouette. |
| `dot_variant` | `IconButtonDotVariant` | `IconButtonDotVariant::Success` | Tone of the status dot. |
| `dot_label` | `Option<String>` | `None` | Accessible name for the dot. |
| `aria_label` | `Option<String>` | `None` | Accessible name for the button itself (Vue: `attrs['aria-label']`). |
| `title` | `Option<String>` | `None` | Native `title` (Vue: `attrs.title`). |
| `aria_expanded` | `Option<bool>` | `None` | Disclosure state (Vue: `attrs['aria-expanded']`). |
| `aria_describedby` | `Option<String>` | `None` | id of the element describing this button (Vue: `attrs['aria-describedby']`). |
| `icon_slot` | `Option<Element>` | `None` | Named `icon` slot: wins over the default slot and the `icon` prop (Vue: `slots.icon`). |
| `children` | `Element` | `(empty)` | Default slot: a natural `<HIconButton><Icon/></HIconButton>` composition. |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | Click handler (Vue: the `click` emit). |
| `class` | `String` | `""` | Extra class appended after the size/variant classes. |
| `style` | `String` | `""` | Host `style` attribute; omitted when empty. |
| `button_type` | `Option<String>` | `None` | `type` attribute passthrough. |
| `autofocus` | `bool` | `false` | Autofocus attribute (Vue: attrs passthrough). |

<!-- api:end -->

## 无障碍

- 一定要传 `aria-label`：图标本身不构成名称，`title` 工具提示也不算无障碍名称。
- 按钮是真正的 `<button>`，默认 `type="button"`，所以不会意外提交外层表单。
- 状态圆点默认是 `aria-hidden` 的装饰，除非 `dotLabel` 给它名称；在这个标签里说明圆点所代表的状态。
- `aria-expanded`、`aria-describedby` 等属性会透传到 button 元素；Rust 一侧它们是显式的 prop。

## 相关组件

- [HkIconButtonGroup](./icon-button-group.md)——图标按钮组成的选择器或操作条。
- [Button](./button.md)——同一家族的文字按钮。
- [HkHoverRevealAction](./hover-reveal-action.md)——把一行的图标按钮藏到悬停之后。
