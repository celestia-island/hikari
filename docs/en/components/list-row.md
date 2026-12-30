---
title: ListRow
icon: list-ordered
component:
  layer: layer2
  group: tables-lists
  order: 40
  vue: HkListRow
  rust: ListRow
---

# ListRow

`HkListRow` is one entry of a card list: an optional tone-tinted icon chip, a main column (title, subtitle and a free-form default slot), and a trailing column pinned to the inline end for badges, switches or buttons. The row is a `role="listitem"` by default and only becomes a control when you ask it to — `clickable` adds the whole-row drill-through (cursor, hover wash, focus ring, tab stop, Enter and Space). The anatomy — bordered surface, rows at one inset a hairline apart, never a raw `ul` / `ol` — is the console family's "card rows" standard, and it was copy-pasted across ten views before it became a component.

- The band that stacks these rows and owns the list surface, the hairline dividers and the empty state is [CardList](./card-list.md). This page covers the row alone.
- Reach for a row when each entry is a record read top to bottom: a server, a theme, a saved query. When the data is tabular — several comparable columns per record — the list is a table instead.
- Rows ship with two kinds of row-level controls: the `trailing` slot (always visible, part of the record's own content) and the `actions` lane (name-labelled icon buttons that stay hidden until engaged). The `trailing` slot is where the row keeps its resting controls; `actions` is where the row's option menu lives.
- An `actions` array of one is the same "row actions" idea as [RowActions](./row-actions.md), which is the standalone trigger-plus-popup component the rest of the library uses. The two are different components with different markup; which one to use is the subject of the last section.

## Import

```tsx
import { HkListRow, type HkListRowAction, type HkListRowActionsMode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ListRow, card_list_icon_tone, StatTone
use hikari_components::prelude::*; // ListRowProps, rsx!, VNode, MdiIcon, EventHandler, MouseEvent
```

The Rust form is a plain function, `ListRow(ListRowProps { … })`; inside `rsx!` the element form is `ListRow { … }` and every prop may be omitted. The component has no stylesheet of its own: its rules live in the card list's sheet, which the Rust registry already carries under `card-list`.

## Anatomy: icon, main column and trailing

The row is a flex line of up to three cells. `icon` (Vue: any icon component) renders inside the standard `HkIconChip`, and `iconTone` picks its tint from the stat-card palette — `primary` by default, plus `success`, `warning`, `error`, `info` and `muted`. The main column follows: `title` and `subtitle` each get their own line and both ellipsize rather than widening the row, and the default slot renders under them as the row's free-form body. The trailing cell is the `trailing` slot, pushed to the inline end and rendered only when the slot carries something.

Leaving `icon` out drops the chip cell entirely, so the main column starts at the row's own inset. Vue types `icon` as a component and mounts it at the chip's own glyph size; the Rust mirror takes a typed `MdiIcon` and renders the same chip, so the two forms produce identical boxes with different glyph plumbing.

```hikari tsx
import { HkCardList, HkListRow } from "@celestia-island/hikari";
import { Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        icon={Server}
        iconTone="primary"
        title="api-prod-01"
        subtitle="198.51.100.11 · Running"
      />
      <HkListRow
        icon={Server}
        iconTone="error"
        title="api-prod-02"
        subtitle="198.51.100.12 · Unreachable"
      />
      <HkListRow title="No chip on this row" subtitle="The main column starts at the row's inset." />
    </HkCardList>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:460px",
        CardList {
            has_rows: true,
            ListRow {
                icon: Some(MdiIcon::CubeOutline),
                icon_tone: StatTone::Primary,
                title: Some("api-prod-01".to_string()),
                subtitle: Some("198.51.100.11 · Running".to_string()),
            }
            ListRow {
                icon: Some(MdiIcon::CubeOutline),
                icon_tone: StatTone::Error,
                title: Some("api-prod-02".to_string()),
                subtitle: Some("198.51.100.12 · Unreachable".to_string()),
            }
            ListRow {
                title: Some("No chip on this row".to_string()),
                subtitle: Some("The main column starts at the row's inset.".to_string()),
            }
        }
    }
}
```

A row's free-form body is the default slot (Vue `slots.default`, Rust `children`), rendered after the subtitle inside the main column. It is the place for a progress bar, a tag row, a paragraph — anything that is still part of the record's identity rather than of its trailing controls, which is why the slot is inside the main column and not beside it.

## Drill-through and the click that stops at the edge

`clickable` turns the whole row into a press target. It sets the pointer cursor and hover wash, gives the row `tabindex="0"`, and makes Enter and Space emit `click` with the originating event — the same event a pointer press emits. Without `clickable` the row is inert: no tab stop, no handler, no cursor change.

Two guards come with that. Presses inside the `trailing` column and inside the `actions` lane stop at their wrapper, so a switch toggled in the trailing cell or a delete button in the action lane never also selects the row — the 2026-11-13 field report was a per-row delete that also opened the row. The keyboard synthesises an ordinary bubbling `click` on the focused button, so the guard lives on the containers and covers both paths.

**[D]** The guard is also why the keyboard walk differs between the two forms. Vue checks `e.target !== e.currentTarget` in the row's keydown handler and leaves keys that bubble up from focusable children alone; the Rust mirror has no event target, so its keydown handler reads the key and acts — the bubbling guard is spelled through Vue's extra check rather than through the mirror.

```hikari tsx
import { HkBadge, HkCardList, HkListRow, HkSwitch } from "@celestia-island/hikari";
import { Server } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };
const archived = ref(false);
const opened = ref("nothing yet");

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        clickable
        icon={Server}
        title="api-prod-01"
        subtitle="Press the row to drill through."
        v-slots={{ trailing: () => <HkBadge variant="success">Running</HkBadge> }}
        onClick={() => { opened.value = "api-prod-01"; }}
      />
      <HkListRow
        clickable
        icon={Server}
        title="api-prod-02"
        subtitle="The switch here owns its press."
        v-slots={{
          trailing: () => <HkSwitch modelValue={archived.value} onUpdate:modelValue={(v: boolean) => { archived.value = v; }} />,
        }}
        onClick={() => { opened.value = "api-prod-02"; }}
      />
    </HkCardList>
    <p>Last opened: {opened.value} · archived: {String(archived.value)}</p>
  </div>
);
```

```hikari rust
let switches = EventHandler::new(|_value: bool| {});

rsx! {
    div { style: "width:460px",
        CardList {
            has_rows: true,
            ListRow {
                clickable: true,
                icon: Some(MdiIcon::CubeOutline),
                icon_tone: StatTone::Primary,
                title: Some("api-prod-01".to_string()),
                subtitle: Some("Press the row to drill through.".to_string()),
                trailing: Some(rsx! {
                    Badge { variant: BadgeVariant::Success, "Running" }
                }),
            }
            ListRow {
                clickable: true,
                icon: Some(MdiIcon::CubeOutline),
                title: Some("api-prod-02".to_string()),
                subtitle: Some("The switch here owns its press.".to_string()),
                trailing: Some(rsx! {
                    Switch { checked: false, on_change: Some(switches.clone()) }
                }),
            }
        }
    }
}
```

The Rust `ListRow` takes the `click` emit as `onclick`; the mirror clones it twice, once into the pointer handler and once into the keydown handler, so the two call sites share one handler value and neither arm can outlive it. The Vue form below is the interactive one: the first row updates the tally when pressed and the second one's switch toggles without touching it, which is the stop-propagation contract seen live.

## The action lane: overlay, persistent, and the touch menu

`actions` is the row's option-control array: `{ name, icon?, danger?, disabled?, onSelect }`. `name` is required, because it is the button's only identity — the tooltip's text on pointer devices and the menu row's label on touch, where a tooltip never fires.

`actionsMode` picks the layout. `overlay` (the default) parks the array out of the flow: it costs the row no width, stays hidden, and temporarily covers the trailing content while engaged — hover or keyboard focus on pointer devices, a tap on touch. `persistent` gives the array the last column and keeps it visible. `role="toolbar"` and `actionsLabel` name the lane for the former layout.

The lane also has a second face, chosen by the device rather than by a prop. On a touch-first viewport the row renders one `⋯` trigger instead of the per-action buttons; that trigger carries `aria-haspopup="menu"` and `aria-expanded`, opens a popup menu whose rows are the action names, and only the chosen action's `onSelect` runs. `actionsMenuLabel` names that trigger and the menu's title, falling back to `actionsLabel`.

The lane is Vue-only. The Rust `ListRow` has no `actions`, no `actionsMode` and no touch trigger — a Rust row's controls are the ones the host puts in `trailing`.

```hikari tsx
import { HkCardList, HkListRow, type HkListRowAction } from "@celestia-island/hikari";
import { KeyRound, Server, Trash2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };
const log = ref<string[]>([]);

const record = (name: string): HkListRowAction[] => [
  { name: "Rotate key", icon: KeyRound, onSelect: () => { log.value = [`${name}: rotate`, ...log.value]; } },
  { name: "Delete", icon: Trash2, danger: true, onSelect: () => { log.value = [`${name}: delete`, ...log.value]; } },
];

export default () => (
  <div style={frame}>
    <HkCardList>
      <HkListRow
        clickable
        icon={Server}
        title="api-prod-01"
        subtitle="Overlay lane — hover or focus the row."
        actions={record("api-prod-01")}
        actionsLabel="Record actions"
        actionsMenuLabel="Record actions"
      />
      <HkListRow
        icon={Server}
        title="api-prod-02"
        subtitle="Persistent lane — the array owns the last column."
        actions={record("api-prod-02")}
        actionsMode="persistent"
        actionsLabel="Record actions"
      />
    </HkCardList>
    <p>Log: {log.value.length ? log.value.join(" · ") : "nothing selected yet"}</p>
  </div>
);
```

No event carries a lane press, so the row still has exactly one emit — `click` — and the lane never produces it: each action's own `onSelect` is the report, exactly like the per-action callbacks of [Tabs](./tabs.md)'s attached `actions`.

## Row actions inside a row, and RowActions beside it

Two components now offer "a `⋯` on a row", and they are not interchangeable:

- **The lane** (this component's `actions`) is a property of a list row. It is a toolbar of named icon buttons on pointer devices and a single menu trigger on touch, it lives inside the row's own last column, and it is fed by the `HkListRowAction` array.
- **`HkRowActions`** is a standalone ghost icon button with an optional `HkMenu` popup, `open` / `select` emits, a `size` step and a localized default label. It is the general row-control affordance for tables and any other container that is not a card list. See [RowActions](./row-actions.md).

A card list that wants the plain `⋯`-plus-menu affordance can put an `HkRowActions` in `trailing` instead of using the lane; a table row uses `HkRowActions` and has no lane at all.
<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `iconTone` | `String as PropType<StatTone>` | `"primary"` | — |
| `title` | `String` | `undefined` | — |
| `subtitle` | `String` | `undefined` | — |
| `value` | `String` | `undefined` | — |
| `chevron` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `clickable` | `Boolean` | `false` | — |
| `actions` | `Array as PropType<HkListRowAction[]>` | `undefined` | — |
| `actionsMode` | `String as PropType<HkListRowActionsMode>` | `"overlay"` | — |
| `actionsLabel` | `String` | `undefined` | — |
| `actionsMenuLabel` | `String` | `undefined` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `click` | <code>MouseEvent &#124; KeyboardEvent</code> |

### Rust

**Props** — `ListRow`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `icon` | `Option<MdiIcon>` | `None` | The leading glyph (Vue: an icon component through `HkIconChip`). |
| `icon_tone` | `StatTone` | `StatTone::Muted` | — |
| `title` | `Option<String>` | `None` | — |
| `subtitle` | `Option<String>` | `None` | — |
| `value` | `Option<String>` | `None` | Right-aligned state text before the trailing slot ("On", "Auto"). |
| `chevron` | `bool` | `false` | Decorative navigation chevron after the trailing slot (aria-hidden). |
| `disabled` | `bool` | `false` | Whole-row disabled: aria-disabled, no tab stop, no click. |
| `clickable` | `bool` | `false` | Whole-row click (drill-through). |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `trailing` | `Option<Element>` | `None` | The trailing slot: badges, switches, actions. |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## Value, chevron and disabled rows

`value` adds a right-aligned state column between the main column and the trailing slot — "On", "Auto", a count — styled to ellipsize so a long value never pushes the trailing control out of the row. `chevron` appends a decorative `ChevronRight` after the trailing slot (aria-hidden): it marks a drill-in row without adding a label.

`disabled` marks the whole row inert: it renders `aria-disabled="true"`, drops the tab stop and the clickable hover contract, and a clickable row stops emitting `click` on pointer press and on Enter or Space. Trailing content keeps its own stopPropagation guard, so a switch or button the host leaves enabled still owns its presses.

The Rust mirror carries the same three fields (`value: Option<String>`, `chevron: bool`, `disabled: bool`) and renders the same `hk-list-row-value`, `hk-list-row-chevron` and `hk-list-row-disabled` markup, with the disabled row dropping its tabindex, click and keydown handlers.

## Accessibility

- The row is `role="listitem"`; `CardList` supplies the `role="list"` around it, and the two belong together — a list item outside a list is announced as nothing in particular.
- `clickable` is what makes the row reachable: it adds `tabindex="0"` and an Enter / Space handler, so the row is one Tab stop and behaves like a button without claiming the role. A `clickable` row inside a container that already navigates (a link-wrapped tile) would put two activations on one stop.
- The icon chip is `aria-hidden`, so an icon-only row has no accessible text at all. Give such a row a title or a subtitle, or make its default slot carry the text the chip is standing in for.
- **[D]** The chip's default tint differs: Vue's `iconTone` defaults to `primary`, while the Rust `icon_tone` field carries no `#[default]` of its own and therefore falls back to `StatTone`'s default, `muted`. A Rust row that should lead with a primary chip has to pass `icon_tone: StatTone::Primary` explicitly; leaving it out renders a grey chip where the Vue row shows a tinted one.
- `name` on each action is the button's accessible name (`aria-label`) and not decoration: an action with no `name` renders an unnamed button. `actionsLabel` names the toolbar, so the lane arrives as "Record actions, toolbar" rather than as a run of loose buttons.
- On touch the lane collapses to one trigger carrying `aria-haspopup="menu"` and `aria-expanded`, so the open state is announced; the menu's own rows carry the same names the pointer lane shows as tooltips.
- The click guard is semantic, not cosmetic: without it a row-level delete would also drill through, and a keyboard user would get both actions from one Enter.

## Related components

- [CardList](./card-list.md) — the surface that stacks rows, draws the hairlines and renders the empty state.
- [RowActions](./row-actions.md) — the standalone `⋯` trigger and its menu, for rows that are not card-list entries.
- [Badge](./badge.md) — the usual content of a trailing cell.
- [Switch](./switch.md) — the trailing control that proves the click guard: it toggles without opening the row.
- [IconChip](./icon-chip.md) — the chip the leading icon renders through, with its tone palette.
