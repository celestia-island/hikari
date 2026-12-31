// AI-generated: developed with the DeepSeek Harness agent (model GLM-5.3 Flash); human-directed.

import { ArrowUpDown, Calculator, Keyboard } from "lucide-vue-next";

import {
  computed,
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type PropType,
} from "vue";

import { useI18n } from "../i18n/context";
import HkIconButtonGroup from "./HkIconButtonGroup";
import "./HkVirtualKeyboard.scss";

/** The three keyboard shapes a remote session offers. */
export type VirtualKeyboardLayout = "native" | "virtual" | "gaming";

/** The modifier-key vocabulary a host presents. ONLY the modifier keycaps
 *  and their accessible names change — the emitted DOM codes never do. */
export type VirtualKeyboardPlatform = "windows" | "macos" | "linux";

/** One keyboard key. `code` is the DOM `KeyboardEvent.code` name the
 *  emit reports — never a legacy `keyCode`. */
interface VirtualKey {
  code: string;
  /** The physical legend (a keyboard legend, not interface copy). */
  legend: string;
  /** Localized accessible name; without it the legend IS the name. */
  labelKey?: string;
  /** Flex-grow weight inside a row (default 1). */
  grow?: number;
  /** Explicit grid area for the navigation / number-pad blocks. */
  area?: string;
}

function key(
  code: string,
  legend: string,
  extra: Partial<Pick<VirtualKey, "labelKey" | "grow" | "area">> = {},
): VirtualKey {
  return { code, legend, ...extra };
}

/** The modifier keys the virtual layout's hold/latch machine owns. */
const MODIFIER_CODES = new Set([
  "ShiftLeft",
  "ShiftRight",
  "ControlLeft",
  "ControlRight",
  "AltLeft",
  "AltRight",
  "MetaLeft",
  "MetaRight",
]);

/** Function row: Escape + F1–F12. Toggled on from the zone toolbar. */
const FUNCTION_ROW: VirtualKey[] = [
  key("Escape", "Esc", { labelKey: "hikari::virtualKeyboard.key.escape", grow: 1.4 }),
  ...Array.from({ length: 12 }, (_unused, i) => key(`F${i + 1}`, `F${i + 1}`)),
];

/** The standard ANSI-ish base rows. Each row is a flex track: every key
 *  shares the width by its grow weight, so the board fits a phone
 *  popover without horizontal scrolling. */
const VIRTUAL_BASE_ROWS: VirtualKey[][] = [
  [
    key("Backquote", "`"),
    key("Digit1", "1"),
    key("Digit2", "2"),
    key("Digit3", "3"),
    key("Digit4", "4"),
    key("Digit5", "5"),
    key("Digit6", "6"),
    key("Digit7", "7"),
    key("Digit8", "8"),
    key("Digit9", "9"),
    key("Digit0", "0"),
    key("Minus", "-"),
    key("Equal", "="),
    key("Backspace", "⌫", { labelKey: "hikari::virtualKeyboard.key.backspace", grow: 2 }),
  ],
  [
    key("Tab", "Tab", { labelKey: "hikari::virtualKeyboard.key.tab", grow: 1.5 }),
    key("KeyQ", "Q"),
    key("KeyW", "W"),
    key("KeyE", "E"),
    key("KeyR", "R"),
    key("KeyT", "T"),
    key("KeyY", "Y"),
    key("KeyU", "U"),
    key("KeyI", "I"),
    key("KeyO", "O"),
    key("KeyP", "P"),
    key("BracketLeft", "["),
    key("BracketRight", "]"),
    key("Backslash", "\\", { grow: 1.5 }),
  ],
  [
    key("CapsLock", "Caps", { labelKey: "hikari::virtualKeyboard.key.capsLock", grow: 1.8 }),
    key("KeyA", "A"),
    key("KeyS", "S"),
    key("KeyD", "D"),
    key("KeyF", "F"),
    key("KeyG", "G"),
    key("KeyH", "H"),
    key("KeyJ", "J"),
    key("KeyK", "K"),
    key("KeyL", "L"),
    key("Semicolon", ";"),
    key("Quote", "'"),
    key("Enter", "Enter", { labelKey: "hikari::virtualKeyboard.key.enter", grow: 2.2 }),
  ],
  [
    key("ShiftLeft", "Shift", { labelKey: "hikari::virtualKeyboard.key.shift", grow: 2.3 }),
    key("KeyZ", "Z"),
    key("KeyX", "X"),
    key("KeyC", "C"),
    key("KeyV", "V"),
    key("KeyB", "B"),
    key("KeyN", "N"),
    key("KeyM", "M"),
    key("Comma", ","),
    key("Period", "."),
    key("Slash", "/"),
    key("ShiftRight", "Shift", { labelKey: "hikari::virtualKeyboard.key.shift", grow: 2.7 }),
  ],
  [
    key("ControlLeft", "Ctrl", { labelKey: "hikari::virtualKeyboard.key.ctrl", grow: 1.25 }),
    key("MetaLeft", "Win", { grow: 1.25 }),
    key("AltLeft", "Alt", { labelKey: "hikari::virtualKeyboard.key.alt", grow: 1.25 }),
    key("Space", "Space", { labelKey: "hikari::virtualKeyboard.key.space", grow: 6 }),
    key("AltRight", "Alt", { labelKey: "hikari::virtualKeyboard.key.alt", grow: 1.25 }),
    key("MetaRight", "Win", { grow: 1.25 }),
    key("ControlRight", "Ctrl", { labelKey: "hikari::virtualKeyboard.key.ctrl", grow: 1.25 }),
  ],
];

