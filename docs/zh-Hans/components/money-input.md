---
title: MoneyInput 金额输入框
icon: wallet
component:
  layer: layer1
  group: text-inputs
  order: 70
  vue: HkMoneyInput
---

# MoneyInput 金额输入框

`HkMoneyInput` 是货币感知的金额输入框，它的模型是规范十进制文本——`""`、`"12"`、`"1.5"`、`"-0.25"`：只有 ASCII 数字、至多一个小数点，没有分组符、没有货币符号。这个字符串由宿主掌管；组件只负责在它与框里的可读文本之间转换。分组与固定精度在失焦时出现，规范文本在聚焦时回来，输入过程中元素永远不会在光标下被改写。

该组件没有 Rust 镜像，仅 Vue 实现。

- 非货币的普通值用 `HkInput`——它没有精度预算、没有货币符号，也没有范围提示。
- 带单位选择的 token 预算（「128K」「1.5M」）用 [HkTokenInput](./token-input.md)；它作用在一个绝对数值上，而不是十进制文本。
- 混排 `{{ token }}` 占位符的字段用 [HkTemplateField](./template-field.md)。

## 导入

```tsx
import { HkMoneyInput, type HkCurrency } from "@celestia-island/hikari";
```

接入点是 `modelValue` + `@update:modelValue`：宿主保存规范字符串并写回。`min` / `max` 是提示性的——超出范围的金额通过本地化的范围提示报出，绝不会背着用户做截断。

## 货币与精度

`currency` 提供框内的货币符号（货币没有符号时用代码）、默认精度（`currency.decimals`）以及范围提示的格式化；省略它，字段就是一个普通的两位小数输入框。`maxDecimals` 把小数位预算提到货币自身精度之上——即「每百万单价」这类场景——它同时是失焦时的精度和 `parseMoney` 的舍入预算。

```hikari tsx
import { ref, type CSSProperties } from "vue";
import { HkMoneyInput, type HkCurrency } from "@celestia-island/hikari";

const usd: HkCurrency = { code: "USD", symbol: "$", decimals: 2 };
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "18rem" };
const amount = ref("1234.5");
const rate = ref("0.0125");

export default () => (
  <div style={column}>
    <HkMoneyInput
      modelValue={amount.value}
      onUpdate:modelValue={(v: string) => {
        amount.value = v;
      }}
      currency={usd}
      label="Amount"
    />
    <HkMoneyInput
      modelValue={rate.value}
      onUpdate:modelValue={(v: string) => {
        rate.value = v;
      }}
      currency={usd}
      maxDecimals={4}
      label="Price per million"
    />
  </div>
);
```

## 范围与错误

配合 `min` / `max`，超出范围的金额会在字段下方得到本地化的范围提示，`required` 会给标题加标记。`error` 会用宿主自己的消息覆盖任何内部消息——框体染上错误外观，输入框发布 `aria-invalid="true"`，提示行通过 `aria-describedby` 关联。

```hikari tsx
import { ref, type CSSProperties } from "vue";
import { HkMoneyInput, type HkCurrency } from "@celestia-island/hikari";

const jpy: HkCurrency = { code: "JPY", symbol: "¥", decimals: 0 };
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "18rem" };
const amount = ref("150");

export default () => (
  <div style={column}>
    <HkMoneyInput
      modelValue={amount.value}
      onUpdate:modelValue={(v: string) => {
        amount.value = v;
      }}
      currency={jpy}
      min={0}
      max={100}
      label="Deposit"
      required
    />
    <HkMoneyInput modelValue="" currency={jpy} error="This account cannot hold a balance" label="Deposit" />
  </div>
);
```

## 尺寸与禁用

通过 `size` 选择三档高度——`sm`、`md`（默认）、`lg`；`disabled` 把框体置灰并把输入框移出 Tab 序列。空字符串是一等值（「未设置」）：它永远不会被强制成 `0`。

```hikari tsx
import { type CSSProperties } from "vue";
import { HkMoneyInput } from "@celestia-island/hikari";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "18rem" };

export default () => (
  <div style={column}>
    <HkMoneyInput modelValue="12.5" size="sm" label="Small" />
    <HkMoneyInput modelValue="12.5" size="md" label="Medium" />
    <HkMoneyInput modelValue="12.5" size="lg" label="Large" />
    <HkMoneyInput modelValue="12.5" disabled label="Disabled" />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `currency` | `Object as PropType<HkCurrency>` | `undefined` | — |
| `maxDecimals` | `Number` | `undefined` | — |
| `min` | `Number` | `undefined` | — |
| `max` | `Number` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `required` | `Boolean` | `false` | — |
| `placeholder` | `String` | `""` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `id` | `String` | `undefined` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `string` |

<!-- api:end -->

## 无障碍

- 可见的 `label` 通过 `for` / `id` 关联（宿主不传 id 时会生成一个），所以点击标题即可聚焦字段，读屏也按名字播报。
- `aria-invalid="true"` 跟随错误状态，渲染出的错误行通过 `aria-describedby` 关联；这一行还带 `role="alert"`，因此失焦后才出现的消息会被播报。
- 元素是普通文本框并带 `inputmode="decimal"`——触屏上是数字键盘，而 `required` 与 `disabled` 都是原生属性。
- 前缀符号带 `aria-hidden`，所以可读的值是数字而不是货币字形。

## 相关组件

- [HkTokenInput](./token-input.md)——带单位选择器的 token 预算，作用在绝对数值上。
- [HkTagInput](./tag-input.md)——值是「有序 key 数组」的标签字段。
- [HkTemplateField](./template-field.md)——`{{ token }}` 填充模板的编辑器。
- [HkTemplateText](./template-text.md)——填充模板的只读渲染。
