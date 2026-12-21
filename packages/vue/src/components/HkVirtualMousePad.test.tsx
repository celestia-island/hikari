/**
 * HkVirtualMousePad contracts:
 *
 * - the pad is MOVE-ONLY: a drag on the surface reports pointer frames
 *   and NEVER a button bit (the mutation pin for the planar model);
 *   MUT:planar-no-buttons.
 * - it drives the host's ONE `useVirtualPointer` state — no second
 *   pointer state is created anywhere;
 * - `follow` composes HkVirtualCursor with its three lobes; `planar`
 *   exposes the three buttons through a named seat that can be
 *   teleported into the dock;
 * - one holder per bit: a lobe never takes over a bit another surface
 *   already holds, and releases only what it pressed.
 * MUT:one-holder-per-bit.
 */
import { afterEach, describe, expect, it } from "vitest";
import { createApp, h, nextTick, ref, type Ref } from "vue";

import HkVirtualMousePad, { type HkVirtualMousePadButtonsSlot } from "./HkVirtualMousePad";
import { MASK_LEFT, MASK_MIDDLE, MASK_RIGHT } from "./remoteInputTypes";
import { useVirtualPointer, type VirtualPointerSinks } from "../composables/useVirtualPointer";

const apps: ReturnType<typeof createApp>[] = [];
const containers: HTMLElement[] = [];

type Frame = [number, number, number];

interface Fixture {
  container: HTMLElement;
  frames: Frame[];
  pointer: ReturnType<typeof useVirtualPointer>;
}

function makePointer(): { viewport: { width: number; height: number }; frames: Frame[]; pointer: ReturnType<typeof useVirtualPointer> } {
  const viewport = ref({ width: 100, height: 100 });
  const frames: Frame[] = [];
  const sinks: VirtualPointerSinks = {
    pointer: (x: number, y: number, buttons: number) => frames.push([x, y, buttons]),
    wheel: () => {},
  };
  return { viewport: viewport.value, frames, pointer: useVirtualPointer(viewport, sinks) };
}

interface PadProps {
  mode: "follow" | "planar";
  buttonsTarget?: HTMLElement | null;
}

function mountPad(props: PadProps): Fixture {
  const { viewport, frames, pointer } = makePointer();
  const container = document.createElement("div");
  document.body.appendChild(container);
  containers.push(container);
  const app = createApp({
    render: () =>
      h(HkVirtualMousePad, {
        pointer,
        viewport,
        mode: props.mode,
        buttonsTarget: props.buttonsTarget ?? null,
      }),
  });
  apps.push(app);
  app.mount(container);
  return { container, frames, pointer };
}

interface ControlledFixture extends Fixture {
  mode: Ref<"follow" | "planar">;
  target: Ref<HTMLElement | null>;
}

/** Mount with host-controlled mode/target and an optional seat slot, so a
 *  shape switch can happen while a lobe is actually held. */
function mountControlledPad(initial: {
  mode: "follow" | "planar";
  target?: HTMLElement | null;
  slot?: (slotProps: HkVirtualMousePadButtonsSlot) => ReturnType<typeof h> | null;
}): ControlledFixture {
  const { viewport, frames, pointer } = makePointer();
  const mode = ref<"follow" | "planar">(initial.mode);
  const target = ref<HTMLElement | null>(initial.target ?? null);
  const container = document.createElement("div");
  document.body.appendChild(container);
  containers.push(container);
  const app = createApp({
    render: () =>
      h(
        HkVirtualMousePad,
        { pointer, viewport, mode: mode.value, buttonsTarget: target.value },
        initial.slot ? { buttons: initial.slot } : undefined,
      ),
  });
  apps.push(app);
  app.mount(container);
  return { container, frames, pointer, mode, target };
}

function need<T extends Element>(root: ParentNode, selector: string): T {
  const el = root.querySelector<T>(selector);
  if (!el) throw new Error(`missing ${selector}`);
  return el;
}

