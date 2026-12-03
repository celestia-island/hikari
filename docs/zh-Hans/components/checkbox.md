---
title: Checkbox 复选框
icon: square-check-big
component:
  layer: layer1
  group: choice-controls
  order: 10
  vue: HkCheckbox
  rust: Checkbox
---

# Checkbox 复选框

`HkCheckbox` 是彼此独立的开/关选择：一个带对勾的方框、一段可选说明文字，以及第三种状态——不确定态——用一道横线表示「下面那些东西里只选了一部分」。它是纯受控的：宿主传入 `modelValue`，监听 `update:modelValue`。同一个组件还渲染圆形变体（`type="radio"`），也就是一组单选按钮里的一行。

- 若选项互斥、一组里只能有一个，用 [HkRadio](./radio.md)：它自己拥有整组和组内的选项。
- 若是立即生效、不随表单提交的设置，用 [HkSwitch](./switch.md)。
- 若是在一段区间里取数值，用 [HkSlider](./slider.md) 或步进字段 [HkNumberInput](./number-input.md)。

## 导入

```tsx
import { HkCheckbox } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Checkbox, CheckboxSize, CheckboxType
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 一侧是普通函数 `Checkbox(CheckboxProps { … })`。Vue 把状态叫 `modelValue`，一个兼作三态标记的 `boolean`（`null` 画横线）；Rust 镜像把它拆成两个旗标 `checked` 与 `indeterminate`，因为 Rust 的 `bool` 承载不了 `null`。

## 勾选、未勾选与不确定态

`modelValue` 就是全部状态：`true` 画对勾，`false` 画空框，`null` 画不确定态横线。点击横线会上报 `true`——浏览器清掉横线并把框勾上——所以同一个控件可以既代表「下面全部选中」，又自己完成结算。在 Rust 镜像里，下例的第一项就是 `checked: false` / `indeterminate: true` 这一对。下面的 Vue 示例是活的：点一下方框，就能看到状态跟着点击变化。

`HkCheckbox` 把 `modelValue` 声明成 `Boolean` 类型的 prop，所以 `null` 这一支是运行期状态，而不是声明出来的 TypeScript 类型；驱动横线的宿主自己要维护 `boolean | null` 的 state，再原样传进去。本页的示例都停留在已声明的类型上。

```hikari tsx
import { HkCheckbox } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };
const all = ref(false);

export default () => (
  <div style={column}>
    <HkCheckbox
      modelValue={all.value}
      onUpdate:modelValue={(value) => (all.value = value)}
      label="Select every row"
    />
    <HkCheckbox modelValue={false} label="Unchecked" />
    <HkCheckbox modelValue={true} label="Checked" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Checkbox {
            indeterminate: true,
            label: Some("Select every row".to_string()),
        }
        Checkbox {
            checked: false,
            label: Some("Unchecked".to_string()),
        }
        Checkbox {
            checked: true,
            label: Some("Checked".to_string()),
        }
    }
}
```

## 尺寸与单选变体

`size`——`sm` / `md`（默认）/ `lg`——同时缩放方框、图标和说明文字。`type="radio"` 把方形框和它的对勾换成带圆点的圆框；这一支会忽略 `indeterminate`，因为单选按钮没有第三态。

```hikari tsx
import { HkCheckbox } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkCheckbox modelValue={true} size="sm" label="Small" />
    <HkCheckbox modelValue={true} label="Medium, the default" />
    <HkCheckbox modelValue={true} size="lg" label="Large" />
    <HkCheckbox modelValue={true} type="radio" label="A round box" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Checkbox {
            checked: true,
            size: CheckboxSize::Sm,
            label: Some("Small".to_string()),
        }
        Checkbox {
            checked: true,
            label: Some("Medium, the default".to_string()),
        }
        Checkbox {
            checked: true,
            size: CheckboxSize::Lg,
            label: Some("Large".to_string()),
        }
        Checkbox {
            checked: true,
            input_type: CheckboxType::Radio,
            label: Some("A round box".to_string()),
        }
    }
}
```

## 禁用、说明文字与变更事件

`disabled` 让控件变暗、退出 Tab 顺序并静默变更：点击不会上报任何东西。说明文字是 `label`，需要标记而不只是文本时，默认插槽会盖过它——Rust 镜像在 `label` 与它的 `children` 元素之间保持同样的优先顺序。每一次被接受的切换都会带着浏览器此刻报告的勾选状态发出 `update:modelValue`；把你的状态接到这里。

本节里的 Rust 示例挂了一个事件处理器；这些围栏在没有浏览器的环境里运行，所以输出只是渲染出来的快照。

```hikari tsx
import { HkCheckbox } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkCheckbox modelValue={true} label="Email me about releases" onUpdate:modelValue={() => undefined} />
    <HkCheckbox modelValue={true} disabled label="Disabled, and stays that way" />
    <HkCheckbox modelValue={false}>
      <span>I accept the <strong>terms</strong></span>
    </HkCheckbox>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Checkbox {
            checked: true,
            label: Some("Email me about releases".to_string()),
            on_change: Some(EventHandler::new(|_checked: bool| {})),
        }
        Checkbox {
            checked: true,
            disabled: true,
            label: Some("Disabled, and stays that way".to_string()),
        }
        Checkbox {
            children: rsx! {
                span { "I accept the " strong { "terms" } }
            },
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
| `modelValue` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `type` | <code>String as PropType&lt;"checkbox" &#124; "radio"&gt;</code> | `"checkbox"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `boolean` |

### Rust

**属性** — `Checkbox`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `checked` | `bool` | `false` | Controlled checked state (Vue: `modelValue`, default `false`). |
| `indeterminate` | `bool` | `false` | Controlled indeterminate marker (Vue: `modelValue === null`). |
| `disabled` | `bool` | `false` | — |
| `input_type` | `CheckboxType` | `CheckboxType::Checkbox` | Native input kind (Vue: `type`). |
| `size` | `CheckboxSize` | `CheckboxSize::Md` | — |
| `label` | `Option<String>` | `None` | Label text; the default slot (`children`) wins over it when present. |
| `on_change` | `Option<EventHandler<bool>>` | `None` | Emitted with the checked state after a toggle; a no-op while disabled. |
| `children` | `Element` | `(empty)` | Rich label content (Vue: the default slot). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<label>`. |
| `style` | `String` | `""` | — |

<!-- api:end -->

## 无障碍

- 根节点是 `<label>`，原生 `<input type="checkbox">` 就在它里面，所以点说明文字或点方框都能激活控件，说明文字也自动成为它的无障碍名称，无需自己用 `id` 关联。
- role 与勾选状态由原生 input 拥有；组件不额外添加 `aria-checked`，否则状态会被念两遍。
- 不确定态用的是原生 input 自带的 `indeterminate` 旗标，旁边那道横线只是画出来的，不构成需要另行描述的第二状态。
- `disabled` 用的是原生属性，所以控件退出 Tab 顺序，并被宣布为不可用。
- 焦点环由内嵌 input 的 `:focus-visible` 画在方框上，所以即便 input 是透明的，键盘焦点依然可见。

## 相关组件

- [HkRadio](./radio.md) — 单选兄弟，每个选项一行，外面还有一个组。
- [HkSwitch](./switch.md) — 立即生效的开/关设置。
- [HkSlider](./slider.md) — 沿数值区间做选择。
- [HkFormField](./form-field.md) — 控件需要一行标签时的说明与消息外壳。
