import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Compiled-stylesheet guard for the expansion panel's NATIVE Rust fold.
 *
 * The Rust mirror renders <details class="hk-expansion-panel"> with the
 * header on <summary>: a native click flips the open ATTRIBUTE, never the
 * Vue data-open marker, so every fold rule must repeat on details[open].
 * Without these rules the browser folds the panel while the border, the
 * chevron and the 0fr body track all stay in the closed frame.
 *
 * MUT:panel-open-chevron — deleting the details[open] chevron rotation
 * reddens the chevron case.
 * MUT:panel-open-body — deleting the details[open] body track reddens the
 * body case.
 */

const componentDir = resolve(dirname(fileURLToPath(import.meta.url)));
const css = compile(resolve(componentDir, "HkExpansionPanel.scss")).css;
const flat = css.replace(/\/\*[\s\S]*?\*\//g, " ");

function ruleBody(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = flat.match(new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`));
  expect(match, `rule ${selector} must exist in the compiled sheet`).toBeTruthy();
  return match![1].replace(/\/\*[\s\S]*?\*\//g, " ");
}

function declaration(body: string, property: string): string | null {
  const hits = [...body.matchAll(new RegExp(`${property}\\s*:\\s*([^;]+);`, "g"))];
  return hits.length ? hits[hits.length - 1][1].trim() : null;
}

describe("HkExpansionPanel stylesheet contract (compiled)", () => {
  it("the summary hides the native disclosure marker", () => {
    const body = ruleBody("summary.hk-expansion-panel-header");
    expect(declaration(body, "list-style")).toBe("none");
    const marker = ruleBody("summary.hk-expansion-panel-header::-webkit-details-marker");
    expect(declaration(marker, "display")).toBe("none");
  });

  it("the native details[open] path rotates the chevron", () => {
    const body = ruleBody("details.hk-expansion-panel[open] .hk-expansion-panel-chevron");
    expect(declaration(body, "transform")).toBe("rotate(180deg)");
  });

  it("the native details[open] path opens the 0fr -> 1fr body track", () => {
    const body = ruleBody("details.hk-expansion-panel[open] .hk-expansion-panel-body");
    expect(declaration(body, "grid-template-rows")).toBe("1fr");
  });

  it("the native details[open] path lifts the content visibility", () => {
    const body = ruleBody("details.hk-expansion-panel[open] .hk-expansion-panel-content");
    expect(declaration(body, "visibility")).toBe("visible");
  });

  it("a disabled summary keeps pointer clicks off the header", () => {
    const body = ruleBody(
      "details.hk-expansion-panel[data-disabled] > summary.hk-expansion-panel-header",
    );
    expect(declaration(body, "pointer-events")).toBe("none");
  });
});
