---
title: Timeline Таймлайн шагов
icon: milestone
component:
  layer: layer2
  group: navigation
  order: 90
  vue: HkTimeline
  rust: Timeline
---

# Timeline Таймлайн шагов

`HkTimeline` — степпер дизайн-системы: упорядоченный ряд (или колонка) шагов, каждый из которых завершён, активен или в ожидании относительно единственного текущего ключа, соединённые коннекторами, причём завершённые шаги по желанию можно выбирать. Его индикатор служит и маркером позиции — галочка для шага, уже пройденного, номер шага иначе.

- Это степпер **шагов**, а не лента событий: он показывает прогресс через фиксированную последовательность. Примечания модуля зеркала Rust так и говорят, записывая, что отставленные оболочки ленты событий `TimelineItem` были заменены этой поверхностью степпера, а более старая агрегированная страница, рисовавшая список датированных событий, — это форма, которой этот компонент *не* является.
- `HkTimeline` ещё и шапка, которую размещает `HkStepFlow`, поэтому степпер, движущий подменяемое тело, принадлежит [StepFlow](./step-flow.md), а не собирается вручную здесь. Отдельный `Stepper` крейта — другая полоса шагов: собственное семейство классов `hk-step*`, простая пара `current` / `total` и без имён на шаг — и это не второе имя для этого.
- Шапка размещается над содержимым страницы; для содержимого, которое остаётся видимым, пока регион прокручивается, контракт закрепления — [ScrollPin](./scroll-pin.md).

## Импорт

```tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
```

```rust
use hikari_components::*;          // Timeline, TimelineProps, TimelineStep, TimelineOrientation
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```
Rust-форма — обычная функция, `Timeline(TimelineProps { … })`. Внутри `rsx!` любое свойство можно опустить; `current_key` тогда по умолчанию пустая строка, которая не совпадает ни с одним шагом и оставляет каждый шаг в ожидании — та же форма, что у Vue, когда `currentKey` ничего не называет.

Две строки импорта TSX выше стоят заметки, потому что они не симметричны. `HkTimeline` реэкспортируется из корня пакета, но типы шагов — нет: barrel экспортирует только связку `default` компонента, поэтому `TimelineStep` (и `TimelineCollapse`) приходят из собственного пути модуля компонента, `@celestia-island/hikari/components/HkTimeline`, который покрывает подпуть-экспорт пакета `./components/*`. Импорт на уровне корня `import type { TimelineStep } from "@celestia-island/hikari"` проваливает `vue-tsc` с `TS2305: Module '"@celestia-island/hikari"' has no exported member 'TimelineStep'.`

## Статус из текущего ключа

Каждый статус выводится только из `current_key`: шаги до него `completed` и рисуют галочку в индикаторе, шаг на нём `active` и несёт `aria-current="step"`, шаги после него `pending` и рисуют свой индекс с единицы. Только последний шаг помечен `data-last`, и каждый другой шаг несёт коннектор после себя.

`orientation` превращает тот же степпер в колонку — `horizontal` (по умолчанию) или `vertical` — с коннекторами, следующими за осью.

```hikari tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
import type { CSSProperties } from "vue";

const steps: TimelineStep[] = [
  { key: "draft", label: "Draft" },
  { key: "review", label: "Review" },
  { key: "publish", label: "Publish" },
];

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "560px" };

export default () => (
  <div style={column}>
    <HkTimeline steps={steps} currentKey="review" />
    <HkTimeline steps={steps} currentKey="review" orientation="vertical" />
  </div>
);
```

```hikari rust
let steps = vec![
    TimelineStep { key: "draft".to_string(), label: "Draft".to_string(), ..Default::default() },
    TimelineStep { key: "review".to_string(), label: "Review".to_string(), ..Default::default() },
    TimelineStep { key: "publish".to_string(), label: "Publish".to_string(), ..Default::default() },
];
rsx! {
    div { style: "display:grid;gap:24px;max-width:560px",
        Timeline { steps: steps.clone(), current_key: "review".to_string() }
        Timeline {
            steps: steps,
            current_key: "review".to_string(),
            orientation: TimelineOrientation::Vertical
        }
    }
}
```
## Кликабельные шаги

