// AI-generated: developed with the DeepSeek Harness agent (model GLM-5.3 Flash); human-directed.

import { ChevronDown, ChevronUp } from "lucide-vue-next";

import { defineComponent, onBeforeUnmount, onMounted, ref, watch, type PropType } from "vue";

import { useI18n } from "../i18n/context";
import "./HkVirtualKeyboard.scss";

/** The three keyboard shapes a remote session offers. */
export type VirtualKeyboardLayout = "native" | "ergonomic" | "gaming";

/** One keyboard key. `code` is the DOM `KeyboardEvent.code` name the
 *  emit reports — never a legacy `keyCode`. */
interface VirtualKey {
  code: string;
  /** The physical legend (a keyboard legend, not interface copy). */
  legend: string;
  /** Localized accessible name; without it the legend IS the name. */
  labelKey?: string;
  /** A modifier seat: taps LATCH it instead of holding it. */
  latch?: boolean;
  /** Spans two key columns (Space, Enter, Backspace). */
  wide?: boolean;
}

interface KeyCluster {
  id: string;
  labelKey: string;
  rows: VirtualKey[][];
}

/** The DOM `code` names that latch (the ergonomic layout's modifiers). */
const LATCHING = new Set([
  "ShiftLeft",
  "ShiftRight",
  "ControlLeft",
  "ControlRight",
  "AltLeft",
  "AltRight",
  "MetaLeft",
]);

/** Build a key; the modifier set decides the default latch, and a call
 *  site may override it (the gaming pad HOLDS its modifiers). */
function key(
  code: string,
  legend: string,
  extra: Partial<Pick<VirtualKey, "labelKey" | "wide" | "latch">> = {},
): VirtualKey {
  return { code, legend, latch: LATCHING.has(code), ...extra };
}

/** Function row: Escape + F1–F12. */
const FUNCTION_ROW: VirtualKey[] = [
  key("Escape", "Esc", { labelKey: "hikari::virtualKeyboard.key.escape" }),
  ...Array.from({ length: 12 }, (_unused, i) => key(`F${i + 1}`, `F${i + 1}`)),
];

/** The physical 104-key board's zones (98 keys rendered; six keys get no
 *  dedicated control), split the way hands meet a keyboard:
 *  left-hand letters and their modifiers, right-hand letters, digits,
 *  punctuation and their modifiers, the function row, the navigation
 *  cluster and the number pad. Every cluster collapses on its own. */
