import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Compiled-stylesheet guard for the section captions. Vitest stubs CSS, so
 * the runtime suite can never catch a lost rule: this test compiles the
 * sheet directly and pins the two pieces the runtime pins cannot see.
 *
 * MUT:picker-group-css -- dropping either rule from HkHeaderPicker.scss
 * reds the matching assertion below (the runtime suite stays green).
 */

const here = resolve(dirname(fileURLToPath(import.meta.url)));

function compiled(): string {
  return compile(resolve(here, "HkHeaderPicker.scss"), {
    loadPaths: [here],
    style: "expanded",
  }).css;
}

describe("HkHeaderPicker section-caption stylesheet contract", () => {
  it("ships the caption band and its first-child top inset", () => {
    const css = compiled();
    expect(css, "the caption rule survives compilation").toContain(".hk-picker-group-heading {");
    // Match the DECLARATION BLOCK, not the selector name: Sass keeps
    // comment text, so a bare toContain() stays green on a commented-out
    // rule. The block must carry the actual spill above.
    expect(
      css,
      "the first caption in a list drops its stacked top inset",
    ).toMatch(/\.hk-picker-group-heading:first-child\s*\{[^}]*padding-block-start:\s*var\(--space-2,\s*2px\)/s);
  });

  it("lets a host retune the caption through the menu grammar's tokens", () => {
    // The band claims to RIDE the menu grammar's caption tokens, so every
    // hook it reads must be the token form — a hard-coded value would be
    // unreachable for a host that themes captions family-wide.
    const css = compiled();
    const rule = /\.hk-picker-group-heading \{[^}]*\}/s.exec(css)?.[0] ?? "";
    expect(rule, "the caption rule was found").not.toBe("");
    for (const hook of [
      "var(--hk-menu-section-label-pad-top",
      "var(--hk-menu-section-label-pad-x",
      "var(--hk-menu-section-label-font",
      "var(--hk-menu-section-label-weight",
      "var(--hk-menu-section-label-tracking",
      "var(--hk-menu-section-label-color",
    ]) {
      expect(rule, `the caption reads ${hook})`).toContain(hook);
    }
    // The tracking hook must keep its literal fallback: a host that sets
    // nothing still gets the family's 0.02em, and a token with no
    // fallback would collapse to the browser default on an old theme.
    expect(
      rule,
      "the tracking token keeps its 0.02em fallback",
    ).toContain("var(--hk-menu-section-label-tracking, 0.02em)");
  });
});
