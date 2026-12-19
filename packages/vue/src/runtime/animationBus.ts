import { setCssAnimationsEnabled } from "../animation/registerAnimations";

import { reportHkRuntime, type HkRuntimeHandle } from "./registry";

export interface FrameContext {
  delta: number;
  elapsed: number;
  now: number;
}

export interface AnimationHandle {
  disconnect(): void;
}

type Callback = (ctx: FrameContext) => void;

/** Frame delivery tier. Every tier hands its callback a delta equal to the
 *  real time elapsed since the entry's OWN last run (clamped to MAX_DELTA),
 *  so motion speed is independent of both the display refresh rate and the
 *  tier's frame budget — only the call cadence differs:
 *  - "sync"  — every animation frame: fine-grained per-frame control, most
 *    CPU. Exception: its delta is the raw per-tick inter-frame gap, NOT
 *    per-entry and NOT clamped — it already runs every frame.
 *  - "normal" — ≈30fps (33ms budget): balanced default for visible motion.
 *  - "idle"  — ≈0.5fps (2000ms budget): cheap background sampling. */
type Priority = "sync" | "normal" | "idle";

interface Entry {
  cb: Callback;
  priority: Priority;
  /** Timestamp (ms) of this entry's own last run; the per-entry delta is
   *  derived from it so throttled tiers stay refresh-rate invariant. */
  lastRun: number;
}

interface OneShotEntry {
  cb: Callback;
  cancelled: boolean;
}

interface IntervalEntry {
  cb: () => void;
  interval: number;
  lastRun: number;
  once: boolean;
}

const syncEntries = new Map<string, Entry>();
const normalEntries = new Map<string, Entry>();
const idleEntries = new Map<string, Entry>();
const oneShotEntries = new Map<string, OneShotEntry>();
const intervalEntries = new Map<string, IntervalEntry>();

const activeTransitions = new Set<string>();

let raf = 0;
let origin = 0;
let prev = 0;
let paused = false;
let scrolling = false;
let scrollTimer: ReturnType<typeof setTimeout> | null = null;
let idleTimer: ReturnType<typeof setTimeout> | null = null;
let oneShotRaf = 0;

const NORMAL_FRAME_BUDGET = 33;
const IDLE_FRAME_BUDGET = 2000;

/** Hard cap (seconds) on the per-entry delta handed to normal/idle
 *  callbacks. A jank/hiccup spike between two runs must not teleport the
 *  animation forward — the sweep simply stalls for the spike and resumes at
 *  the real rate afterwards. Normal operation yields the exact real-time
 *  delta, which is what makes throttled motion refresh-rate independent. */
const MAX_DELTA = 0.1;

function uid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function busyCount(): number {
  return syncEntries.size + normalEntries.size + idleEntries.size + intervalEntries.size + activeTransitions.size;
}

// Runtime-registry reporting (the "context of contexts"). Lazy: the bus
// reports itself the first time anything schedules onto it and pulses on
// every scheduling call / reduced-motion flip. The read facet exposes
// live load (entries per tier, paused) and the write facet lets another
// context or a host plugin flip reduced motion plugin-style via
// writeHkRuntime("animationBus", { type: "setReducedMotion", value }).
let runtimeReport: HkRuntimeHandle | null = null;
function ensureRuntimeReport(): HkRuntimeHandle {
  return (runtimeReport ??= reportHkRuntime("animationBus", {
    kind: "bus",
    description: "The shared rAF frame bus: sync/normal/idle tiers, one-shots, transitions and bus-ridden intervals.",
    read: () => ({
      sync: syncEntries.size,
      normal: normalEntries.size,
      idle: idleEntries.size,
      intervals: intervalEntries.size,
      transitions: activeTransitions.size,
      paused,
    }),
    write: (op) => {
      if (op.type === "setReducedMotion" && typeof op.value === "boolean") {
        setReducedMotion(op.value);
        return;
      }
      throw new Error(`unknown animationBus write op "${op.type}"`);
    },
  }));
}

function pickRegistry(priority: Priority): Map<string, Entry> {
  switch (priority) {
    case "sync": return syncEntries;
    case "normal": return normalEntries;
    case "idle": return idleEntries;
  }
}

