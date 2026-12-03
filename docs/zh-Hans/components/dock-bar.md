---
title: DockBar 停靠栏
icon: dock
component:
  layer: layer2
  group: scroll-layout
  order: 80
  vue: HkDockBar
  rust: DockBar
---

# DockBar 停靠栏

`HkDockBar` 是唯一的停靠容器：每一个贴着页面某条边或某个角落的浮动表面——底部居中的巡游停靠、角落的分步翻页器、浮动聊天条、铭牌药丸——都把内容挂进这个容器，页面只提供插槽。一套镶边（表面、模糊、边框、圆角）意味着没有任何停靠需要再声明自己的背景、阴影或边距。

- 活在滚动区域**内部**的停靠归滚动容器的停靠插槽管——[HkScrollContainer](./scroll-container.md) 上的 `dockTop` / `dockBottom`——不归这个组件；这个组件承载的是浮在页面或画布之上的停靠。
- 边距是一族 CSS 自定义属性，所以想要更大间距的宿主可以传 `gap`（Vue），或者在祖先上设 `--hk-dock-gap` / `--hk-dock-gap-<edge>`（两种形态都行）；JS 里从不读取任何 CSS 长度。
- 停靠里的内容是普通的标记——一排 [HkButton](./button.md)、一簇 [HkIconButton](./icon-button.md)，而动作应当浮起而不是停靠时用 [HkFab](./fab.md)。

## 导入

```tsx
import { HkDockBar, type HkDockBarAnchor, type HkDockBarSurface } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DockBar, DockBarAnchor, DockBarSurface
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 一侧是普通函数 `DockBar(DockBarProps { … })`。在 `rsx!` 里每个 prop 都可以省略；省略的 `anchor` 是 `Page`，省略的 `surface` 是 `Glass`，与 Vue 的默认值完全一致。Rust 镜像有一处已记录的差异：它不接受 `gap` prop，需要非默认间距的宿主改为在祖先包装元素上设自定义属性（见下文）。

## 锚点

`anchor` 选承载停靠的平面。两侧的罗盘一致：`page`（默认，南边）与 `bottom` 几何完全相同，`top` 是北边，`left` / `right` 是纵向边的中点，四个角落同时贴着两条边，而 `plane` 是唯一的异类——它**在文档流里**，用于已经自己掌握定位的宿主（例如固定的页脚带），只想要表面居中、并按底部边距抬起。

带锚点的形态是相对最近的定位祖先做 `position: absolute`，而锚点盒本身对指针事件透明（`pointer-events: none`），好让下方的画布保住自己的手势；内层的 `.hk-dock-bar-surface` 接住它们。请给舞台一个已定位、有尺寸的盒子——否则绝对定位的停靠会逃到页面上，落到视口边缘。

```hikari tsx
import { HkDockBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "240px", borderRadius: "12px", background: "#eef2f7" };
const corner: CSSProperties = { position: "relative", height: "220px", borderRadius: "12px", background: "#eef2f7" };

export default () => (
  <div style={{ display: "grid", gap: "16px", maxWidth: "520px" }}>
    <div style={stage}>
      <HkDockBar anchor="bottom">
        <HkButton size="sm">Board now</HkButton>
      </HkDockBar>
    </div>
    <div style={corner}>
      <HkDockBar anchor="top-left">
        <span style={{ fontSize: "12px" }}>HUD</span>
      </HkDockBar>
      <HkDockBar anchor="bottom-right">
        <span style={{ fontSize: "12px" }}>1 / 4</span>
      </HkDockBar>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:520px",
        div { style: "position:relative;height:240px;border-radius:12px;background:#eef2f7",
            DockBar { anchor: DockBarAnchor::Bottom,
                Button { size: ButtonSize::Sm, "Board now" }
            }
        }
        div { style: "position:relative;height:220px;border-radius:12px;background:#eef2f7",
            DockBar { anchor: DockBarAnchor::TopLeft,
                span { style: "font-size:12px", "HUD" }
            }
            DockBar { anchor: DockBarAnchor::BottomRight,
                span { style: "font-size:12px", "1 / 4" }
            }
        }
    }
}
```

## 表面

`surface` 是面板的饰面：`glass`（默认）是带背景模糊的半透明表面，`solid` 不透明、不模糊，专为运动中的画布准备——否则停靠下方的 WebGL 场景会每一帧都重新采样一次背景。这个取值以 `data-surface` 落在根上，样式表是两种饰面的唯一真相。

```hikari tsx
import { HkDockBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "240px", borderRadius: "12px", background: "#eef2f7" };

