---
title: Руководство пользователя
icon: graduation-cap
component:
  layer: layer3
  group: onboarding-system
  order: 350
  vue: HkUserGuide
  rust: UserGuide
---

# UserGuide Руководство пользователя

`HkUserGuide` во Vue и `UserGuide` в Rust — один и тот же компонент по обе стороны границы крейта: оверлей экскурсии — затемняющий слой на весь экран плюс одна карточка-подсказка, показывающая текущий шаг сценария онбординга: заголовок, счётчик, описание, кнопка пропуска, навигация «Назад / Далее» и ряд точек прогресса. Поверхность пропсов — те же девять полей в обеих половинах (`steps`, `current`, `visible`, `showProgress` / `show_progress`, `skippable`, `class`, `onStepChange` / `on_step_change`, `onFinish` / `on_finish`, `onSkip` / `on_skip`), и карточка полностью управляемая в обеих половинах: сама она не продвигается никогда, кнопки только отчитываются.

- Ничто в нём не привязано к элементу: `GuideStep.target` хранится в структуре и **никогда не читается** при рендере, поэтому карточка имеет `position: fixed` в углу, а `placement` лишь переключает, с какой стороны находится стрелка-украшение. Тур, который должен указывать на элемент, — это собственный поповер хоста плюс список шагов.
- Последовательность шагов с иллюстрациями — это [StepGuide](./step-guide.md): настоящая семантика `<ol>`, раскладка на container query и итоговый чек-лист, и он рендерится на обеих сторонах.

## Импорт

```tsx
import { HkUserGuide } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // UserGuide, GuideStep, GuidePlacement
use hikari_components::prelude::*; // UserGuideProps, EventHandler, rsx!, VNode
```

`UserGuide` — обычная функция, `UserGuide(UserGuideProps { … })`. `GuideStep` и `GuidePlacement` приходят из корня крейта (`display::user_guide` реэкспортирует оба, а `pub use display::*` поднимает их); `UserGuideProps` находится в прелюдии. Внутри `rsx!` любое свойство можно опустить, а рендер по умолчанию — **вообще ничего**: `visible` по умолчанию равен `true`, но `steps` по умолчанию пуст, и пустой список возвращает пустой vnode.

Форма Rust — обычная функция, `UserGuide(UserGuideProps { … })`; `GuideStep` и `GuidePlacement` приходят из корня крейта. Внутри `rsx!` можно опускать любой проп, а рендер по умолчанию — **совсем ничего**: `visible` по умолчанию `true`, но `steps` пуст, и пустой список возвращает пустой vnode. Форма Vue принимает те же поля в написании Vue: `steps` — массив объектов `{ target, title, description, placement }` с именами размещения в нижнем регистре (`"top"` / `"bottom"` / `"left"` / `"right"`), три отчёта — пропсы-функции (`onStepChange`, `onFinish`, `onSkip`) там, где Rust читает `Option<EventHandler<_>>`, а `showProgress` — camel-форма `show_progress`.

## Шаги, текущий индекс и ограничение диапазона

Шаг — это `{ target, title, description, placement }`. Отрисовываются только `title` и `description`; `target` инертен, а `placement` (`top` / `bottom` / `left` / `right`) выбирает класс размещения.

`current` — обычный `usize`, и перед использованием он **ограничивается диапазоном** до последнего шага: передайте `99` при трёх шагах — и получите третий. Это ограничение и есть единственная защита — ни ошибки, ни предупреждения нет, — поэтому хост, который владеет индексом, должен сам ограничивать его, если хочет различать "последний шаг" и "вне диапазона".

```hikari tsx
import { HkUserGuide } from "@celestia-island/hikari";
import type { HkUserGuideStep } from "@celestia-island/hikari";

const steps: HkUserGuideStep[] = [
  { target: "sidebar", title: "Your sidebar", description: "Every project lives here.", placement: "right" },
  { target: "toolbar", title: "The toolbar", description: "Create, filter and search.", placement: "bottom" },
  { target: "footer", title: "The footer", description: "Instance status and the build number.", placement: "top" },
];

export default () => <HkUserGuide steps={steps} current={1} />;
```

```hikari rust
let steps = vec![
    GuideStep {
        target: "sidebar".to_string(),
        title: "Your sidebar".to_string(),
        description: "Every project lives here.".to_string(),
        placement: GuidePlacement::Right,
    },
    GuideStep {
        target: "toolbar".to_string(),
        title: "The toolbar".to_string(),
        description: "Create, filter and search.".to_string(),
        placement: GuidePlacement::Bottom,
    },
    GuideStep {
        target: "footer".to_string(),
        title: "The footer".to_string(),
        description: "Instance status and the build number.".to_string(),
        placement: GuidePlacement::Top,
    },
];
rsx! {
    UserGuide { steps, current: 1 }
}
```

## Пропуск, далее, завершение и управляемый индекс

Карточка полностью управляемая: она никогда не переключается сама. Две кнопки вызывают обратные вызовы — и это всё.

