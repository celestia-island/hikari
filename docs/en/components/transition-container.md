---
title: TransitionContainer
icon: replace
component:
  layer: layer2
  group: motion
  order: 160
  vue: HkTransitionContainer
  rust: TransitionContainer
---

# TransitionContainer

`HkTransitionContainer` is the keyed **morph** container: when the bound key changes, the old content fades out, the container's own width and/or height animate to the incoming content's natural size, and the new content fades in. The dissolve inside it is [Crossfade](./crossfade.md) — this component wraps that stage and adds the measured size change and the sequencing around it.

- Reach for it when the swap changes the **box** as well as the content: tabs whose panels differ in height, an editor switching between modes, a card whose state alternates between one and three lines. For a swap that keeps the same box, the plain dissolve is enough and costs less.
- `swapKey` is the identity of what is on stage, the same contract [Crossfade](./crossfade.md) owns: the same value swaps nothing.
- It never touches a scroller itself. Each settled swap emits `swap` with `{ key, previous, durationMs }`, and the host forwards that to its scroll container's own `scrollTo` so the scrollbar adapts and a caret or anchor glides instead of teleporting.

## Import

```tsx
import { HkTransitionContainer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TransitionContainer, MorphAxis, CrossfadePhase
use hikari_components::prelude::*; // TransitionContainerProps, rsx!, VNode
```

`TransitionContainer` is a plain function, `TransitionContainer(TransitionContainerProps { … })`; inside `rsx!` every prop may be omitted, and the default slot of the Vue form is the required `children` field. `swap_key` is spelled `required` on the Vue side and defaults to the empty string in Rust — an empty key is a legitimate "nothing on stage" state there, so the mirror does not force it. `MorphAxis` and `CrossfadePhase` live in `hikari_components` (not in the prelude), but an enum value written inside `rsx!` needs no import.

## The morph and its sequencing

A ResizeObserver on the inner stage feeds the container's inline width/height; the CSS transition on those properties does the actual morph — off-thread and cancellable. When the observer is unavailable (older webview, SSR, a test DOM) the container degrades to plain auto sizing: a dissolve without the morph, never a broken layout.

The sequencing is one decision: the **enter** side is held back one dissolve beat whenever the incoming content needs a different box than the outgoing one, with a one-pixel epsilon so sub-pixel noise buys no beat. Growing, the box grows while the old content fades out and the new content fades in once the box has arrived; shrinking, the old content fades at the full old height first and the box collapses afterwards; same box, the plain simultaneous dissolve stays. A null measurement (no layout: everything reads zero) reads as "same box", so the choreography degrades to the dissolve rather than to a broken one. The implemented rules are `resolveEnterDelay` in Vue and `transition_container_resolve_enter_delay` in Rust.

`axis` picks which axes morph — `height` (default), `width` for horizontal morphs, `both` for free-floating cards — and `tag` the host element.

```hikari tsx
import { HkTransitionContainer } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "380px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const section = ref("identity");

export default () => (
  <div style={frame}>
    <div style={buttons}>
      <button type="button" onClick={() => { section.value = "identity"; }}>Identity</button>
      <button type="button" onClick={() => { section.value = "billing"; }}>Billing</button>
    </div>
    <HkTransitionContainer swapKey={section.value}>
      {section.value === "identity"
        ? <p>Identity: a name and a handle.</p>
        : (
          <div>
            <p>Billing address</p>
            <p>Payment method</p>
            <p>Tax identifier</p>
          </div>
        )}
    </HkTransitionContainer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:380px",
        TransitionContainer {
            swap_key: "billing".to_string(),
            axis: MorphAxis::Height,
            pinned_height: Some(180.0),
            children: rsx! {
                div {
                    p { "Billing address" }
                    p { "Payment method" }
                    p { "Tax identifier" }
                }
            },
        }
    }
}
```

