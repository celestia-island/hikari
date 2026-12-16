import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

/**
 * Source contract for the click-trigger confirm surface. vitest cannot see
 * stylesheets, and the load-bearing bit is a NEGATIVE one: the hover bubble
 * must stay pointer-transparent (it can never eat the pointer that summoned
 * it), while the click popup must take events only while visible — the node
 * survives a close, so an armed hidden box would swallow clicks in its last
 * footprint.
 */
const here = dirname(fileURLToPath(import.meta.url));
const scss = readFileSync(join(here, "HkTooltip.scss"), "utf8");

function ruleBlock(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = new RegExp(`${escaped}\\s*\\{([^}]*)\\}`).exec(scss);
  if (!match) throw new Error(`no rule for ${selector}`);
  return match[1]!
    .split("\n")
    .filter((line) => {
      const t = line.trim();
      return !t.startsWith("*") && !t.startsWith("/*") && !t.startsWith("//");
    })
    .join("\n");
}

describe("HkTooltip click-trigger sheet contract", () => {
  it("keeps the hover bubble pointer-transparent (annotation, not a control)", () => {
    expect(ruleBlock(".hk-tooltip-popup")).toMatch(/pointer-events:\s*none/);
  });

  it("arms pointer events on the click popup only while visible", () => {
    expect(ruleBlock(".hk-tooltip-popup--click")).toMatch(/pointer-events:\s*none/);
    expect(ruleBlock(".hk-tooltip-popup--click.hk-tooltip-visible")).toMatch(
      /pointer-events:\s*auto/,
    );
  });

  it("weights the confirm title and leaves the actions room", () => {
    const rule = ruleBlock(".hk-tooltip-popup--click .hk-tooltip-content");
    expect(rule).toMatch(/font-weight:\s*600/);
    expect(rule).toMatch(/margin-block-end:\s*var\(--space-6\)/);
  });

  /**
   * The unplaced-flash guard (2026-12-16 user video). An engaged popup
   * mounts into #hk-overlay-root BEFORE its placement pass, and a fixed
   * element without coordinates paints at its static position — the end
   * of <body>, wherever the root sits in flow — for one fully-visible
   * frame. The class is carried by HkTooltip.tsx for the window between
   * "popup mounted" and "updatePosition landed"; it must HIDE the box
   * without leaving layout (the placement pass still measures it).
   * MUT:tooltip-unplaced-flash — dropping this rule reproduces the flash
   * the recording caught.
   */
  it("hides an unplaced bubble with visibility, keeping it measurable", () => {
    const rule = ruleBlock(".hk-tooltip-popup.hk-tooltip-unplaced");
    expect(rule).toMatch(/visibility:\s*hidden/);
    // display:none would zero the box and make the clamp/flip pass a no-op.
    expect(rule).not.toMatch(/display:\s*none/);
    // The placed ring hinges on the unplaced one: opacity alone (the
    // visible class) cannot cover the frame — the box would still paint
    // at the body end with its opaque background.
    const base = ruleBlock(".hk-tooltip-popup");
    expect(base).toMatch(/position:\s*fixed/);
  });

  it("silences the pop transition under reduced motion", () => {
    // MUT:tooltip-reduced-motion — the house pattern (HkStepFlow /
    // HkCrossfade / HkImageViewer / HkStatusBar all carry one): the
    // opacity fade is non-trivial motion, so prefers-reduced-motion must
    // strip the transition. Without this pin a retune that drops the
    // media block ships unnoticed — the reduced-motion report surfaced it.
    expect(scss).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\.hk-tooltip-popup \{[\s\S]*?transition: none;[\s\S]*?\}\n\}/,
    );
  });

  it("rings the focused dialog surface", () => {
    const rule = ruleBlock(".hk-tooltip-popup--click:focus-visible");
    expect(rule).toMatch(/outline:\s*2px solid rgb\(var\(--color-primary\)\)/);
  });
});
