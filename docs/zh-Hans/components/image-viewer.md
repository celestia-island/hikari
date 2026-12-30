---
title: 图片查看器
icon: scan-eye
component:
  layer: layer3
  group: media-viewer
  order: 630
  vue: HkImageViewer
  rust: ImageViewer
---

# ImageViewer 图片查看器

- 总览与缩放条是 [Minimap](./minimap.md)，图片一加载完就挂在画布下面——视图处于适应（fit）状态时总览地图也在，缩放条上有隐藏按钮，折叠后的卡片缩成一个小地图按钮；
- 相机模型本身（适应、缩放下限、平移夹取、光标）是两侧共享的契约，Rust 镜像把它导出为纯函数；
- [HkImageLightbox](./image-lightbox.md) 以整窗场景承载这个查看器，而 [HkImagePreview](./image-preview.md) 是打开它的那张缩略块。

- 当像素本身是重点、而容器比图片小时用它：一张截图、一份扫描件、一张示意图、一张需要细看的照片。
- 对于只是属于版面的图片，`<img>` 就是正确的元素；查看器靠缩放与平移挣它的存在理由。
- 启动一个查看器是要花机体成本的：测量、手势、一张小地图。缩略图网格不该每个格子挂一个。

## 导入

```tsx
import { HkImageViewer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ImageViewer, image_viewer_fit_scale, image_viewer_center_pan
use hikari_components::prelude::*; // ImageViewerProps, rsx!, VNode
```

Vue 侧 `src` 必填，`alt` 默认为 `""`。Rust 形态是一个普通函数 `ImageViewer(ImageViewerProps { … })`，并且——与大多数镜像不同——它把整套相机当作 props 收下，因为它不持有任何状态。

## 相机：适应、缩放与平移

`fit = min(1, cw / iw, ch / ih)`——绝不放大小图——既是静止时的缩放，也是缩放下限；`MAX_ZOOM`（8）是上限。平移被夹取成：比视口更大的已绘制图像永远不会露出空档（它只能在 `viewport - drawn` 与 `0` 之间移动），而放得下的则居中。静止状态就是这个居中的适应态，初始的适应/居中定位从不动画：变换滑行一直保持解除状态，直到每次由加载驱动的定位都已落定。

Vue 自己的手势：滚轮围绕光标缩放，双击在适应与 `min(MAX_ZOOM, fit * 3)` 之间跳转，拖动平移，双指触摸捏合围绕中点缩放。它们写的都是同样那三个相机数字。

```hikari tsx
import { HkImageViewer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "520px" };

export default () => (
  <div style={column}>
    <div style={{ width: "520px", height: "320px" }}>
      <HkImageViewer src="https://example.com/screenshot.png" alt="Build dashboard" />
    </div>
    <div style={{ width: "260px", height: "160px" }}>
      <HkImageViewer src="https://example.com/scan.png" alt="Scanned page" />
    </div>
  </div>
);
```

```hikari rust
let fit = image_viewer_fit_scale(1600.0, 900.0, 520.0, 320.0, 0);
rsx! {
    div { style: "display:grid;gap:24px;width:520px",
        ImageViewer {
            src: "https://example.com/screenshot.png".to_string(),
            alt: "Build dashboard".to_string(),
            content_width: 1600.0,
            content_height: 900.0,
            viewport_width: 520.0,
            viewport_height: 320.0,
            loading: false,
            style: "width:520px;height:320px".to_string(),
        }
        ImageViewer {
            src: "https://example.com/scan.png".to_string(),
            alt: "Scanned page".to_string(),
            content_width: 1600.0,
            content_height: 900.0,
            viewport_width: 260.0,
            viewport_height: 160.0,
            loading: false,
            style: "width:260px;height:160px".to_string(),
        }
    }
}
```

`[D]` 镜像把相机当作 props 收下，因为它不持有状态：`scale` 是 `Option<f64>`，`None`（默认值）表示"Vue 的静止相机"——也就是适应缩放——而 `Some(zoom)` 是显式请求，在渲染时夹到 `[fit, 8]`。`loading` 是 Vue 的 `loaded` **取反**，因为 Rust prop 无法把默认值设成 `true` 而不在首帧上说谎：`loading: true`（默认值）就是 Vue 的初始状态。视口与内容盒子也是 props——Vue 量的是 `clientWidth` 与 `naturalWidth`，组件在那个宿主里做不了——任一侧为零意味着"未知"，那就回退到 `fit = 1` 与不夹取的平移。

