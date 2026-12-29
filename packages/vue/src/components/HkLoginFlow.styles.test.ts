// AI-generated: developed with the DeepSeek Harness agent (model DeepSeek V4.1 Flash); human-directed.

import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Compiled-stylesheet guard for the login card frame.
 *
 * `framed={false}` is a LAYOUT-PRESERVATION contract: an outer surface that
 * already owns the frame (the chest account-menu sign-in window in its
 * HkAdaptiveDialog) must lose the card chrome while the width cap, centering
 * and inner spacing stay exactly where they were. The flag reaches this sheet
 * as `data-framed` on the flow root, so the guard reads the compiled sheet: a
 * commented-out declaration is NOT a declaration, and a selector named in a
 * comment is not a rule.
 */

const componentDir = resolve(dirname(fileURLToPath(import.meta.url)));
const loginCss = compile(resolve(componentDir, "HkLoginFlow.scss")).css;
const tokenCss = compile(resolve(componentDir, "../styles/admin-tokens.scss")).css;

function strip(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    // `@ charset`-style statements are not selectors: leaving one glued to
    // the first rule preamble would hide that rule from the walk below.
    .replace(/@[a-zA-Z-]+[^;{}]*;/g, "\n");
}

function rulesOf(css: string): Array<{ selector: string; body: string }> {
  const out: Array<{ selector: string; body: string }> = [];
  for (const match of strip(css).matchAll(/(?:^|\n)([^{}]+)\{([^}]*)\}/g)) {
    const selector = match[1].trim();
    if (!selector || selector.startsWith("@")) continue;
    out.push({ selector, body: match[2] });
  }
  return out;
}

function ruleBodies(css: string, selector: string): string[] {
  return rulesOf(css)
    .filter((rule) => rule.selector.split(",").map((part) => part.trim()).includes(selector))
    .map((rule) => rule.body);
}

function declaration(body: string, property: string): string | null {
  const hits = [...body.matchAll(new RegExp(`(?<![-\\w])${property}\\s*:\\s*([^;]+);`, "g"))];
  return hits.length ? hits[hits.length - 1][1].trim() : null;
}

// Sass drops the quotes around a valid identifier in the COMPILED selector
// (`[data-framed=false]`), so the walk addresses that spelling.
const FRAMELESS_SELECTOR = ".hk-login-flow[data-framed=false] .s-auth-card";

describe("HkLoginFlow framed card chrome (compiled sheet)", () => {
  it("keeps the width cap, centering and the anchor box in both states", () => {
    // The layout lives on the flow root and the anchor box, NOT on the
    // card chrome: the frameless rule below must never touch it
    // (MUT:login-flow-framed-layout — injecting a layout declaration into
    // that rule turns the no-layout case red).
    const root = ruleBodies(loginCss, ".hk-login-flow")[0];
    expect(root, ".hk-login-flow rule must exist").toBeTruthy();
    expect(declaration(root, "width")).toBe("100%");
    expect(declaration(root, "max-width")).toBe("var(--hk-auth-card-max-width, 28rem)");
    expect(declaration(root, "margin-inline")).toBe("auto");
    const anchor = ruleBodies(loginCss, ".hk-login-flow-anchor")[0];
    expect(declaration(anchor, "width")).toBe("100%");
  });

  it("drops only the chrome at data-framed=false", () => {
    const bodies = ruleBodies(loginCss, FRAMELESS_SELECTOR);
    expect(bodies.length, `rule ${FRAMELESS_SELECTOR} must exist`).toBeGreaterThan(0);
    const body = bodies.join("\n");
    expect(declaration(body, "background")).toBe("transparent");
    expect(declaration(body, "border")).toBe("0");
    expect(declaration(body, "border-radius")).toBe("0");
    expect(declaration(body, "box-shadow")).toBe("none");
    expect(declaration(body, "animation")).toBe("none");
  });

  it("carries no layout declaration in the frameless rule", () => {
    const bodies = ruleBodies(loginCss, FRAMELESS_SELECTOR);
    const body = bodies.join("\n");
    const layoutProps = /^(?:width|max-width|min-width|height|max-height|min-height|margin(?:-[a-z-]+)?|padding(?:-[a-z-]+)?|display|position|top|right|bottom|left|inset|text-align|align-items|justify-content|flex(?:-[a-z-]+)?|gap|grid-[a-z-]+)$/;
    const declared = [...body.matchAll(/(?<![-\w])([a-z][a-z-]*)\s*:/g)].map((m) => m[1]);
    expect(declared.length).toBeGreaterThan(0);
    expect(
      declared.filter((prop) => layoutProps.test(prop)),
      `frameless rule must not touch layout: ${declared.join(", ")}`,
    ).toEqual([]);
  });

  it("stays scoped under the flow and leaves the default card frame intact", () => {
    // The override is scoped by data-framed on the flow root: a bare
    // .s-auth-card rule in the login sheet would leak framelessness onto
    // every register/setup page that shares the card class.
    const loginRules = rulesOf(loginCss);
    const bareCardRules = loginRules.filter((rule) => rule.selector.split(",").some((part) => part.trim() === ".s-auth-card"));
    expect(bareCardRules).toEqual([]);
    expect(FRAMELESS_SELECTOR.startsWith(".hk-login-flow[data-framed=")).toBe(true);

    // The default frame the flag removes is still painted by admin-tokens,
    // and it is the sheet alone that carries the card sizing: the frameless
    // rule inherits width/max-width instead of restating them.
    const card = ruleBodies(tokenCss, ".s-auth-card")[0];
    expect(card, ".s-auth-card rule must exist in admin-tokens").toBeTruthy();
    expect(declaration(card, "max-width")).toBe("var(--hk-auth-card-max-width, 28rem)");
    expect(declaration(card, "width")).toBe("100%");
    expect(declaration(card, "border")).toContain("1px solid");
    expect(declaration(card, "box-shadow")).toContain("0 2px 16px");
    expect(declaration(card, "animation")).toContain("s-auth-card-in");
  });

  it("keeps the header and form spacing (the centered layout) untouched", () => {
    const header = ruleBodies(tokenCss, ".s-auth-header")[0];
    expect(declaration(header, "text-align")).toBe("center");
    expect(declaration(header, "align-items")).toBe("center");
    const form = ruleBodies(tokenCss, ".s-auth-form")[0];
    expect(declaration(form, "padding")).toBeTruthy();
  });
});