/** Navigation cluster: Ins/Home/PgUp, Del/End/PgDn, the up arrow, and the
 *  left/down/right arrow row. */
const NAVIGATION_KEYS: VirtualKey[] = [
  key("Insert", "Ins", { labelKey: "hikari::virtualKeyboard.key.insert", area: "ins" }),
  key("Home", "Home", { labelKey: "hikari::virtualKeyboard.key.home", area: "home" }),
  key("PageUp", "PgUp", { labelKey: "hikari::virtualKeyboard.key.pageUp", area: "pgup" }),
  key("Delete", "Del", { labelKey: "hikari::virtualKeyboard.key.delete", area: "del" }),
  key("End", "End", { labelKey: "hikari::virtualKeyboard.key.end", area: "end" }),
  key("PageDown", "PgDn", { labelKey: "hikari::virtualKeyboard.key.pageDown", area: "pgdn" }),
  key("ArrowUp", "↑", { labelKey: "hikari::virtualKeyboard.key.arrowUp", area: "up" }),
  key("ArrowLeft", "←", { labelKey: "hikari::virtualKeyboard.key.arrowLeft", area: "left" }),
  key("ArrowDown", "↓", { labelKey: "hikari::virtualKeyboard.key.arrowDown", area: "down" }),
  key("ArrowRight", "→", { labelKey: "hikari::virtualKeyboard.key.arrowRight", area: "right" }),
];

/** Number pad: the standard 4-column grid with tall + and Enter keys. */
const NUMPAD_KEYS: VirtualKey[] = [
  key("NumLock", "Num", { labelKey: "hikari::virtualKeyboard.key.numLock", area: "num" }),
  key("NumpadDivide", "/", { area: "div" }),
  key("NumpadMultiply", "*", { area: "mul" }),
  key("NumpadSubtract", "-", { area: "sub" }),
  key("Numpad7", "7", { area: "n7" }),
  key("Numpad8", "8", { area: "n8" }),
  key("Numpad9", "9", { area: "n9" }),
  key("NumpadAdd", "+", { area: "add" }),
  key("Numpad4", "4", { area: "n4" }),
  key("Numpad5", "5", { area: "n5" }),
  key("Numpad6", "6", { area: "n6" }),
  key("Numpad1", "1", { area: "n1" }),
  key("Numpad2", "2", { area: "n2" }),
  key("Numpad3", "3", { area: "n3" }),
  key("NumpadEnter", "Enter", { labelKey: "hikari::virtualKeyboard.key.enter", area: "ent" }),
  key("Numpad0", "0", { area: "n0" }),
  key("NumpadDecimal", ".", { area: "dec" }),
];

/** The gaming pad: WASD under the left hand, Space under the thumb, the
 *  two modifiers every game uses and the first six digits — big keys,
 *  HELD while pressed (a game needs a held Shift, not a latch). */
const GAMING_ROWS: VirtualKey[][] = [
  ["Digit1", "Digit2", "Digit3", "Digit4", "Digit5", "Digit6"].map((code) => key(code, code.slice(-1))),
  [key("KeyW", "W")],
  [key("KeyA", "A"), key("KeyS", "S"), key("KeyD", "D")],
  [
    key("Space", "Space", { labelKey: "hikari::virtualKeyboard.key.space", grow: 2 }),
    key("ShiftLeft", "Shift", { labelKey: "hikari::virtualKeyboard.key.shift" }),
    key("ControlLeft", "Ctrl", { labelKey: "hikari::virtualKeyboard.key.ctrl" }),
  ],
];

