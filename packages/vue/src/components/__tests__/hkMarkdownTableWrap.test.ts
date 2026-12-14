import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * Source contract for the markdown table rail (2026-10-24: a wide table —
 * many columns or one unbreakable cell — pushed every ancestor's min-content
 * width past its box, and clipping hosts (the chest report modal's reading
 * region, chat bubbles, report cards) left the far columns unreachable).
 *
 * WHERE THIS TEST POINTS NOW. The table override MOVED: it is no longer in
 * `HkMarkdownRenderer.tsx` but in the island module
 * (`packages/vue/src/islands/markdown/index.ts`), because the rail shape is part of the
 * HTML the island produces — the Rust renderer must emit the same two-level
 * wrapper, and a wrapper emitted by only one renderer is the divergence the
 * island exists to prevent. The assertions below follow the code to its new
 * home rather than being retired: the contract (two-level rail, delegation to
 * the base renderer, scroller in the overlay reconciliation) is unchanged, and
 * the component half of it (the overlay reconciliation) is still asserted
 * against the component.
 *
 * MUT:island-table-rail-scss — the SCSS half of these assertions lives here
 * because vitest never resolves stylesheets; deleting the two-level wrap from the
 * island reds the sibling assertion, and editing the sheet reds these.
 *
 * vitest never resolves stylesheets, so these are source contracts in the same
 * idiom as hkMarkdownLang.test.ts:
 *
 *   - the ISLAND overrides `table` to wrap the emitted table in the two-level
 *     rail shape (host + scroller), delegating to the base Renderer for the
 *     table markup itself;
 *   - the stylesheet gives the scroller the horizontal rail with the
 *     hidden-native-chrome contract (the 2026-10-01 native-bar rule) and makes
 *     the wrap a positioned rail host carrying the vertical margin;
 *   - the overlay-scrollbar reconciliation (in the COMPONENT) covers the
 *     scroller alongside `.hk-md-code`, so the rail gets the shared chrome and
 *     detaches with the block.
 */
const here = dirname(fileURLToPath(import.meta.url));
const tsx = readFileSync(join(here, "../HkMarkdownRenderer.tsx"), "utf-8");
const island = readFileSync(join(here, "../../islands/markdown/index.ts"), "utf-8");
const scss = readFileSync(join(here, "../HkMarkdownRenderer.scss"), "utf-8");

describe("markdown table rail contract", () => {
  // MUT:island-table-rail — dropping the two-level wrap from the island's
  // `renderer.table` reds the first assertion; restoring a table override in the
  // COMPONENT reds the last one (a second copy is the duplication line).
  it("the island wraps tables in the rail via the base renderer", () => {
    // The wrap is TWO-level (`.hk-md-table-wrap` host containing the
    // `.hk-md-table-scroll` viewport): the overlay engine anchors its track in
    // the viewport's PARENT, so a single-level wrap would rail against the whole
    // `.hk-markdown-body` instead of the table.
    expect(island).toMatch(
      /return\s*`<div class="hk-md-table-wrap"><div class="hk-md-table-scroll">\$\{inner\}<\/div><\/div>`;/,
    );
    // Delegation shape: the override calls the BASE Renderer's `table` with the
    // override's own `this`, so marked's table markup (alignments, head/body
    // split) survives. A replacement that dropped the delegation would lose
    // marked's table rendering; a wrap without the override is the
    // dead-selector shape.
    // The delegation itself, not the handle's spelling: the island reaches the
    // base Renderer through its LAZY module handle (`engine().Renderer`) rather
    // than the eagerly-imported `marked` namespace, because the whole point of
    // the loader is that `marked` is not evaluated at import time.
    expect(island).toMatch(
      /\(engine\(\)\.Renderer\)\.prototype\.table\.call\(this, token\)/,
    );
    // ... and the COMPONENT must no longer carry its own table override: a
    // second copy here is exactly the duplication the island deletes, and it
    // would silently win over the island's for the Vue renderer.
    expect(tsx).not.toMatch(/renderer\.table\s*=/);
  });

  it("the rail stylesheet keeps native chrome hidden on the scroller", () => {
    expect(scss).toMatch(
      /\.hk-md-table-scroll\s*\{[^}]*overflow-x:\s*auto/,
    );
    expect(scss).toMatch(
      /\.hk-md-table-scroll\s*\{[^}]*scrollbar-width:\s*none/,
    );
  });

  it("the wrap is a positioned host carrying the table's vertical margin", () => {
    // Host: wraps ONLY the scroller and is positioned, so the rail hugs the
    // table (no guard promotion of `.hk-markdown-body`); the margin lives here
    // because the scroll box never collapses margins with its children — this
    // keeps normal tables' surrounding rhythm identical to the pre-wrap bare
    // table.
    // MUT:island-table-wrap-margin — making the wrap static, or moving the margin
    // onto the table, reds these three assertions (the double-margin regression).
    expect(scss).toMatch(
      /\.hk-md-table-wrap\s*\{[^}]*position:\s*relative/,
    );
    expect(scss).toMatch(
      /\.hk-md-table-wrap\s*\{[^}]*margin:\s*0\.75em\s+0/,
    );
    expect(scss).toMatch(
      // `0\s*;` — a bare `margin:\s*0` would also prefix-match the bare-table
      // `margin: 0.75em 0` and false-pass the very double-margin regression this
      // reset exists to prevent.
      /\.hk-markdown \.hk-md-table-wrap table\s*\{[^}]*margin:\s*0\s*;/,
    );
  });

  it("the overlay reconciliation covers the rail alongside code blocks", () => {
    expect(tsx).toMatch(
      /querySelectorAll<HTMLElement>\("\.hk-md-code, \.hk-md-table-scroll"\)/,
    );
  });
});
