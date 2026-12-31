import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick, ref, type Ref } from "vue";

import {
  useVirtualPadGestures,
  type VirtualPadGestureOptions,
} from "./useVirtualPadGestures";
import * as barrel from "../index";
import type { VirtualPadGestureOptions as BarrelOptions } from "../index";
import { useVirtualPointer, type VirtualPointerSinks } from "./useVirtualPointer";
import {
  LONG_PRESS_MIN_MS,
  MASK_LEFT,
  MASK_RIGHT,
  TAP_MAX_MS,
  TAP_MAX_TRAVEL_PX,
} from "../components/remoteInputTypes";

const apps: ReturnType<typeof createApp>[] = [];
const containers: HTMLElement[] = [];

type Frame = [number, number, number];

interface Fixture {
  host: Ref<HTMLElement | null>;
  el: HTMLElement;
  enabled: Ref<boolean>;
  frames: Frame[];
  pointer: ReturnType<typeof useVirtualPointer>;
  reset: () => void;
  unmount: () => void;
}

function mount(options: { enabled?: boolean; opts?: VirtualPadGestureOptions } = {}): Fixture {
  const viewport = ref({ width: 100, height: 100 });
  const frames: Frame[] = [];
  const sinks: VirtualPointerSinks = {
    pointer: (x: number, y: number, buttons: number) => frames.push([x, y, buttons]),
    wheel: () => {},
  };
  const pointer = useVirtualPointer(viewport, sinks);
  const el = document.createElement("div");
  document.body.appendChild(el);
  containers.push(el);
  const host = ref<HTMLElement | null>(el);
  const enabled = ref(options.enabled ?? true);
  let api: { reset(): void } | null = null;
  const app = createApp(
    defineComponent({
      setup() {
        api = useVirtualPadGestures(host, pointer, enabled, options.opts);
        return () => h("div");
      },
    }),
  );
  apps.push(app);
  const root = document.createElement("div");
  document.body.appendChild(root);
  containers.push(root);
  app.mount(root);
  return {
    host,
    el,
    enabled,
    frames,
    pointer,
    reset: () => api!.reset(),
    unmount: () => app.unmount(),
  };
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
    new PointerEvent("pointerup", { bubbles: true, pointerId, pointerType, button }),
  );
}

afterEach(() => {
  vi.useRealTimers();
  while (apps.length) apps.pop()?.unmount();
  while (containers.length) containers.pop()?.remove();
});

