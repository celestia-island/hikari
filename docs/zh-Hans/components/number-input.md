---
title: NumberInput 数字输入框
icon: hash
component:
  layer: layer1
  group: text-inputs
  order: 40
  vue: HkNumberInput
  rust: NumberInput
---

# NumberInput 数字输入框

`HkNumberInput` 是盒装数字字段：原生 `type="number"` 元素，框内有前后附加物，由 `min` / `max` 限定范围，右侧是共用的 `HkNumberSteppers` 步进列。数值会被夹到声明的边界上，但不会吸附到步长网格。数量、计数、以整数计的价钱——任何需要用户按一微调的输入都用它。

- 看似数字、实为自由文本的输入，用 [HkInput](./input.md)。
- 需要可见范围、滑条式选择的，改用滑条系列。
- 带货币掩码的金额字段，用 [HkInput](./input.md) 加后缀与自己的解析器包装。

## 导入

```tsx
import { HkNumberInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // NumberInput, NumberInputSize, NumberStepperDirection
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 一侧是普通函数 `NumberInput(NumberInputProps { … })`。有一处命名差异：Vue 把值叫 `modelValue`（必填 prop），Rust 镜像叫 `value: f64`，并默认为 `0.0`，好让 props 结构体始终可以 `Default` 构造。

## 边界与步长

`min` 与 `max` 会夹住所有通道——打字、± 列以及原生方向键；它们同时为步进列的两端封口：到了 `max` 向上按钮变灰，到了 `min` 向下按钮变灰。`step` 既是每次按动的增量，也是原生 `step` 属性。

```hikari tsx
import { HkNumberInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "280px" };
const seats = ref(25);

export default () => (
  <div style={column}>
    <HkNumberInput
      modelValue={seats.value}
      onUpdate:modelValue={(value) => (seats.value = value)}
      min={0}
      max={100}
      step={1}
      label="Seats"
    />
    <span>Seats booked: {seats.value}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:280px",
        NumberInput {
            value: 25.0,
            min: Some(0.0),
            max: Some(100.0),
            step: 1.0,
            label: Some("Seats".to_string()),
            id: Some("seats".to_string()),
        }
    }
}
```

## 附加物与尺寸

`prefix` 与 `suffix` 在字段内渲染文本，由内层行在 input 两侧弹性居中；Vue 一侧 `#prefix` / `#suffix` 插槽优先于文本 prop。`size`——`sm` / `md` / `lg`——与步进列共用，字段与按钮因此始终是一块整体。

Rust 镜像用同名的两个文本 prop 提供附加物，另加 `prefix_slot` / `suffix_slot` 两个插槽 prop，优先顺序与 Vue 一致。

```hikari tsx
import { HkNumberInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "280px" };

export default () => (
  <div style={column}>
    <HkNumberInput modelValue={12} min={0} label="Quantity" suffix="pcs" />
    <HkNumberInput modelValue={128} min={0} max={999} step={10} label="Weight" suffix="kg" size="sm" />
    <HkNumberInput modelValue={480} min={0} step={4} label="Price" prefix="¥" size="lg" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:280px",
        NumberInput {
            value: 12.0,
            min: Some(0.0),
            label: Some("Quantity".to_string()),
            suffix: Some("pcs".to_string()),
        }
        NumberInput {
            value: 128.0,
            min: Some(0.0),
            max: Some(999.0),
            step: 10.0,
            label: Some("Weight".to_string()),
            suffix: Some("kg".to_string()),
            size: NumberInputSize::Small,
        }
        NumberInput {
            value: 480.0,
            min: Some(0.0),
            step: 4.0,
            label: Some("Price".to_string()),
            prefix: Some("¥".to_string()),
            size: NumberInputSize::Large,
        }
    }
}
```

## 状态与边界

禁用字段会同时把盒子、附加物与整列步进按钮变暗，任何一处都不再像可按的控件。停在边界上的字段只让步进列的一半保持可用。

