---
title: VirtualCursor
icon: mouse-pointer-2
component:
  layer: layer3
  group: window-desktop
  order: 150
  vue: HkVirtualCursor
---

# VirtualCursor

`HkVirtualCursor` is the rendered half of a remote mouse: a pointer overlay that sits on top of a remote screen's display box and draws the pointer glyph at the pointer's **remote** coordinates, plus two real touch targets — the left and right button lobes — that let a phone without mouse buttons click.

- Reach for it when a host owns the pointer state (a `useVirtualPointer` loop, or the whole dock a remote-control page assembles) and needs it painted over the remote surface; the component itself is presentation plus lobes and never talks to a transport.
- The coordinates are percentages of the viewport, so letterbox or fill transforms of the underlying canvas carry the glyph along with the pixels; positions arrive as remote pixels and the mapping is the component's.
- A whole remote-control bar — arrow pad, wheel notch, keyboard toggle — is the dock, `HkRemoteInputDock`; this page covers only the cursor surface.

## Import

```tsx
import { HkVirtualCursor, MASK_LEFT, MASK_MIDDLE, MASK_RIGHT } from "@celestia-island/hikari";
import type { RemoteViewport, VirtualCursorSize } from "@celestia-island/hikari";
```

`MASK_LEFT` (`0b001`), `MASK_MIDDLE` (`0b010`) and `MASK_RIGHT` (`0b100`) are the same button mask the remote wire uses; `buttons` takes the live mask and `press` reports a single bit going down or up.

## Position and the percentage mapping

`x` and `y` are required and are **remote pixels**, not CSS pixels. The glyph is placed with `left` / `top` percentages of the overlay box:

```text
left% = viewport.width  > 0 ? (x / viewport.width)  * 100 : 0
top%  = viewport.height > 0 ? (y / viewport.height) * 100 : 0
```

A zero-width or zero-height `viewport` collapses both to `0%` rather than dividing by zero, so pass the real remote screen size (`{ width, height }`) and not the page's box. The overlay itself is `position: absolute; inset: 0` over whatever it is mounted inside, with `pointer-events: none` — the surface under the pointer keeps receiving its own gestures.

```hikari tsx
import { HkVirtualCursor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  width: "320px",
  height: "180px",
  background: "#0b0d12",
  borderRadius: "8px",
};
const viewport = { width: 1280, height: 720 };

export default () => (
  <div style={stage}>
    <HkVirtualCursor x={640} y={360} viewport={viewport} label="Remote pointer" />
  </div>
);
```

The glyph hangs down and to the right of the hotspot: the sheet draws an 18×27 arrow and nudges the box by one pixel in each direction, so a pointer at the exact centre of the remote screen paints slightly below-right of centre. That is the pointer's real shape, not a misplacement. The arrow is deliberately fixed light ink with a dark outline rather than theme ink, because the remote surface is dark in every app theme — the same doctrine as the terminal, where a remote canvas does not follow the page palette.

## The two lobes and the pressed state

The two lobes are real button elements (`type="button"`) under the arrow's tail — focusable, pressable and cancellable. A lobe renders as held (`data-held`) whenever **its bit is set in `buttons`**, whether this surface pressed it or another one did:

```text
leftHeld  = (buttons & MASK_LEFT)  !== 0
rightHeld = (buttons & MASK_RIGHT) !== 0
```

So the host's mask is the single truth for how the cursor *looks*. The shell's held style repaints the lobe in the brand accent, which is how a user sees that a drag is in flight.

```hikari tsx
import { HkVirtualCursor, MASK_LEFT, MASK_RIGHT } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  width: "320px",
  height: "180px",
  background: "#0b0d12",
  borderRadius: "8px",
  overflow: "hidden",
};
const viewport = { width: 1280, height: 720 };

export default () => (
  <div style={stage}>
    <HkVirtualCursor
      x={300}
      y={200}
      viewport={viewport}
      buttons={MASK_LEFT | MASK_RIGHT}
      label="Remote pointer, both buttons held"
    />
  </div>
);
```

Both lobes render lit in the sample because both bits are in the mask. A `buttons` value out of range (a stale mask, a wire value with bits this surface never sets) silently lights nothing extra — only the two bits above are read; the middle bit is never consulted here.

## Press ownership, the event and teardown

