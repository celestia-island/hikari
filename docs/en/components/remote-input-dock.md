---
title: RemoteInputDock
icon: gamepad-2
component:
  layer: layer3
  group: window-desktop
  order: 140
  vue: HkRemoteInputDock
---

# RemoteInputDock

`HkRemoteInputDock` is the remote-control dial: a floating button pinned to a corner above a remote-session surface that expands into the remote-input control card — a pointer-mode switch (direct touch or virtual mouse), a pad of left / middle / right hold-buttons, wheel up and wheel down taps, and a slot for the host's own view controls.

It is the phone-and-desktop answer to one interaction: hold a pad button with one thumb while the other works the canvas. The dock owns no pointer state and no transport — it reports button bits and wheel notches into an `actions` object the host supplies, and the host decides what they mean.

- Reach for it whenever the surface under the dock is a remote screen driven by a session: a remote desktop, a node console, a media panel with a pointer.
- The dock is a control surface, not a session itself: nothing here opens a connection or renders a frame.
- This component is **Vue only** — the Rust crate has no remote-input surface.
- The same component also wears a SECOND shape, the dock bar: pass `items` and the floating dial becomes a bottom row of icon seats, each opening an anchored popover whose content is a named slot. Pass `collapsed` and either shape mills down to a thin bottom-edge handle — the takeover state of a remote session.

## Import

```tsx
import {
  HkRemoteInputDock,
  MASK_LEFT,
  MASK_MIDDLE,
  MASK_RIGHT,
  type RemoteButtonActions,
} from "@celestia-island/hikari";
```

`HkRemoteInputDock` takes eight props and three v-models:

- `mode` (`"direct"` or `"virtual"`, default `"direct"`) is `v-model:mode` — the component emits `update:mode` and never changes it itself;
- `actions` (`RemoteButtonActions | null`, default `null`) is the host's transport closure. When it is absent the pad renders **disabled**;
- `hidden` (default `false`) hides the whole dock, e.g. when there is no live session;
- `items` (`HkRemoteDockItem[]`, default `[]`) is the dock-bar seat list. An empty list keeps the dial shape, so an existing consumer is untouched;
- `collapsed` (default `false`) is `v-model:collapsed` — the milled state. Expanding from the handle emits `false`; Escape or an outside pointerdown emits `true`;
- `sheetOnMobile` (default `false`) is forwarded to each seat's `HkPopover`: on mobile-width viewports (<768px) an opened seat panel docks as a bottom sheet — clickable scrim, `aria-modal` panel, title band with close — instead of the anchored popover. Desktop widths and the v1 dial card are unchanged.
- `open` (default `undefined`) is `v-model:open` — the host-owned open seat key. When omitted the dock keeps its internal single-open-seat state; when passed (including `null`) the dock follows the prop and user actions emit `update:open` instead of mutating, so a host can auto-open a seat such as the keyboard on connect;
- `popPadding` (default `undefined`) forwards a shared container-padding step to every seat's `HkPopover` (`padding`). Unset keeps the popover's own inset exactly; any `HkPad` step (`"none"`, `"xs"`, `"sm"`, `"md"`, `"lg"`) gives the panel body that standard content frame without a host CSS override.

The default slot is the host's own view controls (fit/fill, a landscape lock), rendered as a row inside the card under the pad — or, in the dock-bar shape, as the bar's leading seat.

## The transport contract

`RemoteButtonActions` has exactly two methods, and both are deliberately naive:

- `setButtons(padHeldMask)` receives the **pad's own held bits** — the absolute mask of what the pad is holding right now — on every transition. It is *not* the global pressed set. A host must union it with every other holder (a virtual pointer's own held state, another surface's hold) before it sends a wire frame; forwarding it verbatim releases a co-resident holder's bit.
- `wheel(units)` receives vertical notches at the host's current pointer position; positive scrolls up, away from the operator.

The mask convention is the UI mask the node-console canvas already speaks: bit 0 left, bit 1 **middle**, bit 2 right — exported as `MASK_LEFT` / `MASK_MIDDLE` / `MASK_RIGHT`. It is deliberately *not* the VNC mask (where bit 1 is right); a host riding a VNC-shaped transport remaps at its own boundary.