function tick(now: number) {
  raf = 0;
  if (busyCount() === 0 || paused) {
    return;
  }
  if (!origin) {
    origin = now;
    prev = now;
  }
  const ctx: FrameContext = {
    delta: (now - prev) / 1000,
    elapsed: (now - origin) / 1000,
    now,
  };
  prev = now;

  // Every tier below is delivered from a BATCH taken before the first
  // callback runs — the shape the one-shot pump uses (snapshot, then run).
  // Iterating the live Map lets a callback that (re)subscribes on the tier it
  // is running on inject an entry the `for...of` then visits in the SAME
  // tick: a callback that re-arms itself (disconnect + onFrame, or a bare
  // onFrame) then free-runs for as many turns as the frame can fit instead of
  // waiting for the next one. The batch closes exactly that door.
  //
  // Deletion keeps its own semantics: the batch is re-checked against the
  // live registry before each call, the way the one-shot pump re-checks
  // `cancelled`, so an entry an earlier callback disconnected in this same
  // tick still does not run. Only ADDITION is held back to the next frame.
  const syncBatch = Array.from(syncEntries);
  for (const [id, e] of syncBatch) {
    if (syncEntries.get(id) !== e) continue;
    e.cb(ctx);
  }

  const skipNormal = scrolling;
  if (!skipNormal) {
    const normalBatch = Array.from(normalEntries);
    for (const [id, e] of normalBatch) {
      if (normalEntries.get(id) !== e) continue;
      if (now - e.lastRun >= NORMAL_FRAME_BUDGET) {
        // Per-entry real-time delta, clamped so a hiccup spike stalls the
        // animation instead of teleporting it. Compute BEFORE lastRun moves
        // so the delta measures exactly the entry's own wait time.
        const dt = Math.min((now - e.lastRun) / 1000, MAX_DELTA);
        e.lastRun = now;
        e.cb({ ...ctx, delta: dt });
      }
    }
  }

  const idleBatch = Array.from(idleEntries);
  for (const [id, e] of idleBatch) {
    if (idleEntries.get(id) !== e) continue;
    if (now - e.lastRun >= IDLE_FRAME_BUDGET) {
      const dt = Math.min((now - e.lastRun) / 1000, MAX_DELTA);
      e.lastRun = now;
      e.cb({ ...ctx, delta: dt });
    }
  }

  // The interval tier is deliberately NOT batched: its callbacks run on their
  // The interval tier is deliberately NOT batched. Intervals are pumped on
  // the SAME rAF clock as everything else; the same-tick first fire is real
  // production behaviour because `scheduleEvery` arms an entry with
  // `lastRun: 0` - immediately due - and the live iteration delivers it in
  // the tick that arms it (pinned product behaviour: HkNumberSteppers' 300ms
  // press threshold arms a 50ms repeat that fires in that same tick;
  // batching the tier reds two of its tests). Deferring would shift only the
  // FIRST delivery by one frame, not the cadence. The remaining hazard is
  // documented, not fixed: a public scheduleEvery/scheduleAfter callback
  // that re-arms within its own callback can still free-run inside one tick
  // (no current caller in hikari or chest does - swept 2026-12-20).
  const disconnected: string[] = [];
  for (const [id, e] of intervalEntries) {
    if (now - e.lastRun >= e.interval) {
      e.lastRun = now;
      e.cb();
      if (e.once) disconnected.push(id);
    }
  }
  for (const id of disconnected) intervalEntries.delete(id);

  if (raf !== 0 || idleTimer !== null) return;

  if (!framesAvailable()) return;
  // Entries added DURING this tick (the re-subscription cases above) are
  // already in the Map again, so the re-arm question is answered from the
  // live registries — the snapshot only governs who runs in THIS tick.
  if (syncEntries.size > 0 || normalEntries.size > 0 || intervalEntries.size > 0 || activeTransitions.size > 0) {
    raf = requestAnimationFrame(tick);
  } else if (idleEntries.size > 0) {
    idleTimer = setTimeout(() => {
      idleTimer = null;
      raf = requestAnimationFrame(tick);
    }, IDLE_FRAME_BUDGET);
  }
}

function ensure() {
  if (paused) return;
  // No frame source in this environment (see framesAvailable): nothing to
  // schedule, and a bare `requestAnimationFrame` call would throw.
  if (raf === 0 && idleTimer === null && !framesAvailable()) return;
  if (syncEntries.size > 0 || normalEntries.size > 0 || intervalEntries.size > 0 || activeTransitions.size > 0) {
    if (idleTimer !== null) {
      clearTimeout(idleTimer);
      idleTimer = null;
    }
    if (raf === 0) {
      // No clock reset here: a subscription DURING a tick lands in this
      // branch (tick cleared `raf` at its start), and resetting would zero
      // the shared clock for every surviving entry — the running frame's
      // origin/prev are the live baseline. True idle is handled at the end
      // of tick() (MUT:tick-no-mid-tick-reset).
      raf = requestAnimationFrame(tick);
    }
  } else if (idleEntries.size > 0 && raf === 0 && idleTimer === null) {
    idleTimer = setTimeout(() => {
      idleTimer = null;
      raf = requestAnimationFrame(tick);
    }, IDLE_FRAME_BUDGET);
  }
}

/** Environment guard for the frame scheduler. A pending timer — a
 *  transition report's own timeout, a bus-ridden interval — can fire AFTER
 *  the host tore the document down (a test env between files, a WebView
 *  disposing the page): `requestAnimationFrame` / `cancelAnimationFrame`
 *  are then gone from the global scope, and an unguarded call throws out of
 *  a timer callback, where nothing can catch it. The scheduler is a
 *  best-effort repair channel — if frames cannot be scheduled there is
 *  nothing to repair, so `halt()` and `ensure()` simply park. Browser
 *  behaviour is unchanged (both functions always exist there). */
function framesAvailable(): boolean {
  return typeof requestAnimationFrame === "function" && typeof cancelAnimationFrame === "function";
}

