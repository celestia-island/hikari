import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick, ref } from "vue";

import HkBoard, { type BoardNodeInput } from "./HkBoard";
import type { BoardCamera, BoardViewport } from "../utils/boardCamera";

/**
 * The imperative camera a host drives through a template ref. A template
 * ref unwraps the exposed `camera` ref, so it reads as the live value.
 */
interface BoardHandle {
  camera: BoardCamera;
  viewportSize: () => BoardViewport;
  setCamera: (cam: BoardCamera, opts?: { animate?: boolean; durationMs?: number }) => void;
  flyToNode: (id: string, opts?: { durationMs?: number; padding?: number }) => boolean;
}

const nodes: BoardNodeInput[] = [
  { id: "a", x: 0, y: 0, w: 400, h: 300, label: "A" },
  { id: "b", x: 1000, y: 800, w: 160, h: 120, label: "B" },
];

const VIEW_W = 800;
const VIEW_H = 600;

/** happy-dom lays nothing out; the box is whatever these getters say. */
const box = { w: VIEW_W, h: VIEW_H };

let observers: Array<() => void> = [];

class FakeResizeObserver {
  constructor(private readonly cb: () => void) {}
  observe(): void {
    observers.push(this.cb);
    this.cb();
  }
  disconnect(): void {
    observers = observers.filter((cb) => cb !== this.cb);
  }
  unobserve(): void {}
}

function triggerResize(): void {
  for (const cb of [...observers]) cb();
}

const START: BoardCamera = { x: 0, y: 0, k: 1 };

/** How far the camera has travelled from `from` toward `to` (along x,
 *  which the tween moves linearly in the eased step). */
function progress(from: BoardCamera, now: BoardCamera, to: BoardCamera): number {
  return to.x === from.x ? 1 : (now.x - from.x) / (to.x - from.x);
}

/** Where a world point lands on screen at the given camera. */
function onScreen(cam: BoardCamera, wx: number, wy: number): { x: number; y: number } {
  return { x: wx * cam.k + cam.x, y: wy * cam.k + cam.y };
}

/** Let a flight of `ms` run to its frames. */
function fly(ms: number): void {
  vi.advanceTimersByTime(ms);
}

const mounts: Array<{ app: ReturnType<typeof createApp> }> = [];

function mountBoard(props: Record<string, unknown> = {}): { board: ReturnType<typeof ref<BoardHandle | null>> } {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const board = ref<BoardHandle | null>(null);
  const app = createApp(defineComponent({
    setup: () => () => h(HkBoard, { nodes, fitOnMount: false, ref: board, ...props }),
  }));
  app.mount(host);
  mounts.push({ app });
  return { board };
}

function handle(b: ReturnType<typeof ref<BoardHandle | null>>): BoardHandle {
  const h = b.value;
  if (!h) throw new Error("board not mounted");
  return h;
}

