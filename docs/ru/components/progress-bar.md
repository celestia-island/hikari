---
title: Полоса прогресса
icon: arrow-right-to-line
component:
  layer: layer1
  group: feedback
  order: 20
  vue: HkProgressBar
  rust: ProgressBar
---

# ProgressBar Полоса прогресса

`HkProgressBar` — горизонтальная дорожка прогресса: одна заливка внутри скруглённого рельса, с тремя статусными «чернилами», тремя высотами дорожки, необязательной строкой подписи и сегментированным режимом для полос, показывающих, как разделено целое, а не насколько продвинулась одна задача.

- Единичная доля внутри круглой плитки — балл, бейдж квоты, кольцо загрузки на панели инструментов — это [HkProgressRing](./progress-ring.md), который читается в размерах, где дорожка была бы полоской.
- Операция с неизвестной длительностью объявляется [HkSpinner](./spinner.md) или телом [HkLoadingVeil](./loading-veil.md); полоса без `value` уже рисует неопределённую развёртку, но она ничего не говорит о том, что происходит.

## Импорт

```tsx
import { HkProgressBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ProgressBar, ProgressBarStatus, ProgressBarSize, ProgressBarSegment
use hikari_components::prelude::*; // rsx!, VNode
```
## Значение, вторичная заливка и статус

`value` читается против `max` (по умолчанию `100`) и зажимается в 0–100%, поэтому вызывающий может передать байты, строки или минуты и оставить арифметику полосе. `secondary` рисует буферизованную заливку за основной — форма загрузки, где светлая заливка это то, что подтвердил сервер. `status` выбирает «чернила»: `loading` (по умолчанию), `done` или `error`. Последний этап ещё и показывает `size="md"` — одну из трёх высот дорожки (`xs`, `sm` — по умолчанию — и `md`), описанных в разделе о размерах ниже.

```hikari tsx
import { HkProgressBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkProgressBar value={40} />
    <HkProgressBar value={60} secondary={80} />
    <HkProgressBar value={100} status="done" />
    <HkProgressBar value={30} status="error" size="md" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        ProgressBar { value: Some(40.0) }
        ProgressBar { value: Some(60.0), secondary: Some(80.0) }
        ProgressBar { value: Some(100.0), status: ProgressBarStatus::Done }
        ProgressBar { value: Some(30.0), status: ProgressBarStatus::Error, size: ProgressBarSize::Md }
    }
}
```
## Размеры и строка подписи

`size` задаёт высоту рельса: `xs`, `sm` (по умолчанию) и `md`. С `showLabel` над дорожкой сидит строка подписи — округлённый процент по умолчанию или то, что говорит `label`, — так в неё попадают имя задачи или «12 of 20 files». Оставьте `value` незаданным, и дорожка вместо этого прогоняет неопределённую развёртку (последний этап ниже).

```hikari tsx
import { HkProgressBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkProgressBar value={12} max={40} size="xs" />
    <HkProgressBar value={12} max={40} size="sm" showLabel label="Uploading photos" />
    <HkProgressBar value={12} max={40} size="md" showLabel />
    <HkProgressBar />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        ProgressBar { value: Some(12.0), max: 40.0, size: ProgressBarSize::Xs }
        ProgressBar {
            value: Some(12.0),
            max: 40.0,
            size: ProgressBarSize::Sm,
            show_label: true,
            label: Some("Uploading photos".to_string()),
        }
        ProgressBar { value: Some(12.0), max: 40.0, size: ProgressBarSize::Md, show_label: true }
        ProgressBar {}
    }
}
```
## Сегменты

`segments` переключает дорожку на блоки: каждая запись — процент от целого, выложенный слева направо в заданном порядке, с любым CSS-цветом — включая синтаксис пространства `rgb(var(--x) / a)`, чтобы разрешались переменные CSS. Записи не должны суммироваться выше 100. Сегментированный режим игнорирует `status` и не имеет одного значения для печати, поэтому показывается только явный `label`. В Rust пустой вектор всё равно выбирает режим, точно как пустой массив во Vue.

```hikari tsx
import { HkProgressBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const parts = [
  { value: 50 },
  { value: 25, color: "rgb(34 197 94)" },
  { value: 15, color: "rgb(59 130 246 / 0.6)" },
];
const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkProgressBar segments={parts} size="md" showLabel label="Storage by account" />
    <HkProgressBar segments={[{ value: 70 }]} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        ProgressBar {
            size: ProgressBarSize::Md,
            show_label: true,
            label: Some("Storage by account".to_string()),
            segments: Some(vec![
                ProgressBarSegment { value: 50.0, ..Default::default() },
                ProgressBarSegment {
                    value: 25.0,
                    color: Some("rgb(34 197 94)".to_string()),
                    ..Default::default()
                },
                ProgressBarSegment {
                    value: 15.0,
                    color: Some("rgb(59 130 246 / 0.6)".to_string()),
                    ..Default::default()
                },
            ]),
        }
        ProgressBar {
            segments: Some(vec![ProgressBarSegment { value: 70.0, ..Default::default() }]),
        }
    }
}
```
## Доступность

