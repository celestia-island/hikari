---
title: Подсветка кода
icon: code
component:
  layer: layer3
  group: docs-code
  order: 530
  rust: CodeHighlight
  vue: HkCodeHighlight
---

# CodeHighlight

`CodeHighlight` — это **карточка** кода: заголовок с меткой языка и контролом копирования, необязательная линейка номеров строк и исходник в `pre > code` с классом `language-<lang>`, чтобы внешний подсветчик мог его украсить. Он существует в обеих половинах библиотеки — `CodeHighlight` в Rust и `HkCodeHighlight` во Vue — как один визуальный и поведенческий контракт.

Это ещё и **поддерживаемая пара**, а не снятие с учёта: одна и та же карточка с обеих сторон, один контракт. Решение пользователя (2026-12-13, подтверждено 2026-12-14): оба рендерера остаются равными — *两边要对等* — и обе половины теперь существуют. `CodeHighlight` в Rust и `HkCodeHighlight` во Vue рисуются из **одной** таблицы стилей (`HkCodeHighlight.scss`, канонической в пакете Vue; крейт компилирует её vendored-зеркало), с теми же именами классов, теми же двумя кластерами заголовка, той же линейкой и тем же телом `pre > code`, тем же контролом копирования и теми же шестью наборами токенов палитры. Карточка кода мастера регистрации chest — первый потребитель во Vue: она рисует однострочные команды установки (PowerShell / CMD / Bash) и полагается на собственный контрол копирования карточки в правом верхнем углу. `lagrange` — генератор сайта документации, который раньше рисовал каждую карточку кода этим Rust-компонентом — нёс **собственную** копию карточки в lagrange #262 и больше не зависит от этого крейта; та миграция к этой паре отношения не имеет. Обе половины описаны здесь, а раздел API показывает каждый проп рядом с его аналогом.

- **diff** — это не этот компонент: [DiffViewer](./diff-viewer.md) разбирает изменения и сворачивает их.
- **Интерактивный** сеанс — это [Terminal](./terminal.md); эта карточка — статичный текст.
- Код **в ограждениях внутри отрендеренного документа** — дело [MarkdownRenderer](./markdown-renderer.md); эта карточка — самостоятельный блок, который хост размещает сам.

## Импорт

```tsx
import { HkCodeHighlight } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CodeHighlight, CodePalette
use hikari_components::prelude::*; // CodeHighlightProps, rsx!, VNode
```

`CodeHighlight` — обычная функция в корне крейта, `CodeHighlight(CodeHighlightProps { … })`, а `CodeHighlightProps` есть в прелюдии. `CodePalette` — имя в корне крейта, которого **нет** в прелюдии; импортируйте его из `hikari_components::*`, если называете его. Форма во Vue — компонент, экспортируемый из барреля пакета; поля те же, но в написании Vue: `codeHtml` вместо `code_html`, `lineNumbers` вместо `line_numbers`, `showHeader` / `copyAsIcon` / `copyIconSize` / `maxHeight` вместо их snake_case-версий, `labelExtra` / `actions` — именованные слоты, а значения по умолчанию одинаковы с обеих сторон.

## Заголовок и его два кластера

Заголовок необязателен (`show_header`, по умолчанию `true`). Когда он рендерится, **левый** кластер держит метку и любые дополнительные пометки, которые хост пристыковал за ней, а **правый** кластер — сначала `actions` хоста, затем собственный элемент копирования карточки: порядок действий заголовка в семействе, где собственный элемент карточки ближе всего к углу.

Метка — это `label`, если задана, иначе сырой токен `language`. `language` играет двойную роль: это видимый токен **и** класс `language-{lang}` на элементе `code`, то есть точка интеграции для внешнего подсветчика (Prism, highlight.js) — сам компонент не поставляет токенизатор. `label_extra` — слот после метки (значки, подсказка `<kbd>`, чип с именем файла).

