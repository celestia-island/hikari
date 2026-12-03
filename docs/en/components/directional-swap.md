---
title: DirectionalSwap
icon: arrow-right-left
component:
  layer: layer2
  group: motion
  order: 150
  vue: HkDirectionalSwap
---

# DirectionalSwap

`HkDirectionalSwap` is the direction-aware content exchange: panes slide in from one edge while they cross-fade out toward the other, so the motion says that the reader went **forward** or **back**. It is the vocabulary of a step flow, a wizard, an onboarding carousel and a source/preview toggle.

- Reach for it when the swap has a *direction*. If the change of content has no direction, [Crossfade](./crossfade.md) is the right primitive — and deliberately so: its contract is "pure opacity, never a transform", which every existing consumer depends on, so the travel lives in this second component instead of in a prop on that one.
- Like the dissolve, it stacks both generations in one grid cell, so the cell keeps the **taller** generation's height for the whole exchange and the surface can never collapse mid-animation. A swap between different-height panes still snaps at the frame the exchange starts and ends; the opt-in `animateHeight` is the answer, described below.
- The component is **Vue only**: `packages/components/src` ships no `DirectionalSwap`, so a Rust host has no mirror of it. The nearest Rust options are the dissolve in [Crossfade](./crossfade.md) and the measured morph in [TransitionContainer](./transition-container.md).

## Import

```tsx
import { HkDirectionalSwap, resolveSwapDirection, type SwapDirection } from "@celestia-island/hikari";
```

`HkDirectionalSwap` is a component; `resolveSwapDirection` and `SwapDirection` are named exports beside it. `resolveSwapDirection(order, previous, next)` turns the host's own sequence into `"forward"` / `"back"`: compare the two keys' positions in `order` and go back only when the next one sits earlier. Unknown positions on either side resolve **forward**, so a swap that is not a step (a tab, a mode toggle) still gets one consistent, repeatable direction instead of flickering between two.

## Direction, axis and travel

`direction` is data, not a class the host has to remember: forward enters from the end edge and leaves through the start edge, back mirrors it, and the choice reaches the DOM as `data-direction` on the host root. `axis` (`horizontal` by default, or `vertical` for stacked surfaces) goes on as `data-axis`, and the stylesheet — not the component — owns the geometry: one rule set per axis, so horizontal and vertical share a single pair of custom properties.

RTL mirrors the horizontal vocabulary again: under `[dir="rtl"]` forward travels the other way on screen, which is what "the reader moved forward" means in a right-to-left layout.

```hikari tsx
import { HkDirectionalSwap } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "360px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const step = ref(1);

export default () => (
  <div style={frame}>
    <div style={buttons}>
      <button type="button" onClick={() => { step.value = 1; }}>Back</button>
      <button type="button" onClick={() => { step.value = 2; }}>Next</button>
    </div>
    <HkDirectionalSwap swapKey={step.value} direction={step.value === 2 ? "forward" : "back"}>
      {step.value === 2
        ? <p>Step two: pick a region.</p>
        : <p>Step one: name the workspace.</p>}
    </HkDirectionalSwap>
    <HkDirectionalSwap swapKey="detail" direction="back" axis="vertical" travel={12}>
      <p>Vertical, back, a shorter travel.</p>
    </HkDirectionalSwap>
  </div>
);
```

`duration` is the exchange length in ms (family default 300) and `travel` the distance in px (default 24 — deliberately small: a change of position, not a page slide). Both are written onto the host as inline custom properties (`--hk-swap-duration`, `--hk-swap-travel`), which is how the stylesheet's rules and the height tween read one clock. The second swap above shows `axis="vertical"` with `travel={12}`, a `back` swap on a different axis and a shorter travel; the direction and axis attributes are what the preview shows as data, and the travel itself is an animation the preview cannot hold still.

## Heights, the opt-in height tween, and the swap event

The grid guarantees one thing and it has a cost: the cell keeps the **taller** generation for the whole exchange, so a swap between panes of different heights snaps — taller the moment the exchange starts, shorter the frame it ends. `animateHeight` (opt-in, default off) softens exactly that: the wrapper is frozen at the height it had before the incoming copy inserted, tweens to the incoming generation's **own** height over the same duration and easing as the travel, and releases back to `auto` once both the enter has settled and no leaving copy remains.

