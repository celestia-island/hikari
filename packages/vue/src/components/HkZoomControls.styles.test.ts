import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Compiled-stylesheet guard for the zoom cluster's row contract.
 *
 * The cluster is an inline pill on an elevated background; its buttons are
 * 32px squares whose hover/active washes must skip the disabled one (the
 * `:not(.-disabled)` guards), and the readout holds a 50px minimum so the
 * row does not jitter as digits change. The sheet also carries the dead
 * `.hk-zoom-controls-slider` rule — the Rust sheet ships it while the
 * render emits no slider — so the vendored mirror keeps it byte-for-byte.
 *
 * MUT: dropping the `:not(.hk-zoom-controls-button-disabled)` from the
 * hover rule reddens the disabled-skip case.
 * MUT: dropping the readout's `min-width` reddens the stability case.
 */

const componentDir = resolve(dirname(fileURLToPath(import.meta.url)));
const css = compile(resolve(componentDir, "HkZoomControls.scss")).css;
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

describe("HkZoomControls stylesheet contract (compiled)", () => {
  it("the container is an inline pill on an elevated surface", () => {
    const body = ruleBody(".hk-zoom-controls");
    expect(declaration(body, "display")).toBe("inline-flex");
    expect(declaration(body, "gap")).toBe("4px");
    expect(declaration(body, "background-color")).toBe("var(--hi-color-bg-elevated)");
    expect(declaration(body, "border")).toContain("var(--hi-color-border)");
  });

  it("the dark theme swaps the surface", () => {
    const dark = flat.match(/\[data-theme=dark\] \.hk-zoom-controls\s*\{([^}]*)\}/);
    expect(dark, "the dark-theme override must exist").toBeTruthy();
    expect(declaration(dark![1], "background-color")).toBe("var(--hi-surface)");
  });

  it("the buttons are 32px squares with a secondary tone", () => {
    const body = ruleBody(".hk-zoom-controls-button");
    expect(declaration(body, "width")).toBe("32px");
    expect(declaration(body, "height")).toBe("32px");
    expect(declaration(body, "color")).toBe("var(--hi-text-secondary)");
  });

  it("the hover wash skips the disabled button", () => {
    const body = ruleBody(
      ".hk-zoom-controls-button:hover:not(.hk-zoom-controls-button-disabled)",
    );
    expect(declaration(body, "background-color")).toBe(
      "var(--hi-color-hover, rgba(127, 127, 127, 0.08))",
    );
    const active = ruleBody(
      ".hk-zoom-controls-button:active:not(.hk-zoom-controls-button-disabled)",
    );
    expect(declaration(active, "background-color")).toBe("var(--hi-color-primary)");
  });

  it("the disabled variant dims the cursor out of the pointer", () => {
    const body = ruleBody(".hk-zoom-controls-button-disabled");
    expect(declaration(body, "opacity")).toBe("0.4");
    expect(declaration(body, "cursor")).toBe("not-allowed");
  });

  it("the readout holds a 50px channel with tabular numerals", () => {
    const body = ruleBody(".hk-zoom-controls-percentage");
    expect(declaration(body, "min-width")).toBe("50px");
    expect(declaration(body, "font-variant-numeric")).toBe("tabular-nums");
    expect(declaration(body, "text-align")).toBe("center");
  });

  it("the dead slider rule ships (the Rust sheet carries it)", () => {
    const body = ruleBody(".hk-zoom-controls-slider");
    expect(declaration(body, "flex")).toBe("1");
    expect(declaration(body, "min-width")).toBe("80px");
  });
});
