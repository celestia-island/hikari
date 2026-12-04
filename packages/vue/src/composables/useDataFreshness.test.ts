// AI-generated: developed with the DeepSeek Harness agent (model GLM-5.4); human-directed.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { createApp, defineComponent, h, type App } from "vue";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  __resetDataFreshnessForTests,
  registerDataLane,
  unregisterDataLane,
  updateDataLane,
  useDataFreshness,
} from "./useDataFreshness";

/**
 * The freshness store behind the status light's yellow stale-data state
 * (2026-12-03 ruling). These tests drive the store DIRECTLY — the polling
 * composable's own suite covers the wiring — so the verdict rules (what
 * counts as stale, what pauses, what the light reads) are pinned without a
 * timer in the way.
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

beforeEach(() => {
  __resetDataFreshnessForTests();
});

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
  __resetDataFreshnessForTests();
});

describe("useDataFreshness", () => {
  it("reads 'idle' with no lanes — a page that polls nothing is not a data verdict", () => {
    // MUT:idle-reads-fresh
    const source = probe();
    expect(source.state.value).toBe("idle");
    expect(source.lanes.value).toEqual([]);
    expect(source.staleLanes.value).toEqual([]);
  });

  it("reads 'fresh' with one healthy lane and 'stale' when ANY lane is behind", () => {
    // One stale lane is enough: the user must not have to guess which
    // panel is old. MUT:any-lane-rule-dropped
    const source = probe();
    const poll = () => {};
    const a = registerDataLane(() => "A", poll);
    const b = registerDataLane(() => "B", poll);
    expect(source.state.value).toBe("fresh");
    updateDataLane(b, { state: "stale", reason: "failed", message: "boom", lastFailedAt: 5 });
    expect(source.state.value).toBe("stale");
    expect(source.staleLanes.value.map((lane) => lane.label)).toEqual(["B"]);
    expect(source.staleLanes.value[0]?.message).toBe("boom");
    updateDataLane(b, { state: "fresh" });
    expect(source.state.value).toBe("fresh");
    unregisterDataLane(a);
    unregisterDataLane(b);
  });

  it("excludes PAUSED lanes from the lanes list and from the verdict", () => {
    // A hidden stage is not behind: it is not being looked at.
    // MUT:paused-counts-as-active
    const source = probe();
    const key = registerDataLane(() => "Stage", () => {});
    updateDataLane(key, { state: "paused" });
    expect(source.lanes.value).toEqual([]);
    expect(source.state.value).toBe("idle");
  });

  it("re-runs only the stale lanes' polls when the light is clicked", () => {
    // MUT:refresh-stale-hits-all-lanes
    const source = probe();
    const healthyPoll = vi.fn();
    const sickPoll = vi.fn();
    registerDataLane(() => "Healthy", healthyPoll);
    const sick = registerDataLane(() => "Sick", sickPoll);
    updateDataLane(sick, { state: "stale", reason: "timeout" });
    source.refreshStale();
    expect(sickPoll).toHaveBeenCalledTimes(1);
    expect(healthyPoll).not.toHaveBeenCalled();
  });

  it("keeps a settlement aimed at a disposed lane from resurrecting it", () => {
    // The classic leak: an async poll settles after its view unmounted.
    // MUT:update-after-unregister-resurrects
    const source = probe();
    const key = registerDataLane(() => "Gone", () => {});
    unregisterDataLane(key);
    updateDataLane(key, { state: "stale", reason: "failed" });
    expect(source.lanes.value).toEqual([]);
    expect(source.state.value).toBe("idle");
  });

  it("publishes READ-ONLY views — a host cannot reset the light other pages share", () => {
    // The store is module-level: every page's lanes feed one light. A
    // writable handle would let any host clear (or forge) that verdict.
    // The check is behavioural, not a type assertion: a write through the
    // published handle is REFUSED and the lane survives.
    // MUT:lanes-view-writable
    const key = registerDataLane(() => "Rows", () => {});
    const source = probe();
    Reflect.set(source.lanes, "value", []);
    Reflect.set(source.staleLanes, "value", []);
    Reflect.set(source.state, "value", "stale");
    expect(source.lanes.value).toHaveLength(1);
    expect(source.staleLanes.value).toEqual([]);
    expect(source.state.value).toBe("fresh");
    updateDataLane(key, { state: "stale", reason: "failed" });
    expect(source.state.value).toBe("stale");
  });

  it("carries the lane's last successful and last failed timestamps for the popover", () => {
    // The popover names WHEN the lane last followed — a bare "stale" leaves
    // the operator guessing how old the screen is.
    // MUT:timestamps-dropped
    const source = probe();
    const key = registerDataLane(() => "Rows", () => {});
    updateDataLane(key, { state: "fresh", lastOkAt: 1_700_000_000_000 });
    updateDataLane(key, { state: "stale", lastFailedAt: 1_700_000_060_000, reason: "error" });
    const lane = source.lanes.value[0];
    expect(lane?.lastOkAt).toBe(1_700_000_000_000);
    expect(lane?.lastFailedAt).toBe(1_700_000_060_000);
    expect(lane?.reason).toBe("error");
  });
});

/**
 * The STATUS-MESSAGE lane's emission pin (2026-12-03 ruling): the composable
 * pair and its types must be reachable from the package root.
 *
 * Why not import the barrel: `import * as barrel from "../index"` drags its
 * whole static graph in — including the mermaid engine, which imports the
 * gitignored jco bindings — so this suite could not load on a checkout that
 * has not built them (a clean clone, R8/#1689). Reading index.ts as SOURCE
 * keeps it runnable everywhere.
 *
 * Mutation table: `status-barrel-dropped` (delete the lane's export
 * statements from index.ts) — this case reds and nothing else in the package
 * moves, because nothing here imports the barrel.
 */
describe("the package root emits the status-message lane", () => {
  const srcDir = join(dirname(fileURLToPath(import.meta.url)), "..");
  const source = readFileSync(join(srcDir, "index.ts"), "utf-8");

  function reExportNames(subpath: string): string[] {
    const names: string[] = [];
    const statement = /export\s*(?:type\s*)?\{([^}]*)\}\s*from\s*"([^"]+)"/g;
    for (const match of source.matchAll(statement)) {
      if (match[2] !== subpath) continue;
      for (const entry of match[1].split(",")) {
        const name = entry.trim().split(/\s+as\s+/)[0].trim();
        if (name) names.push(name);
      }
    }
    return names;
  }

  it("emits useStatusMessage / useStatusMessages and their types", () => {
    // MUT:status-barrel-dropped
    const names = reExportNames("./composables/useStatusMessages");
    for (const exported of [
      "useStatusMessage",
      "useStatusMessages",
      "StatusMessage",
      "StatusMessageHandle",
      "StatusMessagesSource",
      "StatusMessageState",
    ]) {
      expect(names, `${exported} must be exported from the package root`).toContain(exported);
    }
  });
});