/** What the Web Platform exposes of the VirtualKeyboard API, read off
 *  `navigator` without asserting a DOM type the ship target may not
 *  declare. */
interface VirtualKeyboardLike {
  show?: () => void;
}

/** The live state of one modifier key under the virtual layout's
 *  hold/latch machine. */
interface ModifierState {
  /** The pointer currently holding this modifier down; null while latched. */
  pointer: number | null;
  /** Sticky: down after a short tap with no chord. */
  latched: boolean;
  /** This press landed on an already-latched modifier: its pointerup
   *  UNLATCHES instead of latching again. */
  pressedFromLatch: boolean;
  /** Another (non-modifier) key completed while this modifier was down. */
  chorded: boolean;
  /** Monotonic activation order (latched release runs in reverse). */
  order: number;
}

/** Synthetic pointer id for keyboard activation (Enter/Space on a focus). */
const KEYBOARD_POINTER = -1;

/**
 * HkVirtualKeyboard — the remote session's on-screen keyboard.
 *
 * Three layouts, selected by the host (`layout`), each a set of REAL
 * `<button>` keys:
 *
 * - `native` — NO in-body summon button: the component renders only a
 *   visually hidden `<input>` (the mobile trigger every browser needs to
 *   summon the OS soft keyboard) and exposes `openSystemKeyboard()` via
 *   `expose`. The host renders the trigger in its own footer (an
 *   HkIconButton is the house control) and calls the method, which
 *   focuses the hidden input and calls `navigator.virtualKeyboard.show()`
 *   where the Virtual Keyboard API exists. Keystrokes typed into that
 *   input are reported through `onKey` with a THIRD argument — the
 *   `KeyboardEvent.key` glyph — so a host translating printable text gets
 *   the already-shifted, layout-correct character; the button layouts
 *   emit two arguments (no glyph exists for a physical position). A host
 *   treats the glyph as text only when it is exactly one printable
 *   character (`Dead`, `Unidentified`, `Process` and multi-character
 *   values must not be translated).
 * - `virtual` — a standard ANSI-ish keyboard: the five base rows (digit,
 *   QWERTY, home, Shift, bottom) are ALWAYS visible with standard legends;
 *   the function row (Esc + F1–F12), the navigation cluster and the
 *   number pad are extra zones toggled on from an HkIconButtonGroup
 *   (multiple-mode icon buttons with standard tooltips) and default OFF.
 *   The function row renders above the base rows; the navigation cluster
 *   and number pad render below it, side by side when the popover is wide
 *   and stacked when it is narrow — every row/block is a shrinkable flex
 *   or grid track, so the board fits a phone-width popover with no
 *   horizontal scroll.
 *
 *   Modifier state machine (Shift / Ctrl / Alt / Meta; Caps Lock stays a
 *   momentary tap):
 *   - `pointerdown` emits `down` immediately and captures the pointer, so
 *     sliding the finger off the key never loses the hold;
 *   - `pointerup` on a HELD modifier with no other key pressed since
 *     LATCHES it (it stays down, `aria-pressed="true"` / `data-latched`)
 *     instead of emitting `up`;
 *   - holding a modifier with one finger while tapping another key is a
 *     CHORD: the modifier's `down` was already emitted, the key's
 *     `down`/`up` follow, and the modifier's `up` is emitted when its own
 *     pointer is released (no latch);
 *   - a latched modifier auto-releases after the next NON-MODIFIER key
 *     completes: that key's `up` is emitted FIRST, then each latched
 *     modifier's `up` in reverse latch order;
 *   - tapping the SAME modifier again unlatches it (the press turns the
 *     latch into a hold; its pointerup emits `up` and clears the latch);
 *   - `pointercancel` / lost capture cancels the hold and emits `up`
 *     without latching;
 *   - a keyboard activation (click with `detail === 0`) is a full tap:
 *     momentary keys emit `down`+`up`, modifiers latch.
 * - `gaming` — WASD, Space, Shift, Ctrl and digits 1–6 as large keys.
 *   Every key is HELD while pressed (a game needs a held Shift): no
 *   latch state machine here.
 *
 * The component owns no transport and no session state: it reports DOM
 * `KeyboardEvent.code` names through `emit("key", code, down)` — plus the
 * `key` glyph as a third argument on the native layout — and the host
 * decides where that goes. `disabled` mutes the keyboard — every key
 * press is refused, teardown still releases whatever was down, and zone
 * toggles stay operable: a toggle emits `update:zones` with the next list
 * (in controlled or uncontrolled mode, and even while `disabled`), but
 * never a `key` event.
 *
 * Teardown law: changing `layout`, turning `disabled` on, or unmounting
 * releases everything the keyboard holds — momentary keys first (in
 * pointer order), then modifiers (reverse activation order), then any
 * key the native input held (through focus moves, blur and a window
 * keyup) — emitting each `up` even while `disabled` so a mute can never
 * strand a remote modifier. The native layout tracks the codes its input
 * put down and releases them on blur, on unmount and from a window-level
 * keyup, because a focus move (Tab, Alt+Tab) eats the input's own keyup.
 *
 * Platform, chord mode and zones:
 * - `platform` changes ONLY modifier keycaps and their accessible names
 *   (windows Ctrl/Alt/Win, macos Control/Option/Command, linux
 *   Ctrl/Alt/Super); the emitted DOM `code` values never change.
 * - `chordMode` picks the modifier state machine: unset keeps the layout
 *   default (virtual latches, gaming holds); `true` makes a modifier
 *   short-tap latch in ANY layout (gaming included); `false` makes
 *   modifiers always hold (down on press, up on release, never a latch,
 *   no `aria-pressed`). Changing `chordMode` releases everything held,
 *   like a layout switch, so no latch can strand under the new semantics.
 * - `zones` makes the extra-zone list controlled (v-model:zones); when
 *   unset the component owns the list (all zones closed). A layout switch
 *   closes the extra zones: in uncontrolled mode the internal list resets
 *   to empty WITHOUT emitting `update:zones`, while a controlled host
 *   receives `update:zones` with an empty list so it can close its zones.
 *   A zone toggle always emits `update:zones` with the next list (both
 *   modes, even while `disabled`); it never emits a `key` event.
 *
 * SSR: no `window` / `navigator` access happens in setup or render —
 * listeners register on mount and the exposed method is only called by
 * a host event — so `renderToString` works for every layout.
 */
