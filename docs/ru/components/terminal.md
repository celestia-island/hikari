---
title: Терминал
icon: terminal
component:
  layer: layer3
  group: docs-code
  order: 510
  vue: HkTerminal
  rust: Terminal
---

# Terminal Терминал

`HkTerminal` — поверхность рендеринга терминала библиотеки: она владеет всем жизненным циклом xterm.js — созданием, вписыванием, декодированием протоколов изображений, тематизацией из каналов темы hikari и уничтожением — и отдаёт **данные** тебе. Байты ты подаёшь через экспонируемый дескриптор `write` (прозрачная передача `Uint8Array` сохраняет разделённые UTF-8 и полезные нагрузки APC / SIXEL / kitty целыми) и слушаешь `data` / `resize`, чтобы вести свой транспорт. Это богатый компонент класса `HkMarkdownRenderer`, а не тонкая обёртка.

Форма Rust, `Terminal`, — не эмулятор: в wasm32-wasip2 нет ни xterm.js, ни canvas, ни `ResizeObserver`, поэтому зеркало рендерит **экран** как поверхность, ориентированную на строки, которая рисует зафиксированные строки и применяет тот же конвейер буфера, что применил бы настоящий экран. Считай их одним API с двумя моделями рендеринга — страница указывает ровно, где они расходятся.

- Просмотрщик только для чтения собранных строк журнала, с вкладками и элементами паузы/копирования/очистки, — [LogWindow](./log-window.md).
- Пример кода, который не является интерактивной сессией, — [MarkdownRenderer](./markdown-renderer.md); markdown-документ с огороженными блоками — `MarkdownRenderer`.
- Этот компонент владеет поверхностью (граница, радиус, тёмный холст). Не оборачивай его во вторую рамку — двойная рамка была зарегистрированным дефектом.

## Импорт

```tsx
import { HkTerminal } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Terminal, TERMINAL_DEFAULT_* constants
use hikari_components::prelude::*; // TerminalProps, rsx!, VNode
```

`HkTerminal` — экспорт barrel-модуля по умолчанию для этого модуля (алиас `HTerminal`). `Terminal` — обычная функция в корне крейта, `Terminal(TerminalProps { … })`, а `TerminalProps` в prelude. Сторона Vue дополнительно зависит от собственной таблицы стилей xterm (`@xterm/xterm/css/xterm.css`), которую модуль импортирует сам — хост её не грузит.

## Свойства, экспонируемый дескриптор и события

Vue: `cols` (80) и `rows` (24) — исходная сетка, `autoFit` (true) держит сетку согласованной с рамкой хоста через `ResizeObserver`, `enableImages` (true) декодирует kitty graphics / SIXEL / iTerm2 IIP в потоке, `fontSize` (13) и `fontFamily` (моноширинный стек hikari) задают типографику, `scrollback` (2000) задаёт размер буфера, а `cursorBlink` (true) — каретку. `autoFit` и `enableImages` — **только при монтировании** — переключение их после монтирования не даёт эффекта, поэтому задавай их до рендера.

Настройка экспонирует императивный дескриптор: `write(data: string | Uint8Array)`, `writeln(data)`, `clear()`, `reset()`, `fit()`, `focus()`, `hasSelection()`, `getSelection()`, `getSelectionPosition()`, `clearSelection()`, `paste(data)` и геттер `dimensions` (`{ cols, rows } | null`, null до монтирования). Методы выделения читают живое состояние xterm (`hasSelection()` / `getSelection()` / `getSelectionPosition()` возвращают `false` / `""` / `undefined` при отсутствии выделения), `clearSelection()` его сбрасывает, а `paste(data)` идёт собственным путём вставки xterm и возвращает текст через `data(text)`; компонент никогда не обращается к буферу обмена браузера. Приходят два события: `data(text)` для нажатий клавиш и вставок (UTF-8 в том виде, как его испускает xterm) и `resize({ cols, rows })` при изменении сетки — от `autoFit` или от смены параметра. Повторно испускать `resize` из компонента, когда `term.resize()` уже испускает собственное событие xterm, намеренно избегается; ты получаешь одно на изменение.

```hikari tsx
import { HkTerminal } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "200px" };

export default () => (
  <div style={frame}>
    <HkTerminal rows={6} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:200px",
        Terminal { lines: vec!["$ cargo test".to_string(), "test result: ok".to_string()], rows: 6, aria_label: Some("Terminal".to_string()) }
    }
}
```

