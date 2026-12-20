// Wiring pins for the formula composable (WARM surface): the engine must be
// loaded **through the tairitsu host client's async door** (`loadComponent`),
// and the answer must come **through the surface that door returns**, not
// from a bare `import()` of the wrapper.
//
// This file warms the composable (the first case loads it) and asserts the
// hot-path seam: the call arguments, the `Cell` adaptation in both
// directions, and the two failure degradations. The COLD path — load once,
// load failure, retry, batch — lives in `useFormula.coldPath.test.ts`,
// where every case gets a fresh module instance (the useHighlight split).
//
// The real wasm CAN load under vitest through the `loaders.importModule`
// relative specifier (an adversarial probe measured `evalFormula` returning  comment-gate-ok: the adversarial lane ran evalFormula end-to-end here
// 20 end-to-end). These pins still substitute an empty wrapper module so
// they do not depend on the artifact's BEHAVIOUR — but they do need the
// bindings to EXIST: the relative specifier is resolved at transform time,
// so a tree without `packages/vue/src/wasm/formula/` fails the import
// analysis before any mock runs (measured). `pnpm test` builds them first  comment-gate-ok: moving the artifact away failed all three files at import analysis
// (ensure_bindings), like every wasm-backed suite. Engine behaviour is
// pinned by the Rust tests in packages/wasm/formula and the artifact digest
// in component.toml.
import { beforeEach, describe, expect, it, vi } from "vitest";

interface Seam {
  builds: Array<Record<string, unknown>>;
  calls: Array<{ name: string; args: unknown[] }>;
  doorOverride?: (name: string, ...args: unknown[]) => unknown;
}

const seam: Seam = { builds: [], calls: [], doorOverride: undefined };

vi.mock("@celestia-island/tairitsu-host-client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@celestia-island/tairitsu-host-client")>();
  return {
    ...actual,
    loadComponent: async (
      options: Parameters<typeof actual.loadComponent>[0],
    ): ReturnType<typeof actual.loadComponent> => {
      seam.builds.push(options as Record<string, unknown>);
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

const OK = { ok: true, code: "", detail: "", value: { tag: "number", val: 20 } };

describe("evalFormula wiring (warm surface)", () => {
  beforeEach(() => {
    seam.builds.length = 0;
    seam.calls.length = 0;
    seam.doorOverride = undefined;
  });

  it("calls the door's `eval` with the formula and the adapted cells", async () => {
    seam.doorOverride = () => OK;
    const r = await evalFormula("{{price}} * {{qty}}", { price: 10, qty: 2, blank: null, undef: undefined, flag: true, name: "x" });
    expect(r.value).toBe(20);
    expect(seam.calls[0]?.name).toBe("eval");
    const [formula, cells] = seam.calls[0]!.args as [string, Array<[string, unknown]>];
    expect(formula).toBe("{{price}} * {{qty}}");
    // `undefined` is a blank too — same WIT `empty` cell as `null`.
    expect(cells).toEqual([
      ["price", { tag: "number", val: 10 }],
      ["qty", { tag: "number", val: 2 }],
      ["blank", { tag: "empty" }],
      ["undef", { tag: "empty" }],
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
});
