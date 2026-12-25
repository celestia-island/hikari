---
title: Tabs
icon: panel-top
component:
  layer: layer2
  group: menus-tabs
  order: 10
  vue: HkTabs
  rust: SegmentedTabs
---

# Tabs

`HkTabs` is the library's one pill strip, and it works in two modes. `variant="pill"` (the default) is a tab strip: `tablist` / `tab` / `aria-selected` semantics, an optional panel below the strip, a sliding indicator and full arrow-key navigation in a single-choice strip. `variant="segmented"` is the same chrome used as a mutually exclusive option picker — `radiogroup` / `radio` / `aria-checked`, no panels, and the `block` extra that lets the strip fill its row.

- Reach for `pill` when the options are peers of one content area and exactly one area is on screen; reach for `segmented` when the choice is a form value (a filter, a unit, a density) and nothing is revealed below it.
- The Rust form, `SegmentedTabs`, mirrors the **segmented variant only** — it is a rendering subset, not a second implementation of the pill strip. The difference is the subject of the second section below.
- The deprecated Rust `Tabs` shares this page's name and is a different component altogether: see [Tabs (Rust)](./tabs-rust.md). A strip that folds into one row on narrow screens is [AdaptiveTabs](./adaptive-tabs.md).

## Import

```tsx
import { HkTabs, type TabItem, type TabsEndAction, type TabsTriggerAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SegmentedTabs, SegmentedTabOption
use hikari_components::prelude::*; // SegmentedTabsProps, rsx!, VNode
```

The Rust form is a plain function, `SegmentedTabs(SegmentedTabsProps { … })`; Vue's `tabs` array is `items` there (a `Vec<SegmentedTabOption>` of `key` / `label` / `attrs` / `disabled`) and `modelValue` is `active_key`. Inside `rsx!` every prop may be omitted: `active_key` defaults to `""` (which matches no option) and `aria_label` / `class` to the empty string.

## Options, selection and the two modes

An option is `{ key, label }` plus optional decoration: `icon` (a vnode before the label), `badge` (a count mark, described below), `disabled`, `span` (block strips only), `actions` (hover-revealed buttons attached to the option) and `contextMenu` (a right-click / long-press binding).

Keys must be unique and must not be `$indicator` or `$merged`. `HkTabs` keeps the first occurrence of a duplicate key and drops the rest, which keeps every index-derived feature — indicator, keyboard walk, merged runs — consistent with one option list.

Selection is controlled by `modelValue`: a press emits `update:modelValue` with the pressed key, and the component never changes the selection itself, so the host writes the value back. Re-pressing the already-active option emits nothing (unless that option carries `actions` — see "Attached actions"). `variant="pill"` renders the panels, `variant="segmented"` never does, whatever `renderPanels` says.

```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import { Layers, Code2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "420px" };
const mode = ref("pill");
const picking = ref("comfortable");
const views = [
  { key: "preview", label: "Preview", icon: <Layers size={16} /> },
  { key: "source", label: "Source", icon: <Code2 size={16} /> },
];
const densities = [
  { key: "compact", label: "Compact" },
  { key: "comfortable", label: "Comfortable" },
  { key: "spacious", label: "Spacious" },
];

export default () => {
  return (
    <div style={frame}>
      <HkTabs
        tabs={views}
        modelValue={mode.value}
        onUpdate:modelValue={(value: string) => { mode.value = value; }}
      >
        {{
          preview: () => <p>The preview panel.</p>,
          source: () => <pre>The source panel.</pre>,
        }}
      </HkTabs>
      <HkTabs
        variant="segmented"
        block
        ariaLabel="Row density"
        tabs={densities}
        modelValue={picking.value}
        onUpdate:modelValue={(value: string) => { picking.value = value; }}
      />
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:420px",
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "preview".to_string(), label: "Preview".to_string(), ..Default::default() },
                SegmentedTabOption { key: "source".to_string(), label: "Source".to_string(), ..Default::default() },
            ],
            active_key: "preview".to_string(),
        }
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "compact".to_string(), label: "Compact".to_string(), ..Default::default() },
                SegmentedTabOption { key: "comfortable".to_string(), label: "Comfortable".to_string(), ..Default::default() },
                SegmentedTabOption { key: "spacious".to_string(), label: "Spacious".to_string(), ..Default::default() },
            ],
            active_key: "comfortable".to_string(),
            aria_label: "Row density".to_string(),
        }
    }
}
```

