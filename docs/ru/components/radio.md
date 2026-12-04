---
title: Radio Радиокнопки
icon: circle-dot
component:
  layer: layer1
  group: choice-controls
  order: 20
  vue: HkRadio
  rust: RadioGroup
---

# Radio Радиокнопки

`HkRadio` — группа одиночного выбора: она принимает массив `options`, рисует по строке на опцию и сообщает выбранное значение через `update:modelValue`. Выбрана может быть только одна строка, а `null` означает «пока ничего» — форма, нужная форме, прежде чем пользователь ответил. Строками владеет группа, поэтому отдельной радиокнопки, которую вы размещаете сами, нет.

- Для выбора, который не исключает соседние — включён может быть любой, — используйте [HkCheckbox](./checkbox.md).
- Для настройки, вступающей в силу сразу, без отправки формы, используйте [HkSwitch](./switch.md).
- Для длинного списка взаимоисключающих значений select или автодополнение дружелюбнее стены радиокнопок; см. страницы ввода текста, начиная с [HkInput](./input.md).

## Импорт

```tsx
import { HkRadio } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // RadioGroup, RadioOption, RadioDirection, RadioSize
use hikari_components::prelude::*; // rsx!, VNode
```
Rust-форма — обычная функция, и её имя не совпадает с именем во Vue: `RadioGroup(RadioGroupProps { … })`. Vue называет выбор `modelValue` (`null`, когда ничего не выбрано); зеркало Rust называет его `value: Option<String>`, поэтому `None` — то же состояние «ничего не выбрано».

## Опции и выбранное значение

`options` обязателен и упорядочен: каждая запись несёт `value`, `label` и необязательный собственный `disabled`. `modelValue` называет выбранную опцию по значению, а уже выбранная строка при щелчке ничего не порождает — нативная радиокнопка порождает change только когда становится отмеченной. Снимок ниже показывает две группы: одну с выбором и одну ещё без ответа.

Пример Vue живой: щёлкните строку, чтобы переставить выбор.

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
## Направление и размер

`direction` — это `horizontal` (по умолчанию) или `vertical`; оно задаёт только flex-направление группы и перенос, поэтому длинный список опций переносится, а не переполняет. `size` — `sm` / `md` (по умолчанию) / `lg` — масштабирует промежуток, блок и подпись от одной ступени.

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
## Отключение строк и всей группы

`disabled` выводит из игры всю группу; собственный `disabled` опции отключает только эту строку, и оба складываются через ИЛИ, поэтому флаг уровня группы побеждает строку, которая иначе была бы выбираемой. Отключённая строка приглушена, пропускается клавиатурой и ничего не порождает.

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

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `modelValue` | <code>[String, Number] as PropType&lt;string &#124; number &#124; null&gt;</code> | `null` | — |
| `options` | `Array as PropType<HkRadioOption[]>` | — | ✓ |
| `disabled` | `Boolean` | `false` | — |
| `direction` | <code>String as PropType&lt;"horizontal" &#124; "vertical"&gt;</code> | `"horizontal"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | <code>string &#124; number</code> |

### Rust

**Свойства** — `RadioGroup`

| Свойство | Тип | По умолчанию | Описание |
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
## Доступность

- Каждая опция — `<label>`, оборачивающий нативный `<input type="radio">`, поэтому текст подписи называет строку, а щелчок в любом месте строки её выбирает.
- Строки не делят атрибут `name`, поэтому браузер не группирует их нативно; исключительность набора делает собственный `modelValue` компонента. Держите значение в своём автомате состояний, а не полагайтесь на нативную группировку формы.
- Нативный ввод владеет ролью и отмеченным состоянием, и компонент не добавляет собственных `aria-*`.
- У `options` нет имени группы; дайте окружающей группе доступное имя из собственной разметки (`fieldset` с `legend` или подписанный контейнер), когда выбор важен.
- Отключённая строка использует нативный атрибут, поэтому покидает порядок клавиатуры и объявляется недоступной.

## Связанные компоненты

- [HkCheckbox](./checkbox.md) — независимый выбор вкл/выкл, который можно отметить вместе с соседями.
- [HkSwitch](./switch.md) — мгновенная настройка вкл/выкл.
- [HkSlider](./slider.md) — выбор вдоль числового диапазона.
- [HkFormField](./form-field.md) — оболочка подписи и сообщения для группы, которой нужна строка подписи.
