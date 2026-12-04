---
title: StatusRow Строка состояния
icon: badge-check
component:
  layer: layer1
  group: data-display
  order: 100
  vue: HkStatusRow
  rust: StatusRow
---

# StatusRow Строка состояния

`HkStatusRow` — стандартная строка семейства «объект и его состояние»: полоса состояния толщиной 3px на левом крае, чип со значком, заголовок с необязательной строкой состояния под ним и необязательное завершающее действие. Одна анатомия обслуживает каждый список участников, сервисов или записей контрольного списка установки, поэтому список участников мастерa регистрации и панель сервисов рабочего стола читаются одинаково.

- `tone` — единственная ось состояния строки — `neutral`, `info`, `success`, `warning`, `error`. Хост отображает свои доменные состояния на тон; строка никогда его не угадывает.
- `absent` — тихий вариант: пунктирный край и пониженная непрозрачность для записи, которую ожидают, но её нет.
- Когда нужна только живость сервиса, это [HkStatusPill](./status-pill.md); строка — для случая, где нужны ещё имя, проза и, возможно, кнопка.

## Импорт

```tsx
import { HkStatusRow } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StatusRow, StatusRowTone
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## Тона

Пять тонов, по умолчанию `neutral`. Полоса состояния, граница и заливка чипа управляются селекторами из класса тона, поэтому три канала никогда не расходятся. Vue `HkStatusRow` валидирует тон ровно по этим пяти строкам; перечисление Rust отвергает всё остальное, а не приводит его.

```hikari tsx
import { HkStatusRow } from "@celestia-island/hikari";
import { HkIconChip } from "@celestia-island/hikari";
import { Server, CircleCheck, TriangleAlert, CircleAlert, CircleHelp } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px" };

