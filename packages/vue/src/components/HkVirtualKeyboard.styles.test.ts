import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Compiled-stylesheet guard for the on-screen keyboard's fit geometry and
 * state paint. vitest cannot see stylesheets, so the phone-width and
 * latch contracts are pinned against the real compiled sheet.
 *
 * MUT: dropping min-width: 0 / the grow flex from a key reddens the
 * phone-width fit case.
 * MUT: dropping flex-wrap from the extras row (or the minmax(0, 1fr)
 * tracks) reddens the no-horizontal-overflow case.
 */
const componentDir = resolve(dirname(fileURLToPath(import.meta.url)));
const css = compile(resolve(componentDir, "HkVirtualKeyboard.scss")).css;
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

describe("HkVirtualKeyboard stylesheet contract (compiled)", () => {
  it("keys share the row by flex weight and can shrink at phone width", () => {
    const body = ruleBody(".hk-virtual-keyboard__key");
    expect(declaration(body, "flex")).toBe("var(--hk-vk-grow, 1) 1 0");
    expect(declaration(body, "min-width")).toBe("0");
    expect(declaration(body, "touch-action")).toBe("none");
  });

  it("extra zones wrap/stack instead of overflowing horizontally", () => {
    expect(declaration(ruleBody(".hk-virtual-keyboard__extras"), "flex-wrap")).toBe("wrap");
    expect(declaration(ruleBody(".hk-virtual-keyboard__nav"), "grid-template-columns")).toBe(
      "repeat(3, minmax(0, 1fr))",
    );
    expect(declaration(ruleBody(".hk-virtual-keyboard__numpad"), "grid-template-columns")).toBe(
      "repeat(4, minmax(0, 1fr))",
    );
    expect(declaration(ruleBody(".hk-virtual-keyboard__row"), "min-width")).toBe("0");
  });

  it("native layout paints no empty panel chrome", () => {
    const body = ruleBody('.hk-virtual-keyboard[data-layout=native]');
    expect(declaration(body, "padding")).toBe("0");
    expect(declaration(body, "border")).toBe("none");
    expect(declaration(body, "background")).toBe("transparent");
  });

  it("a latched modifier has a visible painted state", () => {
    const body = ruleBody(".hk-virtual-keyboard__key[data-latched]");
    expect(body).toMatch(/background:\s*rgb\(var\(--color-primary\)\s*\/\s*78%\)/);
    expect(declaration(body, "border-color")).toBe("rgb(var(--color-primary))");
  });
});
