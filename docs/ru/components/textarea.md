---
title: Textarea Многострочное поле
icon: text-align-start
component:
  layer: layer1
  group: text-inputs
  order: 20
  vue: HkTextarea
  rust: Textarea
---

# Textarea Многострочное поле

`HkTextarea` — самостоятельный многострочный редактор: нативная `<textarea>` в тонкой обёртке, со счётом строк, необязательным автоприростом, нативным пределом `maxLength` и строкой `count / max` под ним. Он не несёт ни подписи, ни аффиксов, ни строки сообщения — этот хром принадлежит ветви textarea у [HkInput](./input.md).

- Для подписи, аффикса или строки ошибки используйте [HkInput](./input.md) с `type="textarea"`.
- Для однострочного ввода используйте [HkInput](./input.md).
- Для длинной прозы, которая должна считать символы против публичного предела, это и есть компонент: `showCount` плюс `maxLength`.

## Импорт

```tsx
import { HkTextarea } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Textarea
use hikari_components::prelude::*; // rsx!, VNode
```
Rust-форма — обычная функция, `Textarea(TextareaProps { … })`. Значение по умолчанию у его `rows` — 4, тогда как ветвь textarea у `HkInput` по умолчанию 3, поэтому самостоятельный редактор начинается на строку выше варианта в блоке.

## Строки и автоприрост

`rows` задаёт видимую высоту; `autoGrow` позволяет редактору расти по содержимому. Во Vue высота измеряется после каждого ввода и при изменении ширины (`scrollHeight` через `ResizeObserver`); зеркало Rust может лишь включить лицо автоприроста таблицы стилей (`resize: none; overflow: hidden`), поэтому хост, которому нужно растущее поле, фиксирует высоту сам.

```hikari tsx
import { HkTextarea } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const text = ref("");

export default () => (
  <div style={column}>
    <HkTextarea modelValue={text.value} onUpdate:modelValue={(value) => (text.value = value)} rows={3} placeholder="Three rows" />
    <HkTextarea modelValue="" rows={6} placeholder="Six rows" />
    <HkTextarea
      modelValue="This one grows as you type."
      autoGrow
      placeholder="Auto-grow"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Textarea { rows: 3, placeholder: Some("Three rows".to_string()) }
        Textarea { rows: 6, placeholder: Some("Six rows".to_string()) }
        Textarea {
            model_value: "This one grows as you type.".to_string(),
            auto_grow: true,
            placeholder: Some("Auto-grow".to_string()),
        }
    }
}
```
## Счётчик и предел

С `maxLength` и `showCount` обёртка рендерит `count / max` под редактором, и счёт краснеет, как только значение переходит предел. Счёт — это `String.length` значения в обеих формах — кодовые единицы UTF-16, поэтому астральный символ вроде эмодзи считается за 2.

```hikari tsx
import { HkTextarea } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkTextarea modelValue="" maxLength={280} showCount placeholder="Within the limit" />
    <HkTextarea modelValue="This sentence is already past the limit of thirty characters." maxLength={30} showCount />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Textarea {
            model_value: String::new(),
            max_length: Some(280),
            show_count: true,
            placeholder: Some("Within the limit".to_string()),
        }
        Textarea {
            model_value: "This sentence is already past the limit of thirty characters.".to_string(),
            max_length: Some(30),
            show_count: true,
        }
    }
}
```
## Отключение

Отключённый редактор приглушён и не фокусируется и не редактируется, но его текст остаётся читаемым и выделяемым; обёртка несёт маркер `hk-textarea-disabled`, по которому ключуется таблица стилей.

```hikari tsx
import { HkTextarea } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkTextarea modelValue="Submitted on 2026-11-18 and locked." rows={3} disabled />
    <HkTextarea modelValue="" rows={3} placeholder="Still editable" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Textarea {
            model_value: "Submitted on 2026-11-18 and locked.".to_string(),
            rows: 3,
            disabled: true,
        }
        Textarea { rows: 3, placeholder: Some("Still editable".to_string()) }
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
| `placeholder` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `rows` | `Number` | `4` | — |
| `autoGrow` | `Boolean` | `false` | — |
| `maxLength` | `Number` | `undefined` | — |
| `showCount` | `Boolean` | `false` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**Свойства** — `Textarea`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""`. |
| `placeholder` | `Option<String>` | `None` | Native placeholder (Vue default undefined). |
| `disabled` | `bool` | `false` | — |
| `rows` | `u32` | `4` | Visible row count (Vue: `rows`, default 4). |
| `auto_grow` | `bool` | `false` | Auto-grow opt-in (Vue: `autoGrow`); see the header delta — the mirror can only carry the sheet's autogrow face, not the measured height. |
| `max_length` | `Option<u32>` | `None` | Native `maxlength` cap (Vue: `maxLength`, default undefined). |
| `show_count` | `bool` | `false` | Render the `count / max` line (Vue: `showCount`). |
| `class` | `String` | `""` | — |
| `oninput` | `Option<EventHandler<String>>` | `None` | Fires with the field's new text (Vue: `update:modelValue`). |
| `onchange` | `Option<EventHandler<ChangeEvent>>` | `None` | Vue: the `change` emit (a listener the attrs spread brings along). |
| `attrs` | `Vec<(String, String)>` | `[]` | Attributes set on the field element by name, after the component's own — `title`, `data-*`, `aria-*`, test hooks (Vue: the attrs spread on the element). |
| `bare` | `bool` | `false` | Render the field element alone: no wrapper, no counter line, `class` on the element and none of the sheet's own classes — the host draws the chrome and keeps the event wiring. |

<!-- api:end -->
## Доступность

- Редактор — нативная `<textarea>`, поэтому он берёт фокус по Tab и принимает каждое платформенное сочетание клавиш текста. Его `value` едет на атрибуте `value` элемента в обеих формах, поэтому вспомогательные технологии читают то, что передал хост.
- Этот компонент не рендерит подписи, поэтому дайте ему имя от хоста: `<label>` рядом (с `for` и совпадающим `id`) или `ariaLabel` на элементе — передавайте `label` через [HkInput](./input.md), когда подпись принадлежит хрому блока.
- Счётчик — простой текст в соседнем `div`, а не live region: во время набора ничего не объявляется, что не даёт длинной вставке прерывать. Объявите предел сами, если жёсткий потолок важен.
- Нативная полоса прокрутки намеренно сохранена: живой каретке, композиции IME и выделению перетаскиванием нужен собственный прокрутчик браузера.

## Связанные компоненты

- [HkInput](./input.md) — поле в блоке, с `type="textarea"` для многострочного редактора с подписью.
- [HkSearchInput](./search-input.md) — однострочное поле поиска.
- [HkOtpInput](./otp-input.md) — другое поле, публикующее ребро завершения.
