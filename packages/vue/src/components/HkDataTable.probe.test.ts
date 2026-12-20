import { describe, expect, it } from "vitest";
import { evalFormula } from "../composables/useFormula";

describe("probe", () => {
  it("evalFormula settles", async () => {
    const r = await Promise.race([
      evalFormula("1 / 0", {}).then((x) => JSON.stringify(x)),
      new Promise((resolve) => setTimeout(() => resolve("TIMEOUT"), 3000)),
    ]);
    console.log("PROBE-RESULT", r);
    expect(r).not.toBe("TIMEOUT");
  });
});