Two contracts the tween assumes of its host: the host does not pin `height` / `min-height` on `.hk-dswap-item` (the read un-stretches the item, and a pin defeats it — size the pane, the item's child instead), and the host is border-box with no padding or border of its own (the reads are `getBoundingClientRect` figures, written into `height`). The mechanism is a forced-layout sandwich around the two writes, with **no animation frames anywhere** — a frame-gated target write starves in background tabs.

`swap` fires once the exchange settles, with `{ key, previous, direction }`, so a host can hand its scrollers and its focus management the same vocabulary.

```hikari tsx
import { HkDirectionalSwap, resolveSwapDirection, type SwapDirection } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const order = ["name", "region", "review"];
const current = ref("name");
const last = ref<string | null>(null);
const previous = ref("name");

const go = (next: string) => {
  previous.value = current.value;
  current.value = next;
};

export default () => (
  <div style={frame}>
    <div style={buttons}>
      <button type="button" onClick={() => { go("region"); }}>Region</button>
      <button type="button" onClick={() => { go("review"); }}>Review</button>
    </div>
    <HkDirectionalSwap
      swapKey={current.value}
      animateHeight
      direction={resolveSwapDirection(order, previous.value, current.value)}
      onSwap={(payload: { key: string | number; previous: string | number; direction: SwapDirection }) => {
        last.value = `Settled on ${payload.key} from ${payload.previous} (${payload.direction})`;
      }}
    >
      <p>Pane: {current.value}</p>
    </HkDirectionalSwap>
    <p>{last.value ?? "No swap has settled yet."}</p>
  </div>
);
```

The example keeps the direction on the host side on purpose — that is the contract — by remembering the previous key beside the current one and handing both to `resolveSwapDirection`; the settled line shows what the `swap` payload carries. **Neither example on this page has a Rust fence**, and none can: `packages/components/src` ships no `DirectionalSwap`, so there is no Rust form to render and no still frame to draw — the only answers the Rust column has for this component are the dissolve in [Crossfade](./crossfade.md) and the morph in [TransitionContainer](./transition-container.md).

## The leaving copy is dead content, and reduced motion keeps the fade

The outgoing copy is marked `inert` + `aria-hidden` for the exchange (restored if the leave is cancelled), so a frozen duplicate of a pane never stays reachable by Tab or by a screen reader's virtual cursor, and the stylesheet makes it `pointer-events: none` for the mouse. The stylesheet also keeps the one thing the grid cannot express — `overflow: clip` — so a pane that is taller than the shrinking box slides out through it instead of overflowing.

Under `prefers-reduced-motion: reduce` the fade is kept and the travel is dropped: the component zeroes `--hk-swap-travel` for the swap and the media query sets both `transform` rules to `none`, and the height tween is skipped entirely (a zero duration is the "snap" preference, not a broken tween). Reads happen **per swap**, so an OS setting changed mid-session is honoured on the next exchange. The host's global `html[data-css-animations="0"]` switch behaves the same way.

Vue's rAF-gated `<Transition>` can wedge the same way it does around [Crossfade](./crossfade.md), so this component carries the same shape of stall watchdog: after the window expires with a frozen leaving item, the item is swept, the explicit height (if a tween was armed) is released and the wrapper is dropped, so keys apply synchronously from then on. `disabled` is the manual version of that escape hatch. A faster follow-up swap interrupts a running tween rather than restarting it: the tween stays armed at its mid-state and the next exchange re-freezes from there, so no jump is visible.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `swapKey` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | — | ✓ |
| `direction` | `String as PropType<SwapDirection>` | `"forward"` | — |
| `axis` | <code>String as PropType&lt;"horizontal" &#124; "vertical"&gt;</code> | `"horizontal"` | — |
| `duration` | `Number` | `300` | — |
| `travel` | `Number` | `DEFAULT_TRAVEL_PX` | — |
| `disabled` | `Boolean` | `false` | — |
| `animateHeight` | `Boolean` | `false` | — |
| `tag` | `String` | `"div"` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `swap` | <code>{ key: string &#124; number; previous: string &#124; number; direction: SwapDirection }</code> |

<!-- api:end -->

## Accessibility

- The exchange is announced by nothing: the incoming pane's content is what a reader reaches, but no live region fires and no name changes. If the reader must know "you moved to step three", say it in the pane's own heading or the host's status line.
- Focus is **not** moved for you, and the leaving copy is inert, so a control focused inside the pane that is leaving loses focus the moment the attribute lands. Move focus into the incoming pane before you change `swapKey`; the `swap` event is the moment the exchange has settled, not the moment focus should move.
- Reduced motion drops the translation but keeps the fade, because translation is the part motion-sensitive readers ask to be spared and the fade still carries the change of state. The height tween is skipped under the same preference: the snap **is** the reduced-motion contract there.
- The host element carries `data-direction` / `data-axis` as data. Nothing depends on them for meaning; they are a styling hook, not an accessible description.
- `disabled` renders a bare item with no transition classes, so the swap is synchronous and no content is ever parked at opacity 0 waiting for an animation that will not run.

## Related components

- [Crossfade](./crossfade.md) — the same-position dissolve with no travel, and the Rust-mirrored counterpart of this component's geometry.
- [TransitionContainer](./transition-container.md) — the measured box morph, when the swap changes the container's size rather than only its content.
- [ListTransition](./list-transition.md) — the keyed-list sibling, for rows rather than for one pane.
- [PaneHolder](./pane-holder.md) — for panes that must stay mounted while another is on screen, which this keyed swap cannot do.
