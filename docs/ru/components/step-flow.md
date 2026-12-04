---
title: StepFlow Поток шагов
icon: flag
component:
  layer: layer2
  group: navigation
  order: 80
  vue: HkStepFlow
  rust: StepFlow
---

# StepFlow Поток шагов

`HkStepFlow` — контейнер для многошаговой формы или тела мастера: необязательный заголовок шагов, привязанный к текущему шагу, над сценой, которая сменяет содержимое одного шага следующим с учётом направления. Заголовок — это сам пошаговый компонент `HkTimeline`, поэтому строка «где я» и средство «вернуться туда» приходят из того же компонента, который использует остальное приложение, а не из второго, чуть иного.

- Для заголовка самого по себе — строки прогресса только для чтения или выбираемого пошагового компонента без тела — используй [HkTimeline](./timeline.md).
- Две части содержимого, которые меняются вовсе без модели шагов, — это `HkCrossfade`; этот же компонент ещё и выводит, ставит на сцену и анимирует заголовок вместе с обменом.
- Диалог настроек, у которого случайно есть шаги, компонует этот компонент, а не переписывает обмен; поверхности настроек — то место, куда смотреть, когда поток живёт внутри листа.

## Импорт

```tsx
import { HkStepFlow, type StepFlowSlotProps } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StepFlow, StepFlowProps, StepFlowSwap, TimelineStep, TimelineCollapse
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Форма Rust — это обычная функция, `StepFlow(StepFlowProps { … })`. У каждого свойства есть значение по умолчанию Rust, поэтому внутри `rsx!` ничего не обязательно — `steps` и `current_key` обязательны только на стороне Vue (здесь `[]` и `""`); `collapse` по умолчанию `auto`, а хореографией тел управляет хост (см. последний раздел).

## Заголовок и сцена

`steps` — это поток по порядку (`key`, `label` и необязательный `disabled`), а `current_key` называет шаг на сцене. Заголовок выводит статус каждого шага из этой пары в точности как `HkTimeline`: шаги до текущего завершены, текущий активен и несёт `aria-current="step"`, остальные ожидают. `timeline_clickable` делает завершённые шаги выбираемыми и сообщает о выборе через `update:modelValue` — так пользователь возвращается к более раннему шагу.

`hide_timeline` убирает заголовок и оставляет сцену, для потока, чьи шаги названы в другом месте. `collapse` передаётся заголовку без изменений; заметь, что заголовок принимает свою компактную форму окна из трёх ячеек только при `collapse` равном `always`, потому что `auto` нужно измерение, которого поток не делает.

`direction` управляет сдвигом: ход вперёд вдвигает новое тело с ведущей стороны, ход назад — с завершающей. В TSX компонент выводит его из собственной истории индексов; в зеркале Rust это свойство, которое ты подаёшь сам, — `step_flow_direction_from_keys` — то, что нужно вызвать для вывода.

```hikari tsx
import { HkStepFlow } from "@celestia-island/hikari";
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
import type { CSSProperties } from "vue";

const steps: TimelineStep[] = [
  { key: "account", label: "Account" },
  { key: "profile", label: "Profile" },
  { key: "review", label: "Review" },
];

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "520px" };

