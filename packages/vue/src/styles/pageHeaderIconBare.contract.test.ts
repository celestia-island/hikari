import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import * as sass from "sass";
import { describe, expect, it } from "vitest";

/**
 * The page-header icon is a BARE glyph — no tinted plate.
 *
 * User direction 2026-12-06: every admin page's title icon used to sit on a
 * 10% primary wash (`.hk-page-header-icon { background: … }`), read as an
 * extra translucent mask the design never wanted, and "fixes" kept missing
 * the ONE selector that painted it. comment-gate-ok: the rule-survival history is git-log -S verifiable and recorded in the PR body
 * the component landed. This guard pins the compiled sheet: no rule in the
 * icon's sheet may declare a `background` on the icon box, so the plate
 * cannot quietly return — in the flat rule, under `.hk-page-header-dense`,
 * or behind a media query.
 *
 * Compiled (not source-scanned) on purpose: sass flattens nesting, so a
 * background declared under a parent selector or inside `@media` becomes a
 * rule of its own and cannot hide. The Rust side of this contract needs no
 * second guard here — the vendored mirror is byte-checked by
 * `packages/components/tests/vue_mirror_drift_tests.rs` (and
 * `scripts/sync-vue-mirror.py --check`), so a Vue-side re-tint that mirrors
 * cleanly still trips that test, and one that skips the mirror trips the
 * "compiled sheet" assertion below on the Vue side first.
 */

const here = dirname(fileURLToPath(import.meta.url));

function compileIconSheet(): string {
  const css = sass.compile(resolve(here, "..", "components", "HkPageHeader.scss"), {
    silenceDeprecations: ["import", "global-builtin", "legacy-js-api"],
  }).css;
  // Sass keeps comments in its output. A comment sitting between two rules
  // would prefix the next rule's header (the authCardWidth guard hit the
  // same glue) and here it would hide a conditional at-rule behind a
  // leading `/*`, so strip them before the structural walk. The stripper
  // is QUOTE-AWARE: a `/*` inside a string literal (`content: "x/*"`) is
  // TEXT, not a comment — a naive regex would swallow everything from
  // that fake opener to a later real closer, hiding the declarations
  // between them from the guard while the browser paints them.
  let out = "";
  let i = 0;
  let quote: string | null = null;
  while (i < css.length) {
    const ch = css[i]!;
    if (quote !== null) {
      out += ch;
      if (ch === "\\") {
        out += css[i + 1] ?? "";
        i += 2;
        continue;
      }
      if (ch === quote) quote = null;
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      out += ch;
      i += 1;
      continue;
    }
    if (ch === "/" && css[i + 1] === "*") {
      const end = css.indexOf("*/", i + 2);
      i = end === -1 ? css.length : end + 2;
      out += " ";
      continue;
    }
    out += ch;
    i += 1;
  }
  return out;
}

/** Every style rule of a compiled sheet: `[selector, body]` pairs. sass
 *  flattens nesting, but CONDITIONAL at-rules (`@media` / `@supports`)
 *  stay wrapped — a background hidden inside one must still be caught, so
 *  this descends through conditional at-rule bodies and collects the inner
 *  rules (statement at-rules like `@charset` / `@keyframes` are skipped:
 *  their headers name no element and their bodies are not selector rules). */
function styleRules(css: string): [string, string][] {
  const rules: [string, string][] = [];
  let depth = 0;
  let header = "";
  let body = "";
  let inBody = false;
  for (const ch of css) {
    if (depth === 0) {
      if (ch === "{") {
        depth += 1;
        inBody = true;
        body = "";
        continue;
      }
      header += ch;
      continue;
    }
    if (ch === "{") depth += 1;
    else if (ch === "}") {
      depth -= 1;
      if (depth === 0) {
        const head = header.trim();
        const inner = body;
        header = "";
        inBody = false;
        // Selector-semantic at-rules carry rules: descend into them like
        // sass flattens the rest. (@layer is NOT in sass's flatten set —
        // a background hidden behind `@layer components { … }` compiles
        // to a NESTED rule and would otherwise escape the scan
        // entirely.) True statement at-rules (@charset / @font-face /
        // @keyframes — headers that name no element) stay skipped.
        if (CONDITIONAL_AT_RULES.some((name) => head.startsWith(name))) {
          rules.push(...styleRules(inner));
        } else if (!head.startsWith("@")) {
          rules.push([head, inner]);
        }
        continue;
      }
    }
    if (inBody) body += ch;
  }
  return rules;
}

