/**
 * HkVirtualKeyboard contracts:
 *
 * - every key is a REAL <button> reporting DOM `code` names, and every
 *   key has an accessible name (localized label or legend);
 * - momentary keys emit down on press and up on release, never a
 *   duplicate up;    MUT:keyboard-no-duplicate-up.
 * - the virtual layout is a standard ANSI-ish board whose five base rows
 *   are always visible; the function / navigation / numpad zones are
 *   toggled from an icon button group of tooltips and default OFF;
 * - modifier state machine (MUT:modifier-tap-must-latch): a short tap
 *   LATCHES a modifier (down once, stays down); holding it with one
 *   pointer while tapping another key is a chord (down already emitted,
 *   up on its own pointer release); the next non-modifier key releases
 *   every latch AFTER that key's up, in reverse latch order; tapping the
 *   same modifier again unlatches it; pointercancel cancels without
 *   latching;
 * - `disabled` refuses every activation, layout switches / disabled
 *   flips / unmounts release everything (the teardown law: a removed
 *   keyboard must not leave the remote's modifier stuck down);
 * - native exposes `openSystemKeyboard()` and renders no in-body summon
 *   button; its hidden input reports the third `key` glyph argument.
 */
import { afterEach, describe, expect, it } from "vitest";
import { createApp, h, nextTick, ref, type Ref } from "vue";

import HkVirtualKeyboard, { type VirtualKeyboardLayout } from "./HkVirtualKeyboard";
import * as barrel from "../index";
import type { VirtualKeyboardPlatform } from "../index";
import { setLocale } from "../i18n/context";

const apps: ReturnType<typeof createApp>[] = [];
const containers: HTMLElement[] = [];

type Event = [string, boolean, string?];

function need<T extends Element>(root: ParentNode, selector: string): T {
  const el = root.querySelector<T>(selector);
  if (!el) throw new Error(`missing ${selector}`);
  return el;
}

interface Mounted {
  container: HTMLElement;
  emitted: Event[];
}

function mountKeyboard(props: Record<string, unknown> = {}): Mounted {
  const container = document.createElement("div");
  document.body.appendChild(container);
  containers.push(container);
  const emitted: Event[] = [];
  const app = createApp({
    render: () =>
      h(HkVirtualKeyboard, {
        ...props,
        // Collect EVERY argument: the native layout adds the `key` glyph as
        // a third one, and a test that truncated it would never see a regression.
        // MUT:native-key-arg-dropped — passing e.code instead of e.key reddens
        // the shifted-character test below.
        onKey: (...args: unknown[]) => emitted.push(args as Event),
      }),
  });
  apps.push(app);
  app.mount(container);
  return { container, emitted };
}

interface Controlled {
  container: HTMLElement;
  emitted: Event[];
  layout: Ref<VirtualKeyboardLayout>;
  disabled: Ref<boolean>;
}

interface ReactiveFixture {
  container: HTMLElement;
  emitted: Event[];
  updatedZones: string[][];
  layout: Ref<VirtualKeyboardLayout>;
  platform: Ref<"windows" | "macos" | "linux">;
  chordMode: Ref<boolean | undefined>;
  zones: Ref<string[] | undefined>;
}

/** Mount with host-controlled platform/chordMode/zones so a prop change can
 *  happen while input is held. Zones stay strictly controlled: the update
 *  event is recorded but never written back unless the test does it.
 *  comment-gate-ok: fixture contract, not component behaviour — the
 *  controlled-zones cases (MUT:keyboard-zones-toggle-while-disabled) assert
 *  the component never writes zones back on its own. */
function mountReactive(initial: {
  layout?: VirtualKeyboardLayout;
  platform?: "windows" | "macos" | "linux";
  chordMode?: boolean;
  zones?: string[];
} = {}): ReactiveFixture {
  const layout = ref<VirtualKeyboardLayout>(initial.layout ?? "virtual");
  const platform = ref<"windows" | "macos" | "linux">(initial.platform ?? "windows");
  const chordMode = ref<boolean | undefined>(initial.chordMode);
  const zones = ref<string[] | undefined>(initial.zones === undefined ? undefined : [...initial.zones]);
  const container = document.createElement("div");
  document.body.appendChild(container);
  containers.push(container);
  const emitted: Event[] = [];
  const updatedZones: string[][] = [];
  const app = createApp({
    render: () =>
      h(HkVirtualKeyboard, {
        layout: layout.value,
        platform: platform.value,
        chordMode: chordMode.value,
        zones: zones.value,
        onKey: (...args: unknown[]) => emitted.push(args as Event),
        "onUpdate:zones": (next: string[]) => updatedZones.push([...next]),
      }),
  });
  apps.push(app);
  app.mount(container);
  return { container, emitted, updatedZones, layout, platform, chordMode, zones };
}

/** Mount with host-controlled layout/disabled so a prop change can happen
 *  while input is actually held. */
function mountControlled(initial: { layout?: VirtualKeyboardLayout; disabled?: boolean } = {}): Controlled {
  const layout = ref<VirtualKeyboardLayout>(initial.layout ?? "native");
  const disabled = ref<boolean>(initial.disabled ?? false);
  const container = document.createElement("div");
  document.body.appendChild(container);
  containers.push(container);
  const emitted: Event[] = [];
  const app = createApp({
    render: () =>
      h(HkVirtualKeyboard, {
        layout: layout.value,
        disabled: disabled.value,
        onKey: (...args: unknown[]) => emitted.push(args as Event),
      }),
  });
  apps.push(app);
  app.mount(container);
  return { container, emitted, layout, disabled };
}

/** Public surface HkVirtualKeyboard exposes via setup expose(). */
interface VirtualKeyboardPublic {
  openSystemKeyboard: () => void;
}

