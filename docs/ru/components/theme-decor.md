---
title: Декор темы
icon: shapes
component:
  layer: layer3
  group: window-desktop
  order: 360
  vue: HkThemeDecor
  rust: ThemeDecor
---

# ThemeDecor Декор темы

`HkThemeDecor` разрешает **слот** декора относительно окружающей темы и рендерит то, что эта тема — или откат `"*"`, или встроенный пол hikari — для него зарегистрировала, и не больше. Весь его контракт — *содержимое, никогда размещение*: он не рендерит **обёрточного элемента** (корень разрешённого компонента и есть узел, который видит ваша вёрстка) и никогда не задаёт собственный `position`.

- Обращайтесь к нему, когда у страницы есть дыра, чьё содержимое — решение темы: лоток статуса в подвале, плейсхолдер секции, фон, — чтобы тема могла заполнить её, не импортируя хосту виджеты каждой темы.
- `size` пересылается **только** декору, который объявляет свойство `size`; лестница — из контракта (`xs` / `sm` / `md` / `lg`), а лоток темы по умолчанию реализует только `sm` / `md` / `lg`.
- Незарегистрированный слот не рендерит ничего вовсе — ни плейсхолдера, ни исключения. «У этой темы нет лотка» — законное состояние, и оно молчаливое. Впрочем, встроенный нижний уровень hikari регистрирует `placeholder.screen`, `placeholder.section`, `empty`, `divider` и `emergency.icon` (глиф аварийной полосы — см. [EmergencyAlert](./emergency-alert.md)). Полоса также рисует этот глиф как запасной вариант, поэтому он есть даже без `initTheme()`.
- Фон на всю страницу — [WallpaperBackdrop](./wallpaper-backdrop.md), который сам является компонентом, регистрируемым хостами на слоте `backdrop`.

## Импорт

```tsx
import { HkThemeDecor, type HkThemeDecorSize } from "@celestia-island/hikari";
import { registerThemeDecor, registerStandardThemeDecor } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;
use hikari_components::prelude::*; // ThemeDecorProps, rsx!, VNode, Callback
use hikari_components::theme::{ThemeDecor, ThemeDecorRecord};
```
`ThemeDecor` в Rust живёт в **`theme::`**, а не в корне крейта, поэтому голое имя не в области видимости из prelude — один `rsx! { ThemeDecor { … } }` падает с ``cannot find function `ThemeDecor` in this scope`` (E0425). Четыре написания собирали на этом дереве:

| Написание | Результат |
| --- | --- |
| `rsx! { ThemeDecor { … } }` только с глобами крейта/prelude | **падает** — `E0425: cannot find function, tuple struct or tuple variant \`ThemeDecor\` in this scope` |
| `rsx! { theme::ThemeDecor { … } }` | **падает** — `error: unexpected token` (тег `rsx!` — идентификатор, никогда путь) |
| `use hikari_components::theme::ThemeDecor;`, затем `rsx! { ThemeDecor { … } }` | **собирается** |
| `use hikari_components::theme::theme_decor::{ThemeDecor, ThemeDecorRecord};`, затем голый тег | **собирается** |

Обе рабочие формы — именованные импорты, поставленные **до** выражения `rsx!`, внутри того же блока. Форма поддерева (`theme::theme_decor::…`) используется в примерах ниже, потому что это модуль, в котором два элемента действительно живут, и она ещё приносит `ThemeDecorRecord`.

## Запись, порядок разрешения и что получает `render`

На стороне Rust регистрация — это `ThemeDecorRecord`: реестром владеет хост и передаёт его свойством, поэтому сам компонент чист:

```text
ThemeDecorRecord { theme_id, slot, builtin, declares_size, render }
```
Разрешение — лестница из трёх уровней, и уровни остаются различными: сначала **точный** id темы, затем подстановочный `"*"`, затем пол `builtin`. Ничего в слоте вовсе разрешается в ничего. `render` — это `Callback<Option<String>, Element>`: он получает **действительно пересланный размер**, а сборка свойств (зарегистрированные значения по умолчанию, слитые с переопределениями хоста) происходит внутри него — что сохраняет правило приоритета Vue: «явный `size` ложится, только когда цель его объявляет».

