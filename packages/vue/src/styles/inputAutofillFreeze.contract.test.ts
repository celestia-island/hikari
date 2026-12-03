import { readdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile, compileString } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Autofill-freeze containment contract (family-wide input readability).
 *
 * Chrome's autofill paint is pinned back with a frozen transition
 * (`color`/`background-color` at 100000000s step-end — the transition
 * never completes, so the painted value stays wherever it was). That trick
 * is ONLY sound inside an autofill state: hung on a field's base state it
 * also freezes every THEME-driven color change, so one light→dark switch
 * left every input painting black text (typed value and native placeholder
 * alike — ::placeholder inherits `color`) on the freshly dark surface.
 * That regression shipped once (the "fidelity" port moved the freeze out
 * of the autofill block) and blackened every login field in the family.
 *
 * Mutation anchors for the two claims above:
 * MUT:freeze-leak — re-hanging the freeze on a base-state selector flips
 *   the sweep and the HkInput/admin-tokens/mixin pins red (verified: the
 *   historical shape turns `2 failed | 4 passed`);
 * MUT:autofill-anchor-lost — dropping the freeze from an autofill block
 *   turns the positive anchors red (`1 failed | 5 passed`);
 * MUT:mixin-base-leak — the emitted mixin growing an unscoped base rule
 *   turns the wrapper pin red (`1 failed | 5 passed`).
 *
 * This pin walks the leaf rules of every sheet that carries the freeze and
 * fails the build if any freeze appears outside an autofill selector —
 * and, positively, that the autofill blocks still carry it (the anti-flash
 * behavior must survive alongside the containment).
 */
const stylesDir = dirname(fileURLToPath(import.meta.url));
const srcDir = resolve(stylesDir, "..");

/** Every spelling the freeze has ever shipped as (the `1e8s` form is the
 *  same duration minified — guard both). */
const FREEZE_SPELLINGS = ["100000000s", "1e8s"];

/** A rule body counts as "frozen" when it carries the freeze duration on a
 *  color/background transition. */
function isFrozen(body: string): boolean {
  return FREEZE_SPELLINGS.some((spelling) => body.includes(spelling));
}

/** The autofill STATES the freeze is allowed to live in — pseudo-class
 *  forms, not a bare substring (a class that merely contains the word
 *  "autofill", like `.promo-autofill-note`, must NOT pass). */
const AUTOFILL_STATE = /:(-webkit-autofill|-internal-autofill-previewed|-internal-autofill-selected)/i;

interface LeafRule {
  selector: string;
  body: string;
}

/** Flatten compiled CSS into leaf rules (bodies without braces). */
function leafRules(css: string): LeafRule[] {
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const leaves: LeafRule[] = [];
  const selectors: string[] = [];
  let buf = "";
  for (const ch of withoutComments) {
    if (ch === "{") {
      selectors.push(buf.trim());
      buf = "";
      continue;
    }
    if (ch === "}") {
      const selector = selectors.pop() ?? "";
      if (!selector.startsWith("@") && !buf.includes("{") && buf.trim().length > 0) {
        leaves.push({ selector, body: buf.trim() });
      }
      buf = "";
      continue;
    }
    buf += ch;
  }
  return leaves;
}

function sheetRules(relativePath: string): LeafRule[] {
  const file = resolve(srcDir, relativePath);
  return leafRules(compile(file, { style: "expanded" }).css);
}

/** The containment sweep: a freeze may only ride an autofill-state selector. */
function expectFreezeContained(rules: LeafRule[], label: string, requireFreeze = true): void {
  const frozen = rules.filter((rule) => isFrozen(rule.body));
  if (requireFreeze) {
    expect(frozen.length, `${label}: the autofill freeze rules exist`).toBeGreaterThan(0);
  }
  for (const rule of frozen) {
    expect(
      rule.selector,
      `${label}: freeze outside an autofill state leaks into ${JSON.stringify(rule.selector)}`,
    ).toMatch(AUTOFILL_STATE);
  }
}

