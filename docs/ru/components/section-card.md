---
title: Карточка раздела
icon: square
component:
  layer: layer2
  group: scroll-layout
  order: 60
  vue: HkSectionCard
  rust: SectionCard
---

# SectionCard Карточка раздела

`HkSectionCard` — стандартный раздел с заголовком: заголовок с необязательной строкой подсказки над одной карточкой, которая несёт тело, плюс необязательная строка сноски под карточкой. Он существует, чтобы страница из нескольких списков — категории настроек, панели вкладок, дашборды — получала свой ритм от заголовка к телу и типографику подсказок из одного определения, а не из самодельных отступов каждого вызывающего.

- Для голой поверхности без заголовка используй [HkCard](./card.md); если карточка — это вся панель, а подпись — простой `title`, достаточно одной карточки.
- Для линии между двумя блоками, которым не нужен заголовок, используй [HkDivider](./divider.md).
- Там, где каркас уровня страницы держит заполненные строки на экране во время обновления, этот раздел заменяет своё тело всякий раз, когда `loading` истинно — смотри замечание о состояниях ниже.

## Импорт

```tsx
import { HkSectionCard } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SectionCard, SectionCardProps, SectionHeadingLevel
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

Форма Rust — это обычная функция, `SectionCard(SectionCardProps { … })`. Внутри `rsx!` любое свойство можно опустить; `title` — единственное поле без `#[default]`, и его собственное значение по умолчанию — пустая строка, поэтому опущенный заголовок отрисовывает пустой элемент заголовка, а не ничего.

## Заголовок, подсказка и счётчик

`title` обязателен. `hint` — пояснительная строка под заголовком, тот текст «для чего этот список», который каждый раздел раньше прописывал сам. `level` выбирает только элемент заголовка (`h2`, `h3` по умолчанию или `div`, когда подпись не должна попадать в структуру документа); визуальный размер фиксируется стилями заголовка. `count` отрисовывается как завершающий значок-метка рядом с заголовком. `dense` уплотняет отступы заголовка для плотных панелей.

Раздел владеет только ритмом внутри раздела (блок заголовка, затем карточка). Зазор *между* разделами принадлежит странице: нескольким соседям нужен собственный `gap` родителя, потому что этот компонент по замыслу не добавляет внешнего отступа — отсюда флекс-колонка в примерах.

```hikari tsx
import { HkSectionCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const page: CSSProperties = { display: "flex", flexDirection: "column", gap: "24px" };

export default () => (
  <div style={page}>
    <HkSectionCard title="Deployments" hint="One row per release, newest first." count="3">
      <p>The last release went out twelve minutes ago.</p>
    </HkSectionCard>
    <HkSectionCard title="Constraints" level="h2" dense>
      <p>Dense headers suit panels that already sit inside a card.</p>
    </HkSectionCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px",
        SectionCard {
            title: "Deployments".to_string(),
            hint: Some("One row per release, newest first.".to_string()),
            count: Some("3".to_string()),
            p { "The last release went out twelve minutes ago." }
        }
        SectionCard {
            title: "Constraints".to_string(),
            level: SectionHeadingLevel::H2,
            dense: true,
            p { "Dense headers suit panels that already sit inside a card." }
        }
    }
}
```

## Слоты: значок, действия, описание и подвал

`icon` — ведущий глиф, а `actions` — выровненный вправо кластер рядом с заголовком — в Vue оба идут через слоты заголовка, поэтому типизируется форма `v-slots`. Слот `description` — откат заголовка для нетекстовой подсказки, и он отрисовывается только когда свойство `hint` не задано, в точности как правило «свойство первым» внутри заголовка. Слот `footer` добавляет завершающие заметки под карточкой с тем же ритмом, поэтому эти заметки перестают быть отступом каждого потребителя.

В зеркале Rust те же четыре — слоты `Element`; размер значка заголовка выбирает сам хост, поэтому строй глиф в размере, который использует заголовок (15 единиц), а не ожидай, что его внедрят.

