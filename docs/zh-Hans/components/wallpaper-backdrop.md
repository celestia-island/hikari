---
title: WallpaperBackdrop 壁纸背景
icon: wallpaper
component:
  layer: layer3
  order: 370
  vue: HkWallpaperBackdrop
  rust: WallpaperBackdrop
---

# WallpaperBackdrop 壁纸背景

`HkWallpaperBackdrop` 是壁纸栈的**覆盖整页表面**：一层固定的、视口尺寸的图层，带 `z-index: -1`，里面再放一个艺术层——`<img>`、`<video>` 或 `<canvas>`——由壁纸状态选定。它被设计成登记在 `HkThemeDecor` 的 `backdrop` 槽位上，宿主正是这样拿到一张主题壁纸，而不必把这个组件接进每个布局。

- **根节点就是那块纯色地板**：它涂 `rgb(var(--color-background))`，这正是「纯色」一直以来的含义——页面背景露出来，而不是某个壁纸颜色。图像、视频与管线模式把各自的图层挂载在它之上。
- 页面级的一切仍然归宿主：`body { background-image }`、页面着色遮罩与 `html[data-wallpaper-art]` 都不是本组件写的。它只在自己的根上暴露 `data-hk-wallpaper-art="true"`，宿主据此给自己的遮罩设闸。
- 干别的事的装饰性主题部件是 [ThemeDecor](./theme-decor.md)；整页的品牌化状态是 [Splash](./splash.md)。

## 导入

```tsx
import {
  HkWallpaperBackdrop,
  HkThemeDecor,
  registerThemeDecor,
  type HkWallpaperBackdropMode,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::*;
use hikari_components::prelude::*; // WallpaperBackdropProps, rsx!, VNode
use hikari_components::theme::{WallpaperBackdrop, WallpaperSourceKind};
```

Rust 的 `WallpaperBackdrop` 住在 **`theme::`** 里，所以裸名字不在 crate glob 中。针对当前这棵树编译过四种写法：

| 写法 | 结果 |
| --- | --- |
| 只带 crate / prelude glob 的 `rsx! { WallpaperBackdrop { … } }` | **失败**——`E0425: cannot find function, tuple struct or tuple variant \`WallpaperBackdrop\` in this scope`（另外 `WallpaperSourceKind` 报 `E0433`） |
| `rsx! { theme::WallpaperBackdrop { … } }` | **失败**——`error: unexpected token` |
| `use hikari_components::theme::WallpaperBackdrop;` 再加裸标签 | **能编译** |
| `use hikari_components::theme::wallpaper_backdrop::{WallpaperBackdrop, WallpaperSourceKind};` 再加裸标签 | **能编译** |

主题镜像的 `*Props` 结构体在 prelude 里，所以具名导入只需要覆盖函数和它接收的枚举。

## 模式阶梯，以及它如何降级

Vue 形态从 `useWallpaper()` 推出一切；Rust 形态是**受控**的——同样的决定以 prop 的形式到来，所以这条阶梯是纯的，不必有 DOM 就能测。请求模式依次是：

1. `isSolid` → **solid**。
2. pipeline **且**有预设 id → **pipeline**。
3. video **且**媒体 url 非空 → **video**。
4. 任何非空的媒体 url → **image**。
5. 否则 → **solid**。

### 唯一的撤退

生效模式随后只施加一次撤退：一个 **pipeline** 请求在减少动效下、或挂载失败之后，降级为 **solid**——绝不是「一块空 canvas」。Vue 一侧的减少动效是组件自己的 `useMediaQuery` 订阅（而让挂载撤退，才真正停掉 `onFrame` 循环）；Rust 一侧两个闸都是 prop（`reduce_motion`、`pipeline_stood_down`）。

模式定下来之后，根节点仍然涂那块纯色地板，而闸属性 `data-hk-wallpaper-art` 在非 solid 的任何模式下都是 `"true"`，宿主的页面遮罩就是据此设闸的。

```hikari tsx
import { HkWallpaperBackdrop } from "@celestia-island/hikari";

const filler = { width: "320px", height: "180px" } as const;

export default () => (
  <div style={{ display: "grid", gap: "16px", width: "320px" }}>
    <div style={{ position: "relative", ...filler }}>
      <p style={{ margin: 0, fontSize: "12px" }}>Backdrop is a fixed layer, so this box only holds the label.</p>
    </div>
  </div>
);
```

