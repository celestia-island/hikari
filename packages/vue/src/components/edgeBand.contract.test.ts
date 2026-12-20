import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import * as sass from "sass";
import { describe, expect, it } from "vitest";

/**
 * The edge-band family guard (ruling 2026-12-12): every foot-shaped
 * selector under src/ — at ANY nesting depth, inside at-rules and
 * partials included — sits in one of EXACTLY two states:
 *
 *   1. an edge band: its rule includes the shared band mixin
 *      (components/_edge-band.scss), which emits ONE padding:
 *      var(--hk-foot-inset, …) for all four sides plus the frame-pad
 *      cancels, states its family fallback explicitly as a string, and
 *      carries no hand-rolled padding of its own;
 *   2. exempted in EXEMPTIONS below with a reason that opens with its
 *      kind (edge band / content slot / layout hook / chrome) and says
 *      why it is not (yet) an eb.band.
 *
 * A new foot-shaped rule with hand-rolled padding lands in neither
 * state → red here. A rule that does BOTH (mixin + stale exemption) or
 * pads a corner by hand next to the mixin is red too. Keys are
 * occurrence-indexed (path::selector, then path::selector#2 for the
 * second occurrence of the same selector), so a NEW same-name rule
 * cannot silently inherit an existing exemption (rv2-mut round-2 r3).
 * The map is two-sided: stale keys are equally red.
 *
 * Known lexical limits (recorded, ledger edge-band-inset block):
 * interpolation-built foot class names, id/attribute/element foot
 * selectors are not in this inventory.
 */

const here = dirname(fileURLToPath(import.meta.url));
const srcDir = resolve(join(here, ".."));

/** Strip comments so pins match live declarations only — block
 *  comments, whole-line slashes and TRAILING slashes (a rule
 *  documentation comment on a declaration line must not read as a
 *  declaration; the colon guard keeps protocol URLs intact). */
function stripComments(src: string): string {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^[ \t]*\/\/.*$/gm, "")
    .replace(/([^:])\/\/.*$/gm, "$1");
}

/** Replace every nested {…} block with a semicolon: the rule's OWN
 *  (depth-0) declarations remain, and a closing brace turns into the
 *  anchor a following declaration needs (rv2-adv round-2: a
 *  hand-rolled padding trailing a nested block used to escape the
 *  (^|;) scan). */
function ownDeclarations(body: string): string {
  let own = "";
  let depth = 0;
  for (const ch of body) {
    if (ch === "{") depth += 1;
    else if (ch === "}") {
      depth -= 1;
      own += ";";
      continue;
    }
    if (depth === 0) own += ch;
  }
  return own;
}

interface FlaggedRule {
  file: string;
  selector: string;
  hasMixin: boolean;
  /** The rule's own (depth-0) declarations include a padding. */
  hasOwnPadding: boolean;
  /** The @include states its family fallback explicitly as a string. */
  hasExplicitFallback: boolean;
}

interface RuleNode {
  prelude: string;
  body: string;
}

/** Brace-aware walk of one sheet; collects EVERY rule at any depth
 *  (nested rules keep their local prelude as written, ampersand
 *  included), and returns the foot-shaped ones. A prelude is the text
 *  since the previous semicolon, open brace or close brace —
 *  declarations never leak into it (MUT:q2, MUT:q3 brace-content
 *  robustness probes). */
