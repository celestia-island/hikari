import { computed, readonly, ref, type ComputedRef, type DeepReadonly, type Ref } from "vue";

import { reportHkRuntime, type HkRuntimeHandle } from "../runtime/registry";

/**
 * Data freshness — WHICH page-owned data lanes are currently out of date,
 * for the status bar's yellow light.
 *
 * The 2026-12-03 ruling retired the per-page refresh button: a list page
 * keeps itself current (`useAutoRefresh`), and the ONLY user-visible signal
 * when that fails is the bottom-left traffic light turning yellow while the
 * transport itself is still green. This module is the state behind that
 * light, and it is deliberately NOT provided through the component tree:
 * the page body (deep inside a host's layout) and the footer (owned by the
 * shell) have no provider/consumer relationship, and the earlier attempts at
 * threading a page's data verdict up through slots produced one bespoke
 * channel per host. A module-level store with per-scope registration is the
 * same shape the runtime already uses for `pageLifecycle` and the interval
 * bus.
 *
 * Lane states:
 *
 * - `fresh`  — the last poll settled and the page's own error signal was
 *              clear (a lane is born fresh: its page just loaded).
 * - `stale`  — the last poll rejected, reported the page's error signal,
 *              or never settled within its timeout.
 * - `paused` — the page asked for no polling right now (a stage the user is
 *              not looking at). Paused lanes never colour the light.
 *
 * The store keeps the poll closures: clicking the yellow light re-runs every
 * stale lane instead of reloading the page.
 */

/** One lane's verdict. */
export type DataLaneState = "fresh" | "stale" | "paused";

/** Why a lane last went stale; `null` while it is fresh. */
export type DataLaneReason = "failed" | "error" | "timeout" | null;

/** What the light reads: `idle` = no lane registered (or all paused). */
export type DataFreshness = "idle" | "fresh" | "stale";

/** A lane as the popover renders it (no closures). */
export interface DataLane {
  /** Stable identity of the registration (the popover keys on it). */
  key: number;
  /** The lane's name, resolved on every read (locale switches follow). */
  label: string;
  state: DataLaneState;
  /** Epoch ms of the last successful settlement (0 = never). */
  lastOkAt: number;
  /** Epoch ms of the last failed settlement, null until one fails. */
  lastFailedAt: number | null;
  reason: DataLaneReason;
  /** The failure's own words (`String(err)`), when it had any. */
  message: string | null;
}

/** The read side a host (and the status bar) consumes. */
export interface DataFreshnessSource {
  /** Active lanes, in registration order. Paused ones are excluded. The
   *  view is READ-ONLY: only `useAutoRefresh` may move a lane, so a host
   *  cannot clear the light out from under a page that is really behind. */
  lanes: DeepReadonly<Ref<DataLane[]>>;
  /** The active lanes currently out of date (read-only). */
  staleLanes: DeepReadonly<Ref<DataLane[]>>;
  /** `stale` when ANY active lane is stale, `fresh` when at least one is
   *  active and none is stale, `idle` when nothing is registered. */
  state: DeepReadonly<Ref<DataFreshness>>;
  /** Re-run every stale lane now (the light's click action). */
  refreshStale: () => void;
}

/** A lane's mutable record: the public snapshot plus its poll closure. */
interface LaneRecord {
  key: number;
  label: () => string;
  state: DataLaneState;
  lastOkAt: number;
  lastFailedAt: number | null;
  reason: DataLaneReason;
  message: string | null;
  poll: () => void;
}

const records = new Map<number, LaneRecord>();
let nextKey = 1;

/** The mutable snapshot behind the published read-only view. Rebuilt by
 *  {@link sync}. */
const laneSnapshot = ref<DataLane[]>([]);

/** What consumers read: no lane mutation from outside this module. */
const lanes = computed<DataLane[]>(() => laneSnapshot.value);

const staleLanes = computed(() => lanes.value.filter((lane) => lane.state === "stale"));

const state = computed<DataFreshness>(() => {
  const active = lanes.value;
  if (active.length === 0) return "idle";
  return active.some((lane) => lane.state === "stale") ? "stale" : "fresh";
});

