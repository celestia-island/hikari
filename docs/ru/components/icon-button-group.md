---
title: IconButtonGroup Группа кнопок со значками
icon: columns-3
component:
  layer: layer1
  group: buttons
  order: 30
  vue: HkIconButtonGroup
  rust: IconButtonGroup
---

# IconButtonGroup Группа кнопок со значками

`HkIconButtonGroup` — это член семейства групп кнопок, работающий только со значками: строка кнопок со значками, образующих ОДИН элемент управления. У неё три режима, которые определяют смысл группы — `buttons` (полоса действий); `single` (группа радио); `multiple` (набор переключателей) — и три визуальных обработки, независимых от смысла: `track` (по умолчанию), `plain` и `slider`.

- Независимые действия, которые лишь делят строку, — это отдельные [HkIconButton](./icon-button.md), каждая со своей рамкой и отступами. Группа — это селектор или панель инструментов, чьи команды связаны между собой.
- Текстовую версию той же полосы см. в семействе вкладок; этот компонент — та же грамматика без подписей.

## Импорт

```tsx
import { HkIconButtonGroup, type HkIconButtonGroupOption } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // IconButtonGroup, IconButtonGroupMode, …
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon, HkIconButtonGroupOption
```

## Полоса действий

В режиме по умолчанию `buttons` группа не держит выделения: каждое нажатие испускает `select` с `key` опции. Каждый элемент берёт подсказку из своего `label`, и эта подпись также служит доступным именем кнопки со значком — поэтому она обязательна.

```hikari tsx
import { HkIcon, HkIconButtonGroup, type HkIconButtonGroupOption } from "@celestia-island/hikari";

const actions: HkIconButtonGroupOption[] = [
  { key: "copy", label: "Copy", icon: <HkIcon name="Copy" size={20} /> },
  { key: "rename", label: "Rename", icon: <HkIcon name="Pencil" size={20} /> },
  { key: "star", label: "Favourite", icon: <HkIcon name="Star" size={20} /> },
];

export default () => <HkIconButtonGroup options={actions} aria-label="File actions" />;
```

```hikari rust
rsx! {
    IconButtonGroup {
        aria_label: Some("File actions".to_string()),
        options: vec![
            HkIconButtonGroupOption::new("copy", MdiIcon::ContentCopy, "Copy"),
            HkIconButtonGroupOption::new("rename", MdiIcon::Pencil, "Rename"),
            HkIconButtonGroupOption::new("star", MdiIcon::Star, "Favourite"),
        ],
    }
}
```

## Одиночный выбор

С `mode="single"` группа — это группа радио: один активный ключ, его несёт `v-model`, а нажатие на уже активный элемент ничего не делает. Вариант `slider` ставит позади активного элемента скользящий бегунок; он существует только в этом режиме.

```hikari tsx
import { HkIcon, HkIconButtonGroup, type HkIconButtonGroupOption } from "@celestia-island/hikari";

const views: HkIconButtonGroupOption[] = [
  { key: "table", label: "Table", icon: <HkIcon name="Table" size={20} /> },
  { key: "board", label: "Board", icon: <HkIcon name="Kanban" size={20} /> },
  { key: "timeline", label: "Timeline", icon: <HkIcon name="LayoutDashboard" size={20} /> },
];

export default () => (
  <HkIconButtonGroup options={views} mode="single" variant="slider" modelValue="table" aria-label="View" />
);
```

```hikari rust
rsx! {
    IconButtonGroup {
        aria_label: Some("View".to_string()),
        mode: IconButtonGroupMode::Single,
        variant: IconButtonGroupVariant::Slider,
        value: Some("table".to_string()),
        options: vec![
            HkIconButtonGroupOption::new("table", MdiIcon::Table, "Table"),
            HkIconButtonGroupOption::new("board", MdiIcon::ViewDashboard, "Board"),
            HkIconButtonGroupOption::new("timeline", MdiIcon::ViewColumn, "Timeline"),
        ],
    }
}
```

## Множественный выбор

С `mode="multiple"` каждый элемент переключается независимо, а `v-model` — это массив активных ключей; каждый элемент публикует `aria-pressed`. Здесь активны два из трёх.

