import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Compiled-stylesheet guard for the shortcut chip bar: a single
 * horizontally scrollable row (no wrap, hidden scrollbar, contained
 * horizontal overscroll) of house-styled buttons with an inset focus ring
 * and component-scoped keycap chrome for its HkKbd chords.
 *
 * MUT: dropping `overflow-x: auto` / `flex-wrap: nowrap` fails the one-row
 * case; dropping the hidden scrollbar rule fails the scrollbar case.
 * MUT:shortcutbar-focus-inset — restoring a positive outline-offset fails
 * the focus-ring case. MUT:shortcutbar-chord-chrome — dropping the keycap
 * border/background fails the chord-chrome case.
 */
const componentDir = resolve(dirname(fileURLToPath(import.meta.url)));
const css = compile(resolve(componentDir, "HkShortcutBar.scss")).css;
const flat = css.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/\n/g, " ");

function ruleBody(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = flat.match(new RegExp(`(?:^|[;}])\\s*${escaped}\\s*\\{([^}]*)\\}`));
  if (!match) throw new Error(`rule ${selector} must exist in the compiled sheet`);
  return match[1];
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
    // Inset ring, because the bar clips vertically at the buttons' 2rem
    // height and horizontally at the scroll edges.
    expect(declaration(focus, "outline-offset")).toBe("-2px");
    expect(declaration(ruleBody(".hk-shortcut-bar__item:disabled"), "cursor")).toBe("default");
  });

  it("paints keycap chrome for its chord from existing tokens", () => {
    const chord = ruleBody(".hk-shortcut-bar__chord");
    expect(declaration(chord, "display")).toBe("inline-flex");
    const key = ruleBody(".hk-shortcut-bar__chord .hk-kbd-key");
    expect(declaration(key, "border")).toBe("1px solid rgb(var(--color-border))");
    expect(declaration(key, "border-radius")).toBe("var(--radius-sm, 4px)");
    expect(declaration(key, "padding")).toBe("0 var(--space-4, 0.25rem)");
    expect(declaration(key, "background")).toMatch(/color-mix\(in srgb,/);
    expect(declaration(key, "font-size")).toBe("var(--text-2xs, 0.625rem)");
  });

  it("never uses the transition shorthand that animates every property", () => {
    expect(flat).not.toMatch(/transition:\s*all\b/);
    expect(declaration(ruleBody(".hk-shortcut-bar__item"), "transition-property")).toContain(
      "border-color",
    );
  });
});
