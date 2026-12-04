---
title: StatusPill Пилюля статуса
icon: activity
component:
  layer: layer1
  group: data-display
  order: 90
  vue: HkStatusPill
  rust: StatusPill
---

# StatusPill Пилюля статуса

`HkStatusPill` — компактный индикатор здоровья для всего, у чего есть живость: соединение хаба, граничный узел, станция. Одна пилюля несёт цветную точку, необязательное слово рядом с ней, необязательную задержку кругового обхода и необязательную версию — и ничего больше, поэтому она может сидеть в строке шапки, в ячейке таблицы или в списке узлов.

- Пилюля отвечает «работает ли и как далеко»; когда здоровью нужен заголовок, строка состояния и замыкающее действие, эта строка — [HkStatusRow](./status-row.md).
- Состояние, которое нужно объявить вежливо, принадлежит `role="status"` пилюли; состояние, которое на самом деле счёт или бейдж, принадлежит подписи, а не здесь.
- Одна точка ничего не говорит скринридеру: давайте пилюле `label` всякий раз, когда состояние важно.

## Импорт

```tsx
import { HkStatusPill } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StatusPill, StatusPillState
use hikari_components::prelude::*; // rsx!, VNode
```
## Состояния

Четыре состояния, по умолчанию `unknown`: `ok` (живая точка пульсирует), `warn`, `error` и `unknown`. Состояние — чистый CSS-модификатор на корне — пилюля не держит собственного состояния, — поэтому цвет точки, пульс и его отказ под уменьшенное движение все следуют из класса.

```hikari tsx
import { HkStatusPill } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkStatusPill state="ok" label="hub" />
    <HkStatusPill state="warn" label="edge-2" />
    <HkStatusPill state="error" label="edge-3" />
    <HkStatusPill state="unknown" label="station-7" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-wrap:wrap;gap:12px;align-items:center",
        StatusPill { state: StatusPillState::Ok, label: "hub".to_string() }
        StatusPill { state: StatusPillState::Warn, label: "edge-2".to_string() }
        StatusPill { state: StatusPillState::Error, label: "edge-3".to_string() }
        StatusPill { state: StatusPillState::Unknown, label: "station-7".to_string() }
    }
}
```
## Показания задержки и версии

`latencyMs` добавляет цифру кругового обхода с единицей `ms`; `version` добавляет версию сервиса. Оба заперты на присутствии: задержка `0` — настоящее показание и рендерится, тогда как отсутствующая задержка не рендерит ничего вовсе. Пустой `label` или `version` тоже не рендерит span.

Единица приходит из таблицы i18n (ключ Vue `hikari::statusPill.ms`, ключ Rust `components.hk.statusPill.ms`), оба по умолчанию с ведущим пробелом, чтобы число и единица делили один span.

```hikari tsx
import { HkStatusPill } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkStatusPill state="ok" label="online" latencyMs={34} version="0.2.0" />
    <HkStatusPill state="warn" label="degraded" latencyMs={180} />
    <HkStatusPill state="error" label="offline" />
    <HkStatusPill state="unknown" latencyMs={0} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-wrap:wrap;gap:12px;align-items:center",
        StatusPill {
            state: StatusPillState::Ok,
            label: "online".to_string(),
            latency_ms: Some(34.0),
            version: "0.2.0".to_string(),
        }
        StatusPill {
            state: StatusPillState::Warn,
            label: "degraded".to_string(),
            latency_ms: Some(180.0),
        }
        StatusPill { state: StatusPillState::Error, label: "offline".to_string() }
        StatusPill { latency_ms: Some(0.0) }
    }
}
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `state` | `String as PropType<PillState>` | `"unknown"` | — |
| `label` | `String` | `""` | — |
| `latencyMs` | `Number` | `undefined` | — |
| `version` | `String` | `undefined` | — |

### Rust

**Свойства** — `StatusPill`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `state` | `StatusPillState` | `StatusPillState::Unknown` | The health state (Vue default `unknown`). |
| `label` | `String` | `""` | Text beside the dot (Vue default `""`; empty renders no label span). |
| `latency_ms` | `Option<f64>` | `None` | Round-trip latency in milliseconds; `None` = unknown (Vue: `undefined`). |
| `version` | `String` | `""` | Service version string; empty = unknown (Vue: `undefined`). |

<!-- api:end -->
## Доступность

- Корень — `span` с `role="status"`, поэтому смена состояния объявляется как обновление live region, а не как декорация.
- Точка `aria-hidden="true"`; доступное содержимое — подпись, задержка и текст версии, в этом порядке.
- Пилюля без подписи всё равно объявляет что-то только через эти показания. Когда само состояние важно пользователю скринридера, передавайте `label` — цвет точки ему недоступен.
- Пульс `ok` — только анимация: медиазапрос уменьшенного движения его останавливает, и состояние остаётся читаемым статичной точкой и подписью.

## Связанные компоненты

- [HkStatusRow](./status-row.md) — полная строка карточки статуса: рейка, чип, заголовок со строкой состояния и необязательное действие.
- [HkIconChip](./icon-chip.md) — декоративный ведущий глиф, используемый внутри строк и карточек.
- [HkTagDotRow](./tag-dot-row.md) — та же идея компактной строки, но как элемент управления-переключатель, а не как показание.
