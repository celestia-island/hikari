---
title: FilterBar
icon: list-filter
component:
  layer: layer2
  group: tables-lists
  order: 110
  vue: HkFilterBar
  rust: FilterBar
---

# FilterBar

`HkFilterBar` is the standard filter strip for list and table pages, in its two standardized shapes: `inline` is the bare row — one surface, an aligned field row in the default slot, and a trailing actions column carrying the active-filter count and the Reset verb; `popover` is the collapsed form — one trigger button (icon + label + count) anchoring the same fields plus an Apply/Reset footer. The bar owns the chrome, the count and the two verbs; **the fields are yours.**

- Filters that *are* the page's main interaction (a dense ledger) go `inline`; filters that merely narrow a page go `popover`, the default posture — a filter band should not permanently occupy the page.
- Two neighbours take the opposite stance: [FilterTrigger](./filter-trigger.md) puts the same panel behind a header icon button, and [SearchTrigger](./search-trigger.md) does it for a keyword. Use this bar when the fields are always visible or one row deep; use the trigger when the page should show only a marked affordance.
- The condition rows this bar's panel would hold inside a narrower surface are [FilterPanel](./filter-panel.md); a single facet's multi-select opening from a chip is [FilterChip](./filter-chip.md).

## Import

```tsx
import { HkFilterBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FilterBar, FilterBarMode
use hikari_components::prelude::*; // FilterBarProps, rsx!, VNode, EventHandler, MouseEvent
```

The Rust form is `FilterBar(FilterBarProps { … })`; `mode` is `FilterBarMode::{Inline, Popover}`, `label` is an `Option<String>` whose `None` falls back to the localized "Filters", and the fields are the `children` slot. Inside `rsx!` everything may be omitted; the default mode is `Inline` and the footer defaults to on.

## Inline: one row, a count and a Reset verb

The inline shape renders `role="search"` with `aria-label` from `label`, a `.hk-filter-bar-fields` cell holding your controls, and a `.hk-filter-bar-actions` column. The count chip (a `sm`, primary badge) renders **only while something is active**; the Reset button is ghost/small and **disabled at zero** rather than hidden — the affordance stays exactly where it was. Reset emits `reset` and does not change any state itself: your fields decide what clearing means.

```hikari tsx
import { HkFilterBar, HkSelect, HkInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "560px" };
const region = ref("eu");
const owner = ref("");

export default () => {
  const active = Number(region.value !== "all") + Number(owner.value !== "");
  return (
    <div style={frame}>
      <HkFilterBar
        label="Ledger filters"
        activeCount={active}
        onReset={() => { region.value = "all"; owner.value = ""; }}
      >
        <HkSelect
          label="Region"
          modelValue={region.value}
          onUpdate:modelValue={(value: string) => { region.value = value; }}
          options={[
            { value: "all", label: "All regions" },
            { value: "eu", label: "EU" },
            { value: "us", label: "US" },
          ]}
        />
        <HkInput
          label="Owner"
          placeholder="Owner"
          modelValue={owner.value}
          onUpdate:modelValue={(value: string) => { owner.value = value; }}
        />
      </HkFilterBar>
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "width:560px",
        FilterBar {
            label: Some("Ledger filters".to_string()),
            active_count: 1,
            children: rsx! {
                Input {
                    model_value: "eu".to_string(),
                    label: Some("Region".to_string()),
                    disabled: true,
                }
                Input {
                    model_value: String::new(),
                    placeholder: Some("Owner".to_string()),
                    label: Some("Owner".to_string()),
                    disabled: true,
                }
            }
        }
    }
}
```

The two fields above are inert stand-ins — this page is about the bar's chrome, and the Rust card is a static snapshot. They paint the frame the TSX card starts in: one region chosen (EU), an empty owner and the active counter at 1. Swap in the real field components for a live bar.

## Popover: the collapsed shape and its footer