export default () => (
  <div style={column}>
    <HkStatusRow tone="neutral" title="gateway" status="Not classified yet" v-slots={{ icon: () => <HkIconChip icon={CircleHelp} tone="muted" /> }} />
    <HkStatusRow tone="info" title="hub" status="Running 0.2.0" v-slots={{ icon: () => <HkIconChip icon={Server} tone="info" /> }} />
    <HkStatusRow tone="success" title="edge-1" status="Online" v-slots={{ icon: () => <HkIconChip icon={CircleCheck} tone="success" /> }} />
    <HkStatusRow tone="warning" title="edge-2" status="High round-trip latency" v-slots={{ icon: () => <HkIconChip icon={TriangleAlert} tone="warning" /> }} />
    <HkStatusRow tone="error" title="edge-3" status="Unreachable" v-slots={{ icon: () => <HkIconChip icon={CircleAlert} tone="error" /> }} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px",
        StatusRow {
            tone: StatusRowTone::Neutral,
            title: "gateway".to_string(),
            status: "Not classified yet".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::Help, tone: IconChipTone::Muted } }),
        }
        StatusRow {
            tone: StatusRowTone::Info,
            title: "hub".to_string(),
            status: "Running 0.2.0".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::Cog, tone: IconChipTone::Info } }),
        }
        StatusRow {
            tone: StatusRowTone::Success,
            title: "edge-1".to_string(),
            status: "Online".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::Check, tone: IconChipTone::Success } }),
        }
        StatusRow {
            tone: StatusRowTone::Warning,
            title: "edge-2".to_string(),
            status: "High round-trip latency".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::AlertTriangle, tone: IconChipTone::Warning } }),
        }
        StatusRow {
            tone: StatusRowTone::Error,
            title: "edge-3".to_string(),
            status: "Unreachable".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::Alert, tone: IconChipTone::Error } }),
        }
    }
}
```

## Тело, дополнительный слот и действие

`title` — строка заголовка, и она рендерится всегда; `status` — строка прозы под ним, и рендерится только когда она непустая (строка только из пробелов всё равно считается содержимым, ровно как truthy-проверка во Vue). Слот `extra` садится в тело после строки состояния, а слот `action` получает собственную завершающую рамку, которая появляется только когда для него действительно что-то передали.

Rust-зеркало принимает все три слота как свойства `Option<Element>`: Vue гейтит обёртку действия на то, что слот `action` выдаёт узел, зеркало гейтит её на присутствие свойства — тот же вопрос, заданный хосту.

```hikari tsx
import { HkStatusRow, HkIconChip, HkIconButton } from "@celestia-island/hikari";
import { Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px" };

export default () => (
  <div style={column}>
    <HkStatusRow
      tone="info"
      title="hub"
      status="Running 0.2.0 · 34 ms"
      v-slots={{
        icon: () => <HkIconChip icon={Server} tone="info" />,
        extra: () => <span>4 peers connected</span>,
        action: () => <HkIconButton icon="Copy" size={28} aria-label="Copy the hub address" />,
      }}
    />
    <HkStatusRow tone="neutral" title="edge-4" absent status="Never registered" />
    <HkStatusRow tone="success" title="station-7" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px",
        StatusRow {
            tone: StatusRowTone::Info,
            title: "hub".to_string(),
            status: "Running 0.2.0 · 34 ms".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::Cog, tone: IconChipTone::Info } }),
            extra: Some(rsx! { span { "4 peers connected" } }),
            action: Some(rsx! {
                IconButton { icon: Some(MdiIcon::ContentCopy), size: IconButtonSize::S28, aria_label: Some("Copy the hub address".to_string()) }
            }),
        }
        StatusRow {
            tone: StatusRowTone::Neutral,
            title: "edge-4".to_string(),
            status: "Never registered".to_string(),
            absent: true,
        }
        StatusRow {
            tone: StatusRowTone::Success,
            title: "station-7".to_string(),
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
| `tone` | `String as PropType<HkStatusRowTone>` | `"neutral"` | — |
| `title` | `String` | — | ✓ |
| `status` | `String` | `""` | — |
| `absent` | `Boolean` | `false` | — |

### Rust

**Свойства** — `StatusRow`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `tone` | `StatusRowTone` | `StatusRowTone::Neutral` | The state axis (Vue default `neutral`). |
| `title` | `String` | `""` | Heading line — the member / service name (Vue: required `title`). |
| `status` | `String` | `""` | Status line under the title (Vue default `""`). |
| `absent` | `bool` | `false` | Quiet variant: dashed edge + reduced opacity for absent rows. |
| `icon` | `Option<Element>` | `None` | The icon slot (the chip's content). |
| `extra` | `Option<Element>` | `None` | The extra slot, rendered inside the body after the status line. |
| `action` | `Option<Element>` | `None` | The action slot; its wrapper only renders when this is `Some`. |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |

<!-- api:end -->

## Доступность

- Строка — `div` без групповой роли: это визуальная карточка, и порядок чтения — порядок DOM — значок, заголовок, состояние, дополнительное, действие. Ничто в ней не объявляется заголовком, поэтому хост, перечисляющий много строк, должен поставить настоящий заголовок над списком.
- Чип со значком декоративен (`aria-hidden`), поэтому запись называет заголовок. Слот `action` — единственная фокусируемая часть строки по умолчанию — передай элемент управления с собственным доступным именем.
- Тон — только цвет: слова в `status` — это то, что читает пользователь скринридера, чтобы узнать состояние. Никогда не позволяй тону быть единственным носителем «failed» или «warning».
- `absent` — визуальное приглушение (пунктирный край, пониженная непрозрачность). Он не прячет строку от вспомогательных технологий, поэтому держи строку `status` честной в том, почему запись отсутствует.

## Связанные компоненты

- [HkStatusPill](./status-pill.md) — однострочное показание здоровья для одного сервиса.
- [HkIconChip](./icon-chip.md) — чип, монтируемый в ведущий слот этой строки.
- [HkIconButton](./icon-button.md) — обычное содержимое завершающего слота `action`.
