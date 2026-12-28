---
title: 缩放工具栏
icon: zoom-in
component:
  layer: layer3
  group: media-viewer
  order: 180
  vue: HkZoomToolbar
  rust: ZoomToolbar
---

# ZoomToolbar

`HkZoomToolbar` 是浮在图片或场景查看器之上的缩放簇：一个缩小按钮、一处百分比读数、一个放大按钮，以及——只在视图离开其静止状态时才有——一个重置按钮。它通过 prop 反映查看器状态，通过事件转发意图；它自己不做任何缩放。

- 当查看器已经掌握缩放级别、只是需要用户点击的那层外观时用它；组件两侧都无状态，所以相机留在该在的地方。
- Rust 镜像是 `ZoomToolbar`，与本组件一一对应（同样的类、同样的三个意图、同样的渲染闸门），也是更旧的 [ZoomControls](./zoom-controls.md)（两半镜像，`HkZoomControls` / `ZoomControls`）的预期替代品——后者自带信号、自带 `--hi-*` token 族和另一套类名家族。
- 自带平移与缩放功能的完整相机表面是 [NodeCanvas](./node-canvas.md)；工具栏是你挂在其上的那层外观。

## 导入

Vue 里组件只以 `Hk*` 名导出。Rust 里镜像是普通函数 `ZoomToolbar(ZoomToolbarProps { … })`；在 `rsx!` 里元素写法是 `ZoomToolbar { … }`，每个 prop 都可以省略。

```tsx
import { HkZoomToolbar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ZoomToolbar
use hikari_components::prelude::*; // ZoomToolbarProps, rsx!, VNode
```

## 比例、百分比与渲染闸门

`zoom` 是**比例**，不是百分比：`1` 就是 100%，标签是 `Math.round(zoom * 100)` 后面拼一个 `%`。当视图既未缩放、又无法再缩小时，组件什么都不渲染：

if (!isZoomed && !canZoomOut) return null;

这道闸门正是工具栏可以无条件挂在查看器之上的全部理由：静止时——适宽，或已经缩到最小——没有什么可撤销的，于是外观消失，图片占满整个表面。

```text
if (!isZoomed && !canZoomOut) return null;
```

```hikari tsx
import { HkZoomToolbar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "96px", background: "#111418", borderRadius: "8px" };

export default () => (
  <div style={frame}>
    <HkZoomToolbar zoom={1.5} canZoomIn={true} canZoomOut={true} isZoomed={true} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:96px;background:#111418;border-radius:8px",
        ZoomToolbar {
            zoom: 1.5,
            can_zoom_in: true,
            can_zoom_out: true,
            is_zoomed: true,
        }
    }
}
```

## 三个按钮、它们的护栏与重置闸门

按钮按样式表里的顺序：

| 槽位 | 字形 | 类 | 何时 `disabled` |

| --- | --- | --- | --- |

| 缩小 | 14px 的 lucide `zoom-out` | `hk-zoom-btn` | `!canZoomOut` |

| 读数 | — | `hk-zoom-label` | （不是控件） |

| 放大 | 14px 的 lucide `zoom-in` | `hk-zoom-btn` | `!canZoomIn` |

| 重置 | 14px 的 lucide `rotate-ccw` | `hk-zoom-btn hk-zoom-reset-btn` | 从不——它要么渲染，要么不存在 |

`isZoomed` 身兼两职：它既是上面那道组件闸门的一半，**也**是重置按钮自己的渲染闸门。两个步进按钮只要簇在就始终存在；它们是禁用而不是移除，所以簇保持宽度，用户看到的是「到了上限」，而不是看着一个按钮凭空消失。重置按钮用一条 inline-start 边框与步进按钮隔开，这就是为什么「缩小 → 读数 → 放大 → 重置」的顺序是固定的，而不是一种样式偏好。

```hikari tsx
import { HkZoomToolbar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = {
  position: "relative",
  height: "128px",
  background: "#111418",
  borderRadius: "8px",
  display: "grid",
  gap: "8px",
  alignContent: "start",
};

export default () => (
  <div style={frame}>
    <HkZoomToolbar zoom={4} canZoomIn={false} canZoomOut={true} isZoomed={true} />
    <HkZoomToolbar zoom={0.25} canZoomIn={true} canZoomOut={false} isZoomed={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:128px;background:#111418;border-radius:8px;display:grid;gap:8px;align-content:start",
        ZoomToolbar {
            zoom: 4.0,
            can_zoom_in: false,
            can_zoom_out: true,
            is_zoomed: true,
        }
        ZoomToolbar {
            zoom: 0.25,
            can_zoom_in: true,
            can_zoom_out: false,
            is_zoomed: false,
        }
    }
}
```

