import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Compiled-stylesheet guard for the HkListRow value column, navigation
 * chevron and disabled state (2026-12-31 remote-dock grammar). Vitest stubs
 * CSS, so the runtime suite cannot catch a lost rule.
 *
 * MUT:list-row-value-ellipsis — dropping overflow-hidden / text-overflow
 * ellipsis lets a long state value push the trailing control out.
 * MUT:list-row-chevron-flex — dropping flex: none lets a narrow row squash
 * the navigation chevron.
 */
const componentDir = resolve(dirname(fileURLToPath(import.meta.url)));
const css = compile(resolve(componentDir, "HkCardList.scss"), { style: "expanded" }).css;

function ruleFor(selector: string): string {
  const start = css.indexOf(selector);
  expect(start, `${selector} present in the compiled sheet`).toBeGreaterThanOrEqual(0);
  const open = css.indexOf("{", start);
  const close = css.indexOf("}", open);
  return css.slice(start, close + 1);
}

describe("HkCardList stylesheet contract", () => {
  it("compiles", () => {
    expect(css).toContain(".hk-list-row");
  });

  it("the value column ellipsizes and stays right-aligned", () => {
    // MUT:list-row-value-ellipsis — removing the ellipsis pair reddens this pin.
    const value = ruleFor(".hk-list-row-value {");
    expect(value).toContain("text-align: right");
    expect(value).toContain("overflow: hidden");
    expect(value).toContain("text-overflow: ellipsis");
    expect(value).toContain("white-space: nowrap");
    expect(value).toContain("min-width: 0");
  });

  it("the chevron is a fixed inline-flex glyph at the row end", () => {
    // MUT:list-row-chevron-flex — dropping flex: none reddens this pin.
    const chevron = ruleFor(".hk-list-row-chevron {");
    expect(chevron).toContain("display: inline-flex");
    expect(chevron).toContain("align-items: center");
    expect(chevron).toContain("flex: none");
  });

  it("a disabled row dims", () => {
    const disabled = ruleFor(".hk-list-row-disabled {");
    expect(disabled).toContain("opacity: 0.55");
  });
});
