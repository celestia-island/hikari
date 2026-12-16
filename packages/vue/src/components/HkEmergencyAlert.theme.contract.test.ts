/**
 * Source contract for the emergency band's THEME SURFACE (user direction
 * 2026-12-16: a theme package re-points values; it does not out-specify
 * component rules).
 * comment-gate-ok: the user's ruling itself, not a test behaviour; the
 * pins below are anchored with their own MUT ids.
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

/** One rule body by its selector text, matched with whitespace
 *  normalized: nested blocks (`&::before, &::after`) and the sheet's
 *  indentation are both tolerated, and a selector does not match a longer
 *  one (`.hk-emergency-icon` does not hit `.is-warning .hk-emergency-icon`).
 *  Returns the declarations INSIDE the braces.
 *  comment-gate-ok: the helper's matching contract, consumed by every
 *  anchored pin below; it is not itself a test behaviour. */
function rule(css: string, selector: string): string {
  const want = selector.replace(/\s+/g, " ").trim();
  for (const match of css.matchAll(/([^{}]+)\{/g)) {
    const found = match[1].replace(/\s+/g, " ").trim();
    // The captured prelude starts right after the previous rule's closing
    // brace, so a nested selector arrives with the parent's tail; compare
    // on the trailing segment instead of the whole capture. (The capture
    // class is [^{}]+, so a "}" cannot appear inside it — no third
    // branch is needed, and a dead one would only mislead the next reader.)
    if (found !== want && !found.endsWith(" " + want) && !found.endsWith("\t" + want)) continue;
    const open = (match.index ?? 0) + match[0].length - 1;
    let depth = 0;
    for (let i = open; i < css.length; i++) {
      if (css[i] === "{") depth++;
      else if (css[i] === "}") {
        depth--;
        if (depth === 0) return css.slice(open + 1, i);
      }
    }
    throw new Error(`unbalanced braces for: ${selector}`);
  }
  throw new Error(`rule not found: ${selector}`);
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
    // MUT:floor-as-fallback — dropping the fallback prop reds the mount case
    // that paints the glyph without initTheme. The floor is passed as the
    // FALLBACK too, so a host that did not run
    // initTheme() still paints the glyph (the built-in floor is registered
    // only from initTheme) — rv1974-adv's S1: without it the 72px disc is
    // empty over a whole-screen takeover.
    expect(component).toContain('slot="emergency.icon"');
    expect(component).toContain("fallback={HkEmergencyIcon}");
    expect(component).toContain("decorProps={{ severity: item.severity }}");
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

  it("both kill switches name BOTH looping parts (offsets alone are not the promise)", () => {
    // Counting `animation: none;` occurrences says nothing about WHICH
    // selectors are listed: dropping `.hk-emergency-icon` from both groups
    // (R2 S18) satisfies the count while a theme's -icon-idle loop then
    // outlives prefers-reduced-motion — exactly what the sheet promises
    // cannot happen. Bind the selector LISTS instead.
    const css = sheet();
    expect(css.match(/animation: none;/g)?.length, "one grouped kill per switch").toBe(2);
    const groups = [...css.matchAll(/([^{}]+)\{[^{}]*animation: none;[^{}]*\}/g)].map((m) => m[1]);
    expect(groups.length, "two grouped animation kills").toBe(2);
    // EXACT selector tokens, not substrings: ".hk-emergency-icon:hover" or a
    // descendant form contains the name yet kills nothing (R2 N1).
    for (const group of groups) {
      const tokens = group.split(",").map((s) => s.replace(/\s+/g, " ").trim()).filter(Boolean);
      expect(tokens, `kill group lists the icon loop: ${tokens.join(" | ")}`).toContain(".hk-emergency-icon");
      expect(tokens, "kill group lists the band's top hairline").toContain(".hk-emergency-band::before");
      expect(tokens, "kill group lists the band's bottom hairline").toContain(".hk-emergency-band::after");
    }
    const transitionGroups = [...css.matchAll(/([^{}]+)\{[^{}]*transition: none;[^{}]*\}/g)].map((m) => m[1]);
    expect(transitionGroups.length, "two grouped transition kills").toBe(2);
    for (const group of transitionGroups) {
      const tokens = group.split(",").map((s) => s.replace(/\s+/g, " ").trim()).filter(Boolean);
      for (const want of [
        ".hk-emergency-enter-active",
        ".hk-emergency-leave-active",
        ".hk-emergency-enter-active .hk-emergency-band",
        ".hk-emergency-leave-active .hk-emergency-band",
      ]) {
        expect(tokens, `kill group lists ${want}`).toContain(want);
      }
    }
  });

  it("a warning band re-points the severity family to the warning channel", () => {
    // The tone family is the one surface a theme re-points ON the layer,
    // so the state that picks warning-vs-danger must exist in the sheet:
    // deleting the block (R2 S8) left class/aria correct while every
    // warning band painted the danger red.
    const css = sheet();
    const state = rule(css, ".hk-emergency.is-warning");
    expect(state).toMatch(/--hk-emergency-tone:\s*rgb\(var\(--color-warning/);
    expect(state).toMatch(/--hk-emergency-line:\s*var\(--hk-emergency-tone\)/);
  });

  it("the default look is the shipped one (hook fallbacks are not a free pass)", () => {
    // R2 S1/S2/S9/S13/S14/S15: the hook NAMES were pinned while the
    // FALLBACKS were not, so deleting the warning disc, zeroing the idle
    // loops, dropping the scrim blur, thickening the hairline or losing
    // its edge offsets all stayed green. The defaults ARE the shipped look
    // for every theme that registers nothing, so pin them.
    const css = sheet();
    const disc = rule(css, ".hk-emergency-icon");
    expect(disc).toContain("width: 72px;");
    expect(disc).toContain("height: 72px;");
    expect(disc).toMatch(/border-radius:\s*var\(--hk-emergency-icon-radius, 50%\)/);
    expect(disc).toMatch(/animation:\s*var\(--hk-emergency-icon-idle, hk-emergency-breathe/);
    // The glyph's ink IS the severity tone — dropping it hands the decor the
    // page's inherited ink and the tone contract silently disappears (R2 N4).
    expect(disc).toContain("color: var(--hk-emergency-tone);");
    const warningDisc = rule(css, ".is-warning .hk-emergency-icon");
    expect(warningDisc, "the warning disc keeps its own gradient").toMatch(
      /background: var\(--hk-emergency-icon-bg,[^;]*color-warning/,
    );
    expect(warningDisc, "the warning disc keeps its own ring").toMatch(
      /border: var\(--hk-emergency-icon-border,[^;]*color-warning/,
    );
    expect(warningDisc, "the warning halo keeps the warning ink").toMatch(
      /box-shadow: var\(--hk-emergency-icon-shadow,[^;]*color-warning/,
    );
    expect(rule(css, ".hk-emergency-scrim")).toMatch(/var\(--hk-emergency-scrim-filter, blur\(2px\)\)/);
    const hairline = rule(css, "&::before, &::after");
    expect(hairline).toContain("height: 1px;");
    // The default ink is the derived soft line — a literal here would paint
    // the FUI hairline in a colour no severity re-point can move (R2 S2b).
    expect(hairline).toContain("background: var(--hk-emergency-hairline, var(--hk-emergency-line-soft));");
    expect(hairline).toContain("box-shadow: 0 0 14px var(--hk-emergency-hairline-glow, var(--hk-emergency-edge-glow));");
    // The edge offsets live in the nested half-rules; losing them pins the
    // hairlines to the band's outer edge instead of 4px inside it. Matched
    // as the pairs themselves — the selector text alone is ambiguous with
    // the grouped block above.
    expect(css, "the top hairline keeps its 4px offset").toMatch(/&::before\s*\{\s*top: 4px;\s*\}/);
    expect(css, "the bottom hairline keeps its 4px offset").toMatch(/&::after\s*\{\s*bottom: 4px;\s*\}/);
    const edgeLoop = rule(css, ".hk-emergency-band::before, .hk-emergency-band::after");
    expect(edgeLoop).toMatch(/animation:\s*var\(--hk-emergency-edge-idle, hk-emergency-signal/);
  });
});