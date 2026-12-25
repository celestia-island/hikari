import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Compiled-stylesheet guard for the empty-state description's multiline
 * contract.
 *
 * Vitest stubs CSS, so nothing in the runtime suite can see a lost
 * `white-space` declaration: the family copy standard authors a dash
 * clause join as a `\n` line break (chest catalogCopyStandard,
 * 2026-09-30), and without `pre-line` on `.hk-empty-desc` that join
 * collapses into a space — "sentence\nclause" renders as a run-on. The
 * alert body carries the same rule for the same reason (HkAlert
 * `.hk-alert-text`); this pins the empty-state face.
 *
 * MUT: dropping `white-space: pre-line` from `.hk-empty-desc` reddens the
 * description case (2026-12-07: measured red, restored green).
 * MUT: moving the declaration onto `.hk-empty-title` reddens both cases —
 * the description would lose it and the title (chrome, not copy) would
 * gain it.
 *
 * The overlay fit's geometry is pinned on the same compiled sheet (nothing
 * in the runtime suite can see it either): `fit="overlay"` makes the state
 * element an inset-spanned pointer-transparent layer against the nearest
 * positioned ancestor (the shell centers sub-pages' empty states without a
 * page-owned wrapper, user direction 2026-12-26), and lifts the card
 * subtree back to `pointer-events: auto` — chest R3 2026-11-03 measured a
 * primary Configure button going dead without the lift.
 * MUT: dropping any of the three overlay declarations (position, inset,
 * pointer-events) reddens the overlay case; dropping the `> *` lift reddens
 * the lift case.
 */

const componentDir = resolve(dirname(fileURLToPath(import.meta.url)));
const css = compile(resolve(componentDir, "HkEmptyState.scss")).css;
const flat = css.replace(/\n/g, " ");

/** Body of the first rule whose selector equals `selector` exactly, with
 *  comments removed: a commented-out declaration is NOT a declaration.
 *  MUT: a commented-out `white-space: pre-line` inside the rule body
 *  satisfied the raw-text form of this guard (2026-12-07 review C1); the
 *  comment-strip closes it — measured red on the commented shape, green on
 *  restore. */
