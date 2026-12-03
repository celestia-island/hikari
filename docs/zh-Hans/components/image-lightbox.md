---
title: ImageLightbox 图片灯箱
icon: expand
component:
  layer: layer2
  group: dialogs
  order: 70
  vue: HkImageLightbox
  rust: ImageLightbox
---

# ImageLightbox 图片灯箱

`HkImageLightbox` 是单张图片的沉浸式全屏查看器——缩略图「点击放大」背后的那个表面。它是一个完全由标准部件搭成的「特殊 modal」：[Modal](./modal.md) 框架，以 `closable: false` 打开，在铺满窗口的舞台上承载一个图片查看器，外加一个浮动的关闭芯片。

- 当用户要看的就是图片本身时用它：越过布局缩放、在一张截图上来回平移。如果是整个应用通用而非某一项专有的图片，[Modal](./modal.md) 是更明确的宿主——它说得出这张图为什么在这里。
- 里面的查看器管镜头；本页只讲框架、它的控件和它的关闭契约。
- Rust 的 `ImageLightbox` 是同一个框架的组件形态，**就地**渲染——快照静态地画出打开状态，而镜头是一个受控的 `viewer` 属性结构体，不是内部状态。

## 导入

```tsx
import { HkImageLightbox } from "@celestia-island/hikari";
```
```rust
use hikari_components::*;          // ImageLightbox
use hikari_components::prelude::*; // ImageLightboxProps, ImageViewerProps, rsx!, VNode, EventHandler
```

Rust 形态是普通函数 `ImageLightbox(ImageLightboxProps { … })`。在 `rsx!` 里每个 prop 都可以省略；`open` 默认 `false`，关闭的灯箱什么都不渲染。

## 打开状态与两条关闭路径

`modelValue` 是 Vue（Rust 里是 `open`）唯一的状态。✕ 芯片带着 `false` 发出 `update:modelValue`；别的什么都不发。与 [Modal](./modal.md) 不同，这个框架以 `closable={false}` 打开，所以遮罩和框架自己的 Escape 处理器都是惰性的——在图片周围暗区的一次误触不会把查看器扔出去。

Vue 与之配套的是一个 `window` 级 `keydown` 监听器，只要 `modelValue` 为真就装着，关闭与卸载时移除。它在行动前读 `event.defaultPrevented`，所以已经消费掉 Escape 的嵌套控件保留它——与 [Modal](./modal.md) 记录的优先级规则相同。

**[D]** Rust 形态根本没有页面级监听器：平台层只暴露元素作用域的监听器，也没有卸载钩子来撤回一个 window 级监听器。因此 `on_close` 只承载 ✕，Rust 宿主得在自己的表面上处理 Escape 关闭。

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";

export default () => (
  <HkImageLightbox
    modelValue
    src="/media/screenshot-wide.svg"
    alt="Settings panel with the theme picker open"
    onUpdate:modelValue={() => {}}
  />
);
```
```hikari rust
rsx! {
    ImageLightbox {
        open: true,
        src: "/media/screenshot-wide.svg".to_string(),
        alt: "Settings panel with the theme picker open".to_string(),
    }
}
```

两张卡片都静态地画出打开的框架：快照从不执行关闭路径，所以 ✕ 芯片在那里只是画出来。TSX 卡片在快照渲染时没有东西响应按压——把 `onUpdate:modelValue` 接到 `ref` 上（见交互示例），芯片与 Escape 就都能关掉它。

## 框架：宽度、沉浸式布局与关闭芯片

框架是 [Modal](./modal.md)，带 `contentClass="hk-image-lightbox"`（Rust：`content_class`）、`width="min(96vw, 80rem)"`、没有标题行，且 `surfaceTitle` 设为本地化的「Image viewer」——无标题栏的表面仍然需要一个无障碍名称。样式表把 modal 的内容区链路压成纯 flex，好让舞台铺满窗口，舞台类 `hk-image-lightbox-stage` 承载查看器与关闭芯片。

芯片同时带两套类名：共享的 `.hk-window-close` 控件，以及灯箱自己的定位 / 墨色类 `hk-image-lightbox-close`。它的墨色来自 [IconButton](./icon-button.md)（32px，ghost）；字形是 16px 的 `close`。那个（不存在的）头部里没有 ✕，因为 modal 不可关闭。

**[D]** Rust 形态没有 `class` 接缝：沉浸式控件类必须挂在 modal 框架上，而 Vue 也是硬编码的，所以重新样式化只能走样式表自己的变量或嵌套的 `viewer` prop，永远不能走宿主类名。

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";

export default () => (
  <HkImageLightbox
    modelValue
    src="/media/chart-quarterly.svg"
    alt="Quarterly revenue by region"
    onUpdate:modelValue={() => {}}
  />
);
```
```hikari rust
rsx! {
    ImageLightbox {
        open: true,
        src: "/media/chart-quarterly.svg".to_string(),
        alt: "Quarterly revenue by region".to_string(),
    }
}
```

