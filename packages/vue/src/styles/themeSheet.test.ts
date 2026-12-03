import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import * as sass from "sass";
import { describe, expect, it } from "vitest";

/**
 * Theme sheet reachability guard (2026-12-03).
 *
 * `theme/theme.scss` carries two assets no other sheet carries, behind one
 * entry point:
 *   · the component-local essentials — the `--hk-pop-*` pop-motion family
 *     (every other sheet resolves it with a `var(…, fallback)` at the use
 *     site, so this sheet is what makes the fallbacks a family), the
 *     static `--hk-z-*` popup fallbacks (the names also appear in the
 *     scale sheet, whose values already agree) and the
 *     `html[data-css-animations="0"]` global switch, and
 *   · the mode-keyed `color-scheme` rules that make native controls, the
 *     canvas and the viewport scrollbar follow `data-mode`.
 *
 * It used to carry neither of those to a host: nothing under
 * `src/styles/index.scss` `@use`d it — a host importing
 * "@celestia-island/hikari/styles" got none of these rules. Measured on arona before its host-side fix: html and body both computed `color-scheme: normal`, so the canvas and the viewport scrollbar stayed light on a dark page — comment-gate-ok: external reading from the arona host; no in-repo mutation can reproduce it
 * The rules that did exist hung them on `body`, so even a host that
 * reached the sheet by some other path kept `html` at `normal` —
 * canvas and viewport scrollbar stayed light on a dark page.
 * The arona reading above is an external observation and carries its own
 * comment-gate-ok directive.
 *
 * The contract under test, per half:
 *   - the canonical composition loads the theme sheet (so the rules ship);
 *   - the compiled composition carries BOTH mode arms on the root element
 *     — `color-scheme` inherits, so one root arm covers body, descendants,
 *     canvas and the viewport scrollbar — and carries NO arm scoped to
 *     `body` (the H-b defect shape: it left `html` at `normal` and the
 *     canvas / viewport scrollbar light on a dark page);
 *   - the composition still carries the sheet's own tokens (the pop-motion
 *     family and the animation switch), so a future edit that drops the
 *     `@use` to "slim" the entry reds here instead of silently detaching
 *     every component's pop-motion fallback from its declared home.
 *
 * Mutation anchors, one entry each; this list is the lookup surface for
 * the PR's verification record:
 *   MUT:h-cs-drop-use — delete `@use "../theme/theme.scss"` → 3 red
 *     (`is loaded by the canonical composition`, `pins both mode arms…`,
 *     `ships the sheet's tokens through the entry`).
 *   MUT:h-cs-body-arms — both arms back to `[data-mode="…"] body` → red on
 *     `pins both mode arms…` and `carries no color-scheme arm scoped to body`.
 *   MUT:h-cs-swapped-value — light arm's value changed to `dark` → red on
 *     `pins both mode arms…` ("wrong value", the actual body echoed).
 *   MUT:h-cs-descendant-arm — append `[data-mode="light"] .hk-card { … }` →
 *     red on the set-equality assertion inside `pins both mode arms…`.
 *   MUT:h-cs-token-value-drift — `--hk-pop-in-duration` set to `180ms` → red
 *     on `ships the sheet's tokens through the entry`.
 *   MUT:h-cs-token-one-sided-drift — the theme copy's `--hk-z-toast` set to
 *     `3000` → red on `ships the sheet's tokens through the entry`, naming
 *     both declarations (the scale sheet still says 4000).
 *
 * Assertions run on the COMPILED sheet (compressed drops both comment
 * styles), so a commented-out rule cannot satisfy them.
 */

const stylesDir = resolve(dirname(fileURLToPath(import.meta.url)));
const srcDir = resolve(stylesDir, "..");

function read(path: string): string {
  return readFileSync(resolve(stylesDir, path), "utf8").replace(/\r\n/g, "\n");
}

