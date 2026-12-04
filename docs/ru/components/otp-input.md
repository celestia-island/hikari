---
title: OtpInput Поле одноразового кода
icon: asterisk
component:
  layer: layer1
  group: text-inputs
  order: 60
  vue: HkOtpInput
  rust: OtpInput
---

# OtpInput Поле одноразового кода

`HkOtpInput` — поле кода по одной ячейке на символ: коды TOTP, SMS и проверки по почте, коды приглашений и коды восстановления. Ячейки — проекция единственной строки `modelValue`, поэтому поле остаётся контролируемым: ввод последовательности распространяет её вперёд по ячейкам, вставка проливает весь буфер обмена через них, Backspace отступает на ячейку назад, а `complete` срабатывает один раз на ребре «коротко → полно». Обращайтесь к нему всякий раз, когда код короток, непрерывен и вводится с другого устройства.

- Для числового количества внутри формы используйте [HkNumberInput](./number-input.md).
- Для произвольной строки, которую пользователь сочиняет, используйте [HkInput](./input.md).
- Для телефонного номера, принимающего код, используйте [HkPhoneInput](./phone-input.md).

## Импорт

```tsx
import { HkOtpInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // OtpInput, OtpSize
use hikari_components::prelude::*; // rsx!, VNode
```
Rust-форма — обычная функция, `OtpInput(OtpInputProps { … })`. `length` в зеркале зажимается в `1..=12`, точно как `cellCount` во Vue.

## Длина и группировка

`length` задаёт число ячеек — 6 — универсальная ширина для TOTP и SMS, 4 — для PIN. `separated` разбивает чётный ряд на две группы (форма `123 456`) и игнорируется при нечётном числе. `size` — `sm` / `md` / `lg` — только классы: блок ячейки, промежуток и потолок шрифта для каждой ступени принадлежат таблице стилей.

```hikari tsx
import { HkOtpInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", justifyItems: "start" };
const code = ref("");

export default () => (
  <div style={column}>
    <HkOtpInput modelValue={code.value} onUpdate:modelValue={(value) => (code.value = value)} length={6} label="Verification code" />
    <HkOtpInput modelValue="123456" length={6} separated label="Grouped" />
    <HkOtpInput modelValue="12" length={4} label="A four-digit PIN" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;justify-items:start",
        OtpInput {
            length: 6,
            label: Some("Verification code".to_string()),
            id: Some("otp-main".to_string()),
        }
        OtpInput {
            model_value: "123456".to_string(),
            length: 6,
            separated: true,
            label: Some("Grouped".to_string()),
        }
        OtpInput {
            model_value: "12".to_string(),
            length: 4,
            label: Some("A four-digit PIN".to_string()),
        }
    }
}
```
## Алфавит

По умолчанию только цифры; `alphanumeric` расширяет допустимый набор до `[0-9A-Za-z]` для кодов приглашений и восстановления. Алфавит проверяется дважды — фильтрацией на входе и цифровой клавиатурой на сенсорных устройствах через `inputmode`, — поэтому вставка из одних букв в цифровой ряд отбрасывается, а не рисуется в ячейке.

```hikari tsx
import { HkOtpInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkOtpInput modelValue="482913" length={6} label="SMS code" hint="Six digits." />
    <HkOtpInput modelValue="K7QF2M" length={6} alphanumeric label="Invite code" hint="Letters and digits." />
    <HkOtpInput modelValue="" length={8} alphanumeric label="Recovery code" size="lg" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;justify-items:start",
        OtpInput {
            model_value: "482913".to_string(),
            length: 6,
            label: Some("SMS code".to_string()),
            hint: Some("Six digits.".to_string()),
        }
        OtpInput {
            model_value: "K7QF2M".to_string(),
            length: 6,
            alphanumeric: true,
            label: Some("Invite code".to_string()),
            hint: Some("Letters and digits.".to_string()),
        }
        OtpInput {
            model_value: String::new(),
            length: 8,
            alphanumeric: true,
            label: Some("Recovery code".to_string()),
            size: OtpSize::Lg,
        }
    }
}
```
## Состояния и сообщения

`error` красит ряд и ячейки в канал ошибки и печатает строку сообщения; `hint` — тихая строка, показываемая, когда ошибки нет. `disabled` и `readonly` доходят до каждой ячейки, а отключённые ячейки ещё и публикуют `aria-disabled`. Ребро «коротко → полно» — то место, где хост отправляет или проверяет: `complete` срабатывает там один раз, а `autoSubmit` превращает его в сигнал отправки.