const ERGONOMIC_CLUSTERS: KeyCluster[] = [
  { id: "function", labelKey: "hikari::virtualKeyboard.cluster.function", rows: [FUNCTION_ROW] },
  {
    id: "left",
    labelKey: "hikari::virtualKeyboard.cluster.left",
    rows: [
      [key("Backquote", "`"), key("Digit1", "1"), key("Digit2", "2"), key("Digit3", "3"), key("Digit4", "4"), key("Digit5", "5")],
      [key("Tab", "Tab", { labelKey: "hikari::virtualKeyboard.key.tab" }), key("KeyQ", "Q"), key("KeyW", "W"), key("KeyE", "E"), key("KeyR", "R"), key("KeyT", "T")],
      [key("CapsLock", "Caps", { labelKey: "hikari::virtualKeyboard.key.capsLock" }), key("KeyA", "A"), key("KeyS", "S"), key("KeyD", "D"), key("KeyF", "F"), key("KeyG", "G")],
      [key("ShiftLeft", "Shift", { labelKey: "hikari::virtualKeyboard.key.shift" }), key("KeyZ", "Z"), key("KeyX", "X"), key("KeyC", "C"), key("KeyV", "V"), key("KeyB", "B")],
      [
        key("ControlLeft", "Ctrl", { labelKey: "hikari::virtualKeyboard.key.ctrl" }),
        key("AltLeft", "Alt", { labelKey: "hikari::virtualKeyboard.key.alt" }),
        key("MetaLeft", "Meta", { labelKey: "hikari::virtualKeyboard.key.meta" }),
        key("Space", "Space", { labelKey: "hikari::virtualKeyboard.key.space", wide: true }),
      ],
    ],
  },
  {
    id: "right",
    labelKey: "hikari::virtualKeyboard.cluster.right",
    rows: [
      [key("Digit6", "6"), key("Digit7", "7"), key("Digit8", "8"), key("Digit9", "9"), key("Digit0", "0"), key("Minus", "-"), key("Equal", "=")],
      [key("KeyY", "Y"), key("KeyU", "U"), key("KeyI", "I"), key("KeyO", "O"), key("KeyP", "P"), key("BracketLeft", "["), key("BracketRight", "]")],
      [key("KeyH", "H"), key("KeyJ", "J"), key("KeyK", "K"), key("KeyL", "L"), key("Semicolon", ";"), key("Quote", "'"), key("Backslash", "\\")],
      [
        key("KeyN", "N"),
        key("KeyM", "M"),
        key("Comma", ","),
        key("Period", "."),
        key("Slash", "/"),
        key("Backspace", "Back", { labelKey: "hikari::virtualKeyboard.key.backspace", wide: true }),
      ],
      [
        key("ShiftRight", "Shift", { labelKey: "hikari::virtualKeyboard.key.shift" }),
        key("ControlRight", "Ctrl", { labelKey: "hikari::virtualKeyboard.key.ctrl" }),
        key("AltRight", "Alt", { labelKey: "hikari::virtualKeyboard.key.alt" }),
        key("Enter", "Enter", { labelKey: "hikari::virtualKeyboard.key.enter", wide: true }),
      ],
    ],
  },
  {
    id: "navigation",
    labelKey: "hikari::virtualKeyboard.cluster.navigation",
    rows: [
      [
        key("Insert", "Ins", { labelKey: "hikari::virtualKeyboard.key.insert" }),
        key("Home", "Home", { labelKey: "hikari::virtualKeyboard.key.home" }),
        key("PageUp", "PgUp", { labelKey: "hikari::virtualKeyboard.key.pageUp" }),
      ],
      [
        key("Delete", "Del", { labelKey: "hikari::virtualKeyboard.key.delete" }),
        key("End", "End", { labelKey: "hikari::virtualKeyboard.key.end" }),
        key("PageDown", "PgDn", { labelKey: "hikari::virtualKeyboard.key.pageDown" }),
      ],
      [key("ArrowUp", "↑", { labelKey: "hikari::virtualKeyboard.key.arrowUp" })],
      [
        key("ArrowLeft", "←", { labelKey: "hikari::virtualKeyboard.key.arrowLeft" }),
        key("ArrowDown", "↓", { labelKey: "hikari::virtualKeyboard.key.arrowDown" }),
        key("ArrowRight", "→", { labelKey: "hikari::virtualKeyboard.key.arrowRight" }),
      ],
    ],
  },
  {
    id: "numpad",
    labelKey: "hikari::virtualKeyboard.cluster.numpad",
    rows: [
      [
        key("NumLock", "Num", { labelKey: "hikari::virtualKeyboard.key.numLock" }),
        key("NumpadDivide", "/"),
        key("NumpadMultiply", "*"),
        key("NumpadSubtract", "-"),
      ],
      [key("Numpad7", "7"), key("Numpad8", "8"), key("Numpad9", "9"), key("NumpadAdd", "+")],
      [key("Numpad4", "4"), key("Numpad5", "5"), key("Numpad6", "6")],
      [key("Numpad1", "1"), key("Numpad2", "2"), key("Numpad3", "3")],
      [key("Numpad0", "0", { wide: true }), key("NumpadDecimal", ".")],
    ],
  },
];

/** The gaming pad: WASD under the left hand, Space under the thumb, the
 *  two modifiers every game uses and the first six digits — big keys,
 *  HELD while pressed (a game needs a held Shift, not a latch). */
