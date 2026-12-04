---
title: DateTag Дата-бейдж
icon: calendar
component:
  layer: layer1
  group: data-display
  order: 110
  vue: HkDateTag
  rust: DateTag
---

# DateTag Дата-бейдж

`HkDateTag` — это учитывающий локаль бейдж даты: одна горизонтальная строка, цифры календаря в которой идут в том порядке, в каком даты записывает *активная* локаль: `2024/10/06` — сначала год для китайского, `10/06/2024` — год в конце для английского, `06.10.2024` — сначала день для немецкого и русского, — а соединяются они собственными разделителями этой локали. Бейдж — это скорее универсальная бизнес-деталь, чем поле формы: хосты рендерят им компактные даты по строкам в таблицах и карточках, а смена локали переставляет строку на месте.

- С `time` четвёртый, приглушённый сегмент после пустого разделителя несёт часы.
- Пустой или неразбираемый `value` рендерит оболочку бейджа без дочерних элементов — пустое состояние принадлежит вызывающей стороне.
- Когда пользователю нужно *выбрать* дату, это не тот элемент управления; этот сценарий принадлежит полю ввода даты, а бейдж лишь показывает то, что в него сохранили.

## Импорт

```tsx
import { HkDateTag } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DateTag
use hikari_components::prelude::*; // rsx!, VNode
```

## Порядок сегментов и разделители в локали

Порядок сегментов и оба разделителя — те же, что выдаёт `Intl.DateTimeFormat(locale, { year: "numeric", month: "2-digit", day: "2-digit" })`. Vue спрашивает форматтер платформы при каждом рендере, поэтому `setLocale` у хоста переставляет строку; Rust-зеркало несёт тот же расклад для девяти языков в виде таблицы и читает активный язык из i18n context при каждом рендере.

Месяц и день дополняются нулём, год — никогда. Сегмент года и необязательный сегмент времени читаются приглушёнными «чернилами» контекста; цифры месяца и дня несут «чернила» основного текста.

```hikari tsx
import { HkDateTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkDateTag value="2024-10-06" />
    <HkDateTag value={1728172800000} />
    <HkDateTag value={new Date(2024, 9, 6)} />
    <HkDateTag value="not-a-date" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        DateTag { value: Some("2024-10-06".to_string()) }
        DateTag { value: Some("1728172800000".to_string()) }
        DateTag { value: Some("2024-1-6".to_string()) }
        DateTag { value: Some("not-a-date".to_string()) }
    }
}
```

В Rust `value` — только строковая форма: простой `YYYY-M-D`, необязательный `THH:MM[:SS]` (или пробел вместо `T`) либо десятичная строка epoch в **милли**секундах — никогда в секундах. Значение epoch читается как UTC, потому что этот crate не несёт базы часовых поясов; Vue рендерит тот же момент в локальном поясе хоста. Зеркало также принимает недополненный нулями `2024-1-6`, который парсер `Date` в Vue отклоняет, превращая бейдж в пустой. Даты вне диапазона (`2026-02-31`) не разбираются ни в одной из форм — зеркало проверяет календарь, а не позволяет нормализующему конструктору перекатиться в март.

## Сегмент времени

`time` добавляет приглушённый сегмент часов: часы и минуты, по две цифры. В Vue `seconds` расширяет тот же сегмент до `hour:minute:second` и ничего не делает, когда `time` выключен; у Rust-зеркала есть только форма `HH:mm`.

```hikari tsx
import { HkDateTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkDateTag value="2024-10-06T09:05:00" time />
    <HkDateTag value="2024-10-06T09:05:59" time seconds />
    <HkDateTag value="2024-10-06" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        DateTag { value: Some("2024-10-06T09:05:00".to_string()), time: true }
        DateTag { value: Some("2024-10-06T09:05:59".to_string()), time: true }
        DateTag { value: Some("2024-10-06".to_string()) }
    }
}
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `value` | <code>[String, Number, Date] as PropType&lt;string &#124; number &#124; Date&gt;</code> | — | ✓ |
| `time` | `Boolean` | `false` | — |
| `seconds` | `Boolean` | `false` | — |

### Rust

**Свойства** — `DateTag`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `value` | `Option<String>` | `None` | The date to render — `YYYY-M-D`, `YYYY-M-DTHH:MM[:SS]` or a decimal epoch-MILLISECONDS string (Vue: <code>Date &#124; number &#124; string</code>, required). |
| `time` | `bool` | `false` | Append the muted time segment (Vue default `false`). |
| `class` | `String` | `""` | Appended to the root span, after `hk-date-tag`. |

<!-- api:end -->

## Доступность

- Бейдж — это один строчный элемент текста, поэтому скринридер читает цифры и разделители в порядке их появления — в том же порядке, в каком их видит зрячий читатель.
- Разделители — приглушённые «чернила», а не скрытые глифы: они остаются в тексте и читаются как пунктуация этой локали.
- Сегмент времени приглушён намеренно, чтобы при сканировании строки взгляд сначала падал на дату; это по-прежнему текст, поэтому его по-прежнему объявляют.
- Пустой бейдж вообще не рендерит текст. Если отсутствующая дата важна, рендерить собственный заполнитель вызывающей стороны (строку [HkEmptyState](./empty-state.md) или «—»), а не оставлять пустой бейдж без всякого объявления.

## Связанные компоненты

- [HkStatusPill](./status-pill.md) — другое компактное строчное показание: состояние работоспособности вместо даты.
- [HkCountdownDigit](./countdown-digit.md) — часы, которые идут, для оставшихся секунд, а не для момента времени.
- [HkEmptyState](./empty-state.md) — принадлежащая вызывающей стороне обработка случая отсутствующей даты.