```hikari tsx
import { HkThemeDecor } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "flex", gap: "16px", alignItems: "center", minHeight: "48px" }}>
    <HkThemeDecor slot="status.tray" size="sm" />
    <HkThemeDecor slot="status.tray" size="md" />
    <HkThemeDecor slot="placeholder.section" />
  </div>
);
```

```hikari rust
use hikari_components::theme::theme_decor::{ThemeDecor, ThemeDecorRecord};

// One registry, host-owned: an exact-theme tray and a wildcard placeholder.
let registry = vec![
    ThemeDecorRecord {
        theme_id: "night".to_string(),
        slot: "status.tray".to_string(),
        builtin: false,
        declares_size: true,
        render: Callback::new(|size: Option<String>| {
            let size = size.unwrap_or_else(|| "md".to_string());
            rsx! { div { class: "host-tray", {format!("status tray ({size})")} } }
        }),
    },
    ThemeDecorRecord {
        theme_id: "*".to_string(),
        slot: "placeholder.section".to_string(),
        builtin: false,
        declares_size: false,
        render: Callback::new(|_size: Option<String>| {
            rsx! { div { class: "host-placeholder", "Nothing here yet" } }
        }),
    },
];
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;min-height:48px",
        ThemeDecor {
            slot: "status.tray".to_string(),
            theme_id: "night".to_string(),
            registry: registry.clone(),
            size: Some("sm".to_string()),
        }
        ThemeDecor {
            slot: "placeholder.section".to_string(),
            theme_id: "day".to_string(),
            registry,
            size: None,
        }
    }
}
```
Второй декор — это уровень подстановки, делающий свою работу: `theme_id: "day"` не совпадает ни с точной записью, поэтому разрешается плейсхолдер `"*"`. Его `declares_size` равно `false`, поэтому отброшенный хостом `size` никогда не протекает на узел DOM.

## Размер, переопределения и две реактивные оси

`decorProps` во Vue — переопределения хоста, побеждающие зарегистрированные значения по умолчанию. Их взаимодействие с `size` зависит от цели: когда декор **объявляет** свойство `size`, явный `size` побеждает, а `decorProps.size` игнорируется; когда он его **не** объявляет, явный `size` отбрасывается, а `decorProps` пересылается дословно — поэтому ключ `size` внутри `decorProps` ложится на узел DOM цели через сквозную передачу атрибутов Vue, в отличие от свойства. Зеркало Rust сохраняет тот же приоритет, причём `declares_size` на записи заменяет интроспекцию Vue (`declaresSize`).

В Vue разрешение реактивно по обеим осям: переключение `useTheme().currentTheme` разрешает заново на месте, и регистрация, пришедшая после первого рендера, тоже разрешает заново (`themeDecorVersion`). Элемент перемонтируется, только когда новая тема разрешается в другой компонент, что и есть собственное правило типов vnode во Vue, а не что-то, что добавляет этот компонент.

**[D]** У зеркала Rust реактивности нет вовсе: переключение темы или поздняя регистрация разрешается заново потому, что **хост перерендеривает с новыми свойствами**. Это и есть документированная дельта, и поэтому реестр там — явное свойство.

```hikari tsx
import { HkThemeDecor } from "@celestia-island/hikari";
import { ref } from "vue";

const slots = ["status.tray", "status.tray", "placeholder.section"] as const;
const sizes = ["sm", "lg", undefined] as const;
const showTray = ref(true);

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "360px" }}>
    {slots.map((slot, index) => (
      <div key={`${slot}-${index}`} style={{ minHeight: "40px", borderTop: "1px solid rgb(var(--color-text) / 10%)" }}>
        <HkThemeDecor slot={slot} size={sizes[index]} decorProps={{ "data-host": "demo" }} />
      </div>
    ))}
    <button type="button" onClick={() => { showTray.value = !showTray.value; }}>
      {showTray.value ? "Unmount the tray" : "Mount the tray"}
    </button>
    {showTray.value ? <HkThemeDecor slot="status.tray" size="md" /> : null}
  </div>
);
```