export default () => (
  <div style={column}>
    <HkTimeline steps={steps} currentKey="profile" clickable />
    <HkStepFlow steps={steps} modelValue="profile" />
  </div>
);
```

```hikari rust
let steps = vec![
    TimelineStep { key: "account".to_string(), label: "Account".to_string(), ..Default::default() },
    TimelineStep { key: "profile".to_string(), label: "Profile".to_string(), ..Default::default() },
    TimelineStep { key: "review".to_string(), label: "Review".to_string(), ..Default::default() },
];
rsx! {
    StepFlow {
        steps: steps,
        current_key: "profile".to_string(),
        timeline_clickable: true,
        div { style: "display:grid;gap:8px;max-width:320px",
            span { "Name the workspace and pick its region." }
        }
    }
}
```

Половина TSX показывает поток рядом с голым [HkTimeline](./timeline.md), который он содержит — те же три шага, тот же текущий ключ, так что заголовок, который отрисовывает поток, видимо является пошаговым компонентом, который использует остальное приложение. Половина Rust — это поток на его втором шаге, с заданным `timeline_clickable`, чтобы завершённый шаг заголовка принял свой контракт кнопки; голый `HkTimeline` рядом с ним в TSX — тот же заголовок, который рисует поток.

## Обмен: сдвиг, затем морфинг

Смена шага играет двумя последовательными окнами. В окне **сдвига** старое тело выезжает, пока новое выезжает внутрь, оба тащат заголовок за собой, а у таблицы стилей хоста просят остаться замороженной по высоте; в окне **морфинга** старый узел перерабатывается, а таблице стилей отдаётся её новая высота, чтобы сгиб, если он есть, проходил один. Два окна разделены намеренно: одна конкурентная анимация оставляла телефонные GPU позади и проявлялась как вспышки всего региона.

`data-direction` сцены — `forward` или `back`, а классы тела ставят переход (`hk-stepflow-enter-from` на входящем теле во время сдвига, `hk-stepflow-leave-to` на уходящем). Уменьшенное движение и хост без таблицы стилей оба успокаиваются мгновенно, без сдвига и без таймеров, которые могли бы его пережить.

**[D]** Зеркало Rust — это чистая машина состояний этой хореографии, и она не сохраняет ни одного таймера, измерения или ref Vue. Оно принимает весь обмен как одно значение: `swap` (`Some(StepFlowSwap::slide(leaving_key))` открывает окно сдвига, `settle()` переводит в окно морфинга, `None` — простой) и отрисовывает уходящее тело из `leaving_children`. Помощники, которые это решают, экспортированы — `step_flow_begin_swap`, `step_flow_direction_from_keys`, `step_flow_bodies`, `step_flow_body_classes`, — а `step_flow_is_complete` / `step_flow_completed_count` отвечают на вопрос «завершён ли поток» для любого средства завершения, которое нарисует хост. **[D]** `data-body-id` в Vue — монотонный счётчик монтирования, но у зеркала нет идентичностей монтирования, поэтому оно несёт порядковый номер стадии тела вместо него (`0` для уходящего тела, `1` для текущего). **[D]** Пользовательское событие `hk-stepflow-swap` с измеренной дельтой высоты не имеет аналога в Rust: и измерением, и таблицей стилей владеет хост.

```hikari tsx
import { HkStepFlow } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
import type { CSSProperties } from "vue";

const steps: TimelineStep[] = [
  { key: "account", label: "Account" },
  { key: "profile", label: "Profile" },
  { key: "review", label: "Review" },
];

const rule: CSSProperties = { maxWidth: "520px" };

