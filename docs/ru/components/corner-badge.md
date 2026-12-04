---
title: CornerBadge Угловой значок
icon: badge-plus
component:
  layer: layer1
  group: data-display
  order: 60
  vue: HkCornerBadge
  rust: CornerBadge
---

# CornerBadge Угловой значок

`HkCornerBadge` — это привязанная метка: точка, счётчик уведомлений с потолком `N+` или короткая собственная подпись, размещённая в углу — или рядом с — тем, что лежит в слоте по умолчанию. Это тот единственный компонент, к которому сошлись все самодельные «значки на триггере», и по умолчанию он декоративный: он визуализирует состояние, которое привязка и так раскрывает, и только его prop `label` заставляет его хоть что-то объявлять.

- Слот — это **привязка**, а не текст подписи. Совмещение того и другого заставляло собственный текст каждого привязанного потомка протекать в значок — именно этот дефект компонент и выводит из употребления.
- Для самостоятельной статусной «пилюли», являющейся частью потока контента, используйте [Badge](./badge.md); для закрываемого чипа сущности — [Tag](./tag.md).

## Импорт

```tsx
import { HkCornerBadge } from "@celestia-island/hikari";
```

```rust
use hikari_components::theme::CornerBadge;  // not in the crate root, see the note below
use hikari_components::prelude::*;          // rsx!, VNode
```

Rust-зеркало живёт под `hikari_components::theme` — компонент с этой страницы находится в модуле theme этого крейта, а не в корне крейта, поэтому `use hikari_components::*;` не вносит `CornerBadge` в область видимости и имя приходится импортировать из его модуля. Перечисления `CornerBadgeVariant` и `CornerBadgePlacement` путешествуют вместе с ним из того же модуля, и каждый пример ниже повторяет этот импорт, потому что пример компилируется отдельно.

Блок компонента в `rsx!` принимает только идентификатор, но не путь: `theme::CornerBadge { … }` не разбирается. Импорт должен быть блочным `use` перед `rsx!` — именно такую форму используют примеры.

Rust-форма — обычная функция `CornerBadge(CornerBadgeProps { … })`. Внутри `rsx!` любой prop можно опустить, а дочерние элементы компонента и есть привязка.

## Счётчики, потолки и собственный текст

`count` отрисовывает число. `0` скрывает метку, если не задан `showZero` — семантика уведомлений — а счётчик больше `max` отрисовывается как `{max}+`; счётчик, равный `max`, отрисовывается обычным числом. Без счётчика подписью служит `text`; пустая строка скрывает метку. Форма счётчика имеет приоритет над `text`.

Сама метка имеет `aria-hidden`, если не задан `label`, — поэтому счётчик здесь остаётся чисто визуальным утверждением: он ничего не объявляет, пока хост его не назовёт.

```hikari tsx
import { HkCornerBadge } from "@celestia-island/hikari";
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "32px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkCornerBadge count={3}>
      <HkBadge variant="primary">Inbox</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge count={128} max={99} label="128 unread messages">
      <HkBadge variant="primary">Unread</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge text="beta" variant="info">
      <HkBadge>Release</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge count={0}>
      <HkBadge>Zero</HkBadge>
    </HkCornerBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::{CornerBadge, CornerBadgePlacement, CornerBadgeVariant, CornerBadgeProps};
rsx! {
    div { style: "display:flex;gap:32px;align-items:center",
        CornerBadge { count: Some(3),
            Badge { variant: BadgeVariant::Primary, "Inbox" }
        }
        CornerBadge { count: Some(128), max: Some(99),
            Badge { variant: BadgeVariant::Primary, "Unread" }
        }
        CornerBadge { text: Some("beta".to_string()), variant: CornerBadgeVariant::Info,
            Badge { "Release" }
        }
        CornerBadge { count: Some(0),
            Badge { "Zero" }
        }
    }
}
```

## Точки

`dot` отрисовывает форму голой точки — маркер в духе светофора — вообще без текста. Он показывается всякий раз, когда задан `dot`, даже если разрешение текста скрыло счётчик, и тогда метка сохраняет собственную геометрию точки.

```hikari tsx
import { HkCornerBadge } from "@celestia-island/hikari";
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "32px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkCornerBadge dot variant="success">
      <HkBadge>Online</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge dot variant="error" label="Degraded">
      <HkBadge>Degraded</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge dot>
      <HkBadge>Idle</HkBadge>
    </HkCornerBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::{CornerBadge, CornerBadgePlacement, CornerBadgeVariant, CornerBadgeProps};
rsx! {
    div { style: "display:flex;gap:32px;align-items:center",
        CornerBadge { dot: true, variant: CornerBadgeVariant::Success,
            Badge { "Online" }
        }
        CornerBadge { dot: true, variant: CornerBadgeVariant::Error, label: Some("Degraded".to_string()),
            Badge { "Degraded" }
        }
        CornerBadge { dot: true,
            Badge { "Idle" }
        }
    }
}
```