```hikari rust
use hikari_components::theme::theme_decor::{ThemeDecor, ThemeDecorRecord};

// A decor that does NOT declare `size`: the forwarded size is dropped, so
// no stray `size` attribute reaches its DOM node.
let plain = ThemeDecorRecord {
    theme_id: "*".to_string(),
    slot: "placeholder.section".to_string(),
    builtin: false,
    declares_size: false,
    render: Callback::new(|size: Option<String>| {
        let marker = size.unwrap_or_else(|| "none".to_string());
        rsx! { div { class: "host-placeholder", {format!("forwarded size: {marker}")} } }
    }),
};
let registry = vec![plain];
rsx! {
    div { style: "display:grid;gap:12px;width:360px",
        // Asks for lg, but `declares_size` is false — nothing is forwarded.
        ThemeDecor {
            slot: "placeholder.section".to_string(),
            theme_id: "day".to_string(),
            registry: registry.clone(),
            size: Some("lg".to_string()),
        }
        // An unregistered slot renders nothing at all: no wrapper, no gap.
        ThemeDecor {
            slot: "status.tray".to_string(),
            theme_id: "day".to_string(),
            registry,
            size: None,
        }
    }
}
```
Вторая карточка — контракт пустого слота одной строкой: слот разрешается в ничего, и компонент возвращает пустой vnode, поэтому ряд сетки схлопывается, а не оставляет дыру.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `slot` | `String as PropType<ThemeDecorSlot>` | — | ✓ |
| `size` | <code>String as PropType&lt;HkThemeDecorSize &#124; undefined&gt;</code> | `undefined` | — |
| `decorProps` | <code>Object as PropType&lt;Record&lt;string, unknown&gt; &#124; undefined&gt;</code> | `undefined` | — |
| `fallback` | <code>Object as PropType&lt;Component &#124; undefined&gt;</code> | `undefined` | — |

### Rust

**Свойства** — `ThemeDecor`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `slot` | `String` | `""` | The decor slot to resolve (Vue: required, e.g. `status.tray`). |
| `theme_id` | `String` | `""` | The ambient theme id (Vue: `useTheme().currentTheme`). |
| `registry` | `Vec<ThemeDecorRecord>` | `Vec::new()` | The registry snapshot (Vue: the module-level reactive table; the host re-renders on registration or theme change). |
| `size` | `Option<String>` | `None` | Forwarded to the decor when its record declares a `size` prop (Vue: string-only ladder <code>xs&#124;sm&#124;md&#124;lg</code>, default undefined). |

<!-- api:end -->
## Доступность

- Компонент не рендерит собственного элемента, поэтому он не вносит ни роли, ни имени, ни ориентира — что бы ни было в разрешённом декором, его и видят вспомогательные технологии. Декор, которому нужно доступное имя, должен нести его сам.
- Незарегистрированный слот не рендерит ничего: нет плейсхолдера «пустой лоток» для объявления и нет ошибки, чтобы её поймать. Хост, которому нужно показать другое, передаёт компонент `fallback` в HkThemeDecor — он рендерится в слоте, когда ничего не зарегистрировано (аварийная полоса делает так со своим глифом-полом).
- `size` пересылается только декору, который объявляет свойство, поэтому ошибочно размеренный декор не получает случайного атрибута `size="md"` на узле DOM — единственное, что правило пересылки покупает в околодоступностном смысле.
- Слот `backdrop` — то место, где регистрируется [WallpaperBackdrop](./wallpaper-backdrop.md), и этот компонент метит свой корень `aria-hidden="true"`; декор, зарегистрированный на любом другом слоте, — ответственность хоста спрятать или назвать.
- Декор, зарегистрированный на слоте `backdrop`, нельзя монтировать внутри трансформированного или фильтрованного предка, потому что это слой, фиксированный относительно вьюпорта.

## Связанные компоненты

- [WallpaperBackdrop](./wallpaper-backdrop.md) — поставляемый установщик на слоте `backdrop` и тот единственный декор, который hikari ожидает от хоста зарегистрированным явно.
