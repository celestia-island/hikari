/**
 * Source contract for the emergency band's THEME SURFACE (user direction
 * 2026-12-16: a theme package re-points values, it never out-specifies
 * component rules).
 *
 * Two shapes of hook live in HkEmergencyAlert.scss and they must not
 * drift into each other:
 *
 *  · the SEVERITY family (`--hk-emergency-tone / line / line-soft /
 *    edge-glow / wash / band-bg / scrim`) is DECLARED on `.hk-emergency`
 *    — a theme re-points it there, per band state;
 *  · the MATERIAL + MOTION family is read as `var(--…, fallback)` at the
 *    use site and is declared NOWHERE. That is the whole point: a custom
 *    property declared on the component's own root silently beats an
 *    inherited value, so a theme's `:root[data-theme] { --x: … }` would
 *    do nothing. Use-site fallbacks inherit.
 *
 * The reduced-motion kill switches close the sheet: they set the
 * PROPERTIES to none after every var-driven rule, so no re-pointed value
 * outlives them.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

function stripComments(raw: string): string {
  return raw
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|\s)\/\/.*$/gm, "$1");
}

function sheet(): string {
  return stripComments(readFileSync(join(here, "HkEmergencyAlert.scss"), "utf-8"));
}

function tsx(): string {
  return readFileSync(join(here, "HkEmergencyAlert.tsx"), "utf-8");
}

function floor(): string {
  return readFileSync(join(here, "HkEmergencyIcon.tsx"), "utf-8");
}

/** The material + motion family: use-site fallbacks, declared nowhere. */
const USE_SITE_VARS = [
  "band-texture",
  "band-texture-size",
  "band-texture-position",
  "band-texture-repeat",
  "band-border-top",
  "band-border-bottom",
  "band-shadow",
  "hairline",
  "hairline-glow",
  "scrim-filter",
  "icon-radius",
  "icon-bg",
  "icon-border",
  "icon-shadow",
  "icon-idle",
  "edge-idle",
  "kicker-font",
  "kicker-tracking",
  "title-font",
  "title-weight",
  "title-tracking",
  "action-bg",
  "action-border",
  "action-color",
  "action-hover-filter",
  "action-hover-bg",
  "action-hover-shadow",
  "fade-duration",
  "fade-ease",
  "band-transition",
  "enter-transform",
  "enter-filter",
  "enter-opacity",
  "enter-origin",
];

/** The severity family: declared on the layer, re-pointed per state. */
const DECLARED_VARS = ["tone", "line", "line-soft", "edge-glow", "wash", "band-bg", "scrim"];

function escape(value: string): string {
  return value.replace(/[.*+?^{}()|[\]\\]/g, "\\$&");
}

describe("emergency alert theme surface", () => {
  it("reads every material + motion hook as a use-site fallback", () => {
    const css = sheet();
    for (const name of USE_SITE_VARS) {
      const pattern = new RegExp(`var\\(--hk-emergency-${escape(name)},`);
      expect(css, `--hk-emergency-${name} must be consumed as var(--…, fallback)`).toMatch(pattern);
    }
  });

  it("declares the material + motion family NOWHERE, so root re-points inherit", () => {
    const css = sheet();
    for (const name of USE_SITE_VARS) {
      const pattern = new RegExp(`--hk-emergency-${escape(name)}\\s*:`);
      expect(
        css.match(pattern),
        `--hk-emergency-${name} must not be declared (a declaration on .hk-emergency beats an inherited root value)`,
      ).toBeNull();
    }
    // Positive control on the same regex family: the severity family IS
    // declared — so the zero above is a real absence, not a blind pattern.
    for (const name of DECLARED_VARS) {
      expect(css, `--hk-emergency-${name} is the declared family`).toMatch(
        new RegExp(`--hk-emergency-${escape(name)}\\s*:`),
      );
    }
  });

  it("the band's paint stack takes the theme texture above the wash over the colour", () => {
    const css = sheet();
    const band = css.match(/\.hk-emergency-band\s*{([^}]*)}/);
    expect(band, "the band rule").not.toBeNull();
    expect(band![1]).toMatch(/background-image:\s*var\(--hk-emergency-band-texture, none\),/);
    expect(band![1]).toContain("background-color: var(--hk-emergency-band-bg);");
    // The tone wash stays derived from the severity LINE between the two.
    expect(band![1]).toMatch(/linear-gradient\(to bottom, var\(--hk-emergency-wash\)/);
  });

  it("the glyph is a decor slot fed the severity; the triangle lives only in the floor", () => {
    const component = tsx();
    expect(component).not.toContain("TriangleAlert");
    expect(component).toContain('<HkThemeDecor slot="emergency.icon" decorProps={{ severity: item.severity }} />');
    expect(component).toContain('class="hk-emergency-icon" aria-hidden="true"');
    const floorSource = floor();
    expect(floorSource).toContain("<TriangleAlert size={32} />");
    expect(floorSource).toMatch(/severity:\s*\{\s*type: String as PropType<"danger" \| "warning">/);
  });

  it("reduced motion sets the properties to none AFTER every var-driven rule", () => {
    const css = sheet();
    const iconIdle = css.lastIndexOf("animation: var(--hk-emergency-icon-idle");
    const edgeIdle = css.lastIndexOf("animation: var(--hk-emergency-edge-idle");
    const bandTransition = css.lastIndexOf("transition: var(--hk-emergency-band-transition");
    expect(iconIdle, "the icon idle hook").toBeGreaterThan(0);
    expect(edgeIdle, "the edge idle hook").toBeGreaterThan(0);
    expect(bandTransition, "the band transition hook").toBeGreaterThan(0);
    // Two kill switches (OS media query + .reduce-motion class), each
    // closing with one grouped `animation: none` and one grouped
    // `transition: none` — all after the hooks.
   const kills = [...css.matchAll(/animation: none;/g)].map((m) => m.index ?? -1);
   const transitionKills = [...css.matchAll(/transition: none;/g)].map((m) => m.index ?? -1);
    expect(kills.length).toBeGreaterThanOrEqual(2);
    expect(transitionKills.length).toBeGreaterThanOrEqual(2);
    for (const k of kills) expect(k).toBeGreaterThan(Math.max(iconIdle, edgeIdle));
    for (const k of transitionKills) expect(k).toBeGreaterThan(bandTransition);
  });
});
