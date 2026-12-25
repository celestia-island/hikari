---
title: EmptyState
icon: inbox
component:
  layer: layer1
  group: feedback
  order: 80
  vue: HkEmptyState
  rust: EmptyState
---

# EmptyState

`HkEmptyState` is the "nothing here yet" panel: a glyph, an optional heading, a line of supporting copy and one action slot, laid out either as a bounded page card or as a region that stretches to fill its host. The same component also renders the loading variant of that panel.

- A list that adds its next item from inside the content wants an [HkAddTile](./add-tile.md): a dashed tile that shows where the new thing goes, rather than a whole panel explaining the absence.
- A region whose shape is already known is better filled by a [HkSkeleton](./skeleton.md) while it loads; the empty state is for when the load came back with nothing.
- A wait that owns the whole surface is an [HkLoadingVeil](./loading-veil.md), not an empty state set to `loading`.

## Import

```tsx
import { HkEmptyState } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // EmptyState, EmptyStateFit
use hikari_components::prelude::*; // rsx!, VNode
```

## Title, description and action

`title` and `description` are the two lines of copy; both are optional and an empty string renders nothing, so a host may pass through a value it did not compute. The action slot always sits under them in its own box — a [Button](./button.md), a link, a pair of buttons. In the Rust mirror the slot is the `action` element prop, and the box is rendered even when the slot is empty, exactly like Vue. An authored newline in `description` is kept as a line break (the panel's copy standard authors a dash clause join that way), so a host may pass multi-line support copy without it collapsing into one run.

```hikari tsx
import { HkEmptyState, HkButton } from "@celestia-island/hikari";

export default () => (
  <HkEmptyState
    title="No invoices yet"
    description="Invoices you issue will be listed here."
    v-slots={{ action: () => <HkButton variant="primary">Create the first invoice</HkButton> }}
  />
);
```

```hikari rust
rsx! {
    EmptyState {
        title: Some("No invoices yet".to_string()),
        description: Some("Invoices you issue will be listed here.".to_string()),
        action: Some(rsx! {
            Button { variant: ButtonVariant::Primary, "Create the first invoice" }
        }),
    }
}
```

## Fit and surface

`fit` chooses the frame: `page` (the default) is a bounded, centered card for the desktop reading surface, while `fill` stretches to the host container, which is what a table body or a tab pane wants. `overlay` is the third frame: absolutely positioned with `inset: 0` over the nearest positioned ancestor, it centers the state against a page or document root without the page preparing its own wrapper — the shell guarantees every sub-page's empty state lands centered this way. The layer is pointer-transparent so content beneath it keeps hit-testing, while the card subtree is lifted back to `pointer-events: auto` so an action-slot button still receives clicks; the inline gutter follows the family metric (24px floor, 56rem column cap, 12px on phones). `boxed` draws the component's own surface — background, border, blur — and is off by default because most hosts already bring one; a boxed empty state inside a card reads as a second nested placeholder layer. The overlay centers against the nearest positioned ancestor (a page root that is `position: absolute; inset: 0`, or `relative` with a definite box) and is bounded like the page variant (the full width minus the 12px gutter on phones, the desktop cap), so `boxed` + `overlay` paints a centered card; with no positioned ancestor it spans the viewport, so a host that forgets its positioned root centers over its chrome.

```hikari tsx
import { HkEmptyState } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const region: CSSProperties = {
  height: "220px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};
const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkEmptyState fit="fill" title="Nothing selected" description="Pick a row to see its details." />
    <div style={region}>
      <HkEmptyState fit="fill" title="No results" />
    </div>
    <HkEmptyState boxed title="No projects" description="Projects you create appear on this page." />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        EmptyState {
            fit: EmptyStateFit::Fill,
            title: Some("Nothing selected".to_string()),
            description: Some("Pick a row to see its details.".to_string()),
        }
        div { style: "height:220px;border:1px dashed #a1a1aa;border-radius:8px",
            EmptyState { fit: EmptyStateFit::Fill, title: Some("No results".to_string()) }
        }
        EmptyState {
            boxed: true,
            title: Some("No projects".to_string()),
            description: Some("Projects you create appear on this page.".to_string()),
        }
    }
}
```

## Icon and loading variant

The icon slot replaces the default 48px package glyph; in Vue it is an icon component or any renderable node passed through the slot, in Rust it is the `icon` element prop. With `loading` the panel drops the glyph, the copy and the action entirely and shows only a centered spinner, becoming a `status` region that is busy — the shape a host uses while it re-fetches the same list.

```hikari tsx
import { HkEmptyState, HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkEmptyState
      title="No connections"
      description="Connect a workspace to start syncing."
      v-slots={{ icon: () => <HkIcon name="Upload" size={48} /> }}
    />
    <HkEmptyState loading />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        EmptyState {
            title: Some("No connections".to_string()),
            description: Some("Connect a workspace to start syncing.".to_string()),
            icon: Some(rsx! { Icon { icon: MdiIcon::Upload, size: 48 } }),
        }
        EmptyState { loading: true }
    }
}
```

## Accessibility

- The loading variant is a `status` region with `aria-busy="true"` and a screen-reader-only line of text ("Loading"), because a live region with no text announces nothing when the spinner appears.
- Every other variant is plain content: the title is a paragraph, not a heading, so give the panel a heading of its own in the surrounding page if it needs to appear in that page's outline.
- The action slot is ordinary focusable content; keep exactly one primary action there so the panel reads as a single next step.
- The default glyph is decorative and carries no label — when the absence needs explaining, say it in `title` / `description` rather than in the icon.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |
| `description` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `fit` | `String as PropType<HkEmptyStateFit>` | `"page"` | — |
| `boxed` | `Boolean` | `false` | — |

### Rust

**Props** — `EmptyState`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | Heading text; absent (or empty) omits `p.hk-empty-title` — Vue's default is `undefined` and its template tests truthiness. |
| `description` | `Option<String>` | `None` | Supporting copy; same truthiness rule as `title`. |
| `icon` | `Option<Element>` | `None` | Icon slot content (wins over nothing else — see the header delta: Vue's `props.icon` component and its `icon` slot collapse into this one field). |
| `loading` | `bool` | `false` | Loading variant: only the centered spinner plus the screen-reader text. |
| `fit` | `EmptyStateFit` | `EmptyStateFit::Page` | `page` (default) or `fill`. |
| `boxed` | `bool` | `false` | Draw the component's own surface (Vue default false — most hosts bring their own surface). |
| `action` | `Option<Element>` | `None` | Action slot content, rendered inside `div.hk-empty-action` (non-loading only, even when empty). |

<!-- api:end -->

## Related components

- [HkSkeleton](./skeleton.md) — placeholder shapes for a region that is still loading.
- [HkSpinner](./spinner.md) — the busy indicator the loading variant is built on.
- [HkAddTile](./add-tile.md) — an in-content "add" affordance for lists.
- [HkLoadingVeil](./loading-veil.md) — the blocking overlay for a surface-wide wait.
- [Button](./button.md) — the usual occupant of the action slot.
- [HkAlert](./alert.md) — the message strip for a condition rather than an absence.
