---
title: Crossfade
icon: blend
component:
  layer: layer2
  group: motion
  order: 140
  vue: HkCrossfade
  rust: Crossfade
---

# Crossfade

`HkCrossfade` is the same-position dissolve: the old content fades out while the new content fades in, in place. It renders a one-cell grid whose every generation occupies that same cell, so the two stack at the same geometry for the length of the exchange — no blank beat between them, no side-by-side reflow, and a host that sizes to its content stays as tall as the taller of the two until the leave completes.

- Reach for it whenever a key names "what is on stage" and the change should read as a dissolve: a view or mode switch, an auth card stepping between screens, a settings pane. Change `swapKey` and the swap runs; render the same value and nothing happens.
- The exchange is **pure opacity, never a transform**. That is the contract its consumers rely on, so it is also the reason [DirectionalSwap](./directional-swap.md) exists as a separate component rather than a prop here, and the reason a height-changing swap needs [TransitionContainer](./transition-container.md), which wraps this component and sequences the box morph around it.
- If a pane must stay **mounted** while another is on screen (a draft store, a canvas, a socket), the dissolve is the wrong tool: use [PaneHolder](./pane-holder.md) instead.

## Import

```tsx
import { HkCrossfade } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Crossfade, CrossfadePhase
use hikari_components::prelude::*; // CrossfadeProps, rsx!, VNode
```

`Crossfade` is a plain function, `Crossfade(CrossfadeProps { … })`; inside `rsx!` the element form is `Crossfade { … }` and every prop may be omitted. The default slot of the Vue form is the required `children` field in Rust, and there is one field the mirror needs that Vue does not have — `previous`, the frozen outgoing generation — because a snapshot cannot capture a subtree the way Vue's `<Transition>` can hold on to its own child.

## The dissolve, and what a snapshot can show of it

A swap is one item identity (`swapKey`) replaced by another inside a default-mode `<Transition>` with **no `mode`** — that omission is the whole component: `out-in` would put an exit blank back between the generations, and `in-out` would stack two full-opacity copies. The item wrapper is a plain `div.hk-crossfade-item` carrying `data-crossfade-key`, both sides run `--duration-normal` with an ease-out curve, and the leaving copy also drops pointer events and is marked `inert` / `aria-hidden` for the exchange.

`appear` dissolves the item that is present at mount; it is off by default, because a first paint — a shell, a restored view — should never animate. `tag` picks the host element (`div` by default) and is applied as is in Vue; the mirror falls an empty string back to `div` so a broken element name can never render.

```hikari tsx
import { HkCrossfade } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "360px" };
const view = ref("summary");

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { view.value = view.value === "summary" ? "details" : "summary"; }}>
      Swap view
    </button>
    <HkCrossfade swapKey={view.value}>
      {view.value === "summary"
        ? <p>Summary: three open tasks.</p>
        : <p>Details: the tasks, their owners and their due dates.</p>}
    </HkCrossfade>
    <HkCrossfade swapKey="settings" disabled>
      <p>A synchronous swap: same DOM, no dissolve.</p>
    </HkCrossfade>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:360px",
        button { "data-action": "swap-view", "Swap view" }
        Crossfade {
            swap_key: "summary".to_string(),
            phase: CrossfadePhase::Entering,
            previous_key: Some("details".to_string()),
            previous: Some(rsx! { p { "Details: the tasks, their owners and their due dates." } }),
            children: rsx! { p { "Summary: three open tasks." } },
        }
        Crossfade {
            swap_key: "settings".to_string(),
            disabled: true,
            children: rsx! { p { "A synchronous swap: same DOM, no dissolve." } },
        }
    }
}
```

**The snapshot is a still frame, and the dissolve itself is not in it.** The Rust fence above draws one moment of the exchange — both generations in the cell, the frozen one under the incoming one — and the animation that would carry those two stills from opacity 1 to 0 and 0 to 1 is driven by the host runtime, never by the snapshot: the snapshot renders markup, it does not run transitions. The same holds for the mount dissolve of `appear` and for the enter sequencing described below; what the Rust column can pin is exactly what is observable in the DOM at one phase. In the card above, the second generation of the first crossfade is staged at `enter-from` (opacity 0) while the retained one sits at `leave-from`, and the second crossfade is the `disabled` path: one bare item, no ghost.