function drag(root: Element, from: [number, number], to: [number, number]) {
  root.dispatchEvent(new PointerEvent("pointerdown", {
    bubbles: true,
    pointerId: 1,
    pointerType: "touch",
    clientX: from[0],
    clientY: from[1],
  }));
  window.dispatchEvent(new PointerEvent("pointermove", {
    bubbles: true,
    pointerId: 1,
    pointerType: "touch",
    clientX: to[0],
    clientY: to[1],
  }));
  window.dispatchEvent(new PointerEvent("pointerup", {
    bubbles: true,
    pointerId: 1,
    pointerType: "touch",
    clientX: to[0],
    clientY: to[1],
  }));
}

afterEach(() => {
  while (apps.length) apps.pop()?.unmount();
  while (containers.length) containers.pop()?.remove();
});

describe("HkVirtualMousePad follow mode", () => {
  it("composes the cursor with its three lobes", () => {
    const mounted = mountPad({ mode: "follow" });
    expect(mounted.container.querySelector(".hk-virtual-cursor")).not.toBeNull();
    const lobes = [...mounted.container.querySelectorAll("[data-lobe]")].map((el) => el.getAttribute("data-lobe"));
    expect(lobes).toEqual(["left", "middle", "right"]);
    expect(mounted.container.querySelector(".hk-virtual-mouse-pad__buttons")).toBeNull();
  });

  it("routes a lobe press through the host pointer state", () => {
    const mounted = mountPad({ mode: "follow" });
    const lobe = need<HTMLElement>(mounted.container, '[data-lobe="left"]');
    lobe.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    expect(mounted.pointer.state.buttons).toBe(MASK_LEFT);
    lobe.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
    expect(mounted.pointer.state.buttons).toBe(0);
    // Every frame carried the live mask.
    expect(mounted.frames.at(-1)?.[2]).toBe(0);
  });
});

describe("HkVirtualMousePad planar mode", () => {
  it("renders a move-only surface plus the three-button seat inline", () => {
    const mounted = mountPad({ mode: "planar" });
    expect(mounted.container.querySelector(".hk-virtual-cursor")).toBeNull();
    const buttons = [...mounted.container.querySelectorAll(".hk-virtual-mouse-pad__button")];
    expect(buttons.map((el) => el.getAttribute("data-lobe"))).toEqual(["left", "middle", "right"]);
    expect(need<HTMLElement>(mounted.container, ".hk-virtual-mouse-pad__buttons").hasAttribute("data-inline")).toBe(true);
  });

  it("teleports the three-button seat into the host dock seat", () => {
    const target = document.createElement("div");
    target.className = "dock-seat";
    document.body.appendChild(target);
    containers.push(target);
    const mounted = mountPad({ mode: "planar", buttonsTarget: target });
    expect(target.querySelectorAll(".hk-virtual-mouse-pad__button")).toHaveLength(3);
    expect(mounted.container.querySelector(".hk-virtual-mouse-pad__button")).toBeNull();
  });

  it("a drag moves the pointer and emits no button bits (mutation pin)", () => {
    const mounted = mountPad({ mode: "planar" });
    const root = need<HTMLElement>(mounted.container, ".hk-virtual-mouse-pad");
    drag(root, [10, 10], [30, 40]);
    // Display box is 0x0 in happy-dom, so the scale is 1:1 per axis.
    expect(mounted.pointer.state.x).toBe(70);
    expect(mounted.pointer.state.y).toBe(80);
    expect(mounted.frames.length).toBeGreaterThan(0);
    for (const frame of mounted.frames) {
      expect(frame[2], "the move surface must never press a button").toBe(0);
    }
    expect(mounted.pointer.state.buttons).toBe(0);
  });

  it("the seat's own lobes do press and release through the pointer state", () => {
    const mounted = mountPad({ mode: "planar" });
    const middle = need<HTMLElement>(mounted.container, '[data-lobe="middle"]');
    middle.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    expect(mounted.pointer.state.buttons).toBe(MASK_MIDDLE);
    middle.dispatchEvent(new Event("pointerleave", { bubbles: true }));
    expect(mounted.pointer.state.buttons).toBe(0);
  });

  it("never takes over a bit another surface already holds", () => {
    const mounted = mountPad({ mode: "planar" });
    // Another surface (the dock pad, a host hold) already holds LEFT.
    mounted.pointer.press(MASK_LEFT, true);
    const left = need<HTMLElement>(mounted.container, '[data-lobe="left"]');
    left.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    left.dispatchEvent(new Event("pointerleave", { bubbles: true }));
    expect(mounted.pointer.state.buttons, "the co-resident hold survives").toBe(MASK_LEFT);
  });

  it("unmount releases a lobe this pad still holds", () => {
    const mounted = mountPad({ mode: "planar" });
    const right = need<HTMLElement>(mounted.container, '[data-lobe="right"]');
    right.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    expect(mounted.pointer.state.buttons).toBe(MASK_RIGHT);
    while (apps.length) apps.pop()?.unmount();
    expect(mounted.pointer.state.buttons).toBe(0);
  });

  it("a drag ends with the pointerup (window moves stop moving the pointer)", () => {
    const mounted = mountPad({ mode: "planar" });
    const root = need<HTMLElement>(mounted.container, ".hk-virtual-mouse-pad");
    drag(root, [10, 10], [30, 40]);
    const afterDrag = mounted.pointer.state.x;
    window.dispatchEvent(new PointerEvent("pointermove", {
      bubbles: true,
      pointerId: 1,
      clientX: 90,
      clientY: 90,
    }));
    expect(mounted.pointer.state.x).toBe(afterDrag);
  });
});