function footRules(fileName: string, src: string): FlaggedRule[] {
  const rules: RuleNode[] = [];
  const stack: Array<{ prelude: string; bodyStart: number }> = [];
  let preludeStart = 0;
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (ch === "{") {
      stack.push({ prelude: src.slice(preludeStart, i).trim(), bodyStart: i + 1 });
      preludeStart = i + 1;
    } else if (ch === "}") {
      const node = stack.pop();
      if (node) rules.push({ prelude: node.prelude, body: src.slice(node.bodyStart, i) });
      preludeStart = i + 1;
    } else if (ch === ";") {
      preludeStart = i + 1;
    }
  }
  const out: FlaggedRule[] = [];
  for (const rule of rules) {
    const names = [...rule.prelude.matchAll(/\.([a-zA-Z][a-zA-Z0-9_-]*)/g)].map((m) => m[1]);
    const ampParts = [...rule.prelude.matchAll(/&([a-zA-Z0-9_-]+)/g)].map((m) => m[1]);
    const hit = [...names, ...ampParts].some((n) => /(?:foot|footer)$/i.test(n));
    if (!hit) continue;
    const own = ownDeclarations(rule.body);
    out.push({
      file: fileName,
      selector: rule.prelude.replace(/\s+/g, " "),
      hasMixin: /@include\s+(?:[\w-]+\.)?band\(/.test(own),
      hasOwnPadding: /(^|;)\s*padding(-[a-z-]+)?\s*:/.test(own),
      // A string literal, deliberately: $fallback: null silently falls
      // back to the compact-popover step and $fallback: "" compiles to
      // an invalid var() (rv2-mut round-2 n26/n27).
      hasExplicitFallback: /\$fallback\s*:\s*"[^"]+"/.test(own),
    });
  }
  return out;
}

/** Every stylesheet under src/ — partials and shell token sheets
 *  included (rv2-mut round-2 n12/n13: the admin-tokens auth footer and
 *  a partial-hosted band were invisible to the directory listing). */
function stylesheetsUnder(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() && e.name !== "node_modules"
      ? stylesheetsUnder(join(dir, e.name))
      : e.name.endsWith(".scss")
        ? [join(dir, e.name)]
        : [],
  );
}

const inventoryPaths = stylesheetsUnder(srcDir).filter(
  (f) => relative(srcDir, f) !== "components/_edge-band.scss",
);
const inventory = inventoryPaths.flatMap((f) =>
  footRules(relative(srcDir, f), stripComments(readFileSync(f, "utf8"))),
);

/** Occurrence-indexed keys: the FIRST occurrence of a selector keeps
 *  the plain path::selector key; every further occurrence is #2, #3,
 *  … — so a NEW same-name rule cannot silently inherit an existing
 *  exemption, and migrating one occurrence away cannot borrow another
 *  occurrence's justification (rv2-mut round-2 r3). */
function withKeys(rules: FlaggedRule[]): Array<FlaggedRule & { key: string }> {
  const seq = new Map<string, number>();
  return rules.map((r) => {
    const base = r.file + "::" + r.selector;
    const n = (seq.get(base) ?? 0) + 1;
    seq.set(base, n);
    return Object.assign({}, r, { key: base + (n > 1 ? "#" + n : "") });
  });
}

const keyed = withKeys(inventory);

/**
 * Exemption map — every entry MUST open with its kind (edge band /
 * content slot / layout hook / chrome) and say why it is not (yet) an
 * eb.band. Keys are occurrence-indexed path::selector keys, relative
 * to packages/vue/src.
 */
