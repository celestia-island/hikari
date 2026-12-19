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
  return m ? m[1]! : null;
}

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
  // MUT:locked-cell-dim-restored (opacity: 0.65 back under [data-locked])
  it("never dims a locked cell — and keeps the base cell rule it hangs off", () => {
    const base = ruleBody(css, ".hk-draggable-grid-cell");
    expect(base, "the base cell rule must exist").not.toBeNull();
    expect(base).toContain("display: flex");

    const locked = ruleBody(css, ".hk-draggable-grid-cell[data-locked]");
    expect(locked ?? "").not.toContain("opacity");

    // Every variant of the locked selector (suffixed states included) is
    // checked too: a dim tucked into a sibling rule would otherwise pass.
    const lockedRules = css.match(/\.hk-draggable-grid-cell\[data-locked\][^{]*\{[^}]*\}/g) ?? [];
    for (const rule of lockedRules) {
      expect(rule, "a locked cell must never dim").not.toContain("opacity");
    }
  });

  // The lock is a behaviour state, not just a colour: dropping `opacity`
  // must not be done by deleting the whole [data-locked] block, which would
  // also hand locked cells the grab cursor and the hover border lift of a
  // draggable cell.
  // MUT:locked-cell-cursor-dropped (deleting `cursor: default`)
  it("keeps the locked cell non-draggable: cursor: default stays", () => {
    const locked = ruleBody(css, ".hk-draggable-grid-cell[data-locked]");
    expect(locked, "the [data-locked] rule must still exist").not.toBeNull();
    expect(locked).toContain("cursor: default");
  });
});
