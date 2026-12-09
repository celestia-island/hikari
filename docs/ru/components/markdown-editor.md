---
title: Редактор Markdown
icon: file-pen
component:
  layer: layer3
  group: docs-code
  order: 640
  vue: HkMarkdownEditor
  rust: MarkdownEditor
---

# MarkdownEditor Редактор Markdown

`HkMarkdownEditor` — стандартный двухпанельный редактор markdown семейства. Слева textarea; над ней панель инструментов, каждое действие которой — чистое строковое преобразование над текущим выделением; справа — живой рендеринг этого источника через [MarkdownRenderer](./markdown-renderer.md). Сегментированный контрол на правом конце панели инструментов выбирает, какие панели показаны, — только источник, обе или только рендеринг.

Редактор намеренно не владеет ни моделью документа, ни сохранением, ни путём загрузки. Перетаскивание и вставка изображений только *сообщаются* (одно событие `imageDrop` на файл) и никогда не встраиваются и не загружаются: загрузкой владеет хост и вставляет свою метку.

Это **композит**. У каждого из его четырёх дочерних элементов есть страница:

- [MarkdownRenderer](./markdown-renderer.md) — рендерер, который рисует панель предпросмотра.
- [MermaidDiagram](./mermaid-diagram.md) — поверхность диаграмм, в которую превращается блок ` ```mermaid `, когда хост зарегистрировал движок.
- [MarkdownEditor (Rust)](./markdown-editor-rust.md) — более старый редактор только для Rust с тем же именем и без общего кода.
- [RichTextEditor](./rich-text-editor.md) — оболочка панели инструментов только для Rust, другой компонент без стороны Vue.

### Когда его использовать

- Обращайтесь к нему, когда пользователь пишет markdown и хочет видеть результат, не покидая поля: редактор шаблона, составитель сообщения, тело отчёта.
- Рендеринг только для чтения — это один [MarkdownRenderer](./markdown-renderer.md): этот компонент — пишущая половина.
- Трёхпанельное поведение — не режим, который пользователь выбирает в модели данных: `view` — свойство, а элемент управления порождает `update:view`, поэтому выбор, запоминается он или нет, решает хост.

## Импорт

```tsx
import { HkMarkdownEditor, applyLinePrefix, applyWrap, type HkMarkdownEditorView, type MarkdownTextEdit } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MarkdownEditor, MarkdownEditorMode, MarkdownEditorSize
use hikari_components::prelude::*; // MarkdownEditorProps, rsx!, VNode
```
Обе стороны передают простые свойства. `[D]` Два имени описывают **разные компоненты**, а не два написания одного: экспорт Vue — `HkMarkdownEditor` (и он — главная страница композита), тогда как `MarkdownEditor` в корне крейта — более старый нативный редактор крейта Rust (оригинал, существовавший до зеркала), документированный как [MarkdownEditor (Rust)](./markdown-editor-rust.md). Rust-зеркала у `HkMarkdownEditor` нет; шина Rust в примерах этой страницы — тот самый оригинал, и каждое различие отмечено ниже.

Два чистых помощника, которые экспортирует этот модуль, — `applyWrap` и `applyLinePrefix` — годятся сами по себе для хоста, которому нужна та же семантика выделения в собственной панели инструментов.

## Две панели и три вида

`view` — одно из `"text"`, `"both"` (по умолчанию) или `"preview"`. Панель источника остаётся **смонтированной** и просто прячется в виде preview, потому что размонтирование textarea выбрасывало бы историю отмены, каретку и положение прокрутки при каждом переходе туда-обратно; панель предпросмотра не хранит состояния и монтируется только пока показана.

Геометрия здесь — контракт: корень `overflow: hidden`, а каждая обёртка панели — flex-элемент с `min-height: 0`. Хост, который ограничивает корень (цепочка с `flex: 1` и `min-height: 0` или явная высота), получает две панели, прокручивающиеся внутри себя под фирменной рейкой оверлея, так что длинный рендеринг никогда не растит редактор сверх хоста. Хост, оставляющий корень размером по содержимому, получает минимум 12 rem, и редактор может расти вместе с рендерингом.

```hikari tsx
import { HkMarkdownEditor } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px", height: "260px" };
const text = ref("# Plan\n\nShip the two-pane editor.\n\n- source\n- preview");

export default () => (
  <div style={frame}>
    <HkMarkdownEditor modelValue={text.value} onUpdate:modelValue={(value: string) => { text.value = value; }} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:480px;height:260px",
        MarkdownEditor {
            value: "# Plan\n\nShip the two-pane editor.".to_string(),
            mode: MarkdownEditorMode::Split,
        }
    }
}
```
## Панель инструментов и чистые преобразования выделения

Каждое действие форматирования — чистая функция от `(source, selectionStart, selectionEnd)`, возвращающая переписанный источник плюс выделение, которое нужно восстановить: `applyWrap` для жирного `**`, курсива `*`, зачёркивания `~~` и встроенного кода, `applyLinePrefix` для строк списка, нумерованного списка, заголовка и цитаты. Нумерованный список нумерует свои строки с 1 вверх. Действие **ссылки** — единственная обёртка, выносящая каретку из обёрнутого текста: выделение становится текстом ссылки, а каретка всегда паркуется в пустом слоте URL.

Действие отключено, пока панель источника скрыта, поскольку действие форматирования без видимого выделения читалось бы как пустышка. После действия textarea получает фокус и восстановленное выделение, на один патч позже, поэтому следующее нажатие клавиши ложится туда, где его ждёт пользователь.

`[D]` Панель инструментов на стороне Rust (оригинала, существовавшего до зеркала) — другой зверь: её действия оборачивают **всё текущее значение**, а не выделение — нажатие жирного на `abc` даёт `**abc**`, а не пару маркеров вокруг подсвеченного фрагмента, — и у неё нет правила каретки ссылки/URL. Семантика выделения панели Vue — стандарт семейства; оригинал сохранён как есть.

```hikari tsx
import { HkMarkdownEditor } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px", height: "260px" };
const text = ref("A line worth emphasising.");
const view = ref<"text" | "both" | "preview">("both");