`show_header: false` закрывает **весь** заголовок — `actions` и элемент копирования принадлежат заголовку и исчезают вместе с ним — поэтому хост, который его отключает, обязан сам отрендерить каждое нужное ему действие.

```hikari rust
rsx! {
    div { style: "width:520px",
        CodeHighlight { language: "rust".to_string(), code: "fn main() {\n    println!(\"hi\");\n}".to_string() }
    }
}
```

```hikari tsx
import { HkCodeHighlight } from "@celestia-island/hikari";

const code = "fn main() {\n    println!(\"hi\");\n}";

export default () => (
  <div style={{ width: "520px" }}>
    <HkCodeHighlight language="rust" code={code} />
  </div>
);
```

Эта карточка с единственным ограждением — вся форма компонента по умолчанию. Отрендеренная карточка несёт `data-framed="true"`, `data-palette="tokyonight"`, `.hk-code-highlight-header` с меткой `rust` и кнопкой `Copy`, полосу из трёх строк и `pre.hk-code-highlight-code > code.language-rust`, держащий исходник.

Та же карточка во Vue — по одному живому примеру на половину, одинаковой формы:

```hikari tsx
import { HkCodeHighlight } from "@celestia-island/hikari";

const install = "iwr -useb https://example.com/install.ps1 | iex";

export default () => (
  <div style={{ width: "520px" }}>
    <HkCodeHighlight language="powershell" label="PowerShell" code={install} wrap />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:520px",
        CodeHighlight {
            language: "powershell".to_string(),
            label: Some("PowerShell".to_string()),
            code: "iwr -useb https://example.com/install.ps1 | iex".to_string(),
            wrap: true,
        }
    }
}
```

## Исходник, номера строк и режим рамки

`code` — это текст исходника; полоса нумерует его от 1 до `line_count`, по одному `div.hk-code-highlight-line-number` на строку, а с `line_numbers: false` полоса пропускается целиком. `framed` (по умолчанию `true`) сохраняет собственную рамку, радиус и тень карточки; встроенная панель передаёт `false`, чтобы единственная рамка принадлежала внешней карточке. `max_height` ставит `max-height` плюс `overflow-y: auto` на контейнер содержимого — так длинный файл остаётся внутри диалога. `wrap` (по умолчанию `false`) включает мягкий перенос: правило `.hk-code-highlight-wrap` в таблице задаёт коду `white-space: pre-wrap` и `overflow-wrap: anywhere`, поэтому однострочная команда установки в сотни символов остаётся читаемой, а не уходит за правый край колонки кода — ровно форма команд мастера chest.

`code_html` — аварийный выход для хоста, который уже подсветил код: уже подсвеченная **разметка исходника** побеждает `code` и вставляется как HTML. Это существует потому, что серверный подсветчик (конвейер syntect в рендерере документации) не может отдать этой карточке чистый текст, не выбросив свои span'ы — работа карточки — это оформление, а разметка токенов принадлежит тому, кто может её произвести. Только доверенная разметка: она вставляется без экранирования.

```hikari rust
let actions = rsx! {
    button { "Raw" }
};

rsx! {
    div { style: "width:520px",
        CodeHighlight {
            language: "rs".to_string(),
            label: Some("src/main.rs".to_string()),
            label_extra: Some(rsx! { span { style: "opacity:0.6", "readonly" } }),
            actions: Some(actions),
            code: "fn main() {\n    let x = 1;\n    let y = 2;\n}".to_string(),
            max_height: Some("12rem".to_string()),
            palette: CodePalette::GithubLight,
        }
    }
}
```

```hikari tsx
import { HkCodeHighlight } from "@celestia-island/hikari";

const code = "fn main() {\n    let x = 1;\n    let y = 2;\n}";

export default () => (
  <div style={{ width: "520px" }}>
    <HkCodeHighlight
      language="rs"
      label="src/main.rs"
      code={code}
      maxHeight="12rem"
      palette="github-light"
      v-slots={{
        labelExtra: () => <span style={{ opacity: 0.6 }}>readonly</span>,
        actions: () => <button type="button">Raw</button>,
      }}
    />
  </div>
);
```

