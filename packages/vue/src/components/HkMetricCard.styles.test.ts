import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Compiled-stylesheet guard for HkMetricCard's two-layer reveal (2027-01-01
 * y-axis amendment). Vitest stubs CSS, so the component suite can only pin
 * the class flips and the CSS variables; this file compiles the sheet for
 * real and pins the declarations that make the two layers travel together:
 *
 *  - the DATA layer is clip-revealed only (rest 36% → open 0) and never
 *    paints the y-axis numbers (the axis layer owns them — one owner, no
 *    doubled glyphs);
 *  - the AXIS layer is translated only (rest +Δ → open 0), never clipped,
 *    with every non-axis ink blanked;
 *  - both ride the SAME duration/ease so numbers and clip edge move as one
 *    (no jump, no residual) — the property the 2027-01-01 ruling asks for.
 */

const here = dirname(fileURLToPath(import.meta.url));
const css = compile(resolve(here, "HkMetricCard.scss")).css;

function rule(selector: string): string {
  const at = css.indexOf(`${selector} {`);
  if (at < 0) return "";
  return css.slice(at, css.indexOf("}", at));
}

describe("HkMetricCard two-layer reveal (2027-01-01 y-axis amendment)", () => {
  it("MUT:metric-data-layer-clip-only — the data layer is clip-revealed and hides its y ticks", () => {
    const layer = rule(".hk-metric-card__chart");
    expect(layer).toContain("clip-path: inset(0 0 0 var(--hk-metric-card-rest-left, 36%))");
    expect(layer).not.toMatch(/transform:/);
    expect(rule(".hk-metric-card--open .hk-metric-card__chart")).toContain("clip-path: inset(0 0 0 0)");
    expect(rule(".hk-metric-card__chart .hk-trend-chart__y-tick")).toContain("visibility: hidden");
  });

  it("MUT:metric-axis-layer-translate-only — the axis layer is translated, never clipped, ink limited to the axis", () => {
    const layer = rule(".hk-metric-card__axis");
    expect(layer).toContain("transform: translateX(var(--hk-metric-card-axis-shift, 0px))");
    expect(layer).not.toMatch(/clip-path:/);
    expect(rule(".hk-metric-card--open .hk-metric-card__axis")).toContain("transform: translateX(0)");
    // Every plot / grid / x-tick ink is blanked inside the axis layer.
    for (const ink of ["__grid", "__guide", "__threshold", "__area", "__line", "__dot", "__x-tick", "__guide-label"]) {
      expect(css).toContain(`.hk-metric-card__axis .hk-trend-chart${ink}`);
    }
    expect(css).toMatch(/\.hk-metric-card__axis \.hk-trend-chart__(?:grid|guide)[\s\S]*?\{\s*visibility: hidden;\s*\}/);
  });

  it("MUT:metric-layers-same-clock — both layers ride the same transition clock", () => {
    const data = rule(".hk-metric-card__chart");
    const axis = rule(".hk-metric-card__axis");
    const clock = /transition:\s*(?:clip-path|transform) var\(--duration-normal, 0\.3s\) ease;/;
    expect(data).toMatch(clock);
    expect(axis).toMatch(clock);
    const reduced = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
    expect(reduced).toContain(".hk-metric-card__chart,");
    expect(reduced).toContain(".hk-metric-card__axis");
  });

  it("MUT:metric-fade-follows-rest-edge — the rest fade starts at the rest band", () => {
    expect(rule(".hk-metric-card__fade")).toContain("rgb(var(--color-surface)) var(--hk-metric-card-rest-left, 36%)");
  });
});