## 加载、光标与旋转

`<img>` 立即挂载，并带着 `.is-loading` 直到它自己的 `load` 触发；期间有一个转圈覆盖在它上面。图像区域的内联光标是推导出来的，不是手写的：适应时为 `zoom-in`，缩放后为 `grab`，拖动中为 `grabbing`。`alt` 文本被原样转发，所以放在画廊里的查看器能给每一帧各自的描述。

```hikari tsx
import { HkImageViewer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "400px", height: "300px" };

export default () => (
  <div style={frame}>
    <HkImageViewer src="https://example.com/diagram.svg" alt="Deployment topology" />
  </div>
);
```

```hikari rust
let fit = image_viewer_fit_scale(2400.0, 1200.0, 400.0, 300.0, 0);
let zoomed = image_viewer_clamp_scale(fit * 2.0, fit);
let (pan_x, pan_y) = image_viewer_clamp_pan(
    2400.0 * zoomed,
    1200.0 * zoomed,
    400.0,
    300.0,
    0.0,
    0.0,
);
rsx! {
    ImageViewer {
        src: "https://example.com/diagram.svg".to_string(),
        alt: "Deployment topology".to_string(),
        content_width: 2400.0,
        content_height: 1200.0,
        viewport_width: 400.0,
        viewport_height: 300.0,
        scale: Some(zoomed),
        offset_x: pan_x,
        offset_y: pan_y,
        loading: false,
        style: "width:400px;height:300px".to_string(),
    }
}
```

Rust 这一对按 `setZoom` + `clampPan` 的方式计算相机，所以这一帧显示的是锚定在夹取后角上的 2× 视图，而不是任意偏移。`rotation_turns` 是 Rust 侧的扩展：`0`（默认值）产出的变换字符串与 Vue 逐字节相同，而非零的四分之一圈会旋转已绘制图像**以及**随之的适应/平移盒子，这正是带 EXIF 标记的照片或方向切换所需要的东西。Vue 没有旋转 prop。

## 宿主控件与小地图

在 Vue 里，图片一加载完，查看器就把 [Minimap](./minimap.md) 渲染在画布下方，并把相机与内容边界喂给它。整场会话里卡片都保持完整——适应态下总览地图也在，此时虚线视口矩形只是盖住整张缩略图而已（用户指示 2026-12-30，取代此前适应态退成仅工具栏的形态：用户要的是导航器常驻，而不是默认折叠）——而且它是 `collapsible` 的：缩放条的行内末端席位把它隐藏，折叠态就是把它唤回来的小地图按钮。查看器传给小地图的是 `overpan={0}`：图片导航器从不需要图片之外的空间——平移被夹在图片之内，视口矩形离不开它——而没有历史上那半个内容的过度平移，缩略图会填满 200×110 的卡片，而不是只占四分之一。

Rust 镜像自己并不组合小地图——那条接线是 Vue 的，而且它用实时测量去读容器，无状态组件做不到——所以它改为暴露一个 `controls` 插槽：宿主想挂什么导航器就挂在同一位置。宿主需要的相机数学是导出的——`image_viewer_wheel_scale`、`image_viewer_anchor_pan`、`image_viewer_double_click_target`、`image_viewer_transform`——所以宿主可以实现手势并把数字交回来。

```hikari tsx
import { HkImageViewer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px", height: "360px" };

export default () => (
  <div style={frame}>
    <HkImageViewer src="https://example.com/blueprint.png" alt="Floor plan" />
  </div>
);
```

```hikari rust
rsx! {
    ImageViewer {
        src: "https://example.com/blueprint.png".to_string(),
        alt: "Floor plan".to_string(),
        content_width: 1920.0,
        content_height: 1080.0,
        viewport_width: 520.0,
        viewport_height: 360.0,
        loading: false,
        style: "width:520px;height:360px".to_string(),
        controls: Some(rsx! {
            Minimap {
                zoom_percent: 100.0,
                toolbar_only: true,
                show_reset: true,
            }
        }),
    }
}
```