function mountExposed(props: Record<string, unknown> = {}): {
  container: HTMLElement;
  emitted: Event[];
  keyboard: () => VirtualKeyboardPublic;
} {
  const container = document.createElement("div");
  document.body.appendChild(container);
  containers.push(container);
  const emitted: Event[] = [];
  const handle = ref<VirtualKeyboardPublic | null>(null);
  const app = createApp({
    render: () =>
      h(HkVirtualKeyboard, {
        ...props,
        ref: handle,
        onKey: (...args: unknown[]) => emitted.push(args as Event),
      }),
  });
  apps.push(app);
  app.mount(container);
  return {
    container,
    emitted,
    keyboard: () => {
      const instance = handle.value;
      if (!instance) throw new Error("HkVirtualKeyboard ref never populated");
      return instance;
    },
  };
}

function keyByCode(container: HTMLElement, code: string): HTMLButtonElement {
  return need<HTMLButtonElement>(container, `[data-code="${code}"]`);
}

function pointer(
  button: HTMLButtonElement,
  type: "pointerdown" | "pointerup" | "pointercancel" | "pointerleave" | "lostpointercapture",
  pointerId = 1,
) {
  button.dispatchEvent(new PointerEvent(type, { pointerId, bubbles: true, cancelable: true }));
}
const press = (b: HTMLButtonElement, pointerId = 1) => pointer(b, "pointerdown", pointerId);
const release = (b: HTMLButtonElement, pointerId = 1) => pointer(b, "pointerup", pointerId);

function keyboardClick(button: HTMLButtonElement) {
  button.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 }));
}

function latched(button: HTMLButtonElement): boolean {
  return button.getAttribute("aria-pressed") === "true" && button.getAttribute("data-latched") === "true";
}

afterEach(() => {
  while (apps.length) apps.pop()?.unmount();
  while (containers.length) containers.pop()?.remove();
  Reflect.deleteProperty(window.navigator, "virtualKeyboard");
});

describe("HkVirtualKeyboard native layout", () => {
  it("summons the system keyboard through the exposed method and a focused hidden input", async () => {
    const calls: string[] = [];
    Object.defineProperty(window.navigator, "virtualKeyboard", {
      configurable: true,
      value: { show: () => calls.push("show") },
    });
    const mounted = mountExposed({ layout: "native" });
    const input = need<HTMLInputElement>(mounted.container, ".hk-virtual-keyboard__native-input");
    expect(input.type).toBe("text");
    expect(input.getAttribute("aria-label")).toBeTruthy();
    // The old giant in-body summon button is gone: the host draws its own
    // footer icon button and calls the exposed method.
    expect(mounted.container.querySelector(".hk-virtual-keyboard__native-open")).toBeNull();
    expect(need<HTMLElement>(mounted.container, ".hk-virtual-keyboard").textContent).toBe("");
    mounted.keyboard().openSystemKeyboard();
    await nextTick();
    expect(document.activeElement).toBe(input);
    expect(calls).toEqual(["show"]);
  });

  it("expose is a no-op when disabled", async () => {
    const calls: string[] = [];
    Object.defineProperty(window.navigator, "virtualKeyboard", {
      configurable: true,
      value: { show: () => calls.push("show") },
    });
    const mounted = mountExposed({ layout: "native", disabled: true });
    const input = need<HTMLInputElement>(mounted.container, ".hk-virtual-keyboard__native-input");
    mounted.keyboard().openSystemKeyboard();
    await nextTick();
    expect(document.activeElement).not.toBe(input);
    // The disabled leg is the component's own refusal, not the input's
    // `disabled` attribute bouncing the focus: the API call must never
    // fire either (mut: dropping the `props.disabled` guard only
    // reddens this half).
    expect(calls).toEqual([]);
  });

  it("reports every keystroke typed into the native input", async () => {
    const mounted = mountKeyboard({ layout: "native" });
    const input = need<HTMLInputElement>(mounted.container, ".hk-virtual-keyboard__native-input");
    // A shifted character: the OS soft keyboard's Shift lives in `key`, not
    // `code` — a host translating printable text must get the glyph.
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "@", code: "Digit2", bubbles: true }));
    input.dispatchEvent(new KeyboardEvent("keyup", { key: "@", code: "Digit2", bubbles: true }));
    expect(mounted.emitted).toEqual([
      ["Digit2", true, "@"],
      ["Digit2", false, "@"],
    ]);
  });

  it("the native keyup reports the key the code went down with", async () => {
    const mounted = mountKeyboard({ layout: "native" });
    const input = need<HTMLInputElement>(mounted.container, ".hk-virtual-keyboard__native-input");
    // Shift released mid-press: the keyup event's own key differs; the host
    // must still learn WHICH character the down was, so it can pair them.
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "A", code: "KeyA", bubbles: true }));
    input.dispatchEvent(new KeyboardEvent("keyup", { key: "a", code: "KeyA", bubbles: true }));
    expect(mounted.emitted).toEqual([
      ["KeyA", true, "A"],
      ["KeyA", false, "A"],
    ]);
  });

  it("button layouts never attach a key to the event", async () => {
    const mounted = mountKeyboard({ layout: "gaming" });
    const w = need<HTMLButtonElement>(mounted.container, "[data-code='KeyW']");
    w.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 7, bubbles: true }));
    w.dispatchEvent(new PointerEvent("pointerup", { pointerId: 7, bubbles: true }));
    expect(mounted.emitted).toEqual([["KeyW", true], ["KeyW", false]]);
  });

  it("captures the pointer on press so sliding off a key keeps the hold", async () => {
    // jsdom performs no capture redirection, so the hold itself cannot
    // tell capture from no capture here — the pin is the CALL: the key
    // must ask for the pointer it pressed with (mut: dropping
    // `setPointerCapture` leaves every other test green).
    const mounted = mountKeyboard({ layout: "virtual" });
    const shift = keyByCode(mounted.container, "ShiftLeft");
    const captured: number[] = [];
    shift.setPointerCapture = (id: number) => {
      captured.push(id);
    };
    press(shift, 4);
    expect(captured).toEqual([4]);
    const keyA = keyByCode(mounted.container, "KeyA");
    keyA.setPointerCapture = (id: number) => {
      captured.push(id);
    };
    press(keyA, 5);
    // A chord: the held Shift stays down under the second finger.
    expect(captured).toEqual([4, 5]);
    expect(mounted.emitted).toEqual([
      ["ShiftLeft", true],
      ["KeyA", true],
    ]);
  });

  it("works without the Virtual Keyboard API (focus alone)", async () => {
    const mounted = mountExposed({ layout: "native" });
    const input = need<HTMLInputElement>(mounted.container, ".hk-virtual-keyboard__native-input");
    expect(() => mounted.keyboard().openSystemKeyboard()).not.toThrow();
    await nextTick();
    expect(document.activeElement).toBe(input);
  });

  it("releases a held native key when disabled flips or the input loses focus", async () => {
    const mounted = mountControlled({ layout: "native" });
    const input = need<HTMLInputElement>(mounted.container, ".hk-virtual-keyboard__native-input");
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "a", code: "KeyA", bubbles: true }));
    expect(mounted.emitted).toEqual([["KeyA", true, "a"]]);
    mounted.disabled.value = true;
    await nextTick();
    expect(mounted.emitted.slice(1)).toEqual([["KeyA", false, "a"]]);

    mounted.disabled.value = false;
    await nextTick();
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "b", code: "KeyB", bubbles: true }));
    // Tab / Alt+Tab moves focus before the keyup can reach the input.
    input.dispatchEvent(new FocusEvent("blur"));
    expect(mounted.emitted.slice(2)).toEqual([
      ["KeyB", true, "b"],
      ["KeyB", false, "b"],
    ]);
  });

  it("releases a native key from a window keyup and on layout change", async () => {
    const mounted = mountControlled({ layout: "native" });
    const input = need<HTMLInputElement>(mounted.container, ".hk-virtual-keyboard__native-input");
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "a", code: "KeyA", bubbles: true }));
    window.dispatchEvent(new KeyboardEvent("keyup", { key: "a", code: "KeyA", bubbles: true }));
    expect(mounted.emitted).toEqual([
      ["KeyA", true, "a"],
      ["KeyA", false, "a"],
    ]);

    input.dispatchEvent(new KeyboardEvent("keydown", { key: "b", code: "KeyB", bubbles: true }));
    mounted.layout.value = "gaming";
    await nextTick();
    expect(mounted.emitted.slice(2)).toEqual([
      ["KeyB", true, "b"],
      ["KeyB", false, "b"],
    ]);
  });

  it("releases a native key on unmount and keeps the input out of the tab order", () => {
    const mounted = mountControlled({ layout: "native" });
    const input = need<HTMLInputElement>(mounted.container, ".hk-virtual-keyboard__native-input");
    expect(input.tabIndex).toBe(-1);
    input.focus();
    expect(document.activeElement).toBe(input);
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "a", code: "KeyA", bubbles: true }));
    while (apps.length) apps.pop()?.unmount();
    expect(mounted.emitted).toEqual([
      ["KeyA", true, "a"],
      ["KeyA", false, "a"],
    ]);
  });
});

