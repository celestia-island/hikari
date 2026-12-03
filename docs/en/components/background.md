---
title: Background
icon: paintbrush-vertical
component:
  layer: layer2
  group: motion
  order: 210
  rust: Background
---

# Background

`Background` is the Rust crate's full-viewport gradient layer: a `div.hk-background` fixed to the window behind all content, painting a radial gradient whose centre drifts and whose two colours breathe. In the browser an animation loop rewrites the gradient's custom properties every frame; outside one it renders an empty fixed layer with the sheet's fallback gradient.

This page documents a **legacy migration surface**. `Background` settled in the Rust crate before the component pages existed, and the design system has no Vue twin for it — `packages/vue/src` ships no `HkBackground`, so nothing in the Vue barrel exports one. It is documented so that a host that already mounts it keeps working and so that a replacement has a stated contract; treat its shape as frozen, not as the house pattern for page chrome.

- It takes **no visual props at all** — the only field is `children`, and it renders them **inside** the fixed layer rather than behind them. Everything visual comes from the theme and from the browser animation loop.
- It is an ambient backdrop, not a card or a panel: nothing in it is interactive, and it sits at `z-index: -1` with `pointer-events: none` so it can never take a click.
- The other Rust-only ambient effect is [Glow](./glow.md) — a spotlight around one child rather than a page-wide field.

## Import

```rust
use hikari_components::*;          // Background, BackgroundComponent
use hikari_components::prelude::*; // BackgroundProps, rsx!, VNode
```

`Background` is a plain function, `Background(BackgroundProps { … })`; inside `rsx!` the single field may be omitted (`children` defaults to an empty element). `BackgroundProps` is in the prelude, so the struct name and the element form are all a page needs.

## The layer and its children

The component builds one node: `div.hk-background` with `children` inside it. That is the entire render in both builds — the browser-only part is a side effect, not markup.

`children` is worth a warning of its own. The sheet makes the layer `position: fixed` at every edge, `z-index: -1` and `pointer-events: none`, so anything passed as a child is painted **inside a click-through, behind-everything box**: a real control put there is unclickable in a browser even though it renders perfectly in a snapshot. In practice the field is used with nothing or with decorations that are meant to be inert.

The static gradient is the sheet's own fallback — a radial gradient centred at `--bg-center-x` / `--bg-center-y` (default `50%` / `50%`) between `--bg-color-1` (default a light grey) and `--bg-color-2` (default a pale pink), with a `0.1s` ease-out transition on `background`.

```hikari rust
rsx! {
    Background {
        children: rsx! {
            div { style: "position:relative;z-index:1;padding:24px",
                h1 { "Celestia" }
                p { "Content in front of the fixed gradient layer." }
            }
        },
    }
}
```

The snapshot is the sheet's **fallback** state: the fixed layer with no inline custom properties, because the animation loop that writes them only exists in the browser. That is the honest still frame — the gradient a reader sees before any frame has run, and the same gradient a host sees on a target without a clock.

## What the browser build does per frame

On `wasm32-unknown-unknown` the component registers an effect that starts a `requestAnimationFrame` loop, and the loop rewrites four custom properties on the layer every frame:

- `--bg-center-x` / `--bg-center-y` — the gradient's centre, riding a circle of radius 20% around the middle on a **60-second period**;
- `--bg-color-1` / `--bg-color-2` — two colours whose saturation and lightness are modulated by a sine on a **4-second** cycle (±5%), the "breathing".

The two colours are picked from the page's theme by reading `data-theme` off the nearest `.hk-theme-provider`; with no provider (or no attribute) the default palette is used — light tones for the default theme and a dark ink-and-indigo pair for `tairitsu`. The gradient colours are defined inline in the loop on purpose, so the component depends on no opt-in colour collection.

Two properties of this loop matter to a host:

- **It finds the layer by class, not by handle.** The loop queries the document for `.<background class>` and animates the **first** match. Two `Background` instances on one page therefore drive and animate the same element, not two.
- **The loop is per mount, and its cleanup is not retained.** The effect builds a stop closure that the frame callback checks at the top of each frame, but nothing calls it on unmount, so the loop keeps running until the layer it found leaves the document.
- **The colours skip the theme registry.** `BackgroundComponent` implements `StyledComponent` like every other mirror, but the loop never goes through a theme context — it re-reads `data-theme` off the DOM each frame and falls back to the default palette when it finds none.

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        Background {}
        div { style: "position:relative;z-index:1;padding:16px",
            p { "The layer above carries no content; the loop paints it." }
        }
    }
}
```

An **empty** `Background` is the normal call, and the still frame shows exactly what it contributes: the `hk-background` class, the fixed box and the fallback gradient. The drift of the centre and the breathing of the colours are frame-by-frame writes that a snapshot does not perform — a snapshot is a still, and this component's whole visible behaviour is motion.

## Why it is legacy, and what to do instead

- **The visual lives in JavaScript.** Colour, position and breathing are all per-frame inline writes from a wasm-only loop; a server render, a native target or a snapshot gets the fallback gradient only. A replacement should get the same effect from CSS alone (a couple of `@keyframes` on custom properties), so that every target agrees.
- **It owns the whole document.** `position: fixed` at `z-index: -1` is a page-level decision, not a component-level one, and it is invisible to any host that already paints its own background. If the page shell owns the backdrop, do not add a second layer under it.
- **The motion has no opt-out.** There is no `prefers-reduced-motion` rule and no animation-switch rule in the sheet, and the loop runs unconditionally in the browser; see the accessibility section.
- **For a static backdrop** use the page shell's own surface colour or a CSS gradient in the host stylesheet. This component buys nothing that three lines of CSS would not, and it costs a per-frame timer.

<!-- api:start -->
## API

### Rust

**Props** — `Background`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## Accessibility

- The layer is **not** in the accessibility tree in any meaningful way: it has no text of its own, no role and no name, and its only content is whatever the host puts in `children`. Put no information inside it.
- `pointer-events: none` and `z-index: -1` keep it out of the way of every control, so it adds no pointer target of its own. Two caveats come with that: the child content inherits the click-through unless it re-enables `pointer-events` itself, and children do keep their Tab stops even while they sit behind the page — so a control placed in `children` is clickable nowhere and still focusable, which is the worst of both.
- **The gradient is continuous motion with no reduced-motion opt-out.** The sheet declares no `prefers-reduced-motion` rule and the loop runs regardless of the preference, so a reader who asked for reduced motion still gets the drifting centre and the breathing colours. If that matters on the surface you are shipping, put a `@media (prefers-reduced-motion: reduce)` rule in the host stylesheet that pins `--bg-center-x` / `--bg-center-y` (and accept that the loop will keep writing them), or do not mount the component.
- Colour is the only channel the backdrop contributes, and it carries no state — nothing is announced or implied by the tint.

## Related components

- [Glow](./glow.md) — the other Rust-only ambient effect, a spotlight around one child.
- [Crossfade](./crossfade.md) — the Rust-mirrored opacity exchange, for content changes rather than a backdrop.
- [PaneHolder](./pane-holder.md) — a kept-mounted pane with a sheet-declared reveal, the mirrored pattern for a background that persists.
- [ListTransition](./list-transition.md) — the mirrored list choreography, if what looks like ambience is really rows changing.
