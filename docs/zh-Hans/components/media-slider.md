---
title: 媒体滑块
icon: audio-lines
component:
  layer: layer3
  group: media-viewer
  order: 622
  vue: HkMediaSlider
  rust: MediaSlider
  parent: media-player
---

# MediaSlider 媒体滑块

- 当一个值是时间上的位置或某个电平、而视觉语法应与播放器一致时直接用它：跑在服务端流游标上的刮擦条、固定比例的预览、只读的填充。
- 对带表单标签与键盘方向键的通用数值滑块，本库有它自己的 slider；这条轨道是为媒体调校的——没有标签行、没有刻度，轨道几何围绕一个 12px 的滑块柄搭建。
- 组合它的栏是 [MediaControlBar](./media-control-bar.md)；坐在音频播放器上方的可视化是 [MediaVisualizer](./media-visualizer.md)。

## 导入

```tsx
import { HkMediaSlider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaSlider, MediaSliderSize
use hikari_components::prelude::*; // MediaSliderProps, rsx!, VNode
```

Vue 侧 `ratio` 必填；`ratioEnd`、`buffered`、`disabled`、`ariaLabel` 与 `size` 可选。Rust 形态是一个普通函数 `MediaSlider(MediaSliderProps { … })`，其中 `size` 是 `MediaSliderSize::{Md, Sm}`（md 是默认值），而 `ratio` 默认 `0.0`，因为每个 Rust prop 都必须能不带参数构造。

## 轨道与两层填充

可绘制的轨道两端各内缩一个滑块柄半径——6px，因为滑块柄在所有尺寸下都是 12px——通过内联的 `--hk-media-slider-rail-inset` 变量。正是这个让停在 0 或 1 的滑块柄**落在**轨道端帽上而不是悬挂在外面；填充与已缓冲条也都是两端带圆头、与轨道端帽对齐的胶囊。

填充与已缓冲轨道画成 `calc(F% - Npx)`，滑块柄画成 `calc(F% ± Npx)`——即 `inset + (100% - 2·inset)·f` 的线性展开，不做布局读取也能保持几何精确。

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "420px" };

export default () => (
  <div style={column}>
    <HkMediaSlider ratio={0.42} buffered={0.6} ariaLabel="Seek" />
    <HkMediaSlider ratio={0.42} ariaLabel="Seek" />
    <HkMediaSlider ratio={1} ariaLabel="Seek" />
    <HkMediaSlider ratio={0} ariaLabel="Seek" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:420px",
        MediaSlider { ratio: 0.42, buffered: 0.6, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.42, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 1.0, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.0, aria_label: Some("Seek".to_string()) }
    }
}
```

上面四条轨道是两个端点加一个内部点：已缓冲且已播放、只播放、停在末尾、停在开头。渲染时什么都不夹取——Vue 原样画 `ratio * 100`%，把夹取留给指针路径与拥有它的播放器——所以 `0..1` 之外的 ratio 必须由调用方修正，而不是这个组件。

## 尺寸、禁用与无障碍取值

`size` 是 `"md"`（跳转条的高度）或 `"sm"`（音量梯的高度）；它作为 `data-size` 落在根上，其余交给样式表。`disabled` 加上 `is-disabled` 并让每个指针处理函数惰性。`ariaLabel` 给轨道命名——栏传 "Seek" 或 "Volume"——而取值永远以百分比暴露：`aria-valuenow` 是 `aria-valuemin="0"` 与 `aria-valuemax="100"` 之间的 `Math.round(ratio * 100)`。

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "420px" };

export default () => (
  <div style={column}>
    <HkMediaSlider ratio={0.35} size="md" ariaLabel="Seek" />
    <HkMediaSlider ratio={0.35} size="sm" ariaLabel="Volume" />
    <HkMediaSlider ratio={0.35} disabled ariaLabel="Seek" />
    <HkMediaSlider ratio={0.5} ariaLabel="Stream position" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:420px",
        MediaSlider { ratio: 0.35, size: MediaSliderSize::Md, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.35, size: MediaSliderSize::Sm, aria_label: Some("Volume".to_string()) }
        MediaSlider { ratio: 0.35, disabled: true, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.5, instance_key: "stream-position".to_string(), aria_label: Some("Stream position".to_string()) }
    }
}
```

`[D]` Rust 轨道多了一个 Vue 没有的 prop：`instance_key` 把拖动注册进一个模块级集合，所以一页上的两个滑块永不共享一次拖动——划过音量条的跳转拖动绝不能发出音量比例。Vue 不需要它，因为每个实例在自己的闭包里保留自己的标志。

## 拖动，以及指针能去哪里

Vue 在按下时捕获指针，并在 `window` 上跟踪 `pointermove` / `pointerup` / `pointercancel`，所以离开轨道的拖动会一直发到松开为止。镜像在根上绑定**鼠标**族事件（`mousedown` / `mousemove` / `mouseup`），因为那里的组件无法拥有 window 监听器；这些后果是说明出来的而不是藏起来的：离开轨道的拖动在指针回来之前停止发出，轨道之外的松开从按钮状态恢复（`buttons == 0` 结束拖动），而触摸屏不会产生 `mousemove` 序列，所以**触摸拖动不可用**——点一下仍然能跳转。

得到的比例从量得的轨道算出，而不是元素的宽度比：Vue 里是 `ratioFrom(clientX)`，Rust 里是 `media_slider_ratio_from_pointer`，两者都夹到 `0..1`，对过窄而无法量测的轨道两者都不回答，而不是编造一个位置。

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "420px" };
const position = ref(0.25);

