import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";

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

function compiledMenuItem(): string {
  return compile(resolve(here, "_menu-item.scss"), {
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

  it("aligns the picker caption with its option rows (12px desktop inset)", () => {
    // Field report (2026-12): the group captions 「用户组记忆」「工作区记忆」
    // sat 13px left of the option labels 「aporia-knowledge 本机」. The
    // caption inherited the generic menu-section caption's 6px fallback,
    // but HkHeaderPicker rows have no leading icon column for that hang to
    // align against. Its fallback must be the option row grammar's own
    // --hk-menu-item-pad-x (12px desktop) instead.
    const css = compiled();
    const rule = /\.hk-picker-group-heading\{[^}]*\}/.exec(css)?.[0] ?? "";
    expect(rule, "the caption rule was found").not.toBe("");
    expect(rule, "the caption's inline fallback matches the option rows' 12px pad-x").toMatch(
      /padding-inline:\s*var\(--hk-menu-section-label-pad-x,\s*var\(--space-12,\s*12px\)\)/,
    );
    // The option row's own pad-x comes from the unified row grammar.
    const grammar = readFileSync(resolve(here, "_menu-item.scss"), "utf-8");
    const itemTokens =
      /@mixin item-tokens \{([\s\S]*?)\n\}/.exec(grammar)?.[1] ?? "";
    expect(itemTokens, "the option rows keep their desktop pad-x").toContain(
      "--hk-menu-item-pad-x: 12px;",
    );
    const itemSheetTokens =
      /@mixin item-sheet-tokens \{([\s\S]*?)\n\}/.exec(grammar)?.[1] ?? "";
    expect(itemSheetTokens, "the sheet option rows widen to 16px").toContain(
      "--hk-menu-item-pad-x: 16px;",
    );
    // Row geometry: 8px popout inset + 1px reserved row border + 12px
    // pad-x = 21px. Caption geometry: 8px + 12px = 20px — the reserved
    // transparent row border is the documented 1px tolerance (same as the
    // sheet title's 32px inset vs 33px row text).
  });

  it("widens the picker caption with the sheet rows instead of keeping the generic 8px hang", () => {
    // Both sheet contexts that widen .hk-select-option rows must give the
    // picker caption the matching --space-16 inset: the sheet list pads
    // rows by 16px and the option row pads-x by 16px (32px text edge,
    // matching the sheet title inset); the panel list and the narrow
    // modal band are registered in _menu-item.scss.
    const css = compiledMenuItem();
    const blocks = css.match(/\.hk-picker-group-heading\{[^}]*\}/g) ?? [];
    expect(blocks.length, "both picker caption sheet contexts are registered").toBe(2);
    for (const block of blocks) {
      expect(
        block,
        "the picker caption swaps its inline inset to the 16px sheet option pad-x",
      ).toMatch(/--hk-menu-section-label-pad-x:\s*var\(--space-16,\s*16px\)/);
      expect(block, "the caption still inherits its sheet type scale").toContain(
        "--hk-menu-section-label-font: var(--text-xs, 0.75rem)",
      );
    }
    // Scoped forms, not a bare unconditional override.
    expect(css).toMatch(
      /\.hk-select-sheet-panel \.hk-picker-group-heading[^{}]*\{[^}]*--hk-menu-section-label-pad-x:\s*var\(--space-16,\s*16px\)/,
    );
    expect(css).toMatch(
      /\.hk-modal-content \.hk-picker-group-heading[^{}]*\{[^}]*--hk-menu-section-label-pad-x:\s*var\(--space-16,\s*16px\)/,
    );
    // Generic caption adopters keep the grammar's 8px sheet hang — this
    // change is scoped to the icon-less picker rows.
    expect(css).toMatch(
      /\.hk-select-sheet-panel \.hk-menu-section-label[^{}]*\{[^}]*--hk-menu-section-label-pad-x:\s*var\(--space-8,\s*8px\)/,
    );
  });
});
