---
title: HoverRevealAction 悬浮显现动作簇
icon: eye-closed
component:
  layer: layer1
  group: buttons
  order: 90
  vue: HkHoverRevealAction
  rust: HoverRevealAction
---

# HoverRevealAction 悬浮显现动作簇

`HkHoverRevealAction` 把一行的次级动作收起来，直到需要时才出现：宿主内容照常放在默认插槽里，扩展插槽——一簇内联的图标按钮——在这一行被悬停、按下或聚焦时从旁边滑出。静止时扩展区既看不见也点不到。

- 在同一个按钮表面里把主控件推开的第二个控件是 [HkSupplementInset](./supplement-inset.md)；本组件的扩展区覆盖在宿主后面的内容上。
- 始终可见的动作用普通的 [HkIconButton](./icon-button.md)。

## 导入

```tsx
import { HkHoverRevealAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // HoverRevealAction, HoverRevealPlacement, …
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## 悬停显现

默认插槽是宿主；`extension` 插槽是出现的动作簇。除非用 `as` 指定别的标签，根元素是 `span`。把指针移到行上——或者用 Tab 进入——两个动作就会从右侧滑入；指针移开后它们在短暂延迟后离开。Rust 一侧渲染的是静止画面，所以展示扩展区的示例在下面用了 `forceRevealed`。

```hikari tsx
import { HkHoverRevealAction, HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = {
  display: "flex",
  gap: "12px",
  alignItems: "center",
  padding: "8px 12px",
  border: "1px solid #e4e4e7",
  borderRadius: "6px",
  maxWidth: "420px",
};

export default () => (
  <div style={row}>
    <HkHoverRevealAction
      v-slots={{
        default: () => <span>budget-2026.tsv · 24 KB</span>,
        extension: () => (
          <>
            <HkIconButton icon="Copy" size={24} aria-label="Copy name" />
            <HkIconButton icon="Pencil" size={24} aria-label="Rename" />
          </>
        ),
      }}
    />
  </div>
);
```

## 方向

`placement` 选择扩展区从哪一边滑出：`right`（默认）、`left`、`top` 或 `bottom`。`forceRevealed` 把扩展区固定住：只要它被设置，隐藏计时器就不再运行，动作簇一旦出现就会留下。Rust 快照在渲染时应用它，四个扩展区都是展开的；Vue 预览里把指针移到某一行上可以看它的方向。Vue 一侧的 `extension` 插槽还会收到 `{ revealed }`，供动作簇需要知道自己是否在屏幕上时使用。

```hikari tsx
import { HkHoverRevealAction, HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "flex", flexDirection: "column", gap: "48px", alignItems: "flex-start" };
const row: CSSProperties = {
  display: "flex",
  gap: "12px",
  alignItems: "center",
  padding: "8px 12px",
  border: "1px solid #e4e4e7",
  borderRadius: "6px",
};
const placements = [
  { placement: "right", caption: "Expands to the right (the default)" },
  { placement: "left", caption: "Expands to the left" },
  { placement: "top", caption: "Expands upward" },
  { placement: "bottom", caption: "Expands downward" },
] as const;

export default () => (
  <div style={column}>
    {placements.map(({ placement, caption }) => (
      <div key={placement} style={row}>
        <HkHoverRevealAction
          placement={placement}
          forceRevealed
          v-slots={{
            default: () => <span>{caption}</span>,
            extension: () => <HkIconButton icon="Pencil" size={24} aria-label="Edit" />,
          }}
        />
      </div>
    ))}
  </div>
);
```

```hikari rust
let edit = || rsx! {
    IconButton { icon: Some(MdiIcon::Pencil), size: IconButtonSize::S24, aria_label: Some("Edit".to_string()) }
};
rsx! {
    div { style: "display:flex;flex-direction:column;gap:48px;align-items:flex-start",
        div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px",
            HoverRevealAction {
                force_revealed: true,
                main: rsx! { span { "Expands to the right (the default)" } },
                extension: Some(edit()),
            }
        }
        div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px",
            HoverRevealAction {
                placement: HoverRevealPlacement::Left,
                force_revealed: true,
                main: rsx! { span { "Expands to the left" } },
                extension: Some(edit()),
            }
        }
        div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px",
            HoverRevealAction {
                placement: HoverRevealPlacement::Top,
                force_revealed: true,
                main: rsx! { span { "Expands upward" } },
                extension: Some(edit()),
            }
        }
        div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px",
            HoverRevealAction {
                placement: HoverRevealPlacement::Bottom,
                force_revealed: true,
                main: rsx! { span { "Expands downward" } },
                extension: Some(edit()),
            }
        }
    }
}
```

## 时序与触屏

`hideDelay` 是指针离开后扩展区停留的时长（默认 140ms）。触屏上没有悬停：`touchRevealMode="tap"` 时任何触摸都会让它显现，并停留 `touchHideDelay`；设为 `"longpress"` 时手指必须先停满 `longPressDelay`，这样随意的轻点和滑动不会让动作闪现。

```hikari tsx
import { HkHoverRevealAction, HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = {
  display: "flex",
  gap: "12px",
  alignItems: "center",
  padding: "8px 12px",
  border: "1px solid #e4e4e7",
  borderRadius: "6px",
  maxWidth: "420px",
};

export default () => (
  <div style={row}>
    <HkHoverRevealAction
      hideDelay={400}
      touchRevealMode="longpress"
      longPressDelay={600}
      forceRevealed
      v-slots={{
        default: () => <span>Press and hold on a touch screen</span>,
        extension: () => <HkIconButton icon="Pencil" size={24} aria-label="Edit" />,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px;max-width:420px",
        HoverRevealAction {
            hide_delay: 400.0,
            touch_reveal_mode: HoverRevealTouchMode::LongPress,
            long_press_delay: 600.0,
            force_revealed: true,
            main: rsx! { span { "Press and hold on a touch screen" } },
            extension: Some(rsx! {
                IconButton { icon: Some(MdiIcon::Pencil), size: IconButtonSize::S24, aria_label: Some("Edit".to_string()) }
            }),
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
| `hideDelay` | `Number` | `140` | — |
| `touchHideDelay` | `Number` | `3000` | — |
| `touchRevealMode` | <code>String as PropType&lt;"tap" &#124; "longpress"&gt;</code> | `"tap"` | — |
| `longPressDelay` | `Number` | `500` | — |
| `as` | `String` | `"span"` | — |
| `placement` | `String as PropType<HoverRevealPlacement>` | `"right"` | — |
| `forceRevealed` | `Boolean` | `false` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `revealChange` | `boolean` |

### Rust

**属性** — `HoverRevealAction`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `hide_delay` | `f64` | `140.0` | Mouse-leave hide delay in ms (Vue default 140). |
| `touch_hide_delay` | `f64` | `3000.0` | How long a touch-revealed extension lingers after the finger lifts (Vue default 3000). |
| `touch_reveal_mode` | `HoverRevealTouchMode` | `HoverRevealTouchMode::Tap` | When a touch reveals the extension (Vue default `tap`). |
| `long_press_delay` | `f64` | `500.0` | Rest duration before a `longpress` reveal fires (Vue default 500). |
| `as_tag` | `String` | `"span".to_string()` | The host tag (Vue prop `as`, default `"span"`). |
| `placement` | `HoverRevealPlacement` | `HoverRevealPlacement::Right` | Placement side of the extension (Vue default `right`). |
| `force_revealed` | `bool` | `false` | Pin the extension open (Vue default false). |
| `main` | `Element` | `(empty)` | The main slot. |
| `extension` | `Option<Element>` | `None` | The extension slot (the revealed action cluster). |
| `on_reveal_change` | `Option<EventHandler<bool>>` | `None` | Vue's `revealChange` emit. |

<!-- api:end -->

## 说明

- `revealChange` 在每次转换时报告新状态，供需要知道动作簇何时在屏幕上的宿主使用。
- Vue 一侧的 `forceRevealed` 在它变化时生效，而不是在组件带着它挂载时：挂载即固定的那一行会在第一次悬停时显现，并从此保持展开。
- Rust 镜像把状态保存在 DOM 节点上而不是 prop 里，并且只绑定鼠标一族事件：触屏相关的参数由自行驱动导出的触摸状态机的宿主读取。
- 扩展区在显现之前是 `pointer-events: none`，所以点击永远不会落在一个看不见的动作上。

## 无障碍

- 键盘用户通过 `:focus-within` 获得扩展区：用 Tab 进入宿主时它先显现，然后焦点才移进去。
- 不要把到达某个动作的唯一途径藏在悬停之后：触屏上没有悬停，所以同样的动作也要在菜单里提供，或者保持 `touchRevealMode="tap"`。

## 相关组件

- [HkIconButton](./icon-button.md)——扩展插槽里常见的内容。
- [HkSupplementInset](./supplement-inset.md)——同一个按钮表面里的补充控件。