```hikari rust
use hikari_components::theme::wallpaper_backdrop::{
    WallpaperBackdrop, WallpaperDisplaySettings, WallpaperEffect, WallpaperPosition,
    WallpaperPowerPreference, WallpaperScale, WallpaperSourceKind,
};

let display = WallpaperDisplaySettings {
    position: WallpaperPosition::Center,
    scale: WallpaperScale::Cover,
    effect: WallpaperEffect::Frosted,
    brightness: -8,
};
rsx! {
    div { style: "display:grid;gap:16px;width:480px",
        // Image: the renderer takes the img branch.
        WallpaperBackdrop {
            kind: WallpaperSourceKind::Image,
            media_url: Some("/wallpapers/island.webp".to_string()),
            display,
        }
        // Pipeline requested but stood down by the host: the solid floor
        // paints, and no canvas is left behind pretending to draw.
        WallpaperBackdrop {
            kind: WallpaperSourceKind::Pipeline,
            media_url: None,
            pipeline_preset: Some("aurora".to_string()),
            reduce_motion: false,
            pipeline_stood_down: true,
            display: WallpaperDisplaySettings::default(),
            power_preference: WallpaperPowerPreference::HighPerformance,
        }
        // Solid: the root is the whole surface.
        WallpaperBackdrop {
            kind: WallpaperSourceKind::Solid,
            media_url: None,
            pipeline_preset: None,
            reduce_motion: false,
            pipeline_stood_down: false,
            display: WallpaperDisplaySettings::default(),
            power_preference: WallpaperPowerPreference::HighPerformance,
        }
    }
}
```

上面那张 TSX 卡片的预览刻意是空的：Vue 根是 `position: fixed; inset: 0; z-index: -1`，所以在文档示例里它待在页面背后，而不是待在某个框里。这是契约，不是渲染缺陷——见下面的「挂载」。

## 显示设置、亮度与管线画布

`display` 是 `{ position, scale, effect, brightness }`。`position` 取 `left` / `center` / `right`（在输出的样式里是 `left center` 之类），`scale` 取 `cover` / `stretch` / `contain`（`stretch` 变成 `object-fit: fill`），`effect` 取 `none` / `frosted` / `acrylic`，`brightness` 是一个夹到 `[-50, 50]` 的整数。媒体层与画布都读同一个滤镜构造器，所以各分支的外观是一致的。

管线画布除了滤镜还拿到一个 transform，两个字符串都是纯移植——包括 JS 的 `toFixed` 格式化——所以 Vue 与 Rust 两个方向产出逐字节相同的样式字符串。

**[D]** Rust 的管线分支渲染的是一块**惰性 canvas**：没有 `createSurface` 握手，因为挂载驱动需要一个活的 canvas ref 与一个 WebGL2 上下文，而 Rust 渲染层并不暴露它们。宿主在带外挂载自己的驱动，并通过 `pipeline_stood_down` 汇报结果。`power_preference` 随行传给宿主自己的上下文创建。Vue 一侧干这件事的 prop 是 `createSurface`，而工厂函数缺失本身就是一次撤退。

```hikari tsx
import { HkWallpaperBackdrop, HkThemeDecor, registerThemeDecor } from "@celestia-island/hikari";

// Registering on the wildcard theme is what a host does to get the shared
// wallpaper stack; hikari does NOT put this component on the built-in floor
// (the floor cannot be configured away, and a page-covering layer must be
// the host's own decision).
registerThemeDecor({ themeId: "*", slot: "backdrop", component: HkWallpaperBackdrop });

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "360px" }}>
    <p style={{ margin: 0, fontSize: "12px" }}>
      Registered on the backdrop slot. The resolved layer is fixed to the viewport.
    </p>
    <div style={{ minHeight: "40px", borderTop: "1px solid rgb(var(--color-text) / 10%)" }}>
      <HkThemeDecor slot="backdrop" />
    </div>
  </div>
);
```

```hikari rust
use hikari_components::theme::wallpaper_backdrop::{
    WallpaperBackdrop, WallpaperDisplaySettings, WallpaperPowerPreference, WallpaperSourceKind,
};
use hikari_components::theme::theme_decor::{ThemeDecor, ThemeDecorRecord};

// The registry is the host's, on the Rust side: the same "*" / "backdrop"
// registration, as a record whose render builds the surface.
let registry = vec![ThemeDecorRecord {
    theme_id: "*".to_string(),
    slot: "backdrop".to_string(),
    builtin: false,
    declares_size: false,
    render: Callback::new(|_size: Option<String>| {
        rsx! {
            WallpaperBackdrop {
                kind: WallpaperSourceKind::Video,
                media_url: Some("/wallpapers/aurora.mp4".to_string()),
                pipeline_preset: None,
                reduce_motion: false,
                pipeline_stood_down: false,
                display: WallpaperDisplaySettings::default(),
                power_preference: WallpaperPowerPreference::LowPower,
            }
        }
    }),
}];
rsx! {
    div { style: "display:grid;gap:12px;width:360px",
        ThemeDecor {
            slot: "backdrop".to_string(),
            theme_id: "night".to_string(),
            registry,
            size: None,
        }
    }
}
```