```hikari tsx
import { HkSectionCard } from "@celestia-island/hikari";
import { HkButton } from "@celestia-island/hikari";
import { HkIcon } from "@celestia-island/hikari";
import type { Component, CSSProperties } from "vue";

const page: CSSProperties = { display: "flex", flexDirection: "column", gap: "24px" };
const exportIcon: Component = () => <HkIcon name="Layers" size={16} />;

export default () => (
  <div style={page}>
    <HkSectionCard
      title="Exports"
      hint="Runs nightly at 02:00 UTC."
      icon={exportIcon}
      v-slots={{
        actions: () => <HkButton size="sm" variant="secondary">Run now</HkButton>,
        footer: () => <p>Every file lands in the shared bucket under the tenant prefix.</p>,
      }}
    >
      <p>Two exports are queued.</p>
    </HkSectionCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px",
        SectionCard {
            title: "Exports".to_string(),
            hint: Some("Runs nightly at 02:00 UTC.".to_string()),
            icon: Some(rsx! { Icon { icon: MdiIcon::Layers, size: 16 } }),
            actions: Some(rsx! { button { "Run now" } }),
            footer: Some(rsx! { p { "Every file lands in the shared bucket under the tenant prefix." } }),
            p { "Two exports are queued." }
        }
    }
}
```

## Состояния и отступы тела

У тела три состояния: `error` заменяет его оповещением, `loading` заменяет его центрированным спиннером, а иначе отрисовывается слот по умолчанию. `error` побеждает, когда заданы оба, и пустая строка считается отсутствием ошибки — состояние следует истинности JavaScript. Оба постоянных состояния едут на *отступной* карточке (состояние — это содержимое, а не таблица), а нормальное тело соблюдает `padded`, который по умолчанию равен `false`, потому что таблицы несут собственные отступы ячеек и должны лежать вровень в карточке.

`loading` заменяет тело всякий раз, когда оно истинно. Это намеренное отличие от каркаса уровня страницы, который заменяет только пустое тело и держит заполненные строки на экране во время обновления: передавай `loading` для первой загрузки раздела, а не для каждого повторного запроса, иначе обновление опустошит список, который пользователь читает.

```hikari tsx
import { HkSectionCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const page: CSSProperties = { display: "flex", flexDirection: "column", gap: "24px" };

export default () => (
  <div style={page}>
    <HkSectionCard title="Failed to load" error="The export service did not answer.">
      <p>This paragraph is replaced by the alert above.</p>
    </HkSectionCard>
    <HkSectionCard title="Loading" loading>
      <p>This paragraph is replaced while the section is in flight.</p>
    </HkSectionCard>
    <HkSectionCard title="Padded body" padded>
      <p>Prose needs its own inset; a table would sit flush instead.</p>
    </HkSectionCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px",
        SectionCard {
            title: "Failed to load".to_string(),
            error: Some("The export service did not answer.".to_string()),
            p { "This paragraph is replaced by the alert above." }
        }
        SectionCard {
            title: "Loading".to_string(),
            loading: true,
            p { "This paragraph is replaced while the section is in flight." }
        }
        SectionCard {
            title: "Padded body".to_string(),
            padded: true,
            p { "Prose needs its own inset; a table would sit flush instead." }
        }
    }
}
```

## Действие добавления

`add` пробрасывает стандартное локальное действие добавления заголовка: призрачная кнопка с плюсом 24 px в начале группы действий заголовка. Доступное имя по умолчанию равно `title` раздела, `addLabel` его переопределяет, `addDisabled` отключает кнопку, а клик выдаёт `add` с событием мыши — разделу больше не нужно собирать эту кнопку вручную в слоте `actions`. В Rust-зеркале то же действие — `add`, `add_disabled`, `add_label` и `on_add`.

