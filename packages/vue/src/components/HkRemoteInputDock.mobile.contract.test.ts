import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Source contract for the dock bar's phone portrait rules (2026-12-24 user
 * direction, upstreamed from the console dock):
 *
 * - the bar keeps ONE row of icon seats (flex-wrap: nowrap) with compact
 *   32px seats and horizontal scroll as the last-resort fallback;
 * - the horizontal scroll hides its native bar and traps the overscroll;
 * - the lead lane (host controls) stays on one line and never squeezes its
 *   buttons into a clipped stub.
 *
 * MUT:dock-bar-single-row — flex-wrap back to wrap or dropping the overflow
 * rules reddens the bar pins.
 * MUT:dock-seat-compact — dropping the 32px seat var reddens the seat pin.
 */
const componentDir = resolve(dirname(fileURLToPath(import.meta.url)));
const css = compile(resolve(componentDir, "HkRemoteInputDock.scss")).css;
const flat = css.replace(/\n/g, " ");

/** The compiled media block (its closing brace is matched by depth). */
function mediaBlock(query: string): string {
  const start = css.indexOf(query);
  if (start === -1) throw new Error(`media query ${query} must exist in the compiled sheet`);
  const open = css.indexOf("{", start);
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    if (css[i] === "{") depth++;
    else if (css[i] === "}") {
      depth--;
      if (depth === 0) return css.slice(open + 1, i);
    }
  }
  throw new Error(`media query ${query} never closes`);
}

function mediaRuleBody(media: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = media.match(new RegExp(`(?:^|[}\\n\\s])${escaped}\\s*\\{([^}]*)\\}`));
  if (!match) throw new Error(`rule ${selector} must exist inside the phone media block`);
  return match[1].replace(/\/\*[\s\S]*?\*\//g, " ");
}

function declaration(body: string, property: string): string | null {
  // The leading guard keeps `width` from matching inside `min-width` (the
  // compiled surface rule carries both declarations).
  const hits = [...body.matchAll(new RegExp(`(?<![\\w-])${property}\\s*:\\s*([^;]+);`, "g"))];
  return hits.length ? hits[hits.length - 1][1].trim() : null;
}

describe("HkRemoteInputDock phone portrait contract (compiled)", () => {
  const media = mediaBlock("@media (max-width: 767px)");

  it("keeps the dock on ONE row of compact 32px seats with horizontal scroll", () => {
    // MUT:dock-bar-single-row — restoring flex-wrap: wrap reddens this pin.
    const bar = mediaRuleBody(media, ".hk-remote-input-dock[data-dock] .hk-remote-input-dock__bar");
    expect(declaration(bar, "flex-wrap")).toBe("nowrap");
    expect(declaration(bar, "gap")).toBe("0.125rem");
    expect(declaration(bar, "overflow-x")).toBe("auto");
    expect(declaration(bar, "overflow-y")).toBe("hidden");
    expect(declaration(bar, "scrollbar-width")).toBe("none");
    expect(declaration(bar, "overscroll-behavior-x")).toBe("contain");
    expect(media).toMatch(/hk-remote-input-dock__bar::-webkit-scrollbar\s*\{[^}]*display:\s*none/);
    // MUT:dock-seat-compact — dropping the 32px seat var reddens this pin.
    const seat = mediaRuleBody(
      media,
      ".hk-remote-input-dock[data-dock] .hk-remote-input-dock__item-btn.hk-icon-button",
    );
    expect(declaration(seat, "--hi-icon-button-size")).toBe("32px");
  });

  it("lets the lead lane keep its labels on one line", () => {
    const lead = mediaRuleBody(media, ".hk-remote-input-dock[data-dock] .hk-remote-input-dock__lead");
    expect(declaration(lead, "flex-wrap")).toBe("nowrap");
    expect(declaration(lead, "flex")).toBe("none");
    expect(declaration(lead, "min-width")).toBe("0");
    const leadBtn = mediaRuleBody(
      media,
      ".hk-remote-input-dock[data-dock] .hk-remote-input-dock__lead > .hk-btn",
    );
    expect(declaration(leadBtn, "flex")).toBe("none");
    expect(declaration(leadBtn, "min-width")).toBe("0");
    expect(declaration(leadBtn, "padding-inline")).toBe("0.375rem");
  });

  it("spans the dock bar surface across the phone width", () => {
    const surface = mediaRuleBody(media, ".hk-remote-input-dock[data-dock] .hk-dock-bar-surface");
    expect(declaration(surface, "width")).toBe("100%");
    expect(declaration(surface, "max-width")).toBe("100%");
    expect(declaration(surface, "padding")).toBe("0.25rem");
    const bar = mediaRuleBody(media, ".hk-remote-input-dock[data-dock] .hk-dock-bar");
    expect(declaration(bar, "width")).toBe("100%");
  });

  it("gives the bar room for the seat badge and focus ring", () => {
    // MUT:dock-mobile-bar-room — dropping the bar's padding-block clips the
    // badge's 9px overhang and the 4px seat focus ring inside the
    // overflow-y: hidden clip on portrait phones.
    const bar = mediaRuleBody(media, ".hk-remote-input-dock[data-dock] .hk-remote-input-dock__bar");
    expect(declaration(bar, "padding-block")).toBe("0.75rem");
    expect(declaration(bar, "padding-inline")).toBe("0.75rem");
  });
});
