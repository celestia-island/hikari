// AI-generated: developed with the DeepSeek Harness agent (model GLM-5.4); human-directed.
import { createApp, defineComponent, h, nextTick, ref, type App } from "vue";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { __resetDataFreshnessForTests, useDataFreshness } from "./useDataFreshness";
import { PAGE_POLL_INTERVAL_MS, useAutoRefresh, type UseAutoRefreshOptions } from "./useAutoRefresh";

/**
 * The polling contract that replaced the retired refresh button
 * (2026-12-03 ruling): a list page keeps itself current on the
 * visibility-aware interval bus, and a poll that fails — or never settles —
 * marks its lane stale, which is what turns the status light yellow.
 * MUT:lane-never-marks-stale — the per-case anchors below name the probe
 * that proves each rule; dropping the settlement verdict reds the three
 * "marks the lane stale …" cases at once.
 *
 * The store is module-level, so every test starts from zero
 * (`__resetDataFreshnessForTests`) and asserts through the same
 * `useDataFreshness()` read side the status bar consumes.
 */

const mounts: Array<{ app: App; container: HTMLElement }> = [];

function probe(): ReturnType<typeof useDataFreshness> {
  let source: ReturnType<typeof useDataFreshness> | null = null;
  const Probe = defineComponent({
    name: "FreshnessProbe",
    setup() {
      source = useDataFreshness();
      return () => h("div");
    },
  });
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp(Probe);
  app.mount(container);
  mounts.push({ app, container });
  if (!source) throw new Error("the probe did not install");
  return source;
}

/** Mount a host page whose setup calls `useAutoRefresh`. */
function mountPoller(refresh: () => unknown, options?: UseAutoRefreshOptions): App {
  const Page = defineComponent({
    name: "PollingPage",
    setup() {
      useAutoRefresh(refresh, options);
      return () => h("div", { class: "page-body" });
    },
  });
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp(Page);
  app.mount(container);
  mounts.push({ app, container });
  return app;
}

beforeEach(() => {
  vi.useFakeTimers();
  __resetDataFreshnessForTests();
});

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
  __resetDataFreshnessForTests();
  vi.useRealTimers();
});

