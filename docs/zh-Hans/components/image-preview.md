---
title: ImagePreview 图片预览
icon: images
component:
  layer: layer2
  group: fields
  order: 130
  vue: HkImagePreview
  rust: ImagePreview
---

# ImagePreview 图片预览

`HkImagePreview` 是内建三种状态的缩略图块：图片加载时是微光加转圈的占位，加载完成后是图片本身，加载失败时是带一个 Retry 按钮的坏图面板。开启 `zoomable`（默认开启）时，这个图块是一个打开全尺寸视图的按钮，而整块只有在像素真正显示出来之后才带上放大的交互提示。

- 任何缩略图可能失败的场合都可以用它——远程 URL、用户上传、主题壁纸——好让一张坏图退化成一块诚实的面板，而不是一个空盒子。
- 对于只是布局一部分的图片（头像、标志），用 [HkImage](./image.md)；对于画廊之上的全窗口查看器，用 [HkImageLightbox](./image-lightbox.md)。
- Vue 把自带的光箱打包进图块；Rust 镜像则只上报这次请求——见下面的 `[D]` 注记。

## 导入

```tsx
import { HkImagePreview, type ImagePreviewObjectFit } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ImagePreview, ImagePreviewStatus, ImagePreviewObjectFit
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 形态是普通函数 `ImagePreview(ImagePreviewProps { … })`。在 `rsx!` 里每个 prop 都可以省略；这里的 `src` 与 `alt` 都默认为空字符串，因为 Rust 的 props 必须能不带参数构造（Vue 声明 `src` 为必填）。

`[D]` 状态在 Rust 里是受控的。Vue 把 `status` 和重试次数 `attempt` 保存在 ref 里；tairitsu 0.5.22 没有逐实例的组件状态，所以镜像把 `status: ImagePreviewStatus` 作为 prop 接收，通过 `on_load` / `on_error` 上报图片自身的 `load` / `error` 事件，并由宿主来翻转它。

## 加载中、已加载与错误

初始状态是 `loading`：`<img>` 已经挂载但标了 `.is-pending`（变淡），叠层在样式表画的骨架上显示小转圈。收到 `load` 时图块进入 `loaded`——pending 类被去掉，并且在 `zoomable` 开启时图块变成带 `tabindex="0"` 的 `role="button"`。收到 `error` 时 `<img>` 会被整个从树里移除，所以重试不可能变成重放那个坏元素：坏图字形、本地化的“Couldn't load image”文案和一个 ghost 样式的 Retry 按钮取代它，而 `error` 事件每次失败触发一次。

`ratio` 是塑造图块的 CSS `aspect-ratio` 值（默认 `16 / 9`），`objectFit` 是 `cover`（默认）或 `contain`。`src` 变化会把状态重置为 `loading`；`zoomable` 为 false 的图块永远不会变成按钮，也永远不会打开任何东西。

```hikari tsx
import { HkImagePreview } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "12px", maxWidth: "560px" };

export default () => (
  <div style={row}>
    <HkImagePreview
      src="https://picsum.photos/seed/atlas/640/360"
      alt="Atlas cover"
      ratio="16 / 9"
      onError={() => {}}
      onOpen={() => {}}
    />
    <HkImagePreview
      src="https://picsum.photos/seed/atlas/640/360"
      alt="Contained, not zoomable"
      ratio="1 / 1"
      objectFit="contain"
      zoomable={false}
    />
    <HkImagePreview src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt="One transparent pixel" ratio="4 / 3" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;grid-template-columns:repeat(3,1fr);gap:12px;max-width:560px",
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "Atlas cover".to_string(),
            status: ImagePreviewStatus::Loaded,
        }
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "Contained, not zoomable".to_string(),
            ratio: "1 / 1".to_string(),
            object_fit: ImagePreviewObjectFit::Contain,
            zoomable: false,
            status: ImagePreviewStatus::Loaded,
        }
        ImagePreview {
            src: String::new(),
            alt: "Broken source".to_string(),
            ratio: "4 / 3".to_string(),
            status: ImagePreviewStatus::Error,
        }
    }
}
```

Rust 卡片是用你传入的 props 画出来的：前两块是 `Loaded`（第一块同时还是按钮，第二块不是），第三块是 `Error`，显示重试面板，完全没有 `<img>`。渲染期间不取任何数据、不运行任何处理器——正是这一点让快照可确定。

## 重试，以及重载通道

在 Vue 里，Retry 把状态重置为 `loading` 并递增一个内部的 `attempt` 计数器；`<img>` 以 `src` 加上该计数器为键，所以它会被销毁并重新创建，从而让浏览器重新请求这个 URL，而不是重放缓存里的失败。这个细节很重要：在一次瞬时网络失败之后重试之所以有效，只是因为那个元素是新的。

`[D]` tairitsu 没有键控的子节点 diff 来强制那次重建，所以镜像把 `attempt` 作为 prop 接收，并给 URL 追加一个 `hk-retry` 查询参数——同样是「真的再取一次」的意图，而且能在 DOM 里看见。不透明 URL（`data:`、`blob:`、一个裸 `#` 片段）无法携带查询参数，会被原样保留，所以 data URL 没法通过这条通道重试。`on_retry` 上报这次按下；由宿主递增 `attempt` 并把 `status` 设回 `loading`。

```hikari rust
rsx! {
    div { style: "display:grid;grid-template-columns:repeat(2,1fr);gap:12px;max-width:420px",
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "First attempt".to_string(),
            status: ImagePreviewStatus::Loaded,
            attempt: 0,
        }
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "Retried".to_string(),
            status: ImagePreviewStatus::Error,
            attempt: 2,
        }
    }
}
```

