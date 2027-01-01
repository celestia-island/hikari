import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Compiled-stylesheet guard for the collapse disclosure.
 *
 * The closed state has NO sheet rule of its own: `hk-collapse-collapsed` is
 * emitted into the class list but nothing styles it — the closed look comes
 * entirely from the `.hk-collapse-content` base rule (`max-height` and
 * `opacity` start at 0). That asymmetry is the source's shape, so the guard
 * pins the BASE rule (a "fix" that moves the zeros onto the collapsed class
 * would silently stop styling the expanded→collapsed transition) and the
 * expanded override that only lifts the opacity.
 *
 * MUT: removing `opacity: 0` / `overflow: hidden` from the base rule reddens
 * the closed-state case.
 * MUT: moving `opacity: 1` onto `.hk-collapse-inner` reddens the expanded
 * case — the override must sit on `.hk-collapse-content.hk-collapse-expanded`.
 */

const componentDir = resolve(dirname(fileURLToPath(import.meta.url)));
const css = compile(resolve(componentDir, "HkCollapse.scss")).css;
const flat = css.replace(/\/\*[\s\S]*?\*\//g, " ");

/** Body of the first rule whose selector equals `selector` exactly, with
 *  comments removed: a commented-out declaration is NOT a declaration. */
function ruleBody(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = flat.match(new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`));
  expect(match, `rule ${selector} must exist in the compiled sheet`).toBeTruthy();
  return match![1].replace(/\/\*[\s\S]*?\*\//g, " ");
}

function declaration(body: string, property: string): string | null {
  const hits = [...body.matchAll(new RegExp(`${property}\\s*:\\s*([^;]+);`, "g"))];
  return hits.length ? hits[hits.length - 1][1].trim() : null;
}

describe("HkCollapse stylesheet contract (compiled)", () => {
  it("the closed look lives in the base rule, not in a collapsed-class rule", () => {
    const body = ruleBody(".hk-collapse-content");
    expect(declaration(body, "overflow")).toBe("hidden");
    expect(declaration(body, "opacity")).toBe("0");
    // The collapsed class is emitted but deliberately unstyled (source shape).
    expect(flat).not.toMatch(/\.hk-collapse-collapsed\s*\{/);
  });

  it("the expanded override only lifts the opacity", () => {
    const body = ruleBody(".hk-collapse-content.hk-collapse-expanded");
    expect(declaration(body, "opacity")).toBe("1");
    expect(body).not.toMatch(/max-height/);
  });

  it("the header presses stay click-only (user-select emitted with its prefix pair)", () => {
    const body = ruleBody(".hk-collapse-header");
    // The polyfill mixin emits -webkit-user-select before the standard form.
    expect(declaration(body, "-webkit-user-select")).toBe("none");
    expect(declaration(body, "user-select")).toBe("none");
    expect(declaration(body, "cursor")).toBe("pointer");
  });

  it("the arrow carries its own rotation transition", () => {
    const body = ruleBody(".hk-collapse-arrow");
    expect(declaration(body, "transition")).toContain("transform");
  });

  it("the native details[open] path rotates the arrow (Rust mirror fold)", () => {
    // MUT:collapse-open-rotation — the Rust fold is native: the browser flips
    // the open attribute, not the Vue state class, so the rotated glyph needs
    // this rule.
    const body = ruleBody("details.hk-collapse[open] .hk-collapse-arrow");
    expect(declaration(body, "transform")).toBe("rotate(90deg)");
  });

  it("the native details[open] path lifts the content base rule (closed Rust mirror pins nothing inline)", () => {
    // MUT:collapse-open-content — the closed Rust mirror carries NO inline
    // max-height / opacity (a frozen `0` would survive the browser's own
    // toggle and keep the body invisible, seam S1-1), so the open state must
    // be lifted HERE: both the base rule's `opacity: 0` and the max-height
    // ceiling, or a reader who opens a closed group sees nothing.
    const body = ruleBody("details.hk-collapse[open] .hk-collapse-content");
    expect(declaration(body, "opacity")).toBe("1");
    expect(declaration(body, "max-height")).toBe("1000px");
  });
});
