---
title: PhoneInput 电话输入框
icon: phone
component:
  layer: layer1
  group: text-inputs
  order: 50
  vue: HkPhoneInput
  rust: PhoneInput
---

# PhoneInput 电话输入框

`HkPhoneInput` 是电话号码字段，左侧边缘嵌着国家区号芯片。芯片打开一个可搜索的国家列表，号码本身只保留国内部分，字段会清洗它接受的内容：数字、空格与连字符保留，其余（粘贴进来的 `+86`、括号、误入的字母）全部丢弃。失焦时字段会触发组合好的 E.164 形式。

- 地址、证件号或任何其他自由文本，用 [HkInput](./input.md)。
- 发送到手机的六位验证码，用 [HkOtpInput](./otp-input.md)。
- 部署已经把国家固定时，`HkInput` 加一个 `+86` 前缀就够了。

## 导入

```tsx
import { HkPhoneInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PhoneInput, DialCodeEntry, DIAL_CODES
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 一侧是普通函数 `PhoneInput(PhoneInputProps { … })`。除非用 `countries` 替换，它的国家列表就是 `DIAL_CODES`，芯片标签取 `dial_code`。

## 表单行

`modelValue` 只是国内号码——从不包含区号——所以存下来的值在国家切换后依然有效。`dialCode` 接受任意写法（`"+86"`、`"86"`、`"0086"`），只在进行匹配时规范化，因此 `v-model` 往返会保留调用方原来的写法。`label`、`hint` 与 `error` 直接来自 [HkInput](./input.md)——本字段就嵌在它的外壳里。

```hikari tsx
import { HkPhoneInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const national = ref("");

export default () => (
  <div style={column}>
    <HkPhoneInput
      modelValue={national.value}
      onUpdate:modelValue={(value) => (national.value = value)}
      dialCode="+86"
      placeholder="138 1234 5678"
      label="Mobile number"
      hint="A code arrives by SMS."
      required
    />
    <HkPhoneInput
      modelValue=""
      dialCode="+852"
      label="Mobile number"
      error="That number is not reachable."
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        PhoneInput {
            model_value: String::new(),
            dial_code: "+86".to_string(),
            placeholder: Some("138 1234 5678".to_string()),
            label: Some("Mobile number".to_string()),
            hint: Some("A code arrives by SMS.".to_string()),
            required: true,
        }
        PhoneInput {
            model_value: String::new(),
            dial_code: "+852".to_string(),
            label: Some("Mobile number".to_string()),
            error: Some("That number is not reachable.".to_string()),
        }
    }
}
```

## 尺寸、只读与禁用

`size` 沿用到内嵌字段：`sm` / `md` / `lg`。`disabled` 与 `readonly` 同时作用于字段和芯片——只读的收件人展示的是必须原样复制的号码，同样不允许切换国家。

```hikari tsx
import { HkPhoneInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkPhoneInput modelValue="" dialCode="+1" size="sm" placeholder="Small" />
    <HkPhoneInput modelValue="138 1234 5678" dialCode="+86" readonly label="Read-only" hint="Copied from the order." />
    <HkPhoneInput modelValue="138 1234 5678" dialCode="+86" disabled label="Disabled" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        PhoneInput {
            dial_code: "+1".to_string(),
            size: InputSize::Small,
            placeholder: Some("Small".to_string()),
        }
        PhoneInput {
            model_value: "138 1234 5678".to_string(),
            dial_code: "+86".to_string(),
            readonly: true,
            label: Some("Read-only".to_string()),
            hint: Some("Copied from the order.".to_string()),
        }
        PhoneInput {
            model_value: "138 1234 5678".to_string(),
            dial_code: "+86".to_string(),
            disabled: true,
            label: Some("Disabled".to_string()),
        }
    }
}
```

## 国家列表

`countries` 限定列表范围——只服务中国大陆的部署传一行即可，默认则是内置目录（`DIAL_CODES`，中国在最前）。芯片显示解析到的国家规范 `+…` 区号与一个尖角；选中一行会触发区号、触发组合后的 change，并在 Vue 里把焦点移回号码字段，选完即可直接输入。Rust 镜像无法移动焦点，于是通过受控的 `open` / `on_open_change` 一对 prop 报告请求。

```hikari tsx
import { HkPhoneInput, type DialCodeEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const mainland: DialCodeEntry[] = [
  { iso: "cn", dial: "86", en: "China", zh: "中华人民共和国" },
  { iso: "hk", dial: "852", en: "Hong Kong (China)", zh: "中国香港" },
];

export default () => (
  <div style={column}>
    <HkPhoneInput modelValue="" dialCode="+86" countries={mainland} label="Scoped catalog" />
    <HkPhoneInput modelValue="" dialCode="+86" label="The full catalog" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        PhoneInput {
            dial_code: "+86".to_string(),
            countries: Some(vec![
                DialCodeEntry::new("cn", "86", "China", "中华人民共和国"),
                DialCodeEntry::new("hk", "852", "Hong Kong (China)", "中国香港"),
            ]),
            label: Some("Scoped catalog".to_string()),
        }
        PhoneInput {
            dial_code: "+86".to_string(),
            label: Some("The full catalog".to_string()),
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
| `modelValue` | `String` | `""` | — |
| `dialCode` | `String` | `"+86"` | — |
| `countries` | `Array as PropType<readonly DialCodeEntry[]>` | `() => DIAL_CODES` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `Boolean` | `false` | — |
| `readonly` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `label` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `required` | `Boolean` | `false` | — |
| `name` | `String` | `undefined` | — |
| `submitOnEnter` | `Function as PropType<() => void>` | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `string` |
| `update:dialCode` | `string` |
| `dialchange` | `string` |
| `change` | `string` |
| `focus` | `FocusEvent` |
| `blur` | `FocusEvent` |

### Rust

**属性** — `PhoneInput`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | The national number only — never the dial code (Vue: `modelValue`). |
| `dial_code` | `String` | `"+86".to_string()` | Dial code in any shape; kept as given, canonicalized only for matching (Vue: `dialCode`, default `"+86"`). |
| `countries` | `Option<Vec<DialCodeEntry>>` | `None` | Country catalog; `None` uses the bundled `DIAL_CODES` (Vue: `countries`, defaulting to the same table). |
| `placeholder` | `Option<String>` | `None` | Native placeholder for the number field. |
| `disabled` | `bool` | `false` | — |
| `readonly` | `bool` | `false` | — |
| `size` | `InputSize` | `InputSize::Medium` | Field size step, carried into the nested `HkInput`. |
| `label` | `Option<String>` | `None` | Caption above the box. |
| `error` | `Option<String>` | `None` | Error ink + message line. |
| `hint` | `Option<String>` | `None` | Secondary message line, shown only when there is no error. |
| `required` | `bool` | `false` | — |
| `name` | `Option<String>` | `None` | Native `name` for the number field. |
| `submit_on_enter` | `Option<EventHandler<()>>` | `None` | Submit intent for Enter inside the number field. |
| `open` | `bool` | `false` | The picker's disclosure state (Vue owns this internally; the mirror is controlled — see the header delta). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the requested disclosure state when the chip is pressed. |
| `on_input` | `Option<EventHandler<String>>` | `None` | Vue's `update:modelValue`: the sanitized national number. |
| `on_dial_change` | `Option<EventHandler<String>>` | `None` | Vue's `update:dialCode` + `dialchange` (same payload, collapsed): the canonical `"+86"` shape. |
| `on_change` | `Option<EventHandler<String>>` | `None` | Vue's `change`: the composed E.164 on blur (`""` when the number is empty) — validate or submit without recomputing `phone_format_e164`. |
| `on_focus` | `Option<EventHandler<FocusEvent>>` | `None` | Vue's `focus` emit. |
| `on_blur` | `Option<EventHandler<FocusEvent>>` | `None` | Vue's `blur` emit. |
| `class` | `String` | `""` | Host classes, appended to the root wrapper. |
| `style` | `String` | `""` | Host style, applied to the root wrapper. |

<!-- api:end -->

## 无障碍

- 芯片是真正的 `<button type="button">`，发布 `aria-haspopup="listbox"` 与 `aria-expanded`，名称由国家与本地化的「选择国家区号」组成——可见文字只有区号。Rust 镜像里的面板是内联列表框（`role="listbox"`，每行一个带 `aria-selected` 的 `role="option"`）；Vue 一侧打开的是共用的附加物选择器。
- 号码字段就是内嵌的 [HkInput](./input.md)，因此保留该字段的标题绑定、`error` / `hint` 信息行与 Enter 处理。Vue 一侧字段还带 `inputmode="tel"`（触屏设备据此弹出拨号键盘）与 `maxlength="18"`；Rust 镜像把这两项留给宿主。
- `readonly` 让芯片与字段一起失效：不能被编辑的号码，也不应被换成另一个国家的区号。
- 组合好的 E.164 在失焦的 `change` 里到达——用它校验或提交，不要再自行推导；存储时仍保留国内号码。
- 收得过窄是有代价的：只限中国大陆的字段会默默拒掉用户粘贴进来的 `+1` 号码。请让所有分发路径都能接收国际号码。

## 相关组件

- [HkInput](./input.md) —— 本控件内嵌的字段外壳。
- [HkSearchInput](./search-input.md) —— 带清除按钮的裸露搜索字段。
- [HkNumberInput](./number-input.md) —— 带步进列的数字字段。
- [HkOtpInput](./otp-input.md) —— 短信送达的一次性验证码字段。
