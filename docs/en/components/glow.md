---
title: Glow
icon: sun-dim
component:
  layer: layer2
  group: motion
  order: 200
  rust: Glow
---

# Glow

`Glow` is the Rust crate's spotlight wrapper: a `div.hk-glow-wrapper` that paints a radial spotlight behind and around its children, follows the pointer inside itself, and raises its intensity on hover, press and focus. In the browser it is driven by a per-target interaction state machine; outside one it renders the wrapper and nothing else.

This page documents a **Rust-crate-native component (the pre-mirror original)**. `Glow` was born in the Rust crate before the component pages existed, and it is still composed inside live components today: the live `Menu` wraps its item and submenu titles in it, and the live `Sidebar` paints its section and item headers with it. The design system has no Vue twin for it — `packages/vue/src` ships no `HkGlow`, so nothing in the Vue barrel exports one and the shared stylesheet mirror that the other pages on this shelf describe has no counterpart here. The component is documented so that those callers and a Rust host that already wraps buttons and inputs in it keep working; its shape is frozen, and a new surface should not take it as the house pattern for new emphasis.

- For new work, express the emphasis with the components that own state and colour directly: a `Button` variant, a `Badge`, a `Card` border. A glow that follows the pointer is decoration **on top of** a control that must already be legible without it.
- The wrapper is not a button: it wraps one. Keyboard and pointer semantics still belong entirely to the child, and the visual feedback this component adds on hover has no keyboard equivalent of its own beyond the focus state below.
- A glow that runs by itself (a "live" or "attention" mark) is what `preset` is for; a static emphasis that never animates does not need this component at all.

## Import

```rust
use hikari_components::*;          // Glow, GlowBlur, GlowColor, GlowIntensity, GlowPreset
use hikari_components::prelude::*; // GlowProps, rsx!, VNode
```

`Glow` is a plain function, `Glow(GlowProps { … })`; inside `rsx!` every prop may be omitted — `blur` defaults to `GlowBlur::Medium`, `color` to `GlowColor::Ghost`, `intensity` to `GlowIntensity::Soft`, `preset` to `GlowPreset::None`, `transition_duration` to `"100"` and `class` to `""`. `GlowProps` is in the prelude; the four enums are not, but an enum value written inside `rsx!` needs no import at all.

The crate also re-exports this component under three aliases for older code: `Acrylic` (the component), `AcrylicBlur` (`GlowBlur`) and `AcrylicMode` (`GlowColor`). They are the same items, so a page may see either spelling.

## Blur, colour and intensity

Three class axes and one inline colour:

- `blur` — `None` / `Light` / `Medium` / `Heavy`, written as `hk-glow-blur-none` … `hk-glow-blur-heavy`. No rule in `glow.scss` targets those four classes, so they paint nothing today; the spread they suggest comes from the intensity classes.
- `intensity` — `Dim` / `Soft` / `Bright`, written as `hk-glow-dim` / `-soft` / `-bright`; these set the base opacity and the spread of the spotlight (`0.15` / `0.30` / `0.50` with spreads `2.4` / `1.6` / `1.3`).
- `color` — the spotlight's ink, resolved to a custom property, as CSS var references (`--hi-glow-button-primary`, …; `Ghost` falls back to `--hi-ghost-glow`). The value is consumed by the sheet as `--hi-glow-color` and **only** exists in the browser build.

`block` switches the wrapper from the inline-flex shape to `hk-glow-wrapper-block` (a full-width column, for cards and panels), `class` is appended raw after the palette classes, and `transition_duration` is a string rendered as-is.

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        Glow {
            blur: GlowBlur::Medium,
            intensity: GlowIntensity::Soft,
            children: rsx! { button { "Save" } },
        }
        Glow {
            blur: GlowBlur::Heavy,
            color: GlowColor::Primary,
            intensity: GlowIntensity::Bright,
            children: rsx! { button { "Publish" } },
        }
        Glow {
            blur: GlowBlur::None,
            color: GlowColor::Danger,
            intensity: GlowIntensity::Dim,
            children: rsx! { button { "Delete" } },
        }
    }
}
```

Those three snapshots differ in their class lists only; the spotlight itself is invisible in all of them. The wrapper paints its glow through a `::before` pseudo-element whose opacity is `calc(var(--glow-base-opacity, 1) * var(--glow-intensity-scale))`, and **no rule in the sheet gives `--glow-intensity-scale` a non-zero default** — the wrapper declares `0`, and only the interaction code (or a preset class with its own keyframes) raises it. Colour, blur and intensity classes are all in the still, but nothing is lit until something animates: rendered in a headless Chrome with no interaction, all three of the wrappers above show one bare button each — `Save`, `Publish`, `Delete` — and no spotlight at all.

## The browser-only half: pointer tracking and presets

The wrapper renders differently depending on the build. In the browser (`wasm32`) it writes an initial inline style — `--glow-x: 50%`, `--glow-y: 50%`, the colour, `--glow-intensity-scale: 0`, `--glow-spread-scale: 1.0` — and attaches five mouse handlers that move the spotlight to the pointer position and drive the intensity: `0.5` on enter, `1.0` on press, `0` on leave, and a restore from the interaction state on release. On every other target (server rendering, a native shell, the docs snapshot) it renders the bare `div.hk-glow-wrapper` with no inline style and no handlers.

`active_intensity` is declared on the props struct but **never read by the component** — the state machine's per-state targets are hard-wired in the browser build. A host that needs a different active intensity has no prop for it today.

`preset` adds a continuous animation as a class on the wrapper:

- `Pulse` — a 2 s heartbeat between `0.5` and `1.0` intensity;
- `Breathe` — a 4 s slow variation between `0.3` and `1.0`;
- `Shimmer` — a 3 s light spot travelling around the element.

All three **pause while the pointer is over the element** (`:has(:hover)` / `:has(:active)` on the wrapper), so the preset never fights the pointer-driven intensity. `GlowPreset::None` is the default and writes no class at all.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:360px",
        Glow {
            preset: GlowPreset::Pulse,
            color: GlowColor::Success,
            children: rsx! { button { "Sync now" } },
        }
        Glow {
            preset: GlowPreset::Shimmer,
            blur: GlowBlur::Light,
            children: rsx! { span { "Rendering…" } },
        }
    }
}
```

