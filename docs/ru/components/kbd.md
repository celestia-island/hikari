---
title: Kbd Клавиша
icon: keyboard
component:
  layer: layer1
  group: typography
  order: 40
  vue: HkKbd
  rust: Kbd
---

# Kbd Клавиша

`HkKbd` рисует сочетание клавиш: строка `Ctrl+K` становится `<kbd>` с одним `<span>` на клавишу и разделителем `+` между ними, поэтому хост может стилизовать каждую клавишу и разделитель независимо. Это единственный компонент в библиотеке, который поставляется **без таблицы стилей** — `.hk-kbd`, `.hk-kbd-{size}`, `.hk-kbd-sep` и `.hk-kbd-key` — смысловые хуки, а оформление (рамка, радиус, фон, тень клавиши) — хостское.

- Подсказка о сочетании в конце строки команды — это этот компонент; сама строка — оформление навигации, а не типографический компонент.
- Одиночный глиф, заменяющий клавишу, — это [HkIcon](./icon.md) с `aria-hidden`, та же модель видимости, которую использует этот компонент.
- Тегоподобный чип, называющий токен, а не клавишу, — это [Tag](./tag.md).

## Импорт

```tsx
import { HkKbd } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Kbd, KbdSize
use hikari_components::prelude::*; // rsx!, VNode
```

Форма Rust — обычная функция, `Kbd(KbdProps { … })`, и она рендерит то же дерево: `kbd.hk-kbd.hk-kbd-{size}` с `aria-hidden="true"`, один span на клавишу, `span.hk-kbd-sep` перед каждой клавишей кроме первой и `span.hk-kbd-key` на каждую клавишу. Как и форма Vue, она поставляется с пустой таблицей стилей, поэтому обеим нужен CSS хоста для вида клавиш.

Обе формы живут в корне крейта и в prelude, поэтому примеры компилируются глобальными импортами библиотеки без дополнительной строки импорта.

## Размеры

Два шага: `sm` и `md` (по умолчанию). Это класс и ничего больше — у `HkKbd` нет таблицы стилей, к которой можно привязать размер, поэтому `hk-kbd-sm` и `hk-kbd-md` — два хука, по которым хост строит собственные правила размеров.

```hikari tsx
import { HkKbd } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkKbd keys="Ctrl+K" size="sm" />
    <HkKbd keys="Ctrl+K" />
    <HkKbd keys="Ctrl+Shift+K" size="sm" />
    <HkKbd keys="Ctrl+Shift+K" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;flex-wrap:wrap",
        Kbd { keys: "Ctrl+K".to_string(),
            size: KbdSize::Sm
        }
        Kbd { keys: "Ctrl+K".to_string() }
        Kbd { keys: "Ctrl+Shift+K".to_string(),
            size: KbdSize::Sm
        }
        Kbd { keys: "Ctrl+Shift+K".to_string() }
    }
}
```

## Разбиение и разделитель

`keys` разбивается по `+`, и каждый кусок обрезается, поэтому `"Ctrl+K"` и `"Ctrl + K"` рендерятся одинаково (две клавиши), а `"Ctrl+Shift+K"` рендерит три. Пустой кусок сохраняется: `"A++B"` рисует пустую клавишу между `A` и `B` — случайный двойной `+` в строке сочетания виден, а не проглатывается молча. Разделитель рисует компонент (`+`, в `span.hk-kbd-sep`), и его никогда не печатают в `keys`.

```hikari tsx
import { HkKbd } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkKbd keys="Ctrl+K" />
    <HkKbd keys="Ctrl + K" />
    <HkKbd keys="Ctrl+Shift+K" />
    <HkKbd keys="Esc" />
    <HkKbd keys="Cmd+Space" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        Kbd { keys: "Ctrl+K".to_string() }
        Kbd { keys: "Ctrl + K".to_string() }
        Kbd { keys: "Ctrl+Shift+K".to_string() }
        Kbd { keys: "Esc".to_string() }
        Kbd { keys: "Cmd+Space".to_string() }
    }
}
```

Первые два блока различаются побайтно и рендерят одно дерево — именно обрезка делает строку сочетания из конфигурационного файла или каталога переводов безопасной для передачи как есть.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `keys` | `String` | — | ✓ |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |

### Rust

**Свойства** — `Kbd`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `keys` | `String` | `""` | The shortcut, `+`-separated (Vue: `keys`, required). |
| `size` | `KbdSize` | `KbdSize::Md` | — |

<!-- api:end -->

## Доступность

- Вся `<kbd>` — `aria-hidden="true"`. Сочетание трактуется как **визуальный** аффорданс, повторяющий то, что окружающий интерфейс уже говорит: строка меню, чьё доступное имя — команда; подсказка, чей текст называет жест. Не полагайся на `HkKbd`, чтобы что-то объявить.
- Поскольку он скрыт от вспомогательных технологий, этот компонент — неверное место, чтобы хранить *единственную* копию обязательного нажатия. Если путь только для клавиатуры — единственный способ что-то сделать, скажи об этом текстом (или в доступном описании элемента управления), а не только в клавишах.
- Внутри ничего не фокусируемо: клавиши — это span, и компонент не принимает обработчиков. Аффорданс «нажми эту клавишу», который должен быть работоспособен, — это кнопка, и её подпись может упоминать сочетание.
- Обрезка — удобство рендеринга, а не нормализатор: держи `keys` в одном каноническом порядке (`Ctrl+Shift+K`, модификаторы первыми), чтобы две записи одного жеста не выглядели по-разному на двух экранах.

## Связанные компоненты

- [HkIcon](./icon.md) — одиночный глиф, тоже дружелюбный к `aria-hidden` и тоже нестилизованный по умолчанию.
- [Label](./label.md) — общая текстовая оболочка для строки, в конце которой стоит сочетание.
- [Tag](./tag.md) — чип для токена, фильтра или ключевого слова темы, а не для нажатия.
