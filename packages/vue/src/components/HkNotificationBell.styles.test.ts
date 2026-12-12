import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * Text pins for the bell's sheet layout and the dismiss-glyph ink
 * (round-3 review, PR #1333): both fixes lived in scss no test read,
 * so a revert stayed green. Comments are stripped before matching.
 */
const scss = readFileSync(join(__dirname, "HkNotificationBell.scss"), "utf-8")
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/^[ \t]*\/\/.*$/gm, "");

describe("HkNotificationBell scss contract", () => {
  it("the tally's sr-only twin really hides (the a11y recipe is pinned here)", () => {
    // The badge's accessible name is real text in a visually-hidden span;
    // happy-dom applies no stylesheets, so the CONTRACT lives here — every
    // arm of the sr-only recipe must survive a revert that would make the
    // twin visible (or, worse, leave it in flow and break the row).
    const block = scss.match(/\.hk-notification-row__sr-only \{([^}]*)\}/);
    expect(block, "the sr-only rule exists").toBeTruthy();
    for (const arm of [
      "position: absolute",
      "width: 1px",
      "height: 1px",
      "overflow: hidden",
      "clip-path: inset(50%)",
      "white-space: nowrap",
    ]) {
      expect(block![1], `sr-only carries ${arm}`).toContain(arm);
    }
  });

  it("each load-bearing rule is declared ONCE (a duplicate top-level rule could override it unseen)", () => {
    // The row helpers extract the FIRST matching rule, so an appended
    // duplicate with the same selector wins the cascade while the pinned
    // body stays present (final-residual class). Counting the selector at
    // file scope closes it for the rules these pins defend.
    for (const selector of [
      ".hk-notification-center__list {",
      ".hk-notification-row {",
      ".hk-notification-row__icon-count {",
      ".hk-notification-center__foot {",
    ]) {
      const hits = scss.split(selector).length - 1;
      expect(hits, `${selector} declared exactly once`).toBe(1);
    }
  });

  it("the panel body is a definite 22rem inside the max-content popover", () => {
    expect(scss).toContain("width: 22rem;");
    // The old `min(22rem, 100%)` clamp is the dead-band root cause.
    expect(scss).not.toMatch(/width:\s*min\(/);
  });

  it("the sheet branch follows the viewport AND resets the desktop max-width", () => {
    expect(scss).toMatch(
      /\.hk-is-sheet &\s*\{[^}]*width:\s*100%;[^}]*max-width:\s*none;/,
    );
  });

  it("the clear-all foot is an edge band: one token, glass pad cancelled", () => {
    // Ruling 2026-12-12: the divider above, the trailing glass edge and
    // the floor owe the button ONE uniform inset. The 2026-11-19 patch
    // pinned only the floor and left the trio 8/4/12 with the button
    // outdented past the rows' content line. The band must (a) come
    // from the shared mixin — a hand-rolled padding trio is exactly the
    // drift the ruling retires — and (b) mirror the glass panel's OWN
    // fallback in the cancel, or an unset --hk-pad under-cancels and
    // the 4px stacks back on top of the band's 8px (8/4+8/12 again).
    const footBlock = scss.match(/^\.hk-notification-center__foot \{([\s\S]*?)\n\}/m);
    expect(footBlock).toBeTruthy();
    expect(footBlock![1]).toContain(
      '$panel-pad: "var(--hk-pad, var(--space-4, 0.25rem))"',
    );
    // The family step is stated AT the call site (guard-enforced for
    // every band): an implicit fallback would silently inherit the
    // compact-popover step onto whatever surface hosts the band next.
    expect(footBlock![1]).toContain('$fallback: "var(--space-8, 0.5rem)"');
    // The mixin is the ONLY padding source in the band's OWN
    // declarations: any longhand here would fight the shorthand and
    // re-split the corners. Nested blocks are stripped first so a
    // legal child rule (a scoped inner element's padding) does not
    // false-positive this pin (MUT:t1), while a hand
    // padding on the band itself — before or AFTER a nested block —
    // stays red (MUT:x2).
    const ownDecls = footBlock![1].replace(/\{[\s\S]*?\}/g, ";");
    expect(ownDecls).not.toMatch(/padding(-[a-z-]+)?\s*:/);
    // The gap ABOVE the divider stays the list's rhythm (the rows' own
    // floor padding lands there) — it is not part of the invariant.
    expect(footBlock![1]).toMatch(/margin-top:\s*var\(--space-8, 0\.5rem\)/);
  });

  it("the popover sheet floor fallback and the bell re-mirror are pinned to the SAME expression (coupling pin)", () => {
    // rv2-adv round-2: the sheet half of the coupling was only pinned
    // on the bell's side — retuning HkPopover's sheet floor fallback
    // (the natural --space-12 → --space-16 step) left the re-mirror at
    // --space-12 and the mobile floor silently grew to inset+4. Both
    // files must carry the same literal.
    const popover = readFileSync(join(__dirname, "HkPopover.scss"), "utf-8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/^[ \t]*\/\/.*$/gm, "");
    expect(popover).toContain(
      "padding-bottom: calc(var(--hk-pad, var(--space-12, 0.75rem)) + env(safe-area-inset-bottom, 0px));",
    );
    expect(scss).toContain("var(--hk-pad, var(--space-12, 0.75rem))");
  });

  it("the popover glass fallback and the bell cancel are pinned to the SAME expression (coupling pin)", () => {
    // rv1900-adv round-1: HkPopover retuning its glass fallback (say
    // --space-4 → --space-6) left the bell's mirrored cancel untouched
    // and every test green — the two files must drift together or the
    // equalities silently re-stack. Pinned at LITERAL granularity,
    // deliberately stricter than "same value": a coordinated retune
    // must touch both pins (rv2-mut round-2 p2), so the coupling can
    // never silently fall back to string equality of different steps
    // (MUT:p1, MUT:p2).
    // Both halves read the same literal.
    const popover = readFileSync(join(__dirname, "HkPopover.scss"), "utf-8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/^[ \t]*\/\/.*$/gm, "");
    const glassPad = 'padding: var(--hk-pad, var(--space-4, 0.25rem));';
    expect(popover).toContain(glassPad);
    expect(scss).toContain('$panel-pad: "var(--hk-pad, var(--space-4, 0.25rem))"');
  });

  it("the sheet branch re-mirrors the floor cancel at the sheet's --space-12 fallback", () => {
    // HkPopover's sheet floor pad fallback is --space-12 + safe-area,
    // not the glass 4px: without this re-mirror, when --hk-pad is
    // unset the floor keeps its 12px panel pad, the glass 4px cancel
    // under-cancels, and 8px of panel pad sits UNDER the band's own
    // inset (a 16px floor against the desktop 8px). With --hk-pad set,
    // both reads track the token; safe-area stays stacked ON TOP — it
    // is chrome clearance (home bar), not content inset.
    const footBlock = scss.match(/^\.hk-notification-center__foot \{([\s\S]*?)\n\}/m);
    expect(footBlock).toBeTruthy();
    expect(footBlock![1]).toMatch(
      /\.hk-is-sheet &[^}]*margin-block-end:\s*calc\(-1 \* var\(--hk-pad, var\(--space-12, 0\.75rem\)\)\);/,
    );
  });

  it("the row centers its columns against the ROW height (one-line rows included)", () => {
    // Default stretch stretched a one-line body to the 24px dismiss
    // button and hugged the title to the body's top — visibly off the
    // shared center line exactly when the row has a single line
    // (user report 2026-11-17).
    expect(scss).toMatch(/^\.hk-notification-row \{[^}]*align-items:\s*center;/m);
  });

  it("the text block carries the measured optical lift against the row center", () => {
    // The line box centers geometrically, but the CJK stack's
    // ascent/descent asymmetry parks the ink ~1px low (user report
    // 2026-11-17). The body must keep the measured -1px lift, or the
    // title/desc/actions lose their shared center line again.
    const bodyBlock = scss.match(/^\.hk-notification-row__body \{([^}]*)\}/m);
    expect(bodyBlock).toBeTruthy();
    expect(bodyBlock![1]).toMatch(/position:\s*relative;/);
    expect(bodyBlock![1]).toMatch(/top:\s*-1px;/);
  });

  it("the tone glyph carries no stretch-era first-line padding hack", () => {
    // `padding-top: 2px` was an optical nudge for the first line under
    // stretch; under row centering it parks the glyph below the shared
    // center line, so the icon rule must not carry any padding-top.
    const iconBlock = scss.match(/^\.hk-notification-row__icon \{([^}]*)\}/m);
    expect(iconBlock).toBeTruthy();
    expect(iconBlock![1]).not.toContain("padding-top");
  });

  it("the dismiss glyph ink rides --hi-icon-button-icon-color (ancestor color is inert)", () => {
    // Rest ink on the button, plus the row-hover/focus-within brighten —
    // both through the var channel the ghost button itself consumes.
    // The rest rule is anchored at line start so the joint block's
    // :focus-within selector line cannot satisfy it for the 40% value
    // (round-6 review: deleting just the rest arm kept the file green).
    expect(scss).toMatch(
      /^\.hk-notification-row__actions \.hk-icon-button \{[^}]*--hi-icon-button-icon-color:\s*rgb\(var\(--color-text\) \/ 40%\)/m,
    );
    // The joint rule block: BOTH pseudo-classes must key the var, each
    // in its own selector arm (a mutant that keeps only :focus-within
    // and downgrades :hover to inert ancestor color fails here).
    expect(scss).toMatch(
      /\.hk-notification-row:hover \.hk-notification-row__actions \.hk-icon-button,\s*\n\.hk-notification-row:focus-within \.hk-notification-row__actions \.hk-icon-button\s*\{[^}]*--hi-icon-button-icon-color:\s*rgb\(var\(--color-text\) \/ 85%\)/,
    );
    // Exactly ONE declaration per ink value: the old third arm asserted
    // only the property NAME on the focus-within selector, which the joint
    // block above already covers (redundant) while an appended second
    // declaration could override it unseen (final-residual fix).
    expect(
      scss.match(/--hi-icon-button-icon-color:\s*rgb\(var\(--color-text\) \/ 40%\)/g) ?? [],
    ).toHaveLength(1);
    expect(
      scss.match(/--hi-icon-button-icon-color:\s*rgb\(var\(--color-text\) \/ 85%\)/g) ?? [],
    ).toHaveLength(1);
  });

  it("the list is its own containing block for the leaving ghosts", () => {
    // HkListTransition lifts a leaving row to `position: absolute` and pins
    // it to its pre-patch box. If the nearest positioned ancestor is the
    // WRAP (outside the scroller), the ghost escapes the list's clip and is
    // pinned in LAYOUT coordinates while the viewport is scrolled — real
    // Chrome measurement (2026-11-20): a row dismissed from a scrolled list
    // painted 629px away from where the user saw it, i.e. no visible fade.
    // `position: relative` makes the ghost live inside the scroller, where
    // it is clipped and moves with the content.
    const listBlock = scss.match(/^\.hk-notification-center__list \{([^}]*)\}/m);
    expect(listBlock, "the list rule exists").toBeTruthy();
    expect(listBlock![1]).toContain("position: relative");
    expect(listBlock![1], "and it stays the scroll container").toContain("overflow-y: auto");
  });
});
