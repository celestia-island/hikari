// Wiring pins for the formula composable: the engine must be loaded
// **through the tairitsu host client's async door** (`loadComponent`), and
// the answer must come **through the surface that door returns**, not from a
// bare `import()` of the wrapper. The shape is the one highlight / qr /
// scene3d converged on:
//   ① build count, asserted AFTER a call has run (the door is retryable);
//   ② the capabilities pin reads the FIRST build;
//   ③ the data path: substitute the door's return and require the caller's
//     value to be that substitution;
//   ④ the adaptation in both directions: a JS `null` must reach the door
//     as the `empty` cell, a number as `number`.
//
// The REAL wasm is never loaded under vitest (the host client's fallback
// loader needs a `file:` URL Node's ESM loader rejects); the engine's
// behaviour is pinned by the Rust unit tests in packages/wasm/formula and
// the artifact digest in component.toml. This file pins the Vue seam.
import { beforeEach, describe, expect, it, vi } from "vitest";

interface Seam {
  builds: Array<Record<string, unknown>>;
  calls: Array<{ name: string; args: unknown[] }>;
  doorOverride?: (name: string, ...args: unknown[]) => unknown;
  /** When set, the NEXT load rejects (and the flag clears itself). */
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

const { evalFormula } = await import("./useFormula");

describe("evalFormula wiring", () => {
  beforeEach(() => {
    seam.builds.length = 0;
    seam.calls.length = 0;
    seam.doorOverride = undefined;
    seam.failNextLoad = false;
  });

  it("loads through the host client with the formula capabilities and export", async () => {
    seam.doorOverride = () => ({ ok: true, code: "", detail: "", value: { tag: "number", val: 1 } });
    await evalFormula("1", {});
    expect(seam.builds.length).toBeGreaterThanOrEqual(1);
    const first = seam.builds[0]!;
    // ② the capabilities pin reads the first build
    expect(first.capabilities).toEqual({ interfaces: [], wasiModules: [] });
    expect(first.wrapper).toBe("hikari_wasm_formula.js");
  });

  it("calls the door's `eval` with the formula and the adapted cells", async () => {
    seam.doorOverride = () => ({ ok: true, code: "", detail: "", value: { tag: "number", val: 20 } });
    const r = await evalFormula("{{price}} * {{qty}}", { price: 10, qty: 2, blank: null, flag: true, name: "x" });
    // ③ the data path: the caller's value is the door's substitution
    expect(r.value).toBe(20);
    // ④ the cells reach the door as WIT cells, in insertion order
    expect(seam.calls[0]?.name).toBe("eval");
    const [formula, cells] = seam.calls[0]!.args as [string, Array<[string, unknown]>];
    expect(formula).toBe("{{price}} * {{qty}}");
    expect(cells).toEqual([
      ["price", { tag: "number", val: 10 }],
      ["qty", { tag: "number", val: 2 }],
      ["blank", { tag: "empty" }],
      ["flag", { tag: "boolean", val: true }],
      ["name", { tag: "text", val: "x" }],
    ]);
  });

  it("passes an engine error through unchanged", async () => {
    seam.doorOverride = () => ({ ok: false, code: "unknown-column", detail: "{{x}} is not a column of this row" });
    const r = await evalFormula("{{x}}", {});
    expect(r).toEqual({ ok: false, value: null, code: "unknown-column", detail: "{{x}} is not a column of this row" });
  });

  it("a door that throws degrades to engine-unavailable instead of throwing", async () => {
    seam.doorOverride = () => { throw new Error("guest trapped"); };
    const r = await evalFormula("1", {});
    expect(r.ok).toBe(false);
    expect(r.code).toBe("engine-unavailable");
    expect(r.detail).toContain("guest trapped");
  });

  it("a load failure is reported as engine-unavailable and retries on the next call", async () => {
    seam.failNextLoad = true;
    const r1 = await evalFormula("1", {});
    expect(r1.code).toBe("engine-unavailable");
    // The second call goes through a fresh load and reaches the door.
    seam.doorOverride = () => ({ ok: true, code: "", detail: "", value: { tag: "number", val: 1 } });
    const r2 = await evalFormula("1", {});
    expect(r2.value).toBe(1);
    // (The build count is not asserted here: the module-level surface is
    // cached across tests, so a later test may never reach the door again.)
  });
});
