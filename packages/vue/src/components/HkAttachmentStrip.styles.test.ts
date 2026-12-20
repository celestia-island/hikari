import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * Source contract for the attachment action row (2026-12-21 user report on
 * the composer attachment strip: the lone delete button hugged the tile
 * corner over a barely-tinted thumbnail and there was no way to open the
 * preview from it). The row must be:
 *
 *   - a full-tile overlay (`position: absolute` + exactly `inset: 0`), so
 *     the scrim covers the entire thumbnail;
 *   - centered on BOTH axes (`display: flex` + `align-items: center` +
 *     `justify-content: center`), not anchored to a corner;
 *   - dark (`background: rgb(0 0 0 / 55%)`) — the previous hover state did
 *     not dim the artwork at all;
 *   - revealed by hover / keyboard focus / the click-pinned `.is-revealed`
 *     class, and inert at rest;
 *   - a single rule (a later duplicate would win the cascade while the
 *     first still satisfied the pins);
 *   - its two buttons ride the hikari icon button box (a ladder rung from
 *     the `size` prop; only ink/wash channels may be overridden on the
 *     seat — a seat-invented `--hi-icon-button-size` would resize the
 *     standard button and clip inside the short file chip).
 *
 * Each pin names its mutation:
 *
 *   MUT:attachment-actions-centering — dropping `inset: 0` (or writing a
 *   non-zero inset like `0 0 auto auto`) or either centering declaration
 *   from the row reds the geometry test;
 *   MUT:attachment-actions-scrim — lightening/removing the background reds
 *   the scrim test;
 *   MUT:attachment-actions-reveal — dropping `.is-revealed` (the click pin)
 *   or the resting opacity: 0 reds the reveal test;
 *   MUT:attachment-actions-pair — the TSX renders exactly two buttons
 *   (preview then remove): a lone delete button reds the pair test;
 *   MUT:attachment-actions-seat — adding `--hi-icon-button-size` (or any
 *   non-ink/wash channel) to the seat block, or a non-ladder `size` on the
 *   buttons, reds the seat test.
 */
const here = dirname(fileURLToPath(import.meta.url));
const scss = readFileSync(join(here, "HkAttachmentStrip.scss"), "utf-8");
const tsx = readFileSync(join(here, "HkAttachmentStrip.tsx"), "utf-8");

/** The stylesheet with comments stripped: a comment naming a guarded
 *  property must not satisfy a guard about it. Both comment kinds in the
 *  hikari sheets are removed. */
const scssCode = scss
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/^\s*\/\/.*$/gm, "");

/** Bodies of every top-level rule selecting `selector` exactly. Returns an
 *  array so a duplicate rule cannot hide behind the first one. */
function bodiesOf(selector: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < scssCode.length; i += 1) {
    const ch = scssCode[i];
    if (ch === "{") {
      if (depth === 0) {
        const selectors = scssCode
          .slice(start, i)
          .split(",")
          .map((s) => s.trim().replace(/\s+/g, " "));
        if (selectors.includes(selector)) {
          // Brace-count to the matching close: a nested block (the tile
          // media geometry) must stay inside the body the pins read.
          let bodyDepth = 0;
          for (let j = i; j < scssCode.length; j += 1) {
            if (scssCode[j] === "{") bodyDepth += 1;
            if (scssCode[j] === "}") {
              bodyDepth -= 1;
              if (bodyDepth === 0) {
                out.push(scssCode.slice(i + 1, j));
                break;
              }
            }
          }
        }
      }
      depth += 1;
    } else if (ch === "}" || ch === ";") {
      if (ch === "}") depth -= 1;
      start = i + 1;
    }
  }
  return out;
}

/** The single rule for `selector`; fails loudly on zero or duplicates. */
function soleBody(selector: string): string {
  const bodies = bodiesOf(selector);
  expect(bodies, `${selector} is declared exactly once`).toHaveLength(1);
  return bodies[0]!;
}

const ROW = ".hk-attachment-strip-actions";
const SEAT = ".hk-attachment-strip-action.hk-icon-button";
const TILE = ".hk-attachment-tile";