Карточка TSX монтирует **пустой** терминал — холст xterm создаётся при монтировании и остаётся пустым, пока хост в него не запишет, и это честный неподвижный кадр «вот терминал». Карточке Rust даны две зафиксированные строки, и она их рисует — по одному `div.hk-terminal-line` на каждую, с кареткой на последней строке. Это не одна и та же картинка, потому что это не одна и та же машина: одна — живой эмулятор, в который ещё ничего не ввели, другая — снимок того, что показал бы экран.

## Тематизация и откуда берутся цвета холста

Холст — терминал и остаётся **тёмным в любой теме приложения**. Фон и цвет текста по умолчанию берутся из фиксированной терминальной палитры (`#14161a` / `#d6dde6`), выделение — `#3b4356` с суффиксом прозрачности `88`, а акцент каретки выводится из канала `--color-primary` hikari. Светлый терминал трактуется как веб-панель, а не терминал. Хосты перенастраивают три поверхностных канала через `--color-terminal-bg` / `--color-terminal-fg` / `--color-terminal-selection`; каналы можно писать как триплеты `r g b` или как полные цвета, и компонент заново выводит палитру, когда меняется класс или стиль корневого элемента документа (механизм, которым приложения переключают светлую/тёмную тему).

Зеркало не может читать вычисленные стили, поэтому те же четыре канала приходят как свойства — `background`, `foreground`, `cursor`, `selection` — разрешаемые через `terminal_channel_to_hex` (`channelToHex` во Vue): триплет `r g b` становится `#rrggbb`, уже полный цвет проходит как есть, всё остальное откатывается. Они уходят как пользовательские свойства `.hk-terminal`, и из них рисуется только каретка, потому что холста xterm больше нет.

```hikari tsx
import { HkTerminal } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "180px", width: "480px" };

export default () => (
  <div style={frame}>
    <HkTerminal rows={8} cols={60} fontSize={12} scrollback={5000} cursorBlink={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:180px;width:480px",
        Terminal {
            lines: vec![
                "$ cargo build --release".to_string(),
                "   Compiling hikari v0.1.0".to_string(),
                "    Finished `release` in 12.4s".to_string(),
            ],
            cols: 60,
            rows: 8,
            scrollback: 5000,
            font_size: 12.0,
            cursor_blink: false,
            foreground: Some("214 221 230".to_string()),
            aria_label: Some("Build log".to_string()),
        }
    }
}
```

Карточка Rust — там, где конвейер буфера виден: `lines` проходят через удаление ANSI, затем через ограничение `scrollback`, затем жёсткий перенос по `cols`, и наконец рисуется следящее окно из `rows` строк. При `scrollback: 5000` и трёх строках ничего не обрезается; при `rows: 8` каждая строка внутри окна. Триплет `foreground: "214 221 230"` разрешается в `#d6dde6` — то же значение, что выдаёт запасное `#d6dde6` во Vue.

## Модель зеркала: строки вместо VT

Rust `Terminal` — это **экран, которому ты подаёшь строки**, и его список отличий — честное описание разницы:

- **`lines` заменяет императивный `write`.** Вызывающий код подаёт зафиксированные строки, и зеркало их рисует; `terminal_split_chunk` — чистая замена `write` для хоста, держащего сырые куски PTY (перезапись по CR, backspace, табуляция, перевод строки, удаление ANSI), `terminal_trim_scrollback` — параметр `scrollback`, `terminal_wrap_line` — автоперенос по `cols`, а `terminal_tail_window` — вьюпорт `autoFit`-плюс-следование. Все четыре — чистые функции.
- **`autoFit` и `enableImages` не свойства.** Это DOM-поведения только при монтировании без аналога в зеркале, а свойство, которое ничего не меняет, хуже отсутствующего. Вместо них закрепление следования — `follow: bool` (по умолчанию true); `autoFit` превращается в «передай ту рамку, в которую рендерит хост».
- **Никаких событий `data` и `resize`.** Клавиатуры нет: зеркало рисует текст и никогда не собирает нажатия клавиш, поэтому Rust-хост, которому нужен ввод, владеет полем ввода и дописывает получившиеся строки. Атрибуты `data-cols` / `data-rows` / `data-follow` / `data-cursor-blink` вместо этого экспонируются для CSS хоста.
- **Выделение и вставка есть только во Vue.** `hasSelection()`, `getSelection()`, `getSelectionPosition()`, `clearSelection()` и `paste(data)` существуют только у дескриптора Vue: построчное Rust-зеркало не хранит состояние выделения и не собирает ввод, поэтому у него нет аналога.
- **`aria_label` — добавление на стороне зеркала.** У Vue такого свойства нет — экран xterm не является поименованным регионом, — поэтому `role="log"` плюс `aria_label` у зеркала дают Rust-хосту имя, которого никогда не было на стороне Vue (см. раздел о доступности).
- **Значки и глифы:** каретка — это `span.hk-terminal-cursor`, нарисованный разрешённой темой; больше ничего не рисуется.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `cols` | `Number` | `80` | — |
| `rows` | `Number` | `24` | — |
| `autoFit` | `Boolean` | `true` | — |
| `enableImages` | `Boolean` | `true` | — |
| `fontSize` | `Number` | `13` | — |
| `fontFamily` | `String` | `FAMILY_FALLBACK` | — |
| `scrollback` | `Number` | `2000` | — |
| `cursorBlink` | `Boolean` | `true` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `data` | `string` |
| `resize` | `{ cols: number; rows: number }` |