```hikari tsx
import { HkOtpInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", justifyItems: "start" };
const state = ref("Waiting for the code");

export default () => (
  <div style={column}>
    <HkOtpInput modelValue="" length={6} label="Verification code" hint="Six digits, sent by SMS." />
    <HkOtpInput modelValue="000000" length={6} label="Verification code" error="That code has expired." />
    <HkOtpInput modelValue="123456" length={6} label="Read-only" readonly disabled />
    <span>{state.value}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;justify-items:start",
        OtpInput {
            length: 6,
            label: Some("Verification code".to_string()),
            hint: Some("Six digits, sent by SMS.".to_string()),
        }
        OtpInput {
            model_value: "000000".to_string(),
            length: 6,
            label: Some("Verification code".to_string()),
            error: Some("That code has expired.".to_string()),
        }
        OtpInput {
            model_value: "123456".to_string(),
            length: 6,
            label: Some("Read-only".to_string()),
            readonly: true,
            disabled: true,
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `length` | `Number` | `6` | — |
| `error` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `size` | <code>String as () =&gt; "sm" &#124; "md" &#124; "lg"</code> | `"md"` | — |
| `disabled` | `Boolean` | `false` | — |
| `readonly` | `Boolean` | `false` | — |
| `alphanumeric` | `Boolean` | `false` | — |
| `separated` | `Boolean` | `false` | — |
| `autofocus` | `Boolean` | `false` | — |
| `id` | `String` | `undefined` | — |
| `submitOnEnter` | `Function as PropType<() => void>` | `undefined` | — |
| `autoSubmit` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `cellAriaLabel` | `Function as PropType<(index: number) => string>` | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `string` |
| `complete` | `string` |
| `focus` | `FocusEvent` |
| `blur` | `FocusEvent` |
| `keydown` | `KeyboardEvent` |

### Rust

**Свойства** — `OtpInput`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | The composed code, at most `length` characters (Vue: `modelValue`). |
| `length` | `i32` | `6` | Cell count; clamped to `1..=12` like Vue's `cellCount`. |
| `error` | `Option<String>` | `None` | Error ink + message line; also marks every cell `aria-invalid`. |
| `hint` | `Option<String>` | `None` | Quiet message under the row, shown only while `error` is unset. |
| `label` | `Option<String>` | `None` | Visible caption above the row. |
| `size` | `OtpSize` | `OtpSize::Md` | — |
| `disabled` | `bool` | `false` | — |
| `readonly` | `bool` | `false` | — |
| `alphanumeric` | `bool` | `false` | Accept `[0-9A-Za-z]` instead of digits only (invite / recovery codes). |
| `separated` | `bool` | `false` | Split an even row into two groups (the "123 456" SMS shape). |
| `id` | `Option<String>` | `None` | First cell's id (Vue: `id`); cell &#42;n&#42; gets `{id}-{n}`. |
| `submit_on_enter` | `Option<EventHandler<()>>` | `None` | Submit intent: Enter in any cell, and `auto_submit` on the fill edge. |
| `auto_submit` | `bool` | `false` | Fire `submit_on_enter` the moment the row fills (Vue: `autoSubmit`). |
| `aria_label` | `Option<String>` | `None` | Accessible name for the row (Vue: `ariaLabel`, falls back to `label`). |
| `cell_aria_label` | `Option<Callback<usize, String>>` | `None` | Per-cell accessible name (Vue: `cellAriaLabel`, called with the 1-based position). |
| `on_cursor_change` | `Option<EventHandler<usize>>` | `None` | The caret index Vue would have moved to (see the header delta) — auto-advance after a keystroke/paste, the step-back target after Backspace, the landing cell after ←/→/Home/End. |
| `on_input` | `Option<EventHandler<String>>` | `None` | Vue: `update:modelValue`, emitted with the sanitized code. |
| `on_complete` | `Option<EventHandler<String>>` | `None` | Vue: `complete`, fired on the short → full edge only. |
| `on_focus` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `focus` emit (per cell). |
| `on_blur` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `blur` emit (per cell). |
| `on_keydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Vue: the `keydown` emit, forwarded after the field's own handling. |
| `class` | `String` | `""` | Host classes, appended to the row (Vue merges `$attrs.class` there). |
| `style` | `String` | `""` | Host style, applied to the row (Vue merges `$attrs.style` there). |

<!-- api:end -->
## Доступность

- Ряд — это `role="group"`, названный `aria-label` с откатом к `label`; его необязательное описание указывает на id строки подсказки (`{id}-hint`). Видимая подпись — `<label>`, чей `for` нацелен на id первой ячейки, и каждая ячейка после первой получает `{id}-{index}`.
- Каждая ячейка несёт собственное имя, `Digit {n}` по умолчанию или то, что вернёт `cellAriaLabel` для позиции с единицы, — поэтому скринридер слышит «Digit 2 of 6», а не восемь анонимных вводов. Передавайте `ariaLabel`, когда ряду нужно имя, которого не может дать подпись.
- `error` ставит `aria-invalid` на каждую ячейку и рендерит сообщение в абзаце `role="alert"`, поэтому провал проверки объявляется без ручного возврата фокуса.
- Клавиатура: набранные символы двигают каретку вперёд, Backspace очищает текущую ячейку или отступает в предыдущую, Delete очищает только текущую, а стрелки, Home и End обходят ряд (Home/End прыгают к концам). Каждая ячейка — собственная остановка Tab.
- В браузере ряд включается в автозаполнение одноразового кода — первая ячейка несёт `autocomplete="one-time-code"` — и отключает autocapitalize, autocorrect и spellcheck, чтобы код никогда не «исправлялся».
- Зеркало Rust не может двигать фокус, поэтому оно сообщает индекс, на который Vue сфокусировался бы, через `on_cursor_change`; движение выполняет хост. Enter отправляет там, где это делал бы `submitOnEnter` во Vue, а `autoSubmit` порождает это на ребре «коротко → полно».

## Связанные компоненты

- [HkPhoneInput](./phone-input.md) — номер, на который отправляется код.
- [HkInput](./input.md) — любой свободный или секретный ввод.
- [HkNumberInput](./number-input.md) — числовое количество с шагами.
- [HkSearchInput](./search-input.md) — голое поле поиска.
