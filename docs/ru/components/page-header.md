---
title: Шапка страницы
icon: heading-1
component:
  layer: layer3
  group: page-scaffold
  order: 410
  vue: HkPageHeader
  rust: PageHeader
---

# PageHeader Шапка страницы

`HkPageHeader` — общая шапка внутри страницы для административных и бэкенд-страниц: крупный заголовок `h1` с необязательным подзаголовком, ведущим элементом и дополнительным заголовком слева и выровненный вправо ряд инструментов в слоте `actions`. **Действиями владеют страницы** — верхняя панель приложения несёт только идентичность и навигацию, а эта полоса несёт собственные инструменты страницы. Шапка не несёт ведущего значка: значок принадлежит `SectionCard` и заголовкам разделов, а не заголовку страницы.

- Обращайтесь к ней в начале каждой административной подстраницы, чтобы анатомия оставалась одинаковой по всей консоли: один заголовок, один необязательный подзаголовок, один кластер инструментов.
- Вариант `dense` — компактная форма для страниц, у которых над содержимым уже много хрома.
- Страница списка, которая уже складывает шапку, — [AdminTablePage](./admin-table-page.md); полоса заголовка диалога принадлежит самому диалогу.

## Импорт

```tsx
import { HkPageHeader } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PageHeader
use hikari_components::prelude::*; // PageHeaderProps, rsx!, VNode
```
Rust-форма — обычная функция, `PageHeader(PageHeaderProps { … })`. `title` — обязательное свойство во Vue и простой `String` (по умолчанию `""`) в Rust, потому что макрос свойств делает каждое поле полным; внутри `rsx!` любое другое свойство можно опустить.

## Заголовок, подзаголовок и вариант `dense`

Заголовок — настоящий `h1.hk-page-header-title`, держащий текст заголовка в `span.hk-page-header-title-text`, а слот `lead` едет **перед** текстом (обычно аффорданс возврата), оставаясь внутри заголовка, чтобы семантика заголовка сохранилась. Начало страницы — это только заголовок и необязательный подзаголовок: значок принадлежит заголовку раздела, а не заголовку страницы.

`subtitle` — `p` под заголовком, рендеримый только когда непуст. `dense` добавляет `hk-page-header-dense` — меньший заголовок с плотными промежутками — и это единственный вариант.

```hikari tsx
import { HkPageHeader } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "24px", width: "640px" }}>
    <HkPageHeader title="Members" subtitle="Everyone with access to this workspace" />
    <HkPageHeader title="Members" subtitle="Everyone with access to this workspace" dense />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:640px",
        PageHeader {
            title: "Members".to_string(),
            subtitle: Some("Everyone with access to this workspace".to_string()),
            dense: false,
            class: String::new(),
            lead: None,
            title_extra: None,
            actions: None,
        }
        PageHeader {
            title: "Members".to_string(),
            subtitle: Some("Everyone with access to this workspace".to_string()),
            dense: true,
            class: String::new(),
            lead: None,
            title_extra: None,
            actions: None,
        }
    }
}
```
### Единственная DOM-дельта

**[D]** Span заголовка в Rust несёт `title="{title}"`, поэтому заголовок, который таблица стилей обрезает (`text-overflow: ellipsis; white-space: nowrap`), остаётся достижимым при наведении. Vue поставляет то же многоточие **без** подсказки. Эта подсказка — единственная DOM-дельта компонента, и она намеренная: шапка зеркала записывает её как `[D]`.

## Ряд действий, ведущий элемент и дополнительный заголовок

`actions` — выровненный вправо кластер инструментов: кнопки, триггер переполнения, собственное показание счёта страницы. Он рендерится только когда слот несёт содержимое, поэтому кластер, скрытый `v-if`, не оставляет пустой полосы. Во Vue проверка — `slots.actions` (обёртка появляется для предоставленного, но пустого слота); в Rust пустой узел — значение по умолчанию `Element`, пустой фрагмент или пустой текст — считается **отсутствующим**, потому что vnode не может отличить «слот предоставлен, но пуст» от «слота нет».

