---
title: NumberInput Числовое поле
icon: hash
component:
  layer: layer1
  group: text-inputs
  order: 40
  vue: HkNumberInput
  rust: NumberInput
---

# NumberInput Числовое поле

`HkNumberInput` — числовое поле в блоке: нативный элемент `type="number"` с встроенными префиксом и суффиксом, ограниченный `min` / `max` и охраняемый общей колонкой `HkNumberSteppers` справа. Значения зажимаются в объявленные границы и никогда не притягиваются к сетке шага. Обращайтесь к нему для количеств, счётов, цен в целых единицах — всего, что пользователь сдвигает на единицу.

- Для свободного ввода, который случайно выглядит числовым, используйте [HkInput](./input.md).
- Для выборщика в стиле ползунка с видимым диапазоном используйте семейство ползунков.
- Для денежного поля с денежной маской оберните [HkInput](./input.md) суффиксом и собственным парсером.

## Импорт

```tsx
import { HkNumberInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // NumberInput, NumberInputSize, NumberStepperDirection
use hikari_components::prelude::*; // rsx!, VNode
```
Rust-форма — обычная функция, `NumberInput(NumberInputProps { … })`. Одно различие в именовании: Vue называет значение `modelValue` (обязательное свойство), зеркало Rust называет его `value: f64` и по умолчанию ставит `0.0`, чтобы структура свойств оставалась конструируемой через `Default`.

## Границы и шаг

`min` и `max` зажимают каждый путь — ввод, колонку ± и нативные стрелки — и каждый ещё и запирает свой конец колонки: на `max` кнопка вверх сереет, на `min` — вниз. `step` — это и величина, на которую сдвигает каждое нажатие, и нативный атрибут `step`.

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
## Аффиксы и размеры

`prefix` и `suffix` рендерят текст внутри поля, flex-центрированный по обеим сторонам ввода; во Vue слоты `#prefix` / `#suffix` побеждают текстовые свойства. `size` — `sm` / `md` / `lg` — общий с колонкой шагов, поэтому поле и его кнопки остаются одним блоком.

Зеркало Rust берёт те же два аффикса текстовыми свойствами плюс свойства-слоты `prefix_slot` / `suffix_slot`, которые побеждают в том же порядке.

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
## Состояния и границы

Отключённое поле приглушает блок, аффиксы и всю колонку шагов сразу, поэтому ничто в нём не читается как нажимаемое. Поле, удержанное на границе, показывает только одну живую половину колонки.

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

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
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

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `number` |

### Rust

**Свойства** — `NumberInput`

| Свойство | Тип | По умолчанию | Описание |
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
## Доступность

- Поле — нативный `<input type="number">`: вспомогательные технологии объявляют его кнопкой-счётчиком, стрелки шагают его нативно, а нативные кнопки счётчика скрыты таблицей стилей. Пустая полезная нагрузка читается как `0`, что соответствует `Number("")` в JavaScript.
- Подпись связана: Vue генерирует id поля через `useId()`, когда `id` опущен, а зеркало Rust выдаёт `for={id}` и собственный `id` поля, когда хост его передал. Передавайте `label`, а не свободный соседний текст, чтобы имя оставалось привязанным.
- Две кнопки шага — настоящие кнопки, которыми владеет `HkNumberSteppers`, и в тупике они рисуются серыми, а не исчезают — граница видна до того, как в неё упрутся.
- В Rust зеркало разделяет единственное событие Vue: `oninput` срабатывает на каждое принятое значение, `onchange` — только на фиксации (потеря фокуса, Enter или нажатие шага), и оба несут одно и то же зажатое значение.

## Связанные компоненты

- [HkInput](./input.md) — общее текстовое поле, с числовым вариантом, отбрасывающим колонку шагов.
- [HkSearchInput](./search-input.md) — голое поле поиска.
- [HkPhoneInput](./phone-input.md) — телефонное поле с чипом кода страны.
- [HkOtpInput](./otp-input.md) — поле одноразового кода.