## Размещение и смещение

Шесть размещений делятся на два семейства. `top-right`, `top-left`, `bottom-right` (по умолчанию) и `bottom-left` **накладываются** на привязку: метка центрируется на углу, половиной выходя за край. `right` и `left` помещают метку в поток обёртки рядом с привязкой, с вертикальным центрированием, так что собственный блок и текст привязки никогда не перекрываются — это поведение по умолчанию для группы кнопок и триггера таба.

`offset` — число пикселей дополнительного отступа. На углу он сдвигает метку от угла; на стороне он добавляется к общему зазору. `0` — значение по умолчанию — означает «сидеть на углу» и вообще не пишет никакого пользовательского свойства.

```hikari tsx
import { HkCornerBadge } from "@celestia-island/hikari";
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "32px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkCornerBadge count={2} placement="top-right">
      <HkBadge>Sessions</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge count={2} placement="bottom-left" offset={4}>
      <HkBadge>Sessions</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge count={2} placement="right">
      <HkBadge>Filters</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge text="5h" placement="left">
      <HkBadge>Range</HkBadge>
    </HkCornerBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::{CornerBadge, CornerBadgePlacement, CornerBadgeVariant, CornerBadgeProps};
rsx! {
    div { style: "display:flex;gap:32px;align-items:center",
        CornerBadge { count: Some(2), placement: CornerBadgePlacement::TopRight,
            Badge { "Sessions" }
        }
        CornerBadge { count: Some(2), placement: CornerBadgePlacement::BottomLeft, offset: 4,
            Badge { "Sessions" }
        }
        CornerBadge { count: Some(2), placement: CornerBadgePlacement::Right,
            Badge { "Filters" }
        }
        CornerBadge { text: Some("5h".to_string()), placement: CornerBadgePlacement::Left,
            Badge { "Range" }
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
| `variant` | `String as PropType<CornerBadgeVariant>` | `"primary"` | — |
| `dot` | `Boolean` | `false` | — |
| `count` | `Number` | `undefined` | — |
| `max` | `Number` | `undefined` | — |
| `showZero` | `Boolean` | `false` | — |
| `text` | `String` | `undefined` | — |
| `placement` | `String as PropType<CornerBadgePlacement>` | `"bottom-right"` | — |
| `offset` | `Number` | `0` | — |
| `label` | `String` | `undefined` | — |

### Rust

**Свойства** — `CornerBadge`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `variant` | `CornerBadgeVariant` | `CornerBadgeVariant::Primary` | — |
| `dot` | `bool` | `false` | Bare dot form (the green/red/traffic light) — renders no text. |
| `count` | `Option<i64>` | `None` | Count form: the number, or `{max}+` past `max`, hidden at `0` unless `show_zero`. |
| `max` | `Option<i64>` | `None` | — |
| `show_zero` | `bool` | `false` | — |
| `text` | `Option<String>` | `None` | Custom label text (the pill form). |
| `placement` | `CornerBadgePlacement` | `CornerBadgePlacement::BottomRight` | Where the mark hangs (Vue: `placement`; the three corner families overlay, `Right`/`Left` sit beside the anchor). |
| `offset` | `i64` | `0` | Extra clearance in px. |
| `label` | `Option<String>` | `None` | Accessible name; without it the mark is decorative (`aria-hidden`). |
| `children` | `Element` | `(empty)` | The anchored child (Vue: the default slot). |

<!-- api:end -->

## Доступность

- Без `label` метка — это декорация с `aria-hidden="true"`: она пропускается целиком, что правильно, когда привязка говорит то же самое. Передавайте `label`, когда счётчик не объявляется больше нигде — тогда метка становится `role="img"` с этим `aria-label`, и это единственный путь счётчика к скринридеру.
- Метка задаёт `pointer-events: none` и не фокусируема, поэтому она никогда не перехватывает у привязки ни клик, ни остановку Tab.
- Боковое размещение (`right` / `left`) читается в порядке документа после привязки; таблица стилей при `left` переносит её перед привязкой, не меняя DOM, поэтому подпись должна быть осмысленной сама по себе.
- Подпись должна читаться как законченная фраза — «128 unread messages», а не «128», которое объявляется голым числом без подлежащего.

## Связанные компоненты

- [Badge](./badge.md) — самостоятельная подпись с кодировкой тоном, для потока контента, а не для угла привязки.
- [Tag](./tag.md) — закрываемый чип сущности.
- [HkAvatar](./avatar.md) — круглая идентификационная фишка, обычно несущая эту метку.