```hikari tsx
import { HkRemoteInputDock, MASK_LEFT, MASK_MIDDLE, MASK_RIGHT, type RemoteButtonActions } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const wire = ref("idle");
const actions: RemoteButtonActions = {
  setButtons: (mask: number) => {
    const held = [MASK_LEFT, MASK_MIDDLE, MASK_RIGHT].filter((bit) => (mask & bit) !== 0).length;
    wire.value = `${held} button(s) held (mask ${mask})`;
  },
  wheel: (units: number) => { wire.value = `wheel ${units > 0 ? "up" : "down"}`; },
};

const surface: CSSProperties = { position: "relative", height: "280px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };

export default () => (
  <div style={surface}>
    <p style={{ color: "#e6edf3", margin: "12px" }}>{wire.value}</p>
    <HkRemoteInputDock actions={actions} />
  </div>
);
```

The example paints a dark, deliberately dimensionless "session surface" because the dock positions itself `absolute` against its containing block: the box with `position: relative` is what it anchors to, and without one it would fly to the nearest positioned ancestor.

## Hold semantics: the pad, the wheel and the dismissal

The three pad buttons are pointer-only: `pointerdown` presses, and `pointerup`, `pointerleave` and `pointercancel` all release. Every transition sends the pad's current held mask through `setButtons`, so a drag off the button releases it — the remote never keeps a button latched because the pointer left the element.

Holding a pad keeps the card open: the outside-`pointerdown` dismissal **stands down** while any pad bit is held. That is the flagship phone flow — one thumb holds, the other works the canvas — and it is the reason the dismissal is not a plain `click`-outside handler.

Every teardown path force-releases: Escape, `hidden` flipping true while open, and unmounting all zero the held bits and send `setButtons(0)`. A removed button can therefore never leave the remote latched. The `actions` object vanishing mid-gesture (a dropped session) releases too, because the disabled pad would otherwise swallow the `pointerup` that ends the hold.

The wheel buttons are ordinary clicks: `↑` sends `wheel(1)` and `↓` sends `wheel(-1)`.

```hikari tsx
import { HkRemoteInputDock, type RemoteButtonActions } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const live = ref(true);
const log = ref<string[]>([]);
const actions = ref<RemoteButtonActions | null>({
  setButtons: (mask: number) => { log.value = [...log.value, `buttons ${mask}`]; },
  wheel: (units: number) => { log.value = [...log.value, `wheel ${units}`]; },
});

const surface: CSSProperties = { position: "relative", height: "300px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };

export default () => (
  <div style={surface}>
    <button type="button" style={{ margin: "12px" }} onClick={() => { live.value = !live.value; actions.value = live.value ? actions.value : null; }}>
      {live.value ? "drop the session" : "restore the session"}
    </button>
    <p style={{ color: "#e6edf3", margin: "12px" }}>{log.value.join(" · ") || "nothing wired yet"}</p>
    <HkRemoteInputDock actions={actions.value} />
  </div>
);
```

Dropping the session nulls `actions`; the pad goes disabled and any hold is released with a final `buttons 0` in the log. That is the live-session failure path, made visible.

## Modes, the hidden dial and the host slot

The mode switch is a real `radiogroup`: two buttons with `role="radio"`, `aria-checked`, a roving tabindex (only the active one is a Tab stop) and arrow-key handling — Left and Right toggle between the two modes and call `update:mode`. The component never stores the choice, so the host's `v-model` is the truth.

`hidden` renders nothing at all (the component returns `null`), and flipping it true while the card is open closes the card first — releasing every held bit and standing the document listeners down, so an invisible dock cannot keep swallowing Escape for the whole app.

The `Escape` and outside-`pointerdown` listeners are on `document` in the **capture** phase, which is what lets the dock close before an ancestor modal reacts; Escape calls `preventDefault` and `stopPropagation` while the dock is open and not hidden.

The default slot renders inside the card's own row, under the pad — the place for fit/fill, a landscape lock or any other view control the owning surface adds.

