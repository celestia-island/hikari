import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Geometry pin for the page-header `titleExtra` row (user report
 * 2026-12-21: the 24px icon button in `titleExtra` reads off-centre
 * against the title text, "仍偏上").
 *
 * THE FACT THIS PINS. The `h1` is a flex row, so it centres every item on
 * one axis — but what lands on that axis is each item's BOX. For a chip or
 * a button that box is the thing the eye reads, so leaving it alone keeps
 * them stable. The title text is different: its box is a LINE BOX, and a
 * line box is not centred on its ink — its baseline sits at
 * `(line-height − ascent − descent) / 2 + ascent` below the line box top,
 * which leaves the cap band off the row centre by
 * `(ascent − descent) / 2 − cap / 2`. That offset is a property of the
 * FONT, so it changes with the platform stack, and it changes again when a
 * page sets its own line-height (chest's node dashboard sets
 * `line-height: 1` on exactly this row). Measured in headless Chrome over
 * three font stacks, the 24px button ran from 0.59px above to 2.03px below
 * the title's cap band before this fix — and moved with line-height on the
 * same stack. Both arms are re-runnable, and they are the two rows of this
 * claim:
 *
 * - drop the fix (probe --sheet, pristine sheet) → dy_cap −0.59 … +2.03px
 *   across the stacks, and it moves with line-height;
 * - keep the fix (probe, default sheet) → dy_cap +0.05 … +0.17px on every
 *   cell, identical for line-height 1.3 and 1.
 *
 * THE FIX THIS GUARDS. `text-box: trim-both cap alphabetic` on
 * `.hk-page-header-title-text` (under an engine guard) trims the line box
 * to [cap top, baseline]; the box the `h1` centres then IS the optical
 * band, for every font and every line-height. The trimmed box is also the
 * clip rect of the ellipsis container (`overflow: hidden`), so the padding
 * pair buys back the room the ink needs — descenders below, CJK ink above
 * the cap line — and `margin-block-start` restores the centring the padding
 * would otherwise shift, because flex centres the MARGIN box:
 *
 *     cap band on the row centre  <=>  margin-block-start + padding-block-start
 *                                      == padding-block-end (+ margin-block-end)
 *
 * The compensated margin box stays under the 24px icon step, so the row's
 * height still comes from the tallest item rather than from the title.
 *
 * Vitest stubs CSS, so a behavioural suite cannot see any of this; the
 * assertions read the COMPILED sheet, so a rule that fails to compile cannot
 * pass — MUT:phx-extractor renames the slot selector and reddens the positive
 * control below, which is the proof these readers still see the sheet. The
 * Rust crate compiles a byte-identical mirror of this sheet: the drift test
 * `packages/components/tests/vue_mirror_drift_tests.rs` catches one-sided
 * edits, and the mirror check below (MUT:phx-mirror) catches both sides
 * losing the guard at once.
 */

const here = dirname(fileURLToPath(import.meta.url));
const SHEET = resolve(here, "HkPageHeader.scss");
const MIRROR = resolve(here, "../../../components/src/styles/vue-mirror/components/HkPageHeader.scss");

const source = readFileSync(SHEET, "utf8");
const compiled = compile(SHEET, {
  silenceDeprecations: ["import", "global-builtin", "legacy-js-api"],
}).css;

/** Body of the first `@supports` block with exactly `preamble`, brace-matched. */
function supportsBody(sheetCss: string, preamble: string): string {
  const start = sheetCss.indexOf(preamble);
  expect(start, `${preamble} block present in the compiled sheet`).toBeGreaterThanOrEqual(0);
  let depth = 0;
  let open = -1;
  for (let at = start + preamble.length; at < sheetCss.length; at += 1) {
    const ch = sheetCss[at];
    if (ch === "{") {
      if (open < 0) open = at;
      depth += 1;
    } else if (ch === "}") {
      depth -= 1;
      if (depth === 0) return sheetCss.slice(open + 1, at);
    }
  }
  throw new Error(`unterminated @supports block for ${preamble}`);
}

/** The rule body whose prelude is exactly `selector`, from `sheetCss`. */
function ruleFor(sheetCss: string, selector: string): string {
  const start = sheetCss.indexOf(`${selector} {`);
  expect(start, `compiled rule for ${selector}`).toBeGreaterThanOrEqual(0);
  return sheetCss.slice(start, sheetCss.indexOf("}", start) + 1);
}

/** `0.28em` -> 0.28 (a unitless `0` is legal CSS and counts as zero). */
function emOf(body: string, prop: string): number {
  const found = new RegExp(`(?:^|[;{\\s])${prop}\\s*:\\s*(-?[\\d.]+)(em)?`).exec(body);
  expect(found, `${prop} declared in the rule`).not.toBeNull();
  const value = parseFloat(found![1]!);
  if (!found![2] && value !== 0) {
    throw new Error(`${prop} must be declared in em, got a unitless ${value}`);
  }
  return value;
}