## 标签取整与非有限值情形

Vue 用 `Math.round(zoom * 100)` 取整，它是朝 +∞ 方向**向上**取半：`1.005` 读作 `101%`，`0.995` 读作 `100%`，`-0.004` 读作 `0%`——JavaScript 从不打印 `-0`。Rust 镜像用自己实现的 `js_round` 而不是 `f64::round` 来复现这一点（后者把半数推离零，在恰好 `x.5` 处会产生分歧），并补上了一个 Vue 无解的情形：非有限的 `zoom`（一次失败的相机计算带来的 `NaN`）在镜像里解析为 `0`，而 JavaScript 会打印 `NaN%`。其余每个值都逐字节一致地渲染。

镜像也为三个 `aria-label` 携带同样的 i18n 键（`components.hk.zoomToolbar.zoomOut` / `.zoomIn` / `.reset`，以英文字面量为回退）；Vue 读的是 `hikari::zoomToolbar.*`，回退词相同，所以英文 DOM 在两侧一致。

```hikari rust
rsx! {
    div { style: "position:relative;height:120px;background:#111418;border-radius:8px",
        ZoomToolbar {
            zoom: 1.005,
            can_zoom_in: true,
            can_zoom_out: true,
            is_zoomed: true,
        }
    }
}
```

```hikari tsx
import { HkZoomToolbar } from "@celestia-island/hikari";

export default () => (
  <div style={{ position: "relative", height: "120px", background: "#111418", borderRadius: "8px" }}>
    <HkZoomToolbar zoom={1.005} canZoomIn canZoomOut isZoomed />
  </div>
);
```

## 交互

两种形态都是无状态的：每次按压只发出一个意图，什么都不写回。没有 `update:zoom`——忽略事件的宿主会看到标签原地不动，而相机在动，所以接好这些意图是必须的，不是可选的。

Vue 的事件是 `zoomIn`、`zoomOut` 与 `reset`，都没有载荷。宿主应当移动自己的比例、据此重算 `canZoomIn` / `canZoomOut` / `isZoomed`，再把它们传回去。因为这些护栏是 prop，忘了重算的宿主会留下一些按了没反应、或者本该能用却死掉的按钮——组件从不自己推导护栏。

```hikari tsx
import { HkZoomToolbar } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "96px", background: "#111418", borderRadius: "8px" };
const step = 1.25;
const zoom = ref(1);

export default () => {
  const apply = (next: number) => {
    zoom.value = Math.min(4, Math.max(0.25, Math.round(next * 100) / 100));
  };
  return (
    <div style={frame}>
      <HkZoomToolbar
        zoom={zoom.value}
        canZoomIn={zoom.value < 4}
        canZoomOut={zoom.value > 0.25}
        isZoomed={zoom.value !== 1}
        onZoomIn={() => apply(zoom.value * step)}
        onZoomOut={() => apply(zoom.value / step)}
        onReset={() => apply(1)}
      />
    </div>
  );
};
```

## Rust：受控相机，以及镜像略去了什么

镜像是其 prop 的纯函数。`zoom` 默认 `1.0`（Vue 把它标为必填；Rust 的 prop 必须能 `Default` 构造），三个护栏默认 `false`，三个意图是类型为 `Option<EventHandler<MouseEvent>>` 的 `on_zoom_in` / `on_zoom_out` / `on_reset`。按钮是 `variant: ghost, size: sm` 的镜像 `Button`，与 Vue 渲染 `HButton` 的结果完全相同——样式表的 `.hk-zoom-btn.hk-btn` 规则只在两个类名家族落到同一个元素上时才匹配，所以手搓的 button 元素会丢掉 24×24 的尺寸。

源码头注释记录下的差异：

