---
title: Бейдж скорости
icon: activity
component:
  layer: layer1
  group: data-display
  order: 115
  vue: HkRateTag
  rust: RateTag
---

# RateTag

`HkRateTag` — индикатор скорости передачи: одна горизонтальная строка с ярким числом `formatBytes` (шкала IEC — B / KiB / MiB / GiB, tabular-nums), за которым следует приглушённая пара единиц «/s» — например, `1.2 MiB/s`. Это универсальная бизнес-деталь, а не поле формы: хосты показывают компактные скорости построчно в таблицах, доках и строках статуса, и число следует за prop в реальном времени.

- Значение — чистый результат `formatBytes` для величины; «в секунду» несут приглушённые сегменты единицы.
- Не-конечный или отрицательный ввод рендерит детерминированное `0 B`; полная строка `0 B/s` всё равно рисуется — пустое состояние принадлежит вызывающему.
- Индикатор БЕЗ оболочки: паддинг, фон и радиус принадлежат обёртке — в доке это `HkTag size="sm"`.

## Импорт

```tsx
import { HkRateTag } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // RateTag
use hikari_components::prelude::*; // rsx!, VNode
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `bytesPerSecond` | `Number as PropType<number>` | — | ✓ |

### Rust

**Свойства** — `RateTag`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `bytes_per_second` | `f64` | `0.0` | Bytes per second; non-finite / negative renders the deterministic "0 B" value. |

<!-- api:end -->

## Использование — чип скорости в доке

Первый потребитель — док загрузки рабочего пространства: строки загрузок размещают индикатор у правого края строки, внутри `HkTag size="sm"`, чтобы скорость читалась в одном и том же визуальном адресе в каждой строке.

```hikari tsx
import { HkRateTag, HkTag } from "@celestia-island/hikari";

export default () => (
  <HkTag size="sm" class="s-loading-dock__speed" aria-hidden="true">
    <HkRateTag bytesPerSecond={1258291.2} />
  </HkTag>
);
```