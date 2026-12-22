/**
 * HkVirtualKeyboard contracts:
 *
 * - every key is a REAL <button> reporting DOM `code` names;
 * - a momentary key emits down on press and up on release, never a
 *   duplicate up;
 *   MUT:keyboard-no-duplicate-up.
 * - a latched modifier emits down ONCE on the first tap and up on the
 *   SECOND tap (the mutation pin: a hold-style pair would emit down/up
 *   on every tap and never leave the remote shifted);
 *   MUT:latch-toggles-not-repeat.
 * - `disabled` refuses every activation, and teardown still releases
 *   whatever was held or latched (a removed keyboard must not leave the
 *   remote's modifier stuck down).
 */
import { afterEach, describe, expect, it } from "vitest";
import { createApp, h, nextTick, ref, type Ref } from "vue";

import HkVirtualKeyboard, { type VirtualKeyboardLayout } from "./HkVirtualKeyboard";

const apps: ReturnType<typeof createApp>[] = [];
const containers: HTMLElement[] = [];

type Event = [string, boolean];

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
        onKey: (...args: unknown[]) => emitted.push(args as unknown as Event),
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
        onKey: (code: string, down: boolean) => emitted.push([code, down]),
      }),
  });
  apps.push(app);
  app.mount(container);
  return { container, emitted, layout, disabled };
}

function keyByCode(container: HTMLElement, code: string): HTMLButtonElement {
  return need<HTMLButtonElement>(container, `[data-code="${code}"]`);
}

function press(button: HTMLButtonElement) {
  button.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
}
function release(button: HTMLButtonElement) {
  button.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
}

afterEach(() => {
  while (apps.length) apps.pop()?.unmount();
  while (containers.length) containers.pop()?.remove();
  Reflect.deleteProperty(window.navigator, "virtualKeyboard");
});

