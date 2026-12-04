---
title: Divider Разделитель
icon: separator-horizontal
component:
  layer: layer2
  group: scroll-layout
  order: 50
  vue: HkDivider
  rust: Divider
---

# Divider Разделитель

`HkDivider` — чисто презентационная линия-разделитель: один голый `div` с рамкой в 1px и четырьмя ортогональными осями модификаторов — `orientation`, `tone`, `variant`, `spacing` — плюс `length`, только для вертикальной ориентации. У него нет дочерних элементов, текста и состояния, и он скрыт от дерева доступности, поэтому никогда не становится разделителем, который объявляет скринридер.

- Линия между двумя блоками текста — это разделитель; целая панель, которой нужны заголовок и тело, — это [HkSectionCard](./section-card.md).
- Чтобы разделить строки внутри списка, правильное место — собственный промежуток строк списка: разделитель между каждой строкой — это хром, которым список уже владеет.
- Промежуток без линии — это отступ, а не разделитель: `spacing` здесь лишь задаёт размер свободного пространства, которое приходит вместе с самой линией.

## Импорт

```tsx
import { HkDivider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Divider, DividerOrientation, DividerTone, DividerVariant, DividerSpacing, DividerLength
use hikari_components::prelude::*; // rsx!, VNode
```

Форма в Rust — обычная функция, `Divider(DividerProps { … })`. В `rsx!` любое свойство можно опустить; если опустить все пять, получится та же голая линия `hk-divider`, которую Vue-компонент отрисовывает по умолчанию.

## Ориентация и тон

`orientation` выбирает ось: `horizontal` (по умолчанию) — немодифицированный базовый класс, занимающий полную ширину по строчной оси; `vertical` добавляет `hk-divider-vertical` и становится линией, которая растягивается по блочной оси flex-строки. `tone` — это вес «чернил»: `subtle` по умолчанию, `faint` — более лёгкая тонкая линия, используемая между зонами, а `input` — более тяжёлая линия для отделения строк полей ввода. Класс модификатора эмитится только для не-дефолтных значений, поэтому список классов остаётся таким же коротким, как конфигурация.

Вертикальная линия растягивается на любую высоту, которая есть у её flex-строки — дайте ей строку с `alignItems: "stretch"` (или кросс-осевым значением по умолчанию), и она покроет самого высокого соседа, либо зафиксируйте `length`, и она отцентрируется на этом размере. Строка с `alignItems: "center"` тоже подходит для растянутой линии, потому что `align-self: stretch` побеждает выравнивание контейнера.

```hikari tsx
import { HkDivider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "stretch", minHeight: "40px" };

export default () => (
  <div style={column}>
    <p>Above the subtle rule.</p>
    <HkDivider />
    <p>Below it.</p>
    <HkDivider tone="faint" />
    <HkDivider tone="input" />
    <div style={row}>
      <span>Left</span>
      <HkDivider orientation="vertical" />
      <span>Right</span>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        p { "Above the subtle rule." }
        Divider {}
        p { "Below it." }
        Divider { tone: DividerTone::Faint }
        Divider { tone: DividerTone::Input }
        div { style: "display:flex;gap:12px;align-items:stretch;min-height:40px",
            span { "Left" }
            Divider { orientation: DividerOrientation::Vertical }
            span { "Right" }
        }
    }
}
```

## Вариант, отступы и вертикальная длина

`variant` меняет обводку: `solid` по умолчанию и не эмитит ничего, `dashed` добавляет `hk-divider-dashed`. `spacing` — это свободное пространство вокруг линии: `none` (по умолчанию, вовсе без отступа), затем `xs` / `sm` / `md` / `lg` / `xl`, применяемые как `margin-block` на горизонтальной линии и `margin-inline` на вертикальной, так что один и тот же шаг читается как вертикальный или горизонтальный воздух в зависимости от оси.

`length` — размер вертикальной линии вдоль её собственной оси: `stretch` (по умолчанию) сохраняет `align-self: stretch` с `height: auto`; любой другой шаг центрирует линию (`align-self: center`) и фиксирует её высоту. Горизонтальные линии полностью игнорируют `length` — каждое правило длины в таблице стилей ограничено областью `.hk-divider-vertical`.

```hikari tsx
import { HkDivider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", minHeight: "40px" };

export default () => (
  <div style={column}>
    <p>Dashed, with md spacing on both sides.</p>
    <HkDivider variant="dashed" spacing="md" />
    <p>Solid without spacing.</p>
    <HkDivider variant="solid" />
    <div style={row}>
      <span>Short</span>
      <HkDivider orientation="vertical" length="sm" tone="input" />
      <span>rule</span>
      <HkDivider orientation="vertical" length="lg" spacing="sm" />
      <span>Tall</span>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        p { "Dashed, with md spacing on both sides." }
        Divider { variant: DividerVariant::Dashed, spacing: DividerSpacing::Md }
        p { "Solid without spacing." }
        Divider { variant: DividerVariant::Solid }
        div { style: "display:flex;gap:12px;align-items:center;min-height:40px",
            span { "Short" }
            Divider { orientation: DividerOrientation::Vertical, length: DividerLength::Sm, tone: DividerTone::Input }
            span { "rule" }
            Divider { orientation: DividerOrientation::Vertical, length: DividerLength::Lg, spacing: DividerSpacing::Sm }
            span { "Tall" }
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
| `orientation` | `String as PropType<DividerOrientation>` | `"horizontal"` | — |
| `tone` | `String as PropType<DividerTone>` | `"subtle"` | — |
| `variant` | `String as PropType<DividerVariant>` | `"solid"` | — |
| `spacing` | `String as PropType<DividerSpacing>` | `"none"` | — |
| `length` | `String as PropType<DividerLength>` | `"stretch"` | — |

### Rust

**Свойства** — `Divider`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `orientation` | `DividerOrientation` | `DividerOrientation::Horizontal` | The rule's axis (Vue default `"horizontal"`). |
| `tone` | `DividerTone` | `DividerTone::Subtle` | Color weight (Vue default `"subtle"`). |
| `variant` | `DividerVariant` | `DividerVariant::Solid` | Stroke (Vue default `"solid"`). |
| `spacing` | `DividerSpacing` | `DividerSpacing::None` | Breathing room (Vue default `"none"`). |
| `length` | `DividerLength` | `DividerLength::Stretch` | Vertical height (Vue default `"stretch"`). |

<!-- api:end -->

## Доступность

- Линия имеет `aria-hidden="true"` в обеих формах, поэтому она невидима для вспомогательных технологий: она не может объявить границу, и её нельзя сфокусировать или достичь с клавиатуры.
- Визуальное разделение, несущее смысл — «эти две группы — разные вещи», — требует этого смысла в разметке: заголовка, группы с подписью или элемента `role="separator"`, который вы сами создаёте вокруг содержимого. Разделитель — только оформление.
- Поскольку разделитель — декорация, страница, потерявшая таблицу стилей, теряет только линию. Ничто в форме или списке не зависит от разделителя для понимания.

## Связанные компоненты

- [HkSectionCard](./section-card.md) — секция с заголовком: заголовок, подсказка и карточка — структура, на которую лишь намекает разделитель.
- [HkScrollContainer](./scroll-container.md) — регион прокрутки, края и прокрутку которого описывают другие страницы этого семейства.
- [HkCard](./card.md) — поверхность с рамкой, в которой обычно располагается разделённая секция.
