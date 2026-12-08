import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Compiled-stylesheet guard for the virtual tree's chrome.
 *
 * The component writes its geometry inline (window size, row pinning,
 * indentation), so the sheet's job is the paint the inline styles cannot
 * reach: the disabled row must actually look (and act) disabled — the class
 * arrives on the row as `hk-tree-node-disabled` next to `hk-virtual-tree` —
 * and the row text must not wrap, because a wrapped row breaks the fixed
 * `item_height` math the window arithmetic depends on.
 *
 * MUT: dropping the `pointer-events: none` from the disabled rule reddens
 * the disabled case.
 * MUT: dropping the `white-space: nowrap` from the row text reddens the
 * no-wrap case.
 */

const componentDir = resolve(dirname(fileURLToPath(import.meta.url)));
const css = compile(resolve(componentDir, "HkVirtualTree.scss")).css;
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

describe("HkVirtualTree stylesheet contract (compiled)", () => {
  it("a disabled row dims and drops out of the pointer", () => {
    const body = ruleBody(".hk-virtual-tree.hk-tree-node-disabled");
    expect(declaration(body, "opacity")).toBe("0.5");
    expect(declaration(body, "pointer-events")).toBe("none");
  });

  it("the row text stays on one line inside the fixed row height", () => {
    const body = ruleBody(".hk-virtual-tree .hk-tree-node-content");
    expect(declaration(body, "white-space")).toBe("nowrap");
    expect(declaration(body, "font-size")).toBe("14px");
  });

  it("the disabled row text falls back to the placeholder tone", () => {
    const body = ruleBody(".hk-virtual-tree.hk-tree-node-disabled .hk-tree-node-content");
    expect(declaration(body, "color")).toBe(
      "var(--hi-text-placeholder, rgba(127, 127, 127, 0.75))",
    );
  });

  it("the viewport carries the thin scrollbar chrome", () => {
    const body = ruleBody(".hk-virtual-tree-viewport");
    expect(declaration(body, "scrollbar-width")).toBe("thin");
    expect(declaration(body, "scrollbar-color")).toBeTruthy();
  });
});
