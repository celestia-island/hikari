---
title: Badge Бейдж
icon: badge
component:
  layer: layer1
  group: data-display
  order: 20
  vue: HkBadge
  rust: Badge
---

# Badge Бейдж

`HkBadge` — это небольшая подпись с кодовым тоном: пилюля (или квадрат, или голая точка), которая помечает фрагмент содержимого состоянием — счётчиком, версией, «beta», индикатором активности — не принимая клика. Его цветовая модель управляется переменными: `variant` согласованно задаёт каналы текста, фона и границы, а `color` / `bgColor` / `borderColor` переопределяют любой отдельный канал.

- Удаляемый чип, у которого × выполняет удаление, — токен, фильтр, выбранный элемент, — это [Tag](./tag.md).
- Счётчик или точка, закреплённые в углу другого элемента, — это [HkCornerBadge](./corner-badge.md).
- Чип идентичности, несущий фотографию или инициал человека, — это [HkAvatar](./avatar.md).

## Импорт

```tsx
import { HkBadge } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Badge, BadgeVariant, BadgeSize
use hikari_components::prelude::*; // rsx!, VNode
```

Форма на Rust — обычная функция, `Badge(BadgeProps { … })`. Внутри `rsx!` любое свойство можно опустить, а дочерние элементы компонента — это текст бейджа: `Badge { "Beta" }` отрисовывает ту же разметку, что и `<HkBadge>Beta</HkBadge>`.

## Варианты

Семь тонов: `default` (простая нейтральная пилюля), `primary`, `success`, `error`, `warning`, `info` и `muted`. Каждый задаёт сразу все три цветовых канала, и каждый опирается на палитру темы, поэтому хост с темой перекрашивает их все вместе.

```hikari tsx
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkBadge>Default</HkBadge>
    <HkBadge variant="primary">Primary</HkBadge>
    <HkBadge variant="success">Success</HkBadge>
    <HkBadge variant="warning">Warning</HkBadge>
    <HkBadge variant="error">Error</HkBadge>
    <HkBadge variant="info">Info</HkBadge>
    <HkBadge variant="muted">Muted</HkBadge>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Badge { "Default" }
        Badge { variant: BadgeVariant::Primary, "Primary" }
        Badge { variant: BadgeVariant::Success, "Success" }
        Badge { variant: BadgeVariant::Warning, "Warning" }
        Badge { variant: BadgeVariant::Error, "Error" }
        Badge { variant: BadgeVariant::Info, "Info" }
        Badge { variant: BadgeVariant::Muted, "Muted" }
    }
}
```

## Размер, форма и типографика

У `size` две ступени, `sm` и `md` (по умолчанию), они задаются через `data-size`. `pill` по умолчанию равно true; `pill={false}` даёт чип с квадратными углами. `mono` переключает подпись на моноширинное семейство, а `uppercase` переводит её в верхний регистр с небольшим дополнительным трекингом — полезно для ярлыка версии или кода.

```hikari tsx
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkBadge size="sm">Small</HkBadge>
    <HkBadge>Medium</HkBadge>
    <HkBadge pill={false}>Square</HkBadge>
    <HkBadge mono>v0.55.530</HkBadge>
    <HkBadge uppercase variant="info">Beta</HkBadge>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Badge { size: BadgeSize::Sm, "Small" }
        Badge { "Medium" }
        Badge { pill: false, "Square" }
        Badge { mono: true, "v0.55.530" }
        Badge { uppercase: true, variant: BadgeVariant::Info, "Beta" }
    }
}
```

## Точка и переопределения цвета

`dot` ставит маленький круглый маркер перед текстом, а при полном отсутствии содержимого бейдж схлопывается в одну точку — бейдж сбрасывает внутренние отступы, границу и фон, чтобы остался индикатор, а не точка внутри пустой пилюли. В Vue-форме `pulse` анимирует эту точку (состояние live / «в процессе»); он действует только вместе с `dot`, а хост с `prefers-reduced-motion` получает неподвижную точку.

Три цветовых свойства записывают пользовательские свойства `--hk-badge-text` / `--hk-badge-bg` / `--hk-badge-border`, поэтому они переопределяют ровно один канал варианта, а два других не трогают.

```hikari tsx
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkBadge variant="success" dot>Online</HkBadge>
    <HkBadge variant="error" dot pulse>Live</HkBadge>
    <HkBadge variant="success" dot />
    <HkBadge color="#7c3aed" bgColor="#f3e8ff" borderColor="#d8b4fe">Custom ink</HkBadge>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Badge { variant: BadgeVariant::Success, dot: true, "Online" }
        Badge { variant: BadgeVariant::Error, dot: true, "Live" }
        Badge { variant: BadgeVariant::Success, dot: true }
        Badge {
            color: Some("#7c3aed".to_string()),
            bg_color: Some("#f3e8ff".to_string()),
            border_color: Some("#d8b4fe".to_string()),
            "Custom ink"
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
| `variant` | `String as PropType<BadgeVariant>` | `"default"` | — |
| `dot` | `Boolean` | `false` | — |
| `pulse` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |
| `mono` | `Boolean` | `false` | — |
| `uppercase` | `Boolean` | `false` | — |
| `pill` | `Boolean` | `true` | — |
| `color` | `String` | `undefined` | — |
| `bgColor` | `String` | `undefined` | — |
| `borderColor` | `String` | `undefined` | — |

### Rust

**Свойства** — `Badge`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `variant` | `BadgeVariant` | `BadgeVariant::Default` | — |
| `dot` | `bool` | `false` | Render the leading dot marker. |
| `size` | `BadgeSize` | `BadgeSize::Md` | — |
| `mono` | `bool` | `false` | Monospace ink (`data-mono`). |
| `uppercase` | `bool` | `false` | Uppercase ink (`data-uppercase`). |
| `pill` | `bool` | `true` | Pill radius (Vue default true; `false` emits `data-pill="false"`). |
| `color` | `Option<String>` | `None` | `--hk-badge-text` override. |
| `bg_color` | `Option<String>` | `None` | `--hk-badge-bg` override. |
| `border_color` | `Option<String>` | `None` | `--hk-badge-border` override. |
| `children` | `Element` | `(empty)` | The badge content (Vue: the default slot). |

<!-- api:end -->

## Доступность

- Бейдж — это `<span>`: он не несёт роли, не получает фокус и не принимает кликов, поэтому никогда не попадает в порядок Tab.
- Доступное содержимое — это текст, а не цвет варианта, никогда. Бейдж, который говорит «Success» только зелёной заливкой, объявляется как слово «Success» и ничего больше, поэтому смысл должен оставаться в тексте.
- Точка без текста отрисовывает пустой маркер, то есть декоративный; она ничего не объявляет, и это сделано намеренно. Если точка — единственный носитель состояния, поместите состояние в окружающий текст.
- `uppercase` — это только визуальное преобразование: текстовый узел сохраняет исходный регистр для вспомогательных технологий и при копировании.

## Связанные компоненты

- [Tag](./tag.md) — удаляемый чип с необязательной кнопкой закрытия.
- [HkCornerBadge](./corner-badge.md) — точка или счётчик, привязанные к углу другого элемента.
- [HkAvatar](./avatar.md) — круглый чип идентичности.