describe("useAutoRefresh", () => {
  it("does nothing without an interval — the form-page shape", async () => {
    // An editor's data IS what the operator is editing; a background poll
    // would wipe it. MUT:poll-without-interval
    const refresh = vi.fn();
    mountPoller(refresh);
    const source = probe();
    expect(source.lanes.value).toEqual([]);
    await vi.advanceTimersByTimeAsync(PAGE_POLL_INTERVAL_MS * 3);
    expect(refresh).not.toHaveBeenCalled();
  });

  it("registers a lane that is born FRESH and polls one period after the mount", async () => {
    // The page's own mount fetch is the initial load: a lane that started
    // stale would paint every page yellow for one period.
    // MUT:lane-born-stale MUT:first-tick-immediate
    const refresh = vi.fn(() => Promise.resolve());
    mountPoller(refresh, { intervalMs: PAGE_POLL_INTERVAL_MS });
    const source = probe();
    expect(source.state.value).toBe("fresh");
    expect(source.lanes.value).toHaveLength(1);
    expect(refresh).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(PAGE_POLL_INTERVAL_MS);
    expect(refresh).toHaveBeenCalledTimes(1);
    await nextTick();
    expect(source.state.value).toBe("fresh");
  });

  it("marks the lane stale with reason 'failed' when the poll rejects", async () => {
    // MUT:rejection-ignored
    const refresh = vi.fn(() => Promise.reject(new Error("rpc down")));
    mountPoller(refresh, { intervalMs: PAGE_POLL_INTERVAL_MS });
    const source = probe();
    await vi.advanceTimersByTimeAsync(PAGE_POLL_INTERVAL_MS);
    expect(source.state.value).toBe("stale");
    const [lane] = source.staleLanes.value;
    expect(lane?.reason).toBe("failed");
    expect(lane?.message).toBe("rpc down");
  });

  it("marks the lane stale with reason 'error' when the page's own error signal is set", async () => {
    // Most fetch composables swallow the failure into a ref: the promise
    // RESOLVES, so a settle-alone verdict would call a failed fetch fresh.
    // MUT:error-signal-ignored
    const error = ref<unknown>(null);
    const refresh = vi.fn(() => {
      error.value = new Error("rows did not load");
      return Promise.resolve();
    });
    mountPoller(refresh, { intervalMs: PAGE_POLL_INTERVAL_MS, error });
    const source = probe();
    await vi.advanceTimersByTimeAsync(PAGE_POLL_INTERVAL_MS);
    expect(source.state.value).toBe("stale");
    expect(source.staleLanes.value[0]?.reason).toBe("error");
  });

  it("marks the lane stale with reason 'timeout' when a poll never settles", async () => {
    // MUT:timeout-verdict-dropped
    const refresh = vi.fn(() => new Promise<void>(() => {}));
    mountPoller(refresh, { intervalMs: PAGE_POLL_INTERVAL_MS, timeoutMs: 5_000 });
    const source = probe();
    await vi.advanceTimersByTimeAsync(PAGE_POLL_INTERVAL_MS + 5_000);
    expect(source.state.value).toBe("stale");
    expect(source.staleLanes.value[0]?.reason).toBe("timeout");
  });

  it("retries after a timed-out poll instead of wedging the lane forever", async () => {
    // The wedge this pins: a fetch that never answers must not own the
    // in-flight slot for the life of the page — the timeout releases it, so
    // the next beat (or the light's click) really polls again.
    // MUT:timeout-keeps-in-flight
    const refresh = vi.fn(() => new Promise<void>(() => {}));
    mountPoller(refresh, { intervalMs: PAGE_POLL_INTERVAL_MS, timeoutMs: 5_000 });
    const source = probe();
    await vi.advanceTimersByTimeAsync(PAGE_POLL_INTERVAL_MS + 5_000);
    expect(source.staleLanes.value[0]?.reason).toBe("timeout");
    expect(refresh).toHaveBeenCalledTimes(1);
    // The next beat starts a NEW attempt, and a click retries immediately.
    await vi.advanceTimersByTimeAsync(PAGE_POLL_INTERVAL_MS);
    expect(refresh).toHaveBeenCalledTimes(2);
    source.refreshStale();
    await vi.advanceTimersByTimeAsync(0);
    expect(refresh).toHaveBeenCalledTimes(3);
  });

  it("ignores a late settlement from an attempt its timeout already abandoned", async () => {
    // The abandoned attempt must not overwrite the newer verdict — a hung
    // fetch that finally resolves "ok" would otherwise paint the light
    // green over a lane that is still behind.
    // MUT:late-settle-overwrites
    // A holder object (not a bare `let`): TS narrows a `let` initialized to
    // null at every later read, which would erase the closure's write.
    const pending: { resolve: (() => void) | null } = { resolve: null };
    const refresh = vi.fn(
      (): Promise<void> => Promise.reject(new Error("still down")),
    );
    refresh.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          pending.resolve = resolve;
        }),
    );
    mountPoller(refresh, { intervalMs: PAGE_POLL_INTERVAL_MS, timeoutMs: 5_000 });
    const source = probe();
    await vi.advanceTimersByTimeAsync(PAGE_POLL_INTERVAL_MS + 5_000);
    expect(source.staleLanes.value[0]?.reason).toBe("timeout");
    // Second attempt fails outright → stale/failed.
    await vi.advanceTimersByTimeAsync(PAGE_POLL_INTERVAL_MS);
    await vi.advanceTimersByTimeAsync(0);
    expect(source.staleLanes.value[0]?.reason).toBe("failed");
    // Now the FIRST attempt's promise resolves late: it must be ignored.
    pending.resolve?.();
    await vi.advanceTimersByTimeAsync(0);
    expect(source.state.value).toBe("stale");
    expect(source.staleLanes.value[0]?.reason).toBe("failed");
  });

  it("skips a tick while the page's fetch is already running — a skip is not a verdict", async () => {
    // Stacking a second fetch behind the first is how a slow backend turns
    // into a request storm. MUT:loading-skip-dropped MUT:skip-counts-as-stale
    const loading = ref(true);
    const refresh = vi.fn(() => Promise.resolve());
    mountPoller(refresh, { intervalMs: PAGE_POLL_INTERVAL_MS, loading });
    const source = probe();
    await vi.advanceTimersByTimeAsync(PAGE_POLL_INTERVAL_MS * 2);
    expect(refresh).not.toHaveBeenCalled();
    expect(source.state.value).toBe("fresh");
  });

  it("never stacks a second poll on an unsettled one", async () => {
    // MUT:in-flight-guard-dropped
    const refresh = vi.fn(() => new Promise<void>(() => {}));
    mountPoller(refresh, { intervalMs: PAGE_POLL_INTERVAL_MS, timeoutMs: 10 * PAGE_POLL_INTERVAL_MS });
    await vi.advanceTimersByTimeAsync(PAGE_POLL_INTERVAL_MS * 5);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("pauses the lane while visible is false and polls immediately when it returns", async () => {
    // A stage the user is not looking at must not poll, and must not
    // colour the light. MUT:visible-gate-dropped
    const visible = ref(false);
    const refresh = vi.fn(() => Promise.resolve());
    mountPoller(refresh, { intervalMs: PAGE_POLL_INTERVAL_MS, visible });
    const source = probe();
    expect(source.state.value).toBe("idle");
    await vi.advanceTimersByTimeAsync(PAGE_POLL_INTERVAL_MS);
    expect(refresh).not.toHaveBeenCalled();
    visible.value = true;
    await nextTick();
    expect(refresh).toHaveBeenCalledTimes(1);
    // Flush the poll's microtask chain (resolve → settle) before reading
    // the verdict.
    await vi.advanceTimersByTimeAsync(0);
    expect(source.state.value).toBe("fresh");
  });

  it("drops its lane and its timer when the registering scope ends", async () => {
    // MUT:lane-leak-on-dispose
    const refresh = vi.fn(() => Promise.resolve());
    const app = mountPoller(refresh, { intervalMs: PAGE_POLL_INTERVAL_MS });
    const source = probe();
    expect(source.lanes.value).toHaveLength(1);
    app.unmount();
    await nextTick();
    expect(source.lanes.value).toHaveLength(0);
    const calls = refresh.mock.calls.length;
    await vi.advanceTimersByTimeAsync(PAGE_POLL_INTERVAL_MS * 3);
    expect(refresh.mock.calls.length).toBe(calls);
  });

  it("re-runs only the stale lanes when the light is clicked", async () => {
    // The yellow light is the refresh affordance now: one click, the lanes
    // that are behind. MUT:refresh-stale-hits-fresh-lanes
    let fail = true;
    const healthy = vi.fn(() => Promise.resolve());
    const sick = vi.fn(() => Promise.reject(new Error("nope")));
    mountPoller(healthy, { intervalMs: PAGE_POLL_INTERVAL_MS, label: "Healthy" });
    mountPoller(sick, { intervalMs: PAGE_POLL_INTERVAL_MS, label: "Sick" });
    const source = probe();
    await vi.advanceTimersByTimeAsync(PAGE_POLL_INTERVAL_MS);
    expect(source.staleLanes.value.map((lane) => lane.label)).toEqual(["Sick"]);
    healthy.mockClear();
    sick.mockClear();
    fail = false;
    source.refreshStale();
    await vi.advanceTimersByTimeAsync(0);
    expect(sick).toHaveBeenCalledTimes(1);
    expect(healthy).not.toHaveBeenCalled();
    expect(fail).toBe(false);
  });

  it("resolves the lane label through a function, and defaults to hikari's own string", async () => {
    // MUT:label-pinned-at-registration
    let name = "Invoices";
    mountPoller(() => Promise.resolve(), {
      intervalMs: PAGE_POLL_INTERVAL_MS,
      label: () => name,
    });
    mountPoller(() => Promise.resolve(), { intervalMs: PAGE_POLL_INTERVAL_MS });
    const source = probe();
    expect(source.lanes.value.map((lane) => lane.label)).toEqual(["Invoices", "This page"]);
    name = "Payments";
    // The snapshot is rebuilt on the next store mutation (a poll); read it
    // through a real tick so the function label is re-resolved.
    await vi.advanceTimersByTimeAsync(PAGE_POLL_INTERVAL_MS);
    expect(source.lanes.value.map((lane) => lane.label)).toEqual(["Payments", "This page"]);
  });
});