- Дорожка не выставляет собственной роли ARIA: полоса, несущая число, должна сказать об этом текстом. Используйте `showLabel` со своим `label` («12 of 40 files»), а не полагайтесь на ширину заливки.
- Не опирайтесь на одни «чернила» статуса: `done` и `error` стоит ещё и назвать в окружающем тексте или подписи, потому что цвет заливки — единственное различие.
- Неопределённая развёртка ничего не говорит о прогрессе или длительности — дополните её короткой строкой текста о том, что идёт.
- Сегменты — декоративные ломти одного целого; дайте полосе подпись, называющую итог, потому что вспомогательные технологии не могут сложить ширины блоков.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `value` | `Number` | `null` | — |
| `secondary` | `Number` | `null` | — |
| `max` | `Number` | `100` | — |
| `status` | `String as PropType<ProgressBarStatus>` | `"loading"` | — |
| `size` | <code>String as PropType&lt;"xs" &#124; "sm" &#124; "md"&gt;</code> | `"sm"` | — |
| `showLabel` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |
| `segments` | `Array as PropType<HProgressBarSegment[]>` | `undefined` | — |
| `overValue` | `Number` | `null` | — |
| `overspendLabel` | `String` | `undefined` | — |
| `overspendTone` | `String as PropType<OverspendTone>` | `"muted"` | — |
| `ghost` | `Boolean` | `false` | — |
| `debounceMs` | `Number` | `0` | — |
| `monotone` | `Boolean` | `false` | — |

### Rust

**Свойства** — `ProgressBar`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `value` | `Option<f64>` | `None` | Determinate fill percentage input, scaled by `max`. |
| `secondary` | `Option<f64>` | `None` | Secondary (buffered) fill behind the primary one. |
| `max` | `f64` | `100.0` | The `value`/`secondary` scale denominator (default 100). |
| `status` | `ProgressBarStatus` | `ProgressBarStatus::Loading` | Fill ink. |
| `size` | `ProgressBarSize` | `ProgressBarSize::Sm` | Track size (`data-size`). |
| `show_label` | `bool` | `false` | Render the label line above the track. |
| `label` | `Option<String>` | `None` | Explicit label text; when empty the rounded percentage shows (and segments mode shows nothing without it). |
| `segments` | `Option<Vec<ProgressBarSegment>>` | `None` | Segmented mode: when `Some` (an empty vec included) the track renders one block per segment instead of the value/secondary fills. |
| `over_value` | `Option<f64>` | `None` | Overspend amount, in the same unit as `value`/`max`: how far the measured quantity runs past `max`. |
| `overspend_label` | `Option<String>` | `None` | Caption for the overspend stretch ("超支 0.8 度"). |
| `overspend_tone` | `ProgressBarOverspendTone` | `ProgressBarOverspendTone::Muted` | Overspend block tone; see `ProgressBarOverspendTone`. |
| `ghost` | `bool` | `false` | Trailing ghost layer (determinate value mode): a half-strength primary fill under the solid one, whose width rides the trail position prop. |
| `debounce_ms` | `u32` | `0` | Debounce window (ms) for value changes, host-side: the first change of a burst applies immediately, everything landing inside the window coalesces into one trailing apply. |
| `monotone` | `bool` | `false` | Hold the displayed value at its running maximum - progress only ever moves forward while the pass runs; a None value clears the hold. |
| `trail` | `Option<f64>` | `None` | The ghost layer's position in pct units, as animated by the host's clock (exponential approach toward value). |

<!-- api:end -->
## Связанные компоненты

- [HkProgressRing](./progress-ring.md) — та же доля дугой, для бейджей и компактных плиток.
- [HkSpinner](./spinner.md) — встроенный индикатор занятости для работы без измеримой ширины.
- [HkLoadingVeil](./loading-veil.md) — блокирующий оверлей, когда ждёт вся страница.
- [HkSkeleton](./skeleton.md) — форма-плейсхолдер содержимого, которое ещё грузится.
- [HkEmptyState](./empty-state.md) — что показывает регион, когда загрузка завершилась пустой.