const GAMING_ROWS: VirtualKey[][] = [
  ["Digit1", "Digit2", "Digit3", "Digit4", "Digit5", "Digit6"].map((code) => key(code, code.slice(-1))),
  [key("KeyW", "W")],
  [key("KeyA", "A"), key("KeyS", "S"), key("KeyD", "D")],
  [
    key("Space", "Space", { labelKey: "hikari::virtualKeyboard.key.space", wide: true }),
    key("ShiftLeft", "Shift", { labelKey: "hikari::virtualKeyboard.key.shift", latch: false }),
    key("ControlLeft", "Ctrl", { labelKey: "hikari::virtualKeyboard.key.ctrl", latch: false }),
  ],
];

/** What the Web Platform exposes of the VirtualKeyboard API, read off
 *  `navigator` without asserting a DOM type the ship target may not
 *  declare. */
interface VirtualKeyboardLike {
  show?: () => void;
}

/** The first DOM `code` a latched modifier key reports. */
let keyboardSeq = 0;

/**
 * HkVirtualKeyboard — the remote session's on-screen keyboard.
 *
 * Three layouts, selected by the host (`layout`), each a set of REAL
 * `<button>` keys:
 *
 * - `native` — one button that focuses a hidden `<input>`, which is what
 *   summons the OS soft keyboard on every mobile browser; it also calls
 *   `navigator.virtualKeyboard.show()` where the Virtual Keyboard API
 *   exists. Keystrokes typed into that input are reported through
 *   `onKey` with a THIRD argument — the `KeyboardEvent.key` glyph — so a
 *   host translating printable text gets the already-shifted, layout-correct
 *   character; the button layouts emit two arguments (no glyph exists for
 *   a physical position). A host treats the glyph as text only when it is
 *   exactly one printable character (`Dead`, `Unidentified`, `Process` and
 *   multi-character values must not be translated).
 * - `ergonomic` — the physical 104-key board's zones, rendering 98 of
 *   its keys: function row, left-hand block, right-hand block, navigation
 *   cluster and number pad. Six keys get no dedicated control
 *   (ContextMenu, MetaRight, NumpadEnter, Pause, PrintScreen, ScrollLock),
 *   and the navigation cluster and number pad start folded (72 keys
 *   render initially). Each cluster collapses on its own.
 *   Shift / Ctrl / Alt / Meta are
 *   TOGGLE-LOCK modifiers with a visible latch (`aria-pressed`): the
 *   first tap emits `down` once, the second emits `up` — a phone's
 *   missing shift key, without requiring a second finger.
 * - `gaming` — WASD, Space, Shift, Ctrl and digits 1–6 as large keys.
 *   Every key is HELD while pressed (a game needs a held Shift).
 *
 * The navigation cluster and the number pad start FOLDED in the ergonomic
 * study: the three main groups plus the function row already exceed a
 * phone's anchored-popover height, and those two are the least-used
 * groups.
 *
 * The component owns no transport and no session state: it reports DOM
 * `KeyboardEvent.code` names through `emit("key", code, down)` — plus the
 * `key` glyph as a third argument on the native layout — and the host
 * decides where that goes. `disabled` mutes the keyboard — every
 * key press is refused, teardown still releases whatever was down, and
 * cluster headers stay operable because collapsing a layout emits
 * nothing. A LAYOUT SWITCH releases too: it unmounts the latched key, the
 * held button and the native input, so every held code gets its keyup
 * before the new shape renders — a remote modifier must never be left
 * down by a prop change. The native layout tracks the codes its input put
 * down and releases them on blur, on unmount and from a window-level
 * keyup, because a focus move (Tab, Alt+Tab) eats the input's own keyup.
 */
