---
title: ProgressRing Кольцо прогресса
icon: circle-dot-dashed
component:
  layer: layer1
  group: feedback
  order: 30
  vue: HkProgressRing
  rust: ProgressRing
---

# ProgressRing Кольцо прогресса

`HkProgressRing` — круговая дуга прогресса: обведённое кольцо вокруг необязательного центра, размером в пикселях, с «чернилами» `success` / `exception`, необязательной фоновой дорожкой, центрированным процентом и слотом для всего, что вызывающий захочет в середине.

- Доля, читающаяся как длина, — задача с настоящими шагами, передача файла, разбивка хранилища — это [HkProgressBar](./progress-bar.md), где глаз оценивает оставшуюся дорожку с одного взгляда.
- У работы без измеримой доли нет дуги для рисования: используйте [HkSpinner](./spinner.md) вместо кольца, застывшего на нуле.

## Импорт

```tsx
import { HkProgressRing } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ProgressRing, ProgressRingVariant, ProgressRingSegment
use hikari_components::prelude::*; // rsx!, VNode
```
## Значение, размер и вариант

`value` — процент 0–100; `pct` переопределяет его, когда у вызывающего уже есть округлённая цифра. `size` — внешний диаметр в пикселях, `strokeWidth` — толщина полосы: геометрия вычисляется из этих двух, поэтому любая пара рисует чистое кольцо. `variant` перекрашивает дугу: `normal` (по умолчанию), `success` или `exception`. `showTrack` рисует фоновый круг; выключите его, когда кольцо сидит на собственной шкале.

```hikari tsx
import { HkProgressRing } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkProgressRing value={25} />
    <HkProgressRing value={60} variant="success" />
    <HkProgressRing value={80} variant="exception" size={80} strokeWidth={6} />
    <HkProgressRing value={45} showTrack={false} size={64} strokeWidth={10} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:center",
        ProgressRing { value: 25.0 }
        ProgressRing { value: 60.0, variant: ProgressRingVariant::Success }
        ProgressRing { value: 80.0, variant: ProgressRingVariant::Exception, size: 80.0, stroke_width: 6.0 }
        ProgressRing { value: 45.0, show_track: false, size: 64.0, stroke_width: 10.0 }
    }
}
```
## Центр

`showLabel` печатает округлённый процент размером в пятую часть диаметра кольца. Слот по умолчанию заменяет его вашим содержимым — галочка, когда передача завершилась, счёт, подпись, — и это форма, к которой стоит обратиться, когда одно число не говорит, что измеряет кольцо. В зеркале Rust этот слот — элементное свойство `overlay`, а присутствующий оверлей подавляет встроенную подпись точно как во Vue.

```hikari tsx
import { HkProgressRing, HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkProgressRing value={72} showLabel />
    <HkProgressRing value={100} variant="success">
      <HkIcon name="Check" size={24} />
    </HkProgressRing>
    <HkProgressRing value={38} size={96} strokeWidth={10}>
      <span>38/100</span>
    </HkProgressRing>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:center",
        ProgressRing { value: 72.0, show_label: true }
        ProgressRing {
            value: 100.0,
            variant: ProgressRingVariant::Success,
            overlay: Some(rsx! { Icon { icon: MdiIcon::Check, size: 24 } }),
        }
        ProgressRing { value: 38.0, size: 96.0, stroke_width: 10.0, overlay: Some(rsx! { span { "38/100" } }) }
    }
}
```
## Сегменты

`segments` рисует по одной дуге на запись вместо одной заливки: каждое значение — процент от всего кольца, дуги выкладываются голова к хвосту, а между соседними дугами вырезается промежуток в один процент, чтобы они никогда не соприкасались. Значения зажимаются тем, что осталось до 100%, а дуги, схлопнувшиеся в ничто, пропускаются. `value`, `pct` и `variant` в этом режиме игнорируются, а доступный итог становится суммой сегментов. Цвет едет встроенным `stroke`, поэтому `rgb(var(--x) / a)` разрешается.

