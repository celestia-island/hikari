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
import { HkVirtualKeyboard, type VirtualKeyboardLayout, type VirtualKeyboardPlatform } from "@celestia-island/hikari";
```

`HkVirtualKeyboard` takes five props, two events and one exposed method:

- `layout` (`"native"`, `"virtual"` or `"gaming"`, default `"native"`) picks the keyboard shape;
- `disabled` (default `false`) mutes every key;
- `key` reports `(code: string, down: boolean)` with DOM `code` names — `KeyW`, `ShiftLeft`, `Digit1`, `Numpad7`, …. The NATIVE layout adds a third argument, the `KeyboardEvent.key` the hidden input reported: the OS soft keyboard's Shift/Caps and every non-US layout live in `key`, never in `code`, so a host that translates printable text (an X11 keysym lane, a text field) must prefer it and fall back to `code` for the button layouts, which emit two arguments;
- `openSystemKeyboard()` (exposed on the component ref) focuses the hidden input and calls `navigator.virtualKeyboard.show()` where the Virtual Keyboard API exists. It is a no-op while `disabled`. The component draws no summon button of its own: the host renders the trigger in its own footer (an `HkIconButton` is the house control) and calls this method when the layout is `native`.

Three more props and one more event configure platform and chord entry: `platform` picks the modifier keycap names, `chordMode` selects whether modifiers latch or hold, `zones` controls which extra zones are open (v-model:zones), and `update:zones` reports the next zone list when a zone toggle changes. Their sections below describe the exact behavior; the existing props and events keep their meanings.

## The three layouts

**native** is only a visually hidden `<input>` — what every mobile browser needs before it will show the OS keyboard. The host's own footer button calls `openSystemKeyboard()` to focus it. Keystrokes typed into that input are reported through `key` like any other press, so the host consumes one stream whatever the layout.

**virtual** is a standard ANSI-ish on-screen keyboard. Its five base rows are always visible and follow the physical board: the digit row (backquote, `1`–`0`, `-`, `=`, Backspace), the QWERTY row (`Tab`, `Q`–`P`, brackets, backslash), the home row (`Caps`, `A`–`L`, `;`, `'`, Enter), the Shift row (`Shift`, `Z`–`M`, `,`, `.`, `/`, `Shift`) and the bottom row (`Ctrl`, `Win`, `Alt`, Space, `Alt`, `Win`, `Ctrl`). The extra zones — the function row (`Esc` + `F1`–`F12`), the navigation cluster (`Ins` / `Home` / `PgUp`, `Del` / `End` / `PgDn` and the arrows) and the number pad — are toggled by an `HkIconButtonGroup` of icon buttons with standard tooltips and default **off**. The function row renders above the base rows; the navigation cluster and number pad render below it, side by side when the popover is wide and stacked when it is narrow. Every row and block is a shrinkable flex or grid track, so the board fits a phone-width popover without horizontal scrolling.

Modifier keys (`Shift`, `Ctrl`, `Alt`, `Meta`; `Caps Lock` stays a momentary tap) follow a hold/latch state machine:

- `pointerdown` emits `down` immediately and captures the pointer, so sliding a finger off the key never loses the hold; `pointerup` / `pointercancel` ends it.
- Holding a modifier with one finger while tapping another key is a **chord**: the key's `down` / `up` follows the modifier's already-emitted `down`, and the modifier's own `up` arrives when its pointer is released. It does not latch.
- A short tap with no other key pressed **latches** the modifier: it stays down until the next non-modifier key completes, whose `up` is emitted first and then every latched modifier's `up` in reverse latch order. Latching is visible (`aria-pressed="true"`, `data-latched`).
- Tapping the same latched modifier again unlatches it (its `up` is emitted); `pointercancel` and lost capture cancel a hold without latching.

**gaming** is the pad a game needs: WASD under the left hand, a wide Space under the thumb, Shift and Ctrl beside it, and digits 1–6 above them. Its modifiers are **held** while pressed instead of latched, because a game consumes a held shift — releasing the key releases the modifier. The gaming layout is kept for compatibility only.