describe("HkVirtualKeyboard native layout", () => {
  it("summons the system keyboard through a focused hidden input", async () => {
    const calls: string[] = [];
    Object.defineProperty(window.navigator, "virtualKeyboard", {
      configurable: true,
      value: { show: () => calls.push("show") },
    });
    const mounted = mountKeyboard({ layout: "native" });
    const input = need<HTMLInputElement>(mounted.container, ".hk-virtual-keyboard__native-input");
    expect(input.type).toBe("text");
    expect(input.getAttribute("aria-label")).toBeTruthy();
    need<HTMLButtonElement>(mounted.container, ".hk-virtual-keyboard__native-open").click();
    await nextTick();
    expect(document.activeElement).toBe(input);
    expect(calls).toEqual(["show"]);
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

  it("works without the Virtual Keyboard API (focus alone)", async () => {
    const mounted = mountKeyboard({ layout: "native" });
    expect(() => {
      need<HTMLButtonElement>(mounted.container, ".hk-virtual-keyboard__native-open").click();
    }).not.toThrow();
  });
});

describe("HkVirtualKeyboard ergonomic layout", () => {
  it("renders the five 104-key clusters as collapsible zones", async () => {
    const mounted = mountKeyboard({ layout: "ergonomic" });
    const clusters = [...mounted.container.querySelectorAll("[data-cluster]")];
    expect(clusters.map((el) => el.getAttribute("data-cluster"))).toEqual([
      "function",
      "left",
      "right",
      "navigation",
      "numpad",
    ]);
    // The three typing groups start open; the navigation cluster and the
    // number pad start folded so a phone popover fits (S2 of the review).
    for (const cluster of clusters) {
      const id = cluster.getAttribute("data-cluster");
      const toggle = need<HTMLButtonElement>(cluster, ".hk-virtual-keyboard__cluster-toggle");
      const folded = id === "navigation" || id === "numpad";
      expect(toggle.getAttribute("aria-expanded"), `${id} default fold`).toBe(folded ? "false" : "true");
    }
    // Every key is a real button carrying its DOM code.
    for (const button of mounted.container.querySelectorAll("button[data-code]")) {
      expect(button.tagName).toBe("BUTTON");
      expect(button.getAttribute("aria-label")).toBeTruthy();
    }
    expect(keyByCode(mounted.container, "KeyW")).toBeTruthy();
    expect(keyByCode(mounted.container, "F12")).toBeTruthy();
    // The folded groups still hold their keys behind their toggles.
    for (const id of ["navigation", "numpad"]) {
      need<HTMLButtonElement>(need<HTMLElement>(mounted.container, `[data-cluster="${id}"]`), ".hk-virtual-keyboard__cluster-toggle").click();
    }
    await nextTick();
    expect(keyByCode(mounted.container, "Numpad7")).toBeTruthy();
    expect(keyByCode(mounted.container, "ArrowLeft")).toBeTruthy();
  });

  it("folds and unfolds one cluster without touching the others", async () => {
    const mounted = mountKeyboard({ layout: "ergonomic" });
    const left = need<HTMLElement>(mounted.container, '[data-cluster="left"]');
    const right = need<HTMLElement>(mounted.container, '[data-cluster="right"]');
    need<HTMLButtonElement>(left, ".hk-virtual-keyboard__cluster-toggle").click();
    await nextTick();
    expect(need<HTMLButtonElement>(left, ".hk-virtual-keyboard__cluster-toggle").getAttribute("aria-expanded")).toBe("false");
    expect(left.querySelector("[data-code]")).toBeNull();
    expect(right.querySelector("[data-code]")).not.toBeNull();
    need<HTMLButtonElement>(left, ".hk-virtual-keyboard__cluster-toggle").click();
    await nextTick();
    expect(left.querySelector('[data-code="KeyW"]')).not.toBeNull();
  });

  it("a momentary key emits down on press and up on release", () => {
    const mounted = mountKeyboard({ layout: "ergonomic" });
    const keyA = keyByCode(mounted.container, "KeyA");
    press(keyA);
    expect(mounted.emitted).toEqual([["KeyA", true]]);
    // A second press while held is not a second keydown.
    press(keyA);
    expect(mounted.emitted).toEqual([["KeyA", true]]);
    release(keyA);
    expect(mounted.emitted).toEqual([
      ["KeyA", true],
      ["KeyA", false],
    ]);
    // A release on a key that is not held is silent (the pointerleave
    // after the pointerup is the common path).
    keyA.dispatchEvent(new PointerEvent("pointerleave", { bubbles: true }));
    expect(mounted.emitted).toHaveLength(2);
  });

  it("a latched modifier emits down once and up only on the second tap", async () => {
    const mounted = mountKeyboard({ layout: "ergonomic" });
    const shift = keyByCode(mounted.container, "ShiftLeft");
    expect(shift.getAttribute("aria-pressed")).toBe("false");
    shift.click();
    await nextTick();
    expect(mounted.emitted, "one down, and it stays down").toEqual([["ShiftLeft", true]]);
    expect(shift.getAttribute("aria-pressed")).toBe("true");
    expect(shift.getAttribute("data-latched")).toBe("true");
    // A second tap releases the latch — and only now.
    shift.click();
    await nextTick();
    expect(mounted.emitted).toEqual([
      ["ShiftLeft", true],
      ["ShiftLeft", false],
    ]);
    expect(shift.getAttribute("aria-pressed")).toBe("false");
    // A third tap latches again: down once more.
    shift.click();
    await nextTick();
    expect(mounted.emitted).toEqual([
      ["ShiftLeft", true],
      ["ShiftLeft", false],
      ["ShiftLeft", true],
    ]);
  });

  it("a latch never emits the hold-style pair on one tap", async () => {
    // The mutation pin: latching a modifier through the momentary path
    // would emit down+up on the same tap (the remote never stays shifted).
    // MUT:latch-toggles-not-repeat.
    const mounted = mountKeyboard({ layout: "ergonomic" });
    const ctrl = keyByCode(mounted.container, "ControlLeft");
    // A latch key has no pointer-hold path at all: the press/release a
    // hold key would report here must stay silent.
    press(ctrl);
    release(ctrl);
    expect(mounted.emitted, "the hold path is not wired for a latch").toEqual([]);
    // One tap = one down, and it stays latched.
    ctrl.click();
    await nextTick();
    expect(mounted.emitted).toEqual([["ControlLeft", true]]);
    ctrl.click();
    await nextTick();
    expect(mounted.emitted).toEqual([
      ["ControlLeft", true],
      ["ControlLeft", false],
    ]);
  });

  it("keyboard activation taps a momentary key", () => {
    const mounted = mountKeyboard({ layout: "ergonomic" });
    const keyZ = keyByCode(mounted.container, "KeyZ");
    // Enter/Focus activation is a click with detail === 0.
    keyZ.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 }));
    expect(mounted.emitted).toEqual([
      ["KeyZ", true],
      ["KeyZ", false],
    ]);
  });

  it("disabled mutes every key", () => {
    const mounted = mountKeyboard({ layout: "ergonomic", disabled: true });
    const keyA = keyByCode(mounted.container, "KeyA");
    expect(keyA.disabled).toBe(true);
    press(keyA);
    release(keyA);
    keyByCode(mounted.container, "ShiftLeft").click();
    expect(mounted.emitted).toEqual([]);
  });

  it("unmounting releases held and latched keys", () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    containers.push(container);
    const emitted: Event[] = [];
    const app = createApp({
      render: () =>
        h(HkVirtualKeyboard, {
          layout: "ergonomic",
          onKey: (code: string, down: boolean) => emitted.push([code, down]),
        }),
    });
    app.mount(container);
    keyByCode(container, "ShiftLeft").click();
    press(keyByCode(container, "KeyB"));
    expect(emitted).toEqual([
      ["ShiftLeft", true],
      ["KeyB", true],
    ]);
    app.unmount();
    expect(emitted.slice(2).sort()).toEqual([
      ["KeyB", false],
      ["ShiftLeft", false],
    ]);
  });
});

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
    expect(keyByCode(mounted.container, "ShiftLeft").getAttribute("aria-pressed")).toBeNull();
    const shift = keyByCode(mounted.container, "ShiftLeft");
    press(shift);
    expect(mounted.emitted).toEqual([["ShiftLeft", true]]);
    release(shift);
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

