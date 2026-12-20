// Cold-path pins for the formula composable.
//
// Why a separate file: `useFormula.hostSurface.test.ts` warms the composable
// and then asserts the loaded seam, so it can only see the HOT path. The
// contract that lives on the COLD path — one load through the host client's
// door, a failed load retrying on the next call, a batch sharing a single
// load — is invisible to a warmed instance (measured: with a warm surface a
// load-failure case never reaches `loadComponent` at all, and deleting the
// `loadPromise` reset still left every warmed pin green).
// MUT:loadpromise-reset — removing the reset in `ensureLoaded` leaves the
// retry case green in every warmed suite, which is what this file pins.
//
// Every case therefore gets a FRESH module instance via `vi.resetModules()`.
// Do not add a shared warm-up here (the useHighlight.coldPath precedent).
import { beforeEach, describe, expect, it, vi } from "vitest";

interface Seam {
  builds: Array<Record<string, unknown>>;
  calls: Array<{ name: string; args: unknown[] }>;
  doorOverride?: (name: string, ...args: unknown[]) => unknown;
  failNextLoad?: boolean;
}

const seam: Seam = { builds: [], calls: [], doorOverride: undefined, failNextLoad: false };

vi.mock("@celestia-island/tairitsu-host-client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@celestia-island/tairitsu-host-client")>();
  return {
    ...actual,
    loadComponent: async (
      options: Parameters<typeof actual.loadComponent>[0],
    ): ReturnType<typeof actual.loadComponent> => {
      seam.builds.push(options as Record<string, unknown>);
      if (seam.failNextLoad) {
        seam.failNextLoad = false;
        throw new Error("boom");
      }
      const live = await actual.loadComponent({ ...options, module: {} as never });
      const realCall = live.call.bind(live);
      live.call = ((name: string, ...args: unknown[]) => {
        seam.calls.push({ name, args });
        if (seam.doorOverride !== undefined) return seam.doorOverride(name, ...args);
        return realCall(name, ...args);
      }) as typeof live.call;
      return live;
    },
  };
});

type EvalFormula = typeof import("./useFormula").evalFormula;
type EvalBatch = typeof import("./useFormula").evalFormulaBatch;

async function fresh(): Promise<{ evalFormula: EvalFormula; evalFormulaBatch: EvalBatch }> {
  vi.resetModules();
  return await import("./useFormula");
}

const OK = { ok: true, code: "", detail: "", value: { tag: "number", val: 20 } };

describe("evalFormula lifecycle (cold module each)", () => {
  beforeEach(() => {
    seam.builds.length = 0;
    seam.calls.length = 0;
    seam.doorOverride = undefined;
    seam.failNextLoad = false;
  });

  it("loads ONCE through the host client with the formula capabilities, then caches", async () => {
    const { evalFormula } = await fresh();
    seam.doorOverride = () => OK;
    await evalFormula("1", {});
    await evalFormula("2", {});
    await evalFormula("3", {});
    expect(seam.builds).toHaveLength(1);
    const first = seam.builds[0]!;
    expect(first.capabilities).toEqual({ interfaces: [], wasiModules: [] });
    expect(first.wrapper).toBe("hikari_wasm_formula.js");
    expect(typeof (first.loaders as { importModule?: unknown })?.importModule).toBe("function");
  });

  it("a load failure is reported as engine-unavailable and the NEXT call retries", async () => {
    const { evalFormula } = await fresh();
    seam.failNextLoad = true;
    const r1 = await evalFormula("1", {});
    expect(r1).toEqual({ ok: false, value: null, code: "engine-unavailable", detail: "the formula engine did not load" });
    seam.doorOverride = () => OK;
    const r2 = await evalFormula("1", {});
    expect(r2.value).toBe(20);
    expect(seam.builds).toHaveLength(2);
    expect(seam.calls).toHaveLength(1);
  });

  it("a batch shares ONE load across its formulas", async () => {
    const { evalFormulaBatch } = await fresh();
    seam.doorOverride = (_name: string, ...args: unknown[]) => ({
      ...OK,
      value: { tag: "text", val: `got:${args[0] as string}` },
    });
    const out = await evalFormulaBatch([
      { formula: "a", cells: { x: 1 } },
      { formula: "b", cells: { x: 2 } },
      { formula: "c", cells: {} },
    ]);
    expect(out.map((r) => r.value)).toEqual(["got:a", "got:b", "got:c"]);
    // Every item is a SUCCESS result, and each call got its own cells.
    expect(out.every((r) => r.ok && r.code === "" && r.detail === "")).toBe(true);
    expect(seam.calls.map((c) => c.args[0])).toEqual(["a", "b", "c"]);
    expect(seam.calls[1]!.args[1]).toEqual([["x", { tag: "number", val: 2 }]]);
    expect(seam.builds).toHaveLength(1);
  });

  it("a batch whose load fails builds ONCE and reports every item unavailable", async () => {
    const { evalFormulaBatch } = await fresh();
    seam.failNextLoad = true;
    const out = await evalFormulaBatch([
      { formula: "a", cells: {} },
      { formula: "b", cells: {} },
    ]);
    const unavailable = { ok: false, value: null, code: "engine-unavailable", detail: "the formula engine did not load" };
    expect(out).toEqual([unavailable, unavailable]);
    expect(seam.builds).toHaveLength(1);
  });

  it("an empty batch does not load the engine", async () => {
    const { evalFormulaBatch } = await fresh();
    expect(await evalFormulaBatch([])).toEqual([]);
    expect(seam.builds).toHaveLength(0);
  });
});