/** The positive anchor: an autofill block still carries the freeze. */
function expectAutofillFreeze(rules: LeafRule[], selectorFragment: string, label: string): void {
  const hit = rules.find(
    (rule) => rule.selector.toLowerCase().includes(selectorFragment) && isFrozen(rule.body),
  );
  expect(hit, `${label}: no autofill rule ${selectorFragment} carries the freeze`).toBeDefined();
}

/** Every component + style sheet that could carry an input — the sweep is a
 *  directory cursor, not a hand list, so a NEW sheet with the freeze is
 *  scanned too (mirrors of these sheets are byte-guarded separately by
 *  vue_mirror_drift_tests.rs). */
function sweptSheets(): string[] {
  const sheets: string[] = [];
  for (const dir of ["components", "styles"]) {
    for (const entry of readdirSync(resolve(srcDir, dir))) {
      if (entry.endsWith(".scss") && !entry.startsWith("_")) {
        sheets.push(`${dir}/${entry}`);
      }
    }
  }
  return sheets;
}

describe("input autofill freeze containment", () => {
  // The sweep compiles ~40 small sheets; keep the shared parse one-shot.
  const swept = new Map(sweptSheets().map((sheet) => [sheet, sheetRules(sheet)]));

  it("no sheet carries the freeze outside an autofill state", () => {
    for (const [sheet, rules] of swept) {
      expectFreezeContained(rules, sheet, false);
    }
  });

  it("HkInput.scss keeps the freeze inside the autofill states", () => {
    const rules = swept.get("components/HkInput.scss")!;
    expectFreezeContained(rules, "HkInput");
    expectAutofillFreeze(rules, "hk-input-box input:-webkit-autofill", "HkInput");
    // The historical bug shape: the BASE field selector must not exist
    // carrying a transition at all.
    const base = rules.find((rule) => rule.selector.replace(/\s+/g, " ") === ".hk-input-box input, .hk-input-box textarea");
    expect(base, "the unscoped base-field rule must stay deleted").toBeUndefined();
  });

  it("admin-tokens.scss keeps the auth-card freeze inside the autofill states", () => {
    const rules = swept.get("styles/admin-tokens.scss")!;
    expectFreezeContained(rules, "admin-tokens");
    expectAutofillFreeze(rules, "s-auth-card input:-webkit-autofill", "admin-tokens");
    const base = rules.find((rule) => rule.selector.replace(/\s+/g, " ") === ".s-auth-card input:not(.hk-otp-cell)");
    expect(base, "the auth-card base input rule exists").toBeDefined();
    expect(isFrozen(base!.body), "the auth-card base input rule must not freeze").toBe(false);
    expect(base!.body).not.toContain("transition:");
  });

  it("HkPasswordSurface.scss keeps the freeze scoped (already-correct shape, pinned)", () => {
    expectFreezeContained(swept.get("components/HkPasswordSurface.scss")!, "HkPasswordSurface");
  });

  it("HkOtpInput.scss keeps the freeze scoped", () => {
    // The OTP sheet pins autofill with a plain background override and
    // carries no frozen transition today; the sweep only guards against
    // one being introduced outside an autofill state.
    expectFreezeContained(swept.get("components/HkOtpInput.scss")!, "HkOtpInput", false);
  });

  it("field-autofill-overrides mixin emits the freeze only in autofill states", () => {
    const wrapper = `@use "theme/field" as field;\n@include field.field-autofill-overrides("fx-box");\n`;
    const css = compileString(wrapper, { loadPaths: [srcDir] }).css;
    const rules = leafRules(css);
    expectFreezeContained(rules, "field mixin");
    expectAutofillFreeze(rules, "fx-box input:-webkit-autofill", "field mixin");
    const base = rules.find((rule) => rule.selector.replace(/\s+/g, " ") === ".fx-box input, .fx-box textarea");
    expect(base, "the mixin must not emit an unscoped base-field rule").toBeUndefined();
  });
});
