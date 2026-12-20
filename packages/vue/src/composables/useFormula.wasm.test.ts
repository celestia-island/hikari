// End-to-end pins for the formula composable against the REAL wasm engine.
//
// The other two suites stub the wrapper: `hostSurface` pins the load seam and
// `coldPath` the lifecycle. Neither would notice a wrong `eval` export name,
// a `Cell` shape drift or a broken preview2-shim import — those only fail
// against the actual artifact. `useFormula.ts` reaches it through the
// `loaders.importModule` relative specifier, which vitest CAN resolve
// (the bindings must exist: `pnpm test` builds them in its `pretest`).
//
// The engine's semantics are pinned by the 33 Rust unit tests in
// packages/wasm/formula; this file only proves the Vue side reaches them
// across the wasm boundary in both directions.
import { describe, expect, it } from "vitest";

const { evalFormula, evalFormulaBatch } = await import("./useFormula");

describe("evalFormula against the real engine", () => {
  it("evaluates arithmetic and reads a column across the boundary", async () => {
    expect(await evalFormula("1 + 2 * 3", {})).toEqual({
      ok: true,
      value: 7,
      code: "",
      detail: "",
    });
    expect(await evalFormula("{{price}} * {{qty}}", { price: 10, qty: 2 })).toMatchObject({
      ok: true,
      value: 20,
    });
  });

  it("treats a null / undefined cell as a blank, and a missing key as an error", async () => {
    expect(await evalFormula("{{blank}}", { blank: null })).toMatchObject({ ok: true, value: null });
    expect(await evalFormula("{{u}}", { u: undefined })).toMatchObject({ ok: true, value: null });
    const missing = await evalFormula("{{missing}}", {});
    expect(missing.ok).toBe(false);
    expect(missing.code).toBe("unknown-column");
  });

  it("returns text, booleans and the engine's typed errors", async () => {
    expect(await evalFormula("UPPER(\"ada\")", {})).toMatchObject({ ok: true, value: "ADA" });
    expect(await evalFormula("1 < 2", {})).toMatchObject({ ok: true, value: true });
    expect(await evalFormula("1 / 0", {})).toMatchObject({ ok: false, code: "division-by-zero" });
  });

  it("evaluates a batch in order against the one loaded engine", async () => {
    const out = await evalFormulaBatch([
      { formula: "1 + 1", cells: {} },
      { formula: "{{a}} + 1", cells: { a: 2 } },
      { formula: "1 / 0", cells: {} },
    ]);
    expect(out.map((r) => r.value)).toEqual([2, 3, null]);
    expect(out[2]?.code).toBe("division-by-zero");
  });
});