Rust 这一对把 **[Minimap](./minimap.md)** 镜像挂进 `controls` 插槽——那是确实有 Rust 孪生的唯一导航器——这正是宿主复现 Vue 组合方式时会做的事。`[D]` 指针处理有一处值得知道的差别：镜像绑定真正的 `pointerdown` / `pointermove` / `pointerup` / `pointercancel` 链并转发带类型的事件，但在画布**之外**松开在那里没有 `pointerup`（组件侧没有捕获），于是它从第一个报告 `buttons == 0` 的 `pointermove` 里恢复——而且只在宿主保持 `dragging: true` 期间，正是这条契约让那种恢复成为可能。

**快照限制。** Rust 围栏渲染的是交给它的静止相机：`<img>` 带着它的变换与光标出现，`loading: false` 之后转圈消失，而快照里任何手势处理函数都不会运行。

## 覆盖层：在图像空间里作画

`overlay` 槽是宿主**用图片自身的像素坐标**作画的地方——选区手柄、笔画、标记——不必重新实现相机。它的包装层骑着与 `<img>` **同一条**变换（同一个计算出来的字符串：同样的平移、缩放与已武装的滑动），所以槽里画的一切都跟着它所标注的像素穿过每一个手势。槽收到 `{ width, height, zoom }`：自然尺寸是坐标系，`zoom` 是相机缩放——把界面元素按 `1 / zoom` 定尺寸，手柄和笔画在屏幕上就保持恒定。

```hikari tsx
import { HkImageViewer, type HkImageViewerOverlaySlotProps } from "@celestia-island/hikari";

// A frame drawn around a region of interest, in image pixels.
export default () => (
  <HkImageViewer src="https://example.com/scan.png" alt="Scanned page">
    {{ overlay: ({ width, height }: HkImageViewerOverlaySlotProps) => (
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%" style="display: block">
        <rect x={120} y={80} width={300} height={200} fill="none" stroke="#e11d48" stroke-width={4} />
      </svg>
    ) }}
  </HkImageViewer>
);
```

指针契约：包装层**对指针透明**。未绘制区域上的指针落到图片上，照旧平移；槽内容用 `pointer-events: auto` 选入，而落在选入内容上的指针**从不平移查看器、也从不被它捕获**（除非内容把区域交还回去——见下文）——那个手势归消费者——同时滚轮缩放、双击缩放与双指捏合在任何位置都照常可用（正在描画的消费者会看到第二个 `pointerdown`，可自行取消笔画）。覆盖层只在图片加载完成后挂载（没有尺寸的坐标系无从谈起），并在 `src` 变化时随之下卸，直到新图片解析完成。

 包装层在**捕获阶段**跟踪选入的指针，所以消费者可以在自己的内容上停止传播——被吞掉的 `pointerup` 不会留下幽灵手指——而消费者自己获取并释放的捕获归它自己：查看器从不 retire 它没有捕获的指针。槽在每次相机渲染时被重新调用（每个平移 / 缩放帧都传入新的 props），所以请把绘制状态放在子组件或槽之外，不要放在槽闭包里；取消笔画的消费者要监听的第二个 `pointerdown` 从查看器容器及以上都可见，手指落在消费者自己的元素上时该元素也可见；不在事件路径上的元素（没被命中的槽内容）看不到。

选入的内容也可以把一块区域**交还**给查看器：带 `data-hk-viewer-pan` 的元素（或直到包装层为止的某个祖先）。落在那里的指针会平移并被捕获，与落在图片上一模一样——手会抓住它——同时消费者仍然看得到冒泡的按压（可以借它取消选中）。包装层戴着图片自己的光标（适应态 `zoom-in`、缩放后 `grab`、平移中 `grabbing`），所以让光标继承的槽内容读起来就是同一块表面；[ImageAnnotator](./image-annotator.md) 的 `select` 工具就是这样标出自己的空白区。

`[D]` 覆盖层仅 Vue 有：Rust 镜像尚无对应的槽——镜像的 `controls` 面是小地图的席位，不是绘图层。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `alt` | `String` | `""` | — |

### Rust

