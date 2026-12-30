import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Compiled-stylesheet guard for the shortcut chip bar: a single
 * horizontally scrollable row (no wrap, hidden scrollbar, contained
 * horizontal overscroll) of house-styled buttons with a focus ring.
 *
 * MUT: dropping `overflow-x: auto` / `flex-wrap: nowrap` fails the one-row
 * case; dropping the hidden scrollbar rule fails the scrollbar case.
 */
const componentDir = resolve(dirname(fileURLToPath(import.meta.url)));
const css = compile(resolve(componentDir, "HkShortcutBar.scss")).css;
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

describe("HkShortcutBar stylesheet contract (compiled)", () => {
  it("lays the bar out as one non-wrapping horizontal scroller", () => {
    const body = ruleBody(".hk-shortcut-bar");
    expect(declaration(body, "display")).toBe("flex");
    expect(declaration(body, "flex-wrap")).toBe("nowrap");
    expect(declaration(body, "overflow-x")).toBe("auto");
    expect(declaration(body, "overflow-y")).toBe("hidden");
    expect(declaration(body, "overscroll-behavior-x")).toBe("contain");
  });

  it("hides the scrollbar on both the standard and WebKit paths", () => {
    expect(declaration(ruleBody(".hk-shortcut-bar"), "scrollbar-width")).toBe("none");
    expect(declaration(ruleBody(".hk-shortcut-bar::-webkit-scrollbar"), "display")).toBe("none");
  });

  it("keeps items unsqueezed buttons with a visible focus ring", () => {
    const body = ruleBody(".hk-shortcut-bar__item");
    expect(declaration(body, "flex")).toBe("none");
    expect(declaration(body, "white-space")).toBe("nowrap");
    expect(declaration(body, "cursor")).toBe("pointer");
    const focus = ruleBody(".hk-shortcut-bar__item:focus-visible");
    expect(focus).toMatch(/outline:\s*2px solid rgb\(var\(--color-primary\)/);
    expect(declaration(ruleBody(".hk-shortcut-bar__item:disabled"), "cursor")).toBe("default");
  });

  it("never uses the transition shorthand that animates every property", () => {
    expect(flat).not.toMatch(/transition:\s*all\b/);
    expect(declaration(ruleBody(".hk-shortcut-bar__item"), "transition-property")).toContain(
      "border-color",
    );
  });
});