Вторая карточка показывает все слоты заголовка сразу: метка — это имя файла `src/main.rs` (оно побеждает токен `rs`), пометка «readonly» едет в `label_extra`, кнопка «Raw» хоста сидит **перед** элементом копирования в правом кластере, содержимое ограничено `12rem` со своей прокруткой, а `palette: CodePalette::GithubLight` переключает атрибут `data-palette` на `github-light`. `language` по-прежнему доходит до элемента `code` как `language-rs`, хотя видимая метка его больше не показывает — две роли независимы.

## Палитра, копирование и честная обратная связь

`palette` выбирает один из шести самодостаточных наборов токенов — `TokyoNight` (по умолчанию), `Catppuccin`, `Gruvbox`, `Nord`, `OneDark`, `GithubLight` — каждый публикуется как значение `data-palette`, а значит, и как явный набор CSS-переменных. Корень **отрендеренной** карточки всегда несёт набор по умолчанию (компонент всегда выдаёт `data-palette`, и правила токенов опираются на него), поэтому даже без выбора рисуются читаемые токены; шесть наборов поставляются как содержимое, чтобы Rust-хосту не нужен был провайдер темы. **Каждое правило в листе карточки ограничено `.hk-code-highlight`**, включая сопоставление токенов и переменных для словарей Prism (`.token-*`) и syntect (`.comment`, `.keyword`, …): лист регистрируется в бандле хоста через `register_all()`, и голые селекторы вроде `.label` / `.tag` / `.number` иначе перекрасили бы собственный документ хоста. Хост, который никогда не рендерит карточку, не получает ни правил, ни пользовательских свойств `:root`. (Независимый путь кода в ограждениях на стороне Vue, [MarkdownRenderer](./markdown-renderer.md), подсвечивает через глобальный `hljs`, предоставленный хостом; эти двое не делят словарь палитр.)

`copyable` (по умолчанию `true`) добавляет элемент управления копированием; `copy_as_icon` (по умолчанию `false`) рендерит его как стандартный для семейства `IconButton` вместо текстовой кнопки, а `copy_icon_size` выбирает его ступень. Собственная метка элемента копирования читает `components.hk.code.copy`, а результат — `components.hk.code.copyOk` / `components.hk.code.copyFailed` (написание каталога компонентов крейта; хост поставляет переводы через свой bundle). **Лицо элемента управления неизменно** — оно никогда не переключается на «Copied», и таймера сброса нет — а настоящий результат записи отправляется в собственное хранилище тостов крейта под `components.hk.code.copyOk` / `components.hk.code.copyFailed`: хост, рендерящий семейный `ToastComponent`, увидит «Copied» или «Copy failed», а хост без него не услышит вообще ничего. Клик беззвучен, а кнопка никогда не лжёт.

Во Vue те же два облика: текстовая кнопка и — при `copyAsIcon` — ghost-`HkIconButton` семейства с глифом копирования, размер шага задаёт `copyIconSize`. Доступное имя и подсказка берутся из существующих ключей каталога (`hikari::protocol.copy` у текстовой грани, `hikari::clipboard.clickToCopy` у иконочной), а запись идёт через `useClipboardWithToast(useToast())`, поэтому результат — общий тост семейства (`hikari::clipboard.copied` / `hikari::clipboard.copyFailed`), а не локальная поверхность карточки. Облик там тоже постоянен: без переключения на «Copied» и без таймера сброса.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `language` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `code` | `String` | `""` | — |
| `codeHtml` | `String` | `undefined` | — |
| `lineNumbers` | `Boolean` | `true` | — |
| `showHeader` | `Boolean` | `true` | — |
| `framed` | `Boolean` | `true` | — |
| `copyable` | `Boolean` | `true` | — |
| `copyAsIcon` | `Boolean` | `false` | — |
| `copyIconSize` | `Number` | `28` | — |
| `palette` | `String` | `"tokyonight"` | — |
| `maxHeight` | `String` | `undefined` | — |
| `wrap` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