- **没有适宽控件。** 规范源码恰好只有三个意图（缩小 / 放大 / 重置）。这里没有「适宽」按钮，也没有阶梯：缩放级别属于喂给 `zoom` 的那个查看器，组件里唯一的级别运算就是百分比标签。±5% / ±15% 那些阶梯住在本组件之外的 minimap 家族里。
- **字形是受信任的静态标记。** 镜像通过自己那个 `display:contents` 宿主上的 `dangerous_inner_html` 挂载 lucide 的 path 数据（在 `rsx!` 里写 `svg {}` 子节点会被创建在 HTML 命名空间里，永远画不出来）。每个包装器带 lucide 自己的 `class="lucide lucide-{name}-icon lucide-{name}"` 与 `aria-hidden="true"`，所以两种形态里按钮的 `aria-label` 都仍是无障碍名称。
- **标签来自 i18n 键。** 镜像读 `components.hk.zoomToolbar.*`，而 Vue 在自己的渲染函数里硬编码英文字面量；回退词相同，所以英文 DOM 一致，只有本地化构建会有差别。
- **`zoom` 有默认值。** Vue 的 `required` 标记在可 `Default` 构造的属性结构体上没有 Rust 对应物，所以省略 `zoom` 会渲染 `100%`，而不是构建失败。

最后一点的一个后果在快照本身里就能看到：`zoom` 是唯一一个**被省略时**会在调用点改变像素的 prop，而按钮由护栏把关——所以请始终显式传全四个，两个预览就一致了。

快照从不运行事件处理器，所以上面每个例子的 Rust 一侧都是静止画帧：按钮带着 `disabled` 属性，或者重置按钮不存在，什么都按不动。

*Rust 快照注记：*卡片展示的是镜像发出的静态 HTML——逐属性地是 Vue 在交互之前的渲染结果，而不是一个活的控件。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `zoom` | `Number` | — | ✓ |
| `canZoomIn` | `Boolean` | — | ✓ |
| `canZoomOut` | `Boolean` | — | ✓ |
| `isZoomed` | `Boolean` | — | ✓ |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `zoomIn` | — |
| `zoomOut` | — |
| `reset` | — |

### Rust

**属性** — `ZoomToolbar`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `zoom` | `f64` | `1.0` | The viewer's zoom SCALE (Vue: `zoom`, required there; `1.0` here because Rust props need a `Default`). |
| `can_zoom_in` | `bool` | `false` | Gate for the zoom-in button (Vue: `canZoomIn`, required). |
| `can_zoom_out` | `bool` | `false` | Gate for the zoom-out button AND half of the component gate (Vue: `canZoomOut`, required). |
| `is_zoomed` | `bool` | `false` | Half of the component gate and the reset button's render gate (Vue: `isZoomed`, required). |
| `on_zoom_in` | `Option<EventHandler<MouseEvent>>` | `None` | Zoom-in intent (Vue: `emit("zoomIn")`). |
| `on_zoom_out` | `Option<EventHandler<MouseEvent>>` | `None` | Zoom-out intent (Vue: `emit("zoomOut")`). |
| `on_reset` | `Option<EventHandler<MouseEvent>>` | `None` | Reset intent (Vue: `emit("reset")`). |

<!-- api:end -->

## 无障碍

- 每个按钮的无障碍名称就是它的 `aria-label`——"Zoom out"、"Zoom in"、"Reset zoom"——字形是 `aria-hidden` 的装饰。字形不发任何播报，所以标签就是全部契约。
- 百分比读数是带 `user-select: none` 的普通 span。它不是 `role="status"`，也不会自我播报：想让新级别被说出来的宿主必须自己播报，因为一个静默变化的读数对屏幕阅读器是不可见的。
- `disabled` 只在到达上限期间把步进按钮从 Tab 顺序里移除——它是原生 disabled 按钮，所以浏览器会处理焦点丢失；重置按钮从不禁用，它是不存在，这才是「没有东西可重置」的正确形态。
- 簇是 `position: absolute`，不携带自己的角色：它不是工具栏地标，所以不出现在地标列表里。当查看器需要作为一组可导航时，请把它放进查看器自己的标注里。
- 对比度：读数用弱化墨色 token，画在 85% 不透明度、带背景模糊的表面上。压在繁杂的照片上时，正是这层模糊让它保持可读；去掉背景滤镜的宿主（不支持该特性的浏览器）得到的是半透明面板上的普通弱化墨色。

## 相关组件

- [ZoomControls](./zoom-controls.md)——更旧的缩放簇，在两半上镜像（`HkZoomControls` / `ZoomControls`），自带信号与 token 族；新表面请优先用本组件。