## The dock bar (`items`) and the milled handle (`collapsed`)

A dock-bar seat is host vocabulary — the dock knows how to BE a dock and nothing about what a seat does:

- `key` — the seat's stable identity;
- `icon` — a component (lucide-vue-next carries the set);
- `label` — the seat's accessible name and its popover title (the host localizes it);
- `disabled` — optional; the seat cannot open its popover;
- `popover` — the NAME OF THE SLOT the dock renders inside that seat's popover.
- `active` — optional; persistent selected highlight (the open seat counts as active too);
- `badge` — optional corner count badge `{ count, max?, label? }` rendered through `HkCornerBadge`; decorative unless the host supplies `label`.

The dock renders one `HkPopover` per seat, anchored above the button (`placement="top"`), and keeps exactly one open at a time. The component ships no panel of its own: a mode picker, a clipboard history, a file browser — every panel is host content, and the house pattern for a mode picker inside one of these popovers is `HkTabs variant="segmented"` (a segmented radiogroup), never a new control.

Each seat is an `HkIconButton` wrapped in the standard `HkTooltip` whose text is the seat's `label`, and the v1 dial carries the same tooltip for its accessible name. The open panel's content is bounded inside the popover (`max-height: min(60dvh, 32rem)`, `overflow-y: auto`, `overscroll-behavior: contain`), so a tall host panel — the virtual keyboard with its extra zones, a long history — scrolls internally instead of spilling over the screen; `HkPopover`'s own panel stays untouched for other consumers.

`collapsed` mills either shape into a ~6px strip flush on the host's bottom edge, full host width, labelled "Show remote tools". A press on that strip (mouse, pen and touch alike) expands the dock and emits `update:collapsed(false)`; hovering it only brightens the bar (the remote machine's taskbar shares that edge, so a hover expansion would cover the picture); Escape or an outside pointerdown collapses the grab and emits `update:collapsed(true)`. A milled dock never expands from an unrelated interaction — the handle is what opens it; keyboard focus on the handle is the documented second opener and moves focus to the first control. The dock swallows Escape only when the key is aimed at the dock or at its open seat panel; a key pressed elsewhere is delegated onward, so a grab never steals Esc from the focused remote.

```hikari tsx
import { HkRemoteInputDock, type RemoteButtonActions } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const mode = ref<"direct" | "virtual">("direct");
const actions: RemoteButtonActions = { setButtons: () => {}, wheel: () => {} };
const surface: CSSProperties = { position: "relative", height: "300px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };

export default () => (
  <div style={surface}>
    <p style={{ color: "#e6edf3", margin: "12px" }}>mode: {mode.value}</p>
    <HkRemoteInputDock
      actions={actions}
      mode={mode.value}
      onUpdate:mode={(next: "direct" | "virtual") => { mode.value = next; }}
    >
      <button type="button" style={{ fontSize: "12px" }}>Fit</button>
    </HkRemoteInputDock>
  </div>
);
```


The bar example below is the new shape end to end: two seats with slot panels, and a collapsed mill the reader can expand by hand.