describe("HkBoard flyToNode / setCamera", () => {
  let savedWidth: PropertyDescriptor | undefined;
  let savedHeight: PropertyDescriptor | undefined;

  beforeEach(() => {
    savedWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth");
    savedHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
    (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = FakeResizeObserver;
    Object.defineProperty(HTMLElement.prototype, "clientWidth", {
      configurable: true,
      get: () => box.w,
    });
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get: () => box.h,
    });
    observers = [];
    box.w = VIEW_W;
    box.h = VIEW_H;
    // Both clocks the tween reads must be the SAME fake clock: `tweenStart`
    // comes from performance.now() and each frame's `now` from rAF. Faking
    // rAF alone leaves performance real and every frame lands before the
    // flight began — measured: frame now=16 against perf≈987
    // (MUT:raf-without-perf).
    vi.useFakeTimers({
      toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance", "setTimeout", "clearTimeout"],
    });
  });

  afterEach(() => {
    for (const m of mounts.splice(0)) m.app.unmount();
    document.body.innerHTML = "";
    observers = [];
    vi.useRealTimers();
    vi.restoreAllMocks();
    if (savedWidth) Object.defineProperty(HTMLElement.prototype, "clientWidth", savedWidth);
    else delete (HTMLElement.prototype as unknown as Record<string, unknown>).clientWidth;
    if (savedHeight) Object.defineProperty(HTMLElement.prototype, "clientHeight", savedHeight);
    else delete (HTMLElement.prototype as unknown as Record<string, unknown>).clientHeight;
  });

  it("centres the node's rect in the viewport, fitted with its padding", async () => {
    const { board } = mountBoard();
    await nextTick();
    const b = handle(board);
    expect(b.camera).toEqual(START);

    expect(b.flyToNode("a", { padding: 80 })).toBe(true);
    fly(400);
    // Height is the limiting axis: 300 world px + 2×80 padding = 600.
    expect(b.camera.k).toBeCloseTo(440 / 300, 6);
    const a = onScreen(b.camera, 200, 150);
    expect(a.x).toBeCloseTo(VIEW_W / 2, 6);
    expect(a.y).toBeCloseTo(VIEW_H / 2, 6);

    // A second flight moves to the OTHER node — the camera follows the id,
    // not a fixed framing.
    expect(b.flyToNode("b", { padding: 80 })).toBe(true);
    fly(400);
    const target = onScreen(b.camera, 1080, 860);
    expect(target.x).toBeCloseTo(VIEW_W / 2, 6);
    expect(target.y).toBeCloseTo(VIEW_H / 2, 6);
  });

  it("padding is screen px around the node: more padding, less zoom", async () => {
    const { board } = mountBoard();
    await nextTick();
    const b = handle(board);
    for (const padding of [20, 80]) {
      b.flyToNode("a", { padding });
      fly(400);
      // The node fills the viewport minus exactly its padding on the
      // limiting axis, and leaves at least that padding on the other.
      expect(VIEW_H - 300 * b.camera.k).toBeCloseTo(2 * padding, 6);
      expect(VIEW_W - 400 * b.camera.k).toBeGreaterThanOrEqual(2 * padding - 1e-6);
    }
  });

  it("durationMs sets the flight's length", async () => {
    const { board } = mountBoard();
    await nextTick();
    const b = handle(board);
    const goalK = 440 / 300;
    b.flyToNode("a", { padding: 80, durationMs: 1000 });
    // Nothing moves before the first frame.
    expect(b.camera).toEqual(START);
    fly(96);
    // 96 ms into a 1000 ms ease-out flight is ~26% of the way; the board's
    // own 170 ms settle is past 90% by now (the next test measures it).
    const kAt96 = b.camera.k;
    expect(kAt96).toBeGreaterThan(START.k);
    expect(kAt96).toBeLessThan(START.k + (goalK - START.k) * 0.5);
    fly(1000);
    expect(b.camera.k).toBeCloseTo(goalK, 6);
    const parked = { ...b.camera };
    fly(1000);
    expect(b.camera).toEqual(parked);
  });

  it("the default flight is the board's own ~170 ms settle", async () => {
    const { board } = mountBoard();
    await nextTick();
    const b = handle(board);
    const goalK = 440 / 300;
    b.flyToNode("a", { padding: 80 });
    fly(96);
    const short = b.camera.k;
    expect(short).toBeGreaterThan(START.k);
    fly(300);
    const done = b.camera.k;
    expect(done).toBeCloseTo(goalK, 6);
    // Same 96 ms elapsed, a shorter flight has covered much more of it
    // than the 1000 ms one above (~26%): a 1000 ms flight reading 170 ms
    // lands at ~92% here and fails this bound.
    expect(short).toBeGreaterThan(START.k + (done - START.k) * 0.8);
  });

  it("snaps instead of tweening under reduced motion", async () => {
    const { board } = mountBoard();
    await nextTick();
    const b = handle(board);
    // Minimal MediaQueryList fake (the useRailIconFlight shape): a spread
    // of a live list loses the `matches` accessor.
    const reduced: Partial<MediaQueryList> = {
      matches: true,
      media: "(prefers-reduced-motion: reduce)",
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    };
    vi.spyOn(window, "matchMedia").mockReturnValue(reduced as MediaQueryList);
    b.flyToNode("a", { padding: 80, durationMs: 1000 });
    // Synchronously at the goal, frames or not.
    expect(b.camera.k).toBeCloseTo(440 / 300, 6);
    const snapped = { ...b.camera };
    fly(1000);
    expect(b.camera).toEqual(snapped);
  });

  it("an unknown id is a no-op, not a throw", async () => {
    const { board } = mountBoard();
    await nextTick();
    const b = handle(board);
    let found: boolean | undefined;
    expect(() => {
      found = b.flyToNode("missing");
    }).not.toThrow();
    expect(found).toBe(false);
    expect(b.camera).toEqual(START);
    // No tween started either.
    fly(400);
    expect(b.camera).toEqual(START);
  });

  it("a node whose rect is not finite is a no-op too, not a NaN camera", async () => {
    // A placeholder that has no position yet: without the guard the flight
    // commits k 4 with a NaN pan (MUT:fly-nan-rect).
    const broken: BoardNodeInput[] = [{ id: "p", x: Number.NaN, y: 0, w: 400, h: 300, label: "?" }];
    const { board } = mountBoard({ nodes: broken });
    await nextTick();
    const b = handle(board);
    let found: boolean | undefined;
    expect(() => {
      found = b.flyToNode("p", { padding: 80 });
    }).not.toThrow();
    expect(found).toBe(false);
    expect(b.camera).toEqual(START);
    fly(400);
    expect(b.camera).toEqual(START);
  });

  it("a flight asked against an unplaced viewport is held, then flown on the first real size", async () => {
    // Mounted inside a hidden tab: no box, so the mount fit is the k = 0
    // sentinel. A flight now must not commit that sentinel nor claim the
    // camera — it is held and flown once the container has a box
    // (MUT:fly-while-unplaced). Committed and latched, it kept the board at
    // k 0 for good: the recovery fit saw a host-owned camera and stood down.
    box.w = 0;
    box.h = 0;
    const { board } = mountBoard({ fitOnMount: true });
    await nextTick();
    fly(400);
    const b = handle(board);
    expect(b.camera.k).toBe(0);
    expect(b.flyToNode("a", { padding: 80 })).toBe(true);
    fly(400);
    // Still unplaced: nothing committed.
    expect(b.camera.k).toBe(0);

    box.w = VIEW_W;
    box.h = VIEW_H;
    triggerResize();
    await nextTick();
    fly(400);
    expect(b.camera.k).toBeCloseTo(440 / 300, 6);
    const a = onScreen(b.camera, 200, 150);
    expect(a.x).toBeCloseTo(VIEW_W / 2, 6);
    expect(a.y).toBeCloseTo(VIEW_H / 2, 6);
  });

  it("a held flight whose node is gone by the time the board has a box yields to the recovery fit", async () => {
    // The deep link pointed at a node the data reload dropped meanwhile. The
    // replay finds nothing and claims nothing, so the board still gets its
    // fit (MUT:fly-while-unplaced: with the flight committed against no box
    // and the latch taken, the camera stayed at k 0).
    box.w = 0;
    box.h = 0;
    const live = ref<BoardNodeInput[]>(nodes);
    const host = document.createElement("div");
    document.body.appendChild(host);
    const board = ref<BoardHandle | null>(null);
    const app = createApp(defineComponent({
      setup: () => () => h(HkBoard, { nodes: live.value, fitOnMount: true, ref: board }),
    }));
    app.mount(host);
    mounts.push({ app });
    await nextTick();
    fly(400);
    const b = handle(board);
    expect(b.flyToNode("a")).toBe(true);
    live.value = [];
    await nextTick();
    box.w = VIEW_W;
    box.h = VIEW_H;
    triggerResize();
    await nextTick();
    fly(400);
    // With no nodes the content rect is boardBBox's default (1200×800 plus
    // the margin): a fit at a real, positive k — not the k 0 of the sentinel.
    expect(b.camera.k).toBeGreaterThan(0.5);
    expect(b.camera.k).toBeLessThanOrEqual(1.25 + 1e-6);
  });

  it("a held flight followed by setCamera then a resize does not replay the stale flight", async () => {
    // The host framed the board itself before it had a box: claiming the
    // camera clears the held flight, so the resize that places the board
    // does not fly the request the host superseded
    // (MUT:held-flight-stale).
    box.w = 0;
    box.h = 0;
    const { board } = mountBoard({ fitOnMount: true });
    await nextTick();
    const b = handle(board);
    expect(b.flyToNode("a", { padding: 80 })).toBe(true);
    const goal: BoardCamera = { x: -200, y: -100, k: 1.5 };
    b.setCamera(goal);
    // Still unplaced: clamped against the 0×0 box, this camera stays as given.
    expect(b.camera).toEqual(goal);

    box.w = VIEW_W;
    box.h = VIEW_H;
    triggerResize();
    await nextTick();
    fly(400);
    // No replay and no recovery fit: the host's camera is the framing.
    expect(b.camera).toEqual(goal);
  });

  it("a replayed flight is replayed once, not on every resize", async () => {
    // The replay consumes the held request: the first placed resize flies it,
    // and the next placed resize is an ordinary one that leaves the camera
    // alone. With the hold never consumed a second resize reflies it
    // (MUT:held-flight-never-consumed).
    box.w = 0;
    box.h = 0;
    const { board } = mountBoard({ fitOnMount: true });
    await nextTick();
    const b = handle(board);
    expect(b.flyToNode("a", { padding: 80 })).toBe(true);
    box.w = VIEW_W;
    box.h = VIEW_H;
    triggerResize();
    await nextTick();
    fly(400);
    const flown = { ...b.camera };
    expect(flown.k).toBeCloseTo(440 / 300, 6);

    // Another placed size: if the hold were not consumed, the replay would
    // run again against this box and jump the camera to a new flight target.
    box.w = 500;
    box.h = 400;
    triggerResize();
    await nextTick();
    fly(400);
    expect(b.camera).toEqual(flown);
  });

  it("a held flight whose node is gone when the board is placed is dropped, not replayed later", async () => {
    // The data reload dropped the deep link's node while the board had no
    // box: the replay finds nothing and CONSUMES the request, so a later
    // resize must not fly it once the node is back (MUT:held-flight-consumed).
    box.w = 0;
    box.h = 0;
    const live = ref<BoardNodeInput[]>(nodes);
    const host = document.createElement("div");
    document.body.appendChild(host);
    const board = ref<BoardHandle | null>(null);
    const app = createApp(defineComponent({
      setup: () => () => h(HkBoard, { nodes: live.value, fitOnMount: true, ref: board }),
    }));
    app.mount(host);
    mounts.push({ app });
    await nextTick();
    fly(400);
    const b = handle(board);
    expect(b.flyToNode("a", { padding: 80 })).toBe(true);
    live.value = [];
    await nextTick();
    box.w = VIEW_W;
    box.h = VIEW_H;
    triggerResize();
    await nextTick();
    fly(400);
    // No nodes: the recovery fit of boardBBox's default content.
    const fittedK = b.camera.k;
    expect(fittedK).toBeGreaterThan(0.5);
    expect(fittedK).toBeLessThanOrEqual(1.25 + 1e-6);

    // The node comes back (the nodes watch re-clamps; no fit) and the board
    // is laid out again: the dropped request is not flown.
    live.value = nodes;
    await nextTick();
    triggerResize();
    await nextTick();
    fly(400);
    expect(b.camera.k).toBeCloseTo(fittedK, 6);
  });

  it("setCamera snaps by default and with animate:false, and tweens on request", async () => {
    const { board } = mountBoard();
    await nextTick();
    const b = handle(board);
    const goal: BoardCamera = { x: -200, y: -100, k: 1.5 };
    b.setCamera(goal);
    expect(b.camera).toEqual(goal);

    b.setCamera(START);
    b.setCamera(goal, { animate: false });
    expect(b.camera).toEqual(goal);

    b.setCamera(START);
    b.setCamera(goal, { animate: true, durationMs: 400 });
    expect(b.camera).toEqual(START);
    fly(96);
    const p = progress(START, b.camera, goal);
    expect(p).toBeGreaterThan(0);
    expect(p).toBeLessThan(1);
    fly(1000);
    expect(b.camera).toEqual(goal);
  });

  it("a non-positive durationMs snaps (there is no zero-length tween)", async () => {
    const { board } = mountBoard();
    await nextTick();
    const b = handle(board);
    b.setCamera({ x: -200, y: -100, k: 1.5 }, { animate: true, durationMs: 0 });
    expect(b.camera).toEqual({ x: -200, y: -100, k: 1.5 });
    b.flyToNode("a", { durationMs: 0 });
    expect(b.camera.k).toBeCloseTo((VIEW_H - 80) / 300, 6);
    expect(Number.isFinite(b.camera.x) && Number.isFinite(b.camera.y)).toBe(true);
  });

  it("a non-finite durationMs snaps too: Infinity never advances a tween", async () => {
    // With t = elapsed / Infinity = 0 on every frame the flight would sit at
    // its start and spin rAF forever (MUT:infinity-duration).
    const { board } = mountBoard();
    await nextTick();
    const b = handle(board);
    const goal: BoardCamera = { x: -200, y: -100, k: 1.5 };
    b.setCamera(goal, { animate: true, durationMs: Number.POSITIVE_INFINITY });
    expect(b.camera).toEqual(goal);
    // Nothing is left spinning: no frame is pending.
    expect(vi.getTimerCount()).toBe(0);
    b.flyToNode("a", { durationMs: Number.POSITIVE_INFINITY });
    expect(b.camera.k).toBeCloseTo((VIEW_H - 80) / 300, 6);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("a flight is the host's framing: a later recovery fit does not take it back", async () => {
    // fitOnMount is what arms the recovery fit; without it the latch is
    // never consulted and this pin passes with the latch deleted
    // (MUT:fly-owns-camera-dropped).
    const { board } = mountBoard({ fitOnMount: true });
    await nextTick();
    const b = handle(board);
    b.flyToNode("a", { padding: 80 });
    fly(400);
    const flown = { ...b.camera };
    // Collapse to the docs-hub shape and come back: the degenerate→real
    // path re-fits a board the HOST never framed; this one it did
    // (MUT:fly-owns-camera-dropped).
    box.w = 2;
    box.h = 304;
    triggerResize();
    await nextTick();
    box.w = VIEW_W;
    box.h = VIEW_H;
    triggerResize();
    await nextTick();
    fly(400);
    expect(b.camera).toEqual(flown);
  });

  it("centres the node in the safe area beside the minimap dock", async () => {
    const { board } = mountBoard({ fitEndReserve: 200 });
    await nextTick();
    const b = handle(board);
    b.flyToNode("a", { padding: 80 });
    fly(400);
    // LTR: the reserve sits on the right, so the node centres 100 px
    // (half the reserve) left of the viewport's middle.
    const a = onScreen(b.camera, 200, 150);
    expect(a.x).toBeCloseTo(VIEW_W / 2 - 100, 6);
    expect(a.y).toBeCloseTo(VIEW_H / 2, 6);
  });

  it("on the percent ladder the flight lands on a rung that still fits the node", async () => {
    const { board } = mountBoard({ zoomLadder: "percent" });
    await nextTick();
    const b = handle(board);
    b.flyToNode("a", { padding: 80 });
    fly(400);
    // Raw fit 440/300 ≈ 1.4667, floored to the 5% rung below it.
    expect(b.camera.k).toBe(1.45);
    expect(VIEW_H - 300 * b.camera.k).toBeGreaterThanOrEqual(160 - 1e-6);
    const a = onScreen(b.camera, 200, 150);
    expect(a.x).toBeCloseTo(VIEW_W / 2, 6);
  });

  it("viewportSize reports the measured box as a fresh copy", async () => {
    const { board } = mountBoard();
    await nextTick();
    const b = handle(board);
    expect(b.viewportSize()).toEqual({ w: VIEW_W, h: VIEW_H });
    const first = b.viewportSize();
    first.w = 1;
    expect(b.viewportSize()).toEqual({ w: VIEW_W, h: VIEW_H });
  });

  it("frames a node larger than the viewport whole, even below minK", async () => {
    // 4000×3000 fits an 800×600 viewport (40 px padding) only at
    // k ≈ 0.173, under the ladder's 0.2 floor. A fit of a very wide board is
    // allowed down there and so is a flight: the floor follows the framing
    // instead of the clamp raising k and pushing the centre off the middle.
    const huge: BoardNodeInput[] = [{ id: "h", x: 1000, y: 500, w: 4000, h: 3000, label: "H" }];
    const { board } = mountBoard({ nodes: huge });
    await nextTick();
    const b = handle(board);
    b.flyToNode("h");
    fly(400);
    expect(b.camera.k).toBeCloseTo(520 / 3000, 6);
    expect(b.camera.k).toBeLessThan(0.2);
    const c = onScreen(b.camera, 3000, 2000);
    expect(c.x).toBeCloseTo(VIEW_W / 2, 6);
    expect(c.y).toBeCloseTo(VIEW_H / 2, 6);
  });

  it("flies to a node whose content sits far from the world origin", async () => {
    // A star map's shape: layout coordinates in the thousands. The pan
    // clamp solves its bounds in the content's own frame, so it does not
    // undo the flight — measured before that fix, through this component
    // (MUT:clamp-origin-ignored): the flight's own target k 3.2 was kept but
    // its pan was clamped to the origin-0 answer {−1520, −852} — the clamp
    // sees the whole content bbox (both nodes plus the 20 px margin, 600×360,
    // larger than the viewport at k 3.2), not the node alone — and the
    // node's centre landed at screen (11600, 8908) instead of the viewport's
    // middle. The node rect ALONE at unit level gives {80, 140} and
    // (13200, 9900).
    const far: BoardNodeInput[] = [
      { id: "far", x: 4000, y: 3000, w: 200, h: 100, label: "far" },
      { id: "far2", x: 4400, y: 3200, w: 160, h: 120, label: "far2" },
    ];
    const { board } = mountBoard({ nodes: far });
    await nextTick();
    const b = handle(board);
    expect(b.flyToNode("far", { padding: 80 })).toBe(true);
    fly(400);
    expect(b.camera.k).toBeCloseTo(640 / 200, 6);
    const c = onScreen(b.camera, 4100, 3050);
    expect(c.x).toBeCloseTo(VIEW_W / 2, 6);
    expect(c.y).toBeCloseTo(VIEW_H / 2, 6);
  });

  it("the mount fit centres a board whose content sits far from the origin", async () => {
    const far: BoardNodeInput[] = [
      { id: "far", x: 4000, y: 3000, w: 200, h: 100, label: "far" },
      { id: "far2", x: 4400, y: 3200, w: 160, h: 120, label: "far2" },
    ];
    const { board } = mountBoard({ nodes: far, fitOnMount: true });
    await nextTick();
    fly(400);
    const b = handle(board);
    // Content 4000..4560 × 3000..3320 plus the 20 px margin: 600 × 360,
    // so the fit is the width-limited 720 / 600 = 1.2.
    expect(b.camera.k).toBeCloseTo(1.2, 6);
    const c = onScreen(b.camera, 4280, 3160);
    expect(c.x).toBeCloseTo(VIEW_W / 2, 6);
    expect(c.y).toBeCloseTo(VIEW_H / 2, 6);
  });
});
