---
title: Пустое состояние
icon: inbox
component:
  layer: layer1
  group: feedback
  order: 80
  vue: HkEmptyState
  rust: EmptyState
---

# EmptyState Пустое состояние

`HkEmptyState` — это панель «здесь пока ничего нет»: глиф, необязательный заголовок, строка поясняющего текста и один слот действия, скомпонованные либо как ограниченная карточка страницы, либо как регион, растягивающийся на своего хоста. Тот же компонент отрисовывает и вариант загрузки этой панели.

- Список, который добавляет следующий элемент изнутри содержимого, хочет [HkAddTile](./add-tile.md): пунктирную плитку, показывающую, куда пойдёт новое, а не целую панель, объясняющую отсутствие.
- Регион, чья форма уже известна, лучше заполнять [HkSkeleton](./skeleton.md), пока он загружается; пустое состояние — для случая, когда загрузка вернулась ни с чем.
- Ожидание, занимающее всю поверхность, — это [HkLoadingVeil](./loading-veil.md), а не пустое состояние с `loading`.

## Импорт

```tsx
import { HkEmptyState } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // EmptyState, EmptyStateFit
use hikari_components::prelude::*; // rsx!, VNode
```

## Заголовок, описание и действие

`title` и `description` — это две строки текста; обе необязательны, а пустая строка не отрисовывает ничего, поэтому хост может передать значение, которое он не вычислял. Слот действия всегда стоит под ними в собственном боксе — [Button](./button.md), ссылка, пара кнопок. В Rust-зеркале слот — это элементное свойство `action`, и бокс отрисовывается даже когда слот пуст, ровно как в Vue. Перевод строки, записанный в `description`, сохраняется как перевод строки (стандарт текстов панелей пишет соединения через тире переводами строк), поэтому хост может передать многострочный поясняющий текст, и он не схлопнется в одну строку.

```hikari tsx
import { HkEmptyState, HkButton } from "@celestia-island/hikari";

export default () => (
  <HkEmptyState
    title="No invoices yet"
    description="Invoices you issue will be listed here."
    v-slots={{ action: () => <HkButton variant="primary">Create the first invoice</HkButton> }}
  />
);
```

```hikari rust
rsx! {
    EmptyState {
        title: Some("No invoices yet".to_string()),
        description: Some("Invoices you issue will be listed here.".to_string()),
        action: Some(rsx! {
            Button { variant: ButtonVariant::Primary, "Create the first invoice" }
        }),
    }
}
```

## Подгонка и поверхность

`fit` выбирает рамку: `page` (по умолчанию) — ограниченная, отцентрованная карточка для десктопной поверхности чтения, а `fill` растягивается на контейнер хоста, что нужно телу таблицы или панели вкладки. `overlay` — третий вариант рамки: абсолютное позиционирование с `inset: 0` поверх ближайшего позиционированного предка центрирует состояние относительно корня страницы без собственного wrapper-а — shell гарантирует, что пустое состояние каждой под-страницы попадает по центру именно так. Слой прозрачен для указателя — контент под ним продолжает получать события мыши, а поддерево карточки возвращается к `pointer-events: auto`, чтобы кнопка в слоте действия по-прежнему получала клики; внутренний отступ следует метрике семейства (минимум 24 px, потолок колонки 56 rem, 12 px на телефоне). `boxed` рисует собственную поверхность компонента — фон, рамку, размытие — и по умолчанию отключён, потому что большинство хостов уже приносят свою; пустое состояние в боксе внутри карточки читается как второй вложенный слой заглушки. Оверлей центрируется по ближайшему позиционированному предку (корень страницы с `position: absolute; inset: 0` или `relative` с определённым размером) и следует правилу ширины варианта page (вся ширина минус отступ 12px на телефоне, тот же предел на десктопе), поэтому `boxed` + `overlay` рисует центрированную карточку; без позиционированного предка он занимает весь viewport — хост, забывший позиционировать корень, центрирует состояние поверх своей оболочки.