function ruleBody(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = flat.match(new RegExp(`(?:^|\\n| )${escaped}\\s*\\{([^}]*)\\}`));
  expect(match, `rule ${selector} must exist in the compiled sheet`).toBeTruthy();
  return match![1].replace(/\/\*[\s\S]*?\*\//g, " ");
}

/** The LAST `white-space` declaration in the body, or null when the rule
 *  carries none.
 *  MUT: a `white-space: normal` appended after the declaration satisfied a
 *  first-match matcher (2026-12-07 review F); last-declaration matching
 *  closes it — measured red on the override shape, green on restore. */
function lastWhitespace(body: string): string | null {
  const hits = [...body.matchAll(/white-space\s*:\s*([^;]+);/g)];
  return hits.length ? hits[hits.length - 1][1].trim() : null;
}

/** Body of the first `selector` rule inside the `@media (max-width: 767px)`
 *  block, comments removed: the phone lane's overrides live there. */
function phoneRuleBody(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = flat.match(
    new RegExp(
      `@media \\(max-width: 767px\\)\\s*\\{\\s*${escaped}\\s*\\{([^}]*)\\}`,
    ),
  );
  expect(match, `rule ${selector} must exist in the compiled phone block`).toBeTruthy();
  return match![1].replace(/\/\*[\s\S]*?\*\//g, " ");
}

describe("HkEmptyState stylesheet contract (compiled)", () => {
  it("the matcher reads the LAST white-space declaration, not the first", () => {
    // Control on the matcher itself (2026-12-07 review M6: flipping
    // `hits[...]` to the first match passed every rule-level case, so a
    // matcher regression would silently re-open the override hole the
    // guard exists to close).
    expect(lastWhitespace("color: red; white-space: pre-line; white-space: normal;")).toBe(
      "normal",
    );
    expect(lastWhitespace("color: red;")).toBeNull();
    expect(lastWhitespace("")).toBeNull();
  });

  it("the empty-state description preserves authored newlines", () => {
    expect(lastWhitespace(ruleBody(".hk-empty-desc"))).toBe("pre-line");
  });

  it("the title stays chrome (no pre-line on the heading)", () => {
    expect(lastWhitespace(ruleBody(".hk-empty-title"))).toBeNull();
  });

  it("the overlay fit is an inset-spanned pointer-transparent layer", () => {
    const body = ruleBody(".hk-empty-state--overlay");
    expect(body).toContain("position: absolute");
    expect(body).toContain("inset: 0");
    expect(body).toContain("pointer-events: none");
    // Bounded card, centered by auto margins (the overlay IS the card): the
    // page variant's own cap so `boxed` + `overlay` never paints full-bleed.
    // MUT:overlay-unbounded — dropping the auto margins or the phone width
    // reddens this (the desktop cap has its own pin below).
    expect(body).toContain("margin: auto");
    expect(body).toContain("max-height: 100%");
    // A narrow positioned ancestor must still contain the card.
    expect(body).toContain("max-width: 100%");
    // Bounded like the page variant: phones get the full width minus the 12px
    // content gutter (chest's measured phone contract), desktop the cap.
    expect(body).toContain("width: calc(100% - 2 * var(--space-12, 0.75rem))");
  });

  it("carries NO wrapper-metric gutter on the bounded card", () => {
    // Chest's `max(24px, 50% - 28rem)` lived on its full-bleed WRAPPER; on a
    // card capped at 35rem a percentage padding resolves against the page
    // root and leaves the card no content width (seam lane, 2026-12-26).
    // MUT:overlay-gutter-on-card
    expect(ruleBody(".hk-empty-state--overlay")).not.toMatch(/padding/);
    expect(flat).not.toMatch(/@media \(max-width: 767px\)\s*\{\s*\.hk-empty-state--overlay/);
  });

  it("takes the page variant's desktop cap at the same breakpoint", () => {
    // MUT:overlay-desktop-cap-dropped — the page cap is desktop-only (48rem);
    // the overlay mirrors it so a phone card reaches the 12px line and a
    // desktop card stays a card.
    const match = flat.match(/@media \(min-width: 48rem\)\s*\{\s*\.hk-empty-state--overlay\s*\{([^}]*)\}/);
    expect(match, "the overlay carries a 48rem block").toBeTruthy();
    expect(match![1]).toContain("width: clamp(20rem, 30vw, 35rem)");
  });

  it("centers on both axes — the base rule's centering, never overridden per fit", () => {
    // The PR's whole point is the free centering; the flex centering lives
    // in the BASE rule and the overlay body must add no alignment of its
    // own. MUT:overlay-centering-dropped — moving the overlay to
    // flex-start (either axis), or de-centering the base rule, reddens this.
    const base = ruleBody(".hk-empty-state");
    expect(base).toContain("display: flex");
    expect(base).toContain("align-items: center");
    expect(base).toContain("justify-content: center");
    const body = ruleBody(".hk-empty-state--overlay");
    expect(body).not.toMatch(/align-items|justify-content/);
  });

  it("only the overlay disables hit-testing, and only its card is lifted", () => {
    // Exactly two pointer-events declarations, in sheet order: the overlay
    // itself (none) and the card subtree lift (auto). A pointer-events on
    // page/fill/base would change hit-testing for every existing host.
    const hits = [...flat.matchAll(/pointer-events\s*:\s*([^;]+);/g)].map(
      (m) => m[1].trim(),
    );
    expect(hits).toEqual(["none", "auto"]);
    expect(ruleBody(".hk-empty-state--overlay > *")).toContain(
      "pointer-events: auto",
    );
  });
});