describe("HkVirtualMousePad shape", () => {
  it("names the pad and reports its mode", () => {
    const mounted = mountPad({ mode: "follow" });
    const root = need<HTMLElement>(mounted.container, ".hk-virtual-mouse-pad");
    expect(root.getAttribute("role")).toBe("group");
    expect(root.getAttribute("aria-label")).toBeTruthy();
    expect(root.getAttribute("data-mode")).toBe("follow");
  });
});

describe("HkVirtualMousePad seat teardown", () => {
  function seatTarget(): HTMLElement {
    const target = document.createElement("div");
    target.className = "dock-seat";
    document.body.appendChild(target);
    containers.push(target);
    return target;
  }

  function pressLobe(root: ParentNode, key: string, pointerId = 7): HTMLButtonElement {
    const lobe = need<HTMLButtonElement>(root, `[data-lobe="${key}"]`);
    lobe.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId }));
    return lobe;
  }

  it("releases the seat bit when the dock target is cleared", async () => {
    const target = seatTarget();
    const mounted = mountControlledPad({ mode: "planar", target });
    pressLobe(target, "left");
    expect(mounted.pointer.state.buttons).toBe(MASK_LEFT);
    mounted.target.value = null;
    await nextTick();
    expect(mounted.pointer.state.buttons, "a lost seat must not strand the bit").toBe(0);
  });

  it("releases the seat bit when the target element leaves the document", () => {
    const target = seatTarget();
    const mounted = mountControlledPad({ mode: "planar", target });
    pressLobe(target, "right");
    expect(mounted.pointer.state.buttons).toBe(MASK_RIGHT);
    target.remove();
    // The removed button cannot receive its own pointerup; the window does.
    window.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 7 }));
    expect(mounted.pointer.state.buttons).toBe(0);
  });

  it("releases the seat bit when the pad switches back to follow", async () => {
    const target = seatTarget();
    const mounted = mountControlledPad({ mode: "planar", target });
    pressLobe(target, "left");
    expect(mounted.pointer.state.buttons).toBe(MASK_LEFT);
    mounted.mode.value = "follow";
    await nextTick();
    expect(mounted.pointer.state.buttons).toBe(0);
  });

  it("wires a host-provided seat slot to the pad's own press path", () => {
    const target = seatTarget();
    const mounted = mountControlledPad({
      mode: "planar",
      target,
      slot: (slotProps) =>
        h(
          "button",
          {
            class: "host-lobe",
            "data-held": (slotProps.held & MASK_LEFT) !== 0 ? "true" : undefined,
            onPointerdown: () => slotProps.press(MASK_LEFT, true),
            onPointerup: () => slotProps.press(MASK_LEFT, false),
          },
          "host left",
        ),
    });
    const hostLobe = need<HTMLButtonElement>(target, ".host-lobe");
    expect(target.querySelector("[data-lobe]"), "the slot replaces the built-in pills").toBeNull();
    hostLobe.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 9 }));
    expect(mounted.pointer.state.buttons, "the slot button is not dead").toBe(MASK_LEFT);
    hostLobe.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 9 }));
    expect(mounted.pointer.state.buttons).toBe(0);
  });

  it("releases a slot-pressed bit on unmount", () => {
    const target = seatTarget();
    const mounted = mountControlledPad({
      mode: "planar",
      target,
      slot: (slotProps) =>
        h("button", {
          class: "host-lobe",
          onPointerdown: () => slotProps.press(MASK_LEFT, true),
        }),
    });
    need<HTMLButtonElement>(target, ".host-lobe").dispatchEvent(
      new PointerEvent("pointerdown", { bubbles: true, pointerId: 11 }),
    );
    expect(mounted.pointer.state.buttons).toBe(MASK_LEFT);
    while (apps.length) apps.pop()?.unmount();
    expect(mounted.pointer.state.buttons).toBe(0);
  });
});