```hikari tsx
import { HkEmptyState } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const region: CSSProperties = {
  height: "220px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};
const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkEmptyState fit="fill" title="Nothing selected" description="Pick a row to see its details." />
    <div style={region}>
      <HkEmptyState fit="fill" title="No results" />
    </div>
    <HkEmptyState boxed title="No projects" description="Projects you create appear on this page." />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        EmptyState {
            fit: EmptyStateFit::Fill,
            title: Some("Nothing selected".to_string()),
            description: Some("Pick a row to see its details.".to_string()),
        }
        div { style: "height:220px;border:1px dashed #a1a1aa;border-radius:8px",
            EmptyState { fit: EmptyStateFit::Fill, title: Some("No results".to_string()) }
        }
        EmptyState {
            boxed: true,
            title: Some("No projects".to_string()),
            description: Some("Projects you create appear on this page.".to_string()),
        }
    }
}
```

## Значок и вариант загрузки

Слот значка заменяет глиф пакета по умолчанию размером 48px; в Vue это компонент значка или любой отрисовываемый узел, переданный через слот, в Rust это элементное свойство `icon`. При `loading` панель полностью отбрасывает глиф, текст и действие и показывает только центрированный спиннер, становясь регионом `status`, который занят — та форма, которую использует хост, пока он заново запрашивает тот же список.

```hikari tsx
import { HkEmptyState, HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkEmptyState
      title="No connections"
      description="Connect a workspace to start syncing."
      v-slots={{ icon: () => <HkIcon name="Upload" size={48} /> }}
    />
    <HkEmptyState loading />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        EmptyState {
            title: Some("No connections".to_string()),
            description: Some("Connect a workspace to start syncing.".to_string()),
            icon: Some(rsx! { Icon { icon: MdiIcon::Upload, size: 48 } }),
        }
        EmptyState { loading: true }
    }
}
```

## Доступность

- Вариант загрузки — это регион `status` с `aria-busy="true"` и строкой текста, видимой только скринридеру ("Loading"), потому что live-регион без текста ничего не объявляет, когда появляется спиннер.
- Все остальные варианты — обычное содержимое: заголовок — это абзац, а не заголовок раздела, поэтому если панель должна появляться в структуре страницы, дай ей собственный заголовок на окружающей странице.
- Слот действия — обычное фокусируемое содержимое; держи там ровно одно основное действие, чтобы панель читалась как один следующий шаг.
- Глиф по умолчанию декоративен и не несёт подписи — когда отсутствие нужно объяснить, говори об этом в `title` / `description`, а не в значке.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |
| `description` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `fit` | `String as PropType<HkEmptyStateFit>` | `"page"` | — |
| `boxed` | `Boolean` | `false` | — |

### Rust

**Свойства** — `EmptyState`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | Heading text; absent (or empty) omits `p.hk-empty-title` — Vue's default is `undefined` and its template tests truthiness. |
| `description` | `Option<String>` | `None` | Supporting copy; same truthiness rule as `title`. |
| `icon` | `Option<Element>` | `None` | Icon slot content (wins over nothing else — see the header delta: Vue's `props.icon` component and its `icon` slot collapse into this one field). |
| `loading` | `bool` | `false` | Loading variant: only the centered spinner plus the screen-reader text. |
| `fit` | `EmptyStateFit` | `EmptyStateFit::Page` | `page` (default) or `fill`. |
| `boxed` | `bool` | `false` | Draw the component's own surface (Vue default false — most hosts bring their own surface). |
| `action` | `Option<Element>` | `None` | Action slot content, rendered inside `div.hk-empty-action` (non-loading only, even when empty). |

<!-- api:end -->

## Связанные компоненты

- [HkSkeleton](./skeleton.md) — фигуры-заглушки для региона, который всё ещё загружается.
- [HkSpinner](./spinner.md) — индикатор занятости, на котором построен вариант загрузки.
- [HkAddTile](./add-tile.md) — внутриконтентное средство «добавить» для списков.
- [HkLoadingVeil](./loading-veil.md) — блокирующий оверлей для ожидания на всю поверхность.
- [Button](./button.md) — обычный обитатель слота действия.
- [HkAlert](./alert.md) — полоса сообщения для условия, а не для отсутствия.