两张卡片里的框架完全相同——一块全屏暗色舞台，图片被适配其中，关闭芯片浮在顶部行尾角落附近。镜头在里面做什么是下一节的事。

## 框架之下的查看器，以及镜头归谁

Vue 硬编码 `<HImageViewer src alt />`，让查看器自己拥有镜头：缩放、平移与加载状态都活在它内部。Rust 镜像做不到这一点——这个版本里的组件没有实例级状态——所以 `ImageViewerProps` 以**受控 prop** 的形式传递。`ImageLightboxProps.viewer` 携带镜头（`scale`、偏移、拖拽标志）、加载标志与手势透传；灯箱在挂载查看器时把自己的 `src` / `alt` 注进去覆盖，所以即使嵌套结构体里还留着过时的路径，灯箱仍是唯一的图片来源。

这也意味着镜像无法自己重新加载图片：`viewer.loading` 默认 `true`（Vue 的预加载状态），想让转圈消失的宿主写 `viewer: ImageViewerProps { loading: false, ..Default::default() }`。快照展示 prop 所描述的状态——上面第一张卡片是预加载，下面那张是已加载、已缩放的图片。

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Open viewer</button>
    <HkImageLightbox
      modelValue={open.value}
      src="/media/floor-plan.svg"
      alt="Floor plan of the second storey"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    />
  </div>
);
```
```hikari rust
rsx! {
    ImageLightbox {
        open: true,
        src: "/media/floor-plan.svg".to_string(),
        alt: "Floor plan of the second storey".to_string(),
        viewer: ImageViewerProps {
            loading: false,
            ..Default::default()
        },
    }
}
```

TSX 卡片打开一个真的查看器（按「Open viewer」，然后用 ✕ 或 Escape 关闭）；它的查看器自己加载图片并拥有缩放。Rust 卡片声明同一个框架的已加载状态，并把镜头留在静止适配位置——查看器自己的 prop 表面（镜头、偏移、加载标志）记录在 `packages/components/src/display/image_viewer.rs`。

## 交互

交互示例把打开标志放在 `ref` 里；`update:modelValue` 是组件唯一对外的通道，所以始终由宿主决定图片在不在屏上。这张卡片的 Rust 一侧就是上面的声明式形态：快照不跑任何处理器。

```hikari tsx
import { HkImageLightbox } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const open = ref(false);
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { open.value = true; }}>Enlarge</button>
    <span>Click the ✕ or press Escape to return.</span>
    <HkImageLightbox
      modelValue={open.value}
      src="/media/poster.svg"
      alt="Launch poster"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `alt` | `String` | `""` | — |
| `modelValue` | `Boolean` | — | ✓ |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `boolean` |

### Rust

**属性** — `ImageLightbox`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `src` | `String` | `""` | Image URL (Vue: `src`, required there; empty string = unset). |
| `alt` | `String` | `""` | Alternate text (Vue default `""`). |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `viewer` | `ImageViewerProps` | `Default::default()` | The bundled viewer's props (camera, load flags, gesture pass-throughs). |
| `on_close` | `Option<EventHandler<()>>` | `None` | The user asked to close (✕). |

<!-- api:end -->

## 无障碍

- 框架是 `role="dialog"` 加 `aria-modal="true"`，它的 `aria-label` 是本地化的「Image viewer」（Vue 里是 `surfaceTitle`，Rust 里是同一个字符串）——灯箱没有可见标题，所以那个标签是唯一的名称。
- 关闭芯片是一个真按钮，`aria-label` 为「Close」（本地化）。它是框架内唯一键盘可达的动词；[IconButton](./icon-button.md) 给它焦点环。
- 遮罩从构造上就是惰性的：`closable={false}` 时它不是关闭路径，所以在图片周围的一次指针点击，对键盘用户和指针用户都一样是空操作。
- Tab 焦点在打开时移进框架、关闭时还给打开者——那是 [Modal](./modal.md) 的焦点陷阱，不是本组件自己的代码。在 Rust 里没有陷阱、没有焦点管理：宿主放置焦点并恢复它。
- `alt` 在 Vue 里是必填，在 Rust 里默认 `""`。传一句视力正常的读者会从图里得到的话；空 `alt` 只对纯装饰图片才是对的——而从缩略图直接打开的灯箱，通常可以复用缩略图自己的 alt 文本。

## 相关组件

- [Modal](./modal.md)——本表面所建立的框架，带焦点陷阱与 z 分带。
- [Image](./image.md)——行内图片，也是查看器自身 prop 的入口。
- [IconButton](./icon-button.md)——关闭芯片的控件与墨色。
- [Drawer](./drawer.md)——查看器不该盖满页面时，停靠在边缘的替代方案。
