---
title: SliderField 滑块字段
icon: move-horizontal
component:
  layer: layer2
  group: fields
  order: 110
  vue: HkSliderField
  rust: SliderField
---

# SliderField 滑块字段

`HkSliderField` 是盒装形态的表单滑块：一个 [HkSlider](./slider.md) 骑在带边框的单独一行上，左侧是前置插槽、右侧是后置插槽。两个插槽都能装任意内容——一个数值编辑器、一个下拉、一颗徽标——而滑块占满它们余下的全部空间，所以这一行读起来是一整个控件，而不是一条光秃秃的轨道。

- 当滑块需要在行内带上上下文时就选它：两侧各一个 `−` / `+`，末尾钉一个数值读数，左侧挂一颗实时徽标。
- 它完全是通用的：它不知道值代表什么，滑块的任何行为也都不变。关于轨道的一切——吸附网格、拖拽、方向键——都写在 [HkSlider](./slider.md) 里。
- 需要按阶梯档位取值的值，由宿主在索引空间里驱动（`min 0`、`max stops - 1`），由后置插槽承载给人看的标签。
- 要一条朴素的、不带盒子的轨道，用 [HkSlider](./slider.md)；要一个靠键入或按钮步进调整的数字字段，用 [HkNumberInput](./number-input.md)。

## 导入

```tsx
import { HkSliderField } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SliderField, SliderSize, Callback
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 形态是普通函数 `SliderField(SliderFieldProps { … })`。在 `rsx!` 里每个 prop 都可以省略。与 Vue 相比有两处命名差异：镜像里的值是 `value`（Vue 里 `modelValue` 是必填的，而 Rust 的 props 必须能用 `Default` 构造，所以 `value` 默认为 `0.0`），`update:modelValue` 则变成 `on_input`，从内层滑块原样转发，跟 Vue 转发它的 emit 完全一样。

## 这一行与它的两个插槽

`#leading` 与 `#trailing` 渲染成带 `data-side="leading"` / `"trailing"` 的 `.hk-slider-field-slot` 盒子；某个插槽缺席时它的盒子也缺席（而不是留一个空盒子），滑块则直接多占一点空间。盒子拥有边框与内边距；滑块根上的类列表变成 `hk-slider hk-slider-field-slider`，这样样式表就能在行内调整轨道尺寸，而不必改动滑块自己的规则。

`size` 是滑块的两档刻度——`sm` 或 `md`（默认值）——并作为 `data-size` 落到内层轨道上。`showTicks` 为每个停靠点画一个圆点，`formatValue` 成为轨道的 `aria-valuetext`，`disabled` 则同时标记这一组（`is-disabled`）和轨道（`aria-disabled`、`tabindex="-1"`）。

```hikari tsx
import { HkSliderField } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const volume = ref(42);
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkSliderField
      ariaLabel="Output volume"
      modelValue={volume.value}
      onUpdate:modelValue={(value: number) => { volume.value = value; }}
      v-slots={{ trailing: () => <span>{volume.value}%</span> }}
    />
    <HkSliderField
      ariaLabel="Quality steps"
      modelValue={3}
      min={0}
      max={5}
      step={1}
      showTicks
      size="sm"
      formatValue={(value: number) => `Level ${value}`}
      onUpdate:modelValue={() => {}}
      v-slots={{
        leading: () => <span>Low</span>,
        trailing: () => <span>High</span>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        SliderField {
            value: 42.0,
            aria_label: Some("Output volume".to_string()),
            trailing: Some(rsx! { span { "42%" } }),
        }
        SliderField {
            value: 3.0,
            min: 0.0,
            max: 5.0,
            step: 1.0,
            show_ticks: true,
            size: SliderSize::Sm,
            aria_label: Some("Quality steps".to_string()),
            format_value: Some(Callback::new(|value: f64| format!("Level {value}"))),
            leading: Some(rsx! { span { "Low" } }),
            trailing: Some(rsx! { span { "High" } }),
        }
    }
}
```

Rust 卡片是一帧静止画面：滑块分别停在 `42%` 与 `3/5`，刻度已经画出，没有任何处理器运行。第二行里后置盒子放的是静态文本——上面那个实时版本则保存一个 `ref`，并用它写出读数。

## 取值、步进与禁用状态

`min` / `max` 限定取值范围（默认 0 与 100），`step` 是吸附网格：发出的值都是 `min + n * step`，非正的 `step` 回落到 `1`，超出范围的值在绘制前先被夹回范围内。字段本身不负责任何取值计算——它把每个 prop 转发给滑块，并把回来的东西原样再发出——所以一个不在网格上的 `modelValue` 会被画在最近的停靠点上，而不是你给定的位置。

`disabled` 同时到达这一组和内层轨道。禁用的字段会变暗，轨道退出 Tab 顺序，而插槽仍然可见（锁住的值旁边放一个读数通常正是重点）——放在插槽里的控件，请自己给它加 `disabled`。