export default defineComponent({
  name: "HkVirtualKeyboard",
  props: {
    /** Which keyboard shape renders. */
    layout: { type: String as PropType<VirtualKeyboardLayout>, default: "native" },
    /** Mute every key (no `key` emits; held/latched state releases). */
    disabled: { type: Boolean, default: false },
    /** Modifier keycap vocabulary: windows Ctrl/Alt/Win, macos
     *  Control/Option/Command, linux Ctrl/Alt/Super. The emitted DOM codes
     *  are the same on every platform. */
    platform: { type: String as PropType<VirtualKeyboardPlatform>, default: "windows" },
    /** Chord-entry mode. Unset keeps the layout default (virtual latches,
     *  gaming holds); true makes modifier short-taps latch in any layout;
     *  false makes modifiers always hold. */
    chordMode: { type: Boolean as PropType<boolean | undefined>, default: undefined },
    /** Controlled extra zones (v-model:zones). Unset keeps the component's
     *  own state: all zones closed. */
    zones: { type: Array as PropType<string[]>, default: undefined },
  },
  emits: {
    /** A DOM `code` went down (true) or up (false). The NATIVE layout adds a
     *  third argument — the `KeyboardEvent.key` the hidden input reported —
     *  because the OS soft keyboard's Shift/Caps and non-US layouts live in
     *  `key`, not in `code`; a host that translates printable text (an X11
     *  keysym lane, a text field) must prefer it. The button layouts emit
     *  two arguments (a button is a physical position, no `key` exists). */
    key: (_code: string, _down: boolean, _key?: string) => true,
    /** A zone toggle (controlled zones): the next zone list. */
    "update:zones": (_zones: string[]) => true,
  },
  setup(props, { emit, expose }) {
    const { t } = useI18n();
    const nativeInput = ref<HTMLInputElement>();
    /** Extra zones toggled on by the icon button group (default OFF). */
    const internalZones = ref<string[]>([]);
    const activeZones = computed(() => props.zones ?? internalZones.value);
    /** Momentary keys currently down (down emitted, up not yet emitted). */
    const heldKeys = new Set<string>();
    /** Which pointers hold each momentary key (multi-touch safe). */
    const keyPointers = new Map<string, Set<number>>();
    /** Live modifier holds/latches by DOM code. */
    const modifierStates = new Map<string, ModifierState>();
    /** Rendered latch state (reactive mirror of modifierStates). */
    const latchedCodes = ref<string[]>([]);
    /** Keys held DOWN in the hidden native input (the physical / OS
     *  keyboard). Tracked separately from `heldKeys` because only a
     *  window-level keyup or a blur can release them — the input's own
     *  keyup is lost the moment focus moves (Tab, Alt+Tab). */
    const nativeHeld = new Set<string>();
    /** The `key` each native-held code went down with, so its keyup reports
     *  the same character even if the OS changed shift state in between. */
    const nativeKeys = new Map<string, string>();
    let modifierSeq = 0;

    const zoneOptions = computed(() => [
      {
        key: "function",
        label: t("hikari::virtualKeyboard.cluster.function", "Function keys"),
        icon: h(Keyboard, { size: 18, "aria-hidden": "true" }),
      },
      {
        key: "navigation",
        label: t("hikari::virtualKeyboard.cluster.navigation", "Navigation keys"),
        icon: h(ArrowUpDown, { size: 18, "aria-hidden": "true" }),
      },
      {
        key: "numpad",
        label: t("hikari::virtualKeyboard.cluster.numpad", "Number pad"),
        icon: h(Calculator, { size: 18, "aria-hidden": "true" }),
      },
    ]);

    /** Emit a press (muted while disabled). */
    function emitKey(code: string, down: boolean, key?: string) {
      if (props.disabled) return;
      emitRawKey(code, down, key);
    }

    /** Emit unconditionally — only used for a release of something that
     *  was already emitted down, so a `disabled` flip cannot strand it. */
    function emitRawKey(code: string, down: boolean, key?: string) {
      if (key === undefined) emit("key", code, down);
      else emit("key", code, down, key);
    }

    function syncLatched() {
      latchedCodes.value = [...modifierStates.entries()]
        .filter(([, state]) => state.latched && state.pointer === null)
        .sort((a, b) => a[1].order - b[1].order)
        .map(([code]) => code);
    }

    /** The modifier keycap vocabulary for the current platform. Returns
     *  null for non-modifier keys and Shift (which keeps its one legend).
     *  macOS Control uses its own localized "Control" name (key.control)
     *  rather than the Windows Ctrl name, so the visible keycap and the
     *  accessible name agree on every locale. */
    function modifierLabels(
      code: string,
    ): { legend: string; labelKey: string; fallback: string } | null {
      if (!MODIFIER_CODES.has(code) || code.startsWith("Shift")) return null;
      if (code.startsWith("Control")) {
        return props.platform === "macos"
          ? { legend: "Control", labelKey: "hikari::virtualKeyboard.key.control", fallback: "Control" }
          : { legend: "Ctrl", labelKey: "hikari::virtualKeyboard.key.ctrl", fallback: "Control" };
      }
      if (code.startsWith("Alt")) {
        return props.platform === "macos"
          ? { legend: "Option", labelKey: "hikari::virtualKeyboard.key.option", fallback: "Option" }
          : { legend: "Alt", labelKey: "hikari::virtualKeyboard.key.alt", fallback: "Alt" };
      }
      if (props.platform === "macos") {
        return { legend: "Command", labelKey: "hikari::virtualKeyboard.key.cmd", fallback: "Command" };
      }
      if (props.platform === "linux") {
        return { legend: "Super", labelKey: "hikari::virtualKeyboard.key.super", fallback: "Super" };
      }
      return { legend: "Win", labelKey: "hikari::virtualKeyboard.key.win", fallback: "Windows" };
    }

    /** Which modifier machine the layout currently uses: latch (virtual
     *  default, or chordMode=true), hold (chordMode=false), or none (gaming
     *  default — a held modifier emits plain down/up like the other keys). */
    function modifierBehaviour(): "latch" | "hold" | "none" {
      if (props.chordMode === true) return "latch";
      if (props.chordMode === false) return "hold";
      return props.layout === "virtual" ? "latch" : "none";
    }

    /** Press a momentary key from one pointer. A second pointer on the
     *  same key does not emit a duplicate down. */
    function pressMomentary(code: string, pointerId: number) {
      if (props.disabled) return;
      let pointers = keyPointers.get(code);
      if (!pointers) {
        pointers = new Set<number>();
        keyPointers.set(code, pointers);
      }
      pointers.add(pointerId);
      if (heldKeys.has(code)) return;
      heldKeys.add(code);
      // A non-modifier key went down while modifiers are held/latched: the
      // hold is a CHORD, so release will not turn it into a latch.
      for (const state of modifierStates.values()) state.chorded = true;
      emitKey(code, true);
    }

    /** Release one pointer's hold on a momentary key. Only the last
     *  pointer releases it; completing a non-modifier key also releases
     *  every latched modifier AFTER this key's up (reverse latch order). */
    function releaseMomentary(code: string, pointerId: number) {
      const pointers = keyPointers.get(code);
      if (!pointers || !pointers.delete(pointerId)) return;
      if (pointers.size > 0) return;
      keyPointers.delete(code);
      if (!heldKeys.delete(code)) return;
      emitRawKey(code, false);
      releaseLatchedModifiers();
    }

    function tapMomentary(code: string) {
      pressMomentary(code, KEYBOARD_POINTER);
      releaseMomentary(code, KEYBOARD_POINTER);
    }

    /** Release every latched modifier (reverse latch order). */
    function releaseLatchedModifiers() {
      const latched = [...modifierStates.entries()]
        .filter(([, state]) => state.latched && state.pointer === null)
        .sort((a, b) => b[1].order - a[1].order);
      if (latched.length === 0) return;
      for (const [code] of latched) modifierStates.delete(code);
      syncLatched();
      for (const [code] of latched) emitRawKey(code, false);
    }

    /** A modifier pointerdown: emit down immediately (or, on an already
     *  latched modifier, turn that latch into a hold whose pointerup will
     *  unlatch it). */
    function modifierDown(code: string, pointerId: number) {
      if (props.disabled) return;
      const existing = modifierStates.get(code);
      if (existing) {
        if (existing.pointer !== null || !existing.latched) return;
        existing.pointer = pointerId;
        existing.latched = false;
        existing.pressedFromLatch = true;
        existing.chorded = false;
        syncLatched();
        return;
      }
      modifierStates.set(code, {
        pointer: pointerId,
        latched: false,
        pressedFromLatch: false,
        chorded: false,
        order: ++modifierSeq,
      });
      emitKey(code, true);
    }

    /** A modifier pointerup: a chord or a press on an existing latch emits
     *  up; a short tap with no chord stays down and LATCHES. */
    function modifierUp(code: string, pointerId: number) {
      const state = modifierStates.get(code);
      if (!state || state.pointer !== pointerId) return;
      if (modifierBehaviour() !== "latch" || state.pressedFromLatch || state.chorded) {
        modifierStates.delete(code);
        syncLatched();
        emitRawKey(code, false);
        return;
      }
      state.latched = true;
      state.pointer = null;
      state.pressedFromLatch = false;
      syncLatched();
    }

    /** pointercancel / lost capture: release the hold, never latch. */
    function cancelModifier(code: string, pointerId: number) {
      const state = modifierStates.get(code);
      if (!state || state.pointer !== pointerId) return;
      modifierStates.delete(code);
      syncLatched();
      emitRawKey(code, false);
    }

    /** Keyboard activation (Enter/Space on a focused key) is a full tap. */
    function tapModifier(code: string) {
      modifierDown(code, KEYBOARD_POINTER);
      modifierUp(code, KEYBOARD_POINTER);
    }

    /** A key reported by the hidden native input: same stream, but the
     *  release has to survive the input losing focus. */
    function pressNativeKey(code: string, key: string) {
      if (props.disabled || nativeHeld.has(code) || heldKeys.has(code)) return;
      nativeHeld.add(code);
      nativeKeys.set(code, key);
      emitKey(code, true, key);
    }

    function releaseNativeKey(code: string) {
      if (!nativeHeld.delete(code)) return;
      emitRawKey(code, false, nativeKeys.get(code));
      nativeKeys.delete(code);
    }

    /** The input lost focus (Tab, Alt+Tab, a tap elsewhere): its keyup
     *  will never arrive here, so release what it held. */
    function releaseNativeHeld() {
      for (const code of [...nativeHeld]) {
        nativeHeld.delete(code);
        emitRawKey(code, false, nativeKeys.get(code));
        nativeKeys.delete(code);
      }
    }

    /** A keyup that happens anywhere else still releases the key: a
     *  focus move between keydown and keyup cannot strand the remote. */
    function onWindowKeyup(event: KeyboardEvent) {
      if (nativeHeld.size > 0) releaseNativeKey(event.code);
    }

    /** Release everything this keyboard holds — the teardown honesty law
     *  every path follows. Each up is emitted even while `disabled`:
     *  order is momentary keys (pointer order), then modifiers (reverse
     *  activation order), then keys the native input held. */
    function releaseEverything() {
      keyPointers.clear();
      const held = [...heldKeys];
      heldKeys.clear();
      for (const code of held) emitRawKey(code, false);
      const mods = [...modifierStates.entries()].sort((a, b) => b[1].order - a[1].order);
      modifierStates.clear();
      latchedCodes.value = [];
      for (const [code] of mods) emitRawKey(code, false);
      releaseNativeHeld();
    }

    watch(
      () => props.disabled,
      (disabled) => {
        if (disabled) releaseEverything();
      },
    );
    // A LAYOUT SWITCH unmounts whatever held a key: the pointer-held key's
    // button, the latched modifier and the native input itself. The
    // component's teardown law ("a removed keyboard never leaves the
    // remote stuck") covers this prop too. Extra zones reset to the
    // documented default (all off) for the new shape.
    watch(
      () => props.layout,
      () => {
        if (props.zones === undefined) internalZones.value = [];
        else emit("update:zones", []);
        releaseEverything();
      },
    );
    // A chord-mode flip switches the modifier semantics under held keys;
    // release everything so no latch or hold can strand on the remote.
    watch(
      () => props.chordMode,
      () => {
        releaseEverything();
      },
    );
    // Registered on MOUNT, not in setup: the component must render on the
    // server (renderToString), where `window` does not exist.
    onMounted(() => {
      window.addEventListener("keyup", onWindowKeyup, true);
    });
    onBeforeUnmount(() => {
      window.removeEventListener("keyup", onWindowKeyup, true);
      releaseEverything();
    });

    function zoneOpen(zone: string) {
      return activeZones.value.includes(zone);
    }

    function keyLabel(k: VirtualKey) {
      const modifier = modifierLabels(k.code);
      if (modifier) return t(modifier.labelKey, modifier.fallback);
      return k.labelKey ? t(k.labelKey, k.legend) : k.legend;
    }

    function isModifier(k: VirtualKey) {
      return modifierBehaviour() !== "none" && MODIFIER_CODES.has(k.code);
    }

    /** The system-keyboard summon: focus the hidden input (the mobile
     *  trigger) and ask the Virtual Keyboard API where it exists. Exposed
     *  for a host that draws the trigger in its own footer. */
    function openSystemKeyboard() {
      if (props.disabled) return;
      nativeInput.value?.focus();
      if (typeof navigator === "undefined") return;
      const api: VirtualKeyboardLike | undefined = Reflect.get(navigator, "virtualKeyboard");
      api?.show?.();
    }
    expose({ openSystemKeyboard });

    /** Capture the pointer on press so sliding off a key never loses a
     *  hold. Synthetic events / engines without active-pointer tracking may
     *  throw: the button's own pointerup/pointercancel still ends it. */
    function capturePointer(event: PointerEvent) {
      const target = event.currentTarget;
      if (!(target instanceof HTMLElement)) return;
      if (typeof target.setPointerCapture !== "function") return;
      try {
        target.setPointerCapture(event.pointerId);
      } catch {
        // A synthetic or already-ended pointer: the hold still releases
        // through the button's own pointerup / pointercancel.
      }
    }

    function renderKey(k: VirtualKey) {
      const modifier = isModifier(k);
      const latching = modifierBehaviour() === "latch" && MODIFIER_CODES.has(k.code);
      const latched = latching && latchedCodes.value.includes(k.code);
      const modifierLabel = modifierLabels(k.code);
      const legend = modifierLabel ? modifierLabel.legend : k.legend;
      const style = k.area
        ? { gridArea: k.area }
        : { "--hk-vk-grow": String(k.grow ?? 1) };
      return (
        <button
          key={k.code}
          type="button"
          class="hk-virtual-keyboard__key"
          data-code={k.code}
          data-modifier={modifier ? "true" : undefined}
          data-wide={(k.grow ?? 1) >= 2 ? "true" : undefined}
          data-latched={latched ? "true" : undefined}
          style={style}
          aria-label={keyLabel(k)}
          aria-pressed={latching ? latched : undefined}
          disabled={props.disabled}
          onClick={(e: MouseEvent) => {
            // A keyboard-activated click (Enter / Space on the focused key)
            // is a full tap; pointer clicks are already handled by the
            // pointer path below.
            if (e.detail !== 0) return;
            if (modifier) tapModifier(k.code);
            else tapMomentary(k.code);
          }}
          onPointerdown={(e: PointerEvent) => {
            if (props.disabled) return;
            e.preventDefault();
            capturePointer(e);
            if (modifier) modifierDown(k.code, e.pointerId);
            else pressMomentary(k.code, e.pointerId);
          }}
          onPointerup={(e: PointerEvent) => {
            if (modifier) modifierUp(k.code, e.pointerId);
            else releaseMomentary(k.code, e.pointerId);
          }}
          onPointercancel={(e: PointerEvent) => {
            if (modifier) cancelModifier(k.code, e.pointerId);
            else releaseMomentary(k.code, e.pointerId);
          }}
          onLostpointercapture={(e: PointerEvent) => {
            if (modifier) cancelModifier(k.code, e.pointerId);
            else releaseMomentary(k.code, e.pointerId);
          }}
        >
          {legend}
        </button>
      );
    }

    function renderRows(rows: VirtualKey[][], prefix: string) {
      return rows.map((row, index) => (
        <div class="hk-virtual-keyboard__row" key={`${prefix}-${index}`}>
          {row.map((k) => renderKey(k))}
        </div>
      ));
    }

    function renderNative() {
      return (
        <div class="hk-virtual-keyboard__native">
          <input
            ref={nativeInput}
            class="hk-virtual-keyboard__native-input"
            type="text"
            inputmode="text"
            autocomplete="off"
            autocapitalize="off"
            spellcheck={false}
            tabindex={-1}
            aria-label={t("hikari::virtualKeyboard.native.input", "Keyboard input")}
            disabled={props.disabled}
            onKeydown={(e: KeyboardEvent) => pressNativeKey(e.code, e.key)}
            onKeyup={(e: KeyboardEvent) => releaseNativeKey(e.code)}
            onBlur={releaseNativeHeld}
          />
        </div>
      );
    }

    function renderVirtual() {
      return (
        <div class="hk-virtual-keyboard__virtual">
          <div class="hk-virtual-keyboard__toolbar">
            <HkIconButtonGroup
              options={zoneOptions.value}
              modelValue={activeZones.value}
              mode="multiple"
              size="sm"
              aria-label={t("hikari::virtualKeyboard.zones", "Extra key zones")}
              onUpdate:modelValue={(value: string | string[]) => {
                const next = Array.isArray(value) ? value : [];
                if (props.zones === undefined) internalZones.value = next;
                emit("update:zones", next);
              }}
            />
          </div>
          {zoneOpen("function") ? (
            <section
              class="hk-virtual-keyboard__zone"
              data-zone="function"
              role="group"
              aria-label={t("hikari::virtualKeyboard.cluster.function", "Function keys")}
            >
              {renderRows([FUNCTION_ROW], "function")}
            </section>
          ) : null}
          <div class="hk-virtual-keyboard__base">{renderRows(VIRTUAL_BASE_ROWS, "base")}</div>
          {zoneOpen("navigation") || zoneOpen("numpad") ? (
            <div class="hk-virtual-keyboard__extras">
              {zoneOpen("navigation") ? (
                <section
                  class="hk-virtual-keyboard__zone"
                  data-zone="navigation"
                  role="group"
                  aria-label={t("hikari::virtualKeyboard.cluster.navigation", "Navigation keys")}
                >
                  <div class="hk-virtual-keyboard__nav">{NAVIGATION_KEYS.map((k) => renderKey(k))}</div>
                </section>
              ) : null}
              {zoneOpen("numpad") ? (
                <section
                  class="hk-virtual-keyboard__zone"
                  data-zone="numpad"
                  role="group"
                  aria-label={t("hikari::virtualKeyboard.cluster.numpad", "Number pad")}
                >
                  <div class="hk-virtual-keyboard__numpad">{NUMPAD_KEYS.map((k) => renderKey(k))}</div>
                </section>
              ) : null}
            </div>
          ) : null}
        </div>
      );
    }

    function renderGaming() {
      return (
        <div class="hk-virtual-keyboard__gaming">{renderRows(GAMING_ROWS, "gaming")}</div>
      );
    }

    return () => {
      const layout = props.layout;
      return (
        <div
          class="hk-virtual-keyboard"
          data-layout={layout}
          role="group"
          aria-label={t("hikari::virtualKeyboard.label", "Virtual keyboard")}
          aria-disabled={props.disabled || undefined}
        >
          {layout === "native"
            ? renderNative()
            : layout === "virtual"
              ? renderVirtual()
              : renderGaming()}
        </div>
      );
    };
  },
});
