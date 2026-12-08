import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "sass";
import { describe, expect, it } from "vitest";

/**
 * Compiled-stylesheet guard for the file upload's status contract.
 *
 * The status modifiers are PUBLIC/STYLESHEET surface even where they are
 * unreachable BEHAVIOUR: the component itself only ever writes `success` —
 * `dragging` (and with it `uploading`/`error`) lost its code path when the
 * OS-file drop half was removed (ledger L88), but the modifier rules stay so
 * hosts can drive the states by hand. This guard pins that the modifier
 * rules exist and stay distinct, and that the box the transparent input
 * covers is the positioning context.
 *
 * MUT: deleting the `.hk-file-upload-dragging` rule reddens the declared-
 * surface case (the sheet, not the behaviour, is what carries it).
 * MUT: dropping `position: relative` from `.hk-file-upload` reddens the
 * anchoring case — the absolutely-positioned input would escape the box.
 */

const componentDir = resolve(dirname(fileURLToPath(import.meta.url)));
const css = compile(resolve(componentDir, "HkFileUpload.scss")).css;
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
  const hits = [...body.matchAll(new RegExp(`${property}\\s*:\\s*([^;]+);`, "g"))];
  return hits.length ? hits[hits.length - 1][1].trim() : null;
}

describe("HkFileUpload stylesheet contract (compiled)", () => {
  it("the box anchors the transparent input and paints the dashed border", () => {
    const body = ruleBody(".hk-file-upload");
    expect(declaration(body, "position")).toBe("relative");
    expect(declaration(body, "border")).toContain("dashed");
    expect(declaration(body, "cursor")).toBe("pointer");
  });

  it("all five status surfaces stay declared, even the unreachable ones", () => {
    // dragging / uploading / error: no code path writes them since the drop
    // half was removed (ledger L88) — the rules are the public surface.
    expect(ruleBody(".hk-file-upload-dragging")).toBeTruthy();
    expect(ruleBody(".hk-file-upload-uploading")).toBeTruthy();
    expect(ruleBody(".hk-file-upload-error")).toBeTruthy();
    expect(declaration(ruleBody(".hk-file-upload-success"), "border-color")).toBe(
      "var(--hi-color-success-fg)",
    );
  });

  it("the preview file rows ellipsize and take the success tint", () => {
    const body = ruleBody(".hk-file-upload-file");
    expect(declaration(body, "text-overflow")).toBe("ellipsis");
    const success = ruleBody(".hk-file-upload-success .hk-file-upload-file");
    expect(declaration(success, "color")).toBe("var(--hi-color-success-fg)");
  });
});
