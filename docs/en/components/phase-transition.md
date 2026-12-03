---
title: PhaseTransition
icon: iteration-ccw
component:
  layer: layer2
  group: motion
  order: 180
  vue: HkPhaseTransition
  rust: PhaseTransition
---

# PhaseTransition

`HkPhaseTransition` is the state-machine swap: give it a `state` object with a `type`, and it renders the slot named after that type inside a `mode="out-in"` transition, keyed on the type plus the rest of the state. It is the small, older primitive for "this surface has named phases and each phase has its own markup" — loading, empty, error, done.

- Reach for it when the phases are already a closed set of slots and each phase's markup is written independently. The change is a short fade with a slide (`out-in`: the old phase leaves before the new one arrives), one phase at a time.
- It is **not** the same tool as [Crossfade](./crossfade.md). That one keeps both generations in one cell and dissolves with pure opacity; this one keys slots and runs a fade-plus-`translateY` with an exit beat between the two. If nothing must be clipped and you want no blank beat, Crossfade is the modern choice.
- It has no size choreography of its own — the box follows the phase's own content. A swap whose box must morph is [TransitionContainer](./transition-container.md).

## Import

```tsx
import { HkPhaseTransition, type PhaseState } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PhaseTransition, phase_transition_key
use hikari_components::prelude::*; // PhaseTransitionProps, rsx!, VNode
```

`PhaseTransition` is a plain function, `PhaseTransition(PhaseTransitionProps { … })`; inside `rsx!` every prop may be omitted — the phase name and the digest default to the empty string, and so does `content`, which then renders the wrapper around nothing. `phase_transition_key` is the public helper that builds the transition key, so a host can pin the same key derivation outside the component.

## Phases, slots and the key

`state` is `{ type, ... }`. The component looks up the slot named `state.type` and renders it with the whole state as its argument; if the slot does not exist it renders `null` — no wrapper, no error. The rendered content is wrapped in `div.hk-phase-content`, and the wrapper's key is `state.type` plus a JSON digest of the other fields, so a phase change re-keys the node and an unrelated field change inside the same phase re-keys it too.

Because the tree is `<Transition name="hk-phase" mode="out-in" appear>`, the first phase fades in on mount (`appear` is unconditional here), a change runs the outgoing phase's leave before the incoming phase's enter, and the sheet's curves are asymmetric on purpose: fast (0.15s) in both directions, `hk-phase-enter-from` at `translateY(8px)`, `hk-phase-leave-to` at `translateY(-8px)`.

```hikari tsx
import { HkPhaseTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "380px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const phase = ref("loading");

export default () => (
  <div style={frame}>
    <div style={buttons}>
      <button type="button" onClick={() => { phase.value = "loading"; }}>Loading</button>
      <button type="button" onClick={() => { phase.value = "ready"; }}>Ready</button>
      <button type="button" onClick={() => { phase.value = "empty"; }}>Empty</button>
    </div>
    <HkPhaseTransition state={{ type: phase.value, id: "inbox" }}>
      {{
        loading: () => <p>Loading the inbox…</p>,
        ready: () => <p>Twelve messages, two unread.</p>,
        empty: () => <p>Nothing here yet.</p>,
      }}
    </HkPhaseTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:380px",
        button { "data-phase": "loading", "Loading" }
        button { "data-phase": "ready", "Ready" }
        PhaseTransition {
            phase: "ready".to_string(),
            detail: "id:inbox".to_string(),
            content: rsx! { p { "Twelve messages, two unread." } },
        }
    }
}
```

**The snapshot is a still frame: the fade and the slide are not in it.** The Rust card draws the incoming phase as it looks between the two beats — the `hk-phase-content` wrapper exists, holds the `key`, and carries the phase's own content; the `hk-phase-*` classes and the `translateY` between them belong to a runtime that is executing a transition, which a snapshot does not do. The button row is inert decoration in the snapshot for the same reason: a snapshot never runs a click.

## What the Rust mirror does and does not carry

The mirror is an **adaptation**, and its file header says so. Three things are different by construction:

- **No named slots.** tairitsu rsx has no slot registry, so the caller passes the active phase's content as `content` (an element), not as one of several slots. The phase's own name still gets a `phase` prop, because it is part of the key.
- **The key digest is the caller's.** Vue computes `type + JSON.stringify(entries)` internally. The mirror has no runtime JSON reflection, so the host passes `detail` — its own digest of the same non-`type` fields — and the mirror keys on `phase + ":" + detail`, or on `phase` alone when `detail` is empty. That is what `phase_transition_key` does, and it is why the two forms are **not byte-identical** in their keys even when they are identical in their DOM.
- **No transition driver.** `tairitsu` has no `<Transition>` machinery, so the sheet's `.hk-phase-enter-active` / `-leave-active` classes have no automatic driver in Rust: on a key change the wrapper simply **remounts**, and a host that wants the fade must apply those classes itself. The CSS is still compiled and shipped in both forms, so the stylesheets match even though the behaviour does not.

The component also never blocks its content in either form: phases are exclusive by construction, so there is no stacking and no dead copy. That is the one place where this older primitive is *simpler* than the dissolve family — at the cost of the exit beat.

```hikari tsx
import { HkPhaseTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "380px" };
const failures = ref(0);

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { failures.value += 1; }}>Fail once more</button>
    <HkPhaseTransition state={{ type: failures.value === 0 ? "ready" : "error", attempt: failures.value }}>
      {{
        ready: () => <p>Synced.</p>,
        error: () => <p>Could not reach the server. Attempt {failures.value}.</p>,
      }}
    </HkPhaseTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:380px",
        PhaseTransition {
            phase: "error".to_string(),
            detail: "attempt:2".to_string(),
            content: rsx! { p { "Could not reach the server. Attempt 2." } },
        }
        PhaseTransition {
            phase: "error".to_string(),
            detail: "attempt:3".to_string(),
            content: rsx! { p { "Could not reach the server. Attempt 3." } },
        }
    }
}
```

The two cards above are the point of the key digest: same `type`, different other fields, therefore **two different keys** and two separate exchanges rather than one phase silently edited. The Vue example shows the same thing from the other side — the `attempt` field is part of the state, so each failure re-enters the error phase and replays its fade. In a still frame the two Rust cards are indistinguishable; the difference is carried by the keys inside `div.hk-phase-content`, not by the pixels.

## Reduced motion and the sheet

The sheet keeps the opacity cross-fade under `prefers-reduced-motion: reduce` and drops the `translateY` slide on both sides, shortening both tracks to `--duration-fast`. The host's global `html[data-css-animations="0"]` switch is handled by the host's own theme sheet, which pins these transitions like every other one — the media block exists for hosts that never wired the switch. In the Rust form none of this runs unless the host applies the classes, so a reduced-motion Rust host simply remounts without motion.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `state` | `Object as PropType<PhaseState>` | — | ✓ |

### Rust

**Props** — `PhaseTransition`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `phase` | `String` | `""` | Vue `state.type` — also the key prefix. |
| `detail` | `String` | `""` | Digest of the state's remaining fields (Vue: JSON of the `k:v` pairs that are not `type`). |
| `content` | `Element` | `(empty)` | The active phase's rendered content (Vue: the slot named `phase`). |

<!-- api:end -->

## Accessibility

- Phases are exclusive and the exchange is `out-in`, so at no point are two phases in the tree and reachable: there is no stale copy to read, no focus trap inside a ghost. The cost is the beat between the leave and the enter, during which the region is briefly empty.
- Nothing is announced. `div.hk-phase-content` has no role and no live-region behaviour, so a phase change from `loading` to `error` is invisible to a screen reader unless the error phase's own markup carries the message and the host puts a live region beside it.
- Focus is not managed: a control focused inside the outgoing phase is unmounted with it, and focus falls to `body`. Move focus into the incoming phase first if the reader was working inside the old one.
- **A missing slot renders nothing** — no wrapper, no fallback. In Vue that is a silent empty region, so keep a slot for every `type` your state machine can produce, or make sure an unknown phase is a deliberate blank. In Rust there are no slots to miss: `content` is whatever the host passed, and an omitted one is the same blank.
- Under reduced motion the exchange is a shortened fade with no translation; the content still changes state, and the remount-only Rust form changes instantly.

## Related components

- [Crossfade](./crossfade.md) — the same-position, pure-opacity dissolve with no exit beat; the modern replacement for most uses of this component.
- [TransitionContainer](./transition-container.md) — a content swap whose box is measured and morphed.
- [ListTransition](./list-transition.md) — keyed rows, when the "phases" are really a list whose members change.
- [PaneHolder](./pane-holder.md) — when the phases must stay mounted instead of being swapped.
