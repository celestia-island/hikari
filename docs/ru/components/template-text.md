---
title: TemplateText Текст шаблона
icon: file-braces
component:
  layer: layer1
  group: text-inputs
  order: 110
  vue: HkTemplateText
  rust: TemplateText
---

# TemplateText Текст шаблона

`HkTemplateText` — половина поверхностей шаблонов заполнения только для чтения: шаблон `{{ token }}` отрисовывается как обычные текстовые фрагменты плюс один встроенный чип на токен, поэтому сохранённый шаблон читается в строке, карточке или представлении деталей в точности так, как он читается в редакторе, который его произвёл. Отрисовка — чистый показ: разбор и сериализация грамматики — байт-в-байт обратные операции, поэтому ничто показанное здесь никогда не переписывает то, что хранит хранилище.

- Редактируемый двойник — [HkTemplateField](./template-field.md); оба делят одну грамматику и один стиль чипа.
- Простой строке без подстановок компонент не нужен вовсе.

## Импорт

```tsx
import { HkTemplateText, type HkTemplateTokenDef } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TemplateText, TemplateTokenDef
use hikari_components::prelude::*; // rsx!, VNode
```

## Литеральный текст и чипы

Только `{{ word }}` с голым идентификатором внутри — `[A-Za-z0-9_]` — является токеном; всё прочее остаётся литеральным текстом, поэтому более богатая грамматика движка никогда не переписывается молча одной лишь отрисовкой через этот компонент. Чип всегда пишет каноническую форму `{{ name }}`, какой бы интервал ни использовало сохранённое значение.

```hikari tsx
import { HkTemplateText, type HkTemplateTokenDef } from "@celestia-island/hikari";

const tokens: HkTemplateTokenDef[] = [
  { name: "email", label: "Email", description: "The address the message goes to" },
  { name: "md5_email", label: "Email hash", description: "Lower-case MD5 of the address" },
];

export default () => (
  <HkTemplateText content="Hi {{email}}, your key is {{ md5_email }}." tokens={tokens} />
);
```

```hikari rust
let tokens = vec![
    TemplateTokenDef {
        name: "email".to_string(),
        label: Some("Email".to_string()),
        description: Some("The address the message goes to".to_string()),
        group: None,
    },
    TemplateTokenDef {
        name: "md5_email".to_string(),
        label: Some("Email hash".to_string()),
        description: Some("Lower-case MD5 of the address".to_string()),
        group: None,
    },
];
rsx! {
    TemplateText { content: "Hi {{email}}, your key is {{ md5_email }}.".to_string(), tokens: tokens }
}
```

`description` словаря становится `title` чипа, поэтому отрисованная строка всё ещё объясняет себя при наведении. `label` и `group` — поля со стороны меню; путь только для чтения никогда их не отрисовывает.

## Неизвестные токены и многострочность

Токен вне словаря всё равно становится чипом, помеченным `data-unknown` — рендерер не должен молча скрывать значение, которого он не понимает. `multiline` меняет встроенный фрагмент на переносящийся блок, что и нужно длинным URL в узкой колонке.

```hikari tsx
import { HkTemplateText, type HkTemplateTokenDef } from "@celestia-island/hikari";

const tokens: HkTemplateTokenDef[] = [
  { name: "base", label: "Base URL", description: "The site's public origin" },
  { name: "lang", label: "Locale", description: "Two-letter language tag" },
];

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "22rem" }}>
    <HkTemplateText content="{{ base }}/{{ lang }}/{{ path }}" tokens={tokens} />
    <HkTemplateText content="{{ base }}/very/long/path/{{ lang }}/index" tokens={tokens} multiline />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:22rem",
        TemplateText {
            content: "{{ base }}/{{ lang }}/{{ path }}".to_string(),
            tokens: vec![
                TemplateTokenDef { name: "base".to_string(), label: Some("Base URL".to_string()), description: Some("The site's public origin".to_string()), group: None },
                TemplateTokenDef { name: "lang".to_string(), label: Some("Locale".to_string()), description: Some("Two-letter language tag".to_string()), group: None },
            ],
            multiline: false,
        }
        TemplateText {
            content: "{{ base }}/very/long/path/{{ lang }}/index".to_string(),
            tokens: vec![
                TemplateTokenDef { name: "base".to_string(), label: Some("Base URL".to_string()), description: Some("The site's public origin".to_string()), group: None },
                TemplateTokenDef { name: "lang".to_string(), label: Some("Locale".to_string()), description: Some("Two-letter language tag".to_string()), group: None },
            ],
            multiline: true,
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
| `content` | `String` | — | ✓ |
| `tokens` | `Array as PropType<readonly HkTemplateTokenDef[]>` | `() => []` | — |
| `multiline` | `Boolean` | `false` | — |

### Rust

**Свойства** — `TemplateText`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `content` | `String` | `""` | The raw template string, verbatim from storage (Vue: `content`, required there; `""` here parses to an empty shell). |
| `tokens` | `Vec<TemplateTokenDef>` | `[]` | Vocabulary for descriptions / unknown marking. |
| `multiline` | `bool` | `false` | Wrap as a block (long URLs in narrow columns) instead of one inline run — the shell's `data-multiline`. |

<!-- api:end -->

## Доступность

- Компонент отрисовывает встроенный текст плюс неинтерактивные чипы, поэтому он не добавляет ни остановки фокуса, ни роли: он читается как часть окружающего предложения, что и нужно превью.
- Текст чипа — каноническое написание `{{ name }}`, а его `title` несёт описание словаря — наведение и вспомогательные технологии получают одно и то же объяснение.
- Неизвестный токен остаётся видимым и помеченным, а не скрытым, поэтому шаблон с устаревшей подстановкой читается как сломанный, а не молча как полный.

## Связанные компоненты

- [HkTemplateField](./template-field.md) — редактируемая половина: те же чипы, с панелью словаря и редактором чипов.
- [HkTagInput](./tag-input.md) — поле тегов поверх упорядоченного массива ключей.
- [HkMoneyInput](./money-input.md) — денежная сумма поверх канонического десятичного текста.
