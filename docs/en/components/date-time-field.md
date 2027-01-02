---
title: DateTime Field
icon: calendar-clock
component:
  layer: layer2
  group: fields
  order: 150
  vue: HkDateTimeField
---

# DateTimeField

`HkDateTimeField` combines `HkDatePicker` and `HkTimePicker` in one labelled row and stores one string in local wall time. Its `modelValue` is `YYYY-MM-DDTHH:mm`, or `""` when nothing is chosen or the value has been cleared.

The field sits beside `HkDateTimePicker` without changing its required-Date API: hosts that store a string get a string contract here.

- Selecting only the date or only the time keeps a local draft and emits no value.
- The first complete date and time pair emits one full string, and changing either half afterwards preserves the other half.
- The pure helpers `parseLocalDateTime` and `formatLocalDateTime` split and rebuild the same string without touching the DOM.

## Import

```tsx
import {
  HkDateTimeField,
  HDateTimeField,
  formatLocalDateTime,
  parseLocalDateTime,
  type LocalDateTimeParts,
} from "@celestia-island/hikari";
```

The component is Vue-only (no Rust counterpart), and the same package entry also exports the `HDateTimeField` alias, the two pure helpers, and the `LocalDateTimeParts` type.

## Usage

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

Pass `""` to show an empty field, set `clearable={false}` to hide the field-level clear button, and use `disabled` to block both halves.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `clearable` | `Boolean` | `true` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:modelValue` | `string` |

<!-- api:end -->

## Accessibility

- The root is a labelled group: with `label` the visible caption names it through `aria-labelledby`, and without `label` the group uses a localized `aria-label`.
- Each picker names its own trigger as the date or time half of the field, and the clear button uses the localized name from `hikari::dateTimeField.clear`.
- Both inner pickers hide their own clear buttons, so the field exposes one predictable clear action and the disabled state reaches both triggers.

## Related components

- [File Field](./file-field.md) follows the same field pattern with a caption above one bordered control.
- [Input](./input.md) is the plain text field for values that are not a local date and time.