The two forms above are **not** two renderings of the same thing. The Vue side draws the panel area (`renderPanels` is on by default) and the Rust side draws only the strip, so the first card's Rust preview shows a segment strip where the TSX preview shows a strip plus its panel.

## The Rust subset, and what it leaves to the host

`SegmentedTabs` emits exactly the DOM `HkTabs` renders in segmented mode **before its measurement pass**: root `.hk-tabs[data-variant="segmented"]` (plus the literal `data-tauri-drag-region="false"` the Vue render stamps), a `.hk-tabs-list[role="radiogroup"]` track, its sliding-indicator node (no `data-ready`, so the sheet keeps it transparent until a runtime measures it), and `role="radio"` triggers carrying `aria-checked`, `data-active`, `data-key` and the roving tabindex.

What it does **not** carry, on purpose:

- **no pill variant.** There is no Rust form of `tablist` / `tabpanel` semantics, of `renderPanels`, of the panel slots, or of the `mergeKeys` / `#merged` cell. A Rust page that needs a tab strip with panels builds the reveal itself, or uses the Vue component.
- **no strip-level controls.** `disabled` (the whole-strip flag), `block` (`data-block` / slot-unit distribution), `startAction` / `endAction`, `scrollable`, `scrollbar` and per-option `icon` / `badge` / `span` / `actions` / `contextMenu` have no counterpart. A disabled option is expressed per option (`SegmentedTabOption::disabled`), which the mirror does honour.
- **no keyboard.** The Vue strip owns arrow keys, Home and End because `role="radio"` buttons have no native behaviour; the static node ships none of that behaviour. The **tabindex contract** is mirrored, though: the active option carries no `tabindex` (it joins the page's Tab sequence) and every other trigger is `-1`, so the group is one Tab stop whose arrow keys are the host's to implement.

**Controlled selection IS carried.** Each trigger binds `on_change` — the seat of Vue's `update:modelValue`. Activating a navigable (non-disabled) option publishes its `key`, and the host owns `active_key`: write it back to move the selection. Re-pressing the active option publishes nothing (Vue suppresses a re-press emit unconditionally; this mirror matches — a same-value controlled write-back is harmless but pointless). Disabled options publish nothing, and with no handler bound the node renders exactly as before.

Passthrough attributes are the escape hatch for that last point: `SegmentedTabOption::attrs` writes `("name", "value")` pairs onto that trigger verbatim, **after** the mirror's own attributes, so a host's `data-pane`, `aria-controls` or `hx-*` hook can never be silently overwritten.

**[D]** One behavioural delta inside the tabindex contract: when `active_key` matches no **navigable** option (no match at all, or the matched one is disabled), Vue marks the first navigable trigger as the tab stop, and so does the mirror — the radiogroup never becomes keyboard-unreachable just because the selection is stale.

```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "320px" };
const base = [
  { key: "day", label: "Day" },
  { key: "week", label: "Week" },
  { key: "month", label: "Month", disabled: true },
];

export default () => (
  <div style={frame}>
    <HkTabs variant="segmented" block tabs={base} modelValue="week" ariaLabel="Range" />
    <HkTabs variant="segmented" block tabs={base} modelValue="stale-key" ariaLabel="Range, stale value" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "day".to_string(), label: "Day".to_string(), ..Default::default() },
                SegmentedTabOption { key: "week".to_string(), label: "Week".to_string(), ..Default::default() },
                SegmentedTabOption { key: "month".to_string(), label: "Month".to_string(), disabled: true, ..Default::default() },
            ],
            active_key: "week".to_string(),
            aria_label: "Range".to_string(),
        }
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "day".to_string(), label: "Day".to_string(), ..Default::default() },
                SegmentedTabOption { key: "week".to_string(), label: "Week".to_string(), ..Default::default() },
                SegmentedTabOption { key: "month".to_string(), label: "Month".to_string(), disabled: true, ..Default::default() },
            ],
            active_key: "stale-key".to_string(),
            aria_label: "Range, stale value".to_string(),
        }
    }
}
```

`block` is Vue-only: the TSX strip fills the 320px frame, while the Rust strip is content-sized inside the same frame. The stale-value second strip is identical in both forms — the fallback tab stop is the mirror's one piece of keyboard *state*, and it is written into the snapshot as an attribute.

## Badges, attached actions and end actions

`badge` hangs an `HkCornerBadge` on the trigger's label: `{ count, max?, placement?, variant?, offset?, label? }`. Zero stays visible — a tab count is presence information, not notification noise — and `placement` defaults to `right` (beside the label, vertically centred) rather than a corner overlay, because a tab is a button-group member. Give the mark a `label` ("3 changes"); without one the mark is `aria-hidden` decoration and the count is announced nowhere.

`actions` puts buttons beside a trigger: they are rendered as **siblings** of the trigger inside a `.hk-tabs-cell` wrapper (a button cannot nest a button), revealed on hover or focus-within, and never affect the selection. Each action needs a `key` and a `label`; a press calls its `onSelect`. On touch there is no hover, so pair them with the option's `contextMenu` binding — re-pressing the active option toggles its supplement open and shut, which is the tap path. Actions are ignored while their option is merged into the `#merged` cell.

`startAction` / `endAction` are protruding icon buttons at either inline end, outside the scroll viewport, revealed on hover or tap; a press emits `action` with `"start"` or `"end"`. Their default glyph is a plus, their label falls back to "Add tab".

```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const tabs = [
  { key: "inbox", label: "Inbox", badge: { count: 12, max: 9, label: "12 unread" } },
  { key: "starred", label: "Starred", badge: { count: 3, label: "3 starred" } },
  { key: "archive", label: "Archive" },
];

export default () => (
  <div style={frame}>
    <HkTabs
      tabs={tabs}
      modelValue="inbox"
      ariaLabel="Mailbox"
      endAction={{ label: "New mailbox" }}
      onAction={(side: "start" | "end") => { void side; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:480px",
        SegmentedTabs {
            items: vec![
                SegmentedTabOption { key: "inbox".to_string(), label: "Inbox".to_string(), ..Default::default() },
                SegmentedTabOption { key: "starred".to_string(), label: "Starred".to_string(), ..Default::default() },
                SegmentedTabOption { key: "archive".to_string(), label: "Archive".to_string(), ..Default::default() },
            ],
            active_key: "inbox".to_string(),
            aria_label: "Mailbox".to_string(),
        }
    }
}
```

The badge on both labelled triggers and the end action are Vue-only state (`HkCornerBadge`, `HkHoverRevealAction`); the Rust mirror has neither, so the same strip renders as three bare labels there.

## Panels, scrolling and the interaction surface

`pill` renders the active tab's panel in a `.hk-tabs-panels` area keyed on the active key: the outgoing panel cross-fades inside one grid cell while the container's height rides the incoming panel's natural size. The panel for an option is its **key-named slot** (`slots[tab.key]`), so `v-slots={{ preview: () => … }}` is the form that types. A `segmented` strip renders no panel at all, and the whole panel area drops out when the active key is merged.

The strip is wrapped in a horizontal scroller by default (`scrollable`): while the options fit they stay centred (or row-filling under `block`), and once the width runs short the strip carries the page bars' overflow behaviour — edge fades hint at hidden options, a swipe or wheel reaches them, and the active option is scrolled into view when the selection changes. `scrollbar` opts into the overlay scrollbar for host that want a drag affordance.

Keyboard navigation belongs to the track: Arrow Right / Arrow Down and Arrow Left / Arrow Up move the selection with wrap-around, Home and End jump to the first and last navigable option, disabled and merged-away options are skipped, and **selection follows focus**. Keys pressed inside a `#merged` cell's own interactive content are left alone. `ariaLabel` names the track (the tablist's or radiogroup's `aria-label`).

The example below is the interactive one: it keeps the selection in a `ref` and shows both panels, so switching tabs in the preview changes both the indicator and the panel area. The Rust form has no snapshot for it — a Rust example is declarative, and this strip is driven by the press.

```hikari tsx
import { HkTabs } from "@celestia-island/hikari";
import { Plus } from "lucide-vue-next";
import { ref, shallowRef, type ComponentPublicInstance } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "440px" };
const active = ref("inbox");
const tabRef = shallowRef<ComponentPublicInstance | null>(null);

const tabs = [
  {
    key: "inbox",
    label: "Inbox",
    badge: { count: 4, label: "4 unread" },
    actions: [
      {
        key: "mark",
        icon: <Plus size={14} />,
        label: "Mark as read",
        onSelect: () => { active.value = "archive"; },
      },
    ],
  },
  { key: "archive", label: "Archive" },
];

export default () => (
  <div style={frame}>
    <HkTabs
      ref={tabRef}
      tabs={tabs}
      modelValue={active.value}
      onUpdate:modelValue={(value: string) => { active.value = value; }}
      ariaLabel="Mailbox"
    >
      {{
        inbox: () => <p>Four unread messages.</p>,
        archive: () => <p>Archived this month: 128.</p>,
      }}
    </HkTabs>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `modelValue` | `String` | — | ✓ |
| `tabs` | `Array as PropType<TabItem[]>` | — | ✓ |
| `variant` | <code>String as PropType&lt;"pill" &#124; "segmented"&gt;</code> | `"pill"` | — |
| `block` | `Boolean` | `false` | — |
| `actionLane` | <code>String as PropType&lt;"collapse" &#124; "reserve"&gt;</code> | `"collapse"` | — |
| `disabled` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `renderPanels` | `Boolean` | `true` | — |
| `scrollable` | `Boolean` | `true` | — |
| `scrollbar` | `Boolean` | `false` | — |
| `startAction` | <code>Object as PropType&lt;TabsEndAction &#124; null&gt;</code> | `null` | — |
| `endAction` | <code>Object as PropType&lt;TabsEndAction &#124; null&gt;</code> | `null` | — |
| `mergeKeys` | `Array as PropType<string[]>` | `undefined` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:modelValue` | `string` |
| `action` | <code>"start" &#124; "end"</code> |

### Rust

**Props** — `SegmentedTabs`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `Vec<SegmentedTabOption>` | `[]` | The options, in display order. |
| `active_key` | `String` | `""` | The `key` of the active option. |
| `aria_label` | `String` | `"".to_string()` | Accessible name for the radiogroup (mirrors HkTabs `ariaLabel`). |
| `on_change` | `Option<EventHandler<String>>` | `None` | Fired when the user activates a navigable (non-disabled) option (Vue: `update:modelValue`, payload = the option's `key`). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accessibility

- The two modes announce different things on purpose. `pill` is a `tablist` whose triggers are `tab`s with `aria-selected`, and the panel below is a `tabpanel`; `segmented` is a `radiogroup` whose triggers are `radio`s with `aria-checked`. Both tracks take their accessible name from `ariaLabel` — an unnamed radiogroup inside a named popover is exactly what the label exists to prevent, so pass one whenever the strip stands alone.
- The track carries a roving tabindex: the active option is the group's single Tab stop and the others are `-1`, reachable with the arrow keys. When the selection matches no navigable option the first navigable one takes the stop instead, so the group is never keyboard-unreachable. A disabled option is `aria-disabled` and `disabled` (skipped by the Tab order and by arrow navigation), and a whole-strip `disabled` puts every trigger in that state.
- The sliding indicator is decoration: the selection is already stated by `aria-selected` / `aria-checked`, so nothing depends on seeing the pill move. The `data-ready` fade only stops a pop-in on mount.
- A `badge` without `label` renders `aria-hidden`, so the count is announced nowhere. Pass `label` ("4 unread") to keep the count in the accessible name; a trigger slot (`trigger-<key>`) replaces the icon and badge entirely, so it must carry its own accessible name.
- Attached `actions` are real buttons with `aria-label` and a native `title`, but they are only revealed on hover or focus-within; on touch the reachable path is the option's `contextMenu` binding or a re-press of the active option.
- `SegmentedTabs` ships the same roles, names and tabindex contract but no behaviour: focus moves with the page's Tab key only, and the arrow keys it advertises in `role="radio"` semantics are the host's to implement.

## Related components

- [Tabs (Rust)](./tabs-rust.md) — the deprecated Rust `Tabs` / `TabPane`: same name, a different component, no Vue counterpart.
- [AdaptiveTabs](./adaptive-tabs.md) — a tab bar that folds overflowing options into one menu row instead of scrolling them.
- [PillToggleGroup](./pill-toggle-group.md) — the same pill chrome for a multi-choice toggle rather than one selection.
- [MenuPanel](./menu-panel.md) — the menu list container, when the strip's options open menus rather than panels.