export default () => (
  <div style={frame}>
    <HkMarkdownEditor
      modelValue={text.value}
      view={view.value}
      onUpdate:modelValue={(value: string) => { text.value = value; }}
      onUpdate:view={(next: "text" | "both" | "preview") => { view.value = next; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:480px",
        MarkdownEditor {
            value: "A line worth emphasising.".to_string(),
            mode: MarkdownEditorMode::Edit,
            toolbar: true,
            size: MarkdownEditorSize::Small,
        }
    }
}
```
## Управление видом, изображения и состояние отключения

Элемент управления видом — полоса пилюль одиночного выбора семейства: выборщик показывает одну из трёх пилюль, а нажатие заменяет выбор, порождая `update:view`. Передача устаревшей привязки (отставленный `view="split"`) валит валидатор свойства в разработке, а не молча рендерит отсутствие активной пилюли.

`imageDrop` (по умолчанию включено) сообщает о файлах изображений, перетащенных и вставленных, через одно событие `imageDrop` на файл. Компонент никогда не встраивает и не загружает: он забирает только полезные нагрузки изображений, всё остальное пропускает в поведение браузера по умолчанию и помечает панель источника, пока над ней идёт перетаскивание. Хост слушает, загружает и вставляет свою метку.

`disabled` распространяется на textarea, действия форматирования и пилюли вида вместе, поэтому весь редактор читается как инертный, а не как поле с живой панелью инструментов. `placeholder` уходит в textarea, и textarea несёт своё доступное имя, а не полагается на плейсхолдер.

```hikari tsx
import { HkMarkdownEditor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "480px" };

export default () => (
  <div style={frame}>
    <HkMarkdownEditor modelValue="" placeholder="Write a summary…" />
    <HkMarkdownEditor modelValue="# Read-only source" view="preview" disabled />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        MarkdownEditor {
            value: "".to_string(),
            placeholder: "Write a summary…".to_string(),
            mode: MarkdownEditorMode::Edit,
            height: Some("200px".to_string()),
        }
        MarkdownEditor {
            value: "# Read-only source".to_string(),
            mode: MarkdownEditorMode::Preview,
            toolbar: false,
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
| `modelValue` | `String` | `""` | — |
| `view` | `String as () => HkMarkdownEditorView` | `"both"` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `Boolean` | `false` | — |
| `toolbar` | `Boolean` | `true` | — |
| `imageDrop` | `Boolean` | `true` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `string` |
| `update:view` | `HkMarkdownEditorView` |
| `imageDrop` | `File` |

### Rust

**Свойства** — `MarkdownEditor`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `value` | `String` | `String::default()` | — |
| `placeholder` | `String` | `String::default()` | — |
| `mode` | `MarkdownEditorMode` | `MarkdownEditorMode::Edit` | — |
| `size` | `MarkdownEditorSize` | `MarkdownEditorSize::Medium` | — |
| `toolbar` | `bool` | `true` | — |
| `line_numbers` | `bool` | `false` | — |
| `height` | `Option<String>` | `None` | — |
| `class` | `String` | `String::default()` | — |
| `on_change` | `Option<EventHandler<String>>` | `None` | — |

<!-- api:end -->
## Доступность

- Textarea несёт явное доступное имя («Message body») — настоящее имя, работающее для скринридера без `<label>`, а `placeholder` лишь рекомендателен.
- Панель предпросмотра — это `role="region"` с именем «Preview», поэтому пользователь скринридера может перейти в отрендеренный результат, а не перебирать его Tab'ом как рыхлый текст.
- Действия форматирования — кнопки-значки с доступными именами («Bold», «Italic», «Strikethrough», «Inline code», «Link», «Heading», «Bullet list», «Ordered list», «Quote»); их значок `aria-hidden`, поэтому имя — единственное объявление.
- Пилюли вида — пилюли `role="group"` с `aria-pressed`; нажата только активная пилюля, поэтому текущий вид заявляется, а не подразумевается позицией.
- Отключение коллективно: textarea нативно `disabled`, а кнопки и пилюли несут атрибут отключения, так что ничто в панели инструментов не остаётся достижимым, пока поле инертно.
- Подсветка перетаскивания — это атрибут, а не подсказка только цветом, а перетащенное изображение порождает событие уровня хоста без изменений в собственном DOM редактора — поэтому нет молчаливой смены состояния, которую зрячий пользователь увидел бы, а пользователь скринридера пропустил.
- `[D]` Нативный редактор Rust рендерит неподписанные `<button>`, у которых `title` — единственное имя («Bold», «Italic», …), а его кнопки режимов («Edit», «Preview», «Split») не имеют `aria-pressed`; у его textarea есть плейсхолдер, но нет доступного имени. Хост, работающий только на Rust, должен предоставить имена сам.

## Связанные компоненты

- [MarkdownRenderer](./markdown-renderer.md) — рендерер предпросмотра, который монтирует этот редактор, и компонент для использования, когда содержимое только читают.
