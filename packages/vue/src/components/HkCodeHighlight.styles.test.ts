// AI-generated: developed with the DeepSeek Harness agent (model DeepSeek V4.1 Flash); human-directed.

import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Compiled-stylesheet guard for the code card.
 *
 * `HkCodeHighlight.scss` is the ONE sheet the pair renders from: the Vue
 * component imports it, and the Rust crate compiles its vendored mirror
 * (`packages/components/src/styles/vue-mirror/components/HkCodeHighlight.scss`).
 * Everything the card promises — the frame and its `data-framed` escape, the
 * header metrics, the gutter, the code column and its horizontal scroll, the
 * `wrap` modifier and the six palette token sets — lives here and nowhere in
 * the renders, which write class names and `data-*` flags only.
 *
 * The mutation ids this file cites are tabulated in the PR body.
 */

const componentDir = resolve(dirname(fileURLToPath(import.meta.url)));
const css = compile(resolve(componentDir, "HkCodeHighlight.scss")).css;
// Comments carry `.class` words in prose: a commented-out declaration is NOT
// a declaration, and a selector named in a comment is not a rule.
const rules = css
  .replace(/\/\*[\s\S]*?\*\//g, " ")
  // `@charset "UTF-8";` (the sheet carries non-ASCII prose) is a statement,
  // not a selector: leaving it glued to the first rule's preamble would hide
  // that rule from the walk below.
  .replace(/@[a-zA-Z-]+[^;{}]*;/g, "\n");

/** Bodies of every rule whose selector LIST contains `selector` exactly. The
 *  walk reads whole selector lists, so a rule grouped with others (the wrap
 *  modifier is one) is matched by each of its selectors, not by a suffix of
 *  a longer one. */
function ruleBodies(selector: string): string[] {
  const bodies: string[] = [];
  for (const match of rules.matchAll(/(?:^|\n)([^{}]+)\{([^}]*)\}/g)) {
    const parts = match[1].split(",").map((part) => part.trim());
    if (parts.includes(selector)) bodies.push(match[2]);
  }
  return bodies;
}

function ruleBody(selector: string): string {
  const bodies = ruleBodies(selector);
  expect(bodies.length, `rule ${selector} must exist in the compiled sheet`).toBeGreaterThan(0);
  return bodies[0];
}

function declaration(body: string, property: string): string | null {
  const hits = [...body.matchAll(new RegExp(`(?<![-\\w])${property}\\s*:\\s*([^;]+);`, "g"))];
  return hits.length ? hits[hits.length - 1][1].trim() : null;
}

/** Every `--code-syntax-*` declaration in a rule body, name → value. */
function tokenSet(body: string): Map<string, string> {
  const tokens = new Map<string, string>();
  for (const match of body.matchAll(/(--code-syntax-[\w-]+)\s*:\s*([^;]+);/g)) {
    tokens.set(match[1], match[2].trim());
  }
  return tokens;
}

/** The pre-`{` selector of every rule in the compiled sheet (comments
 *  stripped, at-rule preludes dropped) — the scoping walk. */
function selectorItems(source: string): string[] {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, " ");
  const items: string[] = [];
  let preamble = "";
  for (const char of code) {
    if (char === "{") {
      for (const part of preamble.split(",")) {
        const selector = part.trim();
        if (selector && !selector.startsWith("@")) items.push(selector);
      }
      preamble = "";
    } else if (char === "}" || char === ";") {
      preamble = "";
    } else {
      preamble += char;
    }
  }
  return items;
}

