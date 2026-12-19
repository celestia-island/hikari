import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  onFrame,
  isAnimationParked,
  onceFrame,
  reportTransition,
  scheduleFrame,
  setReducedMotion,
  type AnimationHandle,
} from "./animationBus";
import * as hikari from "../index";

// ── Fake-RAF harness ──────────────────────────────────────────────────
// The bus arms the next frame by calling requestAnimationFrame(tick); the
// harness captures that callback and lets each test drive tick() with an
// explicit timestamp, so deltas are fully deterministic.

let rafCallback: FrameRequestCallback | null = null;
let rafId = 0;
const handles: AnimationHandle[] = [];

function stubRaf() {
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
    rafCallback = cb;
    return ++rafId;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {
    rafCallback = null;
  });
}

/** Run the bus for one frame at `now` (ms). The bus re-arms the next
 *  frame itself when entries remain. */
function fireRaf(now: number) {
  const cb = rafCallback;
  rafCallback = null;
  cb?.(now);
}

function tracked(handle: AnimationHandle): AnimationHandle {
  handles.push(handle);
  return handle;
}

beforeEach(() => {
  stubRaf();
});

afterEach(() => {
  for (const h of handles.splice(0)) h.disconnect();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  rafCallback = null;
  rafId = 0;
});

describe("animationBus per-entry delta", () => {
  it("hands normal-priority callbacks the elapsed time since their own last run", () => {
    // 60Hz-style ticks at 16.7ms; the 33ms normal budget fires the callback
    // every 2nd tick. The delta must be ≈2 ticks (0.033s) — NOT the shared
    // per-tick delta (0.0167s) that previously ran animations at half speed.
    const deltas: number[] = [];
    tracked(onFrame((ctx) => { deltas.push(ctx.delta); }, "normal"));

    fireRaf(0);
    fireRaf(16.7);
    fireRaf(33.4);
    fireRaf(50.1);
    fireRaf(66.8);
    fireRaf(83.5);

    expect(deltas.length).toBeGreaterThanOrEqual(2);
    for (const d of deltas) {
      expect(d).toBeCloseTo(0.033, 2);
      expect(d).not.toBeCloseTo(0.0167, 3);
    }
  });

  it("clamps the per-entry delta so a hiccup spike cannot teleport motion", () => {
    const deltas: number[] = [];
    tracked(onFrame((ctx) => { deltas.push(ctx.delta); }, "normal"));

    fireRaf(0);
    fireRaf(33.4); // normal firing: dt ≈ 0.033
    fireRaf(533.4); // 500ms gap since last run — must clamp at 0.1

    expect(deltas[0]).toBeCloseTo(0.033, 2);
    expect(deltas[1]).toBeCloseTo(0.1, 6);
    expect(deltas[1]).toBeLessThanOrEqual(0.1);
  });

  it("keeps the raw per-tick delta for sync entries", () => {
    const deltas: number[] = [];
    tracked(onFrame((ctx) => { deltas.push(ctx.delta); }, "sync"));

    fireRaf(100); // first tick: delta is 0 by bus convention
    fireRaf(116.7);
    fireRaf(133.4);

    expect(deltas[0]).toBe(0);
    expect(deltas[1]).toBeCloseTo(0.0167, 3);
    expect(deltas[2]).toBeCloseTo(0.0167, 3);
  });

  it("clamps idle-priority deltas to MAX_DELTA after a full 2000ms budget", () => {
    // Fake ONLY timers, not rAF — the harness drives rAF explicitly and
    // vitest's default fake-timers config would override the stub.
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const deltas: number[] = [];
    tracked(onFrame((ctx) => { deltas.push(ctx.delta); }, "idle"));

    // Idle entries arm via setTimeout(IDLE_FRAME_BUDGET) → rAF → tick.
    vi.advanceTimersByTime(2000);
    fireRaf(2000);
    vi.advanceTimersByTime(2000);
    fireRaf(4000);

    expect(deltas).toEqual([0.1, 0.1]);
  });
});

describe("isAnimationParked", () => {
  it("tracks the reduced-motion switch for callers that cannot wait for a frame", () => {
    // Callers like the password surface's motion reveal branch on this
    // BEFORE holding anything: a parked bus never delivers a frame, so
    // waiting to find out would render unreadable noise in the meantime.
    const original = isAnimationParked();
    try {
      setReducedMotion(true);
      expect(isAnimationParked()).toBe(true);
      setReducedMotion(false);
      expect(isAnimationParked()).toBe(false);
    } finally {
      setReducedMotion(original);
    }
  });

  it("is reachable from the package barrel, as the same switch and query", () => {
    // The parked query is documented public API: a host that must render
    // an OWED paint synchronously while the bus is parked branches on it
    // instead of reading the registry's read facet
    // (readHkRuntime("animationBus").paused). The runtime barrel
    // re-exports the module wholesale, but the package index enumerates
    // its "Runtime systems" names by hand — the enumeration omitted this
    // one, so a downstream consumer could not import it at all. The
    // barrel must hand out THE functions, not wrappers: a host flipping
    // reduced motion through the entry and a component branching on the
    // module-local query see the same bus.
    // MUT:index-export-removed — deleting the isAnimationParked line
    // from index.ts turns this test red (property undefined).
    // MUT:parked-const-false — making isAnimationParked return false
    // unconditionally turns the parked assertion below red.
    const barrel = hikari as Record<string, unknown>;
    expect(barrel.isAnimationParked).toBeTypeOf("function");
    expect(barrel.isAnimationParked).toBe(isAnimationParked);
    expect(barrel.setReducedMotion).toBe(setReducedMotion);
    const original = isAnimationParked();
    try {
      hikari.setReducedMotion(true);
      expect(hikari.isAnimationParked()).toBe(true);
      hikari.setReducedMotion(false);
      expect(hikari.isAnimationParked()).toBe(false);
    } finally {
      setReducedMotion(original);
    }
  });
});

/** A pending bus timer can fire AFTER the host tore the environment down
 *  (a test env between files, a WebView disposing the page): the frame
 *  functions are gone from the global scope, and an unguarded call throws
 *  out of a tick callback where nothing can catch it. `halt()` used to call
 *  `cancelAnimationFrame` bare, so a transition report's own timeout threw
 *  `ReferenceError: cancelAnimationFrame is not defined` (2026-11-27, seen
 *  MUT:frameless-halt-guard
 *  as an unhandled exception in a full-suite run). */
describe("animationBus without a frame source", () => {
  it("a report timeout that lands after rAF disappeared does not throw", () => {
    const savedRaf = globalThis.requestAnimationFrame;
    const savedCancel = globalThis.cancelAnimationFrame;
    try {
      const handle = reportTransition(0);
      // Tear the frame source out from under the pending timer.
      // @ts-expect-error — simulating a disposed environment.
      delete globalThis.requestAnimationFrame;
      // @ts-expect-error — simulating a disposed environment.
      delete globalThis.cancelAnimationFrame;
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
      expect(() => vi.advanceTimersByTime(10)).not.toThrow();
      expect(() => handle.disconnect()).not.toThrow();
      vi.useRealTimers();
      // Scheduling onto the parked bus must not throw on the next call.
      expect(() => onFrame(() => {}, "sync").disconnect()).not.toThrow();
      expect(() => onceFrame(() => {})).not.toThrow();
      expect(() => scheduleFrame(() => {})).not.toThrow();
    } finally {
      globalThis.requestAnimationFrame = savedRaf;
      globalThis.cancelAnimationFrame = savedCancel;
      vi.useRealTimers();
    }
  });
});
