import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Compiled-stylesheet guard for the tree's NATIVE Rust fold.
 *
 * Expandable nodes render as <details class="hk-tree-node"> with the row on
 * <summary>: the browser flips the open attribute, not the Vue data-open
 * marker, so the expanded chevron needs a details[open] rule or it stays at
 * rest while the subtree opens.
 *
 * MUT:tree-open-chevron — deleting the details[open] rotation reddens the
 * native-fold case.
 */

const componentDir = resolve(dirname(fileURLToPath(import.meta.url)));
const css = compile(resolve(componentDir, "HkTree.scss")).css;
const flat = css.replace(/\/\*[\s\S]*?\*\//g, " ");

function ruleBody(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = flat.match(new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`));
  expect(match, `rule ${selector} must exist in the compiled sheet`).toBeTruthy();
  return match![1].replace(/\/\*[\s\S]*?\*\//g, " ");
}

function declaration(body: string, property: string): string | null {
  const hits = [...body.matchAll(new RegExp(`${property}\\s*:\\s*([^;]+);`, "g"))];
  return hits.length ? hits[hits.length - 1][1].trim() : null;
}

describe("HkTree stylesheet contract (compiled)", () => {
  it("the summary hides the native disclosure marker", () => {
    const body = ruleBody("details.hk-tree-node > summary.hk-tree-row");
    expect(declaration(body, "list-style")).toBe("none");
    const marker = ruleBody("details.hk-tree-node > summary.hk-tree-row::-webkit-details-marker");
    expect(declaration(marker, "display")).toBe("none");
  });

  it("the Vue data-open chevron path rotates", () => {
    const body = ruleBody(".hk-tree-chevron[data-open]");
    expect(declaration(body, "transform")).toBe("rotate(90deg)");
  });

  it("the native details[open] path rotates the chevron too", () => {
    const body = ruleBody("details.hk-tree-node[open] .hk-tree-chevron");
    expect(declaration(body, "transform")).toBe("rotate(90deg)");
  });

  it("the chevron carries its own rotation transition", () => {
    const body = ruleBody(".hk-tree-chevron");
    expect(declaration(body, "transition")).toContain("transform");
  });
});