С `clickable` завершённый шаг, который не отключён, становится действующим: он берёт `data-clickable`, `role="button"` и `tabindex="0"` и сообщает собственный ключ по щелчку или по Enter / Space на нём. Больше ничего не слушает — активный шаг и шаги в ожидании не берут обработчика вовсе, поэтому степпер может двигаться только назад, в работу, которую пользователь уже сделал. В некликабельном степпере ни один шаг не действует, поэтому он не добавляет остановки Tab вовсе.

`disabled` — то, что держит шаг вне этого пути, не пряча его: в образце ниже есть шаг `Archive`, который пока нельзя посещать, поэтому он читается в потоке и остаётся некликабельным. Половина Rust — тот же степпер с атрибутами, обращёнными к клавиатуре, на месте, поскольку снимок никогда не выполняет обработчик.

```hikari tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";

const steps: TimelineStep[] = [
  { key: "draft", label: "Draft" },
  { key: "review", label: "Review" },
  { key: "publish", label: "Publish" },
  { key: "archive", label: "Archive", disabled: true },
];

export default () => <HkTimeline steps={steps} currentKey="publish" clickable />;
```

```hikari rust
let steps = vec![
    TimelineStep { key: "draft".to_string(), label: "Draft".to_string(), ..Default::default() },
    TimelineStep { key: "review".to_string(), label: "Review".to_string(), ..Default::default() },
    TimelineStep { key: "publish".to_string(), label: "Publish".to_string(), ..Default::default() },
    TimelineStep {
        key: "archive".to_string(),
        label: "Archive".to_string(),
        disabled: true,
        ..Default::default()
    },
];
rsx! {
    Timeline { steps: steps, current_key: "publish".to_string(), clickable: true }
}
```
## Компактное окно и где две формы различаются

`collapse` решает, что делает степпер, когда ряд не влезает в свой хост: `always` рендерит компактную форму окна (предыдущий, текущий и следующий шаги как три фиксированные ячейки, с затуханием наложения ссылки с той стороны, где ещё скрыты шаги), `never` всегда рендерит полный ряд, а `auto` сначала измеряет. Окно имеет смысл только для большего числа шагов, чем оно может показать, — таймлайн из трёх шагов есть собственное окно и остаётся в полном режиме, что бы ни говорил `collapse`.

**[D]** `auto` — единственный столбец, который две формы разделить не могут. Vue измеряет натуральную ширину ряда закадровым клоном `max-content` под `ResizeObserver`, с гистерезисом в 16px перед повторным расширением. Зеркало Rust ничего не измеряет: `collapsed` — **контролируемое свойство**, о котором сообщает хост, поэтому `auto` включает окно, только когда хост так сказал. **[D]** `nav_dir` (направление, из которого стирается компактное окно) тоже свойство вместо истории индексов; `None` оставляет `data-dir` отсутствующим, поэтому на первом рендере ничего не анимируется — ровно контракт Vue. **[D]** `TimelineStep::icon` есть у обоих типов, но не рендерится ни одним рендерером; он несётся только ради паритета типов.

```hikari tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
import type { CSSProperties } from "vue";

const steps: TimelineStep[] = [
  { key: "one", label: "Start" },
  { key: "two", label: "Build" },
  { key: "three", label: "Review" },
  { key: "four", label: "Ship" },
  { key: "five", label: "Done" },
];
const narrow: CSSProperties = { width: "260px" };

export default () => (
  <div style={narrow}>
    <HkTimeline steps={steps} currentKey="three" collapse="always" />
  </div>
);
```

