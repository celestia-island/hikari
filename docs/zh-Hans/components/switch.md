---
title: Switch 开关
icon: toggle-right
component:
  layer: layer1
  group: choice-controls
  order: 30
  vue: HkSwitch
  rust: Switch
---

# Switch 开关

`HkSwitch` 是立即生效的开/关设置：一条轨道，值打开时里面的滑块会滑到右边。它构建在藏在 `<label>` 里的原生 `<input type="checkbox">` 之上，所以点说明文字、点轨道或点滑块切换的都是同一个值，状态变化也和复选框一样被播报。当翻转数值是立刻生效的——一个偏好、一个实时过滤——而不是攒着等提交时，就用它。

- 若值是要收进表单、稍后确认的，用 [HkCheckbox](./checkbox.md)。
- 若选项互斥、一组里只能有一个，用 [HkRadio](./radio.md)。
- 若是在一段区间里取数值，用 [HkSlider](./slider.md)。

## 导入

```tsx
import { HkSwitch } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Switch, SwitchSize, SwitchColor
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 一侧是普通函数 `Switch(SwitchProps { … })`。`modelValue` 变成 `checked`，`update:modelValue` 变成 `on_change`——它携带的是翻转后的值，而不是宿主已经持有的那个值。

## 尺寸与颜色

三档轨道尺寸——`sm`、`md`（默认）、`lg`——和四种打开时的墨色：`primary`（默认）、`secondary`、`danger`、`warning`。`color` 只在开关打开时给轨道上色；关闭时的轨道是共用的中性填充，这就是为什么一个 `danger` 开关关掉之后看起来和别的开关一样。

```hikari tsx
import { HkSwitch } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkSwitch modelValue={true} size="sm" label="Small" />
    <HkSwitch modelValue={true} label="Primary, the default" />
    <HkSwitch modelValue={true} size="lg" label="Large" />
    <HkSwitch modelValue={true} color="secondary" label="Secondary" />
    <HkSwitch modelValue={true} color="danger" label="Danger" />
    <HkSwitch modelValue={true} color="warning" label="Warning" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Switch {
            checked: true,
            size: SwitchSize::Sm,
            label: Some("Small".to_string()),
        }
        Switch {
            checked: true,
            label: Some("Primary, the default".to_string()),
        }
        Switch {
            checked: true,
            size: SwitchSize::Lg,
            label: Some("Large".to_string()),
        }
        Switch {
            checked: true,
            color: SwitchColor::Secondary,
            label: Some("Secondary".to_string()),
        }
        Switch {
            checked: true,
            color: SwitchColor::Danger,
            label: Some("Danger".to_string()),
        }
        Switch {
            checked: true,
            color: SwitchColor::Warning,
            label: Some("Warning".to_string()),
        }
    }
}
```

## 轨道内的文字

`checkedContent` 与 `uncheckedContent` 会在轨道里、滑块旁边放一个短词：两者永远只渲染其中一个，而且只在各自对应的那一侧状态下渲染。它们是普通字符串而不是插槽，所以一条轨道不用额外标记就能说出 `ON` / `OFF`。

Vue 示例是活的：按一下开关，轨道里的字就跟着换。

```hikari tsx
import { HkSwitch } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };
const wifi = ref(true);