function halt() {
  if (raf !== 0) {
    if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(raf);
    raf = 0;
  }
  if (idleTimer !== null) {
    clearTimeout(idleTimer);
    idleTimer = null;
  }
  if (busyCount() === 0) {
    // The bus went truly idle (nothing left registered — the last entry
    // disconnected, in a callback or outside it): forget the clock baseline
    // so a later restart cold-starts at delta 0 instead of adding the whole
    // idle gap. A disconnect DURING a tick has busyCount() > 0 (the sibling
    // entries, or the re-subscription the snapshot tier just deferred) and
    // keeps the live baseline — MUT:tick-no-mid-tick-reset.
    origin = 0;
    prev = 0;
  } else if (!paused) {
    ensure();
  }
}

export function setReducedMotion(flag: boolean) {
  // Reduced motion parks the JS frame scheduler AND the pure-CSS
  // animations registered with the CSS animation registrar. Re-assert
  // the switch on every call so a direct setCssAnimationsEnabled(false)
  // from a performance-context caller is undone when motion resumes.
  setCssAnimationsEnabled(!flag);
  if (paused === flag) {
    ensureRuntimeReport().pulse({ paused });
    return;
  }
  paused = flag;
  if (flag) {
    if (raf !== 0) {
      if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(raf);
      raf = 0;
    }
    if (idleTimer !== null) {
      clearTimeout(idleTimer);
      idleTimer = null;
    }
    // A park is a true stop: the entries stay registered but no frame will
    // run until motion returns, so forget the clock baseline — resuming
    // must hand delta 0, not the whole parked gap (the sync tier's delta is
    // unclamped; MUT:tick-no-mid-tick-reset family).
    origin = 0;
    prev = 0;
  } else {
    ensure();
  }
  ensureRuntimeReport().pulse({ paused });
}

/** Whether the bus is currently parked by `setReducedMotion(true)` —
 *  i.e. NO frame callback will fire until motion is re-enabled. Callers
 *  that must render something usable when frames cannot arrive (the
 *  password surface's motion-based reveal) branch on this instead of
 *  guessing from frame-arrival timeouts. */
export function isAnimationParked(): boolean {
  return paused;
}

export function notifyScrollStart() {
  scrolling = true;
  if (scrollTimer) clearTimeout(scrollTimer);
  scrollTimer = setTimeout(() => {
    scrolling = false;
    scrollTimer = null;
  }, 150);
}

export function onFrame(cb: Callback, priority: Priority = "sync"): AnimationHandle {
  const id = uid();
  const registry = pickRegistry(priority);
  registry.set(id, { cb, priority, lastRun: 0 });
  ensure();
  ensureRuntimeReport().pulse();
  return {
    disconnect() {
      registry.delete(id);
      halt();
    },
  };
}

function ensureOneShotDrain(): void {
  if (oneShotRaf !== 0 || !framesAvailable()) return;
  oneShotRaf = requestAnimationFrame(pumpOneShots);
}

function pumpOneShots(now: number): void {
  oneShotRaf = 0;
  if (oneShotEntries.size === 0) return;
  const ctx: FrameContext = { delta: 0, elapsed: 0, now };
  const batch = Array.from(oneShotEntries.values());
  oneShotEntries.clear();
  for (const e of batch) {
    if (!e.cancelled) e.cb(ctx);
  }
}

export function onceFrame(cb: Callback): void {
  oneShotEntries.set(uid(), { cb, cancelled: false });
  ensureOneShotDrain();
  ensureRuntimeReport().pulse();
}

export function scheduleFrame(cb: Callback): AnimationHandle {
  const entry: OneShotEntry = { cb, cancelled: false };
  const id = uid();
  oneShotEntries.set(id, entry);
  ensureOneShotDrain();
  ensureRuntimeReport().pulse();
  return {
    disconnect() {
      entry.cancelled = true;
      oneShotEntries.delete(id);
    },
  };
}

export function reportTransition(durationMs: number): AnimationHandle {
  const id = uid();
  activeTransitions.add(id);
  ensure();
  ensureRuntimeReport().pulse();
  const timer = setTimeout(() => {
    activeTransitions.delete(id);
    halt();
  }, Math.max(0, durationMs));
  return {
    disconnect() {
      clearTimeout(timer);
      activeTransitions.delete(id);
      halt();
    },
  };
}

export function scheduleEvery(cb: () => void, intervalMs: number): AnimationHandle {
  const id = uid();
  intervalEntries.set(id, { cb, interval: intervalMs, lastRun: 0, once: false });
  ensure();
  ensureRuntimeReport().pulse();
  return {
    disconnect() {
      intervalEntries.delete(id);
      halt();
    },
  };
}

export function scheduleAfter(cb: () => void, delayMs: number): AnimationHandle {
  const id = uid();
  intervalEntries.set(id, { cb, interval: delayMs, lastRun: performance.now(), once: true });
  ensure();
  ensureRuntimeReport().pulse();
  return {
    disconnect() {
      intervalEntries.delete(id);
      halt();
    },
  };
}