```hikari tsx
import { HkProgressRing } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const parts = [
  { value: 45 },
  { value: 25, color: "rgb(34 197 94)" },
  { value: 15, color: "rgb(59 130 246)" },
];
const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkProgressRing segments={parts} showLabel size={120} />
    <HkProgressRing segments={parts} showTrack={false} size={72} strokeWidth={8} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:center",
        ProgressRing {
            show_label: true,
            size: 120.0,
            segments: Some(vec![
                ProgressRingSegment { value: 45.0, ..Default::default() },
                ProgressRingSegment {
                    value: 25.0,
                    color: Some("rgb(34 197 94)".to_string()),
                    ..Default::default()
                },
                ProgressRingSegment {
                    value: 15.0,
                    color: Some("rgb(59 130 246)".to_string()),
                    ..Default::default()
                },
            ]),
        }
        ProgressRing {
            show_track: false,
            size: 72.0,
            stroke_width: 8.0,
            segments: Some(vec![
                ProgressRingSegment { value: 45.0, ..Default::default() },
                ProgressRingSegment {
                    value: 25.0,
                    color: Some("rgb(34 197 94)".to_string()),
                    ..Default::default()
                },
                ProgressRingSegment {
                    value: 15.0,
                    color: Some("rgb(59 130 246)".to_string()),
                    ..Default::default()
                },
            ]),
        }
    }
}
```
## Доступность

- Корень — это `progressbar`: он публикует `aria-valuenow` (процент или сумму сегментов), минимум 0 и максимум 100, поэтому кольцу не нужна отдельная подпись, чтобы быть читаемым.
- Дуга вырезается из полного круга смещением штриха, а значит, значение переживает масштабирование и печать при любом размере в пикселях — в кольце ничто не передаёт число одним только цветом.
- В режиме сегментов итог округляется до одного десятичного и зажимается в 100; сами дуги по отдельности не объявляются.
- Кольцо неинтерактивно; оно не берёт ни фокуса, ни ввода с клавиатуры.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `value` | `Number` | `0` | — |
| `pct` | `Number` | `undefined` | — |
| `size` | `Number` | `120` | — |
| `strokeWidth` | `Number` | `8` | — |
| `variant` | <code>String as PropType&lt;"normal" &#124; "success" &#124; "exception"&gt;</code> | `"normal"` | — |
| `showLabel` | `Boolean` | `false` | — |
| `showTrack` | `Boolean` | `true` | — |
| `segments` | `Array as PropType<HProgressRingSegment[]>` | `undefined` | — |

### Rust

**Свойства** — `ProgressRing`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | Ring value 0-100 (Vue default 0). |
| `pct` | `Option<f64>` | `None` | Explicit percentage override (Vue: `pct` wins over `value`). |
| `size` | `f64` | `120.0` | Outer ring diameter in px (default 120). |
| `stroke_width` | `f64` | `8.0` | Stroke width in px (default 8). |
| `variant` | `ProgressRingVariant` | `ProgressRingVariant::Normal` | Fill ink flavor. |
| `show_label` | `bool` | `false` | Render the centered percentage label (suppressed when `overlay` is present, like Vue's default-slot check). |
| `show_track` | `bool` | `true` | Render the background track circle (false for overlay-only use). |
| `segments` | `Option<Vec<ProgressRingSegment>>` | `None` | Segmented mode: when `Some` (an empty vec included) each segment is its own arc; `value`/`pct`/`variant` are ignored. |
| `overlay` | `Option<Element>` | `None` | Centered overlay content (Vue: the default slot). |

<!-- api:end -->
## Связанные компоненты

- [HkProgressBar](./progress-bar.md) — та же доля дорожкой, с сегментами и строкой подписи.
- [HkSpinner](./spinner.md) — неопределённый индикатор занятости там, где кольцо читалось бы как застрявшее.
- [HkSkeleton](./skeleton.md) — форма-плейсхолдер того, что измеряет кольцо.
- [HkEmptyState](./empty-state.md) — панель, показываемая, когда ожидание кончается ничем.
- [HkIconButton](./icon-button.md) — триггер только со значком, когда кольцо должно сидеть внутри кнопки.
