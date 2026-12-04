---
title: InputWrapper Обёртка поля ввода
icon: text-wrap
component:
  layer: layer1
  group: text-inputs
  order: 150
  rust: InputWrapper
---

# InputWrapper Обёртка поля ввода

`InputWrapper` — устаревшая миграционная поверхность: обрамлённая оболочка поля, которая размещает собственный элемент input вызывающего кода между левым и правым кластером значковых элементов. Она не владеет ни значением, ни подписью, ни состоянием валидации — она рисует только рамку, два боковых кластера и подсветку, которая следует за состоянием шины. Это устаревшая миграционная поверхность, сохраняемая для существующих страниц; новый код должен предпочитать [Input](./input.md), чьи рамка, подпись, подсказка, строка ошибки и слоты аффиксов покрывают ту же площадь на актуальной таблице стилей.

- Прибегай к ней при миграции страницы, которая уже собирает своё поле таким образом: обёртка принимает произвольный элемент `input` и любую смесь кнопок со значками и обычных глифов с любой стороны.
- Для поля, которое ты стал бы строить сегодня, используй [Input](./input.md); для числового поля — [NumberInput](./number-input.md), который несёт тот же завершающий столбец шагов.
- Подсветка — предустановленный набор, а не конечный автомат: `glow`, `glow_blur`, `glow_intensity` и `glow_color` фиксированы при рендере.

## Импорт

```rust
use hikari_components::*;          // InputWrapper, InputWrapperItem, InputWrapperSize, GlowBlur, GlowColor, GlowIntensity
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, Icon, MdiIcon
```

Форма Rust — обычная функция, `InputWrapper(InputWrapperProps { … })`. Внутри `rsx!` любое свойство можно опустить — опущенное свойство принимает значение по умолчанию. Примеры ниже опускают импорты, которые страница только что показала.

## Размеры и состояние

`size` задаёт шаг рамки (`InputWrapperSize::Small`, `Medium` — по умолчанию — и `Large`) и вместе с ним рамку значковых кнопок: 24, 32 и 40 пикселей. `disabled` добавляет маркер отключённого состояния обёртки, притушивает её и отключает каждую значковую кнопку внутри.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:12px;max-width:28rem",
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Small", style: "border:none;background:transparent;outline:none;width:100%" } }),
            size: InputWrapperSize::Small,
        }
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Medium", style: "border:none;background:transparent;outline:none;width:100%" } }),
        }
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Large", style: "border:none;background:transparent;outline:none;width:100%" } }),
            size: InputWrapperSize::Large,
        }
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Disabled", disabled: true, style: "border:none;background:transparent;outline:none;width:100%" } }),
            disabled: true,
        }
    }
}
```

## Боковые кластеры

`left` и `right` — списки `InputWrapperItem`. Каждая запись — одно из:

- `InputWrapperItem::icon(icon)` — просто отображение глифа, всегда рендерится как отключённая кнопка со значком и подсветкой по умолчанию.
- `InputWrapperItem::button(icon, on_click)` — живая кнопка со значком; `button_with_color` добавляет «чернила», `button_disabled` рендерит её мёртвой.
- `InputWrapperItem::custom(element)` — любой собственный узел, например текстовый префикс или бейдж.

Записи сохраняют свой порядок, а кластер рендерится только когда в нём что-то есть.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:12px;max-width:28rem",
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Magnify)],
            right: vec![
                InputWrapperItem::button(MdiIcon::Close, EventHandler::new(|_event: MouseEvent| {})),
                InputWrapperItem::custom(rsx! { span { class: "host-badge", "3" } }),
            ],
            input: Some(rsx! { input { placeholder: "With affordances", style: "border:none;background:transparent;outline:none;width:100%" } }),
        }
        InputWrapper {
            left: vec![InputWrapperItem::custom(rsx! { span { class: "host-prefix", "$" } })],
            right: vec![
                InputWrapperItem::button_with_color(MdiIcon::Check, EventHandler::new(|_event: MouseEvent| {}), "var(--hi-color-success-fg)".to_string()),
                InputWrapperItem::button_disabled(MdiIcon::ArrowRight),
            ],
            input: Some(rsx! { input { placeholder: "Amount", style: "border:none;background:transparent;outline:none;width:100%" } }),
        }
    }
}
```

