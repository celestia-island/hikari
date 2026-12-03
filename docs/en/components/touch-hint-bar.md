---
title: TouchHintBar
icon: hand
component:
  layer: layer2
  group: popovers
  order: 220
  rust: TouchHintBar
---

# TouchHintBar

`TouchHintBar` is the Rust-only half of the library's touch tooltip story: a hint bar docked at the top centre of the viewport, away from the finger, that shows what a long press on an element means. A finger cannot hover, so where a mouse gets an anchored bubble the touch user gets this bar instead — it never covers the element it explains, and it does not chase a trembling contact point.

**There is no Vue component on this side.** The Vue library has the same bar as a **runtime API**, not a component: `installHkTouchHintBridge()` installs a document-level touch/pen long-press recognizer over `[title]` elements, `showHkTouchHintBar(text)` presents the bar imperatively, and `armTouchHint(el, text, opts)` arms the recognizer for one known element (the hand-over `HkTooltip` performs). All three create the bar's DOM themselves, and the shipped `.hk-touch-hint-bar` markup and sheet are inside `runtime/touchHint.ts` / `runtime/touchHint.scss`. That is why this page documents the Rust component only — there is no `HkTouchHintBar` to import, and the Vue row above would be an invented name.

- Reach for the Rust component in a host that already knows which press was a long-press and what the hint says: it is a **controlled presenter** (`visible` + `text`), not a recognizer.
- The recognizer's timing is exported as values and one pure predicate, so a host that owns the gesture can reproduce the Vue feel exactly: `TOUCH_HINT_HOLD_MS` (450), `TOUCH_HINT_SLOP_PX` (10.0), `TOUCH_HINT_LINGER_MS` (2200) and `touch_hint_move_cancels(origin, point, slop)`.
- An anchored hover bubble is a different component ([Tooltip](./tooltip.md)); this page is the finger path.

## Import

```rust
use hikari_components::*;          // TouchHintBar, TouchHintBarComponent, touch_hint_bar_classes,
                                   // touch_hint_move_cancels, TOUCH_HINT_HOLD_MS, TOUCH_HINT_SLOP_PX,
                                   // TOUCH_HINT_LINGER_MS, TOUCH_HINT_BAR_CLASS, TOUCH_HINT_ON_CLASS,
                                   // TOUCH_HINT_ROLE, TOUCH_HINT_ARIA_LIVE
use hikari_components::prelude::*; // TouchHintBarProps, rsx!, VNode
```

The Rust form is `TouchHintBar(TouchHintBarProps { … })`; inside `rsx!` every prop — `text`, `visible`, `class` — may be omitted, and an omitted `text` renders an empty bar.

## Shown and hidden

The bar is one `div` with `role="status"` and `aria-live="polite"`, holding the hint text as text nodes only (a hint is never markup). `visible` is the shown state: it adds `is-on`, the class the sheet animates and the Vue presenter toggles. A hidden bar is still in the document — the sheet's `opacity: 0` hides it visually, and the text stays inside an empty-looking live region until the host clears it.

```hikari rust
rsx! {
    div {
        TouchHintBar { text: "Hold to inspect".to_string(), visible: true }
    }
}
```

## The gesture the host owes the bar

The component has **no recognizer and no page-level listeners**: Vue's document capture listeners for `pointerdown` / `pointermove` / `pointerup` / `pointercancel` / `scroll` / `keydown` / `contextmenu` are not reachable from the shipped wasm artifact, so the host decides which press is a long press and hands the text over. Three constants and one predicate keep that host honest:

- A press becomes a hint after `TOUCH_HINT_HOLD_MS`; any movement past `TOUCH_HINT_SLOP_PX` cancels it — the comparison is strict, so travel exactly on the slop still counts as a hold. `touch_hint_move_cancels` is that arithmetic, and it is Euclidean, not per-axis.
- After the finger lifts the bar lingers `TOUCH_HINT_LINGER_MS`; a new press, a scroll, Escape or the window losing focus hides it immediately. Those are the host's listeners to bind.
- Vue also guards the anchor's inline `user-select` / `-webkit-touch-callout` for the duration of the hold, and swallows exactly one Android long-press `contextmenu`. Both are host-side duties here; the component writes no inline style on anyone's anchor.

```hikari rust
rsx! {
    div {
        TouchHintBar {
            text: "Open details".to_string(),
            visible: true,
            class: "page-hint".to_string(),
        }
    }
}
```

`class` is appended after the base class and `is-on`, so the render reads `hk-touch-hint-bar is-on page-hint` — the host's own hook, last, exactly like Vue's fallthrough attribute merge.

## Delta versus the Vue runtime

> **Deltas, declared in the source.** Vue creates the bar on the first show; the mirror renders it from the first paint because a Rust component cannot mount an element from an imperative side path — nothing is announced before the host supplies text, since `text` defaults to `""` and an empty live region has nothing to read. Vue registers the bar with the popup manager and writes the band's z inline; the crate has no popup manager, so the sheet's `--hk-overlay-z-tooltip` fallback is the whole stacking story. And the host class arrives as the `class` prop instead of a Vue fallthrough attribute.

`touch_hint_bar_classes(visible, host_class)` is exported for a host that builds the class string itself; it returns the same three-part order the component emits.

<!-- api:start -->
## API

### Rust

**Props** — `TouchHintBar`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `text` | `String` | `""` | The hint text. |
| `visible` | `bool` | `false` | Show the bar (Vue: the `is-on` class the presenter adds / removes). |
| `class` | `String` | `""` | Extra class appended after `hk-touch-hint-bar` (host fallthrough). |

<!-- api:end -->

## Accessibility

- The bar is `role="status"` + `aria-live="polite"`: it announces itself once, without interrupting, replacing an unreadable native tooltip for touch users.
- It is not finger-anchored and not a popup: no `aria-describedby` relationship to the anchor is created, so the announcement is a bare sentence a screen-reader user must connect to the element they pressed. Keep the hint self-contained ("Hold to archive" rather than "This action…").
- A hidden bar keeps its text in the DOM; Vue's own presenter does the same. Clear `text` when the hint retires if a stale sentence in a live region would confuse.
- The bar is not focusable and takes no key input — Escape is handled by the host's own listener, not by the component.
- Text only: pass a sentence, never markup, and avoid loading the practical hint with information that also requires a color or an icon to interpret.

## Related components

- [Tooltip](./tooltip.md) — the anchored hover bubble for pointers that can hover.
- [Toast](./toast.md) — the corner stack, for messages the app raises rather than gestures.
- [PortalProvider](./portal-provider.md) — the Rust overlay layer host, if the bar should sit inside a portal root rather than the page.