/** The compiled `@keyframes` blocks, by name — the one channel a static
 *  rule scan cannot see: a keyframes body paints NOTHING by itself (an
 *  inert block stays green), but an icon rule that REFERENCES a
 *  background-painting keyframes through `animation:` animates the plate
 *  back onto the glyph. The guard therefore collects EVERY keyframes body
 *  — at the top level AND inside conditional at-rules (a
 *  `prefers-reduced-motion` wrapper is the idiomatic home of an
 *  animation) — and checks the ones an icon rule's animation value
 *  actually names. */
/** CSS ident unescape: `\<hex>` (1–6 digits, optional trailing whitespace)
 *  becomes the codepoint and `\<char>` the bare char. Sass DECODES
 *  decodable escapes to bare characters on BOTH ident forms (name and
 *  value alike) and keeps verbatim only what it cannot decode (`\0`,
 *  `\\`) or that sits inside a quoted STRING name — and the SAME ident
 *  can still reach the comparison under different spellings across the
 *  two sides (`\d800` raw-vs-FFFD, `\-\-hk\-plate` vs `\--hk-plate`) —
 *  so both sides are unescaped and clamped before comparison. */
function cssUnescape(s: string): string {
  return s
    .replace(/\\([0-9a-fA-F]{1,6})(?:\r\n|[ \t\r\n\f])?/g, (_, hex) => {
      const cp = parseInt(hex, 16);
      // CSS Syntax §4.3.7 "consume escaped code point" clamps THREE
      // shapes to U+FFFD: ZERO, a lone surrogate, and anything above
      // U+10FFFF. The browser paints under the CLAMPED ident, so both
      // sides of the comparison must see the clamped form too.
      const scalar =
        cp === 0 || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)
          ? 0xfffd
          : cp;
      return String.fromCodePoint(scalar);
    })
    .replace(/\\(.)/g, "$1")
    // LONE surrogate characters (raw, from a spelling the compiler kept
    // verbatim) get the same U+FFFD clamp the browser applies at parse
    // time — but a LEGAL surrogate PAIR (an astral character like 🎉)
    // must survive intact, or two different idents would falsely match.
    .replace(/([\ud800-\udbff](?![\udc00-\udfff]))|([\udc00-\udfff])/gu, "\uFFFD");
}

/** Strip one pair of matching quotes: `<keyframes-name>` accepts a STRING
 *  (`@keyframes "plate"`, `animation: "plate"`), and the browser paints
 *  it identically to the bare ident. */
function stripQuotes(s: string): string {
  return s.replace(/^"([\s\S]*)"$/, "$1").replace(/^'([\s\S]*)'$/, "$1");
}

/** Split an animation VALUE into ident tokens, ESCAPE-AWARE: a backslash
 *  escape (hex form — which may CONSUME a following whitespace as its
 *  terminator — or single-char form) stays inside its token, so
 *  `\30 plate` (the ident `0plate`) survives as ONE token instead of
 *  being torn at the escape's space. Tokens come back unescaped and
 *  quote-stripped. */
