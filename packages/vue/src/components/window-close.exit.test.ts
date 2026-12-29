import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * The EXIT-close grammar (user direction 2026-12-29: 「关闭按钮…跟正常模式下
 * 右上角的叉叉是一样的，鼠标放上去变红、图标本身变白，那其实是第二种标准
 * 样式，内化一下」).
 *
 * Three sheets used to spell the exiting X's red separately — the
 * window-controls cluster, the titlebar, and (in chest) a host caption's
 * quit button with a plain `color` that never reached the glyph span. Now
 * (MUT:exit-close-button-color — writing the modifier's white as a
 * button-level `color` instead of the icon-button token reddens the
 * modifier test below; run 2026-12-29, restored.)
 * scale.scss declares the wash once (`--hk-window-close-exit-*`), every
 * consumer reads it, and `hk-window-close--exit` offers the wash as a
 * standard modifier on the unified close affordance. The sheets are
 * COMPILED before the pins (vitest stubs CSS, so a rule that fails to
 * compile is otherwise invisible).
 */

const componentDir = dirname(fileURLToPath(import.meta.url));
/** Sass's expanded output re-spaces `rgb(232 17 35)` as `rgb(232, 17, 35)`. */
const EXIT_RED_COMPILED = "rgb(232, 17, 35)";
const sheet = (rel: string): string =>
  compile(resolve(componentDir, rel), { style: "expanded" }).css;

/** Body of one compiled rule, by exact selector on its own line. */
function ruleBody(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const matches = [
    ...css.matchAll(new RegExp(`(?:^|\\n)\\s*${escaped}\\s*\\{([^}]*)\\}`, "g")),
  ];
  expect(matches, `${selector} compiles exactly once`).toHaveLength(1);
  return matches[0]?.[1] ?? "";
}

describe("exit-close grammar — one wash for every close that ends a window", () => {
  it("declares the wash tokens once in the canonical scale", () => {
    const scss = readFileSync(resolve(componentDir, "../scale.scss"), "utf8");
    // MUT:exit-token-dropped — deleting either declaration turns the
    // consumers' fallbacks into the only source and this red.
    expect(scss.match(/--hk-window-close-exit-bg:\s*rgb\(232 17 35\);/g)).toHaveLength(1);
    expect(scss.match(/--hk-window-close-exit-ink:\s*#ffffff;/g)).toHaveLength(1);
  });

  it("offers the wash as the `hk-window-close--exit` modifier on the unified close", () => {
    const css = sheet("window-close.scss");
    const hover = ruleBody(
      css,
      ".hk-icon-button.hk-window-close--exit:where(:hover:not(:disabled):not(:active))",
    );
    expect(hover).toContain(`background: var(--hk-window-close-exit-bg, ${EXIT_RED_COMPILED})`);
    // The glyph turns white through the icon-button's OWN token — a plain
    // `color` on the button never reaches the inner `.hk-icon-button-icon`
    // (MUT:exit-close-button-color).
    expect(hover).toContain("--hi-icon-button-icon-color: var(--hk-window-close-exit-ink, #ffffff)");
    expect(hover).not.toMatch(/(^|\s)color\s*:/);
    // Press keeps the wash (no flash to a second ground), via the active token.
    const active = ruleBody(
      css,
      ".hk-icon-button.hk-window-close--exit:where(:active:not(:disabled))",
    );
    expect(active).toContain(`background: var(--hk-window-close-exit-bg, ${EXIT_RED_COMPILED})`);
    expect(active).toContain(
      "--hi-icon-button-icon-color-active: var(--hk-window-close-exit-ink, #ffffff)",
    );
  });

  it("the soft close keeps its tint — the modifier never leaks into it", () => {
    const css = sheet("window-close.scss");
    const soft = ruleBody(css, ".hk-icon-button.hk-window-close:where(:hover:not(:active))");
    expect(soft).toContain("--hk-func-icon-hover-bg");
    expect(soft).not.toContain("--hk-window-close-exit");
  });

  it("the window-controls cluster's X reads the same tokens", () => {
    const css = sheet("HkWindowControls.scss");
    const hover = ruleBody(css, ".hk-window-controls__btn--close:hover");
    expect(hover).toContain(`background: var(--hk-window-close-exit-bg, ${EXIT_RED_COMPILED})`);
    expect(hover).toContain("color: var(--hk-window-close-exit-ink, #fff)");
  });

  it("the titlebar's X reads the same token", () => {
    const scss = readFileSync(resolve(componentDir, "HkTitleBar.scss"), "utf8");
    expect(scss).toContain("--hk-tb-close-hover: var(--hk-window-close-exit-bg, #e81123);");
    // Exactly one declaration of the titlebar token (on the bar root), and
    // the compiled hover rule still routes through it.
    expect(scss.match(/--hk-tb-close-hover:/g)).toHaveLength(1);
    const css = sheet("HkTitleBar.scss");
    expect(ruleBody(css, ".hk-titlebar .hk-titlebar-btn-close:hover")).toContain(
      "background: var(--hk-tb-close-hover)",
    );
    // The ink chains to the shared token behind the host knob (seam review
    // 2026-12-30: the docs promise the pair is shared).
    expect(ruleBody(css, ".hk-titlebar .hk-titlebar-btn-close:hover")).toContain(
      "color: var(--hk-tb-close-ink, var(--hk-window-close-exit-ink, #ffffff))",
    );
  });

  it("no sheet re-spells the exit red outside the token's fallback", () => {
    // The literal may appear only as a var() fallback; a bare declaration
    // is the drift this grammar retires. MUT:exit-red-respelled — writing
    // `background: rgb(232 17 35);` directly in any consumer turns this red.
    for (const rel of ["window-close.scss", "HkWindowControls.scss", "HkTitleBar.scss"]) {
      const scss = readFileSync(resolve(componentDir, rel), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
      const literals = scss.match(/rgb\(232 17 35\)|#e81123/gi) ?? [];
      const fallbacks = scss.match(/var\(--hk-window-close-exit-[a-z]+,\s*(?:rgb\(232 17 35\)|#e81123)\)/gi) ?? [];
      expect(literals.length, `${rel}: every exit-red literal is a token fallback`).toBe(fallbacks.length);
    }
  });
});