- **Далее / Завершить** вызывает `on_step_change(current + 1)` на каждом шаге, кроме последнего, и `on_finish(())` на последнем — на этом финальном шаге подпись переключается на "Завершить", а замыкающий шеврон исчезает.
- **Назад** вызывает `on_step_change(current - 1)` и на первом шаге просто не рендерится.
- **Пропуск** рендерится при `skippable` (по умолчанию `true`) и безусловно вызывает `on_skip(())`; он не скрывает руководство — хост реагирует, переключив `visible` или размонтировав компонент.

### Что переключают два флага

`show_progress` (по умолчанию `true`) делает две вещи: добавляет счётчик (`1 / 3`) рядом с заголовком и рендерит ряд точек — точки появляются только тогда, когда шагов больше одного. `visible: false` или пустой `steps` возвращают пустой vnode, поэтому "скрыто" и "ещё не собрано" — это один и тот же DOM.

Три надписи кнопок — единственный текст, который не является пропом, и половины заполняют их по-разному: Vue читает ключи каталога `hikari::userGuide.skip` / `next` / `finish`, поэтому надписи следуют локали страницы; Rust пишет английские литералы `"Skip"` / `"Next"` / `"Finish"`. Если сторона Rust должна совпадать, передайте собственный футер через карточку, построенную хостом.

```hikari tsx
import { ref } from "vue";
import { HkUserGuide } from "@celestia-island/hikari";
import type { HkUserGuideStep } from "@celestia-island/hikari";

const steps: HkUserGuideStep[] = [
  { target: "sidebar", title: "Your sidebar", description: "Every project lives here.", placement: "right" },
  { target: "toolbar", title: "The toolbar", description: "Create, filter and search.", placement: "bottom" },
];

export default () => {
  const index = ref(0);
  const visible = ref(true);
  return (
    <HkUserGuide
      steps={steps}
      current={index.value}
      visible={visible.value}
      showProgress
      skippable
      onStepChange={(next: number) => {
        index.value = next;
      }}
      onFinish={() => {
        index.value = 0;
      }}
      onSkip={() => {
        visible.value = false;
      }}
    />
  );
};
```

```hikari rust
let steps = vec![
    GuideStep {
        target: "sidebar".to_string(),
        title: "Your sidebar".to_string(),
        description: "Every project lives here.".to_string(),
        placement: GuidePlacement::Right,
    },
    GuideStep {
        target: "toolbar".to_string(),
        title: "The toolbar".to_string(),
        description: "Create, filter and search.".to_string(),
        placement: GuidePlacement::Bottom,
    },
];
// A controlled tour: the host owns the index and the visibility, and the
// component only reports what the reader pressed. Both closures get their
// own clone of the signal — one per `on_*` prop.
let step_index = use_signal(|| 0_usize);
let visible = use_signal(|| true);
let step_sink = step_index.clone();
let finish_sink = step_index.clone();
let skip_sink = visible.clone();
rsx! {
    UserGuide {
        steps,
        current: step_index.read(),
        visible: visible.read(),
        show_progress: true,
        skippable: true,
        on_step_change: Some(event_handler(move |next: usize| step_sink.set(next))),
        on_finish: Some(event_handler(move |_unit: ()| finish_sink.set(0))),
        on_skip: Some(event_handler(move |_unit: ()| skip_sink.set(false))),
    }
}
```

## Что на самом деле рендерит зеркало — и его известные дефекты

Печатаемая разметка — это один фрагмент с двумя детьми: пустой `div.hk-user-guide-overlay` и карточка `div.hk-user-guide-container`, несущая класс размещения. Оверлей имеет `pointer-events: none` и не несёт обработчика, поэтому он ничего не затемняет поверх страницы и не перехватывает клики — это украшение. Обе половины теперь компилируют один и тот же вендорский зеркальный лист (`HkUserGuide.scss`), поэтому покраска идёт из одного источника; входное затухание карточки (`hi-user-guide-fade-in`, 300мс) едет в этом листе на обеих сторонах.

Четыре вещи в этом компоненте зафиксированы здесь как дефекты, а не как особенности, потому что мигрирующая страница не должна на них опираться:

- **Список классов размещения заканчивается лишним пробелом на половине Rust.** `ClassesBuilder` добавляет `class`, даже когда она `""`, поэтому карточка Rust рендерится как `class="hk-user-guide-container hk-user-guide-placement-right "` с хвостовым пробелом. В DOM это безвредно, но хост не может сопоставить атрибут class точно; половина Vue отбрасывает пустую `class` вместо добавления.
- **`GuidePlacement` спорит сам с собой на стороне Rust.** Рукописный `Default` на `GuideStep` говорит `Bottom`; выведенный на самом перечислении говорит `Top`. `#[define_props]` в споре не участвует: его значение по умолчанию для `steps` — пустой `Vec`, шаг он никогда не строит, поэтому какое значение применится, определяет только то, как хост собирает значение — `GuideStep::default()` смотрит вниз, прямой `GuidePlacement::default()` — вверх. У типа шага во Vue нет никакого значения по умолчанию для placement; `placement` обязателен в каждом шаге.
- **`target` — мёртвый груз.** Он есть в публичной структуре и задокументирован как якорь, но ни один путь кода ни в одной половине его не читает. Привязка — работа хоста.
- **Надписи Rust — жёстко зашитый английский.** У `"Skip"` / `"Next"` / `"Finish"` нет ключа i18n нигде в компоненте Rust; половина Vue читает `hikari::userGuide.skip` / `next` / `finish`, поэтому надписи локализуются там, но не в крейте.

