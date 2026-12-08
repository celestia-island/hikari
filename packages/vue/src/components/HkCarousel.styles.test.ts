import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Compiled-stylesheet guard for the carousel's strip contract.
 *
 * The carousel only works because its root clips the translated track while
 * the arrows and the strip float above it: an `overflow: visible` root would
 * smear every slide across the page, and an arrow under the track would be
 * unclickable. The track's own transform transition is the animation.
 *
 * MUT: dropping `overflow: hidden` from `.hk-carousel` reddens the clip
 * case.
 * MUT: dropping the track's `transition` reddens the slide case.
 */

const componentDir = resolve(dirname(fileURLToPath(import.meta.url)));
const css = compile(resolve(componentDir, "HkCarousel.scss")).css;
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
  const hits = [...body.matchAll(new RegExp(`${property}\\s*:\\s*([^;]+);`, "g"))];
  return hits.length ? hits[hits.length - 1][1].trim() : null;
}

describe("HkCarousel stylesheet contract (compiled)", () => {
  it("the root clips the translated track on a container background", () => {
    const body = ruleBody(".hk-carousel");
    expect(declaration(body, "position")).toBe("relative");
    expect(declaration(body, "overflow")).toBe("hidden");
    expect(declaration(body, "width")).toBe("100%");
    expect(declaration(body, "background-color")).toBe("var(--hi-color-bg-container)");
  });

  it("the dark theme swaps the root surface", () => {
    const dark = flat.match(
      /\[data-theme=dark\] \.hk-carousel\s*\{([^}]*)\}/,
    );
    expect(dark, "the dark-theme override must exist").toBeTruthy();
    expect(declaration(dark![1], "background-color")).toBe("var(--hi-surface)");
  });

  it("the track is a flex row whose transform transition animates the slide", () => {
    const body = ruleBody(".hk-carousel-track");
    expect(declaration(body, "display")).toBe("flex");
    expect(declaration(body, "transition")).toBe("transform 0.3s ease-in-out");
  });

  it("the arrows float above the track and dim when disabled", () => {
    const body = ruleBody(".hk-carousel-arrow");
    expect(declaration(body, "position")).toBe("absolute");
    expect(declaration(body, "z-index")).toBe("10");
    const disabled = ruleBody(".hk-carousel-arrow:disabled");
    expect(declaration(disabled, "opacity")).toBe("0.3");
    expect(declaration(disabled, "cursor")).toBe("not-allowed");
  });

  it("the indicator strip is absolutely placed and hideable", () => {
    const strip = ruleBody(".hk-carousel-indicators");
    expect(declaration(strip, "position")).toBe("absolute");
    expect(declaration(strip, "z-index")).toBe("10");
    const dots = ruleBody(".hk-carousel-indicators-dots");
    expect(declaration(dots, "bottom")).toBe("16px");
    const line = ruleBody(".hk-carousel-indicators-line");
    expect(declaration(line, "height")).toBe("4px");
    const hidden = ruleBody(".hk-carousel-indicators-hidden");
    expect(declaration(hidden, "display")).toBe("none");
  });

  it("the active dot is the primary colour scaled up", () => {
    const body = ruleBody(".hk-carousel-dot-active");
    expect(declaration(body, "background-color")).toBe("var(--hi-color-primary)");
    expect(declaration(body, "transform")).toBe("scale(1.2)");
  });
});