```hikari tsx
import { HkIcon, HkIconButtonGroup, type HkIconButtonGroupOption } from "@celestia-island/hikari";

const marks: HkIconButtonGroupOption[] = [
  { key: "star", label: "Favourite", icon: <HkIcon name="Star" size={20} /> },
  { key: "watch", label: "Watch", icon: <HkIcon name="Bell" size={20} /> },
  { key: "tag", label: "Label", icon: <HkIcon name="Tag" size={20} /> },
];

export default () => (
  <HkIconButtonGroup options={marks} mode="multiple" modelValue={["star", "watch"]} aria-label="Marks" />
);
```

```hikari rust
rsx! {
    IconButtonGroup {
        aria_label: Some("Marks".to_string()),
        mode: IconButtonGroupMode::Multiple,
        values: vec!["star".to_string(), "watch".to_string()],
        options: vec![
            HkIconButtonGroupOption::new("star", MdiIcon::Star, "Favourite"),
            HkIconButtonGroupOption::new("watch", MdiIcon::Bell, "Watch"),
            HkIconButtonGroupOption::new("tag", MdiIcon::Tag, "Label"),
        ],
    }
}
```

## Обработки, размеры и отключённые элементы

`track` — окаймлённая врезная полоса, `plain` убирает рамку и позволяет каждому элементу окрашивать собственное активное состояние, `slider` добавляет бегунок. Три размера — `sm`, `md` (по умолчанию), `lg` — на одну ступень выше кнопки со значком. Одна опция может быть `disabled`, пока соседние живые; собственное свойство группы `disabled` блокирует каждый элемент.

```hikari tsx
import { HkIcon, HkIconButtonGroup, type HkIconButtonGroupOption } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "flex", flexDirection: "column", gap: "16px", alignItems: "flex-start" };
const views: HkIconButtonGroupOption[] = [
  { key: "table", label: "Table", icon: <HkIcon name="Table" size={20} /> },
  { key: "board", label: "Board", icon: <HkIcon name="Kanban" size={20} /> },
  {
    key: "timeline",
    label: "Timeline",
    icon: <HkIcon name="LayoutDashboard" size={20} />,
    disabled: true,
  },
];

export default () => (
  <div style={column}>
    <HkIconButtonGroup options={views} mode="single" variant="plain" modelValue="table" aria-label="View, plain" />
    <HkIconButtonGroup options={views} mode="single" variant="track" modelValue="board" aria-label="View, track" />
    <HkIconButtonGroup options={views} mode="single" variant="track" size="lg" modelValue="table" aria-label="View, large" />
    <HkIconButtonGroup options={views} mode="single" disabled aria-label="View, locked" />
  </div>
);
```

```hikari rust
let views = || {
    vec![
        HkIconButtonGroupOption::new("table", MdiIcon::Table, "Table"),
        HkIconButtonGroupOption::new("board", MdiIcon::ViewDashboard, "Board"),
        HkIconButtonGroupOption {
            key: "timeline".to_string(),
            icon: MdiIcon::ViewColumn,
            label: "Timeline".to_string(),
            tooltip: None,
            disabled: true,
        },
    ]
};
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;align-items:flex-start",
        IconButtonGroup {
            aria_label: Some("View, plain".to_string()),
            mode: IconButtonGroupMode::Single,
            variant: IconButtonGroupVariant::Plain,
            value: Some("table".to_string()),
            options: views(),
        }
        IconButtonGroup {
            aria_label: Some("View, track".to_string()),
            mode: IconButtonGroupMode::Single,
            value: Some("board".to_string()),
            options: views(),
        }
        IconButtonGroup {
            aria_label: Some("View, large".to_string()),
            mode: IconButtonGroupMode::Single,
            size: IconButtonGroupSize::Lg,
            value: Some("table".to_string()),
            options: views(),
        }
        IconButtonGroup {
            aria_label: Some("View, locked".to_string()),
            mode: IconButtonGroupMode::Single,
            disabled: true,
            options: views(),
        }
    }
}
```

## Взаимодействие

`update:modelValue` сообщает следующее значение — строку в режиме `single`, массив в режиме `multiple` — а `select` срабатывает сразу после него с ключом, который нажали. Группа управляемая: значением владеет хост. Пример переключает вид; Rust-зеркало управляется так же (`value` / `values` плюс `on_value_change`), поэтому отдельного снимка здесь у него нет.