## The controlled phase (Rust) against the Transition hooks (Vue)

Vue drives this component from its rAF-gated `<Transition>` engine: `beforeEnter` / `beforeLeave` arm the reported-transition window and the swap-stall watchdog, `afterLeave` settles them, and the leaving copy is marked inert on the way out. tairitsu has no transition hooks, so the mirror turns that lifecycle into a **controlled `phase` prop** and lets the host be the clock:

- `enter` — a swap just armed: both generations staged at their `*-from` state.
- `entering` — the concurrent dissolve is running: incoming at `*-enter-to`, retained outgoing at `*-leave-to`.
- `leaving` — tail of the swap: only the outgoing generation still animates.
- `idle` — nothing in flight; no transition classes at all.

The mirror's class table for those states is the same set of `hk-crossfade-*` classes Vue's Transition writes, so the sheet needs no second dialect. Two further props reproduce paths Vue takes on its own: `suppressed` is the host's watchdog verdict (Vue's internal `suppress`), and `disabled` / `suppressed` both render the incoming generation **bare** — no transition classes, no ghost — which is exactly Vue's degraded render path.

**The host drives `previous`, and that is the biggest delta in the component.** Vue's `<Transition>` keeps the old rendered subtree mounted until `afterLeave`; the mirror cannot snapshot a subtree, so the host passes the frozen generation as `previous` plus `previous_key` and clears both when the leave settles. A ghost exists only while the phase is not `idle` and the two keys differ (a flip back to the same key, or an empty/absent previous key, leaves nothing behind) — and because an absent `previous` element still renders an **empty box**, the dissolve geometry survives a host that kept only the key.

```hikari tsx
import { HkCrossfade } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkCrossfade swapKey="billing" appear enter-delay={0}>
      <p>Billing address</p>
    </HkCrossfade>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        Crossfade {
            swap_key: "billing".to_string(),
            phase: CrossfadePhase::Idle,
            children: rsx! { p { "Billing address" } },
        }
        Crossfade {
            swap_key: "billing".to_string(),
            previous_key: Some("shipping".to_string()),
            previous: Some(rsx! { p { "Shipping address" } }),
            phase: CrossfadePhase::Enter,
            children: rsx! { p { "Billing address" } },
        }
    }
}
```

Both cards are stills of the same component one state apart: the first is a settled generation, the second is the pre-frame of a swap. `appear` on the Vue side and `phase: Idle` at mount on the Rust side are the same statement — "the content that is here now did not arrive by animating in". The mirror has no `appear` at all: a controlled host expresses a mount dissolve by starting at `Enter` instead of `Idle`, which is why the prop is absent from its table rather than ignored.

## Enter sequencing and the stall watchdog

`enterDelay` (ms, default `0`) holds the **enter** side at opacity 0 for a beat before its fade starts, so a height-changing swap can fade the old content out first and fade the new content in only once the box is ready. The applied delay is not a runtime style: it travels as the `--hk-crossfade-enter-delay` custom property on the host, which the sheet's enter rule reads after its shorthand `transition`. The prop itself only **widens the component's own budgets** — the watchdog and the reported-transition window — to cover the worst-case hold. [TransitionContainer](./transition-container.md) is the component that actually drives it.

The other half of the safety story is the swap-stall watchdog: the budget is `450ms` (`CROSSFADE_WATCHDOG_MS`) plus the non-negative `enterDelay`, which sits above any healthy completion of the dissolve. If the engine is wedged (rAF frozen, so the leaving item can never unmount), the sweep strips the frozen classes, removes the stale item and switches to synchronous rendering until the next `swapKey` re-arms the Transition.

Two asymmetries worth knowing before porting a host:

- **The delay property is set differently.** Vue sets `--hk-crossfade-enter-delay` on an **ancestor** from the outside and has to reset it to `0ms` after every swap, or a nested crossfade inside the slot inherits a whole stale beat. The mirror declares the property on its **own root, from `enter_delay`** — a nested crossfade then scopes its own hold, and only the host's outer value reaches it by inheritance.
- **The watchdog is data, not a timer.** In Rust, `crossfade_watchdog_budget_ms`, `crossfade_watchdog_should_remove` (frozen leave class **and** an item key that is no longer the active one) and `crossfade_retains_previous` are the budget, the sweep predicate and the retention rule; the host owns the clock that runs them.

