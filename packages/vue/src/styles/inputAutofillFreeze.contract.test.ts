import { readFileSync } from "node:fs";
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
 * This pin walks the leaf rules of every sheet that carries the freeze and
 * fails the build if any freeze appears outside an autofill selector —
 * and, positively, that the autofill blocks still carry it (the anti-flash
 * behavior must survive alongside the containment).
 */
const stylesDir = dirname(fileURLToPath(import.meta.url));
const srcDir = resolve(stylesDir, "..");

const FREEZE_DURATION = "100000000s";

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

/** The containment sweep: a freeze may only ride an autofill selector. */
function expectFreezeContained(rules: LeafRule[], label: string, requireFreeze = true): void {
  const frozen = rules.filter((rule) => rule.body.includes(FREEZE_DURATION));
  if (requireFreeze) {
    expect(frozen.length, `${label}: the autofill freeze rules exist`).toBeGreaterThan(0);
  }
  for (const rule of frozen) {
    expect(
      rule.selector.toLowerCase(),
      `${label}: freeze outside an autofill state leaks into ${JSON.stringify(rule.selector)}`,
    ).toContain("autofill");
  }
}

/** The positive anchor: an autofill block still carries the freeze. */
function expectAutofillFreeze(rules: LeafRule[], selectorFragment: string, label: string): void {
  const hit = rules.find(
    (rule) => rule.selector.toLowerCase().includes(selectorFragment) && rule.body.includes(FREEZE_DURATION),
  );
  expect(hit, `${label}: no autofill rule ${selectorFragment} carries the freeze`).toBeDefined();
}

describe("input autofill freeze containment", () => {
  it("HkInput.scss keeps the freeze inside the autofill states", () => {
    const rules = sheetRules("components/HkInput.scss");
    expectFreezeContained(rules, "HkInput");
    expectAutofillFreeze(rules, "hk-input-box input:-webkit-autofill", "HkInput");
    // The historical bug shape: the BASE field selector must not exist
    // carrying a transition at all.
    const base = rules.find((rule) => rule.selector.replace(/\s+/g, " ") === ".hk-input-box input, .hk-input-box textarea");
    expect(base, "the unscoped base-field rule must stay deleted").toBeUndefined();
  });

  it("admin-tokens.scss keeps the auth-card freeze inside the autofill states", () => {
    const rules = sheetRules("styles/admin-tokens.scss");
    expectFreezeContained(rules, "admin-tokens");
    expectAutofillFreeze(rules, "s-auth-card input:-webkit-autofill", "admin-tokens");
    const base = rules.find((rule) => rule.selector.replace(/\s+/g, " ") === ".s-auth-card input:not(.hk-otp-cell)");
    expect(base, "the auth-card base input rule exists").toBeDefined();
    expect(base!.body).not.toContain(FREEZE_DURATION);
    expect(base!.body).not.toContain("transition:");
  });

  it("HkPasswordSurface.scss keeps the freeze scoped (already-correct shape, pinned)", () => {
    expectFreezeContained(sheetRules("components/HkPasswordSurface.scss"), "HkPasswordSurface");
  });

  it("HkOtpInput.scss keeps the freeze scoped", () => {
    // The OTP sheet pins autofill with a plain background override and
    // carries no frozen transition today; the sweep only guards against
    // one being introduced outside an autofill state.
    expectFreezeContained(sheetRules("components/HkOtpInput.scss"), "HkOtpInput", false);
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