// Runtime-registry reporting (the "context of contexts"): liveness of the
// freshness store is answerable from one place, like every other context.
let runtimeReport: HkRuntimeHandle | null = null;
function ensureRuntimeReport(): HkRuntimeHandle {
  return (runtimeReport ??= reportHkRuntime("dataFreshness", {
    kind: "context",
    description:
      "The data-freshness store: page-owned polling lanes and their staleness, behind the status bar's yellow light.",
    read: () => ({ lanes: lanes.value.length, stale: staleLanes.value.length, state: state.value }),
  }));
}

/** Rebuild the reactive snapshot from the records. Every mutation funnels
 *  through here — one place where the public shape is derived, so a record
 *  field added later cannot silently stay out of the snapshot. */
function sync(): void {
  const next = Array.from(records.values())
    .filter((record) => record.state !== "paused")
    .map((record) => ({
      key: record.key,
      label: record.label(),
      state: record.state,
      lastOkAt: record.lastOkAt,
      lastFailedAt: record.lastFailedAt,
      reason: record.reason,
      message: record.message,
    }));
  laneSnapshot.value = next;
  // Counts come from the array just built, not from re-reading the
  // computeds this line dirties (one recompute per sync, not three).
  ensureRuntimeReport().pulse({
    lanes: next.length,
    stale: next.filter((lane) => lane.state === "stale").length,
  });
}

/**
 * Register a polling lane. INTERNAL — `useAutoRefresh` is the public entry
 * point; the exports below exist so it (and the tests) can drive the store
 * without widening the package's public surface (the barrel exports only
 * `useDataFreshness` and its types).
 *
 * `poll` is what {@link DataFreshnessSource.refreshStale} re-runs.
 */
export function registerDataLane(label: () => string, poll: () => void): number {
  const key = nextKey++;
  records.set(key, {
    key,
    label,
    // Born fresh: the page's own mount fetch is the initial load, and a
    // lane that starts stale would paint every page yellow for one period.
    state: "fresh",
    lastOkAt: Date.now(),
    lastFailedAt: null,
    reason: null,
    message: null,
    poll,
  });
  sync();
  return key;
}

/** Patch one lane and republish. Unknown keys are ignored (a lane disposed
 *  while an async settlement was in flight must not resurrect). */
export function updateDataLane(
  key: number,
  patch: Partial<Pick<DataLane, "state" | "lastOkAt" | "lastFailedAt" | "reason" | "message">>,
): void {
  const record = records.get(key);
  if (!record) return;
  if (patch.state !== undefined) record.state = patch.state;
  if (patch.lastOkAt !== undefined) record.lastOkAt = patch.lastOkAt;
  if (patch.lastFailedAt !== undefined) record.lastFailedAt = patch.lastFailedAt;
  if (patch.reason !== undefined) record.reason = patch.reason;
  if (patch.message !== undefined) record.message = patch.message;
  sync();
}

/** Drop a lane (its scope ended). */
export function unregisterDataLane(key: number): void {
  if (!records.delete(key)) return;
  sync();
}

// Module-level readonly wrappers: one proxy per view for the life of the
// module, so the public surface is read-only BY CONSTRUCTION (a write is a
// type error here and a refused operation at runtime, not a silent reset of
// the light that every other page shares).
const readonlyLanes = readonly(lanes);
const readonlyStaleLanes = readonly(staleLanes);
const readonlyState = readonly(state);

/** The read side: what a status bar (or a host's own chrome) consumes. */
export function useDataFreshness(): DataFreshnessSource {
  ensureRuntimeReport();
  return {
    lanes: readonlyLanes,
    staleLanes: readonlyStaleLanes,
    state: readonlyState,
    refreshStale: () => {
      // Snapshot the records first: a poll may settle and mutate the map
      // synchronously, and iterating the live map while it re-syncs would
      // visit a lane twice.
      for (const record of Array.from(records.values())) {
        if (record.state === "stale") record.poll();
      }
    },
  };
}

/** Test seam: the store is module-level, so a suite must be able to start
 *  from zero (a leaked lane would colour the next test's light). */
export function __resetDataFreshnessForTests(): void {
  records.clear();
  laneSnapshot.value = [];
}
