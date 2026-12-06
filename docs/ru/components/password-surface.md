---
title: PasswordSurface Поверхность пароля
icon: lock-keyhole
component:
  layer: layer1
  group: text-inputs
  order: 130
  rust: PasswordSurface
---

# PasswordSurface Поверхность пароля

`PasswordSurface` — поле пароля в коробке из крейта Rust: место для замка, точечная матрица, три оверлейные дорожки (заглушка / подсказка для введённого / подсказка для выделенного целиком), маскированный `<input>`, необязательная точка силы или глаз раскрытия и пара подсказок под коробкой для обратной связи о caps-lock и полноширинном вводе. Это движок отрисовки за полем пароля, и каждый кусочек состояния, который он показывает, — свойство, которым владеет хост.

- Прибегай к нему, когда форма собирает секрет и хост может сам держать состояние поля: `value`, `visible` и набор `PasswordFeedback`.
- Собственная обёртка поля, подпись, строка ошибки и строка подсказки не входят в эту поверхность — хост, которому они нужны, компонует собственное оформление вокруг неё.
- Чистые помощники, поставляемые рядом с ней (`password_level`, `password_validation`, `password_candidates`), полезны сами по себе, для чек-листа или списка подсказок, без отрисовки какой-либо поверхности.

Исходник Vue этого компонента поставляется неэкспортированным из barrel пакета, поэтому страница документирует только форму Rust.

## Импорт

```rust
use hikari_components::*;          // PasswordSurface, PasswordSize, PasswordTrailing, PasswordRevealTrigger
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, PasswordSurfaceProps
```

Форма Rust — это обычная функция, `PasswordSurface(PasswordSurfaceProps { … })`. Внутри `rsx!` любое свойство можно опустить — опущенное свойство принимает значение по умолчанию. Примеры ниже опускают импорты, которые страница только что показала.

## Размеры, состояния и подсказки

`size` выбирает одну из трёх высот коробки (`PasswordSize::Sm`, `Md` — по умолчанию — и `Lg`), `error` рисует цвет ошибки, `disabled` и `readonly` доходят до нативного элемента, а `required` его помечает. Оверлейные дорожки следуют за набором `feedback`: сфокусированное поле показывает свою сфокусированную заглушку, заполненное несфокусированное показывает подсказку для введённого, а `caps_lock` / `full_width` поднимают две строки подсказок под коробкой.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;max-width:28rem",
        PasswordSurface {
            placeholder: Some("Password".to_string()),
            feedback: PasswordFeedback { focused: true, ..PasswordFeedback::default() },
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            name: Some("password".to_string()),
            feedback: PasswordFeedback { caps_lock: true, ..PasswordFeedback::default() },
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            feedback: PasswordFeedback { full_width: true, ..PasswordFeedback::default() },
        }
        PasswordSurface {
            size: PasswordSize::Lg,
            placeholder: Some("Too short".to_string()),
            error: true,
            required: true,
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            disabled: true,
            placeholder: Some("Disabled".to_string()),
        }
    }
}
```

## Завершающие средства и раскрытие

`trailing` решает, что стоит у правого края: `PasswordTrailing::Eye` (по умолчанию) отрисовывает глаз раскрытия, `PasswordTrailing::Strength` отрисовывает точку светофора с подсказкой, `PasswordTrailing::None` не отрисовывает ни того, ни другого. Точка появляется только пока у поля есть значение, и её уровень берётся из `host_strength` хоста, когда он задан, иначе из встроенного `password_level`.

Поверхность сама никогда не переключает раскрытие: нажатие публикует запрошенное состояние через `on_visibility_change`, хост хранит его в `visible`, и пока `visible` активен, глаз превращается в перечёркнутый глиф и рисует `data-revealing`. `reveal_trigger` говорит, является ли это нажатие удержанием (`PasswordRevealTrigger::Hold`, по умолчанию) или переключателем. Раскрытые глифы — содержимое хоста (`reveal_content`), отрисовываемое только пока `visible` активен.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;max-width:28rem",
        PasswordSurface { value: "hunter2".to_string(), size: PasswordSize::Sm }
        PasswordSurface { value: "hunter2".to_string(), reveal_trigger: PasswordRevealTrigger::Toggle }
        PasswordSurface {
            value: "hunter2".to_string(),
            size: PasswordSize::Lg,
            visible: true,
            reveal_content: Some(rsx! { span { class: "host-reveal", "hunter2" } }),
        }
        PasswordSurface { value: "Password1".to_string(), trailing: PasswordTrailing::Strength }
        PasswordSurface { value: "Password1".to_string(), trailing: PasswordTrailing::Strength, size: PasswordSize::Sm }
        PasswordSurface { value: "Str0ng!Passw0rd".to_string(), trailing: PasswordTrailing::Strength, size: PasswordSize::Lg }
        PasswordSurface { value: "hunter2".to_string(), trailing: PasswordTrailing::None }
    }
}
```

