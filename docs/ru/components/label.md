---
title: Label Подпись
icon: type-outline
component:
  layer: layer1
  group: typography
  order: 50
  vue: HkLabel
  rust: Label
---

# Label Подпись

`HkLabel` — унифицированная оболочка подписи и текста: один `span.hk-label.hk-label-{size}`, в который рисуют свои слова все элементы управления, показывающие подпись, — строки флажков, строки радиокнопок, строки переключателей и строка согласия под формой входа. Простой текст идёт через `text`; всё более богатое (ссылка внутри согласия, значок, смешанный акцент) — через слот по умолчанию. Оба попадают в одну оболочку, поэтому простое «Запомнить вход» и согласие с кликабельной ссылкой читаются одним шрифтом, одного размера и одного цвета.

- Подпись *над полем* — это собственное свойство `label` поля; см. [HkInput](./input.md); `HkLabel` — это текст элемента управления, у которого уже есть свой блок.
- Подпись, называющая содержимое целой панели, — это заголовок, а не эта оболочка.
- Чип закрытия — это [Tag](./tag.md); оболочка не несёт аффорданса закрытия.

## Импорт

```tsx
import { HkLabel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Label, LabelSize
use hikari_components::prelude::*; // rsx!, VNode, empty_vnode
```
Rust-форма — обычная функция, `Label(LabelProps { … })`. Как и форма Vue, она не рендерит ничего вовсе, когда у неё нет ни `text`, ни содержимого слота, а слот побеждает `text`, когда присутствуют оба.

Обе формы живут в корне крейта и в prelude, поэтому примеры компилируются с собственными глобальными импортами библиотеки и без дополнительной строки импорта.

## Размеры

Три ступени, несомые `hk-label-sm` / `hk-label-md` / `hk-label-lg`: `sm` — это сверхмалая ступень таблицы стилей, `md` (по умолчанию) — базовая ступень, а `lg` — средняя ступень. Размер меняет только размер шрифта — высота строки и «чернила» остаются из базового правила, поэтому ряд смешанных размеров на одной строке сохраняет общую базовую линию.

```hikari tsx
import { HkLabel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkLabel text="Small label" size="sm" />
    <HkLabel text="Medium label" />
    <HkLabel text="Large label" size="lg" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px",
        Label { text: Some("Small label".to_string()),
            size: LabelSize::Sm
        }
        Label { text: Some("Medium label".to_string()) }
        Label { text: Some("Large label".to_string()),
            size: LabelSize::Lg
        }
    }
}
```
## Текст или слот

`text` — путь простого текста: он экранируется и пишется внутри оболочки, поэтому строка перевода или имя пользователя может войти туда без разбора разметки. Слот по умолчанию — богатый путь: ссылки, значки, несколько фрагментов с разным акцентом — оболочка в любом случае сохраняет свою типографику, в чём и весь смысл иметь один компонент подписи.

```hikari tsx
import { HkLabel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "8px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkLabel text="Remember login" />
    <HkLabel>
      I have read and agree to the <a href="#terms">User Agreement</a>
    </HkLabel>
    <HkLabel size="md">
      Prices include tax. <strong>Final amount</strong> is shown at checkout.
    </HkLabel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:420px",
        Label { text: Some("Remember login".to_string()) }
        Label {
            "I have read and agree to the "
            a { href: "#terms", "User Agreement" }
        }
        Label { size: LabelSize::Sm,
            "Prices include tax. "
            strong { "Final amount" }
            " is shown at checkout."
        }
    }
}
```
Ссылка во втором блоке — единственный разрешённый богатый элемент: таблица стилей красит якоря основным акцентом и подчёркивает их при наведении и фокусе, поэтому ссылка согласия видимо интерактивна без CSS хоста. В Rust блок, у которого есть только слот и нет `text`, проходит пустоту в духе `empty_vnode()` через ту же проверку «ни того ни другого» — оболочка рендерится, когда есть содержимое.

## Пустое состояние

Без `text` и без содержимого слота компонент не рендерит **ничего**: Vue возвращает `null` из своей функции рендера, а зеркало Rust возвращает пустой vnode. Это намеренно — слот подписи, заполняемый родителем условно (в стиле `v-if`), не оставляет после себя пустого блока, лишнего отступа и безымянного `<span>`, который учитывала бы вёрстка.

```hikari tsx
import { HkLabel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkLabel text="Visible" />
    <HkLabel />
    <HkLabel text="" />
    <HkLabel size="sm" />
    <span>kept on one line</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center",
        Label { text: Some("Visible".to_string()) }
        Label {}
        Label { text: Some(String::new()) }
        Label { size: LabelSize::Sm }
        span { "kept on one line" }
    }
}
```
Пустая строка считается отсутствием с обеих сторон (Vue проверяет `!!props.text`, зеркало проверяет `!text.is_empty()`), поэтому `text=""` и полное отсутствие `text` ведут себя одинаково.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `text` | `String` | `undefined` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

### Rust

**Свойства** — `Label`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `text` | `Option<String>` | `None` | Plain-text label; rendered as-is (escaped) inside the shell. |
| `size` | `LabelSize` | `LabelSize::Md` | — |
| `children` | `Element` | `(empty)` | Rich content (links/icons/emphasis) — wins over `text` when present (Vue: `hasSlot ? slots.default!() : props.text`). |

<!-- api:end -->
## Доступность

- Оболочка — это `<span>`: это не элемент label, и он не фокусируется. Он не делает флажок или переключатель кликабельными и **не** связан с элементом управления рядом. Элементу управления, который должен называться своим текстом, нужен настоящий `<label>` (или ваш собственный `aria-labelledby`, указывающий на оболочку) вокруг оболочки или рядом с ней — элементы управления дизайн-системы берут эту проводку в свой компонент.
- Держите видимый текст именем элемента управления: скринридеры читают текст внутри оболочки в порядке документа, поэтому ссылка внутри согласия достижима и объявляется как ссылка, пока остальная часть предложения читается как текст.
- Не используйте оболочку для заголовка или подписи ориентира: она не несёт роли заголовка, поэтому страница, построенная только из подписей, не имеет оглавления. Используйте настоящий заголовок и позвольте типографике следовать за страницей.
- Размер только визуален; все три ступени читаются в своих размерах, поэтому подпись `sm` всё равно полное имя, — но строка `sm` на сенсорной поверхности даёт меньшую цель нажатия для элемента управления, который она называет. Сочетайте `sm` с щедрой высотой строки, а не с маленьким элементом управления.

## Связанные компоненты

- [HkInput](./input.md) — поле, чья подпись — настоящий `<label>`, и контраст с тем, чего эта оболочка не делает.
- [HkIcon](./icon.md) — глиф, который едет внутри слота подписи.
- [HkKbd](./kbd.md) — подсказка сочетания клавиш, сидящая в конце тех же строк.
- [Tag](./tag.md) — чип, для токенов, а не для текста подписи.
