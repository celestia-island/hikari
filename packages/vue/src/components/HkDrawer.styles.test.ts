import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Compiled-stylesheet guard for the touch drag-to-close chrome (HkDrawer).
 *
 * The runtime suites (happy-dom) assert inline `style.transform` values, and
 * inline styles carry their own transition suppression semantics — so a
 * deleted `.hk-drawer-dragging` rule or a lost `touch-action: pan-y` keeps
 * EVERY component test green (mutation-round M12/M13 evidence, 2026-12-06):
 * the drag would then lag the finger wherever `contain: layout style`
 * re-layouts per transform write, and horizontal scroll intent would steal
 * the pointer mid-gesture. This test compiles the component sheet directly
 * and pins the two drag-critical declarations plus their cascade ORDER.
 *
 * MUT: deleting `touch-action: pan-y` from the side-dock rule turns the
 * "side docks hand vertical panning to the engine" case red.
 * MUT: deleting the `.hk-drawer-dragging` rule, emptying its body, or moving
 * it BEFORE the side-dock rule turns the order/suppression cases red.
 */

const componentDir = resolve(dirname(fileURLToPath(import.meta.url)));

const css = compile(resolve(componentDir, "HkDrawer.scss")).css;

/** Sass keeps selector lists one-per-line; normalize for boundary matching. */
const flat = css.replace(/\n/g, " ");

/** Body of the first rule whose selector list equals `selector` exactly,
 *  with the match's position in the compiled sheet (for order pins). */
function ruleBody(selector: string): { body: string; at: number } {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`(?:^|\\n| )${escaped}\\s*\\{([^}]*)\\}`);
  const match = flat.match(re);
  expect(match, `rule ${selector} must exist in the compiled sheet`).toBeTruthy();
  return { body: match![1], at: match!.index ?? -1 };
}

describe("HkDrawer drag stylesheet contract (compiled)", () => {
  it("side docks hand vertical panning to the engine and carry the snap-back transition", () => {
    expect(ruleBody(".hk-drawer-left, .hk-drawer-right").body).toContain("touch-action: pan-y");
    const body = ruleBody(".hk-drawer-left, .hk-drawer-right").body;
    expect(body).toContain("transform");
    expect(body).toContain("transition");
  });

  it("the dragging frame suppresses transitions outright", () => {
    expect(ruleBody(".hk-drawer-dragging").body.trim()).toBe("transition: none;");
  });

  it("the dragging rule lands AFTER the side docks (cascade win, no !important)", () => {
    // Positions come from the exact-selector rule matches, not bare substring
    // indexes — `.hk-drawer-left` also matches an earlier non-dock rule, and
    // a substring anchor would let a relocation between the two slip through.
    const dockAt = ruleBody(".hk-drawer-left, .hk-drawer-right").at;
    const draggingAt = ruleBody(".hk-drawer-dragging").at;
    expect(dockAt).toBeGreaterThan(-1);
    expect(draggingAt).toBeGreaterThan(dockAt);
  });

  it("reduced motion flattens the side docks' snap-back too", () => {
    // MUT: deleting the `.hk-drawer-left/.hk-drawer-right` selectors from
    // the reduced-motion block reddens this case (measured 2026-12-06:
    // 1 failed / 3 passed; restored green) — reduced-motion users would
    // keep a 300ms snap-back animation the family contract flattens.
    const blockAt = flat.indexOf("@media (prefers-reduced-motion: reduce)");
    expect(blockAt).toBeGreaterThan(-1);
    // List-membership match (trailing comma): a bare `.hk-drawer-left`
    // substring would also hit `.hk-drawer-left-enter-active`, which stays
    // in the block under the mutation.
    const block = flat.slice(blockAt);
    expect(block).toContain(".hk-drawer-left,");
    expect(block).toContain(".hk-drawer-right,");
  });
});
