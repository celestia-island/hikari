/**
 * The sheet-level guard for compact-with-inline-versions (the fold).
 *
 * Why this pin and not documentation: the fold lives in the SHARED sheet
 * (`styles/admin-tokens.scss`, mirrored into the Rust crate), not in the
 * component — so HkStatusBar.test.tsx can only see the ATTR wiring, and
 * jsdom cannot evaluate a media query to see the fold. PR #1675's
 * mutation M2 (fold media `1023px` → `4095px`) compiled clean, kept the
 * whole vitest suite green, and swallowed the restore at every real
 * desktop width — the component tests never noticed.
 *
 * This file reads the sheet SOURCE and pins the structural facts the
 * compiled CSS depends on:
 *   1. the restore rule (`[data-compact][data-inline-versions]` →
 *      `.s-status-bar-tag-value` shown) exists;
 *   2. the fold media query `(max-width: 1023px)` sits INSIDE the
 *      restore block, so it compiles after it at equal specificity and
 *      wins inside the range;
 *   3. the fold restates the compact contract (gap/padding/min-height
 *      and the hidden value grid), so a folded pill is byte-for-byte
 *      the bare-dot pill compact always rendered.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const sheet = readFileSync(join(here, "../styles/admin-tokens.scss"), "utf-8");

/** The `[data-compact]` block's source, from its selector to the close
 *  of its rule (the sheet nests, so the block owns the fold). */
function compactBlock(): string {
  return firstBlock(".s-status-bar-tag[data-compact] {", "the compact block must exist in admin-tokens.scss");
}

/** The source of the FIRST rule opening with exactly `selector`, through
 *  its matching close brace (the sheet nests — count braces). The exact
 *  indexOf keeps longer family members (`.s-status-bar-tag-label {`)
 *  from matching. */
function firstBlock(selector: string, missing: string): string {
  const start = sheet.indexOf(selector);
  expect(start, missing).toBeGreaterThan(-1);
  let depth = 0;
  let end = start;
  for (let i = sheet.indexOf("{", start); i < sheet.length; i++) {
    if (sheet[i] === "{") depth++;
    if (sheet[i] === "}") {
      depth--;
      if (depth === 0) {
        end = i;
        break;
      }
    }
  }
  return sheet.slice(start, end + 1);
}

describe("the compact inline-versions sheet contract", () => {
  it("restores the version grid inside [data-compact][data-inline-versions]", () => {
    const block = compactBlock();
    const restore = block.match(
      /&\[data-inline-versions\] \{[\s\S]*?\n  \}/,
    );
    expect(restore, "the inline-versions restore block must exist").toBeTruthy();
    expect(restore![0]).toContain(".s-status-bar-tag-value");
    expect(restore![0]).toContain("display: inline-grid");
    expect(restore![0]).toContain("gap: 10px");
  });

  it("folds the rows back below 1024px, inside the restore block", () => {
    const block = compactBlock();
    const restore = block.match(/&\[data-inline-versions\] \{[\s\S]*?\n  \}/)!;
    const fold = restore[0].match(/@media \(max-width: 1023px\) \{[\s\S]*?\n    \}/);
    expect(fold, "the 1023px fold must sit inside the restore block").toBeTruthy();
    expect(fold![0]).toContain("display: none");
    // The fold restates the bare-dot contract, not something new.
    expect(fold![0]).toContain("gap: 0");
    expect(fold![0]).toContain("padding: 8px");
    expect(fold![0]).toContain("min-height: 28px");
  });

  it("never widens the fold past the compact base block", () => {
    // The fold must NOT appear outside the restore block (a stray
    // top-level fold would hide versions in full-mode footers too).
    const block = compactBlock();
    const foldCount = (block.match(/@media \(max-width: 1023px\)/g) ?? []).length;
    expect(foldCount, "exactly one fold, scoped to the restore").toBe(1);
    const before = sheet.slice(0, sheet.indexOf(".s-status-bar-tag[data-compact] {"));
    expect(before).not.toContain("data-inline-versions");
  });
});

describe("the pill's min-width floor (2026-12-31 user report) — the highlight covers the whole pill", () => {
  // A squeezed footer (a narrow window or a wide centre strip shrinking
  // the min-width: 0 wing track) used to shrink the tag's BOX below its
  // rows while the rows kept painting their full nowrap text outside it:
  // the pill's background and its :active highlight covered only the
  // left segment and "branch:hash" rendered on the bare bar. The floor
  // CANNOT come from the min-content chain — the version cell zeroes it
  // by design (overflow: hidden makes the automatic minimum size 0, and
  // the static layer's min-width: 0 zeroes the cell's own min-content),
  // which is exactly what let the box detach from its content. The
  // floor is therefore stated directly on the pill as max-content.
  it("pins min-width: max-content on .s-status-bar-tag", () => {
    const block = firstBlock(".s-status-bar-tag {", "the tag block must exist in admin-tokens.scss");
    expect(block).toMatch(/min-width:\s*max-content;/);
  });

  it("keeps the version cell's marquee-window contract that the floor relies on", () => {
    // The cap (not the chain) bounds max-content for a long branch
    // identity: the cell's max-width caps the tag's max-content
    // contribution, and the marquee scrolls anything past the cap
    // INSIDE the box. Dropping either declaration regresses that
    // window (uncapped rows stretch the footer; an uncapped floor
    // would fight the cap), so both stay pinned here.
    const cell = firstBlock(".s-status-bar-version {", "the version cell block must exist in admin-tokens.scss");
    expect(cell).toMatch(/min-width:\s*0;/);
    expect(cell).toMatch(/overflow:\s*hidden;/);
    expect(cell).toMatch(/max-width:\s*min\(40vw, 24rem\);/);
  });

  it("keeps the popover value wrapper's own min-width: 0", () => {
    // The popover clamps long identities through THIS wrapper, not
    // through the pill floor; its shrink contract is independent.
    const wrapper = firstBlock(".s-status-bar-popover-value {", "the popover value wrapper block must exist in admin-tokens.scss");
    expect(wrapper).toMatch(/min-width:\s*0;/);
    expect(wrapper).toMatch(/max-width:\s*min\(16rem, 60vw\);/);
  });
});
