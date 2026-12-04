---
title: PhoneInput Поле телефона
icon: phone
component:
  layer: layer1
  group: text-inputs
  order: 50
  vue: HkPhoneInput
  rust: PhoneInput
---

# PhoneInput Поле телефона

`HkPhoneInput` — поле телефонного номера с чипом кода страны на левом краю. Чип открывает список стран с поиском, сам номер — это только национальная часть, а поле санирует то, что принимает: цифры, пробелы и дефисы выживают, всё остальное (вставленный `+86`, скобки, случайные буквы) отбрасывается. Потеря фокуса полем порождает собранную форму E.164.

- Для адреса, идентификатора или любого другого свободного текста используйте [HkInput](./input.md).
- Для шестизначного кода проверки, отправленного на телефон, используйте [HkOtpInput](./otp-input.md).
- Если страна фиксирована развёртыванием, достаточно `HkInput` с префиксом `+86`.

## Импорт

```tsx
import { HkPhoneInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PhoneInput, DialCodeEntry, DIAL_CODES
use hikari_components::prelude::*; // rsx!, VNode
```
Rust-форма — обычная функция, `PhoneInput(PhoneInputProps { … })`. Его каталог стран — `DIAL_CODES`, если `countries` его не заменяет, а подпись чипа — `dial_code`.

## Строки формы

`modelValue` — только национальный номер, никогда не код набора, поэтому сохранённое значение остаётся годным при смене страны. `dialCode` принимает любую форму (`"+86"`, `"86"`, `"0086"`) и канонизируется только для сопоставления, поэтому круговой прогон через `v-model` сохраняет написание вызывающего. `label`, `hint` и `error` приходят прямо из [HkInput](./input.md), чью оболочку это поле вкладывает.

```hikari tsx
import { HkPhoneInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const national = ref("");

export default () => (
  <div style={column}>
    <HkPhoneInput
      modelValue={national.value}
      onUpdate:modelValue={(value) => (national.value = value)}
      dialCode="+86"
      placeholder="138 1234 5678"
      label="Mobile number"
      hint="A code arrives by SMS."
      required
    />
    <HkPhoneInput
      modelValue=""
      dialCode="+852"
      label="Mobile number"
      error="That number is not reachable."
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        PhoneInput {
            model_value: String::new(),
            dial_code: "+86".to_string(),
            placeholder: Some("138 1234 5678".to_string()),
            label: Some("Mobile number".to_string()),
            hint: Some("A code arrives by SMS.".to_string()),
            required: true,
        }
        PhoneInput {
            model_value: String::new(),
            dial_code: "+852".to_string(),
            label: Some("Mobile number".to_string()),
            error: Some("That number is not reachable.".to_string()),
        }
    }
}
```
## Размеры, только чтение и отключение

`size` едет на вложенном поле: `sm` / `md` / `lg`. `disabled` и `readonly` доходят и до поля, и до чипа — получатель только для чтения показывает номер, который нужно скопировать дословно, и страну ему тоже нельзя переключить.

```hikari tsx
import { HkPhoneInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkPhoneInput modelValue="" dialCode="+1" size="sm" placeholder="Small" />
    <HkPhoneInput modelValue="138 1234 5678" dialCode="+86" readonly label="Read-only" hint="Copied from the order." />
    <HkPhoneInput modelValue="138 1234 5678" dialCode="+86" disabled label="Disabled" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        PhoneInput {
            dial_code: "+1".to_string(),
            size: InputSize::Small,
            placeholder: Some("Small".to_string()),
        }
        PhoneInput {
            model_value: "138 1234 5678".to_string(),
            dial_code: "+86".to_string(),
            readonly: true,
            label: Some("Read-only".to_string()),
            hint: Some("Copied from the order.".to_string()),
        }
        PhoneInput {
            model_value: "138 1234 5678".to_string(),
            dial_code: "+86".to_string(),
            disabled: true,
            label: Some("Disabled".to_string()),
        }
    }
}
```
## Каталог стран

`countries` ограничивает список — развёртывание только для материкового Китая передаёт одну строку, — а встроенный каталог (`DIAL_CODES`, Китай первым) является значением по умолчанию. Чип показывает канонический код `+…` разрешённой страны плюс каретку; выбор строки порождает код набора, порождает собранное изменение и во Vue заново фокусирует поле номера, чтобы «выбрал и набирай» не требовало второго касания. Зеркало Rust не может двигать фокус, поэтому оно сообщает запрос через контролируемую пару `open` / `on_open_change` вместо этого.