**The snapshot is a still frame: the morph is not in it.** The Rust fence pins the container mid-morph — `transition-property:height`, `transition-duration:300ms` and a pinned height carried inline — and that pinned box is exactly what a ResizeObserver would have written on the way from the old size to the new one. Nothing in the snapshot animates; the tween happens when a host runtime applies the style change against a live layout.

## The measured span belongs to the host (Rust)

Vue measures and schedules by itself: it pins the outgoing size in `watch(swapKey)`, measures the entering generation after the flush, arms a settle timer and releases the pin. tairitsu has no DOM lifecycle hooks, so the mirror takes the measurement as **props** and the decisions as **pure functions** the host can call:

- `pinned_width` / `pinned_height` — the box to pin, applied only on the axes `axis` is morphing (the other axis stays auto), and cleared when the morph settles.
- `enter_delay` — the **resolved** hold for this swap, i.e. whatever `transition_container_resolve_enter_delay` returned; it is written as `--hk-crossfade-enter-delay` and forwarded to the inner stage.
- `reduced_motion` / `animations_off` — the host's facts. The morph runs on an inline `transition-duration`, which no stylesheet media query can override, so the gate has to live in the component: either fact zeroes the duration. Vue reads the same two facts itself, per swap.
- `phase` — the inner crossfade's controlled state, so the dissolve classes follow the host's clock exactly as [Crossfade](./crossfade.md) documents them.
- `previous` / `previous_key` — the frozen outgoing generation, for the same reason as in the dissolve.

The settle arithmetic is pinned too: `transition_container_settle_delay_ms` is Vue's `max(choreoEndsAt - now, 0) + 40` (the 40 ms slop), `transition_container_choreo_ms` is the morph plus the delayed enter, and `transition_container_swap_payload` builds the `TransitionContainerSwap` the Vue `swap` event carries. The mirror emits nothing — with no timers there is no event; the host's own settle is the trigger and it builds the payload itself.

```hikari tsx
import { HkTransitionContainer } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "420px" };
const mode = ref("compact");
const notices = ref<string[]>([]);

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { mode.value = mode.value === "compact" ? "full" : "compact"; }}>
      Switch mode
    </button>
    <HkTransitionContainer
      swapKey={mode.value}
      axis="both"
      duration={300}
      onSwap={(payload: { key: string | number; previous: string | number; durationMs: number }) => {
        notices.value = [...notices.value, `${payload.previous} to ${payload.key} in ${payload.durationMs}ms`];
      }}
    >
      <div>
        <p>Mode: {mode.value}</p>
        <p>Width and height both morph when the content asks for a different box.</p>
      </div>
    </HkTransitionContainer>
    <p>{notices.value.at(-1) ?? "No swap has settled yet."}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:420px",
        TransitionContainer {
            swap_key: "full".to_string(),
            axis: MorphAxis::Both,
            duration: 300.0,
            enter_delay: 300.0,
            pinned_width: Some(420.0),
            pinned_height: Some(120.0),
            phase: CrossfadePhase::Entering,
            previous_key: Some("compact".to_string()),
            previous: Some(rsx! {
                div {
                    p { "Mode: compact" }
                    p { "Two lines leave; the box grows to three." }
                }
            }),
            children: rsx! {
                div {
                    p { "Mode: full" }
                    p { "Width and height both morph when the content asks for a different box." }
                }
            },
        }
    }
}
```

`axis: MorphAxis::Both` writes `transition-property:width, height`, and `enter_delay: 300.0` is the resolved hold a host would have got from the decision function for a changed box — the still frame is the one where the box is pinned, both generations are in the stage's cell and the incoming one is held at opacity 0 for one beat. `phase: CrossfadePhase::Entering` is what puts the dissolve classes inside the pinned box, so the same still frame also shows which way each generation is being carried. `durationMs` in the Vue event is the **whole** choreography, delayed enter included, which is what a scroll glide should span.

## Reduced motion, and what the mirror leaves to the sheet

