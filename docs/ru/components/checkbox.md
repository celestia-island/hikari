---
title: Checkbox Флажок
icon: square-check-big
component:
  layer: layer1
  group: choice-controls
  order: 10
  vue: HkCheckbox
  rust: Checkbox
---

# Checkbox Флажок

`HkCheckbox` — это независимый выбор «вкл/выкл»: квадратная рамка с глифом галочки, необязательная подпись и третье состояние — indeterminate (неопределённое), которое рисует чёрточку, означающую «что-то из перечисленного ниже выбрано». Он только управляемый: хост передаёт `modelValue` и слушает `update:modelValue`. Тот же компонент рендерит и круглый вариант (`type="radio"`), который представляет собой одну строку группы переключателей.

- Для выбора, взаимоисключающего с соседями — ровно одного из набора — используй [HkRadio](./radio.md): он владеет целой группой и её вариантами.
- Для настройки, которая вступает в силу сразу, без отправки формы, используй [HkSwitch](./switch.md).
- Для числового значения, выбираемого вдоль диапазона, используй [HkSlider](./slider.md) или поле со счётчиком [HkNumberInput](./number-input.md).

## Импорт

```tsx
import { HkCheckbox } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Checkbox, CheckboxSize, CheckboxType
use hikari_components::prelude::*; // rsx!, VNode
```

Rust-форма — это обычная функция `Checkbox(CheckboxProps { … })`. В Vue состояние называется `modelValue`: это `boolean`, который заодно служит маркером третьего состояния (`null` рисует чёрточку); Rust-зеркало разделяет его на два флага — `checked` и `indeterminate`, потому что Rust-овский `bool` не может нести `null`.

## Отмечено, не отмечено и неопределённое состояние

`modelValue` — это всё состояние целиком: `true` рисует глиф галочки, `false` рисует пустую рамку, а `null` рисует неопределённую чёрточку. Клик по чёрточке сообщает `true` — браузер убирает чёрточку и ставит галочку — поэтому один и тот же элемент управления может означать «все строки ниже» и сам себя приводить в порядок. В Rust-зеркале этой первой рамке соответствует пара `checked: false` / `indeterminate: true`. Vue-пример ниже живой: нажимай на рамки, чтобы увидеть, как состояние следует за кликом.

`HkCheckbox` объявляет `modelValue` как prop типа `Boolean`, поэтому ветка `null` — это состояние времени выполнения, а не объявленный тип TypeScript; хост, управляющий чёрточкой, держит собственное состояние `boolean | null` и пробрасывает его. Примеры на этой странице остаются в пределах объявленного типа.

```hikari tsx
import { HkCheckbox } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };
const all = ref(false);

export default () => (
  <div style={column}>
    <HkCheckbox
      modelValue={all.value}
      onUpdate:modelValue={(value) => (all.value = value)}
      label="Select every row"
    />
    <HkCheckbox modelValue={false} label="Unchecked" />
    <HkCheckbox modelValue={true} label="Checked" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Checkbox {
            indeterminate: true,
            label: Some("Select every row".to_string()),
        }
        Checkbox {
            checked: false,
            label: Some("Unchecked".to_string()),
        }
        Checkbox {
            checked: true,
            label: Some("Checked".to_string()),
        }
    }
}
```

## Размеры и вариант-переключатель

`size` — `sm` / `md` (по умолчанию) / `lg` — масштабирует вместе рамку, глиф и подпись. `type="radio"` заменяет квадратную рамку и её глиф галочки на круглую рамку с точкой, а `indeterminate` на этой ветке игнорируется: у переключателя нет третьего состояния.

```hikari tsx
import { HkCheckbox } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkCheckbox modelValue={true} size="sm" label="Small" />
    <HkCheckbox modelValue={true} label="Medium, the default" />
    <HkCheckbox modelValue={true} size="lg" label="Large" />
    <HkCheckbox modelValue={true} type="radio" label="A round box" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Checkbox {
            checked: true,
            size: CheckboxSize::Sm,
            label: Some("Small".to_string()),
        }
        Checkbox {
            checked: true,
            label: Some("Medium, the default".to_string()),
        }
        Checkbox {
            checked: true,
            size: CheckboxSize::Lg,
            label: Some("Large".to_string()),
        }
        Checkbox {
            checked: true,
            input_type: CheckboxType::Radio,
            label: Some("A round box".to_string()),
        }
    }
}
```

