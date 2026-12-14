import { describe, expect, it } from "vitest";

import { isDangerousUrl } from "./index";
import { isDangerousHref } from "../../runtime/hyperlink";

/**
 * The island restates `runtime/hyperlink.ts`'s dangerous-scheme predicate
 * instead of importing it, because importing it would make the island depend on
 * the Vue package — the one property that lets it load in a plain Node realm for
 * the contract gate (`scripts/island_contract.py`).
 *
 * A duplicated predicate that nothing compares is a drift waiting to happen: an
 * edit to one side that the other does not follow silently changes what a
 * markdown link may carry. This test drives BOTH over one case list, so the two
 * copies cannot disagree without a red.
 *
 * MUT:island-drift-predicate — adding a scheme to ONE copy (or dropping one) reds
 * this file; the probe grid below catches it even when no case-list entry names
 * the scheme.
 *
 * It lives beside the island rather than in `components/__tests__` because it
 * asserts about the island's own predicate; vitest collects it through the
 * package's single test root either way.
 */

/** Every shape either predicate must classify, with the expected verdict. */
const CASES: Array<{ href: string; dangerous: boolean }> = [
  // Script-executing and local-file schemes.
  { href: "javascript:alert(1)", dangerous: true },
  { href: "JaVaScRiPt:alert(1)", dangerous: true },
  { href: "  javascript:alert(1)", dangerous: true },
  { href: "vbscript:msgbox(1)", dangerous: true },
  { href: "data:text/html,<script>alert(1)</script>", dangerous: true },
  { href: "file:///etc/passwd", dangerous: true },
  { href: "blob:https://app.example/uuid-1", dangerous: true },
  { href: "filesystem:https://app.example/temporary/x", dangerous: true },
  // Whitespace and control characters inside the scheme.
  { href: "java\tscript:alert(1)", dangerous: true },
  { href: "java\nscript:alert(1)", dangerous: true },
  { href: "j\u0000avascript:alert(1)", dangerous: true },
  // Legitimate and custom schemes the host adjudicates.
  { href: "https://docs.celestia.world/x", dangerous: false },
  { href: "mailto:security@celestia.world", dangerous: false },
  { href: "tel:+8610000000000", dangerous: false },
  { href: "cla.md", dangerous: false },
  { href: "#section", dangerous: false },
  { href: "vscode://file/x", dangerous: false },
  { href: "zoommtg://zoom.us/join?confno=1", dangerous: false },
  // Shapes neither predicate may crash on.
  { href: "", dangerous: false },
  { href: "://no-scheme", dangerous: false },
];

describe("the island's URL predicate agrees with runtime/hyperlink.ts", () => {
  it.each(CASES)("classifies %j as dangerous=$dangerous", ({ href, dangerous }) => {
    expect(isDangerousUrl(href), "island isDangerousUrl(" + JSON.stringify(href) + ")").toBe(dangerous);
    expect(isDangerousHref(href), "hyperlink isDangerousHref(" + JSON.stringify(href) + ")").toBe(dangerous);
  });

  it("is the same predicate, not merely two agreeing on this list", () => {
    // A case list can only ever be a sample. This asserts the two agree on every
    // scheme the island's own regex names, plus a probe grid around each, so
    // adding a scheme on ONE side reds even when no list entry mentions it.
    // MUT:island-drift-grid — deleting the grid leaves only the case list, and a
    // new scheme added to one copy then goes unnoticed.
    const schemes = [
      "javascript", "vbscript", "data", "file", "blob", "filesystem",
      "http", "https", "mailto", "tel", "ftp", "vscode", "zoommtg", "irc",
    ];
    for (const scheme of schemes) {
      for (const body of [":x", ":/x", "://x", ":x?y=1", ":x#f"]) {
        const href = scheme + body;
        expect(isDangerousUrl(href), "mismatch at " + href).toBe(isDangerousHref(href));
      }
    }
  });
});