The reduced-motion gate sits in the component rather than in the sheet, because the inline duration would win over a media query. Under `prefers-reduced-motion: reduce` or the host's `html[data-css-animations="0"]` switch the morph duration is zero — the box changes instantly — while the dissolve side is still handled by [Crossfade](./crossfade.md)'s own media query. `duration` defaults to the family's normal 300 ms, matching the family's `--duration-normal` token.

One asymmetry to keep in mind when porting a host: **where the hold property lives**. Vue sets `--hk-crossfade-enter-delay` on its host and must reset it to `0ms` after every swap, or a nested crossfade inside the slot inherits a stale beat. The mirror puts the property on its host too, but passes the **same resolved value** into the inner crossfade's `enter_delay`, which re-declares it on the inner root — so the inherited property and the prop can never disagree.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `swapKey` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | — | ✓ |
| `axis` | <code>String as PropType&lt;"height" &#124; "width" &#124; "both"&gt;</code> | `"height"` | — |
| `duration` | `Number` | `DEFAULT_ANIMATION_DURATION_MS` | — |
| `tag` | `String` | `"div"` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `swap` | <code>{ key: string &#124; number; previous: string &#124; number; durationMs: number }</code> |

### Rust

**Props** — `TransitionContainer`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `swap_key` | `String` | `""` | Identity of the content on stage; changing it starts the morph. |
| `previous_key` | `Option<String>` | `None` | The generation still dissolving out (forwarded to the stage). |
| `previous` | `Option<Element>` | `None` | The frozen outgoing content (forwarded to the stage). |
| `phase` | `CrossfadePhase` | `CrossfadePhase::Idle` | The controlled swap phase of the inner crossfade. |
| `axis` | `MorphAxis` | `MorphAxis::Height` | Which axes morph (Vue `axis`). |
| `duration` | `f64` | `300.0` | Morph + dissolve duration, ms (Vue `duration`). |
| `enter_delay` | `f64` | `0.0` | The RESOLVED enter hold for this swap (the value `transition_container_resolve_enter_delay` returned); it is applied as `--hk-crossfade-enter-delay` and reported in the swap payload. |
| `pinned_width` | `Option<f64>` | `None` | Pinned inline width while a morph is in flight (Vue: the measured `{ w }`). |
| `pinned_height` | `Option<f64>` | `None` | Pinned inline height while a morph is in flight. |
| `reduced_motion` | `bool` | `false` | The OS's `prefers-reduced-motion: reduce` fact (the mirror cannot read it). |
| `animations_off` | `bool` | `false` | The host's global animation switch (`html[data-css-animations="0"]`). |
| `tag` | `String` | `"div".to_string()` | Host element tag (Vue `tag`, default `div`). |
| `class` | `String` | `""` | Extra class appended to `hk-tc`. |
| `children` | `Element` | `(empty)` | The content on stage (Vue: the default slot, rendered through the stage's crossfade). |

<!-- api:end -->

## Accessibility

- The leaving generation is inert (`inert` + `aria-hidden`), exactly as in the dissolve it wraps: a screen reader never walks a stale copy of the panel, and Tab never lands in one.
- Focus inside the leaving copy is lost when that marker lands. Move focus into the incoming content **before** changing `swapKey`, and treat the `swap` event as "the new box is the final box", not as "now announce".
- The container announces nothing by itself: no live region, no state attribute that a reader would voice. The size change is purely visual.
- With reduced motion, the box changes in one frame and the crossfade is shortened rather than removed — content is never invisible while waiting for an animation.
- The host element is a plain `<div>` by default with no role and no name; the Tab stops are the slot's own controls.

## Related components

- [Crossfade](./crossfade.md) — the stage this container wraps; the dissolve and the stall watchdog are that component's, not this one's.
- [DirectionalSwap](./directional-swap.md) — the same one-cell stacking with a directional travel, when the direction of the change matters more than the size.
- [ListTransition](./list-transition.md) — the keyed-list sibling: many rows entering and leaving rather than one box morphing.
- [PaneHolder](./pane-holder.md) — when the panes must stay mounted instead of being swapped and re-measured.