The component owns exactly one piece of state beyond its props: `pressedHere`, the set of bits **this surface** put down. The rule is that a lobe releases only a button it pressed, so a drag held by another surface (the dock's pad, a host-side hold) survives a `pointerleave` here.

- `lobeDown(mask)` — a no-op if the bit is already held by someone else (`(buttons & mask) !== 0 && (pressedHere & mask) === 0`); otherwise it claims the bit and emits `press(mask, true)`. A lobe never takes over a bit another holder owns: its release could not know the other holder remains, and an early release would drop an in-flight drag.
- `lobeUp(mask)` — a no-op unless this surface owns the bit; then it clears it and emits `press(mask, false)`.

`pointerup`, `pointerleave` and `pointercancel` on a lobe all release it, and each lobe's `pointerdown` calls `preventDefault()` so the browser's own drag or selection cannot swallow the press. On unmount (`onBeforeUnmount`) both bits are released through the same `lobeUp`, so a mode flip or a dropped session can never leave a remote button latched.

```hikari tsx
import { HkVirtualCursor, MASK_LEFT, MASK_RIGHT } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  width: "320px",
  height: "180px",
  background: "#0b0d12",
  borderRadius: "8px",
  overflow: "hidden",
};
const viewport = { width: 1280, height: 720 };
const mask = ref(0);
const log = ref<string[]>([]);

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <div style={stage}>
      <HkVirtualCursor
        x={420}
        y={260}
        viewport={viewport}
        buttons={mask.value}
        label="Remote pointer, interactive"
        onPress={(button: number, down: boolean) => {
          mask.value = down ? mask.value | button : mask.value & ~button;
          const name = button === MASK_LEFT ? "left" : button === MASK_RIGHT ? "right" : "other";
          log.value = [...log.value.slice(-3), `${name} ${down ? "down" : "up"}`];
        }}
      />
    </div>
    <p>{log.value.length === 0 ? "Hold a lobe to press that remote button." : log.value.join(" · ")}</p>
  </div>
);
```

The sample is the interactive one: hold a lobe and the mask round-trips through the host, so the lobe stays lit while held — and a lobe released elsewhere on the page (a `pointerleave` while pressed) emits its own `false`. Releasing the left bit does not touch the right one.
<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `x` | `Number` | — | ✓ |
| `y` | `Number` | — | ✓ |
| `viewport` | `Object as PropType<RemoteViewport>` | — | ✓ |
| `buttons` | `Number` | `0` | — |
| `label` | `String` | `""` | — |
| `middle` | `Boolean` | `false` | — |
| `size` | `[String, Number] as PropType<VirtualCursorSize>` | `"md"` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `press` | `number, boolean` |

<!-- api:end -->

## Cursor size

`size` sets the cursor scale: "sm", "md" (the default), "lg", or a number used as a multiplier of the md geometry (1 = md, so 1.5 is one and a half times larger). The md base is the historical 18×27 arrow over 30×24 lobes; the md default leaves every rendered pixel unchanged.

The component writes a `--hk-virtual-cursor-scale` custom property on the glyph only when the resolved scale differs from md (the sheet falls back to 1), and the arrow and its lobes multiply their dimensions, legend text and lobe radius by it, so the whole pointer scales together. A non-finite or non-positive number falls back to md instead of collapsing the cursor.

## Accessibility

- The lobes are real button elements with `aria-label`s from the i18n table (`hikari::remoteInput.btn.left` / `.right`, falling back to "left button" / "right button"), so they are reachable with the Tab key and announced by name. They are the only focusable parts of the surface — the glyph is decoration.
- The overlay root carries `role="presentation"` and `aria-label={label}`. A presentation role strips the name from the accessibility tree, so the `label` prop does not become an accessible name of anything: name the thing around the cursor (the remote screen region) if the surface needs one. Passing `label` is harmless but does not label the overlay.
- The arrow svg is `aria-hidden="true"`, and the lobes carry no visible text, so neither introduces noise.
- On touch there is no hover: a `pointerleave` fires when the finger slides off a lobe, which releases the button — deliberately, because a latched remote button the user cannot see is worse than a dropped drag.
- Unmounting releases held buttons, so navigating away never leaves the remote stuck mid-drag.

## Related components

- [ImagePreview](./image-preview.md) — the load-resistant image tile, when what sits under the cursor is a single picture rather than a whole remote screen.