```hikari tsx
import { HkPhoneInput, type DialCodeEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const mainland: DialCodeEntry[] = [
  { iso: "cn", dial: "86", en: "China", zh: "中华人民共和国" },
  { iso: "hk", dial: "852", en: "Hong Kong (China)", zh: "中国香港" },
];

export default () => (
  <div style={column}>
    <HkPhoneInput modelValue="" dialCode="+86" countries={mainland} label="Scoped catalog" />
    <HkPhoneInput modelValue="" dialCode="+86" label="The full catalog" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        PhoneInput {
            dial_code: "+86".to_string(),
            countries: Some(vec![
                DialCodeEntry::new("cn", "86", "China", "中华人民共和国"),
                DialCodeEntry::new("hk", "852", "Hong Kong (China)", "中国香港"),
            ]),
            label: Some("Scoped catalog".to_string()),
        }
        PhoneInput {
            dial_code: "+86".to_string(),
            label: Some("The full catalog".to_string()),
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
| `dialCode` | `String` | `"+86"` | — |
| `countries` | `Array as PropType<readonly DialCodeEntry[]>` | `() => DIAL_CODES` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `Boolean` | `false` | — |
| `readonly` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `label` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `required` | `Boolean` | `false` | — |
| `name` | `String` | `undefined` | — |
| `submitOnEnter` | `Function as PropType<() => void>` | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `string` |
| `update:dialCode` | `string` |
| `dialchange` | `string` |
| `change` | `string` |
| `focus` | `FocusEvent` |
| `blur` | `FocusEvent` |

### Rust

**Свойства** — `PhoneInput`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | The national number only — never the dial code (Vue: `modelValue`). |
| `dial_code` | `String` | `"+86".to_string()` | Dial code in any shape; kept as given, canonicalized only for matching (Vue: `dialCode`, default `"+86"`). |
| `countries` | `Option<Vec<DialCodeEntry>>` | `None` | Country catalog; `None` uses the bundled `DIAL_CODES` (Vue: `countries`, defaulting to the same table). |
| `placeholder` | `Option<String>` | `None` | Native placeholder for the number field. |
| `disabled` | `bool` | `false` | — |
| `readonly` | `bool` | `false` | — |
| `size` | `InputSize` | `InputSize::Medium` | Field size step, carried into the nested `HkInput`. |
| `label` | `Option<String>` | `None` | Caption above the box. |
| `error` | `Option<String>` | `None` | Error ink + message line. |
| `hint` | `Option<String>` | `None` | Secondary message line, shown only when there is no error. |
| `required` | `bool` | `false` | — |
| `name` | `Option<String>` | `None` | Native `name` for the number field. |
| `submit_on_enter` | `Option<EventHandler<()>>` | `None` | Submit intent for Enter inside the number field. |
| `open` | `bool` | `false` | The picker's disclosure state (Vue owns this internally; the mirror is controlled — see the header delta). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the requested disclosure state when the chip is pressed. |
| `on_input` | `Option<EventHandler<String>>` | `None` | Vue's `update:modelValue`: the sanitized national number. |
| `on_dial_change` | `Option<EventHandler<String>>` | `None` | Vue's `update:dialCode` + `dialchange` (same payload, collapsed): the canonical `"+86"` shape. |
| `on_change` | `Option<EventHandler<String>>` | `None` | Vue's `change`: the composed E.164 on blur (`""` when the number is empty) — validate or submit without recomputing `phone_format_e164`. |
| `on_focus` | `Option<EventHandler<FocusEvent>>` | `None` | Vue's `focus` emit. |
| `on_blur` | `Option<EventHandler<FocusEvent>>` | `None` | Vue's `blur` emit. |
| `class` | `String` | `""` | Host classes, appended to the root wrapper. |
| `style` | `String` | `""` | Host style, applied to the root wrapper. |

<!-- api:end -->
## Доступность

- Чип — настоящая `<button type="button">`, публикующая `aria-haspopup="listbox"` и `aria-expanded`, и названная страной и локализованным «Choose country code» — видимый текст только код. В зеркале Rust панель — встроенный listbox (`role="listbox"` с одним `role="option"` на строку, каждый с `aria-selected`); форма Vue открывает общий выборщик аффиксов.
- Поле номера — вложенный [HkInput](./input.md), поэтому оно сохраняет привязку подписи того поля, строку `error` / `hint` и обработку Enter. Во Vue поле ещё и несёт `inputmode="tel"` (поднимая телефонную клавиатуру на сенсорных устройствах) и `maxlength="18"`; зеркало Rust оставляет оба хосту.
- `readonly` отключает и чип, и поле: номер, который нельзя редактировать, не должен получать префикс другой страны.
- Собранный E.164 приходит в `change` при потере фокуса — проверяйте или отправляйте из этой полезной нагрузки, а не выводите его заново, и держите национальное значение для своего хранилища.
- Слишком узкое ограничение имеет цену: поле, ограниченное материковым Китаем, молча отклоняет номер `+1`, который пользователь вставляет. Держите каждый путь диспетчеризации телефоноспособным.

## Связанные компоненты

- [HkInput](./input.md) — оболочка поля, которую вкладывает этот элемент управления.
- [HkSearchInput](./search-input.md) — голое поле поиска с кнопкой очистки.
- [HkNumberInput](./number-input.md) — числовое поле с колонкой шагов.
- [HkOtpInput](./otp-input.md) — одноразовый код, который доставляет SMS.
