/**
 * Contract: the glyph-label OPTICAL ALIGNMENT knobs (2026-12-17 wowsp
 * field report: every compact icon+text label rendered its text a hair
 * low — the pairing pill, the telemetry tag, the locate pill's LED, and
 * every menu/nav row where the menu-item optical token compounded the
 * hang).
 *
 * Mechanism class: flex centers the glyph BOXES (icon/suffix seats, raw
 * slot svgs, the status LED) on a row's midline, but label INK does not
 * sit at its box center — font-metric baseline placement leaves compact
 * CJK/Latin text hanging below the box center on web text stacks
 * (measured on Chromium/DirectWrite with Microsoft YaHei at 4x headless
 * supersampling: hk-btn-xs +0.44px centroid / +0.75px extent, hk-tag
 * sm/md +0.29px, the status pill's LED +0.43px, menu rows +0.90px under
 * the former +0.5px DOWN default — that default assumed the opposite
 * hang and this file pins the corrected direction).
 *
 * Each family routes its shift through a published knob so a host on a
 * stack whose rasterizer hangs ink the other way (hikari's Rust
 * renderer, macOS CoreText) can retune or zero it without forking:
 *
 *   --hk-btn-glyph-optical           (HkButton glyph seats, default 0.5px)
 *   --hk-tag-glyph-optical           (HkTag icon seat + slot svg, 0.25px)
 *   --hk-status-pill-dot-optical     (HkStatusPill LED, 0.5px)
 *   --hk-menu-item-optical           (_menu-item label, default -0.5px)
 *
 * Invariants pinned here, all load-bearing:
 *
 *   1. every knob exists with its measured default and is CONSUMED by
 *      the family's glyph seats (a knob nobody reads would silently
 *      strand the next host tuning it);
 *   2. the button knob is guarded: the icon-only square and the
 *      label-collapse faces carry no label, so their lone glyph stays
 *      box-centered;
 *   3. the shift rides `translate`, never `transform` — the button
 *      transition's transform leg must stay host-owned;
 *   4. the menu-item default is the measured-correct NEGATIVE half
 *      pixel, and the label mixin still binds it.
 *
 * Assertions run on the COMPILED sheets, never on source text (the
 * surfaceBlurKnob precedent): the compiled output is what a host ships.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { compile } from "sass";

const here = dirname(fileURLToPath(import.meta.url));
const loadPaths = [here, join(here, "..", "styles")];

const btnCss = compile(join(here, "HkButton.scss"), { loadPaths }).css;
const tagCss = compile(join(here, "HkTag.scss"), { loadPaths }).css;
const pillCss = compile(join(here, "HkStatusPill.scss"), { loadPaths }).css;
const menuItemSheet = readFileSync(join(here, "_menu-item.scss"), "utf8");

/** Loud comments sit between rules and inside selector preludes — strip
 *  them so exact-selector needles see the browser's view. */
function stripComments(css: string): string {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^@charset\s+"[^"]*";\s*/, "");
}

/** Full text (selector + body) of the first rule whose SELECTOR matches
 *  every needle (order-free, whitespace-insensitive, trimmed) — the
 *  guards live in selectors and the knobs in bodies, so the assertions
 *  want both. */
function ruleText(cssInput: string, needles: string[]): string | null {
  const css = stripComments(cssInput);
  const rules = css.match(/[^{}]+\{[^{}]*\}/g) ?? [];
  for (const rule of rules) {
    const brace = rule.indexOf("{");
    const selector = rule.slice(0, brace).trim();
    if (needles.every((n) => new RegExp(n.replace(/\s+/g, "\\s*")).test(selector))) {
      return rule;
    }
  }
  return null;
}

describe("glyph-label optical alignment knobs", () => {
  it("routes the button glyph seats through --hk-btn-glyph-optical", () => {
    expect(btnCss).toContain("--hk-btn-glyph-optical: 0.5px");
    const rule = ruleText(btnCss, [
      "\\.hk-btn:not\\(\\.hk-btn-icon-only\\)",
      "> svg",
      "\\.hk-btn-icon",
      "\\.hk-btn-suffix",
    ]);
    expect(rule, "the guarded seat rule must exist").not.toBeNull();
    expect(rule).toContain("translate: 0 var(--hk-btn-glyph-optical)");
    // The label-less faces must NOT be caught by the guarded rule.
    for (const face of ["icon-only", "label-collapse-sm", "label-collapse-xl"]) {
      expect(rule).toContain(`:not(.hk-btn-${face})`);
    }
    // The guarded selector must never appear WITHOUT the icon-only guard.
    const unguarded = btnCss.match(/[^{}]+\.hk-btn-suffix[^{}]*\{[^{}]*var\(--hk-btn-glyph-optical\)[^{}]*}/g) ?? [];
    for (const r of unguarded) {
      expect(r).toContain(":not(.hk-btn-icon-only)");
    }
  });

  it("keeps the icon-only square free of the optical shift", () => {
    const iconOnly = ruleText(btnCss, ["^\\.hk-btn-icon-only$"]);
    expect(iconOnly, "icon-only rule must exist").not.toBeNull();
    expect(iconOnly).toContain("padding: 0");
    expect(iconOnly).not.toContain("translate");
  });

  it("does not put the shift on the transform axis the transition owns", () => {
    const opticalRules = btnCss.match(/[^{}]+\{[^{}]*var\(--hk-btn-glyph-optical\)[^{}]*}/g) ?? [];
    expect(opticalRules.length).toBeGreaterThan(0);
    for (const rule of opticalRules) {
      expect(rule).toContain("translate:");
      expect(rule).not.toMatch(/transform\s*:/);
    }
  });

  it("widens the xs rung for CJK labels", () => {
    const xs = ruleText(btnCss, ["^\\.hk-btn-xs$"]);
    expect(xs, "xs size rule must exist").not.toBeNull();
    expect(xs).toContain("padding: var(--space-4) var(--space-12)");
  });

  it("routes the tag glyph seat and slot svg through --hk-tag-glyph-optical", () => {
    expect(tagCss).toContain("--hk-tag-glyph-optical: 0.25px");
    const rule = ruleText(tagCss, ["\\.hk-tag \\.hk-tag-icon", "\\.hk-tag > svg"]);
    expect(rule, "the tag seat rule must exist").not.toBeNull();
    expect(rule).toContain("translate: 0 var(--hk-tag-glyph-optical)");
    const md = ruleText(tagCss, ["^\\.hk-tag$"]);
    expect(md).toContain("padding: var(--space-2, 2px) var(--space-10, 10px)");
    const sm = ruleText(tagCss, ["\\.hk-tag-sm"]);
    expect(sm).toContain("padding: 1px var(--space-8, 8px)");
  });

  it("shifts the status pill LED through its knob", () => {
    expect(pillCss).toContain("--hk-status-pill-dot-optical: 0.5px");
    const rule = ruleText(pillCss, ["^\\.hk-status-pill-dot$"]);
    expect(rule, "the dot rule must exist").not.toBeNull();
    expect(rule).toContain("translate: 0 var(--hk-status-pill-dot-optical)");
  });

  it("defaults the menu-item label shift to the measured -0.5px", () => {
    expect(menuItemSheet).toContain("--hk-menu-item-optical: -0.5px;");
    expect(menuItemSheet).not.toContain("--hk-menu-item-optical: 0.5px;");
    const labelMixin = menuItemSheet.slice(
      menuItemSheet.indexOf("@mixin label"),
      menuItemSheet.indexOf("@mixin divider"),
    );
    expect(labelMixin).toContain("top: var(--hk-menu-item-optical)");
  });
});