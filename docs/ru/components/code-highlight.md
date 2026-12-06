---
title: Подсветка кода
icon: code
component:
  layer: layer3
  group: docs-code
  order: 530
  rust: CodeHighlight
---

# CodeHighlight Подсветка кода

`CodeHighlight` — это кодовая **карточка**: заголовок с меткой языка и элементом управления копированием, необязательная полоса с номерами строк и исходник в `pre > code` с классом `language-<lang>`, чтобы внешний подсветчик мог его украсить. Это рендеринг кодового блока на стороне Rust, родившийся в семействе документации и редактора ещё до появления страниц компонентов.

Эта страница описывает **устаревшую поверхность миграции (legacy)**. `HkCodeHighlight` в `packages/vue/src` нет, а вообще и нет вообще никакого Vue-двойника: Vue-рендерером кода служат огороженные блоки `HkMarkdownRenderer` (с подсветкой через ленивую инфраструктуру `useHighlight`) и `HkToolBlock`, и ни один из них не повторяет оформление этой карточки. Rust-компонент описан для того, чтобы Rust-хост мог продолжать им пользоваться и чтобы у будущей замены был явный контракт, с которого можно мигрировать; **считай его форму замороженной, а не образцом для нового кодового интерфейса.**

- Когда появилась замена в виде полосы вкладок, направление стало обратным: [Terminal](./terminal.md) и markdown-рендерер владеют *живыми* поверхностями, а хост, которому сегодня нужна кодовая карточка, собирает её из `SectionCard` + `MarkdownRenderer`, а не тащит этот компонент в новое место.
- **diff** — это не этот компонент: [DiffViewer](./diff-viewer.md) разбирает изменения и сворачивает их.
- **Интерактивный** сеанс — это [Terminal](./terminal.md); эта карточка — статичный текст.

## Импорт

```rust
use hikari_components::*;          // CodeHighlight, CodePalette
use hikari_components::prelude::*; // CodeHighlightProps, rsx!, VNode
```

`CodeHighlight` — это обычная функция в корне крейта, `CodeHighlight(CodeHighlightProps { … })`, а `CodeHighlightProps` находится в prelude. `CodePalette` — имя в корне крейта, которое **не** входит в prelude — импортируй его из `hikari_components::*`, если называешь его. TSX-импорта на этой странице нет, потому что на стороне Vue импортировать нечего.

## Заголовок и два его кластера

Заголовок необязателен (`show_header`, по умолчанию `true`). Когда он рендерится, **левый** кластер содержит метку и любые дополнительные пометки, которые хост пристыковал после неё, а **правый** кластер содержит сначала `actions` хоста, а затем собственный элемент управления копированием карточки — принятый в семействе порядок действий заголовка, где собственный элемент управления карточки находится ближе всего к углу.

Метка — это `label`, если он задан, иначе «сырой» токен `language`. `language` выполняет двойную роль: это видимый токен **и** класс `language-{lang}` на элементе `code`, который и есть точка интеграции с внешним подсветчиком (Prism, highlight.js) — сам компонент не поставляет токенизатор. `label_extra` — слот после метки (значки, подсказка `<kbd>`, чип с именем файла).

`show_header: false` закрывает **весь** заголовок — `actions` и элемент управления копированием привязаны к заголовку и исчезают вместе с ним — поэтому хост, отключивший его, должен сам отрендерить каждое действие, которое ему всё ещё нужно.

```hikari rust
rsx! {
    div { style: "width:520px",
        CodeHighlight { language: "rust".to_string(), code: "fn main() {\n    println!(\"hi\");\n}".to_string() }
    }
}
```

Эта карточка с единственным фенсом — вся форма компонента по умолчанию, и одиночный фенс выбран намеренно: **Vue-двойника, с которым её можно было бы сопоставить, нет**, а написать поддельный TSX-двойник — единственное, чего устаревшая страница делать не должна. Отрендеренная карточка несёт `data-framed="true"`, `data-palette="tokyonight"`, `.hk-code-highlight-header` с меткой `rust` и кнопкой `Copy`, полосу на три строки и `pre.hk-code-highlight-code > code.language-rust` с исходником.

## Исходник, номера строк и режим с рамкой

`code` — это текст исходника; полоса нумерует его от 1 до `line_count`, по одному `div.hk-code-highlight-line-number` на строку, а при `line_numbers: false` полоса пропускается целиком. `framed` (по умолчанию `true`) сохраняет собственную рамку, скругление и тень карточки; встроенная панель передаёт `false`, чтобы единственная рамка принадлежала внешней карточке. `max_height` задаёт `max-height` плюс `overflow-y: auto` на контейнере содержимого — именно так длинный файл остаётся внутри диалога.