const EXEMPTIONS: Record<string, string> = {
  // ── PR2 lane: true edge bands, migrating in the modal/popup slice ──
  "components/HkModal.scss::.hk-modal-footer":
    "edge band — modal family lane (PR2): desktop steps to the uniform --hk-modal-padding-body fallback per ruling 2026-12-12",
  "components/HkModal.scss::.hk-modal-footer#2":
    "edge band — modal family lane (PR2): the mobile @media docked-sheet floor formula (same selector, second occurrence)",
  "components/HkDrawer.scss::.hk-drawer-footer":
    "edge band — modal family lane (PR2): drawer footer with its own padding hooks (menu-panel alignment contract must be re-adjudicated with it)",
  "components/HkDrawer.scss::.hk-drawer-bottom .hk-drawer-footer":
    "edge band — modal family lane (PR2): the drawer bottom-sheet floor override",
  "components/HkCard.scss::.hk-card-footer":
    "edge band — card family lane (PR2): the card's landing band carries its own border-top and a 12/16 pad while the body pad lives on a SIBLING slot (rv1900-mut S1 — reclassified from the wrong content-slot reading)",
  "components/HkAdaptiveDialog.scss::.hk-adaptive-dialog-footer":
    "edge band — modal family lane (PR2): renders inside HkDrawer's footer band, inherits its geometry",
  "components/HkFileBrowserDialog.scss::.hk-file-browser-footer":
    "edge band — modal family lane (PR2): footer form/actions stack of the file dialog",
  "components/HkFilePicker.scss::.hk-file-picker-footer":
    "edge band — modal family lane: footer form/actions stack of the canonical file picker (the compat dialog shares this component)",
  "components/HkUserPicker.scss::.hk-user-picker-footer":
    "edge band — popup family lane (PR2): draft count + confirm row at the picker pop's floor",
  "components/HkTimePicker.scss::.hk-tp-footer":
    "edge band — popup family lane (PR2): preset/action row at the dropdown floor",
  "components/HkDatePicker.scss::.hk-dp-footer":
    "edge band — popup family lane (PR2): action row at the dropdown floor",
  "components/HkDateTimePicker.scss::.hk-dtp-popup-foot":
    "edge band — popup family lane (PR2): action row at the popup floor",
  "components/HkFilterTrigger.scss::.hk-filter-trigger-footer":
    "edge band — popup family lane (PR2): mobile confirm foot of the filter pop",
  "components/HkFilterBar.scss::.hk-filter-bar-footer":
    "edge band — popup family lane (PR2): confirm row inside the filter panel pop",
  "components/HkSearchTrigger.scss::.hk-search-trigger-footer":
    "edge band — popup family lane (PR2): foot of the search pop",
  "components/HkAboutModal.scss::.s-about-modal-footer":
    "edge band — modal family lane (PR2): legal-links band at the about modal floor",
  // ── Content slots: footer-shaped regions INSIDE a padded card body;
  //    the card's own container pad governs, no frame edge is touched ──
  "components/HkStatCard.scss::.hk-stat-card-footer":
    "content slot — free-form content row under the value/hint rows",
  "components/HkStatCard.scss::.hk-stat-card-foot":
    "content slot — the value/hint floor element of the card",
  "components/HkStatCard.scss::.hk-stat-card-ring .hk-stat-card-foot":
    "content slot — the same slot scoped under the ring variant",
  "components/HkStatCard.scss::.hk-stat-card-foot[data-has-action]":
    "content slot — the slot's interactive variant",
  "components/HkStatCard.scss::.hk-stat-card-foot[data-has-action] .hk-stat-card-hint":
    "content slot — hint text inside the slot (caught by the scan because the prelude embeds the foot class)",
  "components/HkSectionCard.scss::.hk-section-card-footer":
    "content slot — prose/control row inside the section card",
  "components/HkModelCard.scss::.hk-model-card-footer":
    "content slot — usage/capability row inside the card",
  "components/HkUserGuide.scss::.hk-user-guide-footer":
    "content slot — guide page footer region",
  "components/HkEditableTable.scss::.hk-editable-table-footer":
    "content slot — table toolbar slot, not a frame terminator",
  "components/HkTemplateField.scss::.hk-tpl-editor-footer":
    "content slot — editor action region inside the padded editor",
  "components/HkMenu.scss::.hk-menu-slot--foot":
    "content slot — passthrough slot hook, carries no padding of its own",
  "components/HkTable.scss::.hk-table-foot":
    "content slot — the summary band's row terminator; it carries no padding of its own (the summary cells' own pad governs), so there is no frame edge to cancel",
  // ── Layout hooks: foot-shaped selectors carrying flex geometry only ──
  "components/HkCard.scss::> .hk-card-header, > .hk-card-footer":
    "layout hook — column geometry for the card's header/footer children, no padding of its own",
  // ── App chrome: shell bands with their own documented contracts ──
  "components/HkSidebar.scss::.hk-sidebar-footer":
    "chrome — sidebar band; the window-controls edge-inset tokens (admin-tokens) govern shell chrome, not this law",
  "components/HkSidebar.scss::.hk-sidebar-footer#2":
    "chrome — the same sidebar band's nested override (second occurrence, same shell contract)",
  "components/HkSplash.scss::.hk-splash-footer":
    "chrome — boot splash face has a full-bleed layout of its own",
  "components/HkAuthScreen.scss::.hk-auth-screen-footer":
    "chrome — auth family face; unified-auth contract owns its footer rhythm",
  "demo.scss::.demo-footer":
    "chrome — the demo playground face (DemoApp), not a component surface",
  "styles/admin-tokens.scss::.s-auth-footer":
    "chrome — admin-tokens auth shell; same unified-auth family as .hk-auth-screen-footer (out-of-directory sheet, recorded here so it stays classified)",
  "styles/admin-tokens.scss::.s-auth-footer#2":
    "chrome — second occurrence of the auth shell footer (same contract)",
  "styles/admin-tokens.scss::.s-auth-form:has(+ .s-auth-footer)":
    "layout hook — sibling spacing between the auth form and its footer, no padding of its own",
  "styles/admin-tokens.scss::.s-auth-form:has(.s-auth-footer)":
    "layout hook — the nested-position twin of the sibling-spacing hook",
};

