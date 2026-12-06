---
title: ActionBar
icon: bolt
component:
  layer: layer3
  group: page-scaffold
  order: 430
  vue: HkActionBar
  rust: ActionBar
---

# ActionBar

`HkActionBar` is the smallest component in the library and the one with the least opinion of its own: it renders **one** `div.hk-action-bar` carrying an inline `gap` and the default slot, and nothing else. It exists so that a row of actions has a stable class hook and a shared gutter without every host re-inventing a flex container — the buttons inside are yours, the spacing between them is the component's one prop.

The whole Vue component is fifteen lines and the whole Rust mirror is one `rsx!` node; there is no state, no emit, no variant, no stylesheet. That is the point: the bar has no sheet and adds no CSS, `hk-action-bar` is a class hook for host styles, and the only visual statement the component makes is `gap`.

- A bar of buttons that **appears on hover** over a row is `HoverRevealAction`; a bar that lives in a card's header is `SectionCard`'s `actions` slot.
- The page-level action cluster with slots, ordering and a renderer is `useActionBar` plus `ActionBarRenderer` — a composable-driven system, not this container.
- A single floating dock over a canvas is `DockBar`; a footer of status lights is [ConnectionStatus](./connection-status.md).

## Import

```tsx
import { HkActionBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ActionBarProps
use hikari_components::prelude::*; // rsx!, VNode
use hikari_components::theme::ActionBar; // the component fn itself
```

The Vue side exports the component under two spellings from the barrel — `HkActionBar` and the legacy alias `HActionBar` — so either name types. The Rust side is the awkward one: `ActionBar` lives under `theme::` and is **not** re-exported at the crate root, so the component block name is not in scope from `use hikari_components::*` alone. Inside an `rsx!` block the fix is one block-level `use` before the call, exactly as written in the Rust fence of every example on this page:

```rust
use hikari_components::theme::ActionBar;
rsx! { ActionBar { gap: "0.75rem".to_string(), children: rsx! { } } }
```

`ActionBarProps` **is** in the prelude, so only the function sits behind `theme::`. That asymmetry is worth knowing before it costs you a compile: `use hikari_components::theme::ActionBar;` resolves the component, while `ActionBarProps` keeps coming from the prelude. (Verified on this worktree: the fence form above compiles with `docs_fences.py check-rust`; writing `theme::ActionBar { … }` as a component block does not — `rsx!` takes a bare identifier as the tag.)

## The bar and its gap

`gap` is a `String` on both sides with the same default, `"0.5rem"`, and it is written **verbatim** into the element's inline style — `gap:{gap}`, no validation, no unit coercion. So `gap: "1.5rem"`, `gap: "12px"` and `gap: "var(--space-8)"` all work (a CSS custom property is a valid gap value), and a value the browser does not understand is dropped by the browser exactly as it would be in a hand-written style attribute.

The bar does **not** set `display` itself — the component's inline style is the `gap` and nothing else, and no `hk-action-bar` rule exists in the Vue tree or the vendored mirror. So the element is a plain block until *someone* styles it: with two buttons inside, they stack vertically under the default block layout, and only a host rule (or a consumer that wraps the bar in its own chrome) produces a row. Do not assume "bar" means "row" from the component alone; add your own class when you need one.

```hikari tsx
import { HkActionBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };

export default () => (
  <div style={frame}>
    <HkActionBar>
      <HkButton variant="secondary">Cancel</HkButton>
      <HkButton variant="primary">Save</HkButton>
    </HkActionBar>
  </div>
);
```

```hikari rust
use hikari_components::theme::ActionBar;
rsx! {
    div { style: "width:420px",
        ActionBar {
            gap: "0.75rem".to_string(),
            children: rsx! {
                button { "Cancel" }
                button { "Save" }
            },
        }
    }
}
```

The TSX card uses real library buttons; the Rust card uses plain `<button>` elements because this page is about the container, and the mirror's own example markup stays at the container's level. What matters is the shared part: both cards are one `.hk-action-bar` with an inline `gap:0.75rem` and two children inside it.

