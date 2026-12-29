import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Style contract for HkRateTag — the shell-less transfer-rate
 * readout (HkDateTag segmented idiom, minus the pill).
 *
 * It is a CONTENT component: the wrapping chip (in the dock:
 * HkTag size="sm") owns padding / background / radius, so this
 * stylesheet must never grow any of those. The value segment is the
 * bright tabular-nums figure; the "/s" unit pair reads as muted
 * context ink (55% text color, same as HkDateTag's context
 * segments) on ONE baseline-aligned nowrap line at --text-2xs.
 */
const componentDir = resolve(dirname(fileURLToPath(import.meta.url)));

function rateTagCss(): string {
  const file = resolve(componentDir, "HkRateTag.scss");
  return compile(file, { style: "expanded", loadPaths: [componentDir] }).css.replace(
    /\/\*[\s\S]*?\*\//g,
    "",
  );
}

function ruleBody(css: string, selector: string): string | null {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // A rule may group several selectors (comma-separated, the
  // HkDateTag idiom); pin the body of the rule whose selector list
  // CONTAINS the target selector, not one that ends right at it.
  // The match is LEFT-ANCHORED to a real selector start (line or
  // comma start) and RIGHT-EXCLUDED from longer selector names, so
  // ".hk-rate-tag" cannot match inside ".hk-rate-tag__value" and the
  // root rule cannot be silently satisfied by a child rule's body
  // (adv S3-1 / seam S3-2).
  const pattern = `(?:^|[\\n,])\\s*${escaped}(?![\\w-])[^{}]*\\{([^}]*)\\}`;
  const m = css.match(new RegExp(pattern));
  return m ? m[1]! : null;
}

describe("HkRateTag style contract", () => {
  const css = rateTagCss();

  it("compiles", () => {
    expect(css.length).toBeGreaterThan(0);
    // Sanity anchor so a renamed file cannot hollow this guard.
    expect(css).toContain(".hk-rate-tag");
  });

  it("stays shell-less: no padding, background or radius on the root", () => {
    const body = ruleBody(css, ".hk-rate-tag");
    expect(body, "the root rule exists").not.toBeNull();
    expect(body).not.toContain("padding");
    expect(body).not.toContain("background");
    expect(body).not.toContain("border-radius");
  });

  it("lays one baseline-aligned nowrap line at --text-2xs", () => {
    const body = ruleBody(css, ".hk-rate-tag");
    expect(body).toContain("display: inline-flex");
    expect(body).toContain("align-items: baseline");
    expect(body).toContain("white-space: nowrap");
    expect(body).toContain("var(--text-2xs");
  });

  it("pins tabular-nums on the value segment", () => {
    const body = ruleBody(css, ".hk-rate-tag__value");
    expect(body, "the value rule exists").not.toBeNull();
    expect(body).toContain("font-variant-numeric: tabular-nums");
  });

  it("mutes the /s unit pair at 55% text ink", () => {
    // sass expanded collapses spaces around the alpha slash, so the
    // comparison is whitespace-normalized.
    const norm = (s: string) => s.replace(/\s+/g, "");
    const sep = ruleBody(css, ".hk-rate-tag__sep");
    expect(sep, "the sep rule exists").not.toBeNull();
    expect(norm(sep!)).toContain("rgb(var(--color-text)/55%)");
    const unit = ruleBody(css, ".hk-rate-tag__unit");
    expect(unit, "the unit rule exists").not.toBeNull();
    expect(norm(unit!)).toContain("rgb(var(--color-text)/55%)");
  });
});
