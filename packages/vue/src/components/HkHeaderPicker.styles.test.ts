import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Compiled-stylesheet guard for the section captions. Vitest stubs CSS, so
 * the runtime suite can never catch a lost rule: this test compiles the
 * sheet directly and pins the pieces the runtime pins cannot see.
 *
 * The compile is COMPRESSED on purpose: comments are stripped before the
 * assertions run, so a commented-out rule cannot satisfy a regex (Sass
 * keeps comment text in the expanded output — the round-3 finding).
 *
 * MUT:picker-group-css -- dropping either rule from HkHeaderPicker.scss
 * (or literalising the tracking fallback) reds the matching assertion
 * below while the runtime suite stays green.
 */

const here = resolve(dirname(fileURLToPath(import.meta.url)));

function compiled(): string {
  return compile(resolve(here, "HkHeaderPicker.scss"), {
    loadPaths: [here],
    style: "compressed",
  }).css;
}

describe("HkHeaderPicker section-caption stylesheet contract", () => {
  it("ships the caption band and its first-run top inset", () => {
    const css = compiled();
    expect(css, "the caption rule survives compilation").toContain(".hk-picker-group-heading{");
    // The first-run inset: a run that OPENS the list drops the stacked top
    // inset on its caption. Matched on the DECLARATION BLOCK rather than
    // the selector name alone (a comment carrying the selector would
    // otherwise satisfy a bare toContain).
    expect(
      css,
      "a run that opens the list drops its caption's stacked top inset",
    ).toMatch(/\.hk-picker-group-run:first-child>\.hk-picker-group-heading\{[^}]*padding-block-start:\s*var\(--space-2,\s*2px\)/);
  });

  it("lets a host retune the caption through the menu grammar's tokens", () => {
    // The band claims to RIDE the menu grammar's caption tokens, so every
    // hook it reads must be the token form — a hard-coded value would be
    // unreachable for a host that themes captions family-wide.
    const css = compiled();
    const rule = /\.hk-picker-group-heading\{[^}]*\}/.exec(css)?.[0] ?? "";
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
    // The tracking hook is an UNSET override hook with a fallback: a host
    // that sets nothing still gets the family's 0.02em, and a token with
    // no fallback would collapse to the browser default on an old theme.
    expect(
      rule,
      "the tracking hook keeps its 0.02em fallback",
    ).toContain("var(--hk-menu-section-label-tracking, 0.02em)");
  });
});
