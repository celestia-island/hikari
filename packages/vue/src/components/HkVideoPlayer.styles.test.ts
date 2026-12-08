import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Compiled-stylesheet guard for the legacy video card's paint.
 *
 * The frame's whole look lives in the sheet: the bordered shadowed box,
 * the full-width black-backplated video, and the two WebKit-only retints
 * of the native control panel. The render writes class names and a style
 * attribute and nothing else.
 *
 * MUT: dropping the `background-color: #000` from the video reddens the
 * backplate case.
 * MUT: dropping either WebKit retint reddens the retint case.
 */

const componentDir = resolve(dirname(fileURLToPath(import.meta.url)));
const css = compile(resolve(componentDir, "HkVideoPlayer.scss")).css;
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

describe("HkVideoPlayer stylesheet contract (compiled)", () => {
  it("the frame is a bordered, shadowed box with clipped corners", () => {
    const body = ruleBody(".hk-video-player");
    expect(declaration(body, "background-color")).toBe("var(--hi-color-bg-container)");
    expect(declaration(body, "border")).toBe("1px solid var(--hi-color-border)");
    expect(declaration(body, "border-radius")).toBe("var(--radius-md, 8px)");
    expect(declaration(body, "overflow")).toBe("hidden");
    expect(declaration(body, "box-shadow")).toBe("0 4px 16px rgba(0, 0, 0, 0.15)");
  });

  it("the video is full width, block, on a black backplate", () => {
    const body = ruleBody(".hk-video-player video");
    expect(declaration(body, "width")).toBe("100%");
    expect(declaration(body, "display")).toBe("block");
    expect(declaration(body, "background-color")).toBe("#000");
  });

  it("the native control panel is retinted to the elevated surface (WebKit only)", () => {
    const body = ruleBody(".hk-video-player video::-webkit-media-controls-panel");
    expect(declaration(body, "background-color")).toBe("var(--hi-color-bg-elevated)");
  });

  it("both native time readouts take the primary text colour (WebKit only)", () => {
    const body = ruleBody(
      ".hk-video-player video::-webkit-media-controls-current-time-display, " +
        ".hk-video-player video::-webkit-media-controls-time-remaining-display",
    );
    expect(declaration(body, "color")).toBe("var(--hi-color-text-primary)");
  });
});
