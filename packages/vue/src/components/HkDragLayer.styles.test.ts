import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Compiled-stylesheet guard for the drag layer's overlay contract.
 *
 * The layer only works because its root never swallows a click: a fixed
 * full-inset element that kept pointer events would block every interaction
 * on the page while a drag runs. The same applies to the preview card — it
 * follows the pointer, so it must stay pointer-transparent too, or the
 * card itself becomes the drop target and the drag's `drop` never reaches
 * the surface below.
 *
 * MUT: dropping `pointer-events: none` from `.hk-drag-layer` reddens the
 * overlay case.
 * MUT: dropping it from `.hk-drag-layer-drag-preview` reddens the preview
 * case.
 */

const componentDir = resolve(dirname(fileURLToPath(import.meta.url)));
const css = compile(resolve(componentDir, "HkDragLayer.scss")).css;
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

describe("HkDragLayer stylesheet contract (compiled)", () => {
  it("the overlay root covers the viewport but never intercepts the pointer", () => {
    const body = ruleBody(".hk-drag-layer");
    expect(declaration(body, "position")).toBe("fixed");
    expect(declaration(body, "pointer-events")).toBe("none");
    expect(declaration(body, "z-index")).toBe("9999");
  });

  it("the preview card stays pointer-transparent", () => {
    const body = ruleBody(".hk-drag-layer-drag-preview");
    expect(declaration(body, "pointer-events")).toBe("none");
    expect(declaration(body, "transform")).toBe("translate(-50%, -50%)");
  });

  it("the card content carries the elevated-card chrome and a dark-theme surface", () => {
    const body = ruleBody(".hk-drag-layer-drag-preview-content");
    expect(declaration(body, "box-shadow")).toBeTruthy();
    // sass normalises the attribute selector's quotes away in the compiled
    // sheet (`[data-theme=dark]`), so the matcher spells it that way.
    const dark = flat.match(
      /\[data-theme=dark\] \.hk-drag-layer-drag-preview-content\s*\{([^}]*)\}/,
    );
    expect(dark, "the dark-theme override must exist").toBeTruthy();
    expect(declaration(dark![1], "background-color")).toBe("var(--hi-surface)");
  });

  it("the drop zone paints the dashed primary presence hint", () => {
    const body = ruleBody(".hk-drag-layer-drop-zone");
    expect(declaration(body, "border")).toContain("dashed");
    expect(declaration(body, "color")).toBe("var(--hi-color-primary)");
  });
});