### Rust

**Свойства** — `Terminal`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `lines` | `Vec<String>` | `[]` | Committed screen lines (the counterpart of Vue's `write`; feed raw chunks through `terminal_split_chunk` first when needed). |
| `cols` | `usize` | `TERMINAL_DEFAULT_COLS (80)` | Grid columns; hard-wraps the painted lines (Vue default 80). |
| `rows` | `usize` | `TERMINAL_DEFAULT_ROWS (24)` | Grid rows; sizes the follow window (Vue default 24). |
| `scrollback` | `usize` | `TERMINAL_DEFAULT_SCROLLBACK (2000)` | Scrollback cap in lines; `0` lifts the cap (Vue default 2000). |
| `follow` | `bool` | `true` | Pin the viewport to the newest lines (Vue: the fitted grid). |
| `cursor_blink` | `bool` | `true` | Blinking caret (Vue default true). |
| `font_size` | `f64` | `TERMINAL_DEFAULT_FONT_SIZE (13.0)` | Terminal font size in px (Vue default 13). |
| `font_family` | `Option<String>` | `None` | Terminal font family (defaults to the hikari mono stack). |
| `background` | `Option<String>` | `None` | `--color-background` channel (`r g b` triplet or a full color). |
| `foreground` | `Option<String>` | `None` | `--color-text` channel. |
| `cursor` | `Option<String>` | `None` | `--color-primary` channel. |
| `selection` | `Option<String>` | `None` | `--color-selected-bg` channel. |
| `aria_label` | `Option<String>` | `None` | Accessible name for the log region (Vue has no prop; xterm's screen is a labelled region). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Доступность

- **Vue:** xterm рендерит собственный DOM, включая скрытую вспомогательную `<textarea>`, которая получает фокус и клавиши, — только так терминалом вообще можно управлять с клавиатуры. Содержимое экрана экспонируется собственным слоем доступности xterm, который компонент не переопределяет; он также не добавляет собственной подписи, поэтому на стороне Vue терминал **безымянный**, если окружающая разметка его не назовёт.
- **Rust:** корень — `role="log"` — «живой регион, куда новая информация добавляется в осмысленном порядке» — и он берёт `aria_label` как своё имя. Регион `log` объявляется при обновлении, что верно для журнала сборки и неверно для экрана, который пользователь читает строка за строкой; рассмотри `aria_label` плюс не-живую обёртку, если содержимое не дописывается.
- Каретка `span.hk-terminal-cursor` пуста и не скрыта: она не даёт текста, поэтому ничего не называет и не загрязняет, но это элемент дерева доступности без роли. Это декорация, и в CSS хоста её можно помечать `aria-hidden`.
- На стороне Rust нарисованное окно — **только хвост**: при `follow: true` и строках больше `rows` более ранние строки в DOM вообще отсутствуют. Поэтому скринридер не может добраться до scrollback, до которого зрячий пользователь докрутился бы во вьюпорте xterm во Vue. Если вся история должна быть доступна, рендери её вне компонента или задай `rows`, покрывающие её.
- ANSI-последовательности удаляются, а не интерпретируются, поэтому цветовая маркировка важности в потоке PTY доходит до Rust-пользователя как простой текст — информация не теряется, но и акценты не выживают.
- Фокус: терминал Vue — настоящая цель фокуса (вспомогательная textarea xterm), и `focus()` ставит туда каретку; у Rust-зеркала **нет фокусируемого элемента вовсе**, поэтому оно никогда не появляется в порядке Tab и никогда не перехватывает клавиши.

## Связанные компоненты

- [LogWindow](./log-window.md) — просмотрщик журнала с вкладками для собранных строк, когда поверхность нужно только читать, а не вводить в неё.