The collapsed form wraps a secondary/small button labelled by `label` (with the filter glyph and the count chip inside), opening a `.hk-filter-bar-panel` that holds the fields and, while `showFooter` stays on, an Apply/Reset footer. The Apply verb closes the panel **and then** emits `apply` — that order is deliberate (`open = false`, then `emit("apply")`), so a host that refetches on `apply` is already past the close; Reset inside the footer emits the same `reset` as the inline shape. Keep the footer off only when the fields commit live on their own.

The popover's own open state is Vue's (it starts closed and Vue's `update:modelValue` drives it); the Rust form takes `open` as a controlled prop with `on_open_change` out. **A snapshot cannot open a popover**, so the Rust example below passes `open: true` to render the open frame statically — that is the state, not an interaction.

```hikari tsx
import { HkFilterBar, HkSelect } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const tier = ref("all");

export default () => (
  <div style={frame}>
    <HkFilterBar
      mode="popover"
      label="Filters"
      activeCount={tier.value === "all" ? 0 : 1}
      onApply={() => { void tier.value; }}
      onReset={() => { tier.value = "all"; }}
    >
      <HkSelect
        label="Tier"
        modelValue={tier.value}
        onUpdate:modelValue={(value: string) => { tier.value = value; }}
        options={[
          { value: "all", label: "All tiers" },
          { value: "pro", label: "Pro" },
          { value: "free", label: "Free" },
        ]}
      />
    </HkFilterBar>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px;display:grid;gap:16px",
        FilterBar {
            mode: FilterBarMode::Popover,
            label: Some("Filters".to_string()),
            children: rsx! {
                Input {
                    model_value: "All tiers".to_string(),
                    label: Some("Tier".to_string()),
                    disabled: true,
                }
            }
        }
        FilterBar {
            mode: FilterBarMode::Popover,
            label: Some("Filters".to_string()),
            active_count: 1,
            open: true,
            children: rsx! {
                Input {
                    model_value: "Pro".to_string(),
                    label: Some("Tier".to_string()),
                    disabled: true,
                }
            }
        }
    }
}
```

The first Rust bar is the collapsed frame (`aria-expanded="false"`, no panel in the DOM); the second is the open one — panel, fields and footer. The TSX card starts collapsed: press the trigger to see the same open frame, and Apply to close it. There is no way to write "open" as a TSX prop, because Vue owns that ref.

**[D]** On Vue, the trigger's count chip and the panel share the trigger's own popover; on Rust there is no popover runtime at all — the panel is absolutely positioned against the bar's own `position: relative` root via `filter_popup_layer_style`, so a `placement` on the Rust bar takes a `PopoverPlacement` and positions the layer inline, without measurement, flipping or viewport clamping. Vue's `placement` reaches the real popper. Same place on screen for a bottom-start panel, different machinery — anchoring inside a scrolling or clipping ancestor may differ.

## Disabled, the count contract and the verb order

`disabled` reaches three places: the reset verb (always), the Apply verb in the footer, and the popover trigger. It never disables your fields — those are your controls, and the bar cannot know what "disabled" means for them. The count is a **number you provide** (`activeCount`); the bar does not inspect the fields, so a bar that shows `3` is telling you three conditions are live, and it is your job to keep that honest.

The count rule is shared across the whole filter family: [FilterTrigger](./filter-trigger.md) turns a non-zero count into a corner dot instead, [FilterPanel](./filter-panel.md) counts non-empty condition values, and [FilterChip](./filter-chip.md) counts a selection. Pick one counting rule per page so the marks agree.

```hikari tsx
import { HkFilterBar, HkInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };

export default () => (
  <div style={frame}>
    <HkFilterBar label="Filters" activeCount={0} disabled onReset={() => {}} onApply={() => {}}>
      <HkInput label="Owner" placeholder="Owner" modelValue="" onUpdate:modelValue={() => {}} />
    </HkFilterBar>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:520px;display:grid;gap:16px",
        FilterBar {
            label: Some("Filters".to_string()),
            active_count: 0,
            disabled: true,
            children: rsx! {
                input { placeholder: "Owner" }
            }
        }
        FilterBar {
            mode: FilterBarMode::Popover,
            label: Some("Filters".to_string()),
            active_count: 0,
            disabled: true,
            open: true,
            children: rsx! {
                input { placeholder: "Owner" }
            }
        }
    }
}
```

At zero active filters the inline Reset is disabled (not gone), the count chip is not rendered at all, and the popover trigger carries `disabled`; the open Rust bar shows the same trigger state with the footer's two verbs disabled. `class` on the Rust bar is appended to the root; the Vue side takes a plain fallthrough class.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `mode` | <code>String as PropType&lt;"inline" &#124; "popover"&gt;</code> | `"inline"` | — |
| `activeCount` | `Number` | `0` | — |
| `label` | `String` | `undefined` | — |
| `showFooter` | `Boolean` | `true` | — |
| `disabled` | `Boolean` | `false` | — |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom-start"` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `apply` | — |
| `reset` | — |

### Rust

**Props** — `FilterBar`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `mode` | `FilterBarMode` | `FilterBarMode::Inline` | Which standardized shape renders (Vue default `"inline"`). |
| `active_count` | `u32` | `0` | How many filters are currently active (drives the count badge). |
| `label` | `Option<String>` | `None` | Accessible name / trigger text (Vue default: the localized "Filters"). |
| `show_footer` | `bool` | `true` | popover mode: render the Apply/Reset footer. |
| `disabled` | `bool` | `false` | — |
| `placement` | `PopoverPlacement` | `PopoverPlacement::BottomStart` | Layer placement against the trigger (Vue default `"bottom-start"`). |
| `open` | `bool` | `false` | popover mode: the panel's visibility (Vue: the local `open` ref). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: the local `open` writes). |
| `on_apply` | `Option<EventHandler<()>>` | `None` | The Apply verb in the footer (Vue: the `apply` emit). |
| `on_reset` | `Option<EventHandler<()>>` | `None` | The reset verb (inline actions column / popover footer; Vue: `reset`). |
| `children` | `Element` | `(empty)` | The consumer's own field controls (Vue: the default slot). |

<!-- api:end -->

## Accessibility

- The inline shape is a **search landmark**: `role="search"` named by `label`. Pass a label that says what is being filtered ("Ledger filters"), not a generic "Filters", so the landmark list is navigable.
- The popover trigger is a real button labelled with `label`, and it carries `aria-haspopup="dialog"` and a live `aria-expanded`, so the disclosure state is always stated. In the Rust form the same attributes ride the button; there is no `aria-controls` on either side (the panel has no stable id) — give the panel a labelled heading if it needs one.
- The count chip is text (`2`) inside the trigger or the actions column; it has no label of its own, so say "2 filters active" in the button's `label` if the digit alone is ambiguous.
- The Reset verb is `disabled` at zero rather than hidden — a control that appears and disappears is harder to find than one that greys out. Keep that behaviour if you hand-roll the actions column.
- The Apply/Reset footer belongs to the popover shape only; the inline shape has no footer, so a live-committing inline bar needs no extra verb.
- Fields inside the bar are yours: label them (`ariaLabel` on the library inputs), and keep the DOM order of the fields the reading order you want.

## Related components

- [FilterTrigger](./filter-trigger.md) — the same panel behind a header icon button, with a corner dot instead of a count.
- [FilterPanel](./filter-panel.md) — the condition rows an inline bar can hold in its fields slot.
- [FilterChip](./filter-chip.md) — a single facet's chip trigger, for a facet strip beside the bar.
- [SearchTrigger](./search-trigger.md) — the keyword twin of the trigger, for pages that also search.
- [Table](./table.md) — the roster the bar narrows.