export default () => (
  <div style={wrap}>
    <HkMediaSlider
      ratio={position.value}
      buffered={0.8}
      ariaLabel="Stream position"
      onUpdate:ratio={(ratio: number) => { position.value = ratio; }}
    />
    <p style={{ margin: 0, fontSize: "13px" }}>{Math.round(position.value * 100)}%</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:420px",
        MediaSlider {
            instance_key: "stream-position".to_string(),
            ratio: 0.25,
            buffered: 0.8,
            aria_label: Some("Stream position".to_string()),
            on_update_ratio: Some(event_handler(move |ratio: f64| { let _ = ratio; })),
        }
        p { style: "margin:0;font-size:13px", "25%" }
    }
}
```

`update:ratio` 在按下本身触发，随后在拖动期间持续触发，所以宿主可以实时刮擦。`ratio` 在两种形态里都是受控的：滑块从不移动自己的填充，它上报比例、由宿主写回——这也是为什么上面 Rust 那一对里的 `on_update_ratio` 就是整个交互契约。

**快照限制。** Rust 围栏画出交给它的那个比例的静止帧，什么都不运行；上面那一对里的 `on_update_ratio` 闭包从不被调用，而快照也无法展示进行中的拖动。

## 区间形态：跨一段的两个拇指

传入 `ratioEnd` 后轨道变为区间：浅色选区带取代填充，`ratio` 与 `ratioEnd` 处各出现一个可聚焦的拇指（「起点」「终点」）。拖动任一拇指不会越过另一个：起点钉在终点，终点钉在起点。按在轨道上会抓住较近的一端。方向键以 5% 步进聚焦端（按 Shift 为 1%）。不传 `ratioEnd`，上面的单拇指契约原样不变。

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import { ref } from "vue";

export default () => {
  const from = ref(0.2);
  const to = ref(0.8);
  return (
    <div style={{ width: 320 }}>
      <HkMediaSlider
        ratio={from.value}
        ratioEnd={to.value}
        ariaLabel="Segment"
        onUpdate:ratio={(v) => (from.value = v)}
        onUpdate:ratioEnd={(v) => (to.value = v)}
      />
    </div>
  );
};
```

这是媒体段落（带备注的 `from–to` 区间）所依托的形态；播放器暴露了两个端点读取所对的时钟——见 [MediaPlayer](./media-player.md)。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `ratio` | `Number` | — | ✓ |
| `ratioEnd` | `Number` | `undefined` | — |
| `buffered` | `Number` | `0` | — |
| `disabled` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `size` | <code>String as () =&gt; "md" &#124; "sm"</code> | `"md"` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:ratio` | `number` |
| `update:ratioEnd` | `number` |

### Rust

**属性** — `MediaSlider`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `instance_key` | `String` | `""` | Registry slot for the drag flag — one entry per slider instance (see the module header's state contract). |
| `ratio` | `f64` | `0.0` | Controlled position across the track, `0..1` (required upstream; `0.0` here because Rust props need a `Default`). |
| `buffered` | `f64` | `0.0` | Secondary (buffered) fill behind the played fill, `0..1`; the bar is only rendered above zero, exactly like Vue. |
| `ratio_end` | `Option<f64>` | `None` | The end of a selected range; `Some` turns the track into the range form (two thumbs and a selection band instead of the fill), exactly like Vue's `ratioEnd`. |
| `disabled` | `bool` | `false` | — |
| `aria_label` | `Option<String>` | `None` | `aria-label` (Vue: `ariaLabel`); omitted when `None`. |
| `size` | `MediaSliderSize` | `MediaSliderSize::Md` | — |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`: the control bar's `.hk-media-controls-seek` / `.hk-media-controls-vol` hooks ride here. |
| `on_update_ratio` | `Option<EventHandler<f64>>` | `None` | Emitted continuously while dragging (Vue: `update:ratio`). |
| `on_update_ratio_end` | `Option<EventHandler<f64>>` | `None` | Emitted while the END thumb of a range moves (Vue: `update:ratioEnd`). |

<!-- api:end -->

## 无障碍

- 单拇指轨道的根是 `role="slider"`，带 `aria-valuemin="0"`、`aria-valuemax="100"` 与由比例推出的 `aria-valuenow`，传了 `ariaLabel` 时由它命名，否则无名——务必传一个标签。区间形态下根是 `role="group"`，取值在两个拇指上。
- 单拇指轨道的 `tabindex` 是 `-1`：它是指针表面，**不是** Tab 停靠点，也没有方向键步进。区间形态下两个拇指**是** Tab 停靠点（`tabindex="0"`、`role="slider"`）并响应方向键——`disabled` 时两者都不再是。键盘用户其余时候通过拥有它的栏的按钮、或宿主自己的控件抵达同样的意图。
- `disabled` 通过 `is-disabled` 类加惰性处理函数表达；`div` 没有原生禁用态，组件也不设 `aria-disabled`，所以读屏听到的是启用的轨道——禁用某条轨道的宿主还应在旁边解释原因。
- 已缓冲轨道是装饰性的：它不带文本、没有 role、没有无障碍名称，所以读屏只听到已播放位置——而那正是用户控制的位置。
- 单拇指轨道上滑块柄是样式表画的装饰——无 role、无名、无值（这些都在轨道上）；用户听到的取值是 `aria-valuenow` 百分比，而不是像素几何。区间形态下两个拇指都是有名字有取值的真实 `role="slider"` 控件。

## 相关组件

- [MediaControlBar](./media-control-bar.md) — 把这条轨道挂载两次的传输条，一次作跳转条，一次作音量梯。
