---
title: Поле даты и времени
icon: calendar-clock
component:
  layer: layer2
  group: fields
  order: 150
  vue: HkDateTimeField
---

# DateTimeField

`HkDateTimeField` объединяет `HkDatePicker` и `HkTimePicker` в одну строку с подписью и хранит одну строку локального времени. Его `modelValue` — `YYYY-MM-DDTHH:mm`, либо `""`, когда ничего не выбрано или значение очищено.

Поле соседствует с `HkDateTimePicker`, не меняя его обязательный API Date: хосты, которые хранят строку, получают здесь строковый контракт.

- Выбор только даты или только времени сохраняет локальный черновик и не выдаёт значение.
- Первая полная пара даты и времени выдаёт одну целую строку, а последующее изменение любой половины сохраняет другую.
- Чистые помощники `parseLocalDateTime` и `formatLocalDateTime` разделяют и собирают ту же строку, не касаясь DOM.

## Импорт

```tsx
import {
  HkDateTimeField,
  HDateTimeField,
  formatLocalDateTime,
  parseLocalDateTime,
  type LocalDateTimeParts,
} from "@celestia-island/hikari";
```

Компонент только для Vue (без пары в Rust), и тот же вход пакета экспортирует псевдоним `HDateTimeField`, два чистых помощника и тип `LocalDateTimeParts`.

## Использование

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

Передайте `""`, чтобы показать пустое поле, задайте `clearable={false}`, чтобы скрыть кнопку очистки поля, и `disabled`, чтобы заблокировать обе половины.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `clearable` | `Boolean` | `true` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `string` |

<!-- api:end -->

## Доступность

- Корень — группа с подписью: при `label` видимая подпись называет её через `aria-labelledby`, а без `label` группа использует локализованный `aria-label`.
- Каждый выборщик называет свой триггер датой или временем поля, а кнопка очистки берёт локализованное имя из `hikari::dateTimeField.clear`.
- Оба внутренних выборщика скрывают собственные кнопки очистки, поэтому поле показывает одно предсказуемое действие очистки, а отключённое состояние доходит до обоих триггеров.

## Связанные компоненты

- [File Field](./file-field.md) следует тому же полю с подписью над обрамлённым элементом.
- [Input](./input.md) — обычное текстовое поле для значений, не являющихся локальными датой и временем.
