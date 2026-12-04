---
title: Switch Переключатель
icon: toggle-right
component:
  layer: layer1
  group: choice-controls
  order: 30
  vue: HkSwitch
  rust: Switch
---

# Switch Переключатель

`HkSwitch` — немедленная настройка вкл/выкл: дорожка с ползунком, который сдвигается вправо, когда значение включено. Он построен на нативном `<input type="checkbox">`, скрытом внутри `<label>`, поэтому клик по подписи, дорожке или ползунку переключает одно и то же значение, а изменение объявляется так, как объявляют флажок. Прибегай к нему, когда переключение значения действует сразу — предпочтение, живой фильтр, — а не собирается к отправке.

- Для значения, собираемого в форму и подтверждаемого позже, используй [HkCheckbox](./checkbox.md).
- Для выбора, исключающего своих соседей, используй [HkRadio](./radio.md).
- Для числового уровня, выбранного вдоль диапазона, используй [HkSlider](./slider.md).

## Импорт

```tsx
import { HkSwitch } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Switch, SwitchSize, SwitchColor
use hikari_components::prelude::*; // rsx!, VNode
```

Форма Rust — обычная функция, `Switch(SwitchProps { … })`. `modelValue` становится `checked`, а `update:modelValue` становится `on_change`, который несёт переключённое значение, а не то, что хост уже держит.

## Размеры и цвета

Три размера дорожки — `sm`, `md` (по умолчанию), `lg` — и четыре «чернила» включённого состояния: `primary` (по умолчанию), `secondary`, `danger` и `warning`. `color` закрашивает дорожку только пока переключатель включён; выключенная дорожка — общая нейтральная заливка, поэтому выключенный переключатель `danger` выглядит как любой другой.

```hikari tsx
import { HkSwitch } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkSwitch modelValue={true} size="sm" label="Small" />
    <HkSwitch modelValue={true} label="Primary, the default" />
    <HkSwitch modelValue={true} size="lg" label="Large" />
    <HkSwitch modelValue={true} color="secondary" label="Secondary" />
    <HkSwitch modelValue={true} color="danger" label="Danger" />
    <HkSwitch modelValue={true} color="warning" label="Warning" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Switch {
            checked: true,
            size: SwitchSize::Sm,
            label: Some("Small".to_string()),
        }
        Switch {
            checked: true,
            label: Some("Primary, the default".to_string()),
        }
        Switch {
            checked: true,
            size: SwitchSize::Lg,
            label: Some("Large".to_string()),
        }
        Switch {
            checked: true,
            color: SwitchColor::Secondary,
            label: Some("Secondary".to_string()),
        }
        Switch {
            checked: true,
            color: SwitchColor::Danger,
            label: Some("Danger".to_string()),
        }
        Switch {
            checked: true,
            color: SwitchColor::Warning,
            label: Some("Warning".to_string()),
        }
    }
}
```

## Текст внутри дорожки

`checkedContent` и `uncheckedContent` помещают короткое слово внутрь дорожки рядом с ползунком: рендерится только одно из них и только на своей стороне состояния. Это простые строки, а не слоты, поэтому дорожка может говорить `ON` / `OFF` без дополнительной разметки.

Пример Vue живой: нажми переключатель, чтобы увидеть, как меняется слово в дорожке.

```hikari tsx
import { HkSwitch } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };
const wifi = ref(true);

export default () => (
  <div style={column}>
    <HkSwitch
      modelValue={wifi.value}
      onUpdate:modelValue={(value) => (wifi.value = value)}
      checkedContent="ON"
      uncheckedContent="OFF"
      label="Wi-Fi"
    />
    <span>The radio is {wifi.value ? "on" : "off"}.</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Switch {
            checked: true,
            checked_content: Some("ON".to_string()),
            unchecked_content: Some("OFF".to_string()),
            label: Some("Wi-Fi".to_string()),
        }
        Switch {
            checked: false,
            checked_content: Some("ON".to_string()),
            unchecked_content: Some("OFF".to_string()),
            label: Some("Wi-Fi".to_string()),
        }
    }
}
```

## Отключённое состояние, подпись и доступное имя

