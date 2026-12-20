import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * Text pins for the data table's sheet. happy-dom applies no stylesheets, so
 * the CONTRACT lives here: the visually-hidden recipe the boolean cells lean
 * on, and the colour tokens the error cell reads.
 *
 * Without this file, deleting the sr-only rule (so "Yes"/"No" become visible
 * text beside the check icon) or reverting the error ink to a dead token
 * family would keep every DOM test green. MUT:datatable-scss-pins —
 * deleting the sr-only arm or reverting the error token reddens a case here.
 */
const scss = readFileSync(join(__dirname, "HkDataTable.scss"), "utf-8")
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/^[ \t]*\/\/.*$/gm, "");

describe("HkDataTable scss contract", () => {
  it("the sr-only twin really hides (the boolean accessible name depends on it)", () => {
    const block = scss.match(/\.hk-data-table__sr-only \{([^}]*)\}/);
    expect(block, "the sr-only rule exists").toBeTruthy();
    for (const arm of [
      "position: absolute",
      "width: 1px",
      "height: 1px",
      "padding: 0",
      "margin: -1px",
      "overflow: hidden",
      "clip: rect(0, 0, 0, 0)",
      "border: 0",
      "white-space: nowrap",
    ]) {
      expect(block![1], `sr-only carries ${arm}`).toContain(arm);
    }
  });

  it("every colour token belongs to the theme's real --hi-color-* family", () => {
    // `--hk-color-*` is a chest prefix this repository defines nowhere: a
    // lookup misses and silently falls back to the literal, which is how the
    // editor once ended up white-on-white in dark mode.
    const dead = scss.match(/--hk-color-[a-z-]+/g);
    expect(dead, "no dead --hk-color-* tokens").toBeNull();
  });

  it("each pinned rule is declared exactly once (a later copy cannot shadow it)", () => {
    for (const selector of [".hk-data-table__sr-only", ".hk-data-table__cell-error"]) {
      const hits = scss.match(new RegExp(selector.replace(/\./g, "\\.") + " ", "g"));
      expect(hits, selector + " declared once").toHaveLength(1);
    }
  });

  it("the error cell reads the foreground warning token, not the fill", () => {
    const block = scss.match(/\.hk-data-table__cell-error \{([^}]*)\}/);
    expect(block, "the error rule exists").toBeTruthy();
    expect(block![1]).toContain("--hi-color-warning-fg");
    expect(block![1]).not.toMatch(/var\(--hi-color-warning\)/);
  });
});
