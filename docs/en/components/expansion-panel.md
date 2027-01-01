---
title: ExpansionPanel
icon: chevrons-down-up
component:
  layer: layer2
  group: menus-tabs
  order: 100
  vue: HkExpansionPanel
  rust: ExpansionPanel
---

# ExpansionPanel

`HkExpansionPanel` is a collapsible section: one full-width header row — title, optional subtitle, optional trailing actions, chevron — as a single button with `aria-expanded`, above a body that animates open with the `grid-template-rows: 0fr → 1fr` technique. That technique is the reason the body can hold anything without being measured: it collapses smoothly at any content height, never clips mid-animation, and never dead-ends the way a `max-height` guess does.

- Use it for a group of settings or details a user opens on demand inside an otherwise long column. A titled section with a card body is `HkSectionCard`; a tab strip that swaps panes is `HkAdaptiveTabs`.
- The action slot is where "edit this group" lives: it renders in the header's trailing area before the chevron and swallows its own clicks, so an inline action never toggles the panel.
- The body stays mounted when the panel is closed — the stylesheet collapses it to a zero-height grid track and hides it from hit-testing and focus — so the snapshots below show the closed state as a real panel, not as an empty shell.

## Import

```tsx
import { HkExpansionPanel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ExpansionPanel
use hikari_components::prelude::*; // ExpansionPanelProps, rsx!, VNode, EventHandler
```

The Rust form is a plain function, `ExpansionPanel(ExpansionPanelProps { … })`, and the struct is in the prelude. Every field has a default, so inside `rsx!` every prop may be omitted. The mapping to Vue is direct except for three renames: `modelValue` is `open`, the `#title` / `#subtitle` slots are `title_slot` / `subtitle_slot` (`Some(rsx! { … })`), the `#action` slot is `action`, and the default slot is `children`.

The mirror is **controlled only** — `open` plus `on_open_change` — because the Rust framework has no per-instance component state, so Vue's uncontrolled `defaultOpen` seed has no counterpart there. The two event emits of the Vue form (`update:modelValue`, then `toggle`) fold into the single `on_open_change` callback, which fires with the value the panel *would* take (`!open`), not the value it has. The fold itself is **native** (W289): the Rust form renders `<details class="hk-expansion-panel" [open] [data-open] [data-disabled]>` with the header on a `<summary class="hk-expansion-panel-header">`, so a static `render_to_html()` embed — the docs pages included — folds without a runtime, keyboard included. The summary's own `onclick` rides alongside the native toggle and never stops it: a runtime host still receives `on_open_change(!open)` and re-renders its controlled frame (which re-syncs `open` / `data-open` / `aria-expanded`), while a static embed drops the handler and lets the browser fold.

## The header: title, subtitle and action

`title` is a plain string and the caller resolves i18n; `subtitle` is the optional second line under it (a count, a state, a unit — "9 colors"). Both have slot overrides (`#title` / `#subtitle` in Vue, `title_slot` / `subtitle_slot` in Rust), and a slot wins over the prop.

The `#action` slot sits between the text and the chevron. Its wrapper stops click propagation, so a button placed there presses without folding the panel — in Vue with `stopPropagation` on the wrapper's own `onClick`, in Rust with the same call in the wrapper's `onclick`. The chevron is `aria-hidden` and rotates 180° while the panel is open; the rotation is visual only because `aria-expanded` on the header already carries the state.

```hikari tsx
import { HkButton, HkExpansionPanel } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "320px" };

export default {
  setup() {
    const expanded = ref(false);

    return () => (
      <div style={column}>
        <HkExpansionPanel
          title="Display"
          subtitle="9 colors"
          modelValue={expanded.value}
          onUpdate:modelValue={(open: boolean) => {
            expanded.value = open;
          }}
          v-slots={{
            action: () => (
              <span onClick={(event: Event) => event.stopPropagation()}>
                <HkButton variant="ghost" size="sm">
                  Reset
                </HkButton>
              </span>
            ),
          }}
        >
          <p style={{ margin: "0" }}>Brightness, contrast and the accent color live here.</p>
        </HkExpansionPanel>
      </div>
    );
  },
};
```

```hikari rust
let on_open_change = EventHandler::new(|_next: bool| {});

rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        ExpansionPanel {
            title: "Display".to_string(),
            subtitle: Some("9 colors".to_string()),
            open: false,
            on_open_change: Some(on_open_change.clone()),
            action: Some(rsx! {
                button { "Reset" }
            }),
            p { style: "margin:0", "Brightness, contrast and the accent color live here." }
        }
    }
}
```

