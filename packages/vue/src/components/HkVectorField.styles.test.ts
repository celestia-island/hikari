import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Compiled-stylesheet and source contract for HkVectorField.
 *
 * Vitest stubs CSS, so the runtime suite cannot see a lost token bridge:
 * this test compiles HkVectorField.scss and pins the semantic token hooks,
 * the responsive width/max-width pair, the empty outline, the absence of
 * !important and of literal colours. A source scan pins the "real data
 * only" promise — no RNG enters the geometry or the paint.
 */

const here = resolve(dirname(fileURLToPath(import.meta.url)));

function compiled(): string {
  return compile(resolve(here, "HkVectorField.scss"), {
    style: "compressed",
  }).css;
}

function source(file: string): string {
  return readFileSync(resolve(here, file), "utf8");
}

describe("HkVectorField stylesheet contract", () => {
  it("bridges every ink through semantic theme tokens with channel fallbacks", () => {
    const css = compiled();
    expect(css).toMatch(/--hk-vector-field-ink-positive:\s*var\(--color-primary/);
    expect(css).toMatch(/--hk-vector-field-ink-negative:\s*var\(--color-accent/);
    expect(css).toMatch(/--hk-vector-field-ink-zero:\s*var\(--color-muted/);
    expect(css).toMatch(/--hk-vector-field-ink-frame:\s*var\(--color-border/);
  });

  it("is responsive inside narrow (mobile) containers", () => {
    const css = compiled();
    const rootRule = /\.hk-vector-field\{[^}]*\}/.exec(css)?.[0] ?? "";
    expect(rootRule).toMatch(/width:\s*100%/);
    expect(rootRule).toMatch(/max-width:\s*var\(--hk-vector-field-size/);
    expect(rootRule).toMatch(/min-width:\s*0/);
    expect(css).toMatch(/\.hk-vector-field-plot\{[^}]*aspect-ratio:\s*1\s*\/\s*1/);
    expect(css).toMatch(/\.hk-vector-field-canvas\{[^}]*width:\s*100%[^}]*height:\s*100%/);
  });

  it("styles the caption and the honest empty outline from tokens", () => {
    const css = compiled();
    expect(css).toMatch(/\.hk-vector-field-caption\{[^}]*font-size:\s*var\(--text-2xs/);
    expect(css).toMatch(/\.hk-vector-field-caption\{[^}]*color:\s*rgb\(var\(--color-muted/);
    expect(css).toMatch(/\.hk-vector-field\[data-empty\]\s+\.hk-vector-field-plot\{[^}]*border:\s*1px dashed rgb\(var\(--color-border/);
    expect(css).toMatch(/data-empty\]\[data-shape=(?:"cube"|cube)\]\s+\.hk-vector-field-plot\{[^}]*border-radius:\s*var\(--radius-sm/);
  });

  it("never uses !important or literal colours", () => {
    const css = compiled();
    expect(css).not.toContain("!important");
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(css).not.toMatch(/rgba?\(\s*\d+\s*,/);
    const tsx = source("HkVectorField.tsx");
    expect(tsx).not.toContain("!important");
    expect(tsx).not.toContain("--force");
  });
});

describe("HkVectorField real-data guard", () => {
  it("never generates geometry or values from RNG sources", () => {
    for (const file of ["vectorField.ts", "HkVectorField.tsx"]) {
      const text = source(file);
      expect(text, file + " must not randomize data").not.toMatch(
        /Math\.random|randomUUID|crypto\.getRandomValues/,
      );
    }
  });

  it("renders one canvas 2D per component rather than a node per dimension", () => {
    const tsx = source("HkVectorField.tsx");
    expect(tsx).toContain('getContext("2d")');
    expect(tsx).toContain("<canvas");
    expect(tsx).not.toMatch(/v-for/);
  });
});