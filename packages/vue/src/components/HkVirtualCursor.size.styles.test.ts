import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Source contract for HkVirtualCursor's `size` prop: one
 * `--hk-virtual-cursor-scale` token scales the arrow and the lobes together,
 * and the md fallback of 1 leaves the historical pixels exact (18x27 arrow,
 * 30x24 lobes, 10px legends, 8px radius). Vitest stubs CSS, so only the
 * compiled sheet can pin this.
 *
 * MUT:virtual-cursor-size-scale — dropping the calc()/token pair from a
 * dimension reddens the pin below.
 */
const componentDir = resolve(dirname(fileURLToPath(import.meta.url)));
const css = compile(resolve(componentDir, "HkVirtualCursor.scss"), { style: "expanded" }).css;

function ruleFor(selector: string): string {
  const start = css.indexOf(selector);
  expect(start, `${selector} present in the compiled sheet`).toBeGreaterThanOrEqual(0);
  const open = css.indexOf("{", start);
  const close = css.indexOf("}", open);
  return css.slice(start, close + 1);
}

describe("HkVirtualCursor size stylesheet contract", () => {
  it("scales the arrow from the md 18x27 base", () => {
    const arrow = ruleFor(".hk-virtual-cursor__arrow {");
    expect(arrow).toContain("width: calc(18px * var(--hk-virtual-cursor-scale, 1))");
    expect(arrow).toContain("height: calc(27px * var(--hk-virtual-cursor-scale, 1))");
  });

  it("scales the lobes from the md 30x24 base along with their legend", () => {
    const lobe = ruleFor(".hk-virtual-cursor__lobe {");
    expect(lobe).toContain("width: calc(30px * var(--hk-virtual-cursor-scale, 1))");
    expect(lobe).toContain("height: calc(24px * var(--hk-virtual-cursor-scale, 1))");
    expect(lobe).toContain("font-size: calc(10px * var(--hk-virtual-cursor-scale, 1))");
    expect(lobe).toContain("border-radius: calc(8px * var(--hk-virtual-cursor-scale, 1))");
  });
});
