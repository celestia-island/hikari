import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Compiled-stylesheet guard for the canvas box contract.
 *
 * The canvas is a drawing buffer the host paints into; its sheet must stay
 * invisible chrome: block-level so it sits inline-free in a flow, a small
 * radius, and a TRANSPARENT background so the host's own painted pixels are
 * never masked by a sheet default.
 *
 * MUT: dropping `display: block` reddens the layout case (a canvas is
 * inline by default and grows a baseline gap under it).
 * MUT: flipping the background to an opaque colour reddens the
 * transparency case.
 */

const componentDir = resolve(dirname(fileURLToPath(import.meta.url)));
const css = compile(resolve(componentDir, "HkCanvas.scss")).css;
const flat = css.replace(/\n/g, " ");

/** Body of the first rule whose selector equals `selector` exactly, with
 *  comments removed: a commented-out declaration is NOT a declaration. */
function ruleBody(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = flat.match(new RegExp(`(?:^|\\n| )${escaped}\\s*\\{([^}]*)\\}`));
  expect(match, `rule ${selector} must exist in the compiled sheet`).toBeTruthy();
  return match![1].replace(/\/\*[\s\S]*?\*\//g, " ");
}

function declaration(body: string, property: string): string | null {
  const hits = [...body.matchAll(new RegExp(`${property}\\s*:\\s*([^;]+);`, "g"))];
  return hits.length ? hits[hits.length - 1][1].trim() : null;
}

describe("HkCanvas stylesheet contract (compiled)", () => {
  it("the box is block-level with the small radius rung", () => {
    const body = ruleBody(".hk-canvas");
    expect(declaration(body, "display")).toBe("block");
    expect(declaration(body, "border-radius")).toBe("var(--radius-sm, 4px)");
  });

  it("the sheet paints nothing: the background stays transparent", () => {
    const body = ruleBody(".hk-canvas");
    expect(declaration(body, "background-color")).toBe("transparent");
  });

  it("the sheet is the whole contract — one rule, no more", () => {
    // The Rust half's sheet is exactly this one rule; a second selector here
    // would silently diverge the two halves' geometry.
    const selectors = css
      .split("\n")
      .filter((line) => line.trim().endsWith("{"))
      .map((line) => line.trim().replace(/\s*\{$/, ""));
    expect(selectors).toEqual([".hk-canvas"]);
  });
});