export default () => (
  <div style={{ display: "grid", gap: "16px", maxWidth: "480px" }}>
    <div style={stage}>
      <HkDockBar anchor="bottom" surface="glass">
        <HkButton size="sm" variant="secondary">Glass over a canvas</HkButton>
      </HkDockBar>
    </div>
    <div style={stage}>
      <HkDockBar anchor="bottom" surface="solid">
        <HkButton size="sm" variant="secondary">Solid over a video</HkButton>
      </HkDockBar>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:480px",
        div { style: "position:relative;height:240px;border-radius:12px;background:#eef2f7",
            DockBar { anchor: DockBarAnchor::Bottom, surface: DockBarSurface::Glass,
                Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Glass over a canvas" }
            }
        }
        div { style: "position:relative;height:240px;border-radius:12px;background:#eef2f7",
            DockBar { anchor: DockBarAnchor::Bottom, surface: DockBarSurface::Solid,
                Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Solid over a video" }
            }
        }
    }
}
```

## 尺寸与边距

`width`、`maxWidth`、`maxHeight` 和 `padding` 是 CSS 值字符串，作为 `--dock-width`、`--dock-max-width`、`--dock-max-height` 与 `--dock-padding` 自定义属性写到表面上；一个都不设时，表面收缩包裹它的内容。`gap` 是停靠所贴那条边的静态内缩，以内联样式写成 `--hk-dock-gap`；它按边依次走 `--hk-dock-gap-<edge>` → `--hk-dock-inset` → 基础层默认的 16px，所以不设它就只是继承了宿主的节奏。

看尺寸属性最自然的地方是 `plane` 锚点，因为此时表面是容器唯一定位的东西。Rust 镜像带同样这四个尺寸 prop、没有 `gap`，所以下面的示例把间距给了外层元素。

```hikari tsx
import { HkDockBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const plane: CSSProperties = { display: "grid", gap: "16px", maxWidth: "440px" };

export default () => (
  <div style={plane}>
    <HkDockBar anchor="plane" width="320px" padding="6px 12px">
      <HkButton size="sm">Sized surface</HkButton>
    </HkDockBar>
    <HkDockBar anchor="plane" gap="2rem" maxWidth="320px">
      <HkButton size="sm" variant="secondary">Wider gap</HkButton>
    </HkDockBar>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:440px",
        DockBar {
            anchor: DockBarAnchor::Plane,
            width: Some("320px".to_string()),
            padding: Some("6px 12px".to_string()),
            Button { size: ButtonSize::Sm, "Sized surface" }
        }
        div { style: "--hk-dock-gap: 2rem",
            DockBar {
                anchor: DockBarAnchor::Plane,
                max_width: Some("320px".to_string()),
                Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Wider gap" }
            }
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
| `anchor` | `String as PropType<HkDockBarAnchor>` | `"page"` | — |
| `surface` | `String as PropType<HkDockBarSurface>` | `"glass"` | — |
| `width` | `String` | `undefined` | — |
| `maxWidth` | `String` | `undefined` | — |
| `maxHeight` | `String` | `undefined` | — |
| `padding` | `String` | `undefined` | — |
| `gap` | `String` | `undefined` | — |

### Rust

**属性** — `DockBar`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `anchor` | `DockBarAnchor` | `DockBarAnchor::Page` | Which plane carries the dock (Vue default `page`). |
| `surface` | `DockBarSurface` | `DockBarSurface::Glass` | Surface finish: glass (blur) or solid (moving canvas). |
| `width` | `Option<String>` | `None` | CSS width of the surface (`--dock-width`); unset = shrink-wrap content. |
| `max_width` | `Option<String>` | `None` | CSS max-width of the surface (`--dock-max-width`). |
| `max_height` | `Option<String>` | `None` | CSS max-height of the surface (`--dock-max-height`; the vertical side anchors add their own viewport-aware default in the sheet). |
| `padding` | `Option<String>` | `None` | CSS padding override (`--dock-padding`; the sheet's shared chrome rhythm applies when unset). |
| `class` | `String` | `""` | Extra class appended to the root. |
| `children` | `Element` | `(empty)` | The dock's content (Vue: the default slot). |

<!-- api:end -->

## 无障碍

- 停靠在两侧都是裸 `<section>`：它没有自己的地标角色，没有 `role`，也没有 `aria-*`。`<section>` 只有在宿主为它命名时才成为 `region` 地标，所以如果它应当能从地标列表到达，就给停靠一个 `aria-label`（Vue：组件根上的普通属性；Rust：宿主包在它外面的元素上的 `aria-label`）——凭空造一个标题，会把一个另一种形态没有的名字塞进树里。
- 可交互的部分是内容而不是停靠：插槽里的按钮保留自己的名字与焦点顺序，只装一行状态文本的停靠不会增加焦点停靠点。
- 带锚点的盒子是 `pointer-events: none`，而表面是 auto，所以指针用户不会「穿透点击」到停靠下面去；键盘用户直接按文档顺序到达内容。
- 两种形态都把安全区内缩加进静态边距，所以刘海设备上的停靠会保有间距，而不是滑到系统栏底下。

## 相关组件

- [HkScrollContainer](./scroll-container.md)——通过它的 `dockTop` / `dockBottom` 插槽，掌管活在滚动区域内部的停靠。
- [Fab](./fab.md)——单个带锚点的动作，用于表面是一个按钮而不是一条栏的时候。
- [Button](./button.md)——停靠插槽最常用的内容。
- [IconButton](./icon-button.md)——停靠尾部动作簇所由构成的那种紧凑一排。
