---
title: Fab 悬浮操作按钮
icon: plus
component:
  layer: layer1
  group: buttons
  order: 40
  vue: HkFab
  rust: Fab
---

# Fab 悬浮操作按钮

`HkFab` 是悬浮操作按钮：一个圆形、带锚点的触发器，承载一个界面上唯一的主动作，可选地带一组有文字的小动作速拨菜单，从它扇形展开。它完全由 CSS 定位——`positioning` 与 `corner` 选择最近的定位祖先（或视口）的一个角，`offsetX` / `offsetY` 微调内缩距离。

- 页面平常的动作属于它的工具栏或底栏，用 [Button](./button.md)；悬浮按钮只留给从界面任何位置都该够得着的那一个动作。
- 行内的纯图标动作用 [HkIconButton](./icon-button.md)，它不锚定，也没有速拨菜单。

## 导入

```tsx
import { HkFab, type HFabAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Fab, FabSize, FabCorner, FabAction, …
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## 尺寸与变体

三档尺寸——`sm`、`md`（默认）、`lg`——和两种墨色：`glass`（默认的半透明表面）与 `primary`（主色填充）。下面每一个舞台都是一个定位盒子，所以悬浮按钮锚定在舞台里而不是页面上。

```hikari tsx
import { HkFab } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px" };
const stage: CSSProperties = {
  position: "relative",
  height: "180px",
  flex: "1 1 0",
  minWidth: "140px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};

export default () => (
  <div style={row}>
    <div style={stage}>
      <HkFab icon="Plus" aria-label="Add" size="sm" />
    </div>
    <div style={stage}>
      <HkFab icon="Plus" aria-label="Add" />
    </div>
    <div style={stage}>
      <HkFab icon="Plus" aria-label="Add" size="lg" />
    </div>
    <div style={stage}>
      <HkFab icon="Plus" aria-label="Add" variant="primary" />
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px",
        div { style: "position:relative;height:180px;flex:1 1 0;min-width:140px;border:1px dashed #a1a1aa;border-radius:8px",
            Fab { icon: Some(MdiIcon::Plus), aria_label: "Add".to_string(), size: FabSize::Sm }
        }
        div { style: "position:relative;height:180px;flex:1 1 0;min-width:140px;border:1px dashed #a1a1aa;border-radius:8px",
            Fab { icon: Some(MdiIcon::Plus), aria_label: "Add".to_string() }
        }
        div { style: "position:relative;height:180px;flex:1 1 0;min-width:140px;border:1px dashed #a1a1aa;border-radius:8px",
            Fab { icon: Some(MdiIcon::Plus), aria_label: "Add".to_string(), size: FabSize::Lg }
        }
        div { style: "position:relative;height:180px;flex:1 1 0;min-width:140px;border:1px dashed #a1a1aa;border-radius:8px",
            Fab { icon: Some(MdiIcon::Plus), aria_label: "Add".to_string(), variant: FabVariant::Primary }
        }
    }
}
```

## 角落与偏移

`corner` 取 `bottom-right`（默认）、`bottom-left`、`top-right`、`top-left` 之一；`offsetX`、`offsetY` 是加到该角内缩距离上的 CSS 长度。`positioning="fixed"` 时锚点是视口而不是祖先——应用级的悬浮按钮通常这样选；这里没有演示，因为它会跑出舞台。

```hikari tsx
import { HkFab } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  height: "220px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};

