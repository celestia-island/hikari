---
title: Arrow
icon: arrow-right
component:
  layer: layer1
  group: typography
  order: 80
  rust: Arrow
---

# Arrow

`Arrow` is the Rust-only direction indicator: one glyph — the lucide chevron mark — inside a span that is rotated by a direction class, so a collapsed caret, an expanded caret and a "go" mark are the same component at four `transform` values. It carries no state and no event; it is the glyph, not the disclosure.

This page documents a **Rust-crate-native component (the pre-mirror original)**. `Arrow` was born in the Rust crate before the component pages existed, and it is still composed inside live components today: the live `Menu` draws it as the caret on a submenu title, and `TreeNodeArrow` — the tree node's expand/collapse caret — is a thin shell over it. The design system has no Vue twin for it — `packages/vue/src` ships no `HkArrow`, so nothing in the Vue barrel exports one and the shared stylesheet mirror that the other pages describe has no counterpart here. The component is documented so that those callers and a Rust host can keep using it; its shape is frozen, and a new surface should not take it as the house pattern for new indicators.

- The closest replacement is an icon glyph that the host rotates itself: `MdiIcon::ArrowRight` (or `MdiIcon::ChevronRight`) through `Icon`, with a wrapper whose `style` carries the rotation.
- The glyph is one chevron at every direction: `Direction` never changes which mark is drawn, only the rotation applied to the wrapper — `Right` is `0deg`, `Down` `90deg`, `Up` `-90deg` and `Left` `180deg`. A chevron and an arrow are therefore not two looks here.
- A chevron that toggles a tree node's children is that tree's business, not this atom's: the atom has no expanded state and no click handler.

## Import

```rust
use hikari_components::*;          // Arrow, ArrowDirection
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

`Arrow` is a plain function, `Arrow(ArrowProps { … })`; inside `rsx!` the element form is `Arrow { … }` and every prop may be omitted. It has no children: nothing passed as a child is rendered.

## Direction

`direction` is one of `Right` (the default), `Down`, `Up` and `Left`, and it is carried by a rotation class on the wrapper span. Because the base mark points right, `Right` is the unrotated case and the other three are the same glyph turned a quarter, a negative quarter and a half.

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:8px",
        span { "Collapsed" }
        Arrow { direction: ArrowDirection::Right, size: 16 }
        span { "Expanded" }
        Arrow { direction: ArrowDirection::Down, size: 16 }
        Arrow { direction: ArrowDirection::Up, size: 16 }
        Arrow { direction: ArrowDirection::Left, size: 16 }
    }
}
```

## Size

`size` is a `u32` and defaults to `16`. Only `14`, `16` and `20` have a size class of their own; **any other number still sizes the glyph** (the icon is drawn at that many pixels) but the wrapper span gets no width or height class, so the box it occupies stops matching the mark. Pass one of the three steps rather than an arbitrary number, and check the layout if you cannot.

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:12px",
        Arrow { direction: ArrowDirection::Right, size: 14 }
        Arrow { direction: ArrowDirection::Right, size: 16 }
        Arrow { direction: ArrowDirection::Right, size: 20 }
    }
}
```

## Decoration and the escape hatch

The mark is decoration, and the sheet has a utility for exactly that: `hk-hidden` sets `display: none`, which is how a host drops the arrow without unmounting the block. `class` is appended after the component's own direction and size classes, so a host rule of equal specificity can override the rotation.

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:12px",
        Arrow { direction: ArrowDirection::Right, size: 16 }
        Arrow { direction: ArrowDirection::Right, size: 16, class: "hk-hidden".to_string() }
    }
}
```

<!-- api:start -->
## API

### Rust

**Props** — `Arrow`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `direction` | `ArrowDirection` | `ArrowDirection::Right` | — |
| `size` | `u32` | `16` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accessibility

- The mark is decorative: the glyph is an icon inside a span, and the component sets no `aria-hidden`, no `role` and no label. When the arrow is the only thing telling the reader what will happen (a disclosure caret, a "next" cue), put the meaning in the text beside it or hide the arrow and label the control.
- The span is not interactive and not focusable, so it adds no stop to the Tab order and no click target; the control that toggles something is the host's button, and the arrow is its decoration.
- Rotation is a CSS `transform`. The sheet ships no transition for it (the one that existed is commented out on purpose, so a glow effect around the mark does not animate it), so a direction change is instantaneous — nothing to respect under `prefers-reduced-motion`.
- Size is passed straight to the glyph, so a `size` far below `14` shrinks the mark below any comfortable target; if the arrow is load-bearing, keep it at one of the three named steps.

## Related components

- [HkQuote](./quote.md) — the quoted-prose block; its accent bar is the system's other inline directional mark.
- [HkKbd](./kbd.md) — the key-cap atom, for a shortcut the arrow is paired with.