Установите `show_progress` в `false` — и счётчик "1 / 3" исчезнет вместе с точками: это один переключатель, а не два.

```hikari tsx
import { HkUserGuide } from "@celestia-island/hikari";
import type { HkUserGuideStep } from "@celestia-island/hikari";

const steps: HkUserGuideStep[] = [
  { target: "canvas", title: "Start here", description: "Draw your first region.", placement: "top" },
  { target: "canvas", title: "Then refine", description: "Drag any edge to reshape it.", placement: "top" },
];

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkUserGuide steps={steps} current={0} showProgress={false} />
    <HkUserGuide steps={steps} current={5} skippable={false} class="host-guide" />
  </div>
);
```

```hikari rust
let steps = vec![
    GuideStep {
        target: "canvas".to_string(),
        title: "Start here".to_string(),
        description: "Draw your first region.".to_string(),
        placement: GuidePlacement::Top,
    },
    GuideStep {
        target: "canvas".to_string(),
        title: "Then refine".to_string(),
        description: "Drag any edge to reshape it.".to_string(),
        placement: GuidePlacement::Top,
    },
];
rsx! {
    div { style: "display:grid;gap:12px",
        UserGuide { steps: steps.clone(), current: 0, show_progress: false }
        UserGuide { steps, current: 5, skippable: false, class: "host-guide".to_string() }
    }
}
```

Вторая карточка — это ограничение диапазона и класс точки вызова в одном снимке: `current: 5` рендерит последний шаг ("Затем уточните", "Завершить", без шеврона), `skippable: false` убирает кнопку пропуска, а класс хоста добавляется после класса размещения — включая завершающий пробел. Этот хвостовой пробел — особенность половины Rust; половина Vue пустой класс отбрасывает.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `steps` | `Array as PropType<HkUserGuideStep[]>` | — | ✓ |
| `current` | `Number` | `0` | — |
| `visible` | `Boolean` | `true` | — |
| `showProgress` | `Boolean` | `true` | — |
| `skippable` | `Boolean` | `true` | — |
| `class` | `String` | `""` | — |
| `onStepChange` | `Function as PropType<(step: number) => void>` | `undefined` | — |
| `onFinish` | `Function as PropType<() => void>` | `undefined` | — |
| `onSkip` | `Function as PropType<() => void>` | `undefined` | — |

### Rust

**Свойства** — `UserGuide`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `steps` | `Vec<GuideStep>` | `[]` | — |
| `current` | `usize` | `0` | — |
| `visible` | `bool` | `true` | — |
| `show_progress` | `bool` | `true` | — |
| `skippable` | `bool` | `true` | — |
| `class` | `String` | `""` | — |
| `on_step_change` | `Option<EventHandler<usize>>` | `None` | — |
| `on_finish` | `Option<EventHandler<()>>` | `None` | — |
| `on_skip` | `Option<EventHandler<()>>` | `None` | — |

<!-- api:end -->

## Доступность

- У карточки **нет роли и нет доступного имени**, и ничего в ней не объявляется вместе: оверлей — это голый `div`, заголовок — `span`, описание — `div`. Экранный диктор, доходя до карточки, читает три несвязанных фрагмента текста.
- Ничто не удерживает фокус, и ничто не переносит фокус в карточку при её появлении, поэтому пользователь клавиатуры может вообще до неё не добраться; а поскольку оверлей имеет `pointer-events: none`, страница под ним по-прежнему полностью функциональна — что является противоположностью тому, чего хочет тур.
- Пропуск / Далее / Завершить — это настоящие элементы `<button>` с видимым текстом, поэтому они и есть единственная работоспособная часть; на первом шаге кнопки только "Пропуск" и "Далее", на последнем — "Пропуск" и "Завершить". Надписи локализуются на половине Vue через ключи `hikari::userGuide` и остаются английскими на половине Rust.
- Точки прогресса — это декоративные `div` без подписи и без `aria-current`, поэтому читатель не получает от них "шаг 2 из 3"; текстовый счётчик (`show_progress`) — единственный сигнал прогресса, который экранный диктор может услышать.

## Связанные компоненты

- [StepGuide](./step-guide.md) — замена: карточки шагов с иллюстрациями, настоящей семантикой списка и необязательным итоговым чек-листом, на обеих сторонах.
