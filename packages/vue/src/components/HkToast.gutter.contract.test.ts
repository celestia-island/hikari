import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

/**
 * Source contract: the toast stacks are floating layers too, so their
 * screen-edge inset rides the same shared --viewport-gutter token as the
 * anchored popups (16px desktop / 8px mobile, hikari #501). Pinned here
 * so a refactor cannot quietly re-hardcode a pixel value or drift the
 * fallback away from the token's declared desktop magnitude.
 *
 * The WIDTH half of that same gutter (2026-12-23 user report: a long error
 * toast ran flush to the OPPOSITE screen edge — the left one in LTR —
 * while the anchored side kept its gutter). Both stacks anchor at
 * inset-inline-end (right in LTR, left in RTL), so a max-width of 24rem
 * alone only bounds the stack when the viewport is wide enough to hold
 * 24rem PLUS the anchored gutter — on a narrow viewport the opposite edge
 * lands at 0. The width cap must therefore be the smaller of the reading
 * width and the space between BOTH gutters. The percentage form is
 * deliberate: these are position:fixed elements, so `100%` resolves
 * against the initial containing block and EXCLUDES a classic scrollbar,
 * while `100vw` includes it and would overflow the opposite edge by the
 * scrollbar's width on a narrow desktop window; HkModal's inline width
 * clamp is the house precedent for the `calc(100% - 2 * gutter)` form.
 *
 * happy-dom has no layout engine, so the widths are asserted here as
 * source text (the same technique as HkSelectPanel.popoutwidth.test.ts).
 *
 * MUT:gutter-clamp — deleting the clamp from either sheet reddens this file
 * (mut lane R1 MUT-1/MUT-2a/MUT-2b; re-proven on the 100% form in the R2
 * delta review, which also confirmed a later 100vw override stays a known
 * source-text residual).
 */

const here = dirname(fileURLToPath(import.meta.url));

describe("toast container viewport gutter contract", () => {
  for (const sheet of ["HkToast.scss", "HkBlockingToast.scss"]) {
    it(`${sheet} pins the container inset to the shared gutter token`, () => {
      const css = readFileSync(join(here, sheet), "utf-8");
      // EVERY inset-inline-end declaration in the sheet must be the
      // gutter var — no re-hardcoded pixel sibling may creep in.
      const decls = css.match(/inset-inline-end:[^;]+;/g) ?? [];
      expect(decls).toEqual(["inset-inline-end: var(--viewport-gutter, 16px);"]);
    });
  }
});

const toastScss = readFileSync(join(here, "HkToast.scss"), "utf-8");
const blockingScss = readFileSync(join(here, "HkBlockingToast.scss"), "utf-8");

const CLAMP = "max-width: min(24rem, calc(100% - 2 * var(--viewport-gutter, 16px)));";

function blockOf(scss: string, selector: string): string {
  const escaped = selector.replace(/\./g, "\\.");
  return scss.match(new RegExp(`${escaped}\\s*\\{[\\s\\S]*?\\n\\}`))?.[0] ?? "";
}

describe("toast stack symmetric viewport gutter", () => {
  it("does not cap the toast stack at 24rem alone (flush to the opposite edge)", () => {
    const block = blockOf(toastScss, ".hk-toast-container");
    expect(block, "the toast container block must exist").not.toBe("");
    expect(block).not.toContain("max-width: 24rem;");
  });

  it("clamps the toast stack to the space between both viewport gutters", () => {
    const block = blockOf(toastScss, ".hk-toast-container");
    expect(block).toContain(CLAMP);
  });

  it("keeps the blocking stack on the same symmetric clamp", () => {
    const block = blockOf(blockingScss, ".hk-blocking-toast-container");
    expect(block, "the blocking toast container block must exist").not.toBe("");
    expect(block).not.toContain("max-width: 24rem;");
    expect(block).toContain(CLAMP);
  });
});