## One prop, and the pass-through rule

`gap` is the only declared prop on either side, and the Rust `children: Element` has no default — an omitted `children` panics with `` `children` is required but was not provided `` rather than rendering an empty bar. On the Vue side the default slot is optional and an empty slot renders an empty `.hk-action-bar` div with the gap still on it, which is a harmless zero-height row.

Because the component declares nothing else, **every other attribute falls through**: `class`, `id`, `role`, `aria-label`, `data-*` and event listeners land on the root div untouched. That is the intended escape hatch for this component — the bar deliberately ships no stylesheet, so theming and naming are the host's job and the fallthrough is the only channel.

```hikari tsx
import { HkActionBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "420px" };

export default () => (
  <div style={frame}>
    <HkActionBar gap="0.25rem" aria-label="Dialog actions">
      <HkButton variant="ghost" size="sm">Later</HkButton>
      <HkButton variant="primary" size="sm">Confirm</HkButton>
    </HkActionBar>
    <HkActionBar gap="1.5rem">
      <HkButton variant="secondary">Discard</HkButton>
      <HkButton variant="secondary">Duplicate</HkButton>
      <HkButton variant="primary">Publish</HkButton>
    </HkActionBar>
  </div>
);
```

```hikari rust
use hikari_components::theme::ActionBar;
rsx! {
    div { style: "display:grid;gap:12px;width:420px",
        ActionBar {
            gap: "0.25rem".to_string(),
            children: rsx! {
                button { "Later" }
                button { "Confirm" }
            },
        }
        ActionBar {
            gap: "1.5rem".to_string(),
            children: rsx! {
                button { "Discard" }
                button { "Duplicate" }
                button { "Publish" }
            },
        }
    }
}
```

**[D]** the first card's `aria-label` is Vue-only. Vue writes the undeclared `aria-label` onto the root through its normal fallthrough, so the bar can be named — but `role` is **not** undeclared in the type sense: `vue-tsc` rejects `<HkActionBar role="group">` with `TS2322 ... Property 'role' does not exist on type ... HkActionBar`, because the JSX component type only admits the declared props. At runtime the attribute still reaches the DOM; only the type-check refuses to let you write it in TSX. A named group therefore needs `role` applied outside the component (a wrapper `div`) on both sides. The mirror declares `gap` / `children` and nothing else — no `class`, no `style`, no attribute bag — so a Rust host cannot name the bar or attach a class through the component. If a Rust page needs the group landmark, wrap the bar in a `div` that carries `role` and `aria-label`; the inner bar is unchanged.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `gap` | `String` | `"0.5rem"` | — |

### Rust

**Props** — `ActionBar`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `gap` | `String` | `"0.5rem".to_string()` | Row gutter between the slotted actions (Vue default `"0.5rem"`). |
| `children` | `Element` | `(empty)` | The actions themselves (Vue: the default slot). |

<!-- api:end -->

## Accessibility

- The bar is a plain `<div>`: no role, no landmark, no tab stop, and no names of its own. Focus order is exactly the order of the buttons inside it, so a bar of four actions is four stops and nothing else.
- Naming it is the host's move, and `role` cannot be set on the component in TSX (see "One prop, and the pass-through rule"): wrap the bar in a `div role="group" aria-label="Dialog actions"`, or pass only `aria-label` and accept that the bar is named but not a group. On the Rust side there is no pass-through at all — the wrapper is the only route.
- Nothing in the component is visually hidden, decoration, or announced; there is no icon, no text and no live region. Whatever a screen reader says when focus enters the bar is said by the children.
- Keyboard access is entirely the children's: the bar does not trap focus, does not add arrow-key navigation and does not manage a roving tabindex. A toolbar that wants a single tab stop and arrow keys has to bring that behaviour itself.
- The `gap` inline style is presentation only and carries no semantics for assistive technology.

## Related components

- [ConnectionStatus](./connection-status.md) — the other `theme::` container on this layer: a footer band that composes a status pill rather than a row of actions.
