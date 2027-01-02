---
title: 日期时间字段
icon: calendar-clock
component:
  layer: layer2
  group: fields
  order: 150
  vue: HkDateTimeField
---

# DateTimeField

`HkDateTimeField` 把 `HkDatePicker` 和 `HkTimePicker` 组合在一行带标签的字段里，保存一个本地时间字符串。`modelValue` 为 `YYYY-MM-DDTHH:mm`；尚未选择或清除值时为 `""`。

该字段与要求必填 `Date` 的 `HkDateTimePicker` 并存而不改动其 API：需要保存字符串的宿主在这里获得字符串契约。

- 只选择日期或只选择时间时会保留本地草稿，不触发任何值。
- 日期与时间都齐全后才触发一个完整字符串，之后改动任一半都会保留另一半。
- 纯函数 `parseLocalDateTime` 和 `formatLocalDateTime` 在不触碰 DOM 的情况下拆分和拼回同一字符串。

## 导入

```tsx
import {
  HkDateTimeField,
  HDateTimeField,
  formatLocalDateTime,
  parseLocalDateTime,
  type LocalDateTimeParts,
} from "@celestia-island/hikari";
```

该组件仅提供 Vue 版本（没有 Rust 对应组件），同一包入口还导出 `HDateTimeField` 别名、两个纯函数和 `LocalDateTimeParts` 类型。

## 用法

```hikari tsx
import { HkDateTimeField } from "@celestia-island/hikari";

const value = "2026-05-06T14:07";

export default () => (
  <HkDateTimeField
    label="Start time"
    modelValue={value}
  />
);
```

传入 `""` 会显示空字段，设置 `clearable={false}` 可隐藏字段级清除按钮，`disabled` 会同时禁用两半。

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `clearable` | `Boolean` | `true` | — |

**事件**

| 事件 | 载荷 |
| --- | --- |
| `update:modelValue` | `string` |

<!-- api:end -->

## 无障碍

- 根元素是一个带标签的分组：有 `label` 时由可见标题通过 `aria-labelledby` 命名，没有 `label` 时分组使用本地化的 `aria-label`。
- 两个选择器分别把自己的触发器命名为字段的日期或时间部分，清除按钮使用 `hikari::dateTimeField.clear` 的本地化名称。
- 两个内部选择器都隐藏自己的清除按钮，因此字段只提供一个可预期的清除动作，禁用状态也会传到两个触发器。

## 相关组件

- [File Field](./file-field.md) 采用相同的字段模式：标题在上，下面是一个带边框的控件。
- [Input](./input.md) 用于非本地日期时间值的普通文本输入。
