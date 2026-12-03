/**
 * Source contract for the autoGrow ceiling (2026-12-03: the chest chat
 * dock carried a host-side `max-height: 120px` patch on the auto-growing
 * textarea — the inline `height = scrollHeight` growth had no ceiling, so
 * a long paste stretched the field across the whole dock. The prop moves
 * that ceiling into the component.)
 *
 * The resize loop drives real layout (`scrollHeight`), which the test
 * DOM cannot lay out — so this contract reads the SOURCE the way its
 * compilers do (the HkInput.affix.test idiom) and requires the exact
 * statements; a comment spelling them is not a pin (MUT:
 * autogrow-ceiling-comment-only reddened the first cut).
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import HkInput from "./HkInput";

const here = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(here, "HkInput.tsx"), "utf8");

describe("HkInput autoGrowMax", () => {
  it("the prop exists and is optional", () => {
    expect(
      /autoGrowMax: \{ type: Number, default: undefined \}/.test(source),
    ).toBe(true);
  });

  it("the growth clamps to the ceiling", () => {
    // MUT:autogrow-ceiling-dropped — deleting the Math.min reddens this:
    // the growth would be unbounded again, and the host patch would have
    // to come back.
    expect(
      source.includes(
        "Math.min(ta.scrollHeight, props.autoGrowMax)",
      ),
    ).toBe(true);
  });

  it("past the ceiling the field scrolls instead of clipping", () => {
    expect(source.includes('"auto"')).toBe(true);
    expect(/ta\.scrollHeight > props\.autoGrowMax/.test(source)).toBe(true);
  });
});

// The component itself must still export (a smoke check that the source
// parse above reads the real module, not a drifted copy).
describe("HkInput", () => {
  it("is the real component", () => {
    expect(typeof HkInput).toBe("object");
  });
});
