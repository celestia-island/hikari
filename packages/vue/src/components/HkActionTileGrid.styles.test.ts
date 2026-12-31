import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Compiled-stylesheet guard for the action tile grid: fixed and adaptive
 * grid tracks with narrow-viewport collapse, the dense spacing contract,
 * the danger tone reusing existing tokens, and the tile button shape
 * (icon over label, focus ring).
 *
 * MUT: dropping the fluid minmax template fails the adaptive case;
 * repainting the danger tone with a raw colour fails the token case.
 * MUT:tilegrid-dense — swapping the dense gap/padding fails the dense case.
 * MUT:tilegrid-responsive-columns — changing either media collapse target
 * fails the responsive case.
 */
const componentDir = resolve(dirname(fileURLToPath(import.meta.url)));
const css = compile(resolve(componentDir, "HkActionTileGrid.scss")).css;
const flat = css.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/\n/g, " ");

function ruleBody(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = flat.match(new RegExp(`(?:^|\\})\\s*${escaped}\\s*\\{([^}]*)\\}`));
  if (!match) throw new Error(`rule ${selector} must exist in the compiled sheet`);
  return match[1];
}

function declaration(body: string, property: string): string | null {
  const hits = [...body.matchAll(new RegExp(`(?:^|[;\\s])${property}\\s*:\\s*([^;]+);`, "g"))];
  return hits.length ? hits[hits.length - 1][1].trim() : null;
}

/** Body of one `@media (condition) { ... }` block, brace-counted so its
 *  nested rules stay inside the slice. */
function mediaBody(condition: string): string {
  const start = flat.indexOf(`@media (${condition}) {`);
  if (start < 0) throw new Error(`media block @media (${condition}) must exist`);
  const open = flat.indexOf("{", start);
  let depth = 0;
  for (let i = open; i < flat.length; i += 1) {
    if (flat[i] === "{") depth += 1;
    else if (flat[i] === "}") {
      depth -= 1;
      if (depth === 0) return flat.slice(open + 1, i);
    }
  }
  throw new Error(`unbalanced media block @media (${condition})`);
}

describe("HkActionTileGrid stylesheet contract (compiled)", () => {
  it("lays the grid out with fixed columns for 2, 3 and 4", () => {
    const grid = ruleBody(".hk-action-tile-grid__grid");
    expect(declaration(grid, "display")).toBe("grid");
    expect(declaration(ruleBody('.hk-action-tile-grid__grid[data-cols="2"]'), "grid-template-columns")).toBe(
      "repeat(2, minmax(0, 1fr))",
    );
    expect(declaration(ruleBody('.hk-action-tile-grid__grid[data-cols="3"]'), "grid-template-columns")).toBe(
      "repeat(3, minmax(0, 1fr))",
    );
    expect(declaration(ruleBody('.hk-action-tile-grid__grid[data-cols="4"]'), "grid-template-columns")).toBe(
      "repeat(4, minmax(0, 1fr))",
    );
  });

  it("uses the adaptive minmax(auto-fill, min(floor, 100%)) template for fluid mode", () => {
    const fluid = declaration(
      ruleBody(".hk-action-tile-grid__grid[data-fluid]"),
      "grid-template-columns",
    );
    expect(fluid).toBe(
      "repeat(auto-fill, minmax(min(var(--hk-action-tile-grid-item-min, 200px), 100%), 1fr))",
    );
  });

  it("tightens dense grid gap and dense tile padding/gap", () => {
    const denseGrid = ruleBody(".hk-action-tile-grid__grid[data-dense]");
    expect(declaration(denseGrid, "gap")).toBe("var(--space-6, 0.375rem)");
    const denseTile = ruleBody(".hk-action-tile-grid__grid[data-dense] .hk-action-tile");
    expect(declaration(denseTile, "padding")).toBe("var(--space-8, 0.5rem)");
    expect(declaration(denseTile, "gap")).toBe("var(--space-4, 0.25rem)");
  });

  it("collapses fixed columns at 640px and 420px", () => {
    const at640 = mediaBody("max-width: 640px");
    expect(at640).toContain('.hk-action-tile-grid__grid[data-cols="3"]');
    expect(at640).toContain('.hk-action-tile-grid__grid[data-cols="4"]');
    expect(at640.replace(/\s+/g, " ")).toContain(
      "grid-template-columns: repeat(2, minmax(0, 1fr))",
    );
    const at420 = mediaBody("max-width: 420px");
    expect(at420).toContain('.hk-action-tile-grid__grid[data-cols="2"]');
    expect(at420).toContain('.hk-action-tile-grid__grid[data-cols="3"]');
    expect(at420).toContain('.hk-action-tile-grid__grid[data-cols="4"]');
    expect(at420.replace(/\s+/g, " ")).toContain(
      "grid-template-columns: minmax(0, 1fr)",
    );
  });

  it("stacks icon over label in a full-width button with a focus ring", () => {
    const tile = ruleBody(".hk-action-tile");
    expect(declaration(tile, "display")).toBe("flex");
    expect(declaration(tile, "flex-direction")).toBe("column");
    expect(declaration(tile, "width")).toBe("100%");
    expect(declaration(tile, "cursor")).toBe("pointer");
    const focus = ruleBody(".hk-action-tile:focus-visible");
    expect(focus).toMatch(/outline:\s*2px solid rgb\(var\(--color-primary\)\)/);
    expect(declaration(ruleBody(".hk-action-tile:disabled"), "cursor")).toBe("default");
  });

  it("paints danger tone from the existing danger tokens only", () => {
    const danger = ruleBody(".hk-action-tile[data-tone=danger]");
    expect(danger).toContain("var(--hi-color-danger-fg, rgb(var(--color-error)))");
    expect(danger).toContain("var(--hi-color-danger, #a62937)");
    expect(danger).not.toMatch(/#[0-9a-f]{3,8}\b(?!\))/i);
  });

  it("never uses the transition shorthand that animates every property", () => {
    expect(flat).not.toMatch(/transition:\s*all\b/);
    expect(ruleBody(".hk-action-tile")).toContain("transition-property");
  });
});