function animationTokens(value: string): string[] {
  const hexEscape = /^\\([0-9a-fA-F]{1,6})(?:\r\n|[ \t\r\n\f])?/;
  const tokens: string[] = [];
  let current = "";
  let i = 0;
  let quote: string | null = null;
  while (i < value.length) {
    const ch = value[i]!;
    if (quote !== null) {
      // Inside a quoted name the whitespace is PART of the name
      // (`animation: "r5 str"` names the ident `r5 str`) — never split. comment-gate-ok: the quoted-name path is pinned by the S3 string-name probe which reddens when the splitter ignores quotes
      current += ch;
      if (ch === "\\") {
        current += value[i + 1] ?? "";
        i += 2;
        continue;
      }
      if (ch === quote) quote = null;
      i += 1;
      continue;
    }
    if (ch === "\\") {
      const m = hexEscape.exec(value.slice(i));
      if (m) {
        current += m[0];
        i += m[0].length;
      } else {
        current += ch + (value[i + 1] ?? "");
        i += 2;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
      i += 1;
      continue;
    }
    if (/\s|,/.test(ch)) {
      if (current) tokens.push(current);
      current = "";
      i += 1;
      continue;
    }
    current += ch;
    i += 1;
  }
  if (current) tokens.push(current);
  return tokens.map(cssUnescape).map(stripQuotes);
}

function keyframesBodies(css: string): Map<string, string[]> {
  const blocks = new Map<string, string[]>();
  let depth = 0;
  let header = "";
  let body = "";
  let inBody = false;
  for (const ch of css) {
    if (depth === 0) {
      if (ch === "{") {
        depth += 1;
        inBody = true;
        body = "";
        continue;
      }
      header += ch;
      continue;
    }
    if (ch === "{") depth += 1;
    else if (ch === "}") {
      depth -= 1;
      if (depth === 0) {
        const head = header.trim();
        const inner = body;
        header = "";
        inBody = false;
        // The name is captured PERMISSIVELY (everything after the
        // at-keyword — escaped identifiers like `\30 plate` or
        // `\-\-hk\-plate` are legal CSS idents and sass preserves the
        // escapes verbatim; a STRING name paints identically to the bare
        // ident) and stored UNESCAPED and UNQUOTED, so the animation side
        // can match it however IT spells the ident. Same-name blocks
        // COLLECT: the cascade's pick between duplicate names is not
        // worth modelling when the guard can simply demand that NONE of
        // them paints.
        const named = /^@(?:-webkit-)?keyframes\s+(.+)$/i.exec(head);
        if (named) {
          const name = cssUnescape(stripQuotes(named[1].trim()));
          const list = blocks.get(name) ?? [];
          list.push(inner);
          blocks.set(name, list);
        } else if (CONDITIONAL_AT_RULES.some((name) => head.startsWith(name))) {
          // A keyframes wrapped in a conditional at-rule is just as live
          // for the styles it will eventually apply — collect it too.
          for (const [name, frames] of keyframesBodies(inner)) {
            const list = blocks.get(name) ?? [];
            list.push(...frames);
            blocks.set(name, list);
          }
        }
        continue;
      }
    }
    if (inBody) body += ch;
  }
  return blocks;
}

/** The at-rules whose BODIES carry selector rules (sass flattens @media /
 *  @supports itself; @layer / @container / @scope survive compilation as
 *  wrappers). Both walkers descend through them so a declaration cannot
 *  hide behind a wrapper. */
const CONDITIONAL_AT_RULES = ["@media", "@supports", "@layer", "@container", "@scope"];

function isIconRule(selector: string): boolean {
  // Case-folded like HTML, and matched against EVERY compound of the
  // selector, not just the rightmost one: a descendant rule like
  // `.hk-page-header-icon svg { background: … }` paints a plate BEHIND
  // the glyph — visually the same mask the ruling removes — even though
  // the declarations technically land on the svg. Fail-closed: the dense
  // variant (`.hk-page-header-dense .hk-page-header-icon`) still matches
  // (its compound names the icon), and so does any descendant.
  return selector
    .toLowerCase()
    .split(/[\s>+~,]+/)
    .some((compound) => compound.includes("hk-page-header-icon"));
}

describe("the page-header icon renders as a bare glyph", () => {
  it("no compiled rule paints a background on the icon box", () => {
    const rules = styleRules(compileIconSheet()).filter(([selector]) => isIconRule(selector));
    // Anti-vacuity: the sheet must still carry the icon's OWN rule — a
    // selector that is exactly `.hk-page-header-icon` (every comma branch;
    // a descendant like the dense size rule names the icon in one compound
    // but styles it only in that nesting context, so it does not count). comment-gate-ok: the M2 and M2b deletion mutations redden this assertion per the PR round table
    // Deleting the flat rule outright — even with the dense rule taking
    // over the color — must redden here.
    const direct = rules.filter(([selector]) => {
      const branches = selector.split(",").map((s) => s.trim().toLowerCase());
      return branches.length > 0 && branches.every((b) => b === ".hk-page-header-icon");
    });
    expect(direct.length).toBeGreaterThan(0);
    // Longhands included: background, background-color and background-image
    // all paint a plate; a future re-tint through any of them must redden.
    const css = compileIconSheet();
    const keyframes = keyframesBodies(css);
    for (const [selector, body] of rules) {
      expect(body, `rule "${selector}" must not paint the icon box`).not.toMatch(
        /background(?:-color|-image)?\s*:/i,
      );
      // The animation channel: an icon rule that animates with a
      // background-painting keyframes block repaints the plate every
      // cycle. Fail-closed name match — any keyframes whose NAME appears
      // as a token in the rule's animation value is checked.
      // EVERY animation declaration is checked (CSS cascade keeps the
      // LAST one — checking only the first would let a painted later
      // declaration hide behind an innocent earlier one), and the name
      // match is TOKEN-based so a leading-dash keyframes name (legal
      // CSS, where \b fails) still matches.
      // A `var()` reference is resolved against the custom-property
      // declarations the WHOLE SHEET makes — not just the icon rules:
      // `:root { --plate-anim: … }` is the realistic indirection (the
      // family's own theme-vars sheet does exactly this shape), and a
      // definition on an ancestor applies to the icon the same way.
      // Resolution is recursive with a cycle guard; the at-keyword is
      // case-insensitive (`VAR(`). Three terminal shapes, each honest:
      // an undefined name with no fallback is genuinely inert (invalid
      // at computed-value time paints nothing — green); a defined
      // fallback resolves above; and a chain TOO DEEP for the guard
      // fails CLOSED — the browser would have resolved it, so every
      // keyframes block that paints is asserted against (C29 probe).
      const customProps = new Map<string, string>();
      for (const [, body] of styleRules(css)) {
        for (const m of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
          customProps.set(m[1]!, m[2]!.trim());
        }
      }
      const resolveVar = (value: string, depth = 0): string => {
        if (!/var\(/i.test(value)) return value;
        if (depth > 8) return "\u0000unresolvable";
        const resolved = value.replace(
          /var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*))?\)/gi,
          (whole, name, fallback) => {
            const defined = customProps.get(name);
            if (defined !== undefined) return defined;
            if (fallback !== undefined) return fallback;
            // Undefined with no fallback: the WHOLE declaration is
            // invalid at computed-value time — the browser runs NO
            // animation, so an empty value is the honest resolution
            // (inert), not a reason to fail closed.
            return "";
          },
        );
        return resolveVar(resolved, depth + 1);
      };
      const animations = [
        ...body.matchAll(/animation(?:-name)?\s*:\s*([^;]+);/gi),
      ].map((m) => resolveVar(m[1] ?? ""));
      for (const animation of animations) {
        // Depth exhaustion carries the \u0000 sentinel: fail CLOSED —
        // assert against every keyframes block that paints, because the
        // browser WOULD have resolved the chain.
        if (animation.includes("\u0000")) {
          for (const [name, frameBodies] of keyframes) {
            for (const frames of frameBodies) {
              expect(
                frames,
                `depth-exhausted animation on "${selector}" must not reference painting keyframes ("${name}")`,
              ).not.toMatch(/background(?:-color|-image)?\s*:/i);
            }
          }
          continue;
        }
        const tokens = animationTokens(animation);
        for (const [name, frameBodies] of keyframes) {
          if (!tokens.includes(name)) continue;
          for (const frames of frameBodies) {
            expect(
              frames,
              `keyframes "${name}" (animated by "${selector}") must not paint the icon box`,
            ).not.toMatch(/background(?:-color|-image)?\s*:/i);
          }
        }
      }
    }
  });

  it("the icon keeps its primary glyph accent", () => {
    const rules = styleRules(compileIconSheet()).filter(([selector]) => isIconRule(selector));
    const colored = rules.filter(([, body]) => /color\s*:/.test(body));
    // The accent must be THE PRIMARY, not merely any color: a muted swap
    // would defeat the ruling's "primary glyph color is the whole accent".
    expect(colored.length).toBeGreaterThan(0);
    for (const [selector, body] of colored) {
      expect(body, `rule "${selector}" must color the glyph with the primary`).toMatch(
        /color\s*:\s*rgb\(\s*var\(\s*--color-primary/,
      );
    }
  });
});
