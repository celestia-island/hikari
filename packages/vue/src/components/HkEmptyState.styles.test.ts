import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Compiled-stylesheet guard for the empty-state description's multiline
 * contract.
 *
 * Vitest stubs CSS, so nothing in the runtime suite can see a lost
 * `white-space` declaration: the family copy standard authors a dash
 * clause join as a `\n` line break (chest catalogCopyStandard,
 * 2026-09-30), and without `pre-line` on `.hk-empty-desc` that join
 * collapses into a space — "sentence\nclause" renders as a run-on. The
 * alert body carries the same rule for the same reason (HkAlert
 * `.hk-alert-text`); this pins the empty-state face.
 *
 * MUT: dropping `white-space: pre-line` from `.hk-empty-desc` reddens the
 * first case (2026-12-07: measured red, restored green).
 * MUT: moving the declaration onto `.hk-empty-title` reddens both cases —
 * the description would lose it and the title (chrome, not copy) would
 * gain it.
 */

const componentDir = resolve(dirname(fileURLToPath(import.meta.url)));
const css = compile(resolve(componentDir, "HkEmptyState.scss")).css;
const flat = css.replace(/\n/g, " ");

/** Body of the first rule whose selector equals `selector` exactly. */
function ruleBody(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = flat.match(new RegExp(`(?:^|\\n| )${escaped}\\s*\\{([^}]*)\\}`));
  expect(match, `rule ${selector} must exist in the compiled sheet`).toBeTruthy();
  return match![1];
}

describe("HkEmptyState stylesheet contract (compiled)", () => {
  it("the empty-state description preserves authored newlines", () => {
    expect(ruleBody(".hk-empty-desc")).toContain("white-space: pre-line");
  });

  it("the title stays chrome (no pre-line on the heading)", () => {
    expect(ruleBody(".hk-empty-title")).not.toContain("white-space");
  });
});
