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

/** Each tier is delivered from a batch of its registry taken before the first
 *  callback runs, so a callback that (re)subscribes on the tier it is running
 *  on joins the NEXT pumped frame instead of the frame it was added in; and a
 *  batch entry another callback disconnected in the same tick is skipped, the
 *  way the live iterator skipped it. Per tier: re-arm one callback, pump that
 *  tier's frames and count the deliveries; then have one callback disconnect a
 *  sibling and check the sibling never runs.
 *
 *  MUT:tier-live-iterator — put `tick()` back on the live Map iterator and all
 *  three re-arm cases red at the re-arm cap instead of counting the pumped
 *  frames, the whole chain burned inside the one frame that first fires the
 *  callback. MUT:batch-liveness-guard — drop a tier's liveness re-check and
 *  that tier's sibling case reds with the disconnected callback still running.
 *  The PR body's mutation table carries both rows. The interval tier is not
 *  covered here: it keeps its own millisecond cadence, see `tick()`. */
describe("animationBus per-tick tier snapshot", () => {
  // Re-arm stop: a live-iterator tick keeps visiting the entry the callback
  // just added, so each case bounds its re-arms here rather than hanging.
  const REARM_CAP = 60;

  it("delivers a sync callback that re-subscribes itself once per frame", () => {
    let calls = 0;
    let self: AnimationHandle | null = null;
    const rearm = () => {
      calls += 1;
      self?.disconnect();
      self = calls < REARM_CAP ? tracked(onFrame(rearm, "sync")) : null;
    };
    self = tracked(onFrame(rearm, "sync"));

    fireRaf(0);
    fireRaf(16.7);
    fireRaf(33.4);

    expect(calls).toBe(3);
  });

  it("delivers a re-armed normal-tier callback once per budget window after its first (immediate) delivery", () => {
    // A (re)armed normal entry has lastRun 0 - a sentinel, not a timestamp -
    // so against real page-relative stamps it is IMMEDIATELY due and its
    // first deltas come clamped to MAX_DELTA (adv review 2026-12-20, S2-1:
    // the original name claimed one delivery per window from the start,
    // which stamps-from-zero accidentally hid). Small stamps below keep the
    // budget arithmetic; the immediate-due shape is pinned by the
    // normal-tier case in the per-entry delta describe.
    let calls = 0;
    let self: AnimationHandle | null = null;
    const rearm = () => {
      calls += 1;
      self?.disconnect();
      self = calls < REARM_CAP ? tracked(onFrame(rearm, "normal")) : null;
    };
    self = tracked(onFrame(rearm, "normal"));

    fireRaf(0); // 33ms budget has not elapsed yet
    fireRaf(33.4);
    fireRaf(66.8);
    fireRaf(100.2);

    expect(calls).toBe(3);
  });


  it("MUT:tick-no-mid-tick-reset — a sibling's disconnect-and-re-subscribe never zeroes a surviving entry's clock", () => {
    // The snapshot tier made re-subscription a SUPPORTED path, but
    // `ensure()` used to reset origin/prev on every subscription — and a
    // subscription DURING a tick lands there (tick cleared `raf` at its
    // start), so the disconnect+re-arm cycle zeroed the shared clock:
    // the re-arming entry and every survivor read [0,0,0] deltas and a
    // restarted elapsed (adv review 2026-12-20, S1-2; chest's
    // PhysicalPreview drives a radar sweep from ctx.elapsed). The reset
    // now lives at the true idle point at the end of tick(). Reverting
    // that move reddens BOTH halves below (MUT:tick-no-mid-tick-reset).
    const siblingDeltas: number[] = [];
    const siblingElapsed: number[] = [];
    tracked(onFrame((ctx) => {
      siblingDeltas.push(ctx.delta);
      siblingElapsed.push(ctx.elapsed);
    }, "sync"));
    let calls = 0;
    let self: AnimationHandle | null = null;
    const rearm = () => {
      calls += 1;
      self?.disconnect();
      self = calls < 4 ? tracked(onFrame(rearm, "sync")) : null;
    };
    self = tracked(onFrame(rearm, "sync"));

    fireRaf(16.7);
    fireRaf(33.4);
    fireRaf(50.1);
    fireRaf(66.8);

    // The re-arming entry cold-starts once (delta 0 after its own
    // disconnect-re-subscribe), but the SURVIVOR never does: its deltas
    // (MUT:tick-no-mid-tick-reset, second half):
    // are the real inter-frame gaps after its own first frame.
    expect(siblingDeltas[0], "cold start is 0 by bus convention").toBe(0);
    for (let i = 1; i < siblingDeltas.length; i++) {
      expect(siblingDeltas[i], `survivor delta ${i} never zeroes mid-stream`).toBeCloseTo(0.0167, 3);
    }
    // elapsed seeds 0 on the origin frame and then grows monotonically — a
    // mid-tick clock reset would restart it at 0 (the S1-2 symptom).
    expect(siblingElapsed[0]).toBe(0);
    for (let i = 1; i < siblingElapsed.length; i++) {
      expect(siblingElapsed[i], `elapsed ${i} keeps growing`).toBeCloseTo(siblingElapsed[i - 1]! + 0.0167, 3);
    }
    expect(calls).toBe(4);
  });
  it("delivers an idle-tier callback that re-subscribes itself once per 2000ms window", () => {
    // Fake ONLY timers, not rAF — the harness drives rAF explicitly and
    // vitest's default fake-timers config would override the stub.
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    let calls = 0;
    let self: AnimationHandle | null = null;
    const rearm = () => {
      calls += 1;
      self?.disconnect();
      self = calls < REARM_CAP ? tracked(onFrame(rearm, "idle")) : null;
    };
    self = tracked(onFrame(rearm, "idle"));

    vi.advanceTimersByTime(2000);
    fireRaf(2000);
    expect(calls).toBe(1);
    vi.advanceTimersByTime(2000);
    fireRaf(4000);

    expect(calls).toBe(2);
  });

  // The batch must not resurrect deletions either: a snapshot alone would run
  // an entry whose handle another callback already dropped, which the live
  // iterator never did. The per-entry liveness re-check is what keeps those
  // two sides apart — MUT:batch-liveness-guard drops it from a tier and that
  // tier's case below reds.
  const DELETION_TIERS = ["sync", "normal", "idle"] as const;

  for (const tier of DELETION_TIERS) {
    it(`still skips a ${tier} entry an earlier callback disconnected in the same tick`, () => {
      // Idle entries arm through a 2000ms timer, not the frame loop, so the
      // fake timers have to be in place BEFORE the first subscription arms it.
      if (tier === "idle") vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
      const order: string[] = [];
      let victim: AnimationHandle | null = null;
      tracked(onFrame(() => {
        order.push("killer");
        victim?.disconnect();
        victim = null;
      }, tier));
      victim = tracked(onFrame(() => {
        order.push("victim");
      }, tier));

      if (tier === "idle") {
        vi.advanceTimersByTime(2000);
        fireRaf(2000);
      } else {
        fireRaf(tier === "sync" ? 0 : 33.4);
      }

      expect(order).toEqual(["killer"]);
    });
  }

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