export default defineComponent({
  name: "HkVirtualKeyboard",
  props: {
    /** Which keyboard shape renders. */
    layout: { type: String as PropType<VirtualKeyboardLayout>, default: "native" },
    /** Mute every key (no `key` emits; latched/held state releases). */
    disabled: { type: Boolean, default: false },
  },
  emits: {
    /** A DOM `code` went down (true) or up (false). The NATIVE layout adds a
     *  third argument — the `KeyboardEvent.key` the hidden input reported —
     *  because the OS soft keyboard's Shift/Caps and non-US layouts live in
     *  `key`, not in `code`; a host that translates printable text (an X11
     *  keysym lane, a text field) must prefer it. The button layouts emit
     *  two arguments (a button is a physical position, no `key` exists). */
    key: (_code: string, _down: boolean, _key?: string) => true,
  },
  setup(props, { emit }) {
    const { t } = useI18n();
    const seq = ++keyboardSeq;
    const nativeInput = ref<HTMLInputElement>();
    /** Clusters the operator folded away. The navigation cluster and the
     *  number pad start FOLDED: together with the three main groups they
     *  make a 104-key board that overflows a phone popover, and those two
     *  are the least-used groups of the study. */
    const foldedClusters = ref<string[]>(["navigation", "numpad"]);
    /** Held momentary keys (pressed, not yet released). A plain Set:
     *  held state is not rendered — only reported and released. */
    const heldKeys = new Set<string>();
    /** Keys held DOWN in the hidden native input (the physical / OS
     *  keyboard). Tracked separately from `heldKeys` because only a
     *  window-level keyup or a blur can release them — the input's own
     *  keyup is lost the moment focus moves (Tab, Alt+Tab). */
    const nativeHeld = new Set<string>();
    /** The `key` each native-held code went down with, so its keyup reports
     *  the same character even if the OS changed shift state in between. */
    const nativeKeys = new Map<string, string>();
    /** Latched modifiers (rendered: the latch is visible). */
    const latchedKeys = ref<string[]>([]);

    function emitKey(code: string, down: boolean, key?: string) {
      if (props.disabled) return;
      // Two arguments unless the native layout has a glyph: a button is a
      // physical position with no `key`, and existing hosts assert the
      // two-argument shape.
      if (key === undefined) emit("key", code, down);
      else emit("key", code, down, key);
    }

    function pressKey(code: string) {
      if (props.disabled || heldKeys.has(code)) return;
      heldKeys.add(code);
      emitKey(code, true);
    }

    function releaseKey(code: string) {
      if (!heldKeys.delete(code)) return;
      emitKey(code, false);
    }

    function tapKey(code: string) {
      pressKey(code);
      releaseKey(code);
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
      emitKey(code, false, nativeKeys.get(code));
      nativeKeys.delete(code);
    }

    /** The input lost focus (Tab, Alt+Tab, a tap elsewhere): its keyup
     *  will never arrive here, so release what it held. */
    function releaseNativeHeld() {
      for (const code of [...nativeHeld]) {
        nativeHeld.delete(code);
        emit("key", code, false, nativeKeys.get(code));
        nativeKeys.delete(code);
      }
    }

    /** A keyup that happens anywhere else still releases the key: a
     *  focus move between keydown and keyup cannot strand the remote. */
    function onWindowKeyup(event: KeyboardEvent) {
      if (nativeHeld.size > 0) releaseNativeKey(event.code);
    }

    /** A latched modifier: down ONCE on the first tap, up on the second. */
    function toggleLatch(code: string) {
      if (props.disabled) return;
      if (latchedKeys.value.includes(code)) {
        latchedKeys.value = latchedKeys.value.filter((held) => held !== code);
        emitKey(code, false);
        return;
      }
      latchedKeys.value = [...latchedKeys.value, code];
      emitKey(code, true);
    }

    /** Release everything this keyboard holds — the teardown honesty
     *  law the dock pad follows. Emits even while `disabled` flips: a
     *  muted keyboard must stop REFUSING activations, not leave the
     *  remote's modifier stuck down. */
    function releaseEverything() {
      for (const code of [...heldKeys]) {
        heldKeys.delete(code);
        emit("key", code, false);
      }
      releaseNativeHeld();
      const latched = [...latchedKeys.value];
      latchedKeys.value = [];
      for (const code of latched) emit("key", code, false);
    }

    watch(
      () => props.disabled,
      (disabled) => {
        if (disabled) releaseEverything();
      },
    );
    // A LAYOUT SWITCH unmounts whatever held a key: the latched modifier's
    // key, the pointer-held key's button and the native input itself. The
    // component's teardown law ("a removed keyboard never leaves the
    // remote stuck") has to cover this prop too, or the remote keeps a
    // modifier down with no control left to release it.
    watch(
      () => props.layout,
      () => releaseEverything(),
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

    function clusterOpen(id: string) {
      return !foldedClusters.value.includes(id);
    }
    function toggleCluster(id: string) {
      foldedClusters.value = clusterOpen(id)
        ? [...foldedClusters.value, id]
        : foldedClusters.value.filter((folded) => folded !== id);
    }

    function keyLabel(k: VirtualKey) {
      return k.labelKey ? t(k.labelKey, k.legend) : k.legend;
    }

    /** The system-keyboard summon: focus the hidden input (the mobile
     *  trigger) and ask the Virtual Keyboard API where it exists. */
    function openNativeKeyboard() {
      if (props.disabled) return;
      nativeInput.value?.focus();
      if (typeof navigator === "undefined") return;
      const api: VirtualKeyboardLike | undefined = Reflect.get(navigator, "virtualKeyboard");
      api?.show?.();
    }

    function clusterId(id: string) {
      return `hk-vk-${seq}-${id}`;
    }

    function renderKey(k: VirtualKey) {
      const isLatch = k.latch === true;
      const latched = isLatch && latchedKeys.value.includes(k.code);
      return (
        <button
          key={k.code}
          type="button"
          class="hk-virtual-keyboard__key"
          data-code={k.code}
          data-latched={latched ? "true" : undefined}
          data-wide={k.wide ? "true" : undefined}
          aria-label={keyLabel(k)}
          aria-pressed={isLatch ? latched : undefined}
          disabled={props.disabled}
          onClick={
            isLatch
              ? () => toggleLatch(k.code)
              : (e: MouseEvent) => {
                  // A keyboard-activated click (Enter / Space on the
                  // focused key) is a full tap; pointer clicks are
                  // already covered by the pointer hold below.
                  if (e.detail === 0) tapKey(k.code);
                }
          }
          onPointerdown={
            isLatch
              ? undefined
              : (e: PointerEvent) => {
                  e.preventDefault();
                  pressKey(k.code);
                }
          }
          onPointerup={isLatch ? undefined : () => releaseKey(k.code)}
          onPointerleave={isLatch ? undefined : () => releaseKey(k.code)}
          onPointercancel={isLatch ? undefined : () => releaseKey(k.code)}
        >
          {keyLabel(k)}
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
          <button
            type="button"
            class="hk-virtual-keyboard__native-open"
            disabled={props.disabled}
            onClick={openNativeKeyboard}
          >
            {t("hikari::virtualKeyboard.native.open", "Open the system keyboard")}
          </button>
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

    function renderCluster(cluster: KeyCluster) {
      const open = clusterOpen(cluster.id);
      const panelId = clusterId(cluster.id);
      const label = t(cluster.labelKey, cluster.id);
      return (
        <section class="hk-virtual-keyboard__cluster" data-cluster={cluster.id} key={cluster.id}>
          <button
            type="button"
            class="hk-virtual-keyboard__cluster-toggle"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => toggleCluster(cluster.id)}
          >
            <span class="hk-virtual-keyboard__cluster-name">{label}</span>
            {open ? <ChevronUp size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}
          </button>
          {open ? (
            <div
              id={panelId}
              class="hk-virtual-keyboard__keys"
              role="group"
              aria-label={label}
            >
              {renderRows(cluster.rows, cluster.id)}
            </div>
          ) : null}
        </section>
      );
    }

    function renderErgonomic() {
      return (
        <div class="hk-virtual-keyboard__zones">
          {ERGONOMIC_CLUSTERS.map((cluster) => renderCluster(cluster))}
        </div>
      );
    }

    function renderGaming() {
      return (
        <div class="hk-virtual-keyboard__gaming">
          {renderRows(GAMING_ROWS, "gaming")}
        </div>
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
            : layout === "ergonomic"
              ? renderErgonomic()
              : renderGaming()}
        </div>
      );
    };
  },
});