const KINDS = ["edge band", "content slot", "layout hook", "chrome"];

function keyOf(rule: { key: string }): string {
  return rule.key;
}

describe("edge-band law: every foot-shaped band includes the mixin or is exempted with a reason", () => {
  it("every foot-shaped rule (any depth) is an eb.band or appears in the exemption map", () => {
    const unhandled = keyed.filter((r) => !r.hasMixin && !(keyOf(r) in EXEMPTIONS));
    expect(
      unhandled.map(keyOf),
      "hand-rolled foot bands found — @include eb.band(...) or add a reason-coded exemption",
    ).toEqual([]);
  });

  it("a band cannot be both mixin-consuming and exempted (the map cannot keep migrated ghosts)", () => {
    const dual = keyed.filter((r) => r.hasMixin && keyOf(r) in EXEMPTIONS);
    expect(
      dual.map(keyOf),
      "mixin + exemption together — remove the stale exemption entry",
    ).toEqual([]);
  });

  it("a mixin band carries no hand-rolled padding of its own (the mixin is the only padding source)", () => {
    const padded = keyed.filter((r) => r.hasMixin && r.hasOwnPadding);
    expect(
      padded.map(keyOf),
      "padding declared next to @include eb.band — corner arithmetic is creeping back in",
    ).toEqual([]);
  });

  it("every mixin band states its family fallback explicitly as a STRING at the call site", () => {
    // The ruling puts the family step AT the call site; a call site
    // that omits $fallback silently inherits the compact-popover step,
    // $fallback: null does the same, and $fallback: "" compiles to an
    // invalid var() — so the right-hand side must be a string literal
    // (rv2-mut round-2 n24/n26/n27).
    const implicit = keyed.filter((r) => r.hasMixin && !r.hasExplicitFallback);
    expect(
      implicit.map(keyOf),
      "eb.band(...) without an explicit string $fallback",
    ).toEqual([]);
  });

  it("the exemption map has no stale keys (two-sided pin, so it cannot rot)", () => {
    const live = new Set(keyed.map(keyOf));
    const stale = Object.keys(EXEMPTIONS).filter((k) => !live.has(k));
    expect(
      stale,
      "exemptions for rules that no longer exist — migrate migrated entries out of the map",
    ).toEqual([]);
  });

  it("every exemption reason opens with its kind and says more than filler", () => {
    // The map's value IS the ruling's enforcement record (q1 lesson:
    // emptying all reasons used to stay green). Kinds must match the
    // four documented classes.
    const bad = Object.entries(EXEMPTIONS).filter(
      ([k, v]) =>
        v.trim().length < 20 || !KINDS.some((kind) => v.trim().startsWith(kind)),
    );
    expect(
      bad.map(([k]) => k),
      "exemption reasons must open with edge band / content slot / layout hook / chrome and carry a real justification",
    ).toEqual([]);
  });

  it("at least one band consumes the mixin (the scan is not blindly passing)", () => {
    // Positive control: if the scan's mixin arm were dead (e.g. the
    // include regex drifted), every rule would be judged against the
    // map alone and the guard would still look green.
    expect(inventory.some((r) => r.hasMixin)).toBe(true);
  });

  it("the scan reaches nested rules and out-of-directory sheets (depth + scope positive controls)", () => {
    // The v1 scanner only saw depth-0 rules in this directory; these
    // two entries exist ONLY inside an at-rule (drawer bottom variant)
    // and ONLY in styles/ (the auth shell footer) — both legs pinned.
    expect(keyed.some((r) => r.key.includes(".hk-drawer-bottom"))).toBe(true);
    expect(keyed.some((r) => r.key.startsWith("styles/admin-tokens.scss"))).toBe(true);
  });
});

