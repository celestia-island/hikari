import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * Text pins for the data table's sheet. happy-dom applies no stylesheets, so
 * the CONTRACT lives here: the visually-hidden recipe the boolean cells lean
 * on, and the colour tokens the error cell reads.
 *
 * The assertions read the block's DECLARATIONS (never "the string appears
 * somewhere"), because a substring check passes for `max-width` where
 * `width` was meant and for a later override of the same property. The rule
 * lookup is anchored to a line start, so nesting the selector under some
 * ancestor does not satisfy it.
 *
 * MUT:datatable-scss-pins — deleting an arm of the sr-only recipe, giving the
 * error cell a background instead of an ink, or reverting it to the dead
 * `--hk-color-*` family all redden a case here.
 */
const scss = readFileSync(join(__dirname, "HkDataTable.scss"), "utf-8")
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/\/\/.*$/gm, "");

/** The declarations of the block whose selector starts a line and is exactly
 *  `selector` (an `.ancestor .target {` prefix does not match). */
function declarations(selector: string): Map<string, string> | null {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const hit = scss.match(new RegExp("^" + escaped + "[ \\t]*\\{([^}]*)\\}", "m"));
  if (!hit) return null;
  const out = new Map<string, string>();
  for (const part of hit[1]!.split(";")) {
    const colon = part.indexOf(":");
    if (colon < 0) continue;
    out.set(part.slice(0, colon).trim(), part.slice(colon + 1).trim());
  }
  return out;
}

describe("HkDataTable scss contract", () => {
  it("the sr-only twin really hides (the boolean accessible name depends on it)", () => {
    const block = declarations(".hk-data-table__sr-only");
    expect(block, "the sr-only rule exists").toBeTruthy();
    const want: Array<[string, string]> = [
      ["position", "absolute"],
      ["width", "1px"],
      ["height", "1px"],
      ["padding", "0"],
      ["margin", "-1px"],
      ["overflow", "hidden"],
      ["clip", "rect(0, 0, 0, 0)"],
      ["border", "0"],
      ["white-space", "nowrap"],
    ];
    for (const [property, value] of want) {
      expect(block!.get(property), "sr-only " + property).toBe(value);
    }
  });

  it("each pinned rule sets its property in exactly ONE block, however it is written", () => {
    // MUT:datatable-shadowed-rule — walk EVERY block in the sheet (whatever its
    // indentation, and whether it sits at top level, inside @media, or in a
    // comma-separated selector list) and count the blocks that both target the
    // rule AND declare the property. One later copy in ANY of those shapes
    // makes two and reddens; the older `^selector {` form only saw a top-level
    // copy, so an `@media` or comma-list shadow slipped past it.
    const blocks = [...scss.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
    for (const [selector, property] of [
      [".hk-data-table__sr-only", "clip"],
      [".hk-data-table__cell-error", "color"],
    ] as const) {
      const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const token = new RegExp(escaped + "(?![a-zA-Z0-9_-])");
      const owners = blocks.filter((b) => {
        const head = b[1]!.replace(/@[a-z-]+[^{]*$/i, "");
        // CSS property names are case-insensitive: `COLOR:` is the same claim
        // as `color:`, so the declaration match carries the `i` flag too.
        return token.test(head) && new RegExp("(?:^|;)\\s*" + property + "\\s*:", "i").test(b[2]!);
      });
      expect(owners, selector + " declares " + property + " exactly once").toHaveLength(1);
    }
  });

  it("the error cell reads the foreground warning token, not the fill", () => {
    const block = declarations(".hk-data-table__cell-error");
    expect(block, "the error rule exists").toBeTruthy();
    expect(block!.get("color")).toBe("var(--hi-color-warning-fg, #894800)");
    // no other ink on that cell, and no background painting the warning fill
    expect(block!.get("background-color")).toBeUndefined();
    expect(block!.get("background")).toBeUndefined();
  });

  it("carries no dead --hk-color-* token", () => {
    // `--hk-color-*` is a chest prefix defined nowhere here: the lookup misses
    // and silently falls back to a literal (white-on-white in dark mode).
    const dead = scss.match(/--hk-color-[a-z0-9_-]+/gi);
    expect(dead, "no dead --hk-color-* tokens").toBeNull();
  });
  it("keeps the consumer-header pick marker out of layout", () => {
    // A block or flex header slot squeezed to its content when the marker
    // was an inline-flex box; `display: contents` is the layout-neutral form
    // — MUT:range-header-wrapper-box reddens this.
    const rule = declarations(".hk-data-table__header-pick");
    expect(rule, "the marker has a rule").not.toBeNull();
    expect(rule!.get("display")).toBe("contents");
  });
});