The Rust snapshot stops at the closed state: the header renders, the chevron sits in its resting rotation, and the body is in the DOM at a zero-height track. The snapshot never executes a *handler* — but because the fold is native `<details>`, pressing the summary in the browser does open it (the body rides the same `0fr → 1fr` track via the sheet's `details[open]` rule). The open state is still rendered as its own example (the next section) so a static reader sees both frames.

## Controlled open: the two states

In Vue the open state has two sources. Pass `modelValue` and the panel watches it: every value change copies it into the panel's own internal open flag, which is what the header renders. Omit `modelValue` and the panel is uncontrolled instead — `defaultOpen` seeds the internal open flag once and the header flips it afterwards.

What a press does is the same in both modes and has one step worth knowing: the header toggles the internal open flag first and then emits `update:modelValue` and `toggle` with the new value. A host that binds `v-model` (or the two props here) puts the flag back in agreement as the binding writes `modelValue`; a host that listens to the events but never writes `modelValue` still gets a panel that visibly opens, because nothing inside the component stops the internal open flag from moving. A host that passes a *constant* `modelValue` never writes it back, so the internal open flag moves while the prop stays put. The watcher only runs on a value change, which means the visible state can drift away from the prop you think you are controlling. Bind the value, not a literal, once the panel must follow the host.

In Rust there is one source — `open` — and no internal flag at all. A host that ignores `on_open_change` gets a panel that never moves, which is why the mirror is the honest shape for "the state lives in the host".

```hikari tsx
import { HkExpansionPanel } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "320px" };

export default {
  setup() {
    const controlled = ref(true);

    return () => (
      <div style={column}>
        <HkExpansionPanel
          title="Controlled, open"
          modelValue={controlled.value}
          onUpdate:modelValue={(open: boolean) => {
            controlled.value = open;
          }}
        >
          <p style={{ margin: "0" }}>The host owns this flag.</p>
        </HkExpansionPanel>
        <HkExpansionPanel title="Uncontrolled, starts open" defaultOpen>
          <p style={{ margin: "0" }}>The panel owns this flag.</p>
        </HkExpansionPanel>
        <HkExpansionPanel title="Uncontrolled, starts closed">
          <p style={{ margin: "0" }}>Pressing the header folds it open.</p>
        </HkExpansionPanel>
      </div>
    );
  },
};
```

```hikari rust
let on_open_change = EventHandler::new(|_next: bool| {});

rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        ExpansionPanel {
            title: "Controlled, open".to_string(),
            open: true,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0", "The host owns this flag." }
        }
        ExpansionPanel {
            title: "Controlled, open — same shape".to_string(),
            open: true,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0", "The mirror has no uncontrolled seed to demonstrate." }
        }
        ExpansionPanel {
            title: "Controlled, closed".to_string(),
            open: false,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0", "Pressing the header asks the host to open it." }
        }
    }
}
```

The Vue block deliberately shows all three shapes and the Rust block deliberately does not: `defaultOpen` and "the panel owns the flag" are states the mirror does not have, so the second Rust panel repeats the controlled-open shape with a different title instead of pretending to be an uncontrolled panel.

## Body padding, and why it is not on the clip

The body's inset lives on an inner wrapper (`hk-expansion-panel-content-inner`), not on the element the grid track clips. That is not cosmetic: a padded grid item cannot collapse to zero, so its vertical padding would survive the `0fr` track as a residual band under the header of every closed panel — the "weird padding below the collapsed card" that this structure fixes. Inline padding matches the header's (12px), so body text aligns with the title, and the clip itself stays padding-free.

The closed body also flips `visibility: hidden` once the closing animation ends, which is what keeps a collapsed panel from leaking focus stops and pointer hits into content nobody can see. Under `prefers-reduced-motion: reduce` the chevron, the body and the content drop their transitions entirely, so the panel opens and closes instantly rather than animating.

`disabled` dims the whole panel to 55%, writes `data-disabled`, and puts `aria-disabled` plus the native `disabled` on the header — the body keeps whatever state it is in, and the press is ignored before it can emit anything.

```hikari tsx
import { HkExpansionPanel } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "320px" };
const hint: CSSProperties = { margin: "0", color: "#5b6472" };

export default {
  setup() {
    const open = ref(false);

    return () => (
      <div style={column}>
        <HkExpansionPanel title="Prose body" subtitle="padding belongs to the panel" modelValue={open.value} onUpdate:modelValue={(next: boolean) => { open.value = next; }}>
          <p style={hint}>Paragraphs, forms and tables all sit on the panel's own inset, so no consumer has to hand-pad a body.</p>
        </HkExpansionPanel>
        <HkExpansionPanel title="Advanced" modelValue={true} disabled>
          <p style={hint}>Disabled panels keep their state and cannot be folded.</p>
        </HkExpansionPanel>
      </div>
    );
  },
};
```

```hikari rust
let on_open_change = EventHandler::new(|_next: bool| {});

rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        ExpansionPanel {
            title: "Prose body".to_string(),
            subtitle: Some("padding belongs to the panel".to_string()),
            open: true,
            on_open_change: Some(on_open_change.clone()),
            p { style: "margin:0;color:#5b6472", "Paragraphs, forms and tables all sit on the panel's own inset, so no consumer has to hand-pad a body." }
        }
        ExpansionPanel {
            title: "Advanced".to_string(),
            open: true,
            disabled: true,
            p { style: "margin:0;color:#5b6472", "Disabled panels keep their state and cannot be folded." }
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `undefined` | — |
| `defaultOpen` | `Boolean` | `false` | — |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:modelValue` | `boolean` |
| `toggle` | `boolean` |

### Rust

**Props** — `ExpansionPanel`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`; the uncontrolled seed is the host's job — see the header delta). |
| `title` | `String` | `""` | Header title (plain string; callers resolve i18n themselves, like Vue). |
| `subtitle` | `Option<String>` | `None` | Optional secondary header line. |
| `disabled` | `bool` | `false` | Disable the toggle (body stays in its current state). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the NEXT open state on a header press (Vue emits `update:modelValue` then `toggle`; the mirror folds both into one). |
| `title_slot` | `Option<Element>` | `None` | Title slot (wins over the `title` string, like Vue's slot precedence). |
| `subtitle_slot` | `Option<Element>` | `None` | Subtitle slot (wins over the `subtitle` string). |
| `action` | `Option<Element>` | `None` | Trailing action row; its clicks never toggle the panel. |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## Accessibility

- The whole header row is one `<button type="button">`, so the title, the subtitle and any action slot are pressed as a unit: Enter or Space on the row toggles the panel, and the row's accessible name is its text content — title first, subtitle second.
- `aria-expanded` is on the header and follows the state in both forms (`"true"` / `"false"`); the chevron is `aria-hidden`, so the rotation is decoration and the state is announced once, from the attribute. In Rust the header is a native `<summary>`, so the browser *also* announces the open state from the `<details>` element's own semantics; a static embed does not re-sync the `aria-expanded` attribute on a user fold (the native disclosure announcement is the authoritative one), while a runtime host re-renders and re-syncs it.
- The body stays in the DOM when closed and is hidden by CSS alone (`grid-template-rows: 0fr` and `visibility: hidden`, on the clip and on an inner wrapper). It is not `display: none` and it is not removed, so the content may sit anywhere between "skipped" and "announced" depending on how the reading mode walks hidden-but-present boxes. Treat a closed panel as visually hidden, not as absent: do not rely on the fold to keep a body out of the accessibility tree.
- `disabled` writes both `aria-disabled="true"` and the native `disabled` on the header button, which also takes the header out of the Tab order — a disabled panel is unreachable rather than an error the user can try to trigger. In Rust there is no `disabled` attribute for `<summary>`: the mirror writes `aria-disabled="true"`, `data-disabled` on the wrapper, takes the header out of the Tab order with `tabindex="-1"` (a `summary` that cannot be focused cannot be folded with Enter / Space — `pointer-events: none` alone never stopped the keyboard), and the sheet keeps pointer presses off it too.
- The action slot's wrapper stops click propagation but adds no role: an interactive control inside it must be its own real button (as in `HkButton`), or it will be unnamed for assistive technology and unreachable by keyboard.
- The Rust mirror emits the same paint markers — `data-open` / `data-disabled` on the wrapper, `aria-expanded` and the disabled attributes on the header — because the two render the same stylesheet; the difference is that the flag comes from the host and that the element is a native `<details>/<summary>` rather than a `<div>/<button>`.

## Related components

- [MenuSection](./menu-section.md) — a captioned run of rows, for grouping inside a menu rather than folding a body open.
- [MenuActionItem](./menu-action-item.md) — the menu rows a panel body often contains.
- [AdaptiveTabs](./adaptive-tabs.md) — the tab strip that swaps panes instead of stacking collapsible ones.
- `HkSectionCard` — a titled section with a card body, when nothing folds.
- `HkTabs` — the strip `HkAdaptiveTabs` collapses on narrow viewports.