describe("useVirtualPadGestures", () => {
  it("exports the composable and its options type from the public barrel", () => {
    expect(typeof barrel.useVirtualPadGestures).toBe("function");
    // The named type import is the compiler pin for the type-only export.
    const options: BarrelOptions = { longPressMs: 1 };
    expect(options.longPressMs).toBe(1);
  });

  it("resolves a pointer getter per gesture so a swapped pointer is followed (MUT:pad-pointer-per-gesture)", () => {
    vi.useFakeTimers();
    const viewport = ref({ width: 100, height: 100 });
    const framesA: Frame[] = [];
    const framesB: Frame[] = [];
    const pointerA = useVirtualPointer(viewport, {
      pointer: (x: number, y: number, buttons: number) => framesA.push([x, y, buttons]),
      wheel: () => {},
    });
    const pointerB = useVirtualPointer(viewport, {
      pointer: (x: number, y: number, buttons: number) => framesB.push([x, y, buttons]),
      wheel: () => {},
    });
    let current = pointerA;
    const el = document.createElement("div");
    document.body.appendChild(el);
    containers.push(el);
    const host = ref<HTMLElement | null>(el);
    const enabled = ref(true);
    const app = createApp(
      defineComponent({
        setup() {
          useVirtualPadGestures(host, () => current, enabled);
          return () => h("div");
        },
      }),
    );
    apps.push(app);
    const root = document.createElement("div");
    document.body.appendChild(root);
    containers.push(root);
    app.mount(root);

    touchDown(el, 1, 100, 100);
    windowUp(1);
    expect(framesA).toEqual([
      [50, 50, MASK_LEFT],
      [50, 50, 0],
    ]);
    expect(framesB).toEqual([]);

    // The host swaps its pointer between gestures: the getter is resolved
    // when the next gesture starts, not at setup.
    current = pointerB;
    touchDown(el, 2, 100, 100);
    windowUp(2);
    expect(framesA, "the old pointer sees no second gesture").toEqual([
      [50, 50, MASK_LEFT],
      [50, 50, 0],
    ]);
    expect(framesB).toEqual([
      [50, 50, MASK_LEFT],
      [50, 50, 0],
    ]);
  });

  it("a quick still touch tap is a transient LEFT click pair (MUT:pad-tap-clicks)", () => {
    vi.useFakeTimers();
    const f = mount();
    touchDown(f.el, 1, 100, 100);
    vi.advanceTimersByTime(TAP_MAX_MS - 50);
    windowUp(1);
    expect(f.frames).toEqual([
      [50, 50, MASK_LEFT],
      [50, 50, 0],
    ]);
    expect(f.pointer.state.buttons).toBe(0);
  });

  it("moving past travel before the hold nudges with no bit (MUT:pad-quick-move)", () => {
    vi.useFakeTimers();
    const f = mount();
    touchDown(f.el, 1, 100, 100);
    const travel = TAP_MAX_TRAVEL_PX + 12;
    windowMove(1, 100 + travel, 100);
    vi.advanceTimersByTime(LONG_PRESS_MIN_MS + 100);
    windowMove(1, 100 + travel + 10, 100);
    windowUp(1);
    expect(f.frames).toEqual([
      [50 + travel, 50, 0],
      [50 + travel + 10, 50, 0],
    ]);
    expect(f.pointer.state.buttons).toBe(0);
  });

  it("a still hold released between the tap and hold windows emits nothing", () => {
    vi.useFakeTimers();
    const f = mount();
    touchDown(f.el, 1, 100, 100);
    vi.advanceTimersByTime(TAP_MAX_MS + 1);
    windowUp(1);
    expect(f.frames).toEqual([]);
  });

  it("a still long-press lifted emits one transient RIGHT click pair (MUT:pad-longpress-right)", () => {
    vi.useFakeTimers();
    const f = mount();
    touchDown(f.el, 1, 100, 100);
    vi.advanceTimersByTime(LONG_PRESS_MIN_MS + 100);
    expect(f.frames).toEqual([]);
    windowUp(1);
    expect(f.frames).toEqual([
      [50, 50, MASK_RIGHT],
      [50, 50, 0],
    ]);
  });

  it("hold then move presses LEFT once and releases on pointerup (MUT:pad-hold-drag)", () => {
    vi.useFakeTimers();
    const f = mount();
    touchDown(f.el, 1, 100, 100);
    vi.advanceTimersByTime(LONG_PRESS_MIN_MS + 100);
    windowMove(1, 130, 100);
    windowMove(1, 140, 110);
    windowUp(1);
    expect(f.frames).toEqual([
      [50, 50, MASK_LEFT],
      [80, 50, MASK_LEFT],
      [90, 60, MASK_LEFT],
      [90, 60, 0],
    ]);
  });

  it("a mouse primary press holds LEFT from pointerdown", () => {
    const f = mount();
    mouseDown(f.el, 7, 100, 100, 0);
    expect(f.frames).toEqual([[50, 50, MASK_LEFT]]);
    windowMove(7, 120, 100, "mouse");
    windowUp(7, "mouse", 0);
    expect(f.frames).toEqual([
      [50, 50, MASK_LEFT],
      [70, 50, MASK_LEFT],
      [70, 50, 0],
    ]);
  });

  it("a non-primary mouse press starts nothing", () => {
    const f = mount();
    mouseDown(f.el, 7, 100, 100, 2);
    windowMove(7, 120, 100, "mouse");
    windowUp(7, "mouse", 2);
    expect(f.frames).toEqual([]);
    expect(f.pointer.state.buttons).toBe(0);
  });

  it("a second pointer never starts, joins or ends the primary gesture (MUT:pad-pointerid-guard)", () => {
    vi.useFakeTimers();
    const f = mount();
    touchDown(f.el, 1, 100, 100);
    vi.advanceTimersByTime(LONG_PRESS_MIN_MS + 100);
    windowMove(1, 130, 100);
    touchDown(f.el, 2, 300, 300);
    windowMove(2, 400, 400);
    windowUp(2);
    expect(f.pointer.state.buttons).toBe(MASK_LEFT);
    windowMove(1, 140, 100);
    windowUp(1);
    expect(f.frames).toEqual([
      [50, 50, MASK_LEFT],
      [80, 50, MASK_LEFT],
      [90, 50, MASK_LEFT],
      [90, 50, 0],
    ]);
  });

  it("never takes over or releases a foreign-held bit (MUT:pad-bit-ownership)", () => {
    vi.useFakeTimers();
    const f = mount();
    f.pointer.press(MASK_LEFT, true);
    const before = f.frames.length;
    touchDown(f.el, 1, 100, 100);
    vi.advanceTimersByTime(LONG_PRESS_MIN_MS + 100);
    windowMove(1, 130, 100);
    windowUp(1);
    expect(f.frames.slice(before)).toEqual([[80, 50, MASK_LEFT]]);
    expect(f.pointer.state.buttons).toBe(MASK_LEFT);
  });

  it("releases only its own bit when another surface holds RIGHT (MUT:pad-release-own-bits)", () => {
    const disposePaths = ["pointerup", "pointercancel", "blur", "reset"] as const;
    for (const path of disposePaths) {
      const f = mount();
      f.pointer.press(MASK_RIGHT, true);
      mouseDown(f.el, 7, 100, 100, 0);
      expect(f.pointer.state.buttons, path).toBe(MASK_LEFT | MASK_RIGHT);
      if (path === "pointerup") windowUp(7, "mouse", 0);
      else if (path === "pointercancel") {
        window.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, pointerId: 7 }));
      } else if (path === "blur") window.dispatchEvent(new Event("blur"));
      else f.reset();
      expect(
        f.pointer.state.buttons,
        path + ": the gesture releases only LEFT and leaves the foreign RIGHT held",
      ).toBe(MASK_RIGHT);
    }
  });

  it("window blur, pointercancel and a hidden document each dispose the gesture", () => {
    const blur = mount();
    mouseDown(blur.el, 7, 100, 100, 0);
    window.dispatchEvent(new Event("blur"));
    expect(blur.pointer.state.buttons).toBe(0);

    const cancel = mount();
    mouseDown(cancel.el, 8, 100, 100, 0);
    window.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, pointerId: 8 }));
    expect(cancel.pointer.state.buttons).toBe(0);

    const hidden = mount();
    mouseDown(hidden.el, 9, 100, 100, 0);
    const orig = Object.getOwnPropertyDescriptor(document, "visibilityState");
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
    try {
      document.dispatchEvent(new Event("visibilitychange"));
      expect(hidden.pointer.state.buttons).toBe(0);
    } finally {
      if (orig) Object.defineProperty(document, "visibilityState", orig);
      else delete (document as unknown as { visibilityState?: unknown }).visibilityState;
    }
  });

  it("lostpointercapture on the host ends the gesture; a child's bubble is ignored", () => {
    const f = mount();
    mouseDown(f.el, 12, 100, 100, 0);
    const child = document.createElement("div");
    f.el.appendChild(child);
    child.dispatchEvent(new PointerEvent("lostpointercapture", { bubbles: true, pointerId: 12 }));
    expect(f.pointer.state.buttons).toBe(MASK_LEFT);
    f.el.dispatchEvent(new PointerEvent("lostpointercapture", { bubbles: true, pointerId: 12 }));
    expect(f.pointer.state.buttons).toBe(0);
  });

  it("captures the pointer on press and releases it on dispose", () => {
    const f = mount();
    const captured: number[] = [];
    const released: number[] = [];
    let held: number | null = null;
    f.el.setPointerCapture = (id: number) => {
      captured.push(id);
      held = id;
    };
    f.el.hasPointerCapture = (id: number) => held === id;
    f.el.releasePointerCapture = (id: number) => {
      released.push(id);
      held = null;
    };
    mouseDown(f.el, 42, 100, 100, 0);
    expect(captured).toEqual([42]);
    windowUp(42, "mouse", 0);
    expect(released).toEqual([42]);
  });

  it("a button press is left to the button (no gesture, no prevention)", () => {
    const f = mount();
    const button = document.createElement("button");
    f.el.appendChild(button);
    const event = new PointerEvent("pointerdown", {
      bubbles: true,
      cancelable: true,
      pointerId: 3,
      pointerType: "mouse",
      button: 0,
      clientX: 100,
      clientY: 100,
    });
    button.dispatchEvent(event);
    expect(event.defaultPrevented, "the button's own press is untouched").toBe(false);
    expect(f.frames).toEqual([]);
    windowMove(3, 140, 100, "mouse");
    expect(f.frames).toEqual([]);
  });

  it("enabled=false is inert and a mid-gesture disarm releases the pending hold", () => {
    vi.useFakeTimers();
    const inactive = mount({ enabled: false });
    touchDown(inactive.el, 1, 100, 100);
    windowUp(1);
    expect(inactive.frames).toEqual([]);

    const f = mount();
    touchDown(f.el, 1, 100, 100);
    f.enabled.value = false;
    vi.advanceTimersByTime(LONG_PRESS_MIN_MS + 100);
    windowUp(1);
    expect(f.frames, "the disarmed hold never fires").toEqual([]);
    f.enabled.value = true;
    windowUp(1);
    expect(f.frames, "the pre-flip gesture's tail is dead").toEqual([]);
    touchDown(f.el, 2, 100, 100);
    windowUp(2);
    expect(f.frames).toHaveLength(2);
    expect(f.frames[0]?.[2]).toBe(MASK_LEFT);
  });

  it("reset() releases the held bit and drops the gesture", () => {
    const f = mount();
    mouseDown(f.el, 7, 100, 100, 0);
    expect(f.pointer.state.buttons).toBe(MASK_LEFT);
    f.reset();
    expect(f.pointer.state.buttons).toBe(0);
    const count = f.frames.length;
    windowMove(7, 140, 100, "mouse");
    windowUp(7, "mouse", 0);
    expect(f.frames.length).toBe(count);
  });

  it("rebinding the host resets the stale gesture and binds the new element", async () => {
    vi.useFakeTimers();
    const f = mount();
    touchDown(f.el, 1, 100, 100);
    const next = document.createElement("div");
    document.body.appendChild(next);
    containers.push(next);
    f.host.value = next;
    await nextTick();
    windowUp(1);
    expect(f.frames).toEqual([]);
    touchDown(next, 2, 100, 100);
    windowUp(2);
    expect(f.frames).toHaveLength(2);
    expect(f.frames[0]?.[2]).toBe(MASK_LEFT);
  });

  it("unmount releases the held bit and drops the listeners", () => {
    const f = mount();
    mouseDown(f.el, 7, 100, 100, 0);
    expect(f.pointer.state.buttons).toBe(MASK_LEFT);
    f.unmount();
    apps.pop();
    expect(f.pointer.state.buttons).toBe(0);
    const count = f.frames.length;
    touchDown(f.el, 8, 100, 100);
    windowUp(8);
    expect(f.frames.length).toBe(count);
  });

  it("honors the longPressMs, tapMaxMs and travelPx overrides", () => {
    vi.useFakeTimers();
    const f = mount({ opts: { longPressMs: 100, tapMaxMs: 50, travelPx: 30 } });

    // tapMaxMs: 51ms is no longer a tap.
    touchDown(f.el, 1, 100, 100);
    vi.advanceTimersByTime(51);
    windowUp(1);
    expect(f.frames).toEqual([]);

    // A 10px move stays inside a 30px travel window (past the default
    // 8px) and is still a tap; the nudge ride-out precedes the click.
    touchDown(f.el, 2, 100, 100);
    windowMove(2, 110, 100);
    windowUp(2);
    expect(f.frames).toEqual([
      [60, 50, 0],
      [60, 50, MASK_LEFT],
      [60, 50, 0],
    ]);

    // longPressMs: the hold arms at 100ms, well before LONG_PRESS_MIN_MS.
    f.frames.length = 0;
    touchDown(f.el, 3, 100, 100);
    vi.advanceTimersByTime(110);
    windowUp(3);
    expect(f.frames).toEqual([
      [60, 50, MASK_RIGHT],
      [60, 50, 0],
    ]);
  });
});