## 挂载，以及宿主可能有的两个实例

Vue 组件把每一层都渲染在**它自己的根**里——不写 `document.body`、没有固定的全局 id、没有模块级的拆卸——所以两个实例就是两块互不相干的表面。这是对它所取代的那份消费方实现的刻意修复：那里两个布局挂载了同一个渲染器，共用一套全局 id 和一个单例管线拆卸。

不往 `body` 上追加的代价是：宿主必须把它放在**没有祖先为 `position: fixed` 建立包含块**的地方：它上方任何 `transform`、`filter` 或 `will-change` 都会悄悄把这层重新锚定。请把它放在应用树的顶部。

```hikari tsx
import { HkWallpaperBackdrop } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "8px", width: "360px" }}>
    <p style={{ margin: 0, fontSize: "12px" }}>
      Two surfaces side by side: each instance owns its own root. Because the
      root is fixed with z-index -1, both render behind this example rather
      than in it.
    </p>
    <HkWallpaperBackdrop />
    <HkWallpaperBackdrop />
  </div>
);
```

```hikari rust
use hikari_components::theme::wallpaper_backdrop::{
    WallpaperBackdrop, WallpaperDisplaySettings, WallpaperPowerPreference, WallpaperSourceKind,
};

rsx! {
    div { style: "display:grid;gap:8px;width:360px",
        WallpaperBackdrop {
            kind: WallpaperSourceKind::Solid,
            media_url: None,
            pipeline_preset: None,
            reduce_motion: false,
            pipeline_stood_down: false,
            display: WallpaperDisplaySettings::default(),
            power_preference: WallpaperPowerPreference::HighPerformance,
        }
        WallpaperBackdrop {
            kind: WallpaperSourceKind::Image,
            media_url: Some("/wallpapers/paper.webp".to_string()),
            pipeline_preset: None,
            reduce_motion: false,
            pipeline_stood_down: false,
            display: WallpaperDisplaySettings::default(),
            power_preference: WallpaperPowerPreference::HighPerformance,
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `powerPreference` | `String as PropType<WebGLPowerPreference>` | `"high-performance"` | — |
| `createSurface` | <code>Function as PropType&lt;HkWallpaperSurfaceFactory &#124; undefined&gt;</code> | `undefined` | — |

### Rust

**Props** — `WallpaperBackdrop`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `kind` | `WallpaperSourceKind` | `WallpaperSourceKind::Solid` | What the wallpaper state's source is (Vue: `isSolid` / `isPipeline` / `isVideo` from `useWallpaper()`). |
| `media_url` | `Option<String>` | `None` | The active media url (Vue: `mediaUrl`); empty = no media. |
| `pipeline_preset` | `Option<String>` | `None` | The resolved pipeline preset id (Vue: `pipelinePreset`). |
| `reduce_motion` | `bool` | `false` | The reduced-motion verdict (Vue: its own `useMediaQuery` subscription — see the header delta). |
| `pipeline_stood_down` | `bool` | `false` | The pipeline branch could not start (no WebGL2 / no driver / driver declined — the host reports the failed attach). |
| `display` | `WallpaperDisplaySettings` | `Default::default()` | The active wallpaper's display settings (Vue: `displaySettings`). |
| `power_preference` | `WallpaperPowerPreference` | `WallpaperPowerPreference::HighPerformance` | WebGL context attribute for the pipeline canvas (Vue default `"high-performance"`; consumed by the host's driver attach). |

<!-- api:end -->

## 无障碍

- 根在每种模式下、在两边都带 `aria-hidden="true"`，`<img>` 层还附带 `alt=""`：背景是装饰，从不被播报。
- 背景里没有任何东西可聚焦或可操作，所以它不增加 Tab 停靠点，也不增加指针目标。视频层带 `muted`、`autoplay`、`playsinline` 与 `disablepictureinpicture`，这正是浏览器能自动播放它的前提。
- 减少动效那道闸是真实的，宿主在写 prop 时必须尊重它：一个在 `prefers-reduced-motion` 用户下把 `reduce_motion` 留在 `false` 默认值的 Rust 宿主，造出的正是契约说绝不能存在的那层动画。
- 因为这一层在页面背后，损坏或加载失败的媒体源是看不见的，而不是看起来坏掉：纯色地板总在那里兜底。

## 相关组件

- [ThemeDecor](./theme-decor.md)——本组件应当登记在上面的那个槽位解析器，也是主题唯一决定「背景是什么」的地方。
