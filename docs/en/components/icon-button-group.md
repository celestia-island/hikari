---
title: IconButtonGroup
icon: columns-3
component:
  layer: layer1
  group: buttons
  order: 30
  vue: HkIconButtonGroup
  rust: IconButtonGroup
---

# IconButtonGroup

`HkIconButtonGroup` is the icon-only member of the button-group family: a row of icon buttons that form ONE control. It has three modes that decide what the group means — `buttons`, an action strip; `single`, a radio group; `multiple`, a toggle set — and three visual treatments that are independent of the meaning: `track` (the default), `plain` and `slider`.

- Independent actions that merely share a row are separate [HkIconButton](./icon-button.md)s, each with its own frame and spacing. A group is a selector, or a toolbar whose commands belong together.
- For a text version of the same strip see the tabs family; this component is the same grammar without captions.

## Import

```tsx
import { HkIconButtonGroup, type HkIconButtonGroupOption } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // IconButtonGroup, IconButtonGroupMode, …
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon, HkIconButtonGroupOption
```

## Action strip

In the default `buttons` mode the group holds no selection: every press fires `select` with the option's `key`. Each item takes its tooltip from its `label`, and that label is also the accessible name of the icon-only button — which is why it is required.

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

## Single selection

With `mode="single"` the group is a radio group: one active key, `v-model` carries it, and pressing the already active item does nothing. The `slider` variant puts a sliding thumb behind the active item; it exists only in this mode.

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

## Multiple selection

With `mode="multiple"` every item toggles independently and `v-model` is the array of active keys; each item publishes `aria-pressed`. Here two of the three are active.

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

## Treatments, sizes and disabled items

`track` is the framed inset strip, `plain` drops the frame and lets each item tint its own active state, `slider` adds the thumb. The three sizes — `sm`, `md` (the default), `lg` — are one step taller than the icon button's. A single option can be `disabled` while its neighbours stay live; the group's own `disabled` prop locks every item.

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

## Interaction

`update:modelValue` reports the next value — a string in `single` mode, an array in `multiple` mode — and `select` fires right after it with the key that was pressed. The group is controlled: the host owns the value. The example switches the view; the Rust mirror is controlled in the same way (`value` / `values` plus `on_value_change`), so it has no separate snapshot here.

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

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `options` | `asPropType<HkIconButtonGroupOption[]>(Array)` | — | ✓ |
| `modelValue` | <code>[String, Array] as PropType&lt;string &#124; string[] &#124; null&gt;</code> | `null` | — |
| `mode` | <code>String as PropType&lt;"buttons" &#124; "single" &#124; "multiple"&gt;</code> | `"buttons"` | — |
| `variant` | <code>String as PropType&lt;"track" &#124; "plain" &#124; "slider"&gt;</code> | `"track"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `disabled` | `Boolean` | `false` | — |
| `tooltipPlacement` | `String as PropType<TooltipPlacement>` | `"top"` | — |
| `tooltipDelay` | `Number` | `300` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:modelValue` | <code>string &#124; string[]</code> |
| `select` | `string` |

### Rust

**Props** — `IconButtonGroup`

| Prop | Type | Default | Description |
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

## Accessibility

- Every option needs a `label`: it is the accessible name of an icon-only button and the default text of its tooltip. An empty `tooltip` on an option suppresses the tooltip, never the name.
- `single` mode publishes `role="radiogroup"` and `aria-checked` on the items; `multiple` publishes `aria-pressed`.
- All items are tabbable in every mode — the keyboard reaches each one, but the group does not implement a roving tabindex.

## Related components

- [HkIconButton](./icon-button.md) — the single icon button the group is built of.
- [Button](./button.md) — the text button of the same family.
- [HkFab](./fab.md) — a floating button whose speed dial is a vertical strip of labelled actions.