```hikari tsx
import { ref } from "vue";
import { HkIcon, HkIconButtonGroup, type HkIconButtonGroupOption } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const views: HkIconButtonGroupOption[] = [
  { key: "table", label: "Table", icon: <HkIcon name="Table" size={20} /> },
  { key: "board", label: "Board", icon: <HkIcon name="Kanban" size={20} /> },
  { key: "timeline", label: "Timeline", icon: <HkIcon name="LayoutDashboard" size={20} /> },
];
const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center" };

export default () => {
  const view = ref("table");
  return (
    <div style={row}>
      <HkIconButtonGroup
        options={views}
        mode="single"
        variant="slider"
        modelValue={view.value}
        onUpdate:modelValue={(value) => {
          view.value = String(value);
        }}
        aria-label="View"
      />
      <span>Current view: {view.value}</span>
    </div>
  );
};
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `options` | `asPropType<HkIconButtonGroupOption[]>(Array)` | — | ✓ |
| `modelValue` | <code>[String, Array] as PropType&lt;string &#124; string[] &#124; null&gt;</code> | `null` | — |
| `mode` | <code>String as PropType&lt;"buttons" &#124; "single" &#124; "multiple"&gt;</code> | `"buttons"` | — |
| `variant` | <code>String as PropType&lt;"track" &#124; "plain" &#124; "slider"&gt;</code> | `"track"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `disabled` | `Boolean` | `false` | — |
| `tooltipPlacement` | `String as PropType<TooltipPlacement>` | `"top"` | — |
| `tooltipDelay` | `Number` | `300` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | <code>string &#124; string[]</code> |
| `select` | `string` |

### Rust

**Свойства** — `IconButtonGroup`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `options` | `Vec<HkIconButtonGroupOption>` | `[]` | The items, in render order. |
| `value` | `Option<String>` | `None` | The active key — read in `single` mode only (`None` = nothing active). |
| `values` | `Vec<String>` | `[]` | The active keys — read in `multiple` mode only (empty = nothing active). |
| `mode` | `IconButtonGroupMode` | `IconButtonGroupMode::Buttons` | The semantic mode (radiogroup / toggle set / plain action strip). |
| `variant` | `IconButtonGroupVariant` | `IconButtonGroupVariant::Track` | The visual treatment, orthogonal to `mode`. |
| `size` | `IconButtonGroupSize` | `IconButtonGroupSize::Md` | The size step (also picks the glyph size). |
| `disabled` | `bool` | `false` | Kill the whole group: every item renders disabled and no click fires (Vue: `disabled`). |
| `tooltip_placement` | `TooltipPlacement` | `TooltipPlacement::Top` | Where the per-item tooltip is anchored (Vue: `tooltipPlacement`). |
| `tooltip_delay` | `u32` | `TOOLTIP_DEFAULT_DELAY_MS (300)` | Milliseconds before the tooltip appears (Vue: `tooltipDelay`, 300 — the same default the mirrored `Tooltip` carries). |
| `aria_label` | `Option<String>` | `None` | The group's accessible name. |
| `class` | `String` | `""` | Extra class appended to the root class list (Vue: class fallthrough). |
| `on_select` | `Option<EventHandler<String>>` | `None` | An item was activated (or toggled). |
| `on_value_change` | `Option<EventHandler<IconButtonGroupValue>>` | `None` | The v-model ring: fires BEFORE `on_select`, with the value Vue's `update:modelValue` would carry for this mode. |

<!-- api:end -->

## Доступность

- Каждой опции нужен `label`: это доступное имя кнопки со значком и текст её подсказки по умолчанию. Пустой `tooltip` у опции подавляет подсказку, но никогда не имя.
- Режим `single` публикует `role="radiogroup"` и `aria-checked` на элементах; `multiple` публикует `aria-pressed`.
- Все элементы доступны табуляцией в любом режиме — клавиатура добирается до каждого, но группа не реализует перемещающийся tabindex (roving tabindex).

## Связанные компоненты

- [HkIconButton](./icon-button.md) — одиночная кнопка со значком, из которой строится группа.
- [Button](./button.md) — текстовая кнопка того же семейства.
- [HkFab](./fab.md) — плавающая кнопка, чей speed dial — вертикальная полоса подписанных действий.
