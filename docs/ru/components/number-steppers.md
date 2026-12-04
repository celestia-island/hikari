---
title: NumberSteppers Шаговые кнопки числа
icon: chevrons-up-down
component:
  layer: layer1
  group: text-inputs
  order: 140
  rust: NumberSteppers
---

# NumberSteppers Шаговые кнопки числа

`NumberSteppers` — общий столбец с двумя кнопками шага, который числовые поля hikari отрисовывают у завершающего края: шеврон вверх и шеврон вниз в одном стеке, размером с поле. Он без состояния — значением владеет хост — и его единственный вывод — намерение шага.

- Монтируй его сам, когда строишь числовое поле и хочешь такое же средство, какое использует собственное числовое поле крейта.
- Обе кнопки вне порядка Tab (`tabindex="-1"`): пользователи клавиатуры шагают родными клавишами-стрелками поля, а столбец — средство для указателя.
- Исходник Vue этого компонента поставляется неэкспортированным из barrel пакета, поэтому эта страница документирует только форму Rust.

## Импорт

```rust
use hikari_components::*;          // NumberSteppers, NumberInputSize, NumberStepperDirection
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Форма Rust — это обычная функция, `NumberSteppers(NumberSteppersProps { … })`. Внутри `rsx!` любое свойство можно опустить — опущенное свойство принимает значение по умолчанию.

## Размеры

`size` едет на корне стека как модификатор и совпадает с собственными шагами числового поля: `NumberInputSize::Small`, `Medium` (по умолчанию) и `Large`. Шевроны всегда рисуются в 14px; правила таблицы стилей для каждого размера задают коробку кнопок.

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { size: NumberInputSize::Small }
            span { "Small" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { size: NumberInputSize::Medium }
            span { "Medium" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { size: NumberInputSize::Large }
            span { "Large" }
        }
    }
}
```

## Границы

`can_up` и `can_down` (оба `true` по умолчанию) говорят, есть ли у направления ещё место. Направление, чья граница выключена, отрисовывает свою кнопку отключённой, и нажатие на неё ничего не испускает; `disabled` на столбце делает серыми обе. Каждое направление читает только собственную границу.

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { can_up: false }
            span { "At the maximum" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { can_down: false }
            span { "At the minimum" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { disabled: true }
            span { "Disabled" }
        }
    }
}
```

## Шаг и ритм удержания

`on_step` срабатывает с `NumberStepperDirection` — `Up` или `Down` — один раз за щелчок. Нажатие и удержание после 300 мс задержки взвода заставляет столбец повторять каждые 50 мс; удержание, дошедшее до фазы повтора, проглатывает свой щелчок отпускания, поэтому удержанный прогон даёт ровно столько шагов, сколько он натикал, без лишнего. Удержание ещё и умирает в тот момент, когда граница его направления мертвеет посреди удержания. Только основная кнопка взводит удержание, и уход с кнопки его отменяет.

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { on_step: Some(EventHandler::new(|_direction: NumberStepperDirection| {})) }
            span { "Emits up / down" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers {
                size: NumberInputSize::Large,
                on_step: Some(EventHandler::new(|_direction: NumberStepperDirection| {})),
            }
            span { "Large, emits up / down" }
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Свойства** — `NumberSteppers`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `can_up` | `bool` | `true` | Vue: `canUp`, default `true`. |
| `can_down` | `bool` | `true` | Vue: `canDown`, default `true`. |
| `disabled` | `bool` | `false` | — |
| `size` | `NumberInputSize` | `NumberInputSize::Medium` | Size step (`hk-number-input-steppers-{size}`), Vue default `md`. |
| `on_step` | `Option<EventHandler<NumberStepperDirection>>` | `None` | Vue: the `step` emit — once per click, once per repeat tick. |
| `class` | `String` | `""` | Vue attribute fallthrough, appended after the fixed class family. |

<!-- api:end -->

## Замечания

- Столбец управляемый: он никогда не хранит значение и никогда его не ограничивает. Хост нумерует значение, решает, есть ли у направления ещё место (для этого и служат `can_up` / `can_down`), и перерисовывает.
- Две кнопки называют себя в зеркале Rust (`aria-label="Increase"` / `"Decrease"`); глифы остаются `aria-hidden`. Это задокументированное улучшение по сравнению с формой Vue, чьи две кнопки не подписаны (svg lucide — `aria-hidden`), поэтому скринридер там объявляет две безымянные кнопки.
- Одновременно живёт одно удержание, потому что указатель держит одну кнопку. Флаг повторного шага общий для обоих направлений — как флаг на экземпляр в форме Vue.
- Хост без операций таймера просто не получает ритма — щелчок всё равно шагает один раз, так что средство деградирует до щелчков вместо зависания.
- Исходник Vue этого компонента поставляется неэкспортированным из barrel пакета, поэтому у страницы нет вкладки Vue.

## Доступность

- Кнопки — `<button type="button">` с явными доступными именами, поэтому скринридер объявляет назначение вместо двух безымянных кнопок.
- Обе кнопки несут `tabindex="-1"`: путь с клавиатуры — собственные стрелки вверх/вниз поля, которые каждый хост держит настоящей числовой семантикой.
- Направление на своей границе отрисовывает нативный атрибут `disabled`, поэтому вспомогательные технологии читают тупик, а не тихо отброшенное нажатие.

## Связанные компоненты

- [NumberInput](./number-input.md) — числовое поле в коробке, со столбцом шага, уже смонтированным.
- [Input](./input.md) — общее текстовое поле и его числовой режим.
- [PasswordSurface](./password-surface.md) — другая поверхность поля с завершающим средством.