describe("HkAttachmentStrip action row contract", () => {
  it("is a full-tile overlay centered on both axes", () => {
    const body = soleBody(ROW);
    expect(body).toMatch(/position:\s*absolute;/);
    // Exact shorthand: `inset: 0 0 auto auto` is the old corner anchor and
    // still starts with `inset: 0`.
    expect(body).toMatch(/inset:\s*0;/);
    expect(body).toMatch(/display:\s*flex;/);
    expect(body).toMatch(/align-items:\s*center;/);
    expect(body).toMatch(/justify-content:\s*center;/);
  });

  it("paints a dark scrim over the whole tile", () => {
    const body = soleBody(ROW);
    expect(body).toMatch(/background:\s*rgb\(0 0 0 \/ 55%\)/);
  });

  it("is hidden and inert at rest, revealed on hover, focus-within and the click pin", () => {
    const body = soleBody(ROW);
    expect(body).toMatch(/opacity:\s*0;/);
    expect(body).toMatch(/pointer-events:\s*none;/);
    const marker = ".hk-attachment-tile:hover " + ROW;
    const at = scssCode.indexOf(marker);
    expect(at).toBeGreaterThanOrEqual(0);
    const selector = scssCode.slice(Math.max(0, scssCode.lastIndexOf(";", at)), scssCode.indexOf("{", at));
    expect(selector).toContain(marker);
    expect(selector).toContain(".hk-attachment-tile:focus-within " + ROW);
    expect(selector).toContain(".hk-attachment-tile.is-revealed " + ROW);
    const revealBlock = scssCode.slice(scssCode.indexOf("{", at), scssCode.indexOf("}", at));
    expect(revealBlock).toMatch(/opacity:\s*1;/);
    expect(revealBlock).toMatch(/pointer-events:\s*auto;/);
  });

  it("renders exactly the preview+remove pair as the tile action row", () => {
    const start = tsx.indexOf("function renderActions");
    expect(start).toBeGreaterThanOrEqual(0);
    const rest = tsx.slice(start);
    const body = rest.slice(0, rest.indexOf("function renderMedia"));
    const buttons = [...body.matchAll(/class="hk-attachment-strip-action"/g)];
    expect(buttons).toHaveLength(2);
    // The eye comes first, the X second.
    expect(body.indexOf('icon="eye"')).toBeGreaterThanOrEqual(0);
    expect(body.indexOf('icon="eye"')).toBeLessThan(body.indexOf('icon="close"'));
    expect(body).toMatch(/emit\("preview"/);
    expect(body).toMatch(/emit\("remove"/);
    // Both variants mount the shared row with a ladder rung: 24 on the
    // media tile, 16 on the file chip.
    expect(tsx).toContain("{renderActions(item, ready, 24)}");
    expect(tsx).toContain("{renderActions(item, ready, 16)}");
    const sizes = [...tsx.matchAll(/renderActions\(item, ready, (\d+)\)/g)].map((m) => m[1]);
    expect(sizes.sort()).toEqual(["16", "24"]);
  });

  it("lets HkIconButton own the box: ink/wash overrides only", () => {
    const body = soleBody(SEAT);
    // Declaration NAMES the seat overrides — a new channel (size, glyph,
    // radius, focus ring) is caught here, not just by a prefix match.
    const names = [...body.matchAll(/(^|[;{\s])(--[a-zA-Z-]+)\s*:/g)].map((m) => m[2]!);
    expect(names.sort()).toEqual([
      "--hi-icon-button-bg-active",
      "--hi-icon-button-bg-hover",
      "--hi-icon-button-icon-color",
      "--hi-icon-button-icon-color-active",
    ]);
    // No plain CSS box declarations either (radius/width/height/background
    // would be a hand-drawn replacement for the component own chrome).
    const propertyNames = [...body.matchAll(/(^|[;{\s])([a-z-]+)\s*:/g)]
      .map((m) => m[2]!)
      .filter((n) => !n.startsWith("--"));
    expect(propertyNames).toEqual([]);
    // The rung comes from the `size` prop on BOTH buttons (ladder rungs
    // 16/24 only), and the TSX never pins a custom size var on the seat.
    expect(tsx).not.toContain("--hi-icon-button-size");
    expect(scssCode).not.toContain("--hi-icon-button-size");
    expect(scssCode).not.toContain("--hi-icon-button-icon-size");
  });

  it("keeps the media tile 72x48 and the file chip tall enough for the 16 rung", () => {
    const tile = soleBody(TILE);
    const media = tile.slice(tile.indexOf('&[data-variant="media"]'));
    expect(media).toMatch(/width:\s*72px;/);
    expect(media).toMatch(/height:\s*48px;/);
    expect(tile).toMatch(/overflow:\s*hidden;/);
    expect(tile).toMatch(/border:\s*1px solid/);

    const chip = soleBody(".hk-attachment-tile-chip");
    expect(chip).toMatch(/min-height:\s*24px;/);
    expect(soleBody(".hk-attachment-tile-name")).toMatch(/max-width:\s*140px;/);
    expect(soleBody(".hk-attachment-tile-size")).toMatch(/font-family:.*mono/i);

    // Video play dim and upload progress dim stay the reference alphas.
    // Both selectors share the centered-overlay rule first, so the dim
    // lives in the second (single-property) rule of the same selector.
    const bodyWith = (selector: string, pattern: RegExp) => {
      const bodies = bodiesOf(selector);
      expect(bodies.some((body) => pattern.test(body)), selector + " " + pattern).toBe(true);
    };
    bodyWith(".hk-attachment-tile-play", /background:\s*rgb\(0 0 0 \/ 25%\)/);
    bodyWith(".hk-attachment-tile-progress", /background:\s*rgb\(0 0 0 \/ 30%\)/);
  });
});
