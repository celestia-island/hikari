import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Compiled-stylesheet guard for the alert body's multiline contract.
 *
 * Vitest stubs CSS, so nothing in the runtime suite can see a lost
 * `white-space` declaration: the family copy standard authors a dash
 * clause join as a `\n` line break (catalogCopyStandard, 2026-09-30), and
 * without `pre-line` on `.hk-alert-text` that join collapses into a space
 * — "sentence\nclause" renders as a run-on. HkMessageBox carries the same
 * rule for the same reason; this pins the alert face.
 *
 * MUT: dropping `white-space: pre-line` from `.hk-alert-text` reddens the
 * first case (2026-12-07: measured red, restored green).
 * MUT: moving the declaration onto `.hk-alert-title` reddens both cases —
 * the body would lose it and the title (chrome, not copy) would gain it.
 */

const componentDir = resolve(dirname(fileURLToPath(import.meta.url)));
const css = compile(resolve(componentDir, "HkAlert.scss")).css;
const flat = css.replace(/\n/g, " ");

/** Body of the first rule whose selector equals `selector` exactly. */
function ruleBody(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = flat.match(new RegExp(`(?:^|\\n| )${escaped}\\s*\\{([^}]*)\\}`));
  expect(match, `rule ${selector} must exist in the compiled sheet`).toBeTruthy();
  return match![1];
}

describe("HkAlert stylesheet contract (compiled)", () => {
  it("the alert body preserves authored newlines", () => {
    expect(ruleBody(".hk-alert-text")).toContain("white-space: pre-line");
  });

  it("the title stays chrome (no pre-line on the heading)", () => {
    expect(ruleBody(".hk-alert-title")).not.toContain("white-space");
  });
});
