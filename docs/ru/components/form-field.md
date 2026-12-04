---
title: FormField Поле формы
icon: form
component:
  layer: layer1
  group: text-inputs
  order: 160
  rust: FormField
---

# FormField Поле формы

`FormField` — устаревшая (legacy) поверхность миграции: колонка, которая складывает подпись, любой элемент управления, переданный дочерним, и одну завершающую текстовую строку — текст помощи или сообщение об ошибке. Она ещё и рисует подпись в цвете статуса. Это устаревшие (legacy) поверхности миграции, сохранённые для существующих страниц; новый код должен предпочитать [Input](./input.md), чьи свойства `label`, `hint`, `error` и `required` несут ту же тройку подпись / сообщение / маркер обязательности внутри самого поля.

- Прибегай к нему при миграции страницы, которая оборачивает несколько разных элементов управления в одну оболочку подписи и сообщения — дочерними могут быть любые узлы, не только текстовое поле.
- Для простого текстового или числового поля [Input](./input.md) и [NumberInput](./number-input.md) уже отрисовывают собственную подпись и строку сообщения.
- Статус ничего не валидирует: `status` только выбирает цвет подписи и коробки; ты задаёшь его из своей собственной валидации.

## Импорт

```rust
use hikari_components::*;          // FormField, FormFieldStatus
use hikari_components::prelude::*; // rsx!, VNode
```

Форма Rust — это обычная функция, `FormField(FormFieldProps { … })`. Внутри `rsx!` любое свойство можно опустить — опущенное свойство принимает значение по умолчанию. Дочерние элементы — это слот по умолчанию поля. Примеры ниже опускают импорты, которые страница только что показала.

## Подпись, маркер обязательности и текст помощи

`label` отрисовывает подпись; пустая строка означает «подписи нет вовсе». `required` добавляет к ней красную звёздочку. `help_text` отрисовывает одну строку под элементом управления. Дочерние элементы — всё, что ты положишь между ними.

```hikari rust
rsx! {
    div { style: "max-width:28rem",
        FormField {
            label: "Email".to_string(),
            required: true,
            help_text: Some("We only use it for sign-in.".to_string()),
            children: rsx! {
                input { placeholder: "name@example.com", style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
        FormField {
            label: "Nickname".to_string(),
            children: rsx! {
                input { placeholder: "Optional", style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
    }
}
```

## Статус и строка ошибки

`status` окрашивает подпись и обёртку одним из четырёх цветов: `FormFieldStatus::Default` (по умолчанию), `Error`, `Warning` и `Success`. Строка сообщения показывает `help_text` всякий раз, когда он задан; только когда `help_text` не задан, она показывает `error_message` (один только цвет ошибки никогда не подавляет текст помощи). При `show_status`, оставленном по умолчанию (`true`), эта строка появляется всякий раз, когда задан `error_message`; выключение скрывает строку, сохраняя цвет. В примере передаётся `help_text: None`, чтобы говорил именно вердикт.

```hikari rust
rsx! {
    div { style: "max-width:28rem",
        FormField {
            label: "Password".to_string(),
            status: FormFieldStatus::Error,
            help_text: None,
            error_message: Some("Must be at least 8 characters.".to_string()),
            children: rsx! {
                input { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
        FormField {
            label: "Storage path".to_string(),
            status: FormFieldStatus::Warning,
            help_text: None,
            error_message: Some("This path is on a slow volume.".to_string()),
            children: rsx! {
                input { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
        FormField {
            label: "API key".to_string(),
            status: FormFieldStatus::Success,
            help_text: None,
            error_message: Some("Key verified.".to_string()),
            children: rsx! {
                input { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
    }
}
```

## Текст помощи против сообщения, и любой элемент управления как ребёнок

`help_text` перевешивает `error_message`: когда заданы оба, отрисовывается только строка помощи. Поэтому текст помощи — место для постоянных инструкций, а строка сообщения — для текущего вердикта; значит, ты очищаешь текст помощи, когда хочешь, чтобы говорил вердикт. Дочерние элементы — это слот, поэтому поле может содержать переключатель, флажок, список — что угодно.

```hikari rust
rsx! {
    div { style: "max-width:28rem",
        FormField {
            label: "Display name".to_string(),
            help_text: Some("Shown to other people.".to_string()),
            error_message: Some("This line never renders while the help text is set.".to_string()),
            children: rsx! {
                input { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
        FormField {
            label: "Notifications".to_string(),
            children: rsx! {
                div { style: "display:flex;gap:12px;align-items:center",
                    Checkbox { checked: true, "Email me about releases" }
                }
            },
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Свойства** — `FormField`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `label` | `String` | `""` | — |
| `required` | `bool` | `false` | — |
| `help_text` | `Option<String>` | `None` | — |
| `error_message` | `Option<String>` | `None` | — |
| `status` | `FormFieldStatus` | `FormFieldStatus::Default` | — |
| `show_status` | `bool` | `true` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## Замечания

- Завершающая строка содержит одно сообщение, а не два: текст помощи и сообщение об ошибке делят слот, и текст помощи всегда побеждает. Полю, которому нужно показать оба сразу, нужна собственная вторая строка.
- `status` — чисто презентационный. Ничто в этом компоненте не проверяет дочерние элементы и не решает, валидно ли значение.
- `show_status` управляет только строкой сообщения; цвет статуса остаётся на подписи в любом случае, и `help_text` всё ещё побеждает, пока он задан.
- Строка сообщения всегда несёт класс `hk-form-field-error-msg`, каким бы ни был статус — цвет на подписи различает предупреждение и успех, сама строка нет.
- Дочерние элементы отрисовываются как есть: никакая подпись не связана с ними программно, и никакой id не генерируется.
- `class` и `style` попадают на обёртку.

## Доступность

- Подпись — это элемент `<label>` без `for`, поэтому она не связана с дочерним элементом управления. Дай ребёнку собственный `id` и явную связь, либо используй `aria-labelledby`, либо элемент управления, который называет себя сам.
- Маркер обязательности — это глиф `*`: он только визуальный. Задай `required` на самом элементе управления, чтобы вспомогательные технологии знали об этом.
- Строка сообщения не подключена к элементу управления как описание; когда это важно, соедини её с помощью `aria-describedby` на ребёнке.
- Цвет статуса — только цвет — текст сообщения тоже должен говорить, что не так.

## Связанные компоненты

- [Input](./input.md) — актуальное текстовое поле с собственной подписью, подсказкой, строкой ошибки и маркером обязательности.
- [NumberInput](./number-input.md) — числовое поле с завершающим столбцом шага.
