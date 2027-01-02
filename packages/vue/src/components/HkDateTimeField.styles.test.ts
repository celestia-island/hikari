import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

const here = resolve(dirname(fileURLToPath(import.meta.url)));

function compiled(): string {
  return compile(resolve(here, "HkDateTimeField.scss"), { style: "compressed" }).css;
}

function source(file: string): string {
  return readFileSync(resolve(here, file), "utf8");
}

describe("HkDateTimeField stylesheet contract", () => {
  it("fills its form column without forcing a minimum width", () => {
    const css = compiled();
    const rootRule = /\.hk-dtf\{[^}]*\}/.exec(css)?.[0] ?? "";
    expect(rootRule).toMatch(/display:\s*block/);
    expect(rootRule).toMatch(/width:\s*100%/);
    expect(rootRule).toMatch(/min-width:\s*0/);
  });

  it("lets both segments shrink inside the row and ellipsize instead of overflowing", () => {
    const css = compiled();
    const rowRule = /\.hk-dtf-row\{[^}]*\}/.exec(css)?.[0] ?? "";
    expect(rowRule).toMatch(/display:\s*flex/);
    expect(rowRule).toMatch(/min-width:\s*0/);
    expect(rowRule).toMatch(/gap:\s*var\(--space-6/);
    expect(css).toMatch(/\.hk-dtf-date\{[^}]*flex:\s*1\.25 1 0/);
    expect(css).toMatch(/\.hk-dtf-date\{[^}]*min-width:\s*0/);
    expect(css).toMatch(/\.hk-dtf-time\{[^}]*flex:\s*0?\.9 1 0/);
    expect(css).toMatch(/\.hk-dtf-time\{[^}]*min-width:\s*0/);
  });

  it("styles the label and its disabled state from the shared tokens", () => {
    const css = compiled();
    expect(css).toMatch(/\.hk-dtf-label\{[^}]*font-size:\s*var\(--text-xs/);
    expect(css).toMatch(/\.hk-dtf-label\{[^}]*color:\s*rgb\(var\(--color-text\)\s*\/\s*var\(--hk-field-label-alpha/);
    expect(css).toMatch(/\.hk-dtf\.is-disabled \.hk-dtf-label\{[^}]*opacity:\s*0?\.55/);
  });

  it("never uses !important or literal colors", () => {
    const css = compiled();
    expect(css).not.toContain("!important");
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(css).not.toMatch(/rgba?\(\s*\d+\s*,/);
    const tsx = source("HkDateTimeField.tsx");
    expect(tsx).not.toContain("!important");
    expect(tsx).not.toMatch(/#[0-9a-fA-F]{6}\b/);
    expect(tsx).not.toMatch(/rgba?\(\s*\d/);
    expect(tsx).toContain('import "./HkDateTimeField.scss"');
  });

  it("keeps the child clear buttons disabled in the source", () => {
    const tsx = source("HkDateTimeField.tsx")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\/\/[^\n]*/g, "");
    expect(tsx.match(/clearable=\{false\}/g) ?? []).toHaveLength(2);
  });
});