```hikari tsx
import { HkCrossfade } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkCrossfade swapKey={1}>
      <p>A one-line answer, taller box arriving next.</p>
    </HkCrossfade>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        Crossfade {
            swap_key: "detail".to_string(),
            previous_key: Some("summary".to_string()),
            previous: Some(rsx! { p { "The summary that is on its way out." } }),
            phase: CrossfadePhase::Enter,
            enter_delay: 300.0,
            children: rsx! { p { "A longer detail pane, held at opacity 0 until the box has grown." } },
        }
    }
}
```

`enter_delay: 300.0` writes `--hk-crossfade-enter-delay:300ms` onto the mirror's own root and widens its budgets to `750ms` — the still frame is the **pre-frame**: the incoming content is in the cell, painted transparent by `-enter-from`, waiting for the hold to expire. The non-finite clamp is deliberate: `NaN` / infinities read as no hold, so a broken number can never park the content off screen.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `swapKey` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | — | ✓ |
| `tag` | `String` | `"div"` | — |
| `appear` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `enterDelay` | `Number` | `0` | — |

### Rust

**Props** — `Crossfade`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `swap_key` | `String` | `""` | Identity of the content on stage (Vue: `swapKey`, <code>String &#124; number</code>; the mirror keeps the string form and stamps it as `data-crossfade-key`). |
| `previous_key` | `Option<String>` | `None` | Key of the generation the host is still holding for the dissolve. |
| `previous` | `Option<Element>` | `None` | The frozen outgoing generation (Vue: the leaving vnode it manages). |
| `phase` | `CrossfadePhase` | `CrossfadePhase::Idle` | The controlled swap phase (see the header delta). |
| `enter_delay` | `f64` | `0.0` | Enter-side hold in ms (`--hk-crossfade-enter-delay`). |
| `disabled` | `bool` | `false` | No dissolve at all: the swap applies synchronously (Vue `disabled`). |
| `suppressed` | `bool` | `false` | The host's watchdog verdict (Vue's internal `suppress`): render the active generation bare until the next swap re-arms. |
| `tag` | `String` | `"div".to_string()` | Host element tag (Vue `tag`, default `div`). |
| `class` | `String` | `""` | Extra class appended after `hk-crossfade`. |
| `children` | `Element` | `(empty)` | The incoming generation's content (Vue: the default slot). |

<!-- api:end -->

## Accessibility

- The leaving generation is dead content and is taken out of **both** the tab order and the accessibility tree: `inert` plus `aria-hidden="true"` while it dissolves. Without that, a screen reader walks a stale duplicate of the pane for the length of the swap, and a Tab press can land inside a copy that is about to disappear.
- **The trade-off is focus.** A control focused inside the leaving item is blurred by the browser the moment `inert` lands — one `--duration` earlier than the unmount would have. A host that swaps a region the user is working in should move focus **first**, then change `swapKey`.
- **Reduced motion keeps the dissolve but shortens it**: under `prefers-reduced-motion: reduce` both transition rules fall back to `--duration-fast` (0.15s). A fade carries no movement, which is why the exchange is kept rather than removed. Hosts that drive the global `html[data-css-animations="0"]` switch pin every transition in their theme sheet; this component adds no variant for it.
- The host element is a plain `<div>` by default and carries no role, no name and no live semantics — announce "the view changed" yourself if the reader depends on hearing it. Nothing in the component is focusable: the Tab stops belong entirely to the slot content.
- `disabled` and the watchdog's `suppressed` path render a bare item with no transition classes, so there is no state in which content is invisible while waiting for an animation.

## Related components

- [DirectionalSwap](./directional-swap.md) — the same one-cell geometry plus a direction-aware travel; Vue only.
- [TransitionContainer](./transition-container.md) — this dissolve wrapped in a measured width/height morph, for swaps whose box changes.
- [ListTransition](./list-transition.md) — the keyed-list sibling: rows entering, leaving and closing the gap.
- [PhaseTransition](./phase-transition.md) — the older slot-per-state swap, with an `out-in` beat and a fixed fade.
- [PaneHolder](./pane-holder.md) — the alternative when panes must stay mounted instead of swapping.
- [Glow](./glow.md) and [Background](./background.md) — the Rust-only ambient effects: motion that lives outside any content swap.
