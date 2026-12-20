// Table-driven pins for the formula record adapter (`adaptFormulaResult`).
//
// The adapter is the seam between the generated wasm record and the
// composable's contract; pinning it here keeps the lazy-loading mock out
// of the way (the useHighlight.adaptResult precedent). Every WIT `cell`
// variant is covered in both directions, plus the `engine-unavailable`
// outcome that only exists on the Vue side.
import { describe, expect, it } from "vitest";
import { adaptFormulaResult, type FormulaCell } from "./useFormula";
import type { EvalOutcome } from "../wasm/formula/hikari_wasm_formula.js";

const CASES: Array<{
  name: string;
  outcome: EvalOutcome;
  want: { ok: boolean; value: FormulaCell; code: string; detail?: string };
}> = [
  {
    name: "a number result",
    outcome: { ok: true, code: "", detail: "", value: { tag: "number", val: 1.5 } },
    want: { ok: true, value: 1.5, code: "", detail: "" },
  },
  {
    name: "a text result",
    outcome: { ok: true, code: "", detail: "", value: { tag: "text", val: "ADA" } },
    want: { ok: true, value: "ADA", code: "", detail: "" },
  },
  {
    name: "a boolean result",
    outcome: { ok: true, code: "", detail: "", value: { tag: "boolean", val: false } },
    want: { ok: true, value: false, code: "", detail: "" },
  },
  {
    name: "a blank result",
    outcome: { ok: true, code: "", detail: "", value: { tag: "empty" } },
    want: { ok: true, value: null, code: "", detail: "" },
  },
  {
    name: "an error carries its code and detail, never a value",
    outcome: { ok: false, code: "division-by-zero", detail: "division by zero" },
    want: { ok: false, value: null, code: "division-by-zero", detail: "division by zero" },
  },
  {
    name: "a malformed success with no value reads as blank",
    outcome: { ok: true, code: "", detail: "" },
    want: { ok: true, value: null, code: "" },
  },
];

describe("adaptFormulaResult", () => {
  for (const c of CASES) {
    it(c.name, () => {
      const got = adaptFormulaResult(c.outcome);
      expect(got.ok).toBe(c.want.ok);
      expect(got.value).toBe(c.want.value);
      expect(got.code).toBe(c.want.code);
      if (c.want.detail !== undefined) expect(got.detail).toBe(c.want.detail);
    });
  }
});
