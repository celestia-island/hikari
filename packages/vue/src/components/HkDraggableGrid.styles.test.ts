import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Sheet contract for the locked-cell ink of the grid (DOM twin:
 * HkDraggableGrid in the same folder).
 *
 * A locked cell keeps the lock SEMANTICS (no drag start, no grab cursor, no
 * hover border lift) but never the greyed look: the user circled the dimmed
 * locked cells/rows in chest's edit-workspace dialog — "all cards like this
 * should not be greyed out". The veil was an `opacity: 0.65` declaration on
 * the [data-locked] state; `cursor: default` and the hover override stay.
 *
 * Assertions run on the COMPILED sheet, not the source text, so a
 * declaration cannot hide behind SCSS nesting, and comments are stripped
 * first so a commented-out guard cannot keep a hollow test green.
 */
const componentDir = resolve(dirname(fileURLToPath(import.meta.url)));

function gridCss(): string {
  const file = resolve(componentDir, "HkDraggableGrid.scss");
  return compile(file, { style: "expanded", loadPaths: [componentDir] }).css.replace(
    /\/\*[\s\S]*?\*\//g,
    "",
  );
}

function ruleBody(css: string, selector: string): string | null {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = css.match(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`));
  return m ? (m[1] ?? null) : null;
}

/** Every rule whose SELECTOR names the locked state, as { selector, body }.
 *
 *  The selector is the rule's own text BEFORE the first `{`, so the scan
 *  covers every spelling the compiler can emit — `[data-locked]`,
 *  `[data-locked=true]` (sass expanded output drops the attribute quotes),
 *  a suffixed variant like `[data-locked]:hover`, and an ancestor
 *  combination such as `.hk-draggable-list[data-all-locked]
 *  .hk-draggable-list-item`. A lookup keyed on ONE literal spelling — or a
 *  `ruleBody` call free to fall back to "" when nothing matches — is blind
 *  to all the others: exactly how an earlier version of the list/grid pins
 *  stayed green while the sheet dimmed the locked state (review rv2022-mut,
 *  M6/M7/M14).
 *
 *  MATCHING IS CASE-INSENSITIVE, and every body is lowercased before it is
 *  compared — because CSS and HTML are: an attribute NAME (`[DATA-LOCKED]`)
 *  and a property name (`OPACITY: 0.65`) both take effect in the browser
 *  whatever their case, and sass passes the author's case straight through
 *  to the compiled sheet. A case-sensitive scan would therefore sit green
 *  over a genuinely dimmed row (review rv2022d-mut, B3/B7).
 *
 *  `data-dragging` is deliberately NOT matched: the press cue of a live
 *  drag is allowed to dim.
 */
function lockedRules(css: string): { selector: string; body: string }[] {
  const rules: { selector: string; body: string }[] = [];
  for (const m of css.matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
    const selector = (m[1] ?? "").trim();
    if (!/data-(?:all-)?locked/i.test(selector)) continue;
    rules.push({ selector, body: m[2] ?? "" });
  }
  return rules;
}

/** The cell's own locked state, in either compiled value spelling — and in
 *  any case, since an attribute NAME (`[DATA-LOCKED]`) matches in the browser
 *  exactly like the house lowercase one (review rv2022d-mut, B3). */
const LOCKED_CELL = /\.hk-draggable-grid-cell\[data-locked(?:=[^\]]*)?\]$/i;
/** The locked cell's hover override (the no-affordance pin), same case rule. */
const LOCKED_CELL_HOVER = /\.hk-draggable-grid-cell\[data-locked(?:=[^\]]*)?\]:hover$/i;

describe("HkDraggableGrid locked-cell ink sheet", () => {
  const css = gridCss();

  it("compiles", () => {
    expect(css.length).toBeGreaterThan(0);
    // Sanity anchors so a renamed file cannot hollow these guards.
    expect(css).toContain(".hk-draggable-grid-cell");
    expect(css).toContain(".hk-draggable-grid-handle");
  });

  // Why this cannot hold by itself: the base rule alone would still pass if
  // someone re-added an opacity declaration to the locked state, and a
  // renamed cell class would silently drop every locked rule below — so the
  // base cell rule is the positive control that keeps the negative honest.
  // The sweep is per RULE, not per literal selector, so the value spelling
  // of the attribute and ancestor combinations cannot smuggle a dim back.
  // MUT:locked-cell-dim-restored (opacity: 0.65 under [data-locked])
  it("never dims a locked cell — and keeps the base cell rule it hangs off", () => {
    const base = ruleBody(css, ".hk-draggable-grid-cell");
    expect(base, "the base cell rule must exist").not.toBeNull();
    expect(base).toContain("display: flex");

    const locked = lockedRules(css);
    // Non-vacuity: the sheet DOES key rules on the locked marker, so an
    // empty sweep means the scan broke (renamed class, changed compiler
    // output), not that the sheet is clean. The check reuses the SAME
    // selector patterns the two positive pins below filter on, so it accepts
    // every legal spelling — `[data-locked]`, the house `&[data-locked="true"]`
    // (which compiles to `[data-locked=true]`), and any case. A literal
    // `includes("[data-locked]")` here would red on a perfectly valid sheet
    // while every other case stayed green (review rv2022d-seam, S2-1).
    expect(
      locked.some(
        (rule) => LOCKED_CELL.test(rule.selector) || LOCKED_CELL_HOVER.test(rule.selector),
      ),
      "the sweep must see the cell's own locked-state rule",
    ).toBe(true);

    for (const rule of locked) {
      // Lowercased: CSS property names are case-insensitive too (B7).
      expect(
        rule.body.toLowerCase(),
        `locked-state rule ${rule.selector} must not dim`,
      ).not.toContain("opacity");
    }
  });

  // The lock is a behaviour state, not just a colour: dropping `opacity`
  // must not be done by deleting the whole [data-locked] block, which would
  // also hand locked cells the grab cursor of a draggable cell. The filter
  // tolerates the compiled value spellings (`[data-locked]`,
  // `[data-locked=true]`) and pins the cell's OWN state, not a descendant.
  // MUT:locked-cell-cursor-dropped (deleting `cursor: default`)
  it("keeps the locked cell non-draggable: cursor: default stays", () => {
    const locked = lockedRules(css).filter((rule) => LOCKED_CELL.test(rule.selector));
    expect(locked.length, "the cell [data-locked] rule must still exist").toBeGreaterThan(0);
    for (const rule of locked) {
      // Lowercased (B7): `CURSOR: default` would neutralize the cell's own
      // override just as well as the lowercase spelling, so the pin must
      // compare case-insensitively.
      expect(
        rule.body.toLowerCase(),
        `locked-state rule ${rule.selector} must not advertise a drag`,
      ).toContain("cursor: default");
    }
  });

  // ...and it must not get the hover border lift of a draggable cell either:
  // the locked block out-specifies the base `:hover`, so deleting that
  // override passes both checks above while quietly making a locked cell
  // look hoverable again. That is why the override is pinned on its own.
  // MUT:locked-cell-hover-lift-dropped (deleting the [data-locked]:hover block)
  it("keeps the locked cell's hover border override", () => {
    const hover = lockedRules(css).filter((rule) => LOCKED_CELL_HOVER.test(rule.selector));
    expect(hover.length, "the cell [data-locked]:hover override must exist").toBeGreaterThan(0);
    for (const rule of hover) {
      // Lowercased for the same reason: `BORDER-COLOR` is the same
      // declaration to the cascade, so the pin must read it the same way.
      expect(
        rule.body.toLowerCase(),
        `locked-state rule ${rule.selector} must pin the row border`,
      ).toContain("border-color");
    }
  });
});