第二块显示的是错误面板，而它*本会*请求的 URL 是 `src` 加上 `&hk-retry=2`——错误状态会隐藏 `<img>`，所以这个参数只有在宿主把 `status` 翻转回去之后才看得见。`ratio` 作为原始 CSS 值传入，空值则完全省略 style 属性（Vue 对 `aspect-ratio: ""` 不渲染任何声明）。

## 交互

点击一块已加载且可缩放的图块会打开 Vue 自带的光箱并发出 `open`；Enter 与 Space 从键盘做同样的事，两者都先调用 `preventDefault`。下面的卡片把缩放状态保存在父组件里，好让这个 emit 看得见：图块本身只是发出请求。

```hikari tsx
import { HkImagePreview } from "@celestia-island/hikari";
import { ref } from "vue";

const opened = ref(0);

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "420px" }}>
    <HkImagePreview
      src="https://picsum.photos/seed/atlas/640/360"
      alt="Atlas cover"
      ratio="16 / 9"
      onOpen={() => { opened.value += 1; }}
      onError={() => {}}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>Opened {opened.value} time(s) — click the tile, or focus it and press Enter.</p>
  </div>
);
```

`[D]` Rust 的图块不挂载光箱：镜像无法拥有 Vue 存在图块旁边的那个 `lightboxOpen` 状态。两条受保护的路径（点击与 Enter/Space，各自以 `zoomable && status == Loaded` 为门）都通过 `on_open` 上报，由你的宿主挂载带自己 `open` 的 [HkImageLightbox](./image-lightbox.md)。图块自身的装饰——光标、`role`、`tabindex`、`aria-label`、焦点环——保持不变。

## 无障碍

- 图块只有在真的能被放大之后才变成按钮：`role="button"`、`tabindex="0"` 以及来自 i18n 键 `hikari::imagePreview.enlarge`（“View larger”）的可访问名，会在 `loaded` 状态且 `zoomable` 开启时出现，否则缺席。Rust 镜像用同一个判定发出它们，所以 `zoomable: false` 的图块不会留下角色、Tab 停靠点或名称。
- Enter 与 Space 在图块上被显式处理，两者都在打开之前 `preventDefault`，所以浏览器不会在 Space 时同时滚动页面。
- `alt` 是图片的替代文本，必须是真正有意义的——图块的名称是“View larger”标签，但里面的 `<img>` 仍然带着 `alt` 供辅助技术使用。空的 `alt` 会让图片变成装饰性的，只剩按钮名称。
- 状态变化是看得见的，不是被念出来的：转圈和错误面板都不带 `aria-live`，所以一次失败的加载只有在用户已经探索这个图块时才会被播报。当失败确实重要时，请自己播报它（一个轻提示或一行状态）。
- Retry 是图块里真正的按钮——图块显示错误状态后就能用 Tab 到达，而此时图块本身已经不再是按钮。

## 相关组件

- [HkImage](./image.md)——朴素的图片元素，用于没有加载或错误装饰要负责的场合。
- [HkImageLightbox](./image-lightbox.md)——Rust 图块把 `on_open` 交出去的那个全尺寸查看器。
- [HkFileField](./file-field.md)——挑选图片所展示的那个文件的字段。
- [HkSkeleton](./skeleton.md)——加载状态背后的占位原语。
- [HkSpinner](./spinner.md)——加载叠层绘制的小指示器。
- [HkSliderField](./slider-field.md)——字段族里的实时行，用于预览图就坐在可编辑值旁边的时候。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `alt` | `String` | `""` | — |
| `ratio` | `String` | `"16 / 9"` | — |
| `zoomable` | `Boolean` | `true` | — |
| `objectFit` | `String as PropType<ImagePreviewObjectFit>` | `"cover"` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `open` | — |
| `error` | — |

### Rust

**属性** — `ImagePreview`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `src` | `String` | `""` | Image URL (Vue: `src`, required there; empty string = unset). |
| `alt` | `String` | `""` | Alternate text (Vue default `""`). |
| `ratio` | `String` | `IMAGE_PREVIEW_DEFAULT_RATIO.to_string()` | CSS aspect-ratio value shaping the tile (Vue default `"16 / 9"`). |
| `zoomable` | `bool` | `true` | Click / Enter / Space open the enlarge affordance (Vue default true). |
| `object_fit` | `ImagePreviewObjectFit` | `ImagePreviewObjectFit::Cover` | `object-fit` for the thumbnail (Vue default `cover`). |
| `status` | `ImagePreviewStatus` | `ImagePreviewStatus::Loading` | Load state (Vue's internal `status` ref; controlled here). |
| `attempt` | `u32` | `0` | Retry counter (&#91;D&#93; reload channel): 0 requests `src` verbatim, later values append a `hk-retry` query parameter. |
| `class` | `String` | `""` | Host class appended after the `.hk-image-preview*` family. |
| `on_load` | `Option<EventHandler<()>>` | `None` | The image finished loading (the host flips `status` to loaded). |
| `on_error` | `Option<EventHandler<()>>` | `None` | The image failed (the host flips `status` to error). |
| `on_retry` | `Option<EventHandler<()>>` | `None` | Retry pressed (the host resets `status` and bumps `attempt`). |
| `on_open` | `Option<EventHandler<()>>` | `None` | The tile asked to enlarge (Vue's `open` emit; the host mounts the lightbox — see the header's &#91;D&#93;). |

<!-- api:end -->
- [HkFilePickerField](./file-picker-field.md)——字段族里的姊妹页，同样带两侧表面的字段。
- [HkFileBrowserDialog](./file-browser-dialog.md)——字段族里的姊妹页，同样带两侧表面的字段。