```hikari rust
let steps = vec![
    TimelineStep { key: "one".to_string(), label: "Start".to_string(), ..Default::default() },
    TimelineStep { key: "two".to_string(), label: "Build".to_string(), ..Default::default() },
    TimelineStep { key: "three".to_string(), label: "Review".to_string(), ..Default::default() },
    TimelineStep { key: "four".to_string(), label: "Ship".to_string(), ..Default::default() },
    TimelineStep { key: "five".to_string(), label: "Done".to_string(), ..Default::default() },
];
rsx! {
    div { style: "width:260px",
        Timeline {
            steps: steps,
            current_key: "three".to_string(),
            collapse: TimelineCollapse::Always,
            nav_dir: Some(TimelineNavDir::Forward)
        }
    }
}
```
`collapse="always"` — переносимая форма окна: ей не нужно измерения, поэтому два образца совпадают без сообщения хоста о `collapsed`.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `steps` | `Array as PropType<TimelineStep[]>` | — | ✓ |
| `currentKey` | `String` | — | ✓ |
| `orientation` | <code>String as PropType&lt;"horizontal" &#124; "vertical"&gt;</code> | `"horizontal"` | — |
| `clickable` | `Boolean` | `false` | — |
| `collapse` | `String as PropType<TimelineCollapse>` | `"auto"` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `select` | `string` |

### Rust

**Свойства** — `Timeline`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `steps` | `Vec<TimelineStep>` | `[]` | The steps, in flow order (required upstream; empty renders no steps). |
| `current_key` | `String` | `""` | Key of the current step (required upstream; `""` matches nothing). |
| `orientation` | `TimelineOrientation` | `TimelineOrientation::Horizontal` | — |
| `clickable` | `bool` | `false` | Completed steps become selectable (`data-clickable`, `role="button"`). |
| `collapse` | `TimelineCollapse` | `TimelineCollapse::Auto` | — |
| `collapsed` | `bool` | `false` | Host-reported overflow: Vue computes this from a `ResizeObserver` + offscreen `max-content` probes; the mirror takes it as a controlled prop (see the file header's state contract). |
| `nav_dir` | `Option<TimelineNavDir>` | `None` | Direction of the last step change (Vue derives it from its own index history); `None` keeps `data-dir` absent, so nothing animates. |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |
| `on_select` | `Option<EventHandler<String>>` | `None` | Fired with the step key when a completed, enabled step is activated (Vue: `select`). |

<!-- api:end -->
## Доступность

- Активный шаг несёт `aria-current="step"`, что и позволяет пользователю скринридера поместить себя в поток, не читая каждую подпись.
- Индикатор `aria-hidden="true"`, а число или галочка внутри него — декорация; доступное имя шага — текст его подписи, поэтому называйте шаги тем, чем они являются, а не их позицией.
- В кликабельном степпере завершённые шаги берут `role="button"`, `tabindex="0"` и обработку Enter / Space; шаг, который нельзя выбрать, не входит в порядок Tab, поэтому чисто информационный степпер не добавляет остановок клавиатуры вовсе.
- Шаг `disabled` остаётся в списке и остаётся читаемым: он инертен, а не скрыт, поэтому форма потока переживает гейт.
- В компактном окне наложение ссылки `aria-hidden="true"`; три ячейки всё равно несут те же статусы и тот же маркер `aria-current`, поэтому сокращённый вид не теряет семантику — опускаются только шаги, которых нет на экране.

## Связанные компоненты

- [HkStepFlow](./step-flow.md) — степпер как шапка тела, подменяющегося между шагами.
- [Stepper](./stepper.md) — другая полоса шагов крейта: нумерованные блоки над парой `current` / `total`, без имён на шаг и без выбора.
- `HkCrossfade` — растворение на месте для подмены видов, у которых нет модели шагов.
- [ScrollPin](./scroll-pin.md) — закрепляет шапку над регионом прокрутки.
- [SectionCard](./section-card.md) — озаглавленная панель, над которой степпер обычно сидит на странице настроек.
