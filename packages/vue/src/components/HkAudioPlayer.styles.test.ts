import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Compiled-stylesheet guard for the legacy audio card's paint.
 *
 * The card's identity is the size rungs (`sm` 280px / `md` 360px /
 * `lg` 480px, with the header inset and the cover square scaling along)
 * and the dark-theme swap — both live ONLY in the sheet, the render
 * writes class names and a style attribute and nothing else.
 *
 * MUT: dropping a `max-width` from a size rung reddens that rung's case.
 * MUT: dropping the dark-theme background swap reddens the theme case.
 * MUT: dropping the `object-fit: cover` from the cover image reddens the
 * cover case.
 */

const componentDir = resolve(dirname(fileURLToPath(import.meta.url)));
const css = compile(resolve(componentDir, "HkAudioPlayer.scss")).css;
const flat = css.replace(/\n/g, " ");

/** Body of the first rule whose selector equals `selector` exactly, with
 *  comments removed: a commented-out declaration is NOT a declaration. */
function ruleBody(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = flat.match(new RegExp(`(?:^|\\n| )${escaped}\\s*\\{([^}]*)\\}`));
  expect(match, `rule ${selector} must exist in the compiled sheet`).toBeTruthy();
  return match![1].replace(/\/\*[\s\S]*?\*\//g, " ");
}

function declaration(body: string, property: string): string | null {
  const hits = [...body.matchAll(new RegExp(`(?<![-\\w])${property}\\s*:\\s*([^;]+);`, "g"))];
  return hits.length ? hits[hits.length - 1][1].trim() : null;
}

describe("HkAudioPlayer stylesheet contract (compiled)", () => {
  it("the card is a bordered column with the elevated wash and a soft shadow", () => {
    const body = ruleBody(".hk-audio-player");
    expect(declaration(body, "display")).toBe("flex");
    expect(declaration(body, "flex-direction")).toBe("column");
    expect(declaration(body, "background-color")).toBe("var(--hi-color-bg-container)");
    expect(declaration(body, "border")).toBe("1px solid var(--hi-color-border)");
    expect(declaration(body, "border-radius")).toBe("var(--radius-lg, 12px)");
    expect(declaration(body, "overflow")).toBe("hidden");
    expect(declaration(body, "box-shadow")).toBe("0 4px 16px rgba(0, 0, 0, 0.12)");
  });

  it("hover deepens the shadow", () => {
    expect(declaration(ruleBody(".hk-audio-player:hover"), "box-shadow")).toBe(
      "0 6px 24px rgba(0, 0, 0, 0.18)",
    );
  });

  it("the three size rungs are 280/360/480px wide", () => {
    expect(declaration(ruleBody(".hk-audio-player-sm"), "max-width")).toBe("280px");
    expect(declaration(ruleBody(".hk-audio-player-md"), "max-width")).toBe("360px");
    expect(declaration(ruleBody(".hk-audio-player-lg"), "max-width")).toBe("480px");
  });

  it("the dark theme swaps the card's surface, not its border", () => {
    const body = ruleBody("[data-theme=dark] .hk-audio-player");
    expect(declaration(body, "background-color")).toBe("var(--hi-surface)");
    expect(declaration(body, "border-color")).toBe("var(--hi-color-border)");
  });

  it("the header band and the cover square carry the medium metrics", () => {
    const header = ruleBody(".hk-audio-player-header");
    expect(declaration(header, "gap")).toBe("12px");
    expect(declaration(header, "padding")).toBe("16px");
    expect(declaration(header, "border-bottom")).toBe("1px solid var(--hi-color-border)");
    const cover = ruleBody(".hk-audio-player-cover");
    expect(declaration(cover, "width")).toBe("64px");
    expect(declaration(cover, "height")).toBe("64px");
    expect(declaration(cover, "border-radius")).toBe("var(--radius-md, 8px)");
    expect(declaration(cover, "flex-shrink")).toBe("0");
  });

  it("the cover image fills its box without distortion", () => {
    const body = ruleBody(".hk-audio-player-cover-image");
    expect(declaration(body, "width")).toBe("100%");
    expect(declaration(body, "height")).toBe("100%");
    expect(declaration(body, "object-fit")).toBe("cover");
  });

  it("the two text rows clip instead of wrapping", () => {
    for (const row of [".hk-audio-player-title", ".hk-audio-player-artist"]) {
      const body = ruleBody(row);
      expect(declaration(body, "white-space")).toBe("nowrap");
      expect(declaration(body, "overflow")).toBe("hidden");
      expect(declaration(body, "text-overflow")).toBe("ellipsis");
    }
    expect(declaration(ruleBody(".hk-audio-player-title"), "font-size")).toBe("14px");
    expect(declaration(ruleBody(".hk-audio-player-artist"), "font-size")).toBe("12px");
  });

  it("the native transport row spans the card width", () => {
    const body = ruleBody(".hk-audio-player-audio");
    expect(declaration(body, "width")).toBe("100%");
    expect(declaration(body, "padding")).toBe("12px 16px");
  });

  it("small scales the header, cover and both type steps down", () => {
    expect(
      declaration(ruleBody(".hk-audio-player-sm .hk-audio-player-header"), "padding"),
    ).toBe("12px");
    const cover = ruleBody(".hk-audio-player-sm .hk-audio-player-cover");
    expect(declaration(cover, "width")).toBe("48px");
    expect(declaration(cover, "height")).toBe("48px");
    expect(
      declaration(ruleBody(".hk-audio-player-sm .hk-audio-player-title"), "font-size"),
    ).toBe("13px");
    expect(
      declaration(ruleBody(".hk-audio-player-sm .hk-audio-player-artist"), "font-size"),
    ).toBe("11px");
  });

  it("large scales the header, cover and both type steps up", () => {
    expect(
      declaration(ruleBody(".hk-audio-player-lg .hk-audio-player-header"), "padding"),
    ).toBe("20px");
    const cover = ruleBody(".hk-audio-player-lg .hk-audio-player-cover");
    expect(declaration(cover, "width")).toBe("80px");
    expect(declaration(cover, "height")).toBe("80px");
    expect(
      declaration(ruleBody(".hk-audio-player-lg .hk-audio-player-title"), "font-size"),
    ).toBe("16px");
    expect(
      declaration(ruleBody(".hk-audio-player-lg .hk-audio-player-artist"), "font-size"),
    ).toBe("13px");
  });
});