describe("HkVirtualMousePad slot contract", () => {
  function seatTarget(): HTMLElement {
    const target = document.createElement("div");
    document.body.appendChild(target);
    containers.push(target);
    return target;
  }

  it("releases a slot press through the window when the host drops the button", async () => {
    const target = seatTarget();
    const show = ref(true);
    const mounted = mountControlledPad({
      mode: "planar",
      target,
      slot: (slotProps) =>
        show.value
          ? h("button", {
              class: "host-lobe",
              onPointerdown: () => slotProps.press(MASK_LEFT, true, 21),
            })
          : null,
    });
    need<HTMLButtonElement>(target, ".host-lobe").dispatchEvent(
      new PointerEvent("pointerdown", { bubbles: true, pointerId: 21 }),
    );
    expect(mounted.pointer.state.buttons).toBe(MASK_LEFT);
    // The host v-if-drops the button before the pointerup can reach it.
    show.value = false;
    await nextTick();
    window.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 21 }));
    expect(mounted.pointer.state.buttons, "the window release owns the stranded bit").toBe(0);
  });

  it("ignores masks outside the three pad bits", () => {
    const target = seatTarget();
    const mounted = mountControlledPad({
      mode: "planar",
      target,
      slot: (slotProps) =>
        h("button", {
          class: "host-lobe",
          onPointerdown: () => slotProps.press(0b1000, true, 22),
        }),
    });
    need<HTMLButtonElement>(target, ".host-lobe").dispatchEvent(
      new PointerEvent("pointerdown", { bubbles: true, pointerId: 22 }),
    );
    expect(mounted.pointer.state.buttons, "a foreign mask is refused").toBe(0);
    while (apps.length) apps.pop()?.unmount();
    expect(mounted.pointer.state.buttons, "nothing strands on unmount").toBe(0);
  });

  it("a plain planar pill press on a connected target releases on pointerup", () => {
    const target = seatTarget();
    const mounted = mountControlledPad({ mode: "planar", target });
    const left = need<HTMLButtonElement>(target, '[data-lobe="left"]');
    left.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 31 }));
    expect(mounted.pointer.state.buttons).toBe(MASK_LEFT);
    window.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 31 }));
    expect(mounted.pointer.state.buttons).toBe(0);
  });

  it("releases a held seat bit when the target is disconnected (no pointerup match)", () => {
    const target = seatTarget();
    const mounted = mountControlledPad({ mode: "planar", target });
    need<HTMLButtonElement>(target, '[data-lobe="right"]').dispatchEvent(
      new PointerEvent("pointerdown", { bubbles: true, pointerId: 41 }),
    );
    target.remove();
    // A different pointer id: only the disconnected-target arm can release.
    window.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 99 }));
    expect(mounted.pointer.state.buttons).toBe(0);
  });
});