describe("HkVirtualKeyboard layout switches", () => {
  it("releases a held key and a latched modifier when the layout changes", async () => {
    const mounted = mountControlled({ layout: "ergonomic" });
    // Latch Shift, hold KeyA — two different release paths at once.
    keyByCode(mounted.container, "ShiftLeft").click();
    press(keyByCode(mounted.container, "KeyA"));
    expect(mounted.emitted).toEqual([
      ["ShiftLeft", true],
      ["KeyA", true],
    ]);
    mounted.layout.value = "gaming";
    await nextTick();
    expect(mounted.emitted.slice(2).sort()).toEqual([
      ["KeyA", false],
      ["ShiftLeft", false],
    ]);
    // The latch did NOT survive invisibly into the gaming layout:
    // switching back shows an unpressed modifier, and the gaming Shift
    // emits a fresh down rather than a duplicate of a live latch.
    mounted.layout.value = "ergonomic";
    await nextTick();
    expect(keyByCode(mounted.container, "ShiftLeft").getAttribute("aria-pressed")).toBe("false");
  });

  it("releases a key held in the native input when the layout changes", async () => {
    const mounted = mountControlled({ layout: "native" });
    const input = need<HTMLInputElement>(mounted.container, ".hk-virtual-keyboard__native-input");
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "a", code: "KeyA", bubbles: true }));
    expect(mounted.emitted).toEqual([["KeyA", true]]);
    mounted.layout.value = "gaming";
    await nextTick();
    expect(mounted.emitted.slice(1)).toEqual([["KeyA", false]]);
  });
});

describe("HkVirtualKeyboard native key release", () => {
  function nativeInput(container: HTMLElement): HTMLInputElement {
    return need<HTMLInputElement>(container, ".hk-virtual-keyboard__native-input");
  }

  it("releases a held native key when disabled flips", async () => {
    const mounted = mountControlled({ layout: "native" });
    nativeInput(mounted.container).dispatchEvent(
      new KeyboardEvent("keydown", { key: "a", code: "KeyA", bubbles: true }),
    );
    expect(mounted.emitted).toEqual([["KeyA", true]]);
    mounted.disabled.value = true;
    await nextTick();
    expect(mounted.emitted.slice(1)).toEqual([["KeyA", false]]);
  });

  it("releases a held native key when the input loses focus", () => {
    const mounted = mountControlled({ layout: "native" });
    const input = nativeInput(mounted.container);
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "a", code: "KeyA", bubbles: true }));
    // Tab / Alt+Tab moves focus before the keyup can reach the input.
    input.dispatchEvent(new FocusEvent("blur"));
    expect(mounted.emitted).toEqual([
      ["KeyA", true],
      ["KeyA", false],
    ]);
  });

  it("releases a native key from a window keyup (focus moved away)", () => {
    const mounted = mountControlled({ layout: "native" });
    nativeInput(mounted.container).dispatchEvent(
      new KeyboardEvent("keydown", { key: "a", code: "KeyA", bubbles: true }),
    );
    window.dispatchEvent(new KeyboardEvent("keyup", { key: "a", code: "KeyA", bubbles: true }));
    expect(mounted.emitted).toEqual([
      ["KeyA", true],
      ["KeyA", false],
    ]);
  });

  it("releases a native key on unmount", () => {
    const mounted = mountControlled({ layout: "native" });
    nativeInput(mounted.container).dispatchEvent(
      new KeyboardEvent("keydown", { key: "a", code: "KeyA", bubbles: true }),
    );
    while (apps.length) apps.pop()?.unmount();
    expect(mounted.emitted).toEqual([
      ["KeyA", true],
      ["KeyA", false],
    ]);
  });

  it("keeps the hidden input out of the tab order", () => {
    const mounted = mountControlled({ layout: "native" });
    const input = nativeInput(mounted.container);
    expect(input.tabIndex).toBe(-1);
    // Still programmatically focusable — that focus is what summons the OS keyboard.
    input.focus();
    expect(document.activeElement).toBe(input);
  });
});
