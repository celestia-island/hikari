---
title: Руководство пользователя (устаревшее)
icon: graduation-cap
component:
  layer: layer3
  group: onboarding-system
  order: 350
  rust: UserGuide
---

# UserGuide (legacy) Руководство пользователя (устаревшее)

`UserGuide` — это оверлей с обучающим туром крейта Rust: затемнённый полноэкранный слой плюс одна карточка-подсказка, показывающая текущий шаг сценарного онбординга — заголовок, счётчик, описание, кнопку пропуска, навигацию «Назад / Далее» и ряд точек прогресса. Он сохраняет работоспособность существующих страниц на Rust; новым поверхностям следует использовать [StepGuide](./step-guide.md).

- Эта страница описывает **устаревшую миграционную поверхность**. Она существует только в Rust, у неё нет двойника во Vue, нет зеркальной таблицы стилей и нет собственной таблицы Hikari — её CSS представляет собой строковый литерал внутри `display::user_guide`, а имена классов берутся из `hikari_palette` (`UserGuideClass`), а не из таблицы компонента.
- Ничто в нём не привязано к элементу: `GuideStep.target` хранится в структуре и **никогда не читается** при рендере, поэтому карточка имеет `position: fixed` в углу, а `placement` лишь переключает, с какой стороны находится стрелка-украшение. Тур, который должен указывать на элемент, — это собственный поповер хоста плюс список шагов.
- Последовательность шагов с иллюстрациями — это [StepGuide](./step-guide.md): настоящая семантика `<ol>`, раскладка на container query и итоговый чек-лист, и он рендерится на обеих сторонах.

## Импорт

```rust
use hikari_components::*;          // UserGuide, GuideStep, GuidePlacement
use hikari_components::prelude::*; // UserGuideProps, EventHandler, rsx!, VNode
```

`UserGuide` — обычная функция, `UserGuide(UserGuideProps { … })`. `GuideStep` и `GuidePlacement` приходят из корня крейта (`display::user_guide` реэкспортирует оба, а `pub use display::*` поднимает их); `UserGuideProps` находится в прелюдии. Внутри `rsx!` любое свойство можно опустить, а рендер по умолчанию — **вообще ничего**: `visible` по умолчанию равен `true`, но `steps` по умолчанию пуст, и пустой список возвращает пустой vnode.

## Шаги, текущий индекс и ограничение диапазона

Шаг — это `{ target, title, description, placement }`. Отрисовываются только `title` и `description`; `target` инертен, а `placement` (`top` / `bottom` / `left` / `right`) выбирает класс размещения.

`current` — обычный `usize`, и перед использованием он **ограничивается диапазоном** до последнего шага: передайте `99` при трёх шагах — и получите третий. Это ограничение и есть единственная защита — ни ошибки, ни предупреждения нет, — поэтому хост, который владеет индексом, должен сам ограничивать его, если хочет различать "последний шаг" и "вне диапазона".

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

Печатаемая разметка — это один фрагмент с двумя детьми: пустой `div.hk-user-guide-overlay` и карточка `div.hk-user-guide-container`, несущая класс размещения. Оверлей имеет `pointer-events: none` и не несёт обработчика, поэтому он ничего не затемняет поверх страницы и не перехватывает клики — это украшение.

Четыре вещи в этом компоненте зафиксированы здесь как дефекты, а не как особенности, потому что мигрирующая страница не должна на них опираться:

- **Список классов размещения заканчивается лишним пробелом.** `ClassesBuilder` добавляет `class`, даже когда он равен `""`, поэтому контейнер рендерится как `class="hk-user-guide-container hk-user-guide-placement-right "` с завершающим пробелом. В DOM это безвредно, но означает, что хост не может точно сопоставить атрибут класса.
- **Точки прогресса никогда не получаются круглыми.** `.hk-user-guide-progress-dot` записан с `border-radius: 50%`, но таблица стилей — это сырая строка CSS, а не скомпилированная таблица, поэтому в напечатанном стиле процент теряется — точки отрисовываются как усечённый клин, а не как круги.
- **`GuidePlacement` противоречит сам себе.** Написанная вручную реализация `Default` говорит `Bottom`; производная реализация по умолчанию говорит `Top`. Поскольку `#[define_props]` использует производную реализацию для литерального значения по умолчанию структуры свойств, а вручную собранный `GuideStep { ..Default::default() }` использует написанную вручную, один и тот же шаг может указывать вверх или вниз в зависимости от того, как он был собран.
- **`target` — мёртвый груз.** Он есть в публичной структуре и документирован как якорь, и ни один путь кода его не читает. Привязка к элементу — задача хоста.

Установите `show_progress` в `false` — и счётчик "1 / 3" исчезнет вместе с точками: это один переключатель, а не два.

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

Вторая карточка — это ограничение диапазона и класс точки вызова в одном снимке: `current: 5` рендерит последний шаг ("Затем уточните", "Завершить", без шеврона), `skippable: false` убирает кнопку пропуска, а класс хоста добавляется после класса размещения — включая завершающий пробел.

<!-- api:start -->
## API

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
- Пропуск / Далее / Завершить — это настоящие элементы `<button>` с видимым текстом, поэтому они и есть единственная работоспособная часть; на первом шаге кнопки только "Пропуск" и "Далее", на последнем — "Пропуск" и "Завершить".
- Точки прогресса — это декоративные `div` без подписи и без `aria-current`, поэтому читатель не получает от них "шаг 2 из 3"; текстовый счётчик (`show_progress`) — единственный сигнал прогресса, который экранный диктор может услышать.
- Подписи пропуска и следующего шага — жёстко зашитые английские строки ("Skip", "Next", "Finish") — в компоненте нет ни одного ключа i18n, поэтому локализованная страница должна переводить вокруг него или заменять его.

## Связанные компоненты

- [StepGuide](./step-guide.md) — замена: карточки шагов с иллюстрациями, настоящей семантикой списка и необязательным итоговым чек-листом, на обеих сторонах.
