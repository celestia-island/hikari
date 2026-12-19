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
 * MUT: locked-row-dim-restored — re-adding an `opacity` declaration under
 * [data-locked] reds the dim pin (the veil this sheet forbids).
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
 *  EVERY COMPARISON IS CASE-INSENSITIVE because CSS and HTML are: an
 *  attribute NAME (`[DATA-LOCKED]`) and a property name (`OPACITY: 0.65`)
 *  both take effect in the browser whatever their case, and sass passes the
 *  author's case straight through to the compiled sheet. A case-sensitive
 *  scan would therefore sit green over a genuinely dimmed row (review
 *  rv2022d-mut, B3/B7). Bodies are compared as DECLARATIONS by `dims` below,
 *  not by substring (review f22-adv).
 *
 *  `data-dragging` is deliberately NOT matched: the press cue of a live
 *  drag is allowed to dim.
 *
 *  A `data-locked` occurrence inside an odd number of `:not(...)` frames
 *  names the UNLOCKED state (`.hk-draggable-grid-cell:not([data-locked])`),
 *  so it is not collected; `namesLocked` counts balanced `:not(...)` frames
 *  and keeps only affirmative occurrences (review f22-adv).
 */
function namesLocked(selector: string): boolean {
  // Quoted attribute VALUES are text, not structure: a `:not(` or a marker
  // inside quotes must not flip the negation parity or collect a rule, and
  // the marker is matched in attribute-NAME position only (`[data-locked…`,
  // with a name boundary so `data-locked-by` does not count). Sass drops the
  // quotes of identifier-like values, so `[data-x="data-locked"]` arrives as
  // `[data-x=data-locked]` — anchored matching keeps that a value, not a name
  // (review i2022-adv S3).
  // MUT: marker-name-boundary — `[data-locked-by]` is not collected (green)
  // while a real marker still is (red).
  const bare = selector.replace(/"[^"]*"|'[^']*'/g, "");
  const frames: boolean[] = [];
  let negated = 0;
  for (const tok of bare.matchAll(/:not\(|[()]|\[\s*data-(?:all-)?locked(?![\w-])/gi)) {
    const text = tok[0].toLowerCase();
    if (text === ":not(") {
      frames.push(true);
      negated += 1;
    } else if (text === "(") {
      frames.push(false);
    } else if (text === ")") {
      if (frames.pop() === true) negated -= 1;
    } else if (negated % 2 === 0) {
      return true;
    }
  }
  return false;
}

function lockedRules(css: string): { selector: string; body: string }[] {
  const rules: { selector: string; body: string }[] = [];
  for (const m of css.matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
    const selector = (m[1] ?? "").trim();
    if (!namesLocked(selector)) continue;
    rules.push({ selector, body: m[2] ?? "" });
  }
  return rules;
}

/** Whether a compiled rule body declares a DIMMING `opacity`.
 *
 *  Declarations, not substrings: `transition: opacity 150ms ease` names the
 *  property without dimming anything, so a `body.includes("opacity")`
 *  search rejected it wrongly. The value matters too — `opacity: 1` (or
 *  `1.0`, or `100%`) is the most literal full-ink reset a sheet can write,
 *  and CSS clamps anything at or above full opacity to opaque, so only a
 *  value that does NOT provably render fully opaque counts as dim (a
 *  `var(...)` / `calc(...)` value included: unprovable is not safe; when the
 *  compiler folds such an expression to a literal, the folded literal is the
 *  value judged here). (review f22-adv, i2022-adv S3)
 *  MUT: opacity-value-unprovable — `opacity: 0.999` / `var(...)` reds the pin;
 *  `opacity: 1` and a folded `calc(1)` stay green. */
function dims(body: string): boolean {
  for (const m of body.matchAll(/(?:^|;)\s*opacity\s*:\s*([^;]*)/gi)) {
    const raw = (m[1] ?? "").replace(/!important\s*$/i, "").trim();
    const full = raw.endsWith("%") ? Number.parseFloat(raw) >= 100 : Number.parseFloat(raw) >= 1;
    if (!full) return true;
  }
  return false;
}

/** Every value of `prop` declared in a compiled rule body, lowercased.
 *
 *  Declaration-shaped (`(?:^|;)` + property + `:`), so `border` here does not
 *  match `border-color`, and a trailing `!important` is not part of the value.
 *  Used for the cascade pins: matching the FIRST declaration alone leaves a
 *  later same-specificity rule free to override it (review i2022-adv).
 *  MUT: hover-border-shorthand — a later `[data-locked]:hover { border: … }`
 *  reds the hover pin. */
function propValues(body: string, prop: string): string[] {
  const values: string[] = [];
  for (const m of body.matchAll(new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]*)`, "gi"))) {
    values.push((m[1] ?? "").replace(/!important\s*$/i, "").trim().toLowerCase());
  }
  return values;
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
    // Non-vacuity: the sheet DOES key a rule on the cell's own locked state
    // (non-hover), so an empty sweep means the scan broke (renamed class,
    // changed compiler output), not that the sheet is clean. The pattern is
    // the same legal-spelling one the positive pins below use —
    // `[data-locked]`, the house `&[data-locked="true"]` (compiles to
    // `[data-locked=true]`), and any case (review rv2022d-seam, S2-1).
    expect(
      locked.some((rule) => LOCKED_CELL.test(rule.selector)),
      "the sweep must see the cell's own locked-state rule",
    ).toBe(true);

    for (const rule of locked) {
      expect(
        dims(rule.body),
        `locked-state rule ${rule.selector} must not dim: an opacity declaration must stay fully opaque (1 or 100%)`,
      ).toBe(false);
    }
  });

  // The lock is a behaviour state, not just a colour: dropping `opacity`
  // must not be done by deleting the whole [data-locked] block, which would
  // also hand locked cells the grab cursor of a draggable cell. The first
  // check is an EXISTENCE pin (`some`), so a legitimate supplemental rule on
  // the same selector — e.g. a reduced-motion media rule setting only
  // `transition: none` — need not repeat `cursor: default`. The loop closes
  // the cascade hole existence alone leaves: a LATER same-specificity rule
  // with `cursor: grab` wins while the first rule still holds the pinned
  // declaration, so every `cursor` declaration on a matched rule must be
  // `default` (review i2022-adv).
  // MUT:locked-cell-cursor-dropped (deleting `cursor: default`)
  it("keeps the locked cell non-draggable: cursor: default stays", () => {
    const locked = lockedRules(css).filter((rule) => LOCKED_CELL.test(rule.selector));
    expect(
      locked.some((rule) => propValues(rule.body, "cursor").includes("default")),
      "a cell [data-locked] rule must keep cursor: default",
    ).toBe(true);
    for (const rule of locked) {
      for (const value of propValues(rule.body, "cursor")) {
        expect(
          value,
          `locked-state rule ${rule.selector} must not advertise a drag`,
        ).toBe("default");
      }
    }
  });

  // ...and it must not get the hover border lift of a draggable cell either:
  // the locked block out-specifies the base `:hover`, so deleting that
  // override passes both checks above while quietly making a locked cell
  // look hoverable again. Existence alone is not enough for the same cascade
  // reason as the cursor pin: a later `[data-locked]:hover` rule can re-open
  // the lift with either the `border` shorthand or another `border-color`.
  // So every matched hover rule must agree with the pinned border-color value
  // and must not use the `border` shorthand (review i2022-adv).
  // MUT:locked-cell-hover-lift-dropped (deleting the [data-locked]:hover block)
  it("keeps the locked cell's hover border override", () => {
    const hover = lockedRules(css).filter((rule) => LOCKED_CELL_HOVER.test(rule.selector));
    const colors = hover.flatMap((rule) => propValues(rule.body, "border-color"));
    expect(
      colors.length,
      "a cell [data-locked]:hover rule must keep its border-color override",
    ).toBeGreaterThan(0);
    const pinned = colors[0] ?? "";
    expect(pinned.length, "the border-color override must have a value").toBeGreaterThan(0);
    for (const rule of hover) {
      expect(
        propValues(rule.body, "border").length,
        `locked-state rule ${rule.selector} must not reset the border with the border shorthand`,
      ).toBe(0);
      for (const value of propValues(rule.body, "border-color")) {
        expect(
          value,
          `locked-state rule ${rule.selector} must keep the pinned border-color override`,
        ).toBe(pinned);
      }
    }
  });
});