### Rust

**Свойства** — `CodeHighlight`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `language` | `String` | `"".to_string()` | Language token shown in the header's LEFT slot (also the `language-<lang>` class the highlighter keys off). |
| `label` | `Option<String>` | `None` | Custom header label, replacing the uppercased language token (`CardHeaders`/`SectionCard` precedent: a `title` that wins over the derived value). |
| `label_extra` | `Option<Element>` | `None` | Extra marks rendered AFTER the label in the header's left cluster (badges, `<kbd>` hints, a copy-of filename chip). |
| `actions` | `Option<Element>` | `None` | Host controls rendered in the header's RIGHT cluster, BEFORE the copy button — the family's other header action docks (`PageHeader`, `SectionCard`, `TitleBar` all take an `actions` element this way). |
| `code` | `String` | `"".to_string()` | — |
| `code_html` | `Option<String>` | `None` | ALREADY-HIGHLIGHTED source markup, which wins over `Self::code` — the card never discards a host's token spans. |
| `line_numbers` | `bool` | `true` | — |
| `show_header` | `bool` | `true` | Render the card's own header. |
| `framed` | `bool` | `true` | Standalone cards keep their border/radius/shadow. |
| `wrap` | `bool` | `false` | Soft-wrap long lines instead of scrolling horizontally. |
| `copyable` | `bool` | `true` | — |
| `copy_as_icon` | `bool` | `false` | Render the copy control as an `IconButton` (the family's standard icon button) instead of the text button. |
| `copy_icon_size` | `IconButtonSize` | `IconButtonSize::S28` | Icon size for the `Self::copy_as_icon` face. |
| `palette` | `CodePalette` | `CodePalette::TokyoNight` | Syntax highlighting palette. |
| `max_height` | `Option<String>` | `None` | — |
| `class` | `String` | `"".to_string()` | — |
| `style` | `String` | `"".to_string()` | — |

<!-- api:end -->

## Доступность

- Элемент управления копированием — настоящий `<button>` с `aria-label` и `title` из одного и того же i18n-ключа (`components.hk.code.copy`), поэтому подсказка и доступное имя совпадают, а видимое слово «Copy» — это дочерний узел кнопки, а не её единственное имя. Вариант со значком сохраняет те же два атрибута и скрывает свой глиф.
- Метка заголовка — обычный `<div>`, а не заголовок: кодовая карточка не добавляет запись в оглавление (outline). Странице, которой нужен этот блок в оглавлении, следует обернуть его в `SectionCard` с заголовком.
- Номера строк — это `<div>` с цифрами в виде текста и без роли; скринридер читает полосу как числа, перемежающиеся с кодом, поэтому `line_numbers: false` стоит устанавливать внутри отрендеренного документа, где номера — просто шум.
- `code_html` вставляется как доверенный HTML и **не** санируется — то, что передаёт хост, становится частью DOM, включая любые атрибуты. Передавай разметку, которую произвёл сам, никогда не пользовательский ввод.
- Результат копирования объявляется только через хранилище тостов: хост без `ToastComponent` не даёт пользователю скринридера никакой обратной связи ни при успешном, ни при неудачном копировании, а неизменное лицо кнопки не даёт визуальной обратной связи тоже. Если это важно, отправляй собственное объявление.
- Ловушки клавиатуры и управления фокусом нет: единственные точки остановки — `actions` хоста и элемент управления копированием, в порядке рендеринга.
- Во Vue иконочная грань — настоящая `<button>`; `aria-label` и `title` берутся из `hikari::clipboard.clickToCopy`, а глиф живёт в иконочном боксе кнопки и собственного доступного имени не несёт.

## Связанные компоненты

- [Terminal](./terminal.md) — живая поверхность, в которую печатают; естественный пункт назначения для кодового блока, который перестаёт быть статичным.
- [MarkdownRenderer](./markdown-renderer.md) — путь кода в ограждениях внутри отрендеренных документов.
