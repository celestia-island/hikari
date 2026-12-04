---
title: RollingNumber Прокручивающееся число
icon: binary
component:
  layer: layer1
  group: data-display
  order: 130
  vue: HkRollingNumber
  rust: RollingNumber
---

# RollingNumber Прокручивающееся число

`HkRollingNumber` рендерит значение как одну ячейку на символ, и когда цифра меняется, старая цифра выкатывается вверх, а новая вкатывается — чистый keyframe CSS, без счётчиков и зависимостей. Это показание для цифр, которые двигаются, пока пользователь смотрит на них: живой счёт токенов, таймер, баланс кредита. Всё, что не является изменившейся ASCII-цифрой, остаётся простым символом на месте, поэтому `1,234.56` сохраняет свои разделители и катятся только цифры, которые действительно сдвинулись.

- Значение режется на символы, а не на цифры: смена длины перестраивает список ячеек, и ничто не анимируется, а изменившиеся `,`, `.` или `-` меняются на месте. Катится только `/^[0-9]$/`.
- Цифра, которая никогда не меняется, — простой текст; цифра, которая должна выравниваться по разрядам в колонке, — это `tabular-nums` у [HkPrice](./price.md).
- Анимация декоративна: под `prefers-reduced-motion` прокрутка отключается, и новая цифра появляется в покое, что является тем же конечным состоянием.

## Импорт

```tsx
import { HkRollingNumber } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // RollingNumber
use hikari_components::prelude::*; // rsx!, VNode
```
Форма Vue контролируема: передайте `value` (`number | string`, обязательно) и перерендерите его, когда цифра меняется. Форма Rust — та же машина состояний по символам в застывшем кадре: она рендерит переданное ей значение, поэтому пример ниже показывает статичное показание.

## Символы и ячейки

Каждый символ — собственная ячейка, поэтому компонент никогда не угадывает, где цифры. Денежная цифра сохраняет разделительную запятую и десятичную точку обычными ячейками; часы сохраняют двоеточия; процент сохраняет знак. Катятся только цифры.

```hikari tsx
import { HkRollingNumber } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", fontSize: "28px", fontWeight: "600" };

export default () => (
  <div style={column}>
    <HkRollingNumber value="1,234.56" />
    <HkRollingNumber value="99.9%" />
    <HkRollingNumber value="04:59" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;font-size:28px;font-weight:600",
        RollingNumber { value: "1,234.56".to_string() }
        RollingNumber { value: "99.9%".to_string() }
        RollingNumber { value: "04:59".to_string() }
    }
}
```
## Что катится

Два правила решают анимацию, и оба исходят из разбиения на символы. Если число символов изменилось — `9` на `10`, `99` на `100`, — список ячеек перестраивается и ничто не анимируется, потому что нет позиции, о которой можно сказать, что она держит «ту же» цифру. Если число осталось, каждая позиция, чей символ изменился, становится катящимся слотом, несущим старую и новую цифру, а нетронутые позиции остаются в покое.

Затем прокрутка фиксируется: keyframe объявлен `forwards`, поэтому покоящийся DOM уже показывает новую цифру там, куда поставила бы её зафиксированная ячейка, а следующий рендер выдаёт обычную ячейку символа. Резерв в 350 ms фиксирует прокрутку, чей `animationend` никогда не срабатывает, — глобальный выключатель анимаций паркует keyframe на 0%, поэтому без него старая цифра оставалась бы видимой навсегда.

Анимация не может достичь застывшего снимка, поэтому пример Rust ниже рендерит зафиксированные показания; в браузере те же две цифры катились бы там, где различаются.

```hikari tsx
import { HkRollingNumber } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "32px", alignItems: "baseline", fontSize: "24px" };

export default () => (
  <div style={row}>
    <HkRollingNumber value="128" />
    <HkRollingNumber value="129" />
    <HkRollingNumber value="1,000" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:32px;align-items:baseline;font-size:24px",
        RollingNumber { value: "128".to_string() }
        RollingNumber { value: "129".to_string() }
        RollingNumber { value: "1,000".to_string() }
    }
}
```
## Ключи экземпляров

Зеркало Rust отслеживает предыдущий символ каждой ячейки вне рендера, ключуясь `instance_key`; без ключа каждый экземпляр без ключа делит один слот, поэтому два прокручивающихся числа, рендерящие разные значения, могут на мгновение показать предыдущую цифру друг друга, пока идёт прокрутка. Передавайте отдельный ключ на каждую цифру, когда такое возможно. Ключ существует только в зеркале: состояние Vue на экземпляр компонента и в свойстве не нуждается.

```hikari tsx
import { HkRollingNumber } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", fontSize: "20px" };

export default () => (
  <div style={column}>
    <HkRollingNumber value="8,231" />
    <HkRollingNumber value="16,462" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;font-size:20px",
        RollingNumber {
            value: "8,231".to_string(),
            instance_key: Some("tokens-in".to_string()),
        }
        RollingNumber {
            value: "16,462".to_string(),
            instance_key: Some("tokens-out".to_string()),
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
| `value` | <code>[Number, String] as PropType&lt;number &#124; string&gt;</code> | — | ✓ |

### Rust

**Свойства** — `RollingNumber`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `value` | `String` | `""` | The rendered text (Vue: `value`, <code>number &#124; string</code>, required there; `""` here because Rust props need a `Default`). |
| `instance_key` | `Option<String>` | `None` | Registry slot for the previous-character tracking (mirror-only; see the header's state note). |
| `class` | `String` | `""` | Host class appended last (Vue attribute fallthrough). |

<!-- api:end -->
## Доступность

- Корень — простой `<span>` с цифрами как текстом, поэтому вспомогательные технологии читают значение одной строкой (`1,234.56`), а не одним объявлением на символ. Ничто в DOM не фокусируется, и компонент не порождает событий.
- Прокрутка только декоративна: в DOM нет состояния, которое раскрывает анимация, а зафиксированная ячейка несёт тот же символ, на котором прокрутка заканчивается.
- `prefers-reduced-motion: reduce` отключает keyframe; применяется тот же путь фиксации, поэтому новая цифра на экране в любом случае.
- Дайте цифре подпись в окружающем тексте (подпись, заголовок таблицы) — сам компонент ничего не называет.

## Связанные компоненты

- [HkPrice](./price.md) — атом отображения денег, с табличными цифрами и необязательной конверсией по курсу.
- [HkShareBar](./share-bar.md) — полоса доли для разбивки «X из Y».
- [Comment](./comment.md) — блок комментария в ветке, для текста вокруг цифры.
- [HkProgressBar](./progress-bar.md) — ограниченная доля, нарисованная полосой, а не цифрами.
- [HkSpinner](./spinner.md) — неопределённый индикатор «всё ещё работает», когда числу пока нечего показать.