`code_html` — аварийный выход для хоста, который уже всё подсветил: уже подсвеченная **разметка исходника** имеет приоритет над `code` и вставляется как HTML. Он существует потому, что серверный подсветчик (например, конвейер syntect в рендерере документации) не может передать этой карточке простой текст, не отбросив свои span'ы — работа карточки — оформление, а токен-разметка принадлежит тому, кто может её произвести. Только доверенная разметка: она вставляется без экранирования.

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

Вторая карточка показывает сразу все слоты заголовка: метка — это имя файла `src/main.rs` (оно переопределяет токен `rs`), пометка «readonly» едет в `label_extra`, кнопка «Raw» хоста находится **перед** элементом управления копированием в правом кластере, содержимое ограничено `12rem` с собственной прокруткой, а `palette: CodePalette::GithubLight` переключает атрибут `data-palette` на `github-light`. `language` всё равно доходит до элемента `code` как `language-rs`, хотя видимая метка его больше не показывает — две эти роли независимы.

## Палитра, копирование и честная обратная связь

`palette` выбирает один из шести самодостаточных наборов токенов — `TokyoNight` (по умолчанию), `Catppuccin`, `Gruvbox`, `Nord`, `OneDark`, `GithubLight` — каждый публикуется как значение `data-palette`, а значит, и как явный набор CSS-переменных. Если не выбрать ничего, `data-palette` остаётся со значением по умолчанию, и карточка не изобретает CSS палитры, что сделано намеренно: в отличие от `HkToolBlock` на стороне Vue (который читает семейство `--code-*` темы хоста), эта карточка поставляет свои палитры как содержимое, чтобы Rust-хост получал читаемый кодовый блок без провайдера темы.

`copyable` (по умолчанию `true`) добавляет элемент управления копированием; `copy_as_icon` (по умолчанию `false`) рендерит его как стандартный для семейства `IconButton` вместо текстовой кнопки. Оба читают один и тот же ключ `hikari.code.copy`. **Лицо элемента управления неизменно** — оно никогда не переключается на «Copied», и таймера сброса нет — а настоящий результат записи отправляется в собственное хранилище тостов крейта: хост, рендерящий семейный `ToastComponent`, увидит «Copied» или «Copy failed», а хост без него не услышит вообще ничего. Клик беззвучен, а кнопка никогда не лжёт.

<!-- api:start -->
## API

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
| `copyable` | `bool` | `true` | — |
| `copy_as_icon` | `bool` | `false` | Render the copy control as an `IconButton` (the family's standard icon button) instead of the text button. |
| `copy_icon_size` | `IconButtonSize` | `IconButtonSize::S28` | Icon size for the `Self::copy_as_icon` face. |
| `palette` | `CodePalette` | `CodePalette::TokyoNight` | Syntax highlighting palette. |
| `max_height` | `Option<String>` | `None` | — |
| `class` | `String` | `"".to_string()` | — |
| `style` | `String` | `"".to_string()` | — |

<!-- api:end -->

## Доступность

- Элемент управления копированием — настоящий `<button>` с `aria-label` и `title` из одного и того же i18n-ключа (`hikari.code.copy`), поэтому подсказка и доступное имя совпадают, а видимое слово «Copy» — это дочерний узел кнопки, а не её единственное имя. Вариант со значком сохраняет те же два атрибута и скрывает свой глиф.
- Метка заголовка — обычный `<div>`, а не заголовок: кодовая карточка не добавляет запись в оглавление (outline). Странице, которой нужен этот блок в оглавлении, следует обернуть его в `SectionCard` с заголовком.
- Номера строк — это `<div>` с цифрами в виде текста и без роли; скринридер читает полосу как числа, перемежающиеся с кодом, поэтому `line_numbers: false` стоит устанавливать внутри отрендеренного документа, где номера — просто шум.
- `code_html` вставляется как доверенный HTML и **не** санируется — то, что передаёт хост, становится частью DOM, включая любые атрибуты. Передавай разметку, которую произвёл сам, никогда не пользовательский ввод.
- Результат копирования объявляется только через хранилище тостов: хост без `ToastComponent` не даёт пользователю скринридера никакой обратной связи ни при успешном, ни при неудачном копировании, а неизменное лицо кнопки не даёт визуальной обратной связи тоже. Если это важно, отправляй собственное объявление.
- Ловушки клавиатуры и управления фокусом нет: единственные точки остановки — `actions` хоста и элемент управления копированием, в порядке рендеринга.

## Связанные компоненты

- [Terminal](./terminal.md) — живая поверхность, в которую можно печатать; естественное место для кодового блока, который перестаёт быть статичным.