describe("HkCodeHighlight stylesheet contract (compiled)", () => {
  it("the card is a bordered surface with the soft shadow", () => {
    const body = ruleBody(".hk-code-highlight");
    expect(declaration(body, "background-color")).toBe("var(--hi-color-bg-container, #ffffff)");
    expect(declaration(body, "border")).toBe("1px solid var(--hi-color-border, #646464)");
    expect(declaration(body, "border-radius")).toBe("var(--radius-md, 8px)");
    expect(declaration(body, "overflow")).toBe("hidden");
    expect(declaration(body, "box-shadow")).toBe("0 2px 8px rgba(0, 0, 0, 0.1)");
  });

  it("data-framed=false drops the frame entirely", () => {
    // The attribute selector is UNQUOTED in the compiled sheet (both sass and
    // the crate's grass compiler normalise it), which is why the pin names
    // the compiled spelling.
    // MUT:sheet-rule-missing — deleting this rule reds the three assertions.
    const body = ruleBody(".hk-code-highlight[data-framed=false]");
    expect(declaration(body, "border")).toBe("0");
    expect(declaration(body, "border-radius")).toBe("0");
    expect(declaration(body, "box-shadow")).toBe("none");
  });

  it("the header band spaces its two clusters apart", () => {
    const body = ruleBody(".hk-code-highlight-header");
    expect(declaration(body, "display")).toBe("flex");
    expect(declaration(body, "align-items")).toBe("center");
    expect(declaration(body, "justify-content")).toBe("space-between");
    expect(declaration(body, "padding")).toBe("0.75rem 1rem");
    expect(declaration(body, "background-color")).toBe("var(--hi-color-bg-elevated, #f6f8fa)");
    expect(declaration(body, "border-bottom")).toBe("1px solid var(--hi-color-border, #646464)");
  });

  it("the label is the uppercase token and the clamp holds it to one line", () => {
    const language = ruleBody(".hk-code-highlight-language");
    expect(declaration(language, "font-size")).toBe("0.75rem");
    expect(declaration(language, "font-weight")).toBe("600");
    expect(declaration(language, "text-transform")).toBe("uppercase");
    expect(declaration(language, "letter-spacing")).toBe("0.05em");
    const label = ruleBody(".hk-code-highlight-label");
    expect(declaration(label, "display")).toBe("inline-flex");
    expect(declaration(label, "min-width")).toBe("0");
    expect(declaration(label, "overflow")).toBe("hidden");
    expect(declaration(label, "text-overflow")).toBe("ellipsis");
    expect(declaration(label, "white-space")).toBe("nowrap");
  });

  it("the actions cluster keeps the copy control off the label", () => {
    const body = ruleBody(".hk-code-highlight-actions");
    expect(declaration(body, "display")).toBe("inline-flex");
    expect(declaration(body, "align-items")).toBe("center");
    expect(declaration(body, "gap")).toBe("0.5rem");
    expect(declaration(body, "flex-shrink")).toBe("0");
  });

  it("the text copy face is a bordered pill that inverts on hover", () => {
    const body = ruleBody(".hk-code-highlight-copy");
    expect(declaration(body, "display")).toBe("inline-flex");
    expect(declaration(body, "padding")).toBe("0.375rem 0.75rem");
    expect(declaration(body, "border")).toBe("1px solid var(--hi-color-border, #646464)");
    expect(declaration(body, "cursor")).toBe("pointer");
    const hover = ruleBody(".hk-code-highlight-copy:hover");
    expect(declaration(hover, "background-color")).toBe("var(--hi-color-primary, #7aa2f7)");
    expect(declaration(hover, "color")).toBe("var(--hi-color-text-on-solid, #ffffff)");
  });

  it("the content row and the gutter hold the code column", () => {
    const content = ruleBody(".hk-code-highlight-content");
    expect(declaration(content, "display")).toBe("flex");
    // The card's second scroll surface: `maxHeight` writes only an inline
    // `max-height`, so the vertical scroller AND the hidden bar live here —
    // the one place the native-scrollbar contract can see them.
    // MUT:content-scrollbar-pair — deleting either half reds the three
    // assertions below and the native-scrollbar source contract.
    expect(declaration(content, "overflow-y")).toBe("auto");
    expect(declaration(content, "scrollbar-width")).toBe("none");
    expect(
      declaration(ruleBody(".hk-code-highlight-content::-webkit-scrollbar"), "display"),
    ).toBe("none");
    const gutter = ruleBody(".hk-code-highlight-line-numbers");
    expect(declaration(gutter, "flex-shrink")).toBe("0");
    expect(declaration(gutter, "padding")).toBe("1rem 0.5rem");
    expect(declaration(gutter, "text-align")).toBe("right");
    expect(declaration(gutter, "user-select")).toBe("none");
    const cell = ruleBody(".hk-code-highlight-line-number");
    expect(declaration(cell, "line-height")).toBe("1.6");
    expect(declaration(cell, "color")).toBe("var(--hi-color-text-tertiary, #94a3b8)");
  });

  it("the code column scrolls horizontally with pinned font metrics", () => {
    const pre = ruleBody(".hk-code-highlight-code");
    expect(declaration(pre, "flex")).toBe("1");
    expect(declaration(pre, "margin")).toBe("0");
    expect(declaration(pre, "padding")).toBe("1rem");
    expect(declaration(pre, "overflow-x")).toBe("auto");
    // MUT:scrollbar-pair — deleting either half of the suppression pair (the
    // `scrollbar-width` declaration or the nested `&::-webkit-scrollbar`
    // rule) reds the next two lines AND the native-scrollbar source contract.
    expect(declaration(pre, "scrollbar-width")).toBe("none");
    expect(
      declaration(ruleBody(".hk-code-highlight-code::-webkit-scrollbar"), "display"),
    ).toBe("none");
    expect(declaration(pre, "line-height")).toBe("1.6");
    const code = ruleBody(".hk-code-highlight-code code");
    expect(declaration(code, "line-height")).toBe("1.6");
    expect(declaration(code, "color")).toBe("var(--hi-color-text-primary, #1e1e1e)");
  });

  it("the wrap modifier soft-wraps instead of scrolling", () => {
    // The modifier rule is a selector GROUP: the pre and the code element
    // both take the wrap, so neither the block nor its inline child keeps a
    // nowrap strut.
    // MUT:wrap-rule — deleting the rule (or dropping either declaration)
    // reds this case by name.
    for (const selector of [
      ".hk-code-highlight-wrap .hk-code-highlight-code",
      ".hk-code-highlight-wrap .hk-code-highlight-code code",
    ]) {
      const body = ruleBody(selector);
      expect(declaration(body, "white-space"), selector).toBe("pre-wrap");
      expect(declaration(body, "overflow-wrap"), selector).toBe("anywhere");
    }
  });

  it("each of the six palettes publishes its own twelve-token set", () => {
    const palettes: Array<[string, string]> = [
      ["tokyonight", "#bb9af7"],
      ["catppuccin", "#cba6f7"],
      ["gruvbox", "#d3869b"],
      ["nord", "#81a1c1"],
      ["onedark", "#c678dd"],
      ["github-light", "#d73a49"],
    ];
    for (const [palette, keyword] of palettes) {
      // The attribute selector compiles unquoted (see the framed case).
      const tokens = tokenSet(ruleBody(`.hk-code-highlight[data-palette=${palette}]`));
      expect(tokens.size, `${palette} publishes twelve tokens`).toBe(12);
      expect(tokens.get("--code-syntax-keyword"), `${palette} keyword token`).toBe(keyword);
    }
  });

  it("the default token set is the TokyoNight one, on the card root", () => {
    // The card root declares the twelve defaults itself, so a host that
    // renders no card inherits none of them, and a card without a
    // `data-palette` value still paints readable tokens.
    const rootWithTokens = ruleBodies(".hk-code-highlight").find((body) =>
      body.includes("--code-syntax-comment:"),
    );
    if (!rootWithTokens) throw new Error("the card root must declare the default tokens");
    const tokens = tokenSet(rootWithTokens);
    expect(tokens.size).toBe(12);
    expect(tokens.get("--code-syntax-comment")).toBe("#565f89");
    expect(tokens.get("--code-syntax-string")).toBe("#9ece6a");
  });

  it("every rule is scoped under the card, and no :root block exists", () => {
    // This sheet is registered into a `register_all()` host's bundle, so an
    // unscoped selector would paint the host's own document — both
    // highlighting vocabularies (Prism `.token-*`, syntect `.comment`) use
    // bare class names.
    // MUT:sheet-bare-label — adding a bare `.label { … }` rule to the
    // canonical sheet reds this case on that selector.
    const items = selectorItems(css);
    expect(items.length, "the selector walk must see the whole sheet").toBeGreaterThanOrEqual(70);
    const unscoped = items.filter((item) => !item.startsWith(".hk-code-highlight"));
    expect(unscoped).toEqual([]);
    expect(css.includes(":root")).toBe(false);
  });
});