`titleExtra` сидит после текста заголовка внутри `h1`: встроенные чипы, бейдж состояния, моноширинный id. `lead` — описанный выше ведущий элемент управления. Оба на стороне Rust — `Option<Element>` по той же причине, что и `actions`.

```hikari tsx
import { HkPageHeader } from "@celestia-island/hikari";

export default () => (
  <div style={{ width: "720px" }}>
    <HkPageHeader
      title="edge-proxy"
      subtitle="Deployment · edge-eu"
      v-slots={{
        lead: () => <button type="button" aria-label="Back to services">{"<"}</button>,
        titleExtra: () => <span style={{ fontSize: "12px" }}>running</span>,
        actions: () => (
          <div style={{ display: "flex", gap: "8px" }}>
            <button type="button">Logs</button>
            <button type="button">Restart</button>
          </div>
        ),
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:720px",
        PageHeader {
            title: "edge-proxy".to_string(),
            subtitle: Some("Deployment · edge-eu".to_string()),
            dense: false,
            class: String::new(),
            lead: Some(rsx! { IconButton { icon: Some(MdiIcon::ChevronLeft), aria_label: Some("Back to services".to_string()) } }),
            title_extra: Some(rsx! { span { style: "font-size:12px", "running" } }),
            actions: Some(rsx! {
                div { style: "display:flex;gap:8px",
                    Button { "Logs" }
                    Button { "Restart" }
                }
            }),
        }
    }
}
```
## Сквозной класс

`class` на стороне Rust добавляется **последним**, после базового класса и модификатора dense, — Vue сам сливает сквозной класс. Это аварийный выход, чтобы разнести отступы одной шапки иначе, не форкая таблицу стилей.

```hikari tsx
import { HkPageHeader } from "@celestia-island/hikari";

export default () => (
  <div style={{ width: "640px" }}>
    <HkPageHeader
      title="Members"
      subtitle="18 active"
      v-slots={{
        actions: () => <button type="button">Invite</button>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:640px",
        PageHeader {
            title: "Members".to_string(),
            subtitle: Some("18 active".to_string()),
            dense: false,
            class: "members-header".to_string(),
            lead: None,
            title_extra: None,
            actions: Some(rsx! { Button { variant: ButtonVariant::Primary, "Invite" } }),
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
| `title` | `String` | — | ✓ |
| `subtitle` | `String` | `undefined` | — |
| `dense` | `Boolean` | `false` | — |

### Rust

**Свойства** — `PageHeader`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `title` | `String` | `""` | The page title (`h1.hk-page-header-title`; Vue: required). |
| `subtitle` | `Option<String>` | `None` | Secondary line under the title (`p.hk-page-header-subtitle`). |
| `dense` | `bool` | `false` | Compact variant for dense pages (smaller title, tighter spacing). |
| `class` | `String` | `""` | Extra class appended to the root. |
| `lead` | `Option<Element>` | `None` | A back affordance (or any leading control) riding at the start of the `h1` box, keeping the heading semantics intact (Vue: the `lead` slot). |
| `title_extra` | `Option<Element>` | `None` | Inline chips (status badges, mono ids) after the title text (Vue: the `titleExtra` slot). |
| `actions` | `Option<Element>` | `None` | The right-aligned tool row (Vue: the `actions` slot). |

<!-- api:end -->
## Доступность

- Заголовок — настоящий `h1`, поэтому каждая страница, монтирующая эту шапку, имеет ровно один заголовок верхнего уровня — в этом главный вклад компонента в доступность, и поэтому `title` обязателен во Vue.
- `lead` и `titleExtra` сидят **внутри** `h1`, поэтому кнопка «назад», поставленная в `lead`, становится частью текстового содержимого заголовка. Дайте этому элементу управления `aria-label` (как делает пример) и держите его видимый текст вне потока заголовка.
- Обёртка `actions` рендерится, только когда в слоте есть содержимое, поэтому пустой ряд инструментов никогда не создаёт безымянного региона или случайной остановки Tab.
- `subtitle` — это `p`, а не второй заголовок: страница, которой нужен `h2` под заголовком, пишет его в теле.

## Связанные компоненты

- [AdminTablePage](./admin-table-page.md) — страница списка, которая складывает эту шапку, её показание счёта и три состояния тела в один блок.