export default () => (
  <div style={column}>
    <HkSwitch
      modelValue={wifi.value}
      onUpdate:modelValue={(value) => (wifi.value = value)}
      checkedContent="ON"
      uncheckedContent="OFF"
      label="Wi-Fi"
    />
    <span>The radio is {wifi.value ? "on" : "off"}.</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Switch {
            checked: true,
            checked_content: Some("ON".to_string()),
            unchecked_content: Some("OFF".to_string()),
            label: Some("Wi-Fi".to_string()),
        }
        Switch {
            checked: false,
            checked_content: Some("ON".to_string()),
            unchecked_content: Some("OFF".to_string()),
            label: Some("Wi-Fi".to_string()),
        }
    }
}
```

## 禁用、说明文字与无障碍名称

`disabled` 让开关变暗并静默两条切换通道。说明文字是 `label`，需要富内容时默认插槽会盖过它。`ariaLabel` 显式给控件命名：它压过 `label`，而空字符串永远不会凭空造出一个名称——所以由外部说明文字驱动的开关照常可用，组件不会替它编一个空标签出来。

下面的 Rust 示例挂了一个事件处理器；围栏在没有浏览器的环境里运行，所以它输出的是渲染出来的快照。

```hikari tsx
import { HkSwitch } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkSwitch modelValue={true} label="Send usage data" onUpdate:modelValue={() => undefined} />
    <HkSwitch modelValue={false} disabled label="Locked by the administrator" />
    <HkSwitch modelValue={true} ariaLabel="Beta features" />
    <HkSwitch modelValue={false}>
      <span>Compact <strong>rows</strong></span>
    </HkSwitch>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Switch {
            checked: true,
            label: Some("Send usage data".to_string()),
            on_change: Some(EventHandler::new(|_checked: bool| {})),
        }
        Switch {
            checked: false,
            disabled: true,
            label: Some("Locked by the administrator".to_string()),
        }
        Switch {
            checked: true,
            aria_label: Some("Beta features".to_string()),
        }
        Switch {
            checked: false,
            children: rsx! {
                span { "Compact " strong { "rows" } }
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
| `disabled` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `color` | <code>String as PropType&lt;"primary" &#124; "secondary" &#124; "danger" &#124; "warning"&gt;</code> | `"primary"` | — |
| `label` | `String` | `undefined` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `checkedContent` | `String` | `undefined` | — |
| `uncheckedContent` | `String` | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `boolean` |

### Rust

**属性** — `Switch`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `checked` | `bool` | `false` | Controlled checked state (Vue: `modelValue`, default `false`). |
| `disabled` | `bool` | `false` | — |
| `size` | `SwitchSize` | `SwitchSize::Md` | — |
| `color` | `SwitchColor` | `SwitchColor::Primary` | Checked ink (Vue: `color`). |
| `label` | `Option<String>` | `None` | Label text; the default slot (`children`) wins over it when present. |
| `aria_label` | `Option<String>` | `None` | Explicit accessible name for caption-less callers (Vue `ariaLabel`); wins over `label`, empty strings never fabricate a name. |
| `checked_content` | `Option<String>` | `None` | Text shown inside the track while checked (Vue: `checkedContent`). |
| `unchecked_content` | `Option<String>` | `None` | Text shown inside the track while unchecked (Vue: `uncheckedContent`). |
| `on_change` | `Option<EventHandler<bool>>` | `None` | Emitted with the toggled value; a no-op while disabled. |
| `children` | `Element` | `(empty)` | Rich label content (Vue: the default slot). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<label>`. |
| `style` | `String` | `""` | — |

<!-- api:end -->

## 无障碍

- 根节点是包着原生 `<input type="checkbox">` 的 `<label>`，所以说明文字就是开关的名称，点行内任何位置都能切换它。
- role 与勾选状态由原生 input 拥有；组件不额外添加 `aria-checked`，否则状态会被念两遍。
- `ariaLabel` 给没有可见说明文字的开关一个确定的名称：显式标签优先，`label` 是兜底，两者都为空时什么也不编。没有它的话，轨道上显示 `ON` / `OFF` 的开关会把这个词连同一起当作名称的一部分。
- input 在视觉上被抹掉了，焦点环由 input 的 `:focus-visible` 画在轨道上；开关依然在 Tab 顺序里，也依然看得见焦点。
- `disabled` 用的是原生属性，所以控件退出键盘顺序，并被宣布为不可用。

## 相关组件

- [HkCheckbox](./checkbox.md) — 收进表单的值，还带第三种不确定态。
- [HkRadio](./radio.md) — 单选的组。
- [HkSlider](./slider.md) — 沿区间取的数值。
- [HkFormField](./form-field.md) — 控件需要一行标签时的说明与消息外壳。
