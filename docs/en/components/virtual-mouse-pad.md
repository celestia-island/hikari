---
title: VirtualMousePad
icon: mouse
component:
  layer: layer3
  group: window-desktop
  order: 170
  vue: HkVirtualMousePad
---

# VirtualMousePad

`HkVirtualMousePad` is the touch plane of the virtual mouse: a drag across its surface moves the pointer the host already owns, and the three mouse buttons either ride beside that pointer or sit in the host's dock. It never creates pointer state of its own — the host passes the one `useVirtualPointer` instance it already drives, and the pad turns gestures into that state's transitions.

- Reach for it when the remote screen is driven by a pointer that MOVES with the finger instead of BEING the finger (the virtual-mouse model, not direct touch).
- It is a gesture surface and a button seat, nothing else: no session, no transport, no frame.
- This component is **Vue only** — the Rust crate has no remote-input surface.

## Import

```tsx
import { HkVirtualMousePad, useVirtualPadGestures, useVirtualPointer, type VirtualPadGestureOptions } from "@celestia-island/hikari";
```

`HkVirtualMousePad` takes five props and one event:

- `mode` (`"follow"` or `"planar"`, required) picks the interaction model;
- `pointer` (a `UseVirtualPointer`, required) is the host's ONE pointer state machine;
- `viewport` (a `RemoteViewport`, required) is the remote pixel space the pointer lives in;
- `buttonsTarget` (an `HTMLElement`, optional) is where a planar pad's three-button seat renders — typically a seat in the dock bar.
- `gestures` ("move" or "full", default "move") picks the gesture grammar: "move" is the move-only surface described above, "full" adds tap, hold, hold-drag and mouse-drag handling;
- `activity` is emitted on every pointerdown inside the pad root (in either mode), including inline lobe buttons; a teleported `buttonsTarget` seat sits outside the root and never emits it.

## The two models

**follow** composes `HkVirtualCursor` and turns its optional middle lobe on: the three buttons ride right beside the pointer, where the thumb already is.

**planar** is move-only everywhere: the whole surface drags the pointer and the buttons are exposed through the scoped `buttons` slot. The slot hands the host `press(mask, down, pointerId?)`, `held` (the live mask) and `pressed` (the bits this pad pressed); `press` runs the pad's own one-holder-per-bit path and accepts only `MASK_LEFT` / `MASK_MIDDLE` / `MASK_RIGHT` — any other bit is ignored. Pass `buttonsTarget` — the element of the seat the host keeps in its dock bar — and the seat is teleported there; without a target the buttons render inline and a standalone demo stays usable. A shape switch back to `follow`, a cleared target, or a target that left the document releases the bits this pad still holds, so a seat that disappears cannot strand a remote button. With the origin `pointerId`, the pad's window pointerup/cancel also releases a host button that unmounts mid-press; without one, that release is the host's.

The slot payload is the exported `HkVirtualMousePadButtonsSlot`: `press(mask, down, pointerId?)` (the three button masks only), `held` (the live mask) and `pressed` (the bits this pad pressed). A press carrying the origin `pointerId` is also released by the pad's window pointerup/cancel when the host unmounts its button mid-press; without one, that particular release is the host's.

```tsx
import { MASK_LEFT, type HkVirtualMousePadButtonsSlot } from "@celestia-island/hikari";

// A host button styled through the seat slot:
const seatSlot = (slot: HkVirtualMousePadButtonsSlot) => (
  <button
    type="button"
    aria-pressed={(slot.pressed & MASK_LEFT) !== 0}
    onPointerdown={(event) => slot.press(MASK_LEFT, true, event.pointerId)}
    onPointerup={() => slot.press(MASK_LEFT, false)}
  >
    left
  </button>
);
```

```hikari tsx
import { HkVirtualMousePad, useVirtualPointer } from "@celestia-island/hikari";
import { defineComponent, ref } from "vue";
import type { CSSProperties } from "vue";

export default defineComponent({
  name: "VirtualMousePadDemo",
  setup() {
    const viewport = ref({ width: 1280, height: 720 });
    const readout = ref("no frames yet");
    const pointer = useVirtualPointer(viewport, {
      pointer: (x: number, y: number, buttons: number) => {
        readout.value = `${x}, ${y} · buttons ${buttons}`;
      },
      wheel: () => {},
    });
    const surface: CSSProperties = { position: "relative", height: "280px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };
    return () => (
      <div>
        <div style={surface}>
          <HkVirtualMousePad mode="follow" pointer={pointer} viewport={viewport.value} />
        </div>
        <p>{readout.value}</p>
      </div>
    );
  },
});
```

The example paints a dimensionless "session surface" with `position: relative` because the pad is an absolute overlay: it covers its containing block, and that box is what every drag is scaled from.

## Pointer gestures

`gestures="full"` adds the complete pointer grammar remote-desktop pads share; the pad implements it with the exported `useVirtualPadGestures` composable, which drives the same `useVirtualPointer` state:

- a touch TAP — released within `TAP_MAX_MS` and with less than `TAP_MAX_TRAVEL_PX` travel — sends one transient LEFT click pair through `pointer.click`;
- a touch MOVE that passes the travel threshold before the hold elapses is the touchpad move: it nudges with no button bit;
- a still hold that lasts `LONG_PRESS_MIN_MS` and is then lifted sends one transient RIGHT click pair;
- a hold that moves after `LONG_PRESS_MIN_MS` becomes a LEFT-button drag: the pad presses LEFT once, nudges with the bit held, and releases it on pointerup or pointercancel;
- a physical mouse's primary press starts a LEFT-button drag immediately, and a secondary button's release does not end it.

Ownership and identity follow the one-holder-per-bit rule: the recogniser presses a bit only when no other surface already holds it, releases only the bits it pressed, and keys the gesture to its `pointerId` so a second finger never joins or ends the first drag. Window blur, a hidden document, `lostpointercapture`, `pointercancel` and a gesture-mode change all release only the recogniser's own bits and dispose the gesture; a press on a button is left to that button. The `activity` event fires on every pointerdown inside the pad root in either mode — inline lobes included, a teleported `buttonsTarget` seat excluded — so the host can hand keyboard focus back to its canvas.

The composable signature is `useVirtualPadGestures(host, pointer, enabled, opts?)`: `host` is the pad element ref, `pointer` is the host's `UseVirtualPointer` or a getter returning it (resolved when each gesture starts, so a swapped pointer prop is followed), `enabled` gates the grammar, and the optional `{ longPressMs, tapMaxMs, travelPx }` thresholds default to the shared `LONG_PRESS_MIN_MS`, `TAP_MAX_MS` and `TAP_MAX_TRAVEL_PX` constants. It returns `{ reset() }`, which drops an in-flight gesture and releases its bits.

## One pointer state, one holder per bit

The pad produces three kinds of transition, all through the pointer the host passes in: `state` is read (the cursor position and the held bits), `nudge` is called from a drag, and `press` is called from a button lobe. The host's sinks therefore see every frame — a partial second state machine would fork the truth, which is why the pad takes `pointer` as a prop instead of calling the composable itself.

The pad never takes over a bit another surface already holds: a press is emitted only while the pad's own `pressedHere` set is empty for that bit (another surface holds it), and a release is emitted only for a bit this pad actually pressed. The `RemoteButtonActions` contract on the host side unions every holder before it sends a wire frame — one holder per bit.


The planar example seats the three buttons in a dock-like bar and drives them through a real `buttonsTarget` ref.

```hikari tsx
import { HkVirtualMousePad, useVirtualPointer } from "@celestia-island/hikari";
import { defineComponent, ref } from "vue";
import type { CSSProperties } from "vue";

export default defineComponent({
  name: "PlanarPadDemo",
  setup() {
    const seat = ref<HTMLElement | null>(null);
    const viewport = ref({ width: 1280, height: 720 });
    const readout = ref("no frames yet");
    const pointer = useVirtualPointer(viewport, {
      pointer: (x: number, y: number, buttons: number) => {
        readout.value = `${x}, ${y} · buttons ${buttons}`;
      },
      wheel: () => {},
    });
    const surface: CSSProperties = { position: "relative", height: "260px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };
    const bar: CSSProperties = { display: "flex", gap: "6px", marginTop: "8px" };
    return () => (
      <div>
        <div style={surface}>
          <HkVirtualMousePad
            mode="planar"
            pointer={pointer}
            viewport={viewport.value}
            buttonsTarget={seat.value}
          />
        </div>
        <div style={bar} ref={seat} />
        <p>{readout.value}</p>
      </div>
    );
  },
});
```
<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `mode` | <code>String as PropType&lt;"follow" &#124; "planar"&gt;</code> | — | ✓ |
| `pointer` | `Object as PropType<UseVirtualPointer>` | — | ✓ |
| `viewport` | `Object as PropType<RemoteViewport>` | — | ✓ |
| `buttonsTarget` | <code>Object as PropType&lt;HTMLElement &#124; null&gt;</code> | `null` | — |
| `gestures` | <code>String as PropType&lt;"move" &#124; "full"&gt;</code> | `"move"` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `activity` | — |

<!-- api:end -->

## Accessibility

- The pad root is a labelled `group` ("Virtual mouse pad").
- A drag is pointer-only, and that is honest: keyboard users drive the remote pointer through the host's own focusable controls, not through a touch plane.
- The three seat buttons are real buttons with localized accessible names, and a held button exposes `data-held` so the pressed state is visible without relying on color alone.
- In `planar` mode the buttons are the host's dock seat, so their focus order follows the dock's, not the pad's.

## Related components

- [VirtualCursor](./virtual-cursor.md) — the rendered pointer this pad's follow mode composes.
- [RemoteInputDock](./remote-input-dock.md) — the dock bar whose seat hosts the planar buttons.
- [VirtualKeyboard](./virtual-keyboard.md) — the key half of the same remote-control surface.