```hikari tsx
import { HkRemoteInputDock, type HkRemoteDockItem } from "@celestia-island/hikari";
import { Keyboard, Mouse } from "lucide-vue-next";
import { h, ref } from "vue";
import type { CSSProperties } from "vue";

const items: HkRemoteDockItem[] = [
  { key: "keyboard", icon: Keyboard, label: "Keyboard", popover: "keyboard-panel" },
  { key: "pointer", icon: Mouse, label: "Pointer", popover: "pointer-panel" },
];
const collapsed = ref(true);
const panel: CSSProperties = { display: "grid", gap: "6px", fontSize: "12px" };
const surface: CSSProperties = { position: "relative", height: "260px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };

export default () => (
  <div style={surface}>
    {h(
      HkRemoteInputDock,
      {
        items,
        collapsed: collapsed.value,
        "onUpdate:collapsed": (next: boolean) => { collapsed.value = next; },
      },
      {
        "keyboard-panel": () => h("div", { style: panel }, "keyboard panel"),
        "pointer-panel": () => h("div", { style: panel }, "pointer panel"),
      },
    )}
  </div>
);
```
<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `mode` | <code>String as PropType&lt;"direct" &#124; "virtual"&gt;</code> | `"direct"` | — |
| `actions` | <code>Object as PropType&lt;RemoteButtonActions &#124; null&gt;</code> | `null` | — |
| `hidden` | `Boolean` | `false` | — |
| `items` | `Array as PropType<HkRemoteDockItem[]>` | `() => []` | — |
| `collapsed` | `Boolean` | `false` | — |
| `sheetOnMobile` | `Boolean` | `false` | — |
| `open` | <code>String as PropType&lt;string &#124; null&gt;</code> | `undefined` | — |
| `popPadding` | `String as PropType<HkPad>` | `undefined` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:mode` | <code>"direct" &#124; "virtual"</code> |
| `update:collapsed` | `boolean` |
| `update:open` | <code>string &#124; null</code> |

<!-- api:end -->

## Seat state: active, badge and the controlled open

`active` marks a seat as persistently selected, and the primary seat variant follows either that flag or an open popover — a seat counts as active while its panel is open and keeps the highlight after it closes when the host sets `active`. An active seat renders `data-active="true"` and `aria-current="true"`, because the seat opens a panel and the current-destination semantics fit.

`badge` renders a standard corner count mark through the `HkCornerBadge` primitive: the mark caps at `max` ("9+") and hides at zero. It stays decorative (aria-hidden) unless the host supplies `label`, which names the count for assistive technology.

`open` is `v-model:open`: leave it out and the dock keeps its internal single-open-seat state, while a bound `open` follows the prop and seat presses, Escape and outside dismissal emit `update:open` (a close emits `null`). `popPadding` forwards a shared container-padding step (`none`, `xs`, `sm`, `md`, `lg`) to every seat popover, and on phone-width viewports (<768px) the bar stays on one row with compact 32px seats, horizontal scrolling and a hidden scrollbar.

## Accessibility

- The dial is a `<button>` with `aria-expanded` and the accessible name "Remote input". The mode buttons carry only `aria-checked` (the `role="radio"` contract), so the chosen mode's name reaches assistive technology through the radiogroup ("Pointer mode"), not through a separate status line.
- The mode radiogroup advertises Left / Right arrow behaviour but implements no Home / End and no wrap key handling beyond the swap; both keys simply flip the current mode.
- The pad buttons are **pointer-only**: they respond to `pointerdown` / `pointerup`, not to `click` or to a keyboard press. A keyboard user can focus them (they are real buttons) but activation does nothing, which is an honest limitation of a hold gesture rather than an oversight. The wheel buttons, by contrast, are ordinary `onClick` handlers and do work from the keyboard.
- The pad and the mode group are two labelled `group`s inside the card, so the card announces "Remote input controls" and its two clusters with their own names.
- When `actions` is absent the pad buttons are `disabled`, which removes them from the Tab order and announces them as unavailable — the dock does not merely look inert.
- Every icon-only seat and the dial are wrapped in the standard `HkTooltip` (the `HkIconButtonGroup` pattern), so the seat's accessible `label` is also its hover hint; the seat's own `aria-label` stays the accessible name.
- Escape closes the card and calls `preventDefault` + `stopPropagation` while the backdrop listener is armed; a hidden dock swallows nothing. The focus path is the browser's default: nothing is trapped and nothing is restored.
- The dock is `position: absolute` with a z-index of 3, above the session surface and above the virtual cursor — it is chrome over the surface, so it takes pointer events that would otherwise drive the session underneath its own area.

## Related components

- [VirtualKeyboard](./virtual-keyboard.md) — the on-screen keyboard a dock seat usually opens in its popover.
- [VirtualMousePad](./virtual-mouse-pad.md) — the pointer plane whose planar buttons seat in this dock's bar.
- [DockBar](./dock-bar.md) — the general floating tool bar for a session surface, when the controls are not a remote-input pad.
- [Fab](./fab.md) — the floating action button grammar this dock's dial follows.
