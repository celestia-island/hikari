import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Compiled-stylesheet guard for the in-page card surface contract.
 *
 * 2026-12-21 user ruling: a surface used AS a card inside a page rounds its
 * own corners — the host must not have to hand-roll a `border-radius`
 * wrapper around it (the chest star map shipped square edges exactly that
 * way). The radius rides the theme's own token, and `--hk-surface-radius`
 * overrides it for full-bleed usages.
 *
 * MUT: dropping @include surface-card from .hk-board reddens the board case.
 * MUT: dropping it from .hk-board3d reddens the 3D case.
 * MUT: reading a literal px instead of the var chain reddens the token case.
 * MUT: dropping overflow from the mixin reddens the clipping case.
 */

const componentDir = resolve(dirname(fileURLToPath(import.meta.url)));
const RADIUS = "var(--hk-surface-radius, var(--radius-lg, 12px))";

function compileSheet(name: string): string {
  return compile(resolve(componentDir, name), { style: "expanded" }).css;
}

function ruleBody(css: string, selector: string): string {
  const flat = css.replace(/\n/g, " ");
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = flat.match(new RegExp(`(?:^|\\n| )${escaped}\\s*\\{([^}]*)\\}`));
  expect(match, `rule ${selector} must exist in the compiled sheet`).toBeTruthy();
  return match![1].replace(/\/\*[\s\S]*?\*\//g, " ");
}

function declaration(body: string, property: string): string | null {
  const hits = [...body.matchAll(new RegExp(`${property}\\s*:\\s*([^;]+);`, "g"))];
  return hits.length ? hits[hits.length - 1][1].trim() : null;
}

describe("surface card stylesheet contract (compiled)", () => {
  it("HkBoard rounds its own corners on the theme radius token", () => {
    const body = ruleBody(compileSheet("HkBoard.scss"), ".hk-board");
    expect(declaration(body, "border-radius")).toBe(RADIUS);
  });

  it("HkBoard3D rounds its own corners the same way", () => {
    const body = ruleBody(compileSheet("HkBoard3D.scss"), ".hk-board3d");
    expect(declaration(body, "border-radius")).toBe(RADIUS);
  });

  it("a rounded surface clips its layers", () => {
    for (const [sheet, selector] of [
      ["HkBoard.scss", ".hk-board"],
      ["HkBoard3D.scss", ".hk-board3d"],
    ] as const) {
      const body = ruleBody(compileSheet(sheet), selector);
      expect(declaration(body, "overflow")).toBe("hidden");
    }
  });

  it("the radius chain keeps the override, the theme token and the rung in order", () => {
    // The chain's ORDER is the contract: the per-surface override wins,
    // then the theme's --radius-lg, then the literal rung. A raw px here
    // would stop following the theme context.
    expect(RADIUS).toMatch(/^var\(--hk-surface-radius, var\(--radius-lg, 12px\)\)$/);
    const body = ruleBody(compileSheet("HkBoard.scss"), ".hk-board");
    expect(declaration(body, "border-radius")).toContain("--hk-surface-radius");
  });
});
