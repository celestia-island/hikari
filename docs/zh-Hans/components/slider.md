---
title: Slider 滑块
icon: sliders-horizontal
component:
  layer: layer1
  group: choice-controls
  order: 40
  vue: HkSlider
  rust: Slider
---

# Slider 滑块

`HkSlider` 是设置与表单用的区间控件：一条轨道、一个常驻滑块、一段直到滑块为止的填充，以及可选的刻度点；数值会被吸附到以 `min` 为锚点的 `step` 网格上。在轨道上点击会把滑块跳过去，拖动则连续移动；方向键单步，Page Up / Page Down 一次走四步，Home / End 跳到两端。它是纯受控的——传 `modelValue`，接 `update:modelValue`。

- 若要打字输入或用按钮微调的数字，用 [HkNumberInput](./number-input.md)。
- 若要数字旁边自带一行标签和校验消息，把这个控件包进 [HkFormField](./form-field.md)。
- 若是两态设置，用 [HkSwitch](./switch.md)。

## 导入

```tsx
import { HkSlider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Slider, SliderSize, Callback
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 一侧是普通函数 `Slider(SliderProps { … })`。有两处命名差异：Vue 把值叫 `modelValue`（必填 prop），镜像叫 `value: f64`，默认为 `0.0`，好让 props 结构体始终可以 `Default` 构造；实时发出的 `update:modelValue` 变成 `on_input`，拖动时和 Vue 一样持续触发。

## 数值、边界与步长

`min` 与 `max` 圈定区间（默认 0 和 100），`step` 是吸附网格——发出的值永远是 `min + n * step`。非正的 `step` 回落到 `1`。传进来的值和回报的值都会被夹进 `[min, max]` 并吸附，所以一个不在网格上的 `modelValue` 会画在最近的刻度上，而不是它被给到的位置。Vue 示例是活的：拖动滑块，读数跟着走。

```hikari tsx
import { HkSlider } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "320px" };
const volume = ref(60);
const opacity = ref(0.5);

export default () => (
  <div style={column}>
    <HkSlider
      modelValue={volume.value}
      onUpdate:modelValue={(value) => (volume.value = value)}
      min={0}
      max={100}
      step={5}
      ariaLabel="Volume"
    />
    <HkSlider
      modelValue={opacity.value}
      onUpdate:modelValue={(value) => (opacity.value = value)}
      min={0}
      max={1}
      step={0.1}
      ariaLabel="Opacity"
    />
    <span>{Math.round(volume.value)} % · opacity {opacity.value.toFixed(1)}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:20px;max-width:320px",
        Slider {
            value: 60.0,
            min: 0.0,
            max: 100.0,
            step: 5.0,
            aria_label: Some("Volume".to_string()),
        }
        Slider {
            value: 0.5,
            min: 0.0,
            max: 1.0,
            step: 0.1,
            aria_label: Some("Opacity".to_string()),
        }
    }
}
```

## 刻度、尺寸与朗读文本

`showTicks` 为每一个刻度画一个点，已经越过的刻度会标为选中。这些点只在刻度数量可读时才画——少于两个，或多于三十二个，轨道就保持素净——所以 0–100、步长 1 的区间不会被塞满。`size` 只有 `sm` 与 `md`（默认），没有 `lg` 档。`formatValue` 提供数值的口头形式（也就是 `aria-valuetext`），这是让百分比或单位被念出来、而不是一个光秃秃的数字的方式。

Rust 镜像以 `format_value` 接收同一个格式化器，类型是 `Callback<f64, String>`：`Callback::new` 包装一个从数值到朗读文本的函数。

```hikari tsx
import { HkSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "320px" };
const percent = (value: number) => `${Math.round(value)}%`;

export default () => (
  <div style={column}>
    <HkSlider modelValue={30} step={10} showTicks ariaLabel="Small rail with ticks" size="sm" formatValue={percent} />
    <HkSlider modelValue={30} step={10} showTicks ariaLabel="Medium rail with ticks" formatValue={percent} />
    <HkSlider modelValue={30} ariaLabel="Too many stops, so no ticks" showTicks formatValue={percent} />
  </div>
);
```

```hikari rust
fn percent_text(value: f64) -> String {
    format!("{}%", value.round())
}