```hikari tsx
import { HkNumberInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "280px" };

export default () => (
  <div style={column}>
    <HkNumberInput modelValue={4} disabled label="Disabled" />
    <HkNumberInput modelValue={10} min={0} max={10} label="At the maximum" />
    <HkNumberInput modelValue={0} min={0} max={10} label="At the minimum" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:280px",
        NumberInput { value: 4.0, disabled: true, label: Some("Disabled".to_string()) }
        NumberInput {
            value: 10.0,
            min: Some(0.0),
            max: Some(10.0),
            label: Some("At the maximum".to_string()),
        }
        NumberInput {
            value: 0.0,
            min: Some(0.0),
            max: Some(10.0),
            label: Some("At the minimum".to_string()),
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
| `modelValue` | `Number` | `0` | — |
| `min` | `Number` | `undefined` | — |
| `max` | `Number` | `undefined` | — |
| `step` | `Number` | `1` | — |
| `disabled` | `Boolean` | `false` | — |
| `placeholder` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `id` | `String` | `undefined` | — |
| `prefix` | `String` | `undefined` | — |
| `suffix` | `String` | `undefined` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `number` |

### Rust

**属性** — `NumberInput`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | Controlled value (Vue: `modelValue`, default 0). |
| `min` | `Option<f64>` | `None` | Lower bound; also the decrement dead end (Vue default `undefined`). |
| `max` | `Option<f64>` | `None` | Upper bound; also the increment dead end (Vue default `undefined`). |
| `step` | `f64` | `1.0` | Step size used by the ± column and the native `step` attribute. |
| `disabled` | `bool` | `false` | — |
| `placeholder` | `Option<String>` | `None` | Native placeholder; `None` renders no attribute. |
| `label` | `Option<String>` | `None` | Caption above the box (Vue: `label`); empty means "no caption". |
| `prefix` | `Option<String>` | `None` | In-field affix text before the input (Vue: `prefix`). |
| `suffix` | `Option<String>` | `None` | In-field affix text after the input (Vue: `suffix`). |
| `prefix_slot` | `Option<Element>` | `None` | Vue: the `#prefix` slot — wins over `NumberInputProps::prefix`. |
| `suffix_slot` | `Option<Element>` | `None` | Vue: the `#suffix` slot — wins over `NumberInputProps::suffix`. |
| `size` | `NumberInputSize` | `NumberInputSize::Medium` | Size step (`hk-number-input-{size}`), shared with the step column. |
| `id` | `Option<String>` | `None` | Element id; when present, the caption's `for` points at the field and the field carries the id (delta &#91;D&#93; — Vue leaves the caption unbound). |
| `class` | `String` | `""` | Host class appended last (Vue attribute fallthrough). |
| `style` | `String` | `""` | Host style attribute (Vue attribute fallthrough). |
| `oninput` | `Option<EventHandler<f64>>` | `None` | Vue's `update:modelValue` — live, per keystroke and per step. |
| `onchange` | `Option<EventHandler<f64>>` | `None` | Commit channel (delta &#91;D&#93;): the field's native `change` (blur / Enter) and every step click, with the same clamped value as `oninput`. |

<!-- api:end -->

## 无障碍

- 字段是原生 `<input type="number">`：辅助技术把它播报为微调按钮，方向键按原生方式步进，原生微调按钮由样式表隐藏。空载荷读作 `0`，与 JavaScript 的 `Number("")` 一致。
- 标题是绑定的：Vue 一侧省略 `id` 时用 `useId()` 生成字段 id，Rust 镜像在宿主传 `id` 时输出 `for={id}` 并把 `id` 给到字段。请用 `label` 而不是旁边松散的文本，名称才会挂住。
- 两个步进按钮是 `HkNumberSteppers` 拥有的真按钮，走到尽头时变灰而不是消失——边界在触及之前就看得见。
- Rust 一侧把 Vue 的单次 emit 拆成两条：`oninput` 在每次接受取值时触发，`onchange` 只在提交时触发（失焦、Enter 或按步进），两者携带同一个夹后的值。

## 相关组件

- [HkInput](./input.md) —— 通用文本字段，数字变体不带步进列。
- [HkSearchInput](./search-input.md) —— 裸露的搜索字段。
- [HkPhoneInput](./phone-input.md) —— 带区号芯片的电话字段。
- [HkOtpInput](./otp-input.md) —— 一次性验证码字段。
