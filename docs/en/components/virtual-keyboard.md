---
title: VirtualKeyboard
icon: keyboard
component:
  layer: layer3
  group: window-desktop
  order: 160
  vue: HkVirtualKeyboard
---

# VirtualKeyboard

`HkVirtualKeyboard` is the on-screen keyboard of a remote session: three layouts over one key contract, and no transport of its own. A host renders it under a session surface and forwards `key` events into whatever carries them to the machine — the component never owns a connection, a session, or the meaning of a modifier.

- Reach for it when the operator's device cannot type into the machine any other way: a phone, a tablet, a kiosk.
- It is a key **source**, not a keyboard emulator: every key reports a DOM `KeyboardEvent.code` down/up pair, and what the remote does with it is the host's decision.
- This component is **Vue only** — the Rust crate has no remote-input surface.

## Import

```tsx
import { HkVirtualKeyboard, type VirtualKeyboardLayout } from "@celestia-island/hikari";
```

`HkVirtualKeyboard` takes two props and one event:

- `layout` (`"native"`, `"ergonomic"` or `"gaming"`, default `"native"`) picks the keyboard shape;
- `disabled` (default `false`) mutes every key;
- `key` reports `(code: string, down: boolean)` with DOM `code` names — `KeyW`, `ShiftLeft`, `Digit1`, `Numpad7`, … The NATIVE layout adds a third argument, the `KeyboardEvent.key` the hidden input reported: the OS soft keyboard's Shift/Caps and every non-US layout live in `key`, never in `code`, so a host that translates printable text (an X11 keysym lane, a text field) must prefer it and fall back to `code` for the button layouts, which emit two arguments.

## The three layouts

**native** is one row: a button that focuses a hidden `<input>` — what every mobile browser needs before it will show the OS keyboard — and calls `navigator.virtualKeyboard.show()` where the Virtual Keyboard API exists. Keystrokes typed into that input are reported through `key` like any other press, so the host consumes one stream whatever the layout.

**ergonomic** is the physical 104-key board split into five zones: the function row, the left-hand block, the right-hand block, the navigation cluster and the number pad. Each zone collapses on its own, and the navigation cluster and the number pad start FOLDED — the three main groups alone already fill a phone's anchored popover. Shift, ctrl, alt and meta are toggle-lock modifiers with a visible latch (`aria-pressed`): the first tap emits `down` once and the second emits `up`. The study renders 98 of the board's 104 keys; six (ContextMenu, MetaRight, NumpadEnter, Pause, PrintScreen, ScrollLock) get no dedicated control, and the navigation cluster and the number pad start folded so 72 keys render initially.

**gaming** is the pad a game needs: WASD under the left hand, a wide Space under the thumb, Shift and Ctrl beside it, and digits 1–6 above them. Its modifiers are **held** while pressed instead of latched, because a game consumes a held shift — releasing the key releases the modifier.

```hikari tsx
import { HkVirtualKeyboard, type VirtualKeyboardLayout } from "@celestia-island/hikari";
import { ref } from "vue";

const layouts: VirtualKeyboardLayout[] = ["native", "ergonomic", "gaming"];
const current = ref<VirtualKeyboardLayout>("gaming");
const log = ref<string[]>([]);

export default () => (
  <div>
    <div style={{ display: "flex", gap: "8px", marginBottom: "8px" }}>
      {layouts.map((layout) => (
        <button type="button" key={layout} onClick={() => { current.value = layout; }}>
          {layout}
        </button>
      ))}
    </div>
    <HkVirtualKeyboard
      layout={current.value}
      onKey={(code: string, down: boolean) => {
        log.value = [...log.value, `${code} ${down ? "down" : "up"}`].slice(-8);
      }}
    />
    <p>{log.value.join(" · ") || "no keys yet"}</p>
  </div>
);
```

## The key contract

Every key is a real `<button>`: it is focusable, it is announced with the key's own name, and a keyboard user can activate it. A momentary key (letters, digits, space, the arrows) presses on `pointerdown` and releases on `pointerup`, `pointerleave` and `pointercancel`, so dragging off a key releases it instead of stranding it. Multiple presses of the same key while it is held report nothing — the down/up pair is balanced.

A latched modifier is the exception: it has no hold path at all. A tap emits `down` once and latches visibly; a second tap emits `up`. `aria-pressed` carries the latch state, so assistive technology reads it as a toggle.

`disabled` mutes the keyboard: every key is refused, no `key` event leaves the component, and the cluster headers still fold (collapsing a zone emits nothing). Turning `disabled` on, changing the `layout`, or unmounting the component releases whatever was held or latched — including keys held in the native input, tracked through a focus move — because a removed keyboard must never leave the remote's modifier stuck down.


Hosts translate these events. An RDP-style host maps `code` to a scan code directly and ignores the glyph. A console-lane host (X11 keysyms) prefers the glyph the NATIVE layout attaches — the already-shifted, layout-correct character — and maps the printable `code`s itself only for the BUTTON layouts, which carry no glyph (a button is a physical position). Treat the glyph as text only when it is exactly one printable character: the native input also reports `Dead`, `Unidentified`, `Process` and multi-character values such as `Enter`, and a host must not translate those. The native layout forwards whatever the OS keyboard reports, including codes outside the fixed study; a host ignores the codes it does not know.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `layout` | `String as PropType<VirtualKeyboardLayout>` | `"native"` | — |
| `disabled` | `Boolean` | `false` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `key` | `string, boolean, string` |

<!-- api:end -->

## Accessibility

- The whole keyboard is a labelled `group` ("Virtual keyboard"); each cluster is a labelled `group` inside it, and each cluster header is a `<button>` with `aria-expanded`.
- Keys are buttons with an accessible name: single-character keys use their legend, named keys their localized name (`Escape`, `Page Up`, `Num Lock`, …).
- A latched modifier exposes `aria-pressed`; a held key does not, because a hold is not a toggle.
- The native layout's hidden input is the only target that summons the OS keyboard; it is visually hidden and out of the tab order (`tabindex="-1"`, still focusable programmatically by the summon button). Screen-reader and keyboard users get the labelled summon button, not the hidden input.
- Honest limits: there are no dead keys, no compose sequences and no international layouts in the ergonomic and gaming study — the keyboard sends plain DOM codes, and the remote's own layout decides what they print.

## Related components

- [RemoteInputDock](./remote-input-dock.md) — the dock bar that usually hosts this keyboard in a popover.
- [VirtualMousePad](./virtual-mouse-pad.md) — the pointer half of the same remote-control surface.
