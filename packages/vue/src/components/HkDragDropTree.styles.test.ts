import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Compiled-stylesheet guard for the legacy reorder tree's chrome.
 *
 * The gesture's honesty rests on two paints: the ghost must be
 * pointer-transparent (it covers the row while the drag is armed — a
 * ghost that intercepted the pointer would break the very mousemove/mouseup
 * edges the state machine runs on), and a disabled row must be walled off
 * from the pointer entirely, or a press on it would still record.
 *
 * MUT: dropping `pointer-events: none` from `.hk-drag-ghost` reddens the
 * ghost case.
 * MUT: dropping it from `.hk-drag-node-disabled` reddens the disabled
 * case.
 */

const componentDir = resolve(dirname(fileURLToPath(import.meta.url)));
const css = compile(resolve(componentDir, "HkDragDropTree.scss")).css;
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

describe("HkDragDropTree stylesheet contract (compiled)", () => {
  it("the drag node reads as movable and never text-selects under a press", () => {
    const body = ruleBody(".hk-drag-node");
    expect(declaration(body, "cursor")).toBe("move");
    expect(declaration(body, "user-select")).toBe("none");
    expect(declaration(body, "position")).toBe("relative");
  });

  it("the armed ghost covers its row without intercepting the pointer", () => {
    const body = ruleBody(".hk-drag-ghost");
    expect(declaration(body, "position")).toBe("absolute");
    expect(declaration(body, "pointer-events")).toBe("none");
    expect(declaration(body, "border")).toContain("dashed");
  });

  it("a disabled node is dimmed and walled off from the pointer", () => {
    const body = ruleBody(".hk-drag-node.hk-drag-node-disabled");
    expect(declaration(body, "opacity")).toBe("0.5");
    expect(declaration(body, "pointer-events")).toBe("none");
  });

  it("the drag-over state paints the dashed primary wash", () => {
    const body = ruleBody(".hk-drag-node.hk-drag-node-drag-over");
    expect(declaration(body, "border")).toContain("dashed");
  });

  it("the dragging state dims the row and lifts it with a shadow", () => {
    const body = ruleBody(".hk-drag-node.hk-drag-node-dragging");
    expect(declaration(body, "opacity")).toBe("0.5");
    expect(declaration(body, "box-shadow")).toBeTruthy();
  });

  it("the drop line carries the indicator colour and glow", () => {
    const body = ruleBody(".hk-drop-line");
    expect(declaration(body, "height")).toBe("2px");
    expect(declaration(body, "background")).toBe("var(--hi-drag-indicator-color)");
    expect(declaration(body, "box-shadow")).toContain("var(--hi-drag-indicator-glow)");
  });

  it("children indent by the drag-indent variable", () => {
    const body = ruleBody(".hk-node-children");
    expect(declaration(body, "margin-left")).toBe("var(--hi-drag-indent)");
  });

  it("the hidden drop indicator stays display:none by default", () => {
    const body = ruleBody(".hk-drop-indicator");
    expect(declaration(body, "display")).toBe("none");
    expect(declaration(body, "position")).toBe("fixed");
  });
});
