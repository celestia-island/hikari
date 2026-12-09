import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Compiled-stylesheet guard for the guided-tour card's paint.
 *
 * The card's whole look lives in the sheet: the dimmed overlay, the
 * placement arrow flips, the pill-shaped counter, the two button voices
 * and the dot row — the render writes class names and nothing else. The
 * dots in particular rest on the sheet's `border-radius: 50%`: this file
 * compiles the sheet the way the Rust half now does (through the
 * vendored mirror), which took over from the earlier inline styles()
 * string with the geometry verified equivalent — no rendering change.
 *
 * MUT: dropping a placement arrow block reddens that placement's case.
 * MUT: dropping the `border-radius: 50%` from the dot reddens the dot
 * case.
 * MUT: dropping the keyframes (or the animation reference) reddens the
 * entry case.
 */

const componentDir = resolve(dirname(fileURLToPath(import.meta.url)));
const css = compile(resolve(componentDir, "HkUserGuide.scss")).css;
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
  const hits = [...body.matchAll(new RegExp(`(?<![-\\w])${property}\\s*:\\s*([^;]+);`, "g"))];
  return hits.length ? hits[hits.length - 1][1].trim() : null;
}

describe("HkUserGuide stylesheet contract (compiled)", () => {
  it("the overlay dims the page without catching the pointer", () => {
    const body = ruleBody(".hk-user-guide-overlay");
    expect(declaration(body, "position")).toBe("fixed");
    expect(declaration(body, "background-color")).toBe("rgba(0, 0, 0, 0.45)");
    expect(declaration(body, "z-index")).toBe("1000");
    expect(declaration(body, "pointer-events")).toBe("none");
  });

  it("the card floats above the overlay with the entry animation", () => {
    const body = ruleBody(".hk-user-guide-container");
    expect(declaration(body, "position")).toBe("fixed");
    expect(declaration(body, "z-index")).toBe("1001");
    expect(declaration(body, "max-width")).toBe("320px");
    expect(declaration(body, "border-radius")).toBe("var(--radius-lg, 12px)");
    expect(declaration(body, "animation")).toBe("hi-user-guide-fade-in 0.3s ease");
  });

  it("the fade-in keyframes rise the card 8px as it appears", () => {
    expect(css).toContain("@keyframes hi-user-guide-fade-in");
    expect(declaration(ruleBody("from"), "opacity")).toBe("0");
    expect(declaration(ruleBody("from"), "transform")).toBe("translateY(8px)");
    expect(declaration(ruleBody("to"), "opacity")).toBe("1");
    expect(declaration(ruleBody("to"), "transform")).toBe("translateY(0)");
  });

  it("the dark theme swaps the card and the arrow surface", () => {
    expect(
      declaration(
        ruleBody("[data-theme=dark] .hk-user-guide-container"),
        "background-color",
      ),
    ).toBe("var(--hi-surface)");
    expect(
      declaration(ruleBody("[data-theme=dark] .hk-user-guide-arrow"), "background-color"),
    ).toBe("var(--hi-surface)");
  });

  it("the arrow itself is the 12px diamond", () => {
    const body = ruleBody(".hk-user-guide-arrow");
    expect(declaration(body, "width")).toBe("12px");
    expect(declaration(body, "height")).toBe("12px");
    expect(declaration(body, "transform")).toBe("rotate(45deg)");
    expect(declaration(body, "border-right")).toBe("none");
    expect(declaration(body, "border-bottom")).toBe("none");
  });

  it.each([
    ["top", "translateX(-50%) rotate(-135deg)"],
    ["bottom", "translateX(-50%) rotate(45deg)"],
    ["left", "translateY(-50%) rotate(135deg)"],
    ["right", "translateY(-50%) rotate(-45deg)"],
  ])("the %s placement points its arrow the right way", (placement, transform) => {
    const body = ruleBody(`.hk-user-guide-placement-${placement} .hk-user-guide-arrow`);
    expect(declaration(body, "transform")).toBe(transform);
  });

  it("the counter is a small pill on the elevated surface", () => {
    const body = ruleBody(".hk-user-guide-counter");
    expect(declaration(body, "font-size")).toBe("12px");
    expect(declaration(body, "border-radius")).toBe("var(--radius-full, 9999px)");
    expect(declaration(body, "padding")).toBe("2px 8px");
  });

  it("the skip voice is transparent; hover pulls it to the primary text", () => {
    const body = ruleBody(".hk-user-guide-skip-button");
    expect(declaration(body, "background")).toBe("transparent");
    expect(declaration(body, "border")).toBe("none");
    expect(declaration(body, "cursor")).toBe("pointer");
    const hover = ruleBody(".hk-user-guide-skip-button:hover");
    expect(declaration(hover, "color")).toBe("var(--hi-text-primary)");
    expect(declaration(hover, "background-color")).toBe(
      "var(--hi-color-hover, rgba(127, 127, 127, 0.08))",
    );
  });

  it("the nav buttons are bordered; the primary rung takes the brand fill", () => {
    const nav = ruleBody(".hk-user-guide-nav-button");
    expect(declaration(nav, "border")).toBe("1px solid var(--hi-color-border)");
    expect(declaration(nav, "background-color")).toBe("transparent");
    const primary = ruleBody(".hk-user-guide-primary-button");
    expect(declaration(primary, "background-color")).toBe("var(--hi-color-primary)");
    expect(declaration(primary, "color")).toBe("var(--hi-color-text-on-solid, #ffffff)");
    const hover = ruleBody(".hk-user-guide-primary-button:hover");
    expect(declaration(hover, "background-color")).toBe(
      "var(--hi-color-primary-hover, rgba(59, 130, 246, 0.85))",
    );
  });

  it("the progress dots come out round and the active one scales up", () => {
    const dot = ruleBody(".hk-user-guide-progress-dot");
    expect(declaration(dot, "width")).toBe("8px");
    expect(declaration(dot, "height")).toBe("8px");
    expect(declaration(dot, "border-radius")).toBe("50%");
    const active = ruleBody(".hk-user-guide-progress-dot-active");
    expect(declaration(active, "background-color")).toBe("var(--hi-color-primary)");
    expect(declaration(active, "transform")).toBe("scale(1.25)");
  });

  it("the dot row centres under the card body", () => {
    const body = ruleBody(".hk-user-guide-progress");
    expect(declaration(body, "justify-content")).toBe("center");
    expect(declaration(body, "gap")).toBe("6px");
    expect(declaration(body, "padding")).toBe("8px 16px 12px");
  });
});