describe("HkVirtualKeyboard virtual layout", () => {
  it("renders the five standard ANSI-ish base rows, always visible", () => {
    const mounted = mountKeyboard({ layout: "virtual" });
    const base = need<HTMLElement>(mounted.container, ".hk-virtual-keyboard__base");
    const rows = [...base.querySelectorAll<HTMLElement>(".hk-virtual-keyboard__row")];
    expect(rows).toHaveLength(5);
    const codes = [...base.querySelectorAll<HTMLButtonElement>("button[data-code]")].map((el) =>
      el.getAttribute("data-code"),
    );
    expect(codes).toEqual([
      "Backquote", "Digit1", "Digit2", "Digit3", "Digit4", "Digit5", "Digit6",
      "Digit7", "Digit8", "Digit9", "Digit0", "Minus", "Equal", "Backspace",
      "Tab", "KeyQ", "KeyW", "KeyE", "KeyR", "KeyT", "KeyY", "KeyU", "KeyI",
      "KeyO", "KeyP", "BracketLeft", "BracketRight", "Backslash",
      "CapsLock", "KeyA", "KeyS", "KeyD", "KeyF", "KeyG", "KeyH", "KeyJ",
      "KeyK", "KeyL", "Semicolon", "Quote", "Enter",
      "ShiftLeft", "KeyZ", "KeyX", "KeyC", "KeyV", "KeyB", "KeyN", "KeyM",
      "Comma", "Period", "Slash", "ShiftRight",
      "ControlLeft", "MetaLeft", "AltLeft", "Space", "AltRight", "MetaRight",
      "ControlRight",
    ]);
    // Standard physical legends, not localized copy, are what a finger
    // reads on the key; the accessible name is still present on every key.
    expect(keyByCode(mounted.container, "ShiftLeft").textContent).toBe("Shift");
    expect(keyByCode(mounted.container, "ControlRight").textContent).toBe("Ctrl");
    expect(keyByCode(mounted.container, "MetaLeft").textContent).toBe("Win");
    expect(keyByCode(mounted.container, "Space").textContent).toBe("Space");
    for (const button of mounted.container.querySelectorAll("button[data-code]")) {
      expect(button.tagName).toBe("BUTTON");
      expect(button.getAttribute("aria-label")).toBeTruthy();
    }
    // Extra zones default OFF.
    expect(mounted.container.querySelector("[data-zone]")).toBeNull();
    expect(containerCode(mounted.container, "F1")).toBe(false);
    expect(containerCode(mounted.container, "ArrowLeft")).toBe(false);
    expect(containerCode(mounted.container, "Numpad7")).toBe(false);
  });

  it("toggles extra zones from the icon button group with standard tooltips", async () => {
    const mounted = mountKeyboard({ layout: "virtual" });
    const group = need<HTMLElement>(mounted.container, ".hk-icon-group");
    expect(group.getAttribute("role")).toBe("group");
    expect(group.getAttribute("aria-label")).toBe("Extra key zones");
    const toggles = [...group.querySelectorAll<HTMLButtonElement>(".hk-icon-group-item")];
    expect(toggles.map((b) => b.getAttribute("data-key"))).toEqual(["function", "navigation", "numpad"]);
    expect(toggles.map((b) => b.getAttribute("aria-label"))).toEqual([
      "Function keys",
      "Navigation keys",
      "Number pad",
    ]);
    // Every toggle rides the standard HkTooltip wrapper (built in by
    // HkIconButtonGroup), not a raw title attribute.
    expect(group.querySelectorAll(".hk-tooltip-wrapper")).toHaveLength(3);
    expect(toggles.every((b) => b.getAttribute("title") === null)).toBe(true);
    expect(toggles[0]!.getAttribute("aria-pressed")).toBe("false");

    toggles[0]!.click();
    await nextTick();
    expect(toggles[0]!.getAttribute("aria-pressed")).toBe("true");
    const functionZone = need<HTMLElement>(mounted.container, '[data-zone="function"]');
    expect(functionZone.getAttribute("role")).toBe("group");
    expect(keyByCode(mounted.container, "Escape")).toBeTruthy();
    for (let i = 1; i <= 12; i++) expect(keyByCode(mounted.container, `F${i}`)).toBeTruthy();

    toggles[1]!.click();
    await nextTick();
    toggles[2]!.click();
    await nextTick();
    const navZone = need<HTMLElement>(mounted.container, '[data-zone="navigation"]');
    const numpadZone = need<HTMLElement>(mounted.container, '[data-zone="numpad"]');
    const base = need<HTMLElement>(mounted.container, ".hk-virtual-keyboard__base");
    // Function row above the base; navigation + numpad below it.
    expect(functionZone.compareDocumentPosition(base) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(base.compareDocumentPosition(navZone) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(base.compareDocumentPosition(numpadZone) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    for (const code of [
      "Insert", "Home", "PageUp", "Delete", "End", "PageDown",
      "ArrowUp", "ArrowLeft", "ArrowDown", "ArrowRight",
      "NumLock", "NumpadDivide", "NumpadMultiply", "NumpadSubtract",
      "Numpad7", "Numpad8", "Numpad9", "NumpadAdd", "Numpad4", "Numpad5",
      "Numpad6", "Numpad1", "Numpad2", "Numpad3", "NumpadEnter", "Numpad0",
      "NumpadDecimal",
    ]) {
      expect(keyByCode(mounted.container, code), code).toBeTruthy();
    }
    // Every key in every zone has an accessible name and no duplicate code.
    const all = [...mounted.container.querySelectorAll<HTMLButtonElement>("button[data-code]")];
    expect(new Set(all.map((b) => b.getAttribute("data-code"))).size).toBe(all.length);
    for (const button of all) expect(button.getAttribute("aria-label")).toBeTruthy();

    // Toggling function off removes the zone but keeps the base intact.
    toggles[0]!.click();
    await nextTick();
    expect(mounted.container.querySelector('[data-zone="function"]')).toBeNull();
    expect(containerCode(mounted.container, "KeyA")).toBe(true);
    expect(containerCode(mounted.container, "Numpad7")).toBe(true);
  });

  it("a momentary key emits down on press and up on release, no duplicate up", () => {
    const mounted = mountKeyboard({ layout: "virtual" });
    const keyA = keyByCode(mounted.container, "KeyA");
    press(keyA, 1);
    expect(mounted.emitted).toEqual([["KeyA", true]]);
    // A second press while held is not a second keydown.
    press(keyA, 2);
    expect(mounted.emitted).toEqual([["KeyA", true]]);
    // The first pointer releasing leaves the second pointer's hold alive.
    release(keyA, 1);
    expect(mounted.emitted).toEqual([["KeyA", true]]);
    release(keyA, 2);
    expect(mounted.emitted).toEqual([
      ["KeyA", true],
      ["KeyA", false],
    ]);
    // A release on a key that is not held is silent.
    release(keyA, 2);
    expect(mounted.emitted).toHaveLength(2);
  });

  it("captures the pointer: sliding off a key keeps the hold until pointerup", () => {
    const mounted = mountKeyboard({ layout: "virtual" });
    const keyA = keyByCode(mounted.container, "KeyA");
    press(keyA, 3);
    pointer(keyA, "pointerleave", 3);
    expect(mounted.emitted).toEqual([["KeyA", true]]);
    pointer(keyA, "pointercancel", 3);
    expect(mounted.emitted).toEqual([
      ["KeyA", true],
      ["KeyA", false],
    ]);
  });

  it("holding Shift while another finger taps a key chords without latching", () => {
    const mounted = mountKeyboard({ layout: "virtual" });
    const shift = keyByCode(mounted.container, "ShiftLeft");
    const keyA = keyByCode(mounted.container, "KeyA");
    press(shift, 1);
    expect(mounted.emitted).toEqual([["ShiftLeft", true]]);
    press(keyA, 2);
    expect(mounted.emitted).toEqual([
      ["ShiftLeft", true],
      ["KeyA", true],
    ]);
    release(keyA, 2);
    expect(mounted.emitted).toEqual([
      ["ShiftLeft", true],
      ["KeyA", true],
      ["KeyA", false],
    ]);
    // The modifier is still held: its up comes when its own pointer ends,
    // and it never latches (MUT:chord-must-not-latch).
    expect(latched(shift)).toBe(false);
    release(shift, 1);
    expect(mounted.emitted).toEqual([
      ["ShiftLeft", true],
      ["KeyA", true],
      ["KeyA", false],
      ["ShiftLeft", false],
    ]);
    expect(latched(shift)).toBe(false);
  });

  it("a short modifier tap latches; the next non-modifier key releases it after its own up", async () => {
    const mounted = mountKeyboard({ layout: "virtual" });
    const shift = keyByCode(mounted.container, "ShiftLeft");
    expect(shift.getAttribute("aria-pressed")).toBe("false");
    press(shift, 1);
    release(shift, 1);
    await nextTick();
    // One down, and it stays down (MUT:modifier-tap-must-latch).
    expect(mounted.emitted).toEqual([["ShiftLeft", true]]);
    expect(latched(shift)).toBe(true);

    const keyA = keyByCode(mounted.container, "KeyA");
    press(keyA, 2);
    release(keyA, 2);
    await nextTick();
    // Release order: the key's up first, then the latched modifier's up.
    expect(mounted.emitted).toEqual([
      ["ShiftLeft", true],
      ["KeyA", true],
      ["KeyA", false],
      ["ShiftLeft", false],
    ]);
    expect(latched(shift)).toBe(false);
  });

  it("multiple latched modifiers release in reverse latch order after the key completes", async () => {
    const mounted = mountKeyboard({ layout: "virtual" });
    const shift = keyByCode(mounted.container, "ShiftLeft");
    const ctrl = keyByCode(mounted.container, "ControlLeft");
    const keyA = keyByCode(mounted.container, "KeyA");
    press(shift, 1);
    release(shift, 1);
    press(ctrl, 2);
    release(ctrl, 2);
    await nextTick();
    expect(latched(shift)).toBe(true);
    expect(latched(ctrl)).toBe(true);
    expect(mounted.emitted).toEqual([
      ["ShiftLeft", true],
      ["ControlLeft", true],
    ]);
    press(keyA, 3);
    release(keyA, 3);
    expect(mounted.emitted).toEqual([
      ["ShiftLeft", true],
      ["ControlLeft", true],
      ["KeyA", true],
      ["KeyA", false],
      ["ControlLeft", false],
      ["ShiftLeft", false],
    ]);
    await nextTick();
    expect(latched(shift)).toBe(false);
    expect(latched(ctrl)).toBe(false);
  });

  it("tapping the same modifier again unlatches it", async () => {
    const mounted = mountKeyboard({ layout: "virtual" });
    const shift = keyByCode(mounted.container, "ShiftLeft");
    press(shift, 1);
    release(shift, 1);
    await nextTick();
    expect(mounted.emitted).toEqual([["ShiftLeft", true]]);
    expect(latched(shift)).toBe(true);
    // The re-press turns the latch into a hold; its pointerup emits up.
    press(shift, 2);
    expect(mounted.emitted).toEqual([["ShiftLeft", true]]);
    release(shift, 2);
    await nextTick();
    expect(mounted.emitted).toEqual([
      ["ShiftLeft", true],
      ["ShiftLeft", false],
    ]);
    expect(latched(shift)).toBe(false);
    // A third tap latches a fresh down.
    press(shift, 3);
    release(shift, 3);
    await nextTick();
    expect(mounted.emitted).toEqual([
      ["ShiftLeft", true],
      ["ShiftLeft", false],
      ["ShiftLeft", true],
    ]);
    expect(latched(shift)).toBe(true);
  });

  it("pointercancel cancels a modifier hold without latching", async () => {
    const mounted = mountKeyboard({ layout: "virtual" });
    const alt = keyByCode(mounted.container, "AltLeft");
    press(alt, 1);
    pointer(alt, "pointercancel", 1);
    await nextTick();
    expect(mounted.emitted).toEqual([
      ["AltLeft", true],
      ["AltLeft", false],
    ]);
    expect(latched(alt)).toBe(false);
  });

  it("keyboard activation taps a momentary key and latches a modifier", async () => {
    const mounted = mountKeyboard({ layout: "virtual" });
    keyboardClick(keyByCode(mounted.container, "KeyZ"));
    expect(mounted.emitted).toEqual([
      ["KeyZ", true],
      ["KeyZ", false],
    ]);
    keyboardClick(keyByCode(mounted.container, "ShiftLeft"));
    await nextTick();
    expect(mounted.emitted.slice(2)).toEqual([["ShiftLeft", true]]);
    expect(latched(keyByCode(mounted.container, "ShiftLeft"))).toBe(true);
    keyboardClick(keyByCode(mounted.container, "ShiftLeft"));
    await nextTick();
    expect(mounted.emitted.slice(2)).toEqual([
      ["ShiftLeft", true],
      ["ShiftLeft", false],
    ]);
  });

  it("disabled mutes every key but keeps zone toggles operable", async () => {
    const mounted = mountKeyboard({ layout: "virtual", disabled: true });
    const keyA = keyByCode(mounted.container, "KeyA");
    expect(keyA.disabled).toBe(true);
    press(keyA, 1);
    release(keyA, 1);
    keyboardClick(keyByCode(mounted.container, "ShiftLeft"));
    expect(mounted.emitted).toEqual([]);
    // Zone toggles emit nothing, so a muted keyboard stays explorable.
    need<HTMLButtonElement>(mounted.container, '.hk-icon-group-item[data-key="numpad"]').click();
    await nextTick();
    expect(mounted.container.querySelector('[data-zone="numpad"]')).not.toBeNull();
    expect(mounted.emitted).toEqual([]);
  });

  it("layout switch releases held and latched keys in teardown order", async () => {
    const mounted = mountControlled({ layout: "virtual" });
    // Latch Shift and hold KeyA — two different release paths at once.
    press(keyByCode(mounted.container, "ShiftLeft"), 1);
    release(keyByCode(mounted.container, "ShiftLeft"), 1);
    await nextTick();
    press(keyByCode(mounted.container, "KeyA"), 2);
    expect(mounted.emitted).toEqual([
      ["ShiftLeft", true],
      ["KeyA", true],
    ]);
    mounted.layout.value = "gaming";
    await nextTick();
    expect(mounted.emitted.slice(2)).toEqual([
      ["KeyA", false],
      ["ShiftLeft", false],
    ]);
    // The latch did NOT survive invisibly into the gaming layout: the
    // gaming Shift has no aria-pressed and emits a fresh hold pair.
    const gamingShift = keyByCode(mounted.container, "ShiftLeft");
    expect(gamingShift.getAttribute("aria-pressed")).toBeNull();
    press(gamingShift, 3);
    release(gamingShift, 3);
    expect(mounted.emitted.slice(4)).toEqual([
      ["ShiftLeft", true],
      ["ShiftLeft", false],
    ]);
  });

  it("disabled flipping on and unmount release everything held or latched", async () => {
    // (a) disabled flip
    const flip = mountControlled({ layout: "virtual" });
    const shiftA = keyByCode(flip.container, "ShiftLeft");
    press(shiftA, 1);
    release(shiftA, 1);
    await nextTick();
    press(keyByCode(flip.container, "KeyB"), 2);
    expect(flip.emitted).toEqual([
      ["ShiftLeft", true],
      ["KeyB", true],
    ]);
    flip.disabled.value = true;
    await nextTick();
    expect(flip.emitted.slice(2)).toEqual([
      ["KeyB", false],
      ["ShiftLeft", false],
    ]);
    // A muted modifier cannot latch anything.
    release(shiftA, 1);
    press(keyByCode(flip.container, "KeyC"), 3);
    release(keyByCode(flip.container, "KeyC"), 3);
    expect(flip.emitted).toHaveLength(4);

    // (b) unmount
    while (apps.length) apps.pop()?.unmount();
    while (containers.length) containers.pop()?.remove();
    const unmounted = mountControlled({ layout: "virtual" });
    press(keyByCode(unmounted.container, "ShiftLeft"), 1);
    release(keyByCode(unmounted.container, "ShiftLeft"), 1);
    await nextTick();
    press(keyByCode(unmounted.container, "KeyB"), 2);
    expect(unmounted.emitted).toEqual([
      ["ShiftLeft", true],
      ["KeyB", true],
    ]);
    while (apps.length) apps.pop()?.unmount();
    expect(unmounted.emitted.slice(2)).toEqual([
      ["KeyB", false],
      ["ShiftLeft", false],
    ]);
  });

  it("names the keyboard group and reports its layout", () => {
    const mounted = mountKeyboard({ layout: "virtual" });
    const root = need<HTMLElement>(mounted.container, ".hk-virtual-keyboard");
    expect(root.getAttribute("role")).toBe("group");
    expect(root.getAttribute("aria-label")).toBeTruthy();
    expect(root.getAttribute("data-layout")).toBe("virtual");
  });
});

function containerCode(container: HTMLElement, code: string): boolean {
  return container.querySelector(`[data-code="${code}"]`) !== null;
}

describe("HkVirtualKeyboard gaming layout", () => {
  it("renders WASD, Space, Shift, Ctrl and digits 1-6 as held keys", () => {
    const mounted = mountKeyboard({ layout: "gaming" });
    const codes = [...mounted.container.querySelectorAll("button[data-code]")].map((el) => el.getAttribute("data-code"));
    expect(codes).toEqual([
      "Digit1",
      "Digit2",
      "Digit3",
      "Digit4",
      "Digit5",
      "Digit6",
      "KeyW",
      "KeyA",
      "KeyS",
      "KeyD",
      "Space",
      "ShiftLeft",
      "ControlLeft",
    ]);
    // Gaming modifiers are HELD, not latched: a game needs a held Shift.
    const shift = keyByCode(mounted.container, "ShiftLeft");
    expect(shift.getAttribute("aria-pressed")).toBeNull();
    press(shift, 1);
    expect(mounted.emitted).toEqual([["ShiftLeft", true]]);
    release(shift, 1);
    expect(mounted.emitted).toEqual([
      ["ShiftLeft", true],
      ["ShiftLeft", false],
    ]);
  });
});

describe("HkVirtualKeyboard shape", () => {
  it("names the keyboard and reports its layout", () => {
    const mounted = mountKeyboard({ layout: "gaming" });
    const root = need<HTMLElement>(mounted.container, ".hk-virtual-keyboard");
    expect(root.getAttribute("role")).toBe("group");
    expect(root.getAttribute("aria-label")).toBeTruthy();
    expect(root.getAttribute("data-layout")).toBe("gaming");
  });
});

describe("HkVirtualKeyboard public barrel", () => {
  it("exports the VirtualKeyboardPlatform type from the barrel", () => {
    // A type-only export has no runtime symbol: the named import above is
    // the compiler pin (TS2305 if index.ts drops the re-export).
    const platform: VirtualKeyboardPlatform = "macos";
    expect(platform).toBe("macos");
    expect(barrel.HkVirtualKeyboard).toBeTruthy();
  });
});

describe("HkVirtualKeyboard platform", () => {
  // MUT:keyboard-platform-windows — the default keycap vocabulary.
  it("defaults to Windows modifier keycaps and accessible names", () => {
    const mounted = mountKeyboard({ layout: "virtual" });
    const control = keyByCode(mounted.container, "ControlLeft");
    expect(control.textContent).toBe("Ctrl");
    expect(control.getAttribute("aria-label")).toBe("Control");
    const alt = keyByCode(mounted.container, "AltLeft");
    expect(alt.textContent).toBe("Alt");
    expect(alt.getAttribute("aria-label")).toBe("Alt");
    const meta = keyByCode(mounted.container, "MetaLeft");
    expect(meta.textContent).toBe("Win");
    expect(meta.getAttribute("aria-label")).toBe("Windows");
    const shift = keyByCode(mounted.container, "ShiftLeft");
    expect(shift.textContent).toBe("Shift");
    expect(shift.getAttribute("aria-label")).toBe("Shift");
  });

  // MUT:keyboard-platform-macos — Control/Option/Command keycaps and names.
  it("uses Control / Option / Command keycaps on macOS", () => {
    const mounted = mountKeyboard({ layout: "virtual", platform: "macos" });
    for (const code of ["ControlLeft", "ControlRight"]) {
      const key = keyByCode(mounted.container, code);
      expect(key.textContent, code).toBe("Control");
      expect(key.getAttribute("aria-label"), code).toBe("Control");
    }
    for (const code of ["AltLeft", "AltRight"]) {
      const key = keyByCode(mounted.container, code);
      expect(key.textContent, code).toBe("Option");
      expect(key.getAttribute("aria-label"), code).toBe("Option");
    }
    for (const code of ["MetaLeft", "MetaRight"]) {
      const key = keyByCode(mounted.container, code);
      expect(key.textContent, code).toBe("Command");
      expect(key.getAttribute("aria-label"), code).toBe("Command");
    }
    expect(keyByCode(mounted.container, "ShiftLeft").textContent).toBe("Shift");
  });

  // MUT:keyboard-platform-linux — Ctrl/Alt/Super keycaps and names.
  it("uses Ctrl / Alt / Super keycaps on Linux", () => {
    const mounted = mountKeyboard({ layout: "virtual", platform: "linux" });
    expect(keyByCode(mounted.container, "ControlLeft").textContent).toBe("Ctrl");
    expect(keyByCode(mounted.container, "ControlLeft").getAttribute("aria-label")).toBe("Control");
    expect(keyByCode(mounted.container, "AltLeft").textContent).toBe("Alt");
    expect(keyByCode(mounted.container, "AltLeft").getAttribute("aria-label")).toBe("Alt");
    const meta = keyByCode(mounted.container, "MetaLeft");
    expect(meta.textContent).toBe("Super");
    expect(meta.getAttribute("aria-label")).toBe("Super");
  });

  // MUT:keyboard-platform-codes-stable — platform never changes DOM codes.
  it("never changes the emitted DOM codes across platforms", () => {
    for (const platform of ["windows", "macos", "linux"] as const) {
      const mounted = mountKeyboard({ layout: "virtual", platform });
      press(keyByCode(mounted.container, "MetaLeft"), 1);
      release(keyByCode(mounted.container, "MetaLeft"), 1);
      // The short modifier tap latches; the next key completes the chord
      // and releases the modifier, all with the same DOM codes.
      press(keyByCode(mounted.container, "KeyA"), 2);
      release(keyByCode(mounted.container, "KeyA"), 2);
      expect(mounted.emitted, platform).toEqual([
        ["MetaLeft", true],
        ["KeyA", true],
        ["KeyA", false],
        ["MetaLeft", false],
      ]);
    }
  });

  // MUT:keyboard-platform-macos-control-locale — macOS Control uses its own Control name.
  it("localizes the macOS Control accessible name consistently across platforms", async () => {
    try {
      await setLocale("zh-Hans");
      const mac = mountKeyboard({ layout: "virtual", platform: "macos" });
      const macControl = keyByCode(mac.container, "ControlLeft");
      expect(macControl.textContent).toBe("Control");
      expect(macControl.getAttribute("aria-label")).toBe("Control 键");
      const win = mountKeyboard({ layout: "virtual", platform: "windows" });
      expect(keyByCode(win.container, "ControlLeft").getAttribute("aria-label")).toBe("Ctrl 键");
    } finally {
      await setLocale("en");
    }
  });

  // MUT:keyboard-platform-reactive — a live platform change re-labels.
  it("updates keycaps when the platform prop changes", async () => {
    const mounted = mountReactive({ platform: "windows" });
    expect(keyByCode(mounted.container, "MetaLeft").textContent).toBe("Win");
    mounted.platform.value = "macos";
    await nextTick();
    expect(keyByCode(mounted.container, "MetaLeft").textContent).toBe("Command");
    expect(keyByCode(mounted.container, "AltLeft").textContent).toBe("Option");
  });
});

describe("HkVirtualKeyboard chord mode", () => {
  // MUT:keyboard-chordmode-gaming-latch — chordMode=true latches in gaming.
  it("chordMode=true latches a gaming modifier for the next key", async () => {
    const mounted = mountKeyboard({ layout: "gaming", chordMode: true });
    const shift = keyByCode(mounted.container, "ShiftLeft");
    expect(shift.getAttribute("aria-pressed")).toBe("false");
    press(shift, 1);
    release(shift, 1);
    await nextTick();
    expect(mounted.emitted).toEqual([["ShiftLeft", true]]);
    expect(latched(shift)).toBe(true);
    const w = keyByCode(mounted.container, "KeyW");
    press(w, 2);
    release(w, 2);
    await nextTick();
    expect(mounted.emitted).toEqual([
      ["ShiftLeft", true],
      ["KeyW", true],
      ["KeyW", false],
      ["ShiftLeft", false],
    ]);
    expect(latched(shift)).toBe(false);
  });

  // MUT:keyboard-chordmode-hold — chordMode=false holds virtual modifiers.
  it("chordMode=false makes virtual modifiers hold instead of latch", async () => {
    const mounted = mountKeyboard({ layout: "virtual", chordMode: false });
    const shift = keyByCode(mounted.container, "ShiftLeft");
    expect(shift.getAttribute("aria-pressed")).toBeNull();
    expect(shift.getAttribute("data-modifier")).toBe("true");
    press(shift, 1);
    expect(mounted.emitted).toEqual([["ShiftLeft", true]]);
    release(shift, 1);
    expect(mounted.emitted).toEqual([
      ["ShiftLeft", true],
      ["ShiftLeft", false],
    ]);
    expect(latched(shift)).toBe(false);
    expect(shift.getAttribute("aria-pressed")).toBeNull();

    // Holding Shift while another finger taps a key still chords cleanly.
    press(shift, 2);
    const keyA = keyByCode(mounted.container, "KeyA");
    press(keyA, 3);
    release(keyA, 3);
    release(shift, 2);
    expect(mounted.emitted.slice(2)).toEqual([
      ["ShiftLeft", true],
      ["KeyA", true],
      ["KeyA", false],
      ["ShiftLeft", false],
    ]);
  });

  // MUT:keyboard-chordmode-keyboard-activation — keyboard activation holds.
  it("chordMode=false keyboard activation taps a modifier down and up without latching", () => {
    const mounted = mountKeyboard({ layout: "virtual", chordMode: false });
    const shift = keyByCode(mounted.container, "ShiftLeft");
    keyboardClick(shift);
    expect(mounted.emitted).toEqual([
      ["ShiftLeft", true],
      ["ShiftLeft", false],
    ]);
    expect(latched(shift)).toBe(false);
  });

  // MUT:keyboard-chordmode-switch-release — flipping chordMode releases held.
  it("changing chordMode releases held or latched modifiers", async () => {
    const mounted = mountReactive({ chordMode: true });
    const shift = keyByCode(mounted.container, "ShiftLeft");
    press(shift, 1);
    release(shift, 1);
    await nextTick();
    expect(mounted.emitted).toEqual([["ShiftLeft", true]]);
    expect(latched(shift)).toBe(true);
    mounted.chordMode.value = false;
    await nextTick();
    expect(mounted.emitted.slice(1)).toEqual([["ShiftLeft", false]]);
    expect(latched(shift)).toBe(false);
    // The fresh hold semantics work immediately after the release.
    const ctrl = keyByCode(mounted.container, "ControlLeft");
    press(ctrl, 2);
    release(ctrl, 2);
    expect(mounted.emitted.slice(2)).toEqual([
      ["ControlLeft", true],
      ["ControlLeft", false],
    ]);
  });
});

describe("HkVirtualKeyboard zones", () => {
  // MUT:keyboard-zones-controlled — controlled list renders the prop and only requests updates.
  it("zones controlled: renders the passed zones and emits update:zones without self-updating", async () => {
    const mounted = mountReactive({ zones: ["function"] });
    expect(mounted.container.querySelector('[data-zone="function"]')).not.toBeNull();
    expect(mounted.container.querySelector('[data-zone="numpad"]')).toBeNull();
    const toggles = [...mounted.container.querySelectorAll<HTMLButtonElement>(".hk-icon-group-item")];
    expect(toggles[0]!.getAttribute("aria-pressed")).toBe("true");
    expect(toggles[2]!.getAttribute("aria-pressed")).toBe("false");

    toggles[2]!.click();
    await nextTick();
    expect(mounted.updatedZones.at(-1)?.slice().sort()).toEqual(["function", "numpad"]);
    expect(
      mounted.container.querySelector('[data-zone="numpad"]'),
      "a controlled list does not self-update",
    ).toBeNull();

    mounted.zones.value = ["function", "numpad"];
    await nextTick();
    expect(mounted.container.querySelector('[data-zone="numpad"]')).not.toBeNull();
    expect(toggles[2]!.getAttribute("aria-pressed")).toBe("true");

    mounted.layout.value = "gaming";
    await nextTick();
    expect(mounted.updatedZones.at(-1), "a layout switch asks a controlled host to close zones").toEqual([]);
  });

  // MUT:keyboard-zones-uncontrolled-silent — uncontrolled layout reset emits nothing.
  it("uncontrolled default starts closed, toggles locally, and resets on a layout switch", async () => {
    const mounted = mountReactive();
    expect(mounted.container.querySelector("[data-zone]")).toBeNull();
    const toggles = [...mounted.container.querySelectorAll<HTMLButtonElement>(".hk-icon-group-item")];
    toggles[1]!.click();
    await nextTick();
    expect(mounted.container.querySelector('[data-zone="navigation"]')).not.toBeNull();
    expect(mounted.updatedZones.at(-1)).toEqual(["navigation"]);
    mounted.layout.value = "gaming";
    await nextTick();
    mounted.layout.value = "virtual";
    await nextTick();
    expect(mounted.container.querySelector("[data-zone]")).toBeNull();
    expect(
      mounted.updatedZones,
      "an uncontrolled layout switch resets its own list without emitting update:zones",
    ).toEqual([["navigation"]]);
    const resetToggles = [...mounted.container.querySelectorAll<HTMLButtonElement>(".hk-icon-group-item")];
    expect(resetToggles.every((b) => b.getAttribute("aria-pressed") === "false")).toBe(true);
  });

  // MUT:keyboard-zones-toggle-while-disabled — toggling emits update:zones (not key) even disabled.
  it("a zone toggle emits update:zones while disabled and never emits key", async () => {
    const updates: string[][] = [];
    const mounted = mountKeyboard({
      layout: "virtual",
      disabled: true,
      "onUpdate:zones": (next: string[]) => updates.push([...next]),
    });
    const toggle = need<HTMLButtonElement>(mounted.container, '.hk-icon-group-item[data-key="numpad"]');
    toggle.click();
    await nextTick();
    expect(updates).toEqual([["numpad"]]);
    expect(mounted.emitted).toEqual([]);
    expect(mounted.container.querySelector('[data-zone="numpad"]')).not.toBeNull();
  });
});