export default () => (
  <div style={stage}>
    <HkFab icon="Plus" aria-label="Add" corner="bottom-left" />
    <HkFab icon="Pencil" aria-label="Compose" corner="top-right" offsetX="24px" offsetY="24px" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:220px;border:1px dashed #a1a1aa;border-radius:8px",
        Fab { icon: Some(MdiIcon::Plus), aria_label: "Add".to_string(), corner: FabCorner::BottomLeft }
        Fab {
            icon: Some(MdiIcon::Pencil),
            aria_label: "Compose".to_string(),
            corner: FabCorner::TopRight,
            offset_x: Some("24px".to_string()),
            offset_y: Some("24px".to_string()),
        }
    }
}
```

## 速拨菜单

有 `actions` 时主按钮会切换一个速拨菜单：每个动作是一个带图标和可见文字的小按钮，`expandDirection` 决定它们向哪边展开（默认 `up`）。按下主按钮先触发 `click`，再带着请求的打开状态触发 `toggle`；按下某个动作会执行它的 `onClick` 并收起菜单。Escape 与外部按下也会收起它。Vue 示例里按下按钮就会展开菜单。

Rust 镜像自己不保存状态：`open` 是一个 prop，由宿主根据 `on_open_change` 翻转，所以下面的快照里菜单是展开的。

```hikari tsx
import { HkFab, type HFabAction } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const actions: HFabAction[] = [
  { key: "doc", label: "New document", icon: "FileText" },
  { key: "upload", label: "Upload", icon: "Upload" },
];
const stage: CSSProperties = {
  position: "relative",
  height: "220px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};

export default () => (
  <div style={stage}>
    <HkFab icon="Plus" aria-label="Create" actions={actions} corner="bottom-right" expandDirection="up" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:220px;border:1px dashed #a1a1aa;border-radius:8px",
        Fab {
            icon: Some(MdiIcon::Plus),
            aria_label: "Create".to_string(),
            corner: FabCorner::BottomRight,
            expand_direction: FabExpandDirection::Up,
            open: true,
            actions: Some(vec![
                FabAction {
                    key: "doc".to_string(),
                    label: Some("New document".to_string()),
                    icon: Some(MdiIcon::FileEdit),
                    ..Default::default()
                },
                FabAction {
                    key: "upload".to_string(),
                    label: Some("Upload".to_string()),
                    icon: Some(MdiIcon::Upload),
                    ..Default::default()
                },
            ]),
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
| `icon` | `String` | `""` | — |
| `ariaLabel` | `String` | `""` | — |
| `positioning` | `String as PropType<FabPositioning>` | `"absolute"` | — |
| `corner` | `String as PropType<FabCorner>` | `"bottom-right"` | — |
| `offsetX` | `String` | `undefined` | — |
| `offsetY` | `String` | `undefined` | — |
| `size` | `String as PropType<FabSize>` | `"md"` | — |
| `variant` | `String as PropType<FabVariant>` | `"glass"` | — |
| `disabled` | `Boolean` | `false` | — |
| `actions` | `Array as PropType<HFabAction[]>` | `undefined` | — |
| `expandDirection` | `String as PropType<FabExpandDirection>` | `"up"` | — |
| `layer` | `String as PropType<FabLayer>` | `"host"` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `click` | `MouseEvent` |
| `toggle` | `boolean` |

### Rust

**属性** — `Fab`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `icon` | `Option<MdiIcon>` | `None` | The main glyph (Vue: a registry name string; the Rust primitive is typed). |
| `aria_label` | `String` | `""` | Accessible label for the main button (Vue: `ariaLabel`). |
| `positioning` | `FabPositioning` | `FabPositioning::Absolute` | — |
| `corner` | `FabCorner` | `FabCorner::BottomRight` | — |
| `offset_x` | `Option<String>` | `None` | `--hk-fab-offset-x` override (Vue: `offsetX`). |
| `offset_y` | `Option<String>` | `None` | `--hk-fab-offset-y` override (Vue: `offsetY`). |
| `size` | `FabSize` | `FabSize::Md` | — |
| `variant` | `FabVariant` | `FabVariant::Glass` | — |
| `disabled` | `bool` | `false` | — |
| `actions` | `Option<Vec<FabAction>>` | `None` | Speed-dial entries; empty = a plain round icon button. |
| `expand_direction` | `FabExpandDirection` | `FabExpandDirection::Up` | — |
| `open` | `bool` | `false` | The dial's open flag (Vue owns this internally; the mirror is controlled — see the header delta). |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | Fired on a main-button press (before any toggle request). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the requested open state (main press with actions, or an action press closing the dial). |
| `on_action` | `Option<EventHandler<String>>` | `None` | Fired for an activated speed-dial entry (with the entry key). |

<!-- api:end -->

## 注意事项

- `layer="top"` 通过浮层把悬浮按钮抬到所有窗口之上，这样即使有模态框或抽屉打开，速拨菜单也够得着；此时角落与偏移由浮层掌管。Rust 一侧没有这个浮层，它在树内渲染。
- 一定要传 `aria-label`：主按钮只有图标。存在速拨菜单时它还发布 `aria-expanded`。
- 小动作只在菜单展开时才能用键盘到达，每一个由它的 `label` 命名（没有 label 时用 `key`）。

## 相关组件

- [Button](./button.md)——放在工具栏或底栏里的动作。
- [HkIconButton](./icon-button.md)——行内的纯图标动作。
- [HkAddTile](./add-tile.md)——内容区的虚线「添加」入口，用于列表而不是页面。
