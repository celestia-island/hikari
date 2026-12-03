---
title: Radio 单选按钮
icon: circle-dot
component:
  layer: layer1
  group: choice-controls
  order: 20
  vue: HkRadio
  rust: RadioGroup
---

# Radio 单选按钮

`HkRadio` 是单选的组：它接收一个 `options` 数组，为每个选项画一行，并通过 `update:modelValue` 上报被选中的值。组里只能有一行被选中，`null` 表示还没选——正是用户尚未作答时表单需要的形状。组拥有自己的每一行，所以没有可以单独摆放的「裸」单选按钮。

- 若选项并不互斥——可以同时打开任意多个——用 [HkCheckbox](./checkbox.md)。
- 若是立即生效、不随表单提交的设置，用 [HkSwitch](./switch.md)。
- 若是一长串互斥取值，下拉选择或自动补全比一堵单选按钮墙更友好；见从 [HkInput](./input.md) 开始的文本输入系列。

## 导入

```tsx
import { HkRadio } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // RadioGroup, RadioOption, RadioDirection, RadioSize
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 一侧是普通函数，而且它的名字和 Vue 的对不上：`RadioGroup(RadioGroupProps { … })`。Vue 把选中项叫 `modelValue`（没选时为 `null`）；Rust 镜像叫 `value: Option<String>`，`None` 就是同一个「没选」的状态。

## 选项与被选中的值

`options` 是必填的，且是有序的：每一项带一个 `value`、一个 `label`，以及可选的自身 `disabled`。`modelValue` 按值指定被选中的那一项；点击已经选中的那一行不会再发任何事件——原生单选按钮只在它**变成**选中时才触发 change。下面的快照展示两个组，一个已有选择，一个还没作答。

Vue 示例是活的：点一行就能移动选择。

```hikari tsx
import { HkRadio } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "360px" };
const transit = ref<string | number | null>(null);

export default () => (
  <div style={column}>
    <HkRadio
      modelValue={transit.value}
      onUpdate:modelValue={(value) => (transit.value = value)}
      options={[
        { value: "rail", label: "Rail" },
        { value: "coach", label: "Coach" },
        { value: "flight", label: "Flight" },
      ]}
      aria-label="How do you get there?"
    />
    <span>Chosen: {transit.value ?? "nothing yet"}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;max-width:360px",
        RadioGroup {
            value: Some("coach".to_string()),
            options: vec![
                RadioOption::new("rail", "Rail"),
                RadioOption::new("coach", "Coach"),
                RadioOption::new("flight", "Flight"),
            ],
        }
    }
}
```

## 排布方向与尺寸

`direction` 是 `horizontal`（默认）或 `vertical`，它只决定组的 flex 方向与换行，所以选项再多也会换行而不是溢出。`size`——`sm` / `md`（默认）/ `lg`——从同一档同时缩放间距、圆框和说明文字。

```hikari tsx
import { HkRadio } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkRadio modelValue="daily" direction="vertical" options={[
      { value: "hourly", label: "Hourly" },
      { value: "daily", label: "Daily" },
    ]} />
    <HkRadio modelValue="daily" size="sm" options={[{ value: "hourly", label: "Hourly" }, { value: "daily", label: "Daily" }]} />
    <HkRadio modelValue="daily" size="lg" options={[{ value: "hourly", label: "Hourly" }, { value: "daily", label: "Daily" }]} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;max-width:320px",
        RadioGroup {
            value: Some("daily".to_string()),
            direction: RadioDirection::Vertical,
            options: vec![
                RadioOption::new("hourly", "Hourly"),
                RadioOption::new("daily", "Daily"),
            ],
        }
        RadioGroup {
            value: Some("daily".to_string()),
            size: RadioSize::Sm,
            options: vec![
                RadioOption::new("hourly", "Hourly"),
                RadioOption::new("daily", "Daily"),
            ],
        }
        RadioGroup {
            value: Some("daily".to_string()),
            size: RadioSize::Lg,
            options: vec![
                RadioOption::new("hourly", "Hourly"),
                RadioOption::new("daily", "Daily"),
            ],
        }
    }
}
```

## 禁用单行与禁用整组

`disabled` 让整组不可用；选项自己的 `disabled` 只禁用那一行，两者取或，所以组级旗标会压过一行本来还能选的选项。被禁用的行会变暗、被键盘跳过，也不发任何事件。

```hikari tsx
import { HkRadio } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkRadio modelValue="team" options={[
      { value: "solo", label: "Solo" },
      { value: "team", label: "Team" },
      { value: "enterprise", label: "Enterprise, on request", disabled: true },
    ]} />
    <HkRadio modelValue="team" disabled options={[{ value: "solo", label: "Solo" }, { value: "team", label: "Team" }]} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;max-width:320px",
        RadioGroup {
            value: Some("team".to_string()),
            options: vec![
                RadioOption::new("solo", "Solo"),
                RadioOption::new("team", "Team"),
                RadioOption {
                    value: "enterprise".to_string(),
                    label: "Enterprise, on request".to_string(),
                    disabled: true,
                },
            ],
        }
        RadioGroup {
            value: Some("team".to_string()),
            disabled: true,
            options: vec![
                RadioOption::new("solo", "Solo"),
                RadioOption::new("team", "Team"),
            ],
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
| `modelValue` | <code>[String, Number] as PropType&lt;string &#124; number &#124; null&gt;</code> | `null` | — |
| `options` | `Array as PropType<HkRadioOption[]>` | — | ✓ |
| `disabled` | `Boolean` | `false` | — |
| `direction` | <code>String as PropType&lt;"horizontal" &#124; "vertical"&gt;</code> | `"horizontal"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | <code>string &#124; number</code> |

### Rust

**属性** — `RadioGroup`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `value` | `Option<String>` | `None` | The selected option's value (Vue: `modelValue`, default `null`). |
| `options` | `Vec<RadioOption>` | `[]` | The rows, in render order (Vue: `options`, required). |
| `disabled` | `bool` | `false` | Group-wide disable; a row's own `disabled` is OR-ed with it. |
| `direction` | `RadioDirection` | `RadioDirection::Horizontal` | — |
| `size` | `RadioSize` | `RadioSize::Md` | — |
| `on_change` | `Option<EventHandler<String>>` | `None` | Emitted with the chosen option's value (never for the current one). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |
| `style` | `String` | `""` | — |

<!-- api:end -->

## 无障碍

- 每个选项都是一个 `<label>`，里面包着它自己的原生 `<input type="radio">`，所以说明文字就是这一行的名称，点行内任何位置都能选中它。
- 这些行不共享 `name` 属性，因此浏览器不会在原生层面把它们编成一组；让它们互斥的是组件自己的 `modelValue`。请把值留在你自己的状态机里，不要依赖表单的原生分组。
- role 与选中状态由原生 input 拥有，组件不额外添加任何 `aria-*`。
- `options` 没有组名；当这个选择确实重要时，请在你自己的标记里给外层组一个无障碍名称（带 `legend` 的 `fieldset`，或者带标签的容器）。
- 被禁用的行用的是原生属性，所以它退出键盘顺序，并被宣布为不可用。

## 相关组件

- [HkCheckbox](./checkbox.md) — 可以和邻居同时选中的独立开/关选择。
- [HkSwitch](./switch.md) — 立即生效的开/关设置。
- [HkSlider](./slider.md) — 沿数值区间做选择。
- [HkFormField](./form-field.md) — 组需要一行标签时的说明与消息外壳。