## Слоты и контракт значения

Слоты вызывающего сохраняют старшинство формы Vue: `prefix` перевешивает `prefix_icon`, и любой из них заменяет встроенный замок; `suffix` перевешивает `suffix_icon`, и любой из них выводит из игры встроенный глаз или точку. `class` и `style` попадают на саму коробку.

Значение санируется на выходе. `on_value_change` получает то, что поле должно содержать после правки: пока задан `pending_clear`, сохранённый пароль — лишь заглушка, и набор поверх него сохраняет только новый хвост; полноширинный символ (по одному за раз, как в исходнике) отбрасывается, и `on_feedback_change` сообщает о нём как `full_width`.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;max-width:28rem",
        PasswordSurface {
            prefix: Some(rsx! { span { class: "host-prefix", "PIN" } }),
            placeholder: Some("PIN".to_string()),
            id: Some("pin".to_string()),
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            suffix: Some(rsx! { span { class: "host-suffix", "suffix" } }),
        }
        PasswordSurface {
            value: "hunter2".to_string(),
            on_value_change: Some(EventHandler::new(|_value: String| {})),
            on_visibility_change: Some(EventHandler::new(|_visible: bool| {})),
            on_feedback_change: Some(EventHandler::new(|_feedback: PasswordFeedback| {})),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Свойства** — `PasswordSurface`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `value` | `String` | `""` | The controlled value (Vue: `modelValue`). |
| `visible` | `bool` | `false` | The controlled reveal state (Vue: the internal `revealing` ref). |
| `feedback` | `PasswordFeedback` | `Default::default()` | The controlled transient flag bundle (focus, caps-lock, full-width, all-selected, pending-clear). |
| `placeholder` | `Option<String>` | `None` | Idle placeholder text (Vue: `placeholder`). |
| `disabled` | `bool` | `false` | — |
| `readonly` | `bool` | `false` | — |
| `required` | `bool` | `false` | — |
| `error` | `bool` | `false` | Error ink on the box (Vue: `error`; the message itself is HkInput's). |
| `name` | `Option<String>` | `None` | Native `name` attribute. |
| `autocomplete` | `Option<String>` | `None` | Native `autocomplete`; `None` renders Vue's browser default `"off"` (see &#91;D6&#93; — the runtime credential policy is the host's call). |
| `id` | `Option<String>` | `None` | The id the invisible input owns (Vue: `id`; no id is generated). |
| `size` | `PasswordSize` | `PasswordSize::Md` | — |
| `trailing` | `PasswordTrailing` | `PasswordTrailing::Eye` | — |
| `reveal_trigger` | `PasswordRevealTrigger` | `PasswordRevealTrigger::Hold` | Reveal interaction mode (hold / toggle). |
| `reveal_strategy` | `PasswordRevealStrategy` | `PasswordRevealStrategy::Filter` | What the reveal paints (Vue: `revealStrategy`, default `filter`). |
| `placeholder_variant` | `PasswordPlaceholderVariant` | `PasswordPlaceholderVariant::Marquee` | The placeholder's overflow strategy (Vue: `placeholderVariant`, shipped through `HkInput` on the password path). |
| `reveal_auto_hide_ms` | `u32` | `8000` | Toggle mode only (Vue: `revealAutoHideMs`, default 8000, `0` disables): the delay published through `on_auto_hide` when a toggle reveal is pressed. |
| `on_auto_hide` | `Option<EventHandler<Option<u32>>>` | `None` | The auto-hide INTENT: `Some(ms)` = hide the reveal after this delay, `None` = disarm. |
| `host_strength` | `Option<PasswordLevel>` | `None` | The host classifier's verdict (Vue: the `strengthEvaluator` prop, &#91;D5&#93;); `None` uses `password_level`. |
| `submit_on_enter` | `Option<EventHandler<()>>` | `None` | Submit intent on a modifier-free Enter (Vue: `submitOnEnter`). |
| `prefix` | `Option<Element>` | `None` | Prefix slot (Vue: `#prefix`); wins over `prefix_icon` and replaces the built-in lock. |
| `prefix_icon` | `Option<Element>` | `None` | Prefix icon slot (Vue: `#prefixIcon`). |
| `suffix` | `Option<Element>` | `None` | Suffix slot (Vue: `#suffix`); wins over `suffix_icon` and stands the built-in eye / strength dot down. |
| `suffix_icon` | `Option<Element>` | `None` | Suffix icon slot (Vue: `#suffixIcon`). |
| `reveal_content` | `Option<Element>` | `None` | The revealed glyphs, rendered while `visible` (the canvas replacement, &#91;D1&#93;). |
| `class` | `String` | `""` | Host class, appended to `.hk-pwd-box`. |
| `input_attrs` | `Vec<(String, String)>` | `[]` | Host attributes set on the invisible `<input class="hk-pwd-input">` by name, after the component's own — this is Vue's `{...restAttrs}` landing spot (`HkPasswordSurface.tsx`: the spread sits on the input, after `class="hk-pwd-input"`), and it is the element that must carry them: an `aria-label` on the box `div` names nothing, a textbox is named on the textbox. |
| `attrs` | `Vec<(String, String)>` | `[]` | Host attributes set on the BOX (`.hk-pwd-box`) — the mirror's own affordance for styling hooks that belong to the surface chrome (`data-*`, `title`). |
| `style` | `String` | `""` | Host style attribute on `.hk-pwd-box` (Vue: the fallthrough `style`). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Vue: `update:modelValue`, emitted with the sanitized value. |
| `on_feedback_change` | `Option<EventHandler<PasswordFeedback>>` | `None` | The flag transitions the surface can derive itself (input / focus / blur): store the bundle and pass it back in. |
| `on_visibility_change` | `Option<EventHandler<bool>>` | `None` | The reveal intent (`true` = show, `false` = hide). |
| `on_clear` | `Option<EventHandler<()>>` | `None` | The blur-hint click: clear the value and focus the field. |
| `on_focus_request` | `Option<EventHandler<()>>` | `None` | A placeholder tap: focus the field (Vue calls `input.focus()`). |
| `on_focus` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `focus` emit. |
| `on_blur` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `blur` emit. |
| `on_keydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Vue: the `keydown` emit, forwarded after the Enter interception. |

<!-- api:end -->

## Замечания

- Поверхность ничего не хранит. Каждый временный флаг живёт в наборе `PasswordFeedback` (`focused`, `caps_lock`, `full_width`, `all_selected`, `pending_clear`): компонент выводит переходы ввода, фокуса и потери фокуса и публикует их через `on_feedback_change`, а хост передаёт набор прямо обратно.
- Обратная связь о caps-lock и полном выделении наблюдается хостом: события клавиатуры крейтов не несут состояния модификаторов и API выделения нет, поэтому эти два флага приходят через `feedback`.
- Точечная матрица — статичный SVG, а не canvas, поэтому нет ни ряби, ни дышащей анимации, ни покадрового дрожания. Она рисуется в `currentColor`.
- Раскрытые глифы — это `reveal_content` хоста; сам элемент никогда не переключает нативный `input` в `type="text"`.
- Слушателей на уровне документа нет: раскрытие удержанием заканчивается и на собственных рёбрах отпускания и ухода коробки, поэтому перетаскивание за пределы коробки завершает его раньше — никогда не застревает включённым, никогда не видно дольше запрошенного.
- Отправка по Enter — это `submit_on_enter`, и она срабатывает только на Enter без модификаторов вне композиции IME.
- Чистые помощники рядом с поверхностью стоит вызывать напрямую: `password_level` (`Weak` / `Fair` / `Strong`), `password_rule_table` / `password_validation` (первое невыполненное правило пары пароль / подтверждение) и `password_candidates` (детерминированный генератор подсказок — одно и то же зерно даёт один и тот же список).
- Исходник Vue этого компонента поставляется неэкспортированным из barrel пакета, поэтому у страницы нет вкладки Vue.

## Доступность

- Коробка — настоящий `<input type="password">` с `autocomplete` (по умолчанию `"off"`), `data-1p-ignore` и `data-lpignore`, чтобы менеджеры паролей не мешали, пока хост владеет потоком.
- Глаз — это `<button type="button">` с локализованным `aria-label`, следующим за режимом триггера: «Show password» / «Hide password» для переключателя, «Hold to show password» для удержания. Он управляем с клавиатуры через Space или Enter, а автоповтор удерживаемой клавиши игнорируется.
- Точка силы несёт `role="img"` и `aria-label` в форме «Password strength: Fair»; сама точечная матрица — декоративный элемент с `aria-hidden`.
- `placeholder` откатывается к «Enter your password» из каталога; заглушка — подсказка, а не имя — дай полю собственную видимую или программную подпись.

## Связанные компоненты

- [Input](./input.md) — общее текстовое поле: подпись, подсказка, строка ошибки, textarea и числовые режимы.
- [SearchInput](./search-input.md) — голое поле поиска со своим ведущим глифом и средством очистки.
- [NumberInput](./number-input.md) — числовое поле в коробке, со столбцом шага.