```hikari tsx
import { HkSliderField } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkSliderField
      ariaLabel="Opacity"
      modelValue={80}
      min={0}
      max={100}
      step={10}
      showTicks
      formatValue={(value: number) => `${value} %`}
      onUpdate:modelValue={() => {}}
    />
    <HkSliderField
      ariaLabel="Expiry (days)"
      modelValue={30}
      min={1}
      max={365}
      disabled
      onUpdate:modelValue={() => {}}
      v-slots={{ trailing: () => <span>Locked by policy</span> }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        SliderField {
            value: 80.0,
            min: 0.0,
            max: 100.0,
            step: 10.0,
            show_ticks: true,
            aria_label: Some("Opacity".to_string()),
            format_value: Some(Callback::new(|value: f64| format!("{value} %"))),
        }
        SliderField {
            value: 30.0,
            min: 1.0,
            max: 365.0,
            disabled: true,
            aria_label: Some("Expiry (days)".to_string()),
            trailing: Some(rsx! { span { "Locked by policy" } }),
        }
    }
}
```

## 交互

这一行在 Vue 里是受控的：`update:modelValue` 由内层滑块原样发出，所以写值的全部由宿主完成。下面的卡片把后置读数与它正在读的值配在一起——在轨道上按下、拖拽或按方向键，两者一起移动。

```hikari tsx
import { HkSliderField } from "@celestia-island/hikari";
import { ref } from "vue";

const zoom = ref(50);

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "420px" }}>
    <HkSliderField
      ariaLabel="Zoom"
      modelValue={zoom.value}
      min={50}
      max={200}
      step={10}
      showTicks
      formatValue={(value: number) => `${value} %`}
      onUpdate:modelValue={(value: number) => { zoom.value = value; }}
      v-slots={{ leading: () => <span>1×</span>, trailing: () => <span>{zoom.value} %</span> }}
    />
  </div>
);
```

同一个回路的 Rust 一侧是 `on_input`：它和 Vue 一样在拖拽过程中持续触发，静止画面则永远不会运行它。Rust 宿主把 `value` 存在自己的状态里，并把上报回来的数字写回去。

## 无障碍

- 这一行是 `role="group"`，名字取自 `ariaLabel`。`[D]` 镜像保留了 Vue 的双重播报：名字落在这一组上，同时也转发给轨道，所以滑块本身会在一个同名分组里被读作「Output volume, slider」。Vue 做的完全一样，所以这是同一个名字被听了两遍，而不是丢了一个名字。
- 轨道才是可聚焦的控件（`role="slider"`、`tabindex="0"`），`aria-valuemin` / `aria-valuemax` / `aria-valuenow` 来自转发进来的 props——只有一个 Tab 停靠点，方向键 / Page Up / Page Down / Home / End 都按 [HkSlider](./slider.md) 所写的方式工作。
- `formatValue` 是让值对屏幕阅读器产生意义的办法：它成为 `aria-valuetext`，于是 `"Level 3"` 或 `"80 %"` 会取代一个光秃秃的数字。
- `disabled` 设置 `aria-disabled="true"`，并把轨道移出 Tab 顺序（`tabindex="-1"`）；这一组保留原名，所以整行仍会播报它是什么。
- 你放进插槽的内容就是你自己写的标记——一个光秃秃的 `<span>42%</span>` 会在滑块之后紧接着被读一次，而插槽里的输入框需要有自己的标签。

## 相关组件

- [HkSlider](./slider.md)——这个字段所包装的不带盒子的轨道，带完整的键盘与步进契约。
- [HkNumberInput](./number-input.md)——带步进列的数值字段，用于敲进去而不是拖出来的值。
- [HkFormField](./form-field.md)——围绕单个控件的说明文字与消息行包装层。
- [HkFilePickerField](./file-picker-field.md)——另一个把一个控件与一个后置动作配成一对的字段。
- [HkImagePreview](./image-preview.md)——字段族里另一个有状态的图块：插槽内容可以是一张预览图。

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
| `ariaLabel` | `String` | `undefined` | — |
| `formatValue` | `Function as PropType<(value: number) => string>` | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `number` |

### Rust

**属性** — `SliderField`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | Controlled value (Vue: `modelValue`, required there; `0.0` here so the props stay `Default`-constructible). |
| `min` | `f64` | `0.0` | — |
| `max` | `f64` | `100.0` | — |
| `step` | `f64` | `1.0` | Snap step — every emitted value lands on the `min + n * step` grid. |
| `disabled` | `bool` | `false` | — |
| `show_ticks` | `bool` | `false` | Render one tick dot per stop (Vue: `showTicks`). |
| `size` | `SliderSize` | `SliderSize::Md` | Slider size step, passed straight to the inner slider (Vue: <code>"sm" &#124; "md"</code>, default `md`). |
| `aria_label` | `Option<String>` | `None` | `role="group"` / slider accessible name (Vue: `ariaLabel`); the mirror keeps Vue's double emission (group + slider). |
| `format_value` | `Option<Callback<f64, String>>` | `None` | `aria-valuetext` formatter, forwarded to the slider (Vue: `formatValue`). |
| `leading` | `Option<Element>` | `None` | Vue: the `#leading` slot. |
| `trailing` | `Option<Element>` | `None` | Vue: the `#trailing` slot. |
| `on_input` | `Option<EventHandler<f64>>` | `None` | Vue: `update:modelValue`, forwarded from the inner slider. |
| `class` | `String` | `""` | Host class appended last (Vue attribute fallthrough). |
| `style` | `String` | `""` | Host style attribute (Vue attribute fallthrough). |

<!-- api:end -->
- [HkFileField](./file-field.md)——字段族里的姊妹页，同样带两侧表面的字段。
- [HkFileBrowserDialog](./file-browser-dialog.md)——字段族里的姊妹页，同样带两侧表面的字段。

