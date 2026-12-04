---
title: IconChip Значок-чип
icon: square-round-corner
component:
  layer: layer1
  group: data-display
  order: 70
  vue: HkIconChip
  rust: IconChip
---

# IconChip Значок-чип

`HkIconChip` — это стандартный чип с ведущим значком: небольшой скруглённый квадрат, окрашенный 12-процентным оттенком тонального цвета, с тем же тоном в качестве «чернил» глифа. Это анатомия, которую раньше копипастили как встроенные стили по строкам ростеров, заголовкам карточек и полосам статистики — теперь один компонент, одна палитра. Чип по контракту чисто декоративен: его корень — `aria-hidden="true"`, поэтому смысл глифа должен нести текст рядом с ним.

- Тональная палитра — та же, что у карточки статистики (`primary` / `info` / `success` / `warning` / `error` / `muted`), поэтому чип внутри карточки статистики всегда совпадает с собственным цветом здоровья той карточки.
- Когда глиф *и есть* действие, элемент управления — это [HkIconButton](./icon-button.md); чип никогда не получает фокус и никогда не испускает событие.
- Глиф, которому нужно собственное доступное имя, принадлежит подписанному элементу управления, а не чипу: чип намеренно пропускается вспомогательными технологиями.

## Импорт

```tsx
import { HkIconChip } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // IconChip, IconChipTone, IconChipSize
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## Тона

Шесть тонов, по умолчанию `primary`. Тон ведёт оба канала сразу: фон — 12-процентный отмыв тонального цвета, а глиф окрашен в тот же цвет, поэтому чип никогда не читается как серый блок с цветной меткой. Свойство `icon` во Vue принимает компонент (экспорт lucide); свойство Rust — типизированный `MdiIcon`.

```hikari tsx
import { HkIconChip } from "@celestia-island/hikari";
import { Coins, Cpu, ShieldAlert, TriangleAlert, CircleCheck, CircleHelp } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkIconChip icon={Coins} />
    <HkIconChip icon={Cpu} tone="info" />
    <HkIconChip icon={CircleCheck} tone="success" />
    <HkIconChip icon={TriangleAlert} tone="warning" />
    <HkIconChip icon={ShieldAlert} tone="error" />
    <HkIconChip icon={CircleHelp} tone="muted" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        IconChip { icon: MdiIcon::Package }
        IconChip { icon: MdiIcon::Cog, tone: IconChipTone::Info }
        IconChip { icon: MdiIcon::Check, tone: IconChipTone::Success }
        IconChip { icon: MdiIcon::AlertTriangle, tone: IconChipTone::Warning }
        IconChip { icon: MdiIcon::Alert, tone: IconChipTone::Error }
        IconChip { icon: MdiIcon::Help, tone: IconChipTone::Muted }
    }
}
```

## Размеры

Два шага блока: `md` (по умолчанию) — квадрат 28px с глифом 15px, а `sm` — квадрат 24px с глифом 13px, тот шаг, что помещается внутрь плотной строки таблицы. Глиф масштабирует компонент, а не вызывающий код, поэтому оба шага остаются пропорциональными.

```hikari tsx
import { HkIconChip } from "@celestia-island/hikari";
import { Coins, Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkIconChip icon={Coins} size="md" />
    <HkIconChip icon={Coins} size="sm" />
    <HkIconChip icon={Server} size="sm" tone="info" />
    <span>Small chips sit on the same baseline as a dense row's text.</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        IconChip { icon: MdiIcon::Package, size: IconChipSize::Md }
        IconChip { icon: MdiIcon::Package, size: IconChipSize::Sm }
        IconChip { icon: MdiIcon::Table, size: IconChipSize::Sm, tone: IconChipTone::Info }
        span { "Small chips sit on the same baseline as a dense row's text." }
    }
}
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `icon` | `[Object, Function] as PropType<Component>` | — | ✓ |
| `tone` | `String as PropType<StatTone>` | `"primary"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |

### Rust

**Свойства** — `IconChip`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `icon` | `MdiIcon` | `MdiIcon::Help` | The glyph (Rust: a typed MDI icon — Vue passes a component). |
| `tone` | `IconChipTone` | `IconChipTone::Primary` | — |
| `size` | `IconChipSize` | `IconChipSize::Md` | — |

<!-- api:end -->

## Доступность

- Корень чипа несёт `aria-hidden="true"`, поэтому глиф никогда не попадает в дерево доступности как безымянное изображение. Текст рядом с ним — заголовок строки, подпись карточки — и называет вещь.
- Внутри чипа ничто не фокусируемо, и чип не испускает событий, поэтому он не добавляет точку в порядок Tab и никогда не отнимает клик у своей строки.
- Тон — только цветовой канал: он не кодирует текст для вспомогательных технологий. Когда состояние нужно объявить, клади слова в соседний текст, а не в «чернила» чипа.

## Связанные компоненты

- [HkIconButton](./icon-button.md) — кликабельный аналог, когда сам глиф и есть действие.
- [HkStatusRow](./status-row.md) — строка, которая монтирует чип в свой ведущий слот и оттеняет его собственным тоном строки.
- [HkStatusPill](./status-pill.md) — компактное показание здоровья, когда состоянию нужны точка и слова, а не значок.