The preset class is in the class list (`pulse` / `shimmer`, written raw by the component) and the keyframes are in the sheet, so the still frame is the animation frozen at its first frame — the `0%` keyframe, where `pulse` sits at half intensity and `breathe` at under a third. That is the honest picture of a snapshot: the classes and the keyframes are all there, and the sweep between the keyframes is not.

## Why it stays crate-original, and what to do instead

What staying crate-original means, in one list:

- **The visual is split across a wasm-only code path.** The spotlight's colour (an inline `--hi-glow-color`), its pointer position and its intensity are all written by the `wasm32` build. Every other target renders the wrapper's class list and nothing else, so a server-rendered page, a native embed or a docs snapshot gets the shell of the effect rather than the effect. Any replacement has to keep the emphasis in CSS.
- **The state is the child's, not the wrapper's.** The intensity is driven by mouse events on the wrapper. The sheet used to work around the child inside a glow wrapper -- it neutralised the button's hover `translateY` and its `focus-visible` / `active` box shadow -- but those rules targeted `.hk-button`, a prefix the button no longer emits (`hk-btn` is the live one), so they matched nothing and were removed. Emphasis that is implemented by neutralising the child's own feedback belongs in the child's variants instead.
- **`transition_duration` has no CSS counterpart.** It is carried on the props struct but consumed by nothing in the sheet, whose transitions are fixed at `100ms`; a host that passes a longer value still gets `100ms`.
- **For a permanent emphasis** use the `Button` variant or the card's own surface. **For a live marker** (a sync in flight, a connected socket) use a status component's own pulsing dot rather than a glow around a control, so the state is also in the DOM for assistive tech.

<!-- api:start -->
## API

### Rust

**Props** — `Glow`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |
| `blur` | `GlowBlur` | `GlowBlur::Medium` | — |
| `color` | `GlowColor` | `GlowColor::Ghost` | — |
| `intensity` | `GlowIntensity` | `GlowIntensity::Soft` | — |
| `active_intensity` | `Option<GlowIntensity>` | `None` | — |
| `preset` | `GlowPreset` | `GlowPreset::None` | — |
| `class` | `String` | `""` | — |
| `block` | `bool` | `false` | — |
| `transition_duration` | `String` | `"100".to_string()` | — |

<!-- api:end -->

## Accessibility

- The glow is **decoration and nothing else**: `::before` with `pointer-events: none`, no text, no role, no state attribute, no `aria-*`. Nothing is announced, and nothing depends on it — a reader who cannot see the spotlight loses no information.
- Focus is handled by the **child**, not by the wrapper: the sheet never suppressed the child button's `focus-visible` box shadow -- the rule targeted the retired `.hk-button` prefix and matched nothing -- so the button keeps its own focus ring. Verify focus visibility on any control you wrap; a `focus-visible` outline that the glow's own `overflow: visible` happens to cover is a real regression.
- Hover and press raise the intensity, and neither has a keyboard equivalent — the interaction is pointer-only by construction. Never make "hover the glow" the only way to reveal information.
- Presets animate continuously and pause only on hover / press: **there is no `prefers-reduced-motion` rule in the sheet for the presets**. A host that ships `Pulse` / `Breathe` / `Shimmer` in a reduced-motion environment must suppress the class itself.
- All three presets are ongoing animations on a wrapper around a control; a screen reader user is not affected, but a reader with vestibular sensitivity is, which is why the opt-out above matters.

## Related components

- [Crossfade](./crossfade.md) — the Rust-mirrored opacity exchange, if a glow-like fade is actually about swapping content.
- [PaneHolder](./pane-holder.md) — the mirrored reveal animation on a container whose instance persists.
- [ListTransition](./list-transition.md) — the mirrored list choreography, for rows rather than a single highlighted control.