function compileEntry(): string {
  return sass.compile(resolve(stylesDir, "index.scss"), {
    loadPaths: [
      srcDir,
      join(srcDir, "components"),
      stylesDir,
      join(stylesDir, "theme"),
    ],
    style: "compressed",
    silenceDeprecations: ["import", "global-builtin", "legacy-js-api"],
  }).css;
}

/** Selector -> declaration blocks, from the compiled entry sheet. */
function blocks(css: string): Array<{ selector: string; body: string }> {
  const out: Array<{ selector: string; body: string }> = [];
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    out.push({ selector: m[1].trim(), body: m[2] });
  }
  return out;
}

describe("theme sheet", () => {
  it("is loaded by the canonical composition", () => {
    // The entry must name it. `@use` is idempotent per module (sass loads a
    // module once even if several partials reach it), so a duplicate `@use`
    // cannot double the output — but a MISSING one is exactly how these
    // rules went unreachable for every host.
    const uses = read("index.scss")
      .split("\n")
      .map((line) => line.match(/^@use "([^"]+)"/)?.[1])
      .filter((spec): spec is string => Boolean(spec));
    const themeUses = uses.filter((spec) => spec === "../theme/theme.scss");
    expect(
      themeUses,
      `index.scss must @use ../theme/theme.scss; it currently uses ${JSON.stringify(uses)}`,
    ).toHaveLength(1);
  });

  it("pins both mode arms on the root element in the compiled entry", () => {
    const css = compileEntry();
    const schemeBlocks = blocks(css).filter((b) => b.body.includes("color-scheme"));
    // "Is this arm on the ROOT?" is an exact question, so it gets an exact
    // answer: the whole selector must normalize to exactly `[data-mode=…]`.
    // A substring search would also accept `[data-mode=dark] body` — the
    // H-b defect shape, and the very thing this guard exists to catch
    // (MUT:h-cs-body-arms) — so anything appended (a descendant, `body`, a
    // `html` prefix) is NOT a root arm; a stray descendant arm is caught by
    // the set-equality assertion at the end (MUT:h-cs-descendant-arm).
    // Sass normalizes bare words in an attribute selector and
    // drops redundant whitespace, so `[data-mode="dark"]`, `[data-mode=dark]`
    // and `[data-mode = "dark"]` all arrive as the same token; the quoted
    // form below is the one this assertion states, normalized the same way.
    const normalizeSelector = (selector: string) =>
      selector
        .replace(/\s+/g, " ")
        // Unquote the attribute value FIRST — `[data-mode=dark]` and
        // `[data-mode="dark"]` are the same selector and must compare equal.
        .replace(/=\??(["'])(.*?)\1/g, "=$2")
        .replace(/\s*([\[\]=])\s*/g, "$1")
        .replace(/\s+/g, " ")
        .trim();
    const rootArm = (mode: "dark" | "light") => {
      const stated = `[data-mode="${mode}"]`;
      const selector = normalizeSelector(stated);
      const candidates = schemeBlocks.filter(
        (b) => normalizeSelector(b.selector) === selector,
      );
      // The arm is a selector AND a value: `[data-mode="light"] { color-scheme:
      // dark }` is on the root with the right selector and still paints every
      // native control in the wrong mode, so a selector-only match would pass
      // on exactly the swapped-value regression this pin exists to catch
      // (MUT:h-cs-swapped-value).
      const value = new RegExp(`color-scheme\\s*:\\s*${mode}(?![a-z-])`);
      const arms = candidates.filter((b) => value.test(b.body));
      const reachFor = new RegExp(`\\[data-mode=(?:"|')?${mode}(?:"|')?\\]`);
      expect(
        arms.map((b) => `${b.selector} { ${b.body} }`),
        `the styles entry must carry exactly one arm whose WHOLE selector is ${stated}` +
          ` (the root element; not a descendant, not body — the arm must not be` +
          ` "${stated} body") and whose body declares color-scheme: ${mode}.` +
          (candidates.length > 0
            ? ` The entry does carry ${JSON.stringify(
                candidates.map((b) => `${b.selector} { ${b.body} }`),
              )} — wrong value.`
            : schemeBlocks.some((b) => reachFor.test(b.selector))
              ? ` The entry does carry ${mode} blocks, but on ${JSON.stringify(
                  schemeBlocks
                    .filter((b) => reachFor.test(b.selector))
                    .map((b) => b.selector),
                )} — not the root arm.`
              : ""),
      ).toHaveLength(1);
    };
    rootArm("dark");
    rootArm("light");
    // …and nothing else in the entry sets color-scheme at all: one arm per
    // mode, both on the root, nothing scoped to a descendant or body.
    expect(
      schemeBlocks.map((b) => b.selector).sort(),
      "the only color-scheme arms in the entry are the two root arms",
    ).toEqual(["[data-mode=dark]", "[data-mode=light]"]);
  });

  it("carries no color-scheme arm scoped to body", () => {
    // H-b: the arm used to be `[data-mode="dark"] body`, which leaves
    // `html` at `normal` — canvas and viewport scrollbar stay light.
    const css = compileEntry();
    const onBody = blocks(css).filter(
      (b) => b.body.includes("color-scheme:") && /(^|[\s,>+~])body\b/.test(b.selector),
    );
    expect(
      onBody.map((b) => b.selector),
      "color-scheme belongs on the root element, not on body",
    ).toEqual([]);
  });

  it("ships the sheet's tokens through the entry", () => {
    // Durable anti-regression: the pop-motion family is declared here (its
    // `--hk-pop-*` names occur nowhere else in the composition), and the z
    // names are declared here and in the scale sheet — so a future edit
    // that detaches the `@use` again reds on a token, not only on the
    // color-scheme arms (MUT:h-cs-drop-use).
    //
    // VALUES, not just names: components resolve these with a matching
    // `var(--hk-pop-in-duration, 0.2s)` fallback at every use site, so the
    // declared value and the fallback are one contract in two places — a
    // bare `--hk-pop-in-duration:` match would let the pair drift apart
    // silently (a 180ms declaration against a 0.2s fallback pops at two
    // different speeds depending on whether the sheet loaded), which is
    // MUT:h-cs-token-value-drift (see the header list).
    //
    // EVERY occurrence is judged, not "at least one": `toContain` on the
    // collected values would pass while one copy silently disagreed with
    // another. `--hk-z-toast` and `--hk-z-drag` each occur twice in today's
    // entry (theme + scale) and are the observable evidence for this
    // invariant; `--hk-breadcrumb-z` has a single declaration today, so the
    // one-sided-drift probe (MUT:h-cs-token-one-sided-drift) is what keeps
    // the rule honest for the names that would join them later.
    const css = compileEntry();
    const EXPECTED: Array<[token: string, value: string]> = [
      ["--hk-pop-in-duration", "0.2s"],
      ["--hk-pop-out-duration", "0.15s"],
      ["--hk-pop-in-transform-ease", "cubic-bezier(0.34, 1.56, 0.64, 1)"],
      ["--hk-pop-scale", "0.97"],
      ["--hk-pop-offset", "4px"],
      ["--hk-z-toast", "4000"],
      ["--hk-z-drag", "950"],
      ["--hk-breadcrumb-z", "2500"],
    ];
    // Compressed output keeps the space after the colon (`--x: 4000;`).
    const declared = (token: string) =>
      [...css.matchAll(new RegExp(`${token}:([^;}]+)`, "g"))].map((m) =>
        m[1].trim(),
      );
    for (const [token, value] of EXPECTED) {
      const values = declared(token);
      expect(
        [...new Set(values)],
        `every declaration of ${token} must be ${value}; the entry declares ` +
          `${JSON.stringify(values)} (empty = not declared at all — did the ` +
          `@use of ../theme/theme.scss go away?)`,
      ).toEqual([value]);
    }
    expect(
      css,
      "the styles entry must ship the global animation switch",
    ).toMatch(/html\[data-css-animations=(?:"|')?0(?:"|')?\]/);
  });
});
