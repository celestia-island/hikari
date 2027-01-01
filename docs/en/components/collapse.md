---
title: Collapse
icon: fold-vertical
component:
  layer: layer2
  group: trees
  order: 40
  vue: HkCollapse
  rust: Collapse
---

# Collapse

`HkCollapse` in Vue and `Collapse` in Rust are one component with two halves: a disclosure that folds a block of host content away behind a clickable header. One call renders `div.hk-collapse` → a `div.hk-collapse-header` (a text chevron plus the content) → a `div.hk-collapse-content` whose `max-height` and `opacity` animate between `0` / `1000px` and `0` / `1`. Both halves take the same five-field surface (`expanded`, `duration`, `animated`, `class`, `onExpand` / `on_expand`) around the same child content, and both do the same two surprising things with it — the children are rendered twice, and the open flag is private. It is a legacy-parity mirror: it exists so a Rust page and a Vue page can draw the same fold, not so new surfaces should pick it.

- A disclosure a new surface should reach for is [HkExpansionPanel](./expansion-panel.md): a real button header with `aria-expanded`, a controlled or seeded open state, and a `grid-template-rows` animation that never clips.
- Folding a JSON payload is [HkJsonTree](./json-tree.md), which owns its own expand/collapse per row instead of handing you one folded block.
- A tree whose rows open individually is [TreeNode](./tree-node.md) — the same era's row-level disclosure, with its own arrow.


## Import

```tsx
import { HkCollapse } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Collapse, CollapseComponent
use hikari_components::prelude::*; // CollapseProps, rsx!, VNode, EventHandler
```

## The header, the chevron and the open flag

The header is a `div` whose inline style makes it look clickable (`cursor: pointer`, a flex row, an 8px gap) and whose press flips the internal open signal, then reports the **new** value through `onExpand` / `on_expand`. The chevron is the literal text `"›"` in `span.hk-collapse-arrow`, rotated `0deg` while closed and `90deg` while open, with the rotation taking its time from `duration`.

The open flag is private on both halves: `expanded` **seeds** it once (`use_signal(|| props.expanded)` in Rust, `ref(props.expanded)` in Vue) and nothing reads the prop back afterwards. A host can therefore set the initial state but cannot close a group from outside, cannot learn what the user did except through the callback, and cannot keep several groups in step. A parent that wants an accordion owns the state and does not use this component.

`animated: false` removes the transition strings but **not** the open/closed difference: the height and the opacity still switch, they just switch instantly.

```hikari tsx
import { HkCollapse } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkCollapse expanded>Deployment settings</HkCollapse>
    <HkCollapse>Worker pool</HkCollapse>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, "Deployment settings" }
        Collapse { "Worker pool" }
    }
}
```

Both groups are still frames: `expanded: true` seeds the open state, and no press runs in a snapshot.

## The children, twice

`children` — the default slot in Vue — is rendered in the header slot (`span.hk-collapse-header-content`) **and** in the body (`div.hk-collapse-inner`). With a single text child that reads acceptably by accident: the same words appear as the header title and again as the body. With any structured content the block is duplicated — two copies of every control, two of every heading, two sets of ids — and the header grows and shrinks with the body, so a closed group advertises its own body text as its title.

There is no separate header prop on either half, so a host cannot pass "a title here, a body there". The mirror keeps the shape deliberately: changing it would make `HkCollapse` a different component from `Collapse`, and parity is the point of this surface.

```hikari tsx
import { HkCollapse } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };
const rows: CSSProperties = { display: "grid", gap: "4px" };

export default () => (
  <div style={column}>
    <HkCollapse class="host-collapse" expanded>
      <div style={rows}>
        <span>Replicas</span>
        <span>3</span>
      </div>
    </HkCollapse>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse {
            expanded: true,
            class: "host-collapse".to_string(),
            div { style: "display:grid;gap:4px",
                span { "Replicas" }
                span { "3" }
            }
        }
    }
}
```

The card shows the duplication plainly: the two-row block appears once as the header and once as the body.

## Timing, the clamp and the two sheets

`max-height` is the animation channel and it is hard-coded at `1000px` when open, on both halves. Content taller than that is clipped, and content much shorter than that spends most of the transition invisible, because the height animates across the full `1000px` while the opacity ramp does the visible work. `duration` moves the height transition, the opacity transition and the chevron rotation together; there is no easing prop, both halves hard-code `ease-in-out`.
Since 2027-01-01 (W289/W299) the mirror renders the disclosure as a native `<details>/<summary>`: the built static page folds and unfolds with no runtime at all (keyboard included), and the content hides natively with the closed details. In runtime hosts the summary's click handler reports `on_expand` with the new open state.