**属性** — `ImageViewer`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `src` | `String` | `""` | Image URL (Vue: `src`, required there; Rust props must be `Default`-constructible, so an empty string is the "unset" value). |
| `alt` | `String` | `""` | Alternate text (Vue default `""`). |
| `scale` | `Option<f64>` | `None` | Camera zoom (Vue's `zoom`). |
| `offset_x` | `f64` | `0.0` | Camera pan X in container px (Vue's `panX`), clamped at render time. |
| `offset_y` | `f64` | `0.0` | Camera pan Y in container px (Vue's `panY`), clamped at render time. |
| `rotation_turns` | `u8` | `0` | Quarter turns of host-side rotation (&#91;D&#93; extension; `0` = Vue). |
| `loading` | `bool` | `true` | Vue's `!loaded`: render the spinner, fade the image in and report "not zoomed" while the load is pending. |
| `animatable` | `bool` | `false` | Vue's `.is-animatable`: arm the transform glide (see the header &#91;D&#93;). |
| `dragging` | `bool` | `false` | Vue's `dragging` flag. |
| `content_width` | `f64` | `0.0` | Natural image width in px (Vue: `naturalWidth`). |
| `content_height` | `f64` | `0.0` | Natural image height in px (Vue: `naturalHeight`). |
| `viewport_width` | `f64` | `0.0` | Container width in px (Vue: `clientWidth`). |
| `viewport_height` | `f64` | `0.0` | Container height in px (Vue: `clientHeight`). |
| `class` | `String` | `""` | Host class appended after `hk-image-viewer`. |
| `style` | `String` | `""` | Host style attribute (Vue attribute fallthrough; omitted when empty). |
| `controls` | `Option<Element>` | `None` | Host control surface (&#91;D&#93; stand-in for Vue's `HkMinimap`), rendered inside the canvas once the load has settled. |
| `on_load` | `Option<EventHandler<()>>` | `None` | The image finished loading (Vue's `load` handler) — the host flips `loading` from here. |
| `on_error` | `Option<EventHandler<()>>` | `None` | The image failed (Vue surfaces no error UI; see the header). |
| `on_wheel` | `Option<EventHandler<WheelEvent>>` | `None` | Wheel pass-through (Vue: `passive:false` + `preventDefault` + zoom). |
| `on_pointer_down` | `Option<EventHandler<PointerEvent>>` | `None` | Pointerdown pass-through (Vue: registers the pointer + captures it). |
| `on_pointer_move` | `Option<EventHandler<PointerEvent>>` | `None` | Pointermove pass-through (Vue: panned / pinch frames). |
| `on_pointer_up` | `Option<EventHandler<PointerEvent>>` | `None` | Pointerup pass-through (Vue: retires the pointer). |
| `on_pointer_cancel` | `Option<EventHandler<PointerEvent>>` | `None` | Pointercancel pass-through (Vue: retires the pointer). |
| `on_lost_pointer_capture` | `Option<EventHandler<PointerEvent>>` | `None` | Capture-loss pass-through. |
| `on_double_click` | `Option<EventHandler<MouseEvent>>` | `None` | Double-click pass-through (Vue: `setZoom` to `image_viewer_double_click_target`, anchored at the pointer). |

<!-- api:end -->

## 无障碍

- `<img>` 原样携带 `alt`，所以查看器的无障碍内容恰好就是宿主写下的描述——空的 `alt` 让它变成装饰性，这在已经在别处点明该图片的灯箱内部是正确选择。
- 画布不可获焦，手势由指针驱动：键盘用户无法平移或缩放它。小地图的按钮（[Minimap](./minimap.md)）是键盘可达的缩放路径，而需要键盘平移的宿主必须自己加控件。
- 加载转圈没有文本标签；图片在还没有像素时被宣告出来，就是诚实的状态，而错误也没有被渲染成单独的界面——`error` 处理函数上报失败，由宿主决定显示什么。
- 推导出的光标只是视觉可供性——它永远不会成为任何东西的无障碍名称——所以手势不会改变读屏读到的东西。
- 缩放以视觉方式表达，也在小地图的百分比读数里表达；画布本身没有 `aria-valuenow`，所以读屏用户是从导航器的标签得知缩放级别，而不是从图片本身。

## 相关组件

- [Minimap](./minimap.md) — 这个查看器挂在画布下方的总览与缩放条，也是 Rust 宿主可以自己插槽的唯一导航器。
