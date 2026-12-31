/**
 * HkVirtualMousePad gestures contracts:
 *
 * - default gestures="move" is today's move-only surface: it NEVER
 *   presses a button bit and never emits a click pair;
 * - gestures="full" ports the chest plane grammar: touch tap → LEFT
 *   click, quick move → touchpad move, still hold → RIGHT click,
 *   hold-then-move → LEFT drag, mouse primary press → LEFT drag;
 * - the gesture is keyed to its pointerId (MUT:pad-pointerid-guard) and
 *   one-holder-per-bit keeps a foreign-held bit untouched
 *   (MUT:pad-bit-ownership);
 * - pointer capture, window blur, visibilitychange hidden,
 *   lostpointercapture and pointercancel dispose the gesture and release
 *   only the bits it pressed;
 * - every pointerdown on the pad root (inline lobes included; a teleported
 *   buttonsTarget seat is outside the root and never emits) emits 'activity'
 *   so the host can focus its canvas (MUT:pad-activity-root-only).
 * MUT:pad-tap-clicks / MUT:pad-longpress-right / MUT:pad-hold-drag.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick, ref, type Ref } from "vue";

import HkVirtualMousePad from "./HkVirtualMousePad";
import {
  LONG_PRESS_MIN_MS,
  MASK_LEFT,
  MASK_RIGHT,
  TAP_MAX_MS,
  TAP_MAX_TRAVEL_PX,
} from "./remoteInputTypes";
import { useVirtualPointer, type VirtualPointerSinks } from "../composables/useVirtualPointer";

const apps: ReturnType<typeof createApp>[] = [];
const containers: HTMLElement[] = [];

type Frame = [number, number, number];

interface Fixture {
  container: HTMLElement;
  frames: Frame[];
  pointer: ReturnType<typeof useVirtualPointer>;
  root: HTMLElement;
  activity: ReturnType<typeof vi.fn>;
  mode: Ref<"follow" | "planar">;
}

async function mountPad(options: {
  gestures?: "move" | "full";
  mode?: "follow" | "planar";
  buttonsTarget?: HTMLElement | null;
} = {}): Promise<Fixture> {
  const viewport = ref({ width: 100, height: 100 });
  const frames: Frame[] = [];
  const sinks: VirtualPointerSinks = {
    pointer: (x: number, y: number, buttons: number) => frames.push([x, y, buttons]),
    wheel: () => {},
  };
  const pointer = useVirtualPointer(viewport, sinks);
  const mode = ref<"follow" | "planar">(options.mode ?? "planar");
  const activity = vi.fn();
  const container = document.createElement("div");
  document.body.appendChild(container);
  containers.push(container);
  const app = createApp({
    render: () =>
      h(HkVirtualMousePad, {
        pointer,
        viewport: viewport.value,
        mode: mode.value,
        gestures: options.gestures ?? "move",
        buttonsTarget: options.buttonsTarget ?? null,
        onActivity: activity,
      }),
  });
  apps.push(app);
  app.mount(container);
  // The root-ref watchers (activity + gesture binding) attach on the
  // next flush after the template ref populates.
  await nextTick();
  const root = container.querySelector<HTMLElement>(".hk-virtual-mouse-pad");
  if (!root) throw new Error("missing .hk-virtual-mouse-pad");
  return { container, frames, pointer, root, activity, mode };
}

function touchDown(el: Element, pointerId: number, x = 100, y = 100) {
  el.dispatchEvent(
    new PointerEvent("pointerdown", {
      bubbles: true,
      cancelable: true,
      pointerId,
      pointerType: "touch",
      button: 0,
      clientX: x,
      clientY: y,
    }),
  );
}

function mouseDown(el: Element, pointerId: number, x = 100, y = 100, button = 0) {
  el.dispatchEvent(
    new PointerEvent("pointerdown", {
      bubbles: true,
      cancelable: true,
      pointerId,
      pointerType: "mouse",
      button,
      clientX: x,
      clientY: y,
    }),
  );
}

function windowMove(pointerId: number, x: number, y: number, pointerType = "touch") {
  window.dispatchEvent(
    new PointerEvent("pointermove", {
      bubbles: true,
      pointerId,
      pointerType,
      clientX: x,
      clientY: y,
    }),
  );
}

function windowUp(pointerId: number, pointerType = "touch", button = 0) {
  window.dispatchEvent(
    new PointerEvent("pointerup", {
      bubbles: true,
      pointerId,
      pointerType,
      button,
    }),
  );
}

afterEach(() => {
  vi.useRealTimers();
  while (apps.length) apps.pop()?.unmount();
  while (containers.length) containers.pop()?.remove();
});

describe("HkVirtualMousePad default move mode", () => {
  it("never presses a bit or clicks, even for a tap-shaped press", async () => {
    vi.useFakeTimers();
    const mounted = await mountPad();
    touchDown(mounted.root, 1);
    windowUp(1);
    expect(mounted.frames).toEqual([]);
    expect(mounted.pointer.state.buttons).toBe(0);

    // A drag still nudges the pointer with every frame mask 0.
    touchDown(mounted.root, 2, 10, 10);
    windowMove(2, 30, 40);
    windowUp(2);
    expect(mounted.frames.length).toBeGreaterThan(0);
    for (const frame of mounted.frames) {
      expect(frame[2], "move mode must never press a button").toBe(0);
    }
    expect(mounted.pointer.state.buttons).toBe(0);
  });
});

describe("HkVirtualMousePad full gestures", () => {
  it("a touch tap emits one transient LEFT click pair at the pointer (MUT:pad-tap-clicks)", async () => {
    vi.useFakeTimers();
    const mounted = await mountPad({ gestures: "full" });
    touchDown(mounted.root, 1, 100, 100);
    expect(mounted.frames, "a press alone sends no frame").toEqual([]);
    vi.advanceTimersByTime(TAP_MAX_MS - 50);
    windowUp(1);
    expect(mounted.frames).toEqual([
      [50, 50, MASK_LEFT],
      [50, 50, 0],
    ]);
    expect(mounted.pointer.state.buttons).toBe(0);
  });

  it("a quick move before the hold nudges with no bit and one nudge source (MUT:pad-quick-move)", async () => {
    vi.useFakeTimers();
    const mounted = await mountPad({ gestures: "full" });
    touchDown(mounted.root, 1, 100, 100);
    const travel = TAP_MAX_TRAVEL_PX + 12;
    windowMove(1, 100 + travel, 100);
    windowMove(1, 100 + travel + 10, 100);
    // Even after the hold window passes, a quick move never turns into a
    // hold drag: the hold timer stood down at the first move.
    // MUT:pad-quick-move — a hold timer that survives the first move makes
    // the third frame carry a LEFT bit instead of 0.
    vi.advanceTimersByTime(LONG_PRESS_MIN_MS + 100);
    windowMove(1, 100 + travel + 11, 100);
    windowUp(1);
    expect(mounted.frames).toEqual([
      [50 + travel, 50, 0],
      [50 + travel + 10, 50, 0],
      [50 + travel + 11, 50, 0],
    ]);
    expect(mounted.pointer.state.buttons).toBe(0);
  });

  it("a still hold released between the tap and hold windows is a no-op", async () => {
    vi.useFakeTimers();
    const mounted = await mountPad({ gestures: "full" });
    touchDown(mounted.root, 1, 100, 100);
    vi.advanceTimersByTime(TAP_MAX_MS + 1);
    windowUp(1);
    expect(mounted.frames).toEqual([]);
    expect(mounted.pointer.state.buttons).toBe(0);
  });

  it("a still long-press emits one transient RIGHT click pair (MUT:pad-longpress-right)", async () => {
    vi.useFakeTimers();
    const mounted = await mountPad({ gestures: "full" });
    touchDown(mounted.root, 1, 100, 100);
    vi.advanceTimersByTime(LONG_PRESS_MIN_MS + 100);
    expect(mounted.frames, "the hold arms without sending a frame").toEqual([]);
    windowUp(1);
    expect(mounted.frames).toEqual([
      [50, 50, MASK_RIGHT],
      [50, 50, 0],
    ]);
    expect(mounted.frames.some((frame) => (frame[2] & MASK_LEFT) !== 0)).toBe(false);
  });

  it("hold then move presses LEFT once, keeps it held and releases on pointerup (MUT:pad-hold-drag)", async () => {
    vi.useFakeTimers();
    const mounted = await mountPad({ gestures: "full" });
    touchDown(mounted.root, 1, 100, 100);
    vi.advanceTimersByTime(LONG_PRESS_MIN_MS + 100);
    windowMove(1, 130, 100);
    windowMove(1, 140, 110);
    windowUp(1);
    expect(mounted.frames).toEqual([
      [50, 50, MASK_LEFT],
      [80, 50, MASK_LEFT],
      [90, 60, MASK_LEFT],
      [90, 60, 0],
    ]);
    expect(mounted.frames.some((frame) => (frame[2] & MASK_RIGHT) !== 0)).toBe(false);
    expect(mounted.pointer.state.buttons).toBe(0);
  });

  it("a mouse primary press holds LEFT from pointerdown and drags (MUT:pad-mouse-drag)", async () => {
    const mounted = await mountPad({ gestures: "full" });
    mouseDown(mounted.root, 7, 100, 100, 0);
    expect(mounted.frames).toEqual([[50, 50, MASK_LEFT]]);
    windowMove(7, 120, 100, "mouse");
    windowMove(7, 120, 110, "mouse");
    windowUp(7, "mouse", 0);
    expect(mounted.frames).toEqual([
      [50, 50, MASK_LEFT],
      [70, 50, MASK_LEFT],
      [70, 60, MASK_LEFT],
      [70, 60, 0],
    ]);
  });

  it("a mouse secondary press is not a drag and a secondary up keeps the primary drag", async () => {
    const mounted = await mountPad({ gestures: "full" });
    mouseDown(mounted.root, 8, 100, 100, 2);
    expect(mounted.frames, "a non-primary mouse press does nothing").toEqual([]);
    mouseDown(mounted.root, 7, 100, 100, 0);
    windowUp(7, "mouse", 2);
    expect(mounted.pointer.state.buttons, "secondary release is ignored").toBe(MASK_LEFT);
    windowUp(7, "mouse", 0);
    expect(mounted.pointer.state.buttons).toBe(0);
  });

  it("a second finger never joins or ends the primary drag (MUT:pad-pointerid-guard)", async () => {
    vi.useFakeTimers();
    const mounted = await mountPad({ gestures: "full" });
    touchDown(mounted.root, 1, 100, 100);
    vi.advanceTimersByTime(LONG_PRESS_MIN_MS + 100);
    windowMove(1, 130, 100);
    touchDown(mounted.root, 2, 300, 300);
    windowMove(2, 400, 400);
    windowUp(2);
    expect(mounted.frames.at(-1)?.[2], "the primary LEFT bit is still held").toBe(MASK_LEFT);
    windowMove(1, 140, 100);
    windowUp(1);
    expect(mounted.frames.filter(([, , mask]) => (mask & MASK_LEFT) !== 0)).toHaveLength(3);
    expect(mounted.frames.at(-1)).toEqual([90, 50, 0]);
  });

  it("never takes over or releases a foreign-held bit (MUT:pad-bit-ownership)", async () => {
    vi.useFakeTimers();
    const mounted = await mountPad({ gestures: "full" });
    mounted.pointer.press(MASK_LEFT, true);
    expect(mounted.pointer.state.buttons).toBe(MASK_LEFT);
    const before = mounted.frames.length;
    touchDown(mounted.root, 1, 100, 100);
    vi.advanceTimersByTime(LONG_PRESS_MIN_MS + 100);
    windowMove(1, 130, 100);
    windowUp(1);
    expect(mounted.frames.slice(before), "the move rides the foreign-held bit and nothing else").toEqual([
      [80, 50, MASK_LEFT],
    ]);
    expect(mounted.pointer.state.buttons, "the foreign-held bit is still held").toBe(MASK_LEFT);
    mounted.pointer.press(MASK_LEFT, false);
  });

  it("window blur releases the held bit and the pad works again", async () => {
    const mounted = await mountPad({ gestures: "full" });
    mouseDown(mounted.root, 7, 100, 100, 0);
    expect(mounted.pointer.state.buttons).toBe(MASK_LEFT);
    window.dispatchEvent(new Event("blur"));
    expect(mounted.pointer.state.buttons).toBe(0);
    expect(mounted.frames.at(-1)?.[2]).toBe(0);
    touchDown(mounted.root, 8, 100, 100);
    windowUp(8);
    expect(mounted.frames.at(-2)?.[2], "a post-blur tap clicks left").toBe(MASK_LEFT);
  });

  it("hiding the document mid-drag releases the held bit", async () => {
    const mounted = await mountPad({ gestures: "full" });
    mouseDown(mounted.root, 11, 100, 100, 0);
    expect(mounted.pointer.state.buttons).toBe(MASK_LEFT);
    const orig = Object.getOwnPropertyDescriptor(document, "visibilityState");
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
    try {
      document.dispatchEvent(new Event("visibilitychange"));
      expect(mounted.pointer.state.buttons, "hidden releases the held bit").toBe(0);
    } finally {
      if (orig) Object.defineProperty(document, "visibilityState", orig);
      else delete (document as unknown as { visibilityState?: unknown }).visibilityState;
    }
  });

  it("pointercancel releases the held bit and drops the gesture", async () => {
    const mounted = await mountPad({ gestures: "full" });
    mouseDown(mounted.root, 5, 100, 100, 0);
    expect(mounted.pointer.state.buttons).toBe(MASK_LEFT);
    window.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, pointerId: 5 }));
    expect(mounted.pointer.state.buttons).toBe(0);
    const frameCount = mounted.frames.length;
    windowMove(5, 140, 100, "mouse");
    windowUp(5, "mouse", 0);
    expect(mounted.frames.length, "a disposed gesture ignores late events").toBe(frameCount);
  });

  it("lostpointercapture on the pad ends the gesture, but a child's does not", async () => {
    const mounted = await mountPad({ gestures: "full" });
    mouseDown(mounted.root, 12, 100, 100, 0);
    expect(mounted.pointer.state.buttons).toBe(MASK_LEFT);
    const child = document.createElement("div");
    mounted.root.appendChild(child);
    child.dispatchEvent(new PointerEvent("lostpointercapture", { bubbles: true, pointerId: 12 }));
    expect(mounted.pointer.state.buttons, "a child's capture loss is not the pad's").toBe(MASK_LEFT);
    mounted.root.dispatchEvent(new PointerEvent("lostpointercapture", { bubbles: true, pointerId: 12 }));
    expect(mounted.pointer.state.buttons, "the pad's own capture loss ends the drag").toBe(0);
  });

  it("captures the pointer on press and releases it when the gesture ends", async () => {
    const mounted = await mountPad({ gestures: "full" });
    const captured: number[] = [];
    const released: number[] = [];
    let held: number | null = null;
    mounted.root.setPointerCapture = (id: number) => {
      captured.push(id);
      held = id;
    };
    mounted.root.hasPointerCapture = (id: number) => held === id;
    mounted.root.releasePointerCapture = (id: number) => {
      released.push(id);
      held = null;
    };
    touchDown(mounted.root, 42, 100, 100);
    expect(captured).toEqual([42]);
    windowUp(42);
    expect(released).toEqual([42]);
  });

  it("mode switch mid-gesture releases the held bit", async () => {
    const mounted = await mountPad({ gestures: "full" });
    mouseDown(mounted.root, 21, 100, 100, 0);
    expect(mounted.pointer.state.buttons).toBe(MASK_LEFT);
    mounted.mode.value = "follow";
    await nextTick();
    expect(mounted.pointer.state.buttons).toBe(0);
  });

  it("emits activity for every pad-root pointerdown, including an inline lobe button", async () => {
    const mounted = await mountPad({ gestures: "full" });
    touchDown(mounted.root, 1, 100, 100);
    windowUp(1);
    expect(mounted.activity).toHaveBeenCalledTimes(1);
    const middle = mounted.container.querySelector<HTMLElement>('[data-lobe="middle"]');
    if (!middle) throw new Error("missing middle lobe");
    middle.dispatchEvent(
      new PointerEvent("pointerdown", { bubbles: true, pointerId: 2, pointerType: "touch" }),
    );
    expect(mounted.activity, "a lobe press is activity too").toHaveBeenCalledTimes(2);
    expect(mounted.pointer.state.buttons, "the lobe keeps its own press path").toBe(0b010);
  });

  it("emits activity from the pad root only: inline lobes yes, teleported seats no (MUT:pad-activity-root-only)", async () => {
    const inline = await mountPad({ gestures: "full" });
    const inlineLobe = inline.container.querySelector<HTMLElement>('[data-lobe="middle"]');
    if (!inlineLobe) throw new Error("missing inline middle lobe");
    inlineLobe.dispatchEvent(
      new PointerEvent("pointerdown", { bubbles: true, pointerId: 1, pointerType: "touch" }),
    );
    expect(inline.activity, "an inline lobe lives inside the pad root").toHaveBeenCalledTimes(1);
    expect(inline.pointer.state.buttons).toBe(0b010);

    const target = document.createElement("div");
    document.body.appendChild(target);
    containers.push(target);
    const teleported = await mountPad({ gestures: "full", buttonsTarget: target });
    const seatLobe = target.querySelector<HTMLElement>('[data-lobe="left"]');
    if (!seatLobe) throw new Error("missing teleported left lobe");
    seatLobe.dispatchEvent(
      new PointerEvent("pointerdown", { bubbles: true, pointerId: 2, pointerType: "touch" }),
    );
    expect(
      teleported.activity,
      "a teleported seat sits outside the pad root and never emits activity",
    ).not.toHaveBeenCalled();
    expect(teleported.pointer.state.buttons, "the seat still presses the shared pointer").toBe(
      MASK_LEFT,
    );
    touchDown(teleported.root, 3, 100, 100);
    expect(teleported.activity, "the pad root itself still emits").toHaveBeenCalledTimes(1);
    windowUp(3);
  });

  it("emits activity on pointerdown in the default move mode too", async () => {
    const mounted = await mountPad();
    touchDown(mounted.root, 1, 100, 100);
    expect(mounted.activity).toHaveBeenCalledTimes(1);
    windowUp(1);
  });
});