Both halves compile the same sheet: the Rust `styles()` consumes the vendored mirror of `HkCollapse.scss` — the very sheet the Vue half imports — so the header padding, the chevron size and every other number are identical by construction. A legacy static sheet, `styles/components/collapse.scss`, used to paint a third copy with different numbers (`8px 12px` padding, a hover and active wash, a 16px chevron); it is retired with this wiring. Neither sheet has a rule for the collapsed class — the closed look comes entirely from the shared `.hk-collapse-content { opacity: 0 }` base rule plus the inline `max-height: 0`, so the two state classes are not symmetric and only the open one changes anything.

`class` lands on the outer `hk-collapse` root: Vue appends it when non-empty, Rust formats it in with a literal space even when empty, so a host skin still has to reach in through a descendant selector on either side.

```hikari tsx
import { HkCollapse } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkCollapse expanded>Default fold</HkCollapse>
    <HkCollapse expanded duration={600}>Slow fold</HkCollapse>
    <HkCollapse expanded animated={false}>No transition</HkCollapse>
    <HkCollapse expanded duration={0}>Instant fold</HkCollapse>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, "Default fold" }
        Collapse { expanded: true, duration: 600, "Slow fold" }
        Collapse { expanded: true, animated: false, "No transition" }
        Collapse { expanded: true, duration: 0, "Instant fold" }
    }
}
```

`animated: false` and `duration: 0` look alike in a still frame and behave differently in a browser: the first drops the transition entirely, the second animates through a zero-length one.

## A mirror, not the new disclosure

The Vue library had an `HCollapse` once and removed it: its sheet and its `max-height` animation never met the bar, and the barrel still carries the tombstone comment that says so — together with the decision that the old spelling is not coming back. `HkCollapse` is therefore not a revival of that component: it is the Rust `Collapse` mirrored field for field, a legacy-parity surface with **no `HCollapse` alias**. A page that wants a disclosure should open [HkExpansionPanel](./expansion-panel.md): a `<button>` header with `aria-expanded`, a body that animates on a grid track instead of a guessed `max-height`, a trailing action slot, and a subtitle line.

The example puts the two side by side. Both are folded groups; only the second one is announced, keyboard-operable and safe with tall content.

```hikari tsx
import { HkCollapse, HkExpansionPanel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkCollapse expanded>Worker pool</HkCollapse>
    <HkExpansionPanel title="Worker pool" subtitle="Four workers, two spare" defaultOpen>
      <p style="margin:0">Scaling is capped at six workers per queue.</p>
    </HkExpansionPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, "Worker pool" }
        ExpansionPanel {
            open: true,
            title: "Worker pool".to_string(),
            subtitle: Some("Four workers, two spare".to_string()),
            p { style: "margin:0", "Scaling is capped at six workers per queue." }
        }
    }
}
```

## Accessibility

- **The header is a `div`** on both halves, not a `<button>` and not a `<summary>`: not focusable, no role, and not operable from the keyboard at all. A pointer press is the only way to fold a group.
- Nothing announces the open state: no `aria-expanded`, no `aria-controls`. The chevron is a text `›` in a plain span with no label, so a screen reader cannot tell which groups are open and reads the glyph as stray punctuation.
- The closed group's content leaves the accessibility tree wholesale with the native `<details>` (the old max-height: 0 and opacity: 0 only hid it visually — that part really was a defect); visibility no longer depends on opacity, so the "announced but unseen" problem is gone.
- Because the children render in the header too, a closed group announces its body text as its header label.
- `duration: 0` and `animated: false` change none of this: the missing keyboard path is not a timing issue.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `expanded` | `Boolean` | `false` | — |
| `duration` | `Number` | `200` | — |
| `animated` | `Boolean` | `true` | — |
| `class` | `String` | `""` | — |
| `onExpand` | `Function as PropType<(expanded: boolean) => void>` | `undefined` | — |

### Rust

**Props** — `Collapse`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `expanded` | `bool` | `false` | — |
| `duration` | `u64` | `200` | — |
| `animated` | `bool` | `true` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |
| `on_expand` | `Option<EventHandler<bool>>` | `None` | — |

<!-- api:end -->

## Related components

- [HkExpansionPanel](./expansion-panel.md) — the disclosure new surfaces should use.
- [HkJsonTree](./json-tree.md) — the supported folding viewer, with a real `role="tree"` root.
- [TreeNode](./tree-node.md) — the legacy row disclosure with its own arrow.
- [HkTree](./tree.md) — the supported tree, which owns opening and closing without a separate disclosure component.
- [HkSectionCard](./section-card.md) — a titled section that does not fold.