`disabled` притушивает переключатель и заглушает оба пути переключения. Подпись — `label`, а слот по умолчанию побеждает её для богатого содержимого. `ariaLabel` называет элемент управления явно: он побеждает `label`, а пустая строка никогда не изобретает имя — поэтому переключатель, ведомый внешней подписью, продолжает работать, и компонент не фабрикует для него пустую подпись.

Rust-пример ниже прикрепляет обработчик; фрагмент выполняется без браузера, поэтому его вывод — отрендеренный снимок.

```hikari tsx
import { HkSwitch } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkSwitch modelValue={true} label="Send usage data" onUpdate:modelValue={() => undefined} />
    <HkSwitch modelValue={false} disabled label="Locked by the administrator" />
    <HkSwitch modelValue={true} ariaLabel="Beta features" />
    <HkSwitch modelValue={false}>
      <span>Compact <strong>rows</strong></span>
    </HkSwitch>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Switch {
            checked: true,
            label: Some("Send usage data".to_string()),
            on_change: Some(EventHandler::new(|_checked: bool| {})),
        }
        Switch {
            checked: false,
            disabled: true,
            label: Some("Locked by the administrator".to_string()),
        }
        Switch {
            checked: true,
            aria_label: Some("Beta features".to_string()),
        }
        Switch {
            checked: false,
            children: rsx! {
                span { "Compact " strong { "rows" } }
            },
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
| `modelValue` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `color` | <code>String as PropType&lt;"primary" &#124; "secondary" &#124; "danger" &#124; "warning"&gt;</code> | `"primary"` | — |
| `label` | `String` | `undefined` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `checkedContent` | `String` | `undefined` | — |
| `uncheckedContent` | `String` | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `boolean` |

### Rust

**Свойства** — `Switch`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `checked` | `bool` | `false` | Controlled checked state (Vue: `modelValue`, default `false`). |
| `disabled` | `bool` | `false` | — |
| `size` | `SwitchSize` | `SwitchSize::Md` | — |
| `color` | `SwitchColor` | `SwitchColor::Primary` | Checked ink (Vue: `color`). |
| `label` | `Option<String>` | `None` | Label text; the default slot (`children`) wins over it when present. |
| `aria_label` | `Option<String>` | `None` | Explicit accessible name for caption-less callers (Vue `ariaLabel`); wins over `label`, empty strings never fabricate a name. |
| `checked_content` | `Option<String>` | `None` | Text shown inside the track while checked (Vue: `checkedContent`). |
| `unchecked_content` | `Option<String>` | `None` | Text shown inside the track while unchecked (Vue: `uncheckedContent`). |
| `on_change` | `Option<EventHandler<bool>>` | `None` | Emitted with the toggled value; a no-op while disabled. |
| `children` | `Element` | `(empty)` | Rich label content (Vue: the default slot). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<label>`. |
| `style` | `String` | `""` | — |

<!-- api:end -->

## Доступность

- Корень — `<label>` вокруг нативного `<input type="checkbox">`, поэтому подпись — имя переключателя, а клик в любом месте строки его переключает.
- Роль и состояние отмеченности принадлежат нативному input; компонент не добавляет `aria-checked`, что объявило бы состояние дважды.
- `ariaLabel` даёт переключателю без подписи детерминированное имя: явная подпись побеждает, `label` — запасной вариант, и ничего не изобретается, когда обе пусты. Без него переключатель, чья дорожка показывает `ON` / `OFF`, взял бы это слово как часть своего имени.
- Input визуально стёрт, поэтому кольцо фокуса рисуется на дорожке из `:focus-visible` input; переключатель остаётся достижимым и видимым в порядке Tab.
- `disabled` использует нативный атрибут, поэтому элемент управления покидает клавиатурный порядок и объявляется недоступным.

## Связанные компоненты

- [HkCheckbox](./checkbox.md) — значение, собираемое в форму, с третьим неопределённым состоянием.
- [HkRadio](./radio.md) — группа одиночного выбора.
- [HkSlider](./slider.md) — число, выбранное вдоль диапазона.
- [HkFormField](./form-field.md) — оболочка подписи и сообщения для элемента управления, которому нужна строка подписи.