Пользовательские `actions` рендерятся после кнопки добавления, а без `add` или `actions` заголовок не рендерит группу действий.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `title` | `String` | — | ✓ |
| `hint` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `level` | <code>String as PropType&lt;"h2" &#124; "h3" &#124; "div"&gt;</code> | `"h3"` | — |
| `count` | `String` | `undefined` | — |
| `dense` | `Boolean` | `false` | — |
| `error` | `String` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `padded` | `Boolean` | `false` | — |
| `add` | `Boolean` | `false` | — |
| `addDisabled` | `Boolean` | `false` | — |
| `addLabel` | `String` | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `add` | `MouseEvent` |

### Rust

**Свойства** — `SectionCard`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Section heading (Vue: required; the Rust default is the empty title, which still renders the heading element). |
| `hint` | `Option<String>` | `None` | Explanatory line under the heading — the standard place for the "what this list is for" copy. |
| `icon` | `Option<Element>` | `None` | Leading glyph slot (Vue: a component HkSectionHeader mounts at size 15; see the header delta). |
| `level` | `SectionHeadingLevel` | `SectionHeadingLevel::H3` | Heading element: h2 / h3 (default) / div. |
| `count` | `Option<String>` | `None` | Trailing count beside the title (e.g. "3"). |
| `dense` | `bool` | `false` | Tighter header spacing for dense panels. |
| `error` | `Option<String>` | `None` | Hard failure: replaces the body with an alert (empty string = no error, Vue truthiness). |
| `loading` | `bool` | `false` | In-flight: replaces the body with a centred spinner — pass it for the FIRST load, not every refetch, or it blanks a table the user is reading (the documented difference from the scaffold). |
| `padded` | `bool` | `false` | Body padding for non-table content (tables stay flush). |
| `add` | `bool` | `false` | Standard local-add verb (Vue: `add`): render the 24px ghost plus button in the header's action cluster. |
| `add_disabled` | `bool` | `false` | Disable the add verb's button (Vue: `addDisabled`). |
| `add_label` | `Option<String>` | `None` | Accessible name override for the add verb (Vue: `addLabel`); defaults to the section title. |
| `on_add` | `Option<EventHandler<MouseEvent>>` | `None` | Add-verb click handler (Vue: the `add` emit). |
| `actions` | `Option<Element>` | `None` | Right-aligned cluster beside the title (Vue: the header's `actions` slot). |
| `description` | `Option<Element>` | `None` | Description fallback when `hint` is unset (Vue: the header's `description` slot). |
| `footer` | `Option<Element>` | `None` | Trailing notes under the card (placeholder grammars, "what this list feeds" details) with the same rhythm. |
| `children` | `Element` | `(empty)` | The section body (Vue: the default slot). |

<!-- api:end -->

## Доступность

- Заголовок — настоящий элемент `h2` или `h3`, оборачивающий текст заголовка, поэтому он входит в структуру документа; `level` — это то, что держит структуру осмысленной, когда разделы вложены в страницу, у которой уже есть собственные заголовки. `level="div"` отрисовывает визуальный заголовок без записи в структуре — используй его, только когда окружающая структура уже называет группу.
- Элемент раздела — `<section>`, который является общим регионом, если у него нет доступного имени; назвать его — значит дать заголовку правильный уровень, чтобы он попал в структуру, а не полагаться на обёртку.
- Строка описания — это `<p>` под заголовком, а не часть его имени: пользователь скринридера слышит заголовок, а затем подсказку, в этом порядке.
- `count` — простой span рядом с заголовком, поэтому он читается как часть текста заголовка ("Deployments 3"); держи его коротким. И `error`, и `loading` заменяют тело, а не сидят поверх него, поэтому, пока состояние держится, в дереве доступности не остаётся ничего устаревшего.

## Связанные компоненты

- [HkCard](./card.md) — поверхность с границей, которую оборачивает этот раздел, с собственными параметрами отступов и прокрутки.
- [HkDivider](./divider.md) — голая линия, для разделений, которым не нужен заголовок.
- `HkTable` — список, который обычно заполняет вровень лежащее тело без отступов.
- [HkAlert](./alert.md) — оповещение, которое отрисовывает состояние `error`.