describe("edge-band partial: equality by construction", () => {
  const partialRaw = readFileSync(join(here, "_edge-band.scss"), "utf8");
  const partial = stripComments(partialRaw);

  /** The mixin band's own body, extracted brace-aware from its opener. */
  function mixinBody(source: string): string {
    const at = source.indexOf("@mixin band(");
    expect(at, "the band mixin exists").toBeGreaterThanOrEqual(0);
    const open = source.indexOf("{", at);
    let depth = 0;
    for (let i = open; i < source.length; i += 1) {
      if (source[i] === "{") depth += 1;
      else if (source[i] === "}") {
        depth -= 1;
        if (depth === 0) return source.slice(open + 1, i);
      }
    }
    return "";
  }

  it("the inset expression has ONE home and consumes the token first", () => {
    // Theme-context channel: hosts/themes set --hk-foot-inset; the
    // per-surface fallback lives only inside this expression.
    expect(partial).toContain(
      'var(--hk-foot-inset, #{$fallback or "var(--space-8, 0.5rem)"})',
    );
  });

  it("the mixin emits EXACTLY ONE padding declaration and no corner longhands (r2 lesson)", () => {
    // A SECOND padding shorthand anywhere after the token padding
    // cascade-overwrites it: the theme channel and the equal insets
    // disappear while every contains() pin stays green (rv2-mut
    // round-2 r2). Strip the @if arms (closing braces become anchors)
    // and COUNT the shorthand instead of trusting presence.
    const own = ownDeclarations(mixinBody(partial));
    const paddingShorthands = (own.match(/(^|;)\s*padding\s*:/g) ?? []).length;
    expect(paddingShorthands, "exactly one padding shorthand in the mixin").toBe(1);
    expect(partial).toContain("padding: #{foot-inset($fallback)};");
    // No per-corner longhand anywhere in the file — a corner split
    // reintroduces the unequal distances the law retires.
    expect(partial).not.toMatch(
      /padding-(block|inline|top|right|bottom|left|start|end)/,
    );
  });

  it("the trailing-edge cancels mirror the frame's own padding expression", () => {
    // The cancel MUST interpolate the same $panel-pad the call site
    // passes (mirroring the frame's fallback), never a literal step
    // (MUT:n4).
    expect(partial).toContain("margin-inline-start: calc(-1 * #{$panel-pad});");
    expect(partial).toContain("margin-inline-end: calc(-1 * #{$panel-pad});");
    expect(partial).toContain("margin-block-end: calc(-1 * #{$panel-pad});");
  });

  it("the DEFAULT cancels emit all three frame edges (real compile, not a text pin)", () => {
    // M6 lesson (rv1900-mut): text pins watched the literal arms, so
    // silently emptying the DEFAULT $cancel list kept the suite green
    // while the emitted CSS lost the cancels and the bug geometry
    // returned. This pin compiles a probe THROUGH the default argument
    // and reads what actually ships.
    const probe = [
      '@use "components/edge-band" as eb;',
      '.probe { @include eb.band($panel-pad: "var(--hk-pad, 0px)"); }',
      "",
    ].join("\n");
    const css = sass.compileString(probe, { loadPaths: [srcDir] }).css;
    expect(css).toContain("margin-inline-start: calc(-1 * var(--hk-pad, 0px));");
    expect(css).toContain("margin-inline-end: calc(-1 * var(--hk-pad, 0px));");
    expect(css).toContain("margin-block-end: calc(-1 * var(--hk-pad, 0px));");
    expect(css).toContain("padding: var(--hk-foot-inset, var(--space-8, 0.5rem));");
  });

  it("the REAL bell call site ships three cancels + the token padding (compile the shipped sheet)", () => {
    // rv2-mut round-2 n10/n11 (MUT:n10, MUT:n11): a call site may pass
    // $cancel-inline-start: false / $cancel-block-end: false — the
    // default-arg probe never sees it and the leading/bottom defense
    // (this PR's core claim) dies while every text pin stays green.
    // Compile the SHIPPED sheet and read the foot rule it actually
    // emits.
    const css = sass.compile(join(here, "HkNotificationBell.scss"), {
      loadPaths: [srcDir, join(srcDir, "styles"), join(srcDir, "styles", "theme")],
      silenceDeprecations: ["import", "global-builtin", "legacy-js-api"],
    }).css;
    const foot = css.match(/\.hk-notification-center__foot \{[\s\S]*?\}/);
    expect(foot, "the foot rule compiles").toBeTruthy();
    expect(foot![0]).toContain(
      "margin-inline-start: calc(-1 * var(--hk-pad, var(--space-4, 0.25rem)));",
    );
    expect(foot![0]).toContain(
      "margin-inline-end: calc(-1 * var(--hk-pad, var(--space-4, 0.25rem)));",
    );
    expect(foot![0]).toContain(
      "margin-block-end: calc(-1 * var(--hk-pad, var(--space-4, 0.25rem)));",
    );
    expect(foot![0]).toContain("padding: var(--hk-foot-inset, var(--space-8, 0.5rem));");
    // The sheet branch re-mirrors at the sheet's floor fallback.
    expect(css).toContain(
      "margin-block-end: calc(-1 * var(--hk-pad, var(--space-12, 0.75rem)));",
    );
  });

  it("no sheet under src/ defines --hk-foot-inset (per-surface fallbacks stay at call sites)", () => {
    // Deliberate ruling: one global step would force the same air onto
    // a 22rem flyout and a 40rem dialog. A definition anywhere — the
    // component sheets, partials, AND the theme layers that own :root
    // (styles/theme/scale.scss in scss, theme-vars.css in css) — must
    // go through re-adjudication, not a silent edit (rv2-mut round-2
    // n9 walked a .css file in — MUT:n9). The name deliberately does not say
    // :root — the assertion bans ANY definition, at any nesting level.
    const all = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() && e.name !== "node_modules"
          ? all(join(dir, e.name))
          : e.name.endsWith(".scss") || e.name.endsWith(".css")
            ? [join(dir, e.name)]
            : [],
      );
    const defining = all(srcDir)
      .map((f) => ({ f, src: stripComments(readFileSync(f, "utf8")) }))
      .filter((x) => new RegExp("--hk-foot-inset\\s*:").test(x.src));
    expect(defining.map((x) => relative(srcDir, x.f))).toEqual([]);
  });
});
