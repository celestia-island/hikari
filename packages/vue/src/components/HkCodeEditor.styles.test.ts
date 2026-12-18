// AI-generated: developed with the DeepSeek Harness agent (model DeepSeek V4.1 Flash); human-directed.

import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Compiled-stylesheet guard for the code editor.
 *
 * `HkCodeEditor.scss` is the ONE sheet the editor renders from (the Rust
 * crate carries its vendored mirror, refreshed by
 * `scripts/sync-vue-mirror.py`). Everything the editor promises — the
 * frame and its `data-framed` escape, the focus ring that only framed
 * editors draw, the gutter and its scroll transform, the pinned text
 * metrics shared by the textarea and the gutter, the wrap mirror, the
 * format dock and the invalid chip — lives here and nowhere in the render,
 * which writes class names and `data-*` flags only.
 */

const componentDir = resolve(dirname(fileURLToPath(import.meta.url)));
const css = compile(resolve(componentDir, "HkCodeEditor.scss")).css;
// Comments carry `.class` words in prose: a commented-out declaration is NOT
// a declaration, and a selector named in a comment is not a rule.
const rules = css
  .replace(/\/\*[\s\S]*?\*\//g, " ")
  .replace(/@[a-zA-Z-]+[^;{}]*;/g, "\n");

/** Bodies of every rule whose selector LIST contains `selector` exactly. */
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

const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, "DejaVu Sans Mono", "Liberation Mono", "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", monospace';

describe("HkCodeEditor stylesheet contract (compiled)", () => {
  it("the editor is a framed surface floored by the rows variable", () => {
    const body = ruleBody(".hk-code-editor");
    expect(declaration(body, "position")).toBe("relative"); // the dock's anchor
    expect(declaration(body, "display")).toBe("flex");
    expect(declaration(body, "background-color")).toBe("var(--hi-color-bg-container, #ffffff)");
    expect(declaration(body, "border")).toBe("1px solid var(--hi-color-border, #646464)");
    expect(declaration(body, "border-radius")).toBe("var(--radius-md, 8px)");
    expect(declaration(body, "overflow")).toBe("hidden");
    const minHeight = declaration(body, "min-height");
    expect(minHeight).toContain("var(--hk-code-editor-rows)");
    expect(minHeight).toContain("calc(");
  });

  it("data-framed=false drops the frame entirely", () => {
    // Attribute selectors compile unquoted (the HkCodeHighlight pin spells
    // the compiled form too).
    const body = ruleBody(".hk-code-editor[data-framed=false]");
    expect(declaration(body, "border")).toBe("0");
    expect(declaration(body, "border-radius")).toBe("0");
    expect(declaration(body, "box-shadow")).toBe("none");
  });

  it("the focus ring is a framed-editor-only focus-within rule", () => {
    const body = ruleBody('.hk-code-editor[data-framed=true]:focus-within');
    expect(declaration(body, "border-color")).toBe("var(--hi-color-primary, #7aa2f7)");
    expect(declaration(body, "box-shadow")).toContain("color-mix(");
    // ...and the ring never fires on an embedded pane: no unconditioned
    // ":focus-within" rule exists on the root. MUT:code-editor-embedded-ring
    expect(ruleBodies(".hk-code-editor:focus-within")).toEqual([]);
  });

  it("disabled dims the whole frame", () => {
    expect(declaration(ruleBody('.hk-code-editor[data-disabled=true]'), "opacity")).toBe("0.5");
  });

  it("the gutter is clipped chrome whose cells wrapper carries the scroll", () => {
    const gutter = ruleBody(".hk-code-editor-gutter");
    expect(declaration(gutter, "position")).toBe("relative");
    expect(declaration(gutter, "flex-shrink")).toBe("0");
    expect(declaration(gutter, "overflow")).toBe("hidden");
    expect(declaration(gutter, "background-color")).toBe("var(--hi-color-bg-elevated, #f6f8fa)");
    expect(declaration(gutter, "border-right")).toBe("1px solid var(--hi-color-border, #646464)");
    expect(declaration(gutter, "user-select")).toBe("none");

    const cells = ruleBody(".hk-code-editor-gutter-cells");
    expect(declaration(cells, "position")).toBe("absolute");
    expect(declaration(cells, "padding")).toBe("1rem 0.5rem");
    expect(declaration(cells, "will-change")).toBe("transform");
  });

  it("the gutter line pins the shared code metrics", () => {
    const line = ruleBody(".hk-code-editor-line");
    expect(declaration(line, "font-family")).toBe(MONO);
    expect(declaration(line, "font-size")).toBe("0.875rem");
    expect(declaration(line, "line-height")).toBe("1.6");
    expect(declaration(line, "color")).toBe("var(--hi-color-text-tertiary, #94a3b8)");
    expect(declaration(line, "text-align")).toBe("right");
    expect(declaration(line, "white-space")).toBe("pre");
  });

  it("wrapped-mode cells position at their measured offsets", () => {
    const body = ruleBody('.hk-code-editor[data-wrap=true] .hk-code-editor-line');
    expect(declaration(body, "position")).toBe("absolute");
    expect(declaration(body, "left")).toBe("0");
    expect(declaration(body, "right")).toBe("0");
    expect(declaration(body, "padding-inline")).toBe("0.5rem");
  });

  it("the textarea pins the same metrics and the house scrollbar pair", () => {
    const input = ruleBody(".hk-code-editor-input");
    expect(declaration(input, "padding")).toBe("1rem");
    expect(declaration(input, "font-family")).toBe(MONO);
    expect(declaration(input, "font-size")).toBe("0.875rem");
    expect(declaration(input, "line-height")).toBe("1.6");
    expect(declaration(input, "color")).toBe("var(--hi-color-text-primary, #1e1e1e)");
    expect(declaration(input, "tab-size")).toBe("4");
    expect(declaration(input, "resize")).toBe("none");
    expect(declaration(input, "outline")).toBe("none");
    expect(declaration(input, "overflow")).toBe("auto");
    // MUT:scrollbar-pair — deleting either half of the suppression pair
    // reds the two assertions below and the native-scrollbar contract.
    expect(declaration(input, "scrollbar-width")).toBe("none");
    expect(declaration(ruleBody(".hk-code-editor-input::-webkit-scrollbar"), "display")).toBe("none");
  });

  it("the wrap mirror is a hidden, metric-identical overlay", () => {
    const mirror = ruleBody(".hk-code-editor-mirror");
    expect(declaration(mirror, "position")).toBe("absolute");
    expect(declaration(mirror, "visibility")).toBe("hidden");
    expect(declaration(mirror, "pointer-events")).toBe("none");
    expect(declaration(mirror, "padding")).toBe("1rem"); // the textarea's own
    expect(declaration(mirror, "font-size")).toBe("0.875rem");
    expect(declaration(mirror, "line-height")).toBe("1.6");
    expect(declaration(mirror, "white-space")).toBe("pre-wrap");
    expect(declaration(mirror, "overflow-wrap")).toBe("anywhere");
    // the mirror must wrap tabs EXACTLY like the textarea: one missing
    // tab-size drifts every wrapped gutter number after a source tab
    expect(declaration(mirror, "tab-size")).toBe("4");
    // empty logical lines stay one row tall
    expect(declaration(ruleBody(".hk-code-editor-mirror-line"), "min-height")).toBe("1.4rem");
  });

  it("the format dock sits in the frame's bottom-right corner", () => {
    const dock = ruleBody(".hk-code-editor-dock");
    expect(declaration(dock, "position")).toBe("absolute");
    expect(declaration(dock, "inset-inline-end")).toBe("0.5rem");
    expect(declaration(dock, "bottom")).toBe("0.5rem");
    expect(declaration(dock, "display")).toBe("inline-flex");
    expect(declaration(dock, "pointer-events")).toBe("none");
    // the dock floats OVER the code: only its controls take events
    expect(declaration(ruleBody(".hk-code-editor-dock > *"), "pointer-events")).toBe("auto");
  });

  it("the invalid chip wears the family danger pair", () => {
    const chip = ruleBody(".hk-code-editor-chip");
    expect(declaration(chip, "color")).toBe("var(--hi-color-danger-fg, #a62937)");
    expect(declaration(chip, "background-color")).toContain("var(--hi-color-danger, #a62937)");
    expect(declaration(chip, "border-radius")).toBe("var(--radius-sm, 4px)");
    expect(declaration(chip, "text-overflow")).toBe("ellipsis");
  });

  it("the minimap column is clipped chrome with token-derived tint hooks", () => {
    const column = ruleBody(".hk-code-editor-minimap");
    expect(declaration(column, "position")).toBe("relative");
    expect(declaration(column, "flex-shrink")).toBe("0");
    expect(declaration(column, "width")).toBe("4rem");
    expect(declaration(column, "overflow")).toBe("hidden");
    expect(declaration(column, "background-color")).toBe("var(--hi-color-bg-elevated, #f6f8fa)");
    expect(declaration(column, "border-left")).toBe("1px solid var(--hi-color-border, #646464)");
    expect(declaration(column, "touch-action")).toBe("none");
    expect(declaration(column, "user-select")).toBe("none");
    // the tint hooks are color-mix over the family token pairs — the same
    // canonical fallback literals the rest of the sheet publishes
    expect(declaration(column, "--hk-code-editor-minimap-word"))
      .toContain("color-mix(in srgb, var(--hi-color-text-tertiary, #94a3b8)");
    expect(declaration(column, "--hk-code-editor-minimap-punct"))
      .toContain("color-mix(in srgb, var(--hi-color-text-tertiary, #94a3b8)");
    expect(declaration(column, "--hk-code-editor-minimap-literal"))
      .toContain("color-mix(in srgb, var(--hi-color-primary, #7aa2f7)");
    expect(declaration(column, "--hk-code-editor-minimap-cursor-fill"))
      .toContain("color-mix(in srgb, var(--hi-color-primary, #7aa2f7)");
    expect(declaration(column, "--hk-code-editor-minimap-cursor-edge"))
      .toContain("color-mix(in srgb, var(--hi-color-primary, #7aa2f7)");

    const canvas = ruleBody(".hk-code-editor-minimap > canvas");
    expect(declaration(canvas, "position")).toBe("absolute");
    expect(declaration(canvas, "pointer-events")).toBe("none");
    expect(declaration(canvas, "width")).toBe("100%");
    expect(declaration(canvas, "height")).toBe("100%");

    // with the map on, the dock shifts left by the column's width
    const dock = ruleBody(".hk-code-editor[data-minimap=true] .hk-code-editor-dock");
    // the source spells calc(4rem + 0.5rem); sass folds the constant calc
    expect(declaration(dock, "inset-inline-end")).toBe("4.5rem");
  });

  it("every rule is scoped under the editor, and no :root block exists", () => {
    // This sheet is vendored into a register_all() host's bundle: an
    // unscoped selector would paint the host's own document.
    const items = selectorItems(css);
    expect(items.length, "the selector walk must see the whole sheet").toBeGreaterThanOrEqual(14);
    const unscoped = items.filter((item) => !item.startsWith(".hk-code-editor"));
    expect(unscoped).toEqual([]);
    expect(css.includes(":root")).toBe(false);
  });
});