/** Every declaration of a rule body as `[property, value]` (no nesting). */
function declarations(body: string): Array<[string, string]> {
  return body
    .slice(body.indexOf("{") + 1, body.lastIndexOf("}"))
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const at = part.indexOf(":");
      return [part.slice(0, at).trim().toLowerCase(), part.slice(at + 1).trim()] as [string, string];
    });
}

/** Every `@supports` block in a compiled sheet: prelude, body, and its span. */
function supportsBlocks(sheetCss: string): Array<{ prelude: string; body: string; start: number; end: number }> {
  const blocks: Array<{ prelude: string; body: string; start: number; end: number }> = [];
  const opener = /@supports[^{]*\{/g;
  let match: RegExpExecArray | null;
  while ((match = opener.exec(sheetCss)) !== null) {
    const prelude = match[0].slice(0, -1).trim();
    let depth = 1;
    let at = match.index + match[0].length;
    const start = at;
    for (; at < sheetCss.length && depth > 0; at += 1) {
      if (sheetCss[at] === "{") depth += 1;
      else if (sheetCss[at] === "}") depth -= 1;
    }
    blocks.push({ prelude, body: sheetCss.slice(start, at - 1), start: match.index, end: at });
  }
  return blocks;
}

const PREAMBLE = "@supports (text-box: trim-both cap alphabetic)";

describe("page-header titleExtra alignment (title text trimmed to the cap band)", () => {
  it("positive control: the extractor finds the known row anatomy", () => {
    // If this stops matching, ruleFor/supportsBody are broken — fix the
    // extractor, not the assertions below. MUT:phx-extractor renames the
    // slot selector and this control reddens.
    expect(ruleFor(compiled, ".hk-page-header-title")).toContain("align-items: center");
    expect(ruleFor(compiled, ".hk-page-header-title-extra")).toContain("align-items: center");
  });

  it("the title text is trimmed to [cap top, baseline] under the engine guard", () => {
    // MUT:phx-trim — deleting the rule, dropping the @supports guard, or
    // moving the trim onto another selector reddens here.
    const body = supportsBody(compiled, PREAMBLE);
    expect(body).toContain(".hk-page-header-title-text");
    const rule = ruleFor(body, ".hk-page-header-title-text");
    expect(rule).toContain("text-box: trim-both cap alphabetic");
    // The trim reaches a BLOCK container's line box. A flex container's
    // anonymous text block ignores it, so the component must keep the text
    // inside its own element — which is also what carries the ellipsis.
    expect(rule).not.toContain("display: flex");
  });

  it("the padding/margin pair keeps the trimmed cap band on the row centre", () => {
    // MUT:phx-comp — flex centres the MARGIN box, so the padding that buys
    // clip room must be paid back by the margin: mt + pt == pb + mb.
    const rule = ruleFor(supportsBody(compiled, PREAMBLE), ".hk-page-header-title-text");
    const pt = emOf(rule, "padding-block-start");
    const pb = emOf(rule, "padding-block-end");
    const mt = emOf(rule, "margin-block-start");
    const mb = /margin-block-end\s*:([^;]+);/.test(rule) ? emOf(rule, "margin-block-end") : 0;
    expect(mt + pt, "margin-block-start + padding-block-start == padding-block-end").toBeCloseTo(pb + mb, 6);
    // Clip room, measured in headless Chrome over Noto Sans CJK SC /
    // Liberation Sans / DejaVu Sans at 18px: descenders reach 0.235em below the
    // baseline; CJK ink 0.11em and precomposed accents 0.203em above the cap
    // line; STACKED accents (Vietnamese) 0.359em. The pair is therefore
    // asymmetric — a bigger top room than bottom, with the margin paying the
    // difference back — and the floors below are the measured break-evens, not
    // stylistic picks: shrinking the top back to 0.15em puts line-height 1.3
    // back into the clipping it started from.
    // MUT:phx-accent-room reverts the pair to 0.15/0.25/0.1 and MUT:phx-asym
    // swaps it for a symmetric 0.28/0.28; these floors are the sheet-side check
    // that reddens on both. The top floor is the ZERO-CLIP threshold for a
    // stacked accent (0.359em), not merely the break-even against the old
    // sheet — 0.28 clears the latter and clips the former.
    expect(pb, "bottom clip room covers a UI-font descender (0.235em)").toBeGreaterThanOrEqual(0.235);
    expect(pt, "top clip room covers a stacked accent (0.359em measured)").toBeGreaterThanOrEqual(0.36);
    expect(pt, "the tall side is the top one (stacked accents)").toBeGreaterThanOrEqual(pb);
    // The compensated margin box must stay under the 24px icon step at the
    // 18px title and the dense 16px one (24/18em), so the row's height still
    // comes from the tallest item, not from the title.
    const capEm = 0.75; // ~cap height of the UI stacks measured
    expect(pt + pb + mt + capEm).toBeLessThanOrEqual(24 / 18);
  });

  it("the title text keeps its ellipsis container", () => {
    // MUT:phx-ellipsis — the trim made this box the clip rect; dropping
    // overflow/text-overflow would take long titles' ellipsis away.
    const base = ruleFor(compiled, ".hk-page-header-title-text");
    expect(base).toContain("overflow: hidden");
    expect(base).toContain("text-overflow: ellipsis");
    expect(base).toContain("white-space: nowrap");
  });

  it("the text box is trimmed by ONE guarded @supports condition, and nothing else", () => {
    // MUT:phx-supports-extra — `@supports (text-box: …) or (color: red)` makes
    // the guard true in every engine and silently changes what ships, so the
    // prelude is compared EXACTLY, not by prefix.
    // MUT:phx-unguarded-trim — a second, unguarded `text-box` rule would ship
    // the trim to engines that cannot render it; the scan below looks at the
    // whole compiled sheet, not just at the guarded block.
    const blocks = supportsBlocks(compiled);
    const guarded = blocks.filter((block) => block.prelude.includes("text-box"));
    expect(guarded, "exactly one @supports block mentions text-box").toHaveLength(1);
    expect(guarded[0]!.prelude, "the guard is the single trim condition, verbatim").toBe(PREAMBLE);
    // Other @supports blocks may exist for unrelated reasons and must stay
    // legal; what may not exist is a SECOND block touching this mechanism.
    const others = blocks.filter((block) => block !== guarded[0]);
    expect(
      others.filter((block) => /text-box/.test(block.prelude + block.body)),
      "no other @supports block carries text-box",
    ).toEqual([]);
    // Every trim declaration in the sheet lives inside that block: nothing
    // before it, nothing after it (the prelude is removed with it — it spells
    // the property name too).
    const block = guarded[0]!;
    const outside = compiled.slice(0, block.start) + compiled.slice(block.end);
    expect(outside, "no text-box declaration outside the guarded block").not.toContain("text-box:");
    // The compensation is part of the same rule: it reads the trimmed box, so
    // it must not be hoisted into an unguarded rule of its own.
    const guardedRule = ruleFor(guarded[0]!.body, ".hk-page-header-title-text");
    for (const prop of ["padding-block-start", "padding-block-end", "margin-block-start"]) {
      expect(guardedRule, `${prop} rides inside the guard`).toContain(prop);
    }
    // Unrelated rules legitimately carry these names (`.hk-page-header-actions`
    // has its own padding-block-end nudge), so the check is per-rule on the
    // element under test, not a substring scan of the whole sheet.
    const otherTitleRules = [...outside.matchAll(/\.hk-page-header-title-text\s*\{[^}]*\}/g)].map((m) => m[0]);
    for (const rule of otherTitleRules) {
      for (const prop of ["text-box", "padding-block-start", "padding-block-end", "margin-block-start"]) {
        expect(rule, `${prop} must not live in an unguarded title-text rule`).not.toContain(`${prop}:`);
      }
    }
  });

  it("titleExtra items are NOT nudged: the slot's declaration set is pinned", () => {
    // MUT:phx-chip-nudge — the rejected design. Moving the slot itself would
    // shift every status badge and mono id in the family, and no single offset
    // can cancel a font-dependent one (measured −0.59 … +2.03px across the
    // stacks). The title is the side that moves, so the slot is pinned by an
    // ALLOW-LIST of declarations rather than by a deny-list of six property
    // names: `position: relative; top: -0.5px` is a vertical displacement the
    // name list never saw, and any new property now reddens by default.
    const extra = ruleFor(compiled, ".hk-page-header-title-extra");
    const ALLOWED = new Set(["display", "align-items", "gap", "font-size", "font-weight", "min-width"]);
    const found = declarations(extra).map(([prop]) => prop);
    expect(found.length, "the slot rule declares something").toBeGreaterThan(0);
    expect(found.filter((prop) => !ALLOWED.has(prop)), "only layout-neutral declarations on the slot").toEqual([]);
    // A relative-positioned slot is the shape the deny-list missed; name it so
    // the failure reads clearly when someone reaches for it.
    expect(extra).not.toMatch(/position\s*:/);
  });

  it("the vendored Rust mirror carries the same guard", () => {
    // The drift test compares the two copies byte-for-byte, so a one-sided
    // edit reddens there; this pins the both-sides-deleted case, where the
    // drift test stays green. MUT:phx-mirror deletes the guard from both
    // copies and reddens exactly this expectation.
    expect(readFileSync(MIRROR, "utf8")).toContain(PREAMBLE);
    expect(readFileSync(MIRROR, "utf8")).toContain("text-box: trim-both cap alphabetic");
  });
});