```hikari tsx
import { HkVirtualKeyboard, type VirtualKeyboardLayout } from "@celestia-island/hikari";
import { ref } from "vue";

const layouts: VirtualKeyboardLayout[] = ["native", "virtual", "gaming"];
const current = ref<VirtualKeyboardLayout>("virtual");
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

Every key is a real `<button>`: it is focusable, it is announced with the key's own name, and a keyboard user can activate it. Each key shows its physical legend (`Shift`, `Ctrl`, `Esc`, `Space`, …) while its accessible name is the localized key name. A momentary key (letters, digits, space, the arrows) presses on `pointerdown` and releases on `pointerup`, `pointercancel` and lost pointer capture; the pointer is captured on press, so dragging off a key keeps the hold until release. Multiple presses of the same key while it is held report nothing — the down/up pair is balanced.

A modifier follows the hold/latch machine described under `virtual` when that machine is active: on the latching machine (the virtual layout's default, or `chordMode=true`) a short tap latches it, holding it chords the next key, tapping it again unlatches it, and the next completed non-modifier key releases every latch after that key's `up`; with `chordMode=false` modifiers hold only and never latch. `aria-pressed` carries the latch state, so assistive technology reads a latched modifier as toggled; a held modifier is not a toggle and does not expose it.

`disabled` mutes the keyboard: every key is refused, no `key` event leaves the component, and the zone toggles stay operable — toggling emits no `key`, but it emits `update:zones` with the next list (in controlled or uncontrolled mode, and even while `disabled`). Turning `disabled` on, changing the `layout`, or unmounting the component releases whatever was held or latched — including keys held in the native input, tracked through a focus move — because a removed keyboard must never leave the remote's modifier stuck down. A layout switch also closes the extra zones: the uncontrolled list resets to empty silently, and a controlled host receives `update:zones` with an empty list.

Hosts translate these events. An RDP-style host maps `code` to a scan code directly and ignores the glyph. A console-lane host (X11 keysyms) prefers the glyph the NATIVE layout attaches — the already-shifted, layout-correct character — and maps the printable `code`s itself only for the BUTTON layouts, which carry no glyph (a button is a physical position). Treat the glyph as text only when it is exactly one printable character: the native input also reports `Dead`, `Unidentified`, `Process` and multi-character values such as `Enter`, and a host must not translate those. The native layout forwards whatever the OS keyboard reports, including codes outside the base rows; a host ignores the codes it does not know.

## Platform modifier keys

`platform` changes only the modifier keycaps and their accessible names: "windows" (default) shows Ctrl / Alt / Win, "macos" shows Control / Option / Command, and "linux" shows Ctrl / Alt / Super. The emitted DOM `code` values are identical on every platform — ControlLeft, AltLeft, MetaLeft and the rest — so the host's key mapping never depends on the chosen platform.

## Chord mode and zones

`chordMode` selects the modifier state machine: unset keeps the layout default (the virtual layout latches, the gaming layout holds), `true` makes a modifier short-tap latch for chord entry in any layout, and `false` makes modifiers always hold — down on press, up on release, no latch and no `aria-pressed`. Changing `chordMode` while something is held releases everything the keyboard holds, like a layout switch.

`zones` turns the extra-zone list into a controlled `v-model:zones` value: the host passes the open zone names — `function`, `navigation` and `numpad` — and receives `update:zones` with the next list when the toolbar changes. When `zones` is unset the component owns the list and starts with every zone closed, so existing hosts need no change. Changing `layout` closes the extra zones: the uncontrolled list resets to empty without emitting `update:zones`, and a controlled host receives `update:zones` with an empty list.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `layout` | `String as PropType<VirtualKeyboardLayout>` | `"native"` | — |
| `disabled` | `Boolean` | `false` | — |
| `platform` | `String as PropType<VirtualKeyboardPlatform>` | `"windows"` | — |
| `chordMode` | <code>Boolean as PropType&lt;boolean &#124; undefined&gt;</code> | `undefined` | — |
| `zones` | `Array as PropType<string[]>` | `undefined` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `key` | `string, boolean, string` |
| `update:zones` | `string[]` |

<!-- api:end -->

## Accessibility

- The whole keyboard is a labelled `group` ("Virtual keyboard"); the extra zones are labelled `group`s and the zone toggle group is an `HkIconButtonGroup` (multiple mode) whose icon buttons carry standard tooltips and `aria-pressed`.
- Keys are buttons with an accessible name: symbol keys use their legend, named keys their localized name (`Escape`, `Page Up`, `Num Lock`, …).
- A latched modifier exposes `aria-pressed`; a held key or held modifier does not, because a hold is not a toggle.
- The native layout's hidden input is the only target that summons the OS keyboard; it is visually hidden and out of the tab order (`tabindex="-1"`, still focusable programmatically by `openSystemKeyboard()`). The host's own footer button is the visible control; the component renders none.
- Honest limits: there are no dead keys, no compose sequences and no international layouts in the `virtual` and `gaming` shapes — the keyboard sends plain DOM codes, and the remote's own layout decides what they print.

## Related components

- [RemoteInputDock](./remote-input-dock.md) — the dock bar that usually hosts this keyboard in a popover.
- [VirtualMousePad](./virtual-mouse-pad.md) — the pointer half of the same remote-control surface.
