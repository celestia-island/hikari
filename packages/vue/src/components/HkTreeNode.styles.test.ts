import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Compiled-stylesheet guard for the legacy tree row's paint.
 *
 * The row's interactivity rests on the content strip being the click
 * surface (the arrow and the label have no handlers of their own), so the
 * strip must read as clickable — and a disabled row must NOT: the source
 * emits the literal `hi-tree-node-disabled` on the strip alongside the
 * builder's `hk-tree-node-disabled` on the `li`, and the sheet has to
 * honour both spellings or a disabled row stays clickable.
 *
 * MUT: dropping the `cursor: pointer` rule from `.hk-tree-node-content`
 * reddens the pointer case.
 * MUT: dropping either disabled spelling's block reddens the disabled
 * case.
 * MUT: dropping the `list-style: none` reset from `.hk-tree-node` or
 * `.hk-tree-node-children` reddens the list-reset case.
 */

const componentDir = resolve(dirname(fileURLToPath(import.meta.url)));
const css = compile(resolve(componentDir, "HkTreeNode.scss")).css;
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

describe("HkTreeNode stylesheet contract (compiled)", () => {
  it("the content strip reads as clickable", () => {
    const body = ruleBody(".hk-tree-node-content");
    expect(declaration(body, "display")).toBe("flex");
    expect(declaration(body, "cursor")).toBe("pointer");
  });

  it("both disabled spellings kill the pointer", () => {
    const liPaint = ruleBody(".hk-tree-node-disabled > .hk-tree-node-content");
    expect(declaration(liPaint, "cursor")).toBe("not-allowed");
    const stripPaint = ruleBody(".hk-tree-node-content.hi-tree-node-disabled");
    expect(declaration(stripPaint, "pointer-events")).toBe("none");
    expect(declaration(stripPaint, "cursor")).toBe("not-allowed");
  });

  it("the arrow and its placeholder reserve the same 14px lane", () => {
    const arrow = ruleBody(".hk-tree-node-arrow");
    expect(declaration(arrow, "width")).toBe("14px");
    expect(declaration(arrow, "height")).toBe("14px");
    const placeholder = ruleBody(".hk-tree-node-arrow-placeholder");
    expect(declaration(placeholder, "width")).toBe("14px");
    expect(declaration(placeholder, "height")).toBe("14px");
  });

  it("the open arrow rotates the chevron, with a transition to animate it", () => {
    expect(declaration(ruleBody(".hk-tree-node-arrow svg"), "transition")).toBeTruthy();
    expect(
      declaration(ruleBody(".hk-tree-node-arrow-expanded svg"), "transform"),
    ).toBe("rotate(90deg)");
  });

  it("the row and the children list reset the native list paint", () => {
    expect(declaration(ruleBody(".hk-tree-node"), "list-style")).toBe("none");
    expect(declaration(ruleBody(".hk-tree-node-children"), "list-style")).toBe("none");
    expect(declaration(ruleBody(".hk-tree-node-children"), "margin")).toBe("0");
  });

  it("the selected row paints its content strip with the primary wash", () => {
    const body = ruleBody(".hk-tree-node-selected > .hk-tree-node-content");
    expect(declaration(body, "background")).toBeTruthy();
    expect(declaration(body, "color")).toBe("var(--hi-color-primary)");
  });
});