export default () => (
  <div style={rule}>
    <HkStepFlow steps={steps} modelValue="review" />
  </div>
);
```

```hikari rust
let steps = vec![
    TimelineStep { key: "account".to_string(), label: "Account".to_string(), ..Default::default() },
    TimelineStep { key: "profile".to_string(), label: "Profile".to_string(), ..Default::default() },
    TimelineStep { key: "review".to_string(), label: "Review".to_string(), ..Default::default() },
];
rsx! {
    StepFlow {
        steps: steps,
        current_key: "review".to_string(),
        direction: StepFlowDirection::Back,
        swap: Some(StepFlowSwap::slide("profile")),
        leaving_children: Some(rsx! {
            div { style: "padding:12px;background:#eef2f7;border-radius:8px", "Profile" }
        }),
        div { style: "padding:12px;background:#eef2f7;border-radius:8px", "Review" }
    }
}
```

Половина Rust находится посреди сдвига и поэтому показывает оба тела на сцене — уходящее первым, поставленное с `hk-stepflow-leave-to`. У половины TSX нет эквивалентного свойства: Vue монтирует и снимает свои два тела сам, вместе с измерениями и таймерами, которые закрывают окна, поэтому его сцену наблюдают только в покое. Вот почему у обмена на этой странице нет интерактивного демо: каждое состояние, которое стоит показать, — это кадр посреди перехода, и именно ими управляют свойства Rust.

## Закреплённый заголовок и доля хоста

`sticky_header` закрепляет заголовок в верху хоста прокрутки, следуя контракту привязки к прокрутке: заголовок берёт `hk-scroll-pin`, `data-side="top"` и `data-strategy` равный `bleed` (по умолчанию) или `offset`. Vue сам выбирает `offset`, когда ближайший хост прокрутки объявляет `data-pad-cover`; **[D]** зеркало Rust принимает этот выбор как управляемое свойство `sticky_strategy`.

**[D]** Сама таблица стилей привязки к прокрутке не зеркалируется в этой волне, поэтому заголовок Rust испускает маркеры, но закрепление ведёт себя вровень, если хост не поставляет этот слой. **[D]** Обработка фокуса тоже остаётся у хоста: Vue снимает фокус со сфокусированного поля уходящего тела перед первым анимированным кадром (сфокусированное поле ввода заставляло панель автозаполнения Android мерцать через весь сдвиг), намеренно сохраняя фокус на шаге таймлайна, который вызвал изменение, — а это требует `document.activeElement` и живого обхода DOM, до которого зеркало не дотягивается.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `steps` | `Array as PropType<TimelineStep[]>` | — | ✓ |
| `modelValue` | `String` | — | ✓ |
| `hideTimeline` | `Boolean` | `false` | — |
| `timelineClickable` | `Boolean` | `false` | — |
| `stickyHeader` | `Boolean` | `false` | — |
| `collapse` | `String as PropType<TimelineCollapse>` | `"auto"` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**Свойства** — `StepFlow`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `steps` | `Vec<TimelineStep>` | `[]` | The flow's steps, in order (Vue: required `steps`). |
| `current_key` | `String` | `""` | The step currently on stage (Vue: required `modelValue`). |
| `hide_timeline` | `bool` | `false` | Vue: `hideTimeline` — render the bodies without the header. |
| `timeline_clickable` | `bool` | `false` | Vue: `timelineClickable` — completed header steps become selectable. |
| `sticky_header` | `bool` | `false` | Vue: `stickyHeader` — pin the header to the scroll host's top. |
| `collapse` | `TimelineCollapse` | `TimelineCollapse::Auto` | Vue: `collapse`, forwarded to the header timeline (default `auto`). |
| `sticky_strategy` | `StepFlowPinStrategy` | `StepFlowPinStrategy::Bleed` | Vue's `pinStrategy` ref, as a controlled prop (see the file header). |
| `direction` | `StepFlowDirection` | `StepFlowDirection::Forward` | Direction of the last navigation (Vue: its own `direction` ref; derive it with `step_flow_direction_from_keys`). |
| `swap` | `Option<StepFlowSwap>` | `None` | The swap in flight (Vue: `swap` + `swapPhase`); `None` is `idle`. |
| `leaving_children` | `Option<Element>` | `None` | Body content for the step sliding out — Vue's keyed slot of the leaving step. |
| `children` | `Element` | `(empty)` | Body content for the current step — Vue's keyed slot of `modelValue`. |
| `on_change` | `Option<EventHandler<String>>` | `None` | Fired when the header timeline selects a completed step (Vue: `emit ("update:modelValue", key)`). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |

<!-- api:end -->

## Доступность

- Заголовок — настоящий `HkTimeline`: активный шаг несёт `aria-current="step"`, а при заданном `timeline_clickable` каждый включённый шаг — это `role="button"` с `tabindex="0"`, отвечающий на Enter и Space так же, как на щелчок. Шаг, который ещё не завершён, остаётся вне порядка Tab, поэтому путь с клавиатуры проходит только по шагам, к которым пользователь может вернуться.
- Тела шагов — простые `<div>` без собственного ориентира. Поскольку тело перемонтируется при смене, объявляй о смене сам, если поток важен для вспомогательных технологий — `aria-current` заголовка двигается, но ничто не объявляет «шаг два из четырёх» автоматически.
- Не делай поток формой, которая отправляется по Enter, если Enter не ограничен телом: шаг таймлайна — кнопка, и случайный Enter на нём перейдёт, а не отправит.
- Обмен уводит фокус из тела: Vue снимает фокус со сфокусированного поля в уходящем теле до первого анимированного кадра, поэтому пользователь клавиатуры, который печатал внутри шага, теряет это поле при навигации. Держи подтверждение внутри собственной кнопки тела, а не полагайся на Enter в поле, и перемещай фокус осознанно (на первое поле нового шага), когда поток продолжается. При уменьшенном движении сдвиг убирается и обмен успокаивается мгновенно, так что это снятие фокуса — единственное, что остаётся от перехода.
- Шаг, чьё тело перемонтировано, — это свежее поддерево; если ты возвращаешь в него фокус программно, делай это после того, как обмен успокоится, а не во время сдвига.

## Связанные компоненты

- [HkTimeline](./timeline.md) — заголовок, который содержит этот компонент, и правильный выбор, когда обменивать нечего.
- `HkCrossfade` — растворение на месте, используемое, когда два вида меняются без модели шагов.
- [ScrollPin](./scroll-pin.md) — контракт пустого пространства, на котором едет `sticky_header`.
- [SectionCard](./section-card.md) — панель с заголовком, над которой обычно сидит поток шагов.
