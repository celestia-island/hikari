---
title: ShareBar Полоса доли
icon: chart-gantt
component:
  layer: layer1
  group: data-display
  order: 150
  vue: HkShareBar
  rust: ShareBar
---

# ShareBar Полоса доли

`HkShareBar` — горизонтальная полоса доли: подпись строки, дорожка с заливкой, чья ширина равна `value / total`, и подпись, которая является сырым значением, если ты не передашь предварительно отформатированный текст. Это строка «X из Y» таблицы использования, панели квоты или любого списка разбивки — форма, отвечающая на вопрос «какую часть целого составляет эта строка».

- Процент — единственное, что рисует полоса: `percentOverride` задаёт его напрямую (0–100), когда число, которое держит хост, уже является долей; иначе это `value / total`, а `total` не больше нуля читается как 0.
- Ограниченное количество, нарисованное полосой с подписью и статусом, — это [HkProgressBar](./progress-bar.md); полоса доли всегда одна строка сравнения.
- Одна цифра без итога принадлежит [HkRollingNumber](./rolling-number.md) или [HkPrice](./price.md); полоса существует, чтобы её читали в сравнении с соседями.

## Импорт

```tsx
import { HkShareBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ShareBar, ShareBarProps
use hikari_components::prelude::*; // rsx!, VNode
```

Форма Vue неуправляемая и не держит состояния: каждое число выводится из свойств при каждом рендере, поэтому изменённое `value` просто перерисовывает заливку. Форма Rust выводит ту же геометрию из тех же свойств.

## Доля от целого

`value` — числитель, `total` — знаменатель, а ширина заливки — зажатый процент с сохранённой дробью (`1 / 3` заполняет `33.333…%`, а не `33%`) — таблица стилей анимирует ширину, поэтому округлённое значение наглядно рассинхронизировало бы заливку с подписью. Подпись — сырое `value` через `toLocaleString()`, отсюда группировка в `8,231`.

```hikari tsx
import { HkShareBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkShareBar label="glm-5.2" value={8231} total={20000} />
    <HkShareBar label="glm-5.3" value={5210} total={20000} />
    <HkShareBar label="other" value={6559} total={20000} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px;max-width:420px",
        ShareBar { label: "glm-5.2".to_string(), value: 8231.0, total: 20000.0 }
        ShareBar { label: "glm-5.3".to_string(), value: 5210.0, total: 20000.0 }
        ShareBar { label: "other".to_string(), value: 6559.0, total: 20000.0 }
    }
}
```

## Подписи и цвет

`caption` — предварительно отформатированный текст, и он побеждает сырое число, что и нужно таблице использования, показывающей `41%` вместо `8,231`. `color` закрашивает заливку любым цветом CSS вместо основного цвета таблицы стилей; опусти его, чтобы сохранить «чернила» темы. Оба только презентационные — объявление всегда использует подпись и долю с одним знаком после запятой.

Rust-зеркало рендерит резервное число подписи в сгруппированной форме en-US, потому что в крейте нет таблицы локалей, к которой можно обратиться; Vue-хост без локали печатает те же цифры.

```hikari tsx
import { HkShareBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkShareBar label="used" value={8231} total={20000} caption="41%" />
    <HkShareBar label="cached" value={1200} total={20000} caption="1,200" color="#16a34a" />
    <HkShareBar label="free" value={0} total={20000} caption="0%" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px;max-width:420px",
        ShareBar {
            label: "used".to_string(),
            value: 8231.0,
            total: 20000.0,
            caption: Some("41%".to_string()),
        }
        ShareBar {
            label: "cached".to_string(),
            value: 1200.0,
            total: 20000.0,
            caption: Some("1,200".to_string()),
            color: Some("#16a34a".to_string()),
        }
        ShareBar { label: "free".to_string(), value: 0.0, total: 20000.0, caption: Some("0%".to_string()) }
    }
}
```

## Переопределение процента

`percentOverride` целиком пропускает деление и зажимается в 0–100: используй его, когда хост уже держит долю (`41.2`), а сырая пара `value` / `total` — не то число, которое полоса должна нарисовать. Отрицательное или больше 100 переопределение зажимается, а не рисуется за пределами дорожки.

Rust-зеркало расширяет полосу необязательным путём копирования (`on_copy`): передача обработчика превращает строку в поверхность активации, срабатывающую с собственным доступным текстом полосы по клику, Enter или Space. У полосы Vue нет собственного элемента копирования, поэтому у этого свойства нет аналога во Vue.

```hikari tsx
import { HkShareBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkShareBar label="quota" value={1} total={4} percentOverride={80} caption="80%" />
    <HkShareBar label="clamped" value={1} total={4} percentOverride={250} caption="100%" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px;max-width:420px",
        ShareBar {
            label: "quota".to_string(),
            value: 1.0,
            total: 4.0,
            percent_override: Some(80.0),
            caption: Some("80%".to_string()),
        }
        ShareBar {
            label: "clamped".to_string(),
            value: 1.0,
            total: 4.0,
            percent_override: Some(250.0),
            caption: Some("100%".to_string()),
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
| `label` | `String` | — | ✓ |
| `value` | `Number` | — | ✓ |
| `total` | `Number` | — | ✓ |
| `caption` | `String` | `undefined` | — |
| `percentOverride` | `Number` | `undefined` | — |
| `color` | `String` | `undefined` | — |

### Rust

**Свойства** — `ShareBar`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `label` | `String` | `""` | The row label (Vue: required `label`). |
| `value` | `f64` | `0.0` | The numerator (Vue: required `value`). |
| `total` | `f64` | `0.0` | The denominator (Vue: required `total`). |
| `caption` | `Option<String>` | `None` | Pre-formatted value text; defaults to the raw number. |
| `percent_override` | `Option<f64>` | `None` | 0–100 override for the bar width; defaults to `value / total`. |
| `color` | `Option<String>` | `None` | Bar fill colour (any CSS colour); defaults to the sheet's primary. |
| `on_copy` | `Option<EventHandler<String>>` | `None` | Clipboard path (see the file header): fires with the bar's accessible text. |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |

<!-- api:end -->

## Доступность

- Корень — `role="img"` с `aria-label="<label>: <share>%"`, один знак после запятой (`glm-5.2: 41.2%`), поэтому полоса объявляется как одна цифра, а не как три разрозненных span.
- Подпись строки — простой текст с `title`, поэтому усечённая подпись остаётся читаемой при наведении; подпись — приглушённый текст с табличными цифрами.
- Ничто в каноническом узле не фокусируемо, и ни одно событие не испускается, поэтому полоса не добавляет точки в порядок Tab.
- Расширение Rust `on_copy` меняет роль на `button` и добавляет `tabindex="0"`: строка тогда отвечает на Enter и Space, а нагрузка, которую она испускает, — та же строка, что и её `aria-label`, поэтому контракт копирования не может разойтись с объявлением. Используй его только там, где строку задумано делать активируемой.
- Цвет декоративен: доля в тексте, и никогда не передаётся одной лишь заливкой.

## Связанные компоненты

- [HkRollingNumber](./rolling-number.md) — живое показание, чьи цифры прокручиваются при изменении значения.
- [HkPrice](./price.md) — одна сумма, отформатированная с точностью своей валюты.
- [HkProgressBar](./progress-bar.md) — подписанное ограниченное количество с собственной семантикой статуса.
- [Comment](./comment.md) — блок комментария для текста рядом со строкой разбивки.