rsx! {
    div { style: "display:grid;gap:20px;max-width:320px",
        Slider {
            value: 30.0,
            step: 10.0,
            show_ticks: true,
            size: SliderSize::Sm,
            aria_label: Some("Small rail with ticks".to_string()),
            format_value: Some(Callback::new(percent_text)),
        }
        Slider {
            value: 30.0,
            step: 10.0,
            show_ticks: true,
            aria_label: Some("Medium rail with ticks".to_string()),
            format_value: Some(Callback::new(percent_text)),
        }
        Slider {
            value: 30.0,
            aria_label: Some("Too many stops, so no ticks".to_string()),
            show_ticks: true,
            format_value: Some(Callback::new(percent_text)),
        }
    }
}
```

## 竖直、禁用与拖动追踪

`vertical` 把轨道立起来：数值自下而上递增，滑块与刻度改沿 `top` 而不是 `left` 定位，填充的范围改成 `height`，根节点宣布 `aria-orientation="vertical"`。高度由宿主给定——控件本身没有固有高度——所以示例给了一个舞台。`disabled` 让轨道变暗、退出 Tab 顺序，并让指针与键盘都静默。

Rust 镜像通过根节点自己的鼠标事件追踪拖动：拖出轨道后不再发值，直到指针回到轨道上；而发生在轨道外的松开是从按键状态恢复的，所以之后的悬停不会写入数值。Vue 则把移动与松开监听挂在 window 上，这就是为什么在 Vue 里拖动时指针可以一直拖出元素外。

```hikari tsx
import { HkSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "flex-end" };
const stage: CSSProperties = {
  height: "160px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  width: "80px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};

export default () => (
  <div style={row}>
    <div style={stage}>
      <HkSlider modelValue={40} vertical ariaLabel="Vertical level" showTicks step={25} />
    </div>
    <HkSlider modelValue={70} disabled ariaLabel="Locked by the plan" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-end",
        div { style: "height:160px;display:flex;align-items:center;justify-content:center;width:80px;border:1px dashed #a1a1aa;border-radius:8px",
            Slider {
                value: 40.0,
                vertical: true,
                show_ticks: true,
                step: 25.0,
                aria_label: Some("Vertical level".to_string()),
            }
        }
        Slider {
            value: 70.0,
            disabled: true,
            aria_label: Some("Locked by the plan".to_string()),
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
| `modelValue` | `Number` | — | ✓ |
| `min` | `Number` | `0` | — |
| `max` | `Number` | `100` | — |
| `step` | `Number` | `1` | — |
| `disabled` | `Boolean` | `false` | — |
| `showTicks` | `Boolean` | `false` | — |
| `size` | <code>String as () =&gt; "sm" &#124; "md"</code> | `"md"` | — |
| `vertical` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `formatValue` | `Function as PropType<(value: number) => string>` | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `number` |

### Rust

**属性** — `Slider`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | Controlled value (Vue: `modelValue`, required there; `0.0` here because Rust props need a `Default`). |
| `min` | `f64` | `0.0` | — |
| `max` | `f64` | `100.0` | — |
| `step` | `f64` | `1.0` | Snap step; non-positive values fall back to `1` (Vue's `safeStep`). |
| `disabled` | `bool` | `false` | — |
| `show_ticks` | `bool` | `false` | Render one tick dot per stop (Vue: `showTicks`). |
| `size` | `SliderSize` | `SliderSize::Md` | — |
| `vertical` | `bool` | `false` | Stand the rail upright (Vue: `vertical`, default `false`): values climb bottom→top, the thumb and ticks ride `top`, the fill's extent is `height`, the root announces `aria-orientation="vertical"` and the pointer maps off the track's bottom edge. |
| `aria_label` | `Option<String>` | `None` | `aria-label` (Vue: `ariaLabel`); omitted when `None`. |
| `format_value` | `Option<Callback<f64, String>>` | `None` | `aria-valuetext` formatter (Vue: `formatValue`). |
| `on_input` | `Option<EventHandler<f64>>` | `None` | Emitted with the snapped value while interacting (Vue: `update:modelValue`, emitted continuously like Vue's drag/keyboard path). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |
| `style` | `String` | `""` | — |

<!-- api:end -->

## 无障碍

- 根节点是 `<div role="slider">`，带 `aria-valuemin`、`aria-valuemax`、`aria-valuenow` 与 `aria-valuetext`，所以聚焦时和每次变化时当前值都会被念出来。
- `aria-valuetext` 默认是数值本身的字符串；当原始数字不是用户该听到的东西（百分比、单位、一个词）时，请传入 `formatValue`。
- 请传 `ariaLabel`：控件自己没有可见的说明文字，否则只会被它的 role 和数值来播报。
- 根节点可聚焦（`tabindex="0"`，禁用时为 `-1`），方向键、Page Up / Page Down 与 Home / End 都能移动它；`aria-orientation="vertical"` 只在竖直模式下设置，而竖直模式下的键盘映射不变——上方向键和右方向键都是增加。
- `formatValue` 只用于朗读值，永远不会改变实际发出的数字。

## 相关组件

- [HkFormField](./form-field.md) — 控件需要一行标签时的说明与消息外壳。
- [HkNumberInput](./number-input.md) — 同一个标量，改用打字或步进而不是拖动。
- [HkSwitch](./switch.md) — 两态设置。
- [HkCheckbox](./checkbox.md) — 独立开/关选择。
