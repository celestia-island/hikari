import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Source contract for the dock seat popover's height bound.
 *
 * HkPopover's anchored panel caps at 70vh but has no inner scroll, so a
 * host panel taller than the viewport used to spill over the screen. The
 * dock's own content wrapper is bounded and scrolls internally instead;
 * HkPopover itself stays untouched for its other consumers.
 *
 * MUT: removing overflow-y: auto lets the panel spill out of the bound.
 * MUT: removing overscroll-behavior: contain lets a scroll chain into the
 * page behind the popover.
 */
const componentDir = resolve(dirname(fileURLToPath(import.meta.url)));
const css = compile(resolve(componentDir, "HkRemoteInputDock.scss")).css;
const flat = css.replace(/\n/g, " ");

function ruleBody(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = flat.match(new RegExp(`(?:^|\\n| )${escaped}\\s*\\{([^}]*)\\}`));
  if (!match) throw new Error(`rule ${selector} must exist in the compiled sheet`);
  return match[1].replace(/\/\*[\s\S]*?\*\//g, " ");
}

function declaration(body: string, property: string): string | null {
  const hits = [...body.matchAll(new RegExp(`${property}\\s*:\\s*([^;]+);`, "g"))];
  return hits.length ? hits[hits.length - 1][1].trim() : null;
}

describe("HkRemoteInputDock popover height contract (compiled)", () => {
  it("bounds the dock popover content and scrolls it internally", () => {
    const body = ruleBody(".hk-remote-input-dock__pop");
    expect(body).toMatch(/max-height:\s*min\(60vh,\s*32rem\)/);
    expect(body).toMatch(/max-height:\s*min\(60dvh,\s*32rem\)/);
    expect(declaration(body, "overflow-y")).toBe("auto");
    expect(declaration(body, "scrollbar-width")).toBe("none");
    expect(declaration(body, "overscroll-behavior")).toBe("contain");
  });
});