## Отключённое состояние, подпись и изменение

`disabled` приглушает элемент управления, выводит его из порядка Tab и заглушает изменение: клик ничего не сообщает. Подпись задаётся через `label`, и слот по умолчанию имеет приоритет над ней, когда вызывающему нужна разметка, а не текст — тот же порядок Rust-зеркало сохраняет между `label` и его элементом `children`. Каждое принятое переключение отправляет `update:modelValue` с тем состоянием отметки, которое теперь сообщает браузер; своё состояние привязывай там.

Примеры Rust в этом разделе прикрепляют обработчик события; фенсы выполняются без браузера, поэтому вывод — это отрендеренный снимок.

```hikari tsx
import { HkCheckbox } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkCheckbox modelValue={true} label="Email me about releases" onUpdate:modelValue={() => undefined} />
    <HkCheckbox modelValue={true} disabled label="Disabled, and stays that way" />
    <HkCheckbox modelValue={false}>
      <span>I accept the <strong>terms</strong></span>
    </HkCheckbox>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Checkbox {
            checked: true,
            label: Some("Email me about releases".to_string()),
            on_change: Some(EventHandler::new(|_checked: bool| {})),
        }
        Checkbox {
            checked: true,
            disabled: true,
            label: Some("Disabled, and stays that way".to_string()),
        }
        Checkbox {
            children: rsx! {
                span { "I accept the " strong { "terms" } }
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
| `label` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `type` | <code>String as PropType&lt;"checkbox" &#124; "radio"&gt;</code> | `"checkbox"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `boolean` |

### Rust

**Свойства** — `Checkbox`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `checked` | `bool` | `false` | Controlled checked state (Vue: `modelValue`, default `false`). |
| `indeterminate` | `bool` | `false` | Controlled indeterminate marker (Vue: `modelValue === null`). |
| `disabled` | `bool` | `false` | — |
| `input_type` | `CheckboxType` | `CheckboxType::Checkbox` | Native input kind (Vue: `type`). |
| `size` | `CheckboxSize` | `CheckboxSize::Md` | — |
| `label` | `Option<String>` | `None` | Label text; the default slot (`children`) wins over it when present. |
| `on_change` | `Option<EventHandler<bool>>` | `None` | Emitted with the checked state after a toggle; a no-op while disabled. |
| `children` | `Element` | `(empty)` | Rich label content (Vue: the default slot). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<label>`. |
| `style` | `String` | `""` | — |

<!-- api:end -->

## Доступность

- Корень — это `<label>`, а нативный `<input type="checkbox">` находится внутри него, поэтому клик в любом месте подписи или рамки активирует элемент управления, а подпись является его доступным именем без всякой связки через `id`.
- Роль и состояние отметки принадлежат input; компонент не добавляет собственного `aria-checked`, потому что это объявляло бы состояние дважды.
- Неопределённое состояние — это собственный флаг `indeterminate` у input в браузере; чёрточка рисуется рядом с ним и не является вторым состоянием, которое нужно описывать.
- `disabled` использует нативный атрибут, поэтому элемент управления покидает порядок Tab и объявляется недоступным.
- Кольцо фокуса рисуется на рамке из `:focus-visible` вложенного input, поэтому фокус клавиатуры виден, хотя сам input прозрачный.

## Связанные компоненты

- [HkRadio](./radio.md) — сосед с выбором одного варианта: одна строка на вариант, с группой вокруг них.
- [HkSwitch](./switch.md) — настройка «вкл/выкл», действующая сразу.
- [HkSlider](./slider.md) — выбор вдоль числового диапазона.
- [HkFormField](./form-field.md) — оболочка подписи и сообщения для элемента управления, которому нужна строка с меткой.