## Подсветка

По умолчанию рамка несёт подсветку по умолчанию хоста (`glow: true`). Установка `glow: false` убирает её и оставляет простую обрамлённую рамку; в остальном `glow_blur`, `glow_intensity` и `glow_color` выбирают предустановку. `class` и `style` попадают на саму рамку, после фиксированного семейства классов.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:12px;max-width:28rem",
        InputWrapper {
            input: Some(rsx! { input { placeholder: "No highlight", style: "border:none;background:transparent;outline:none;width:100%" } }),
            glow: false,
        }
        InputWrapper {
            input: Some(rsx! { input { placeholder: "Primary, heavy", style: "border:none;background:transparent;outline:none;width:100%" } }),
            glow_blur: GlowBlur::Heavy,
            glow_color: GlowColor::Primary,
            glow_intensity: GlowIntensity::Bright,
        }
        InputWrapper {
            input: Some(rsx! { input { placeholder: "Ghost, light", style: "border:none;background:transparent;outline:none;width:100%" } }),
            glow_blur: GlowBlur::Light,
            glow_color: GlowColor::Ghost,
            glow_intensity: GlowIntensity::Soft,
            style: "max-width:24rem".to_string(),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Свойства** — `InputWrapper`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `left` | `Vec<InputWrapperItem>` | `[]` | — |
| `right` | `Vec<InputWrapperItem>` | `[]` | — |
| `input` | `Option<Element>` | `None` | — |
| `size` | `InputWrapperSize` | `InputWrapperSize::Medium` | — |
| `disabled` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `glow` | `bool` | `true` | — |
| `glow_blur` | `GlowBlur` | `GlowBlur::Medium` | — |
| `glow_intensity` | `GlowIntensity` | `GlowIntensity::Soft` | — |
| `glow_color` | `GlowColor` | `GlowColor::Ghost` | — |

<!-- api:end -->

## Замечания

- Обёртка — оболочка, а не поле: она не держит значения, не испускает изменений и ничего не проверяет. Какое бы состояние ни показывало твоё поле, жить оно должно в элементе, который ты передаёшь как `input`.
- Каждая запись рендерится как кнопка со значком, включая записи `icon`, которые всегда отключены, чтобы читаться как глиф только для показа.
- `disabled` распространяется: обёртка помечает себя и отключает каждую рендеримую ею значковую кнопку; элемент `input`, который ты передаёшь, отключать — тебе.
- Записи `custom` вставляются как есть и не участвуют в семантике кнопок обёртки и её размерах.
- Примеры передают собственный нестилизованный `<input>`: обёртка не стилизует элемент, который ей отдают.

## Доступность

- Обёртка не добавляет собственной семантики; доступное имя поля должно приходить от переданного элемента или от подписи вне обёртки.
- Кнопкам со значком нужно имя: эта поверхность рендерит свои значковые кнопки без `aria-label`, поэтому хост, полагающийся на скринридеры, должен оборачивать свои действия в записи `custom` с явными подписями или перейти на слоты аффиксов [Input](./input.md).
- Записи `icon` — отключённые кнопки, то есть декорация с ролью кнопки, поэтому держи их вне смысла: для действительно неинтерактивного глифа предпочитай элемент `custom`.
- `disabled` на обёртке притушивает рамку, но доходит только до значковых кнопок; переданный `input` сохраняет собственное состояние включённости, если ты его не отключишь.

## Связанные компоненты

- [Input](./input.md) — актуальное текстовое поле: рамка, подпись, подсказка, строка ошибки и слоты аффиксов.
- [NumberInput](./number-input.md) — числовое поле с завершающим столбцом шагов.
- [SearchInput](./search-input.md) — голое поле поиска.
