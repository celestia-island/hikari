import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { DANGEROUS_SCHEMES } from "./scheme";
import { isDangerousUrl } from "./index";
import { isDangerousHref } from "../../runtime/hyperlink";

/**
 * The dangerous-URL rule is defined ONCE and both call sites use it.
 *
 * WHAT THIS FILE USED TO BE, and why it changed. The rule was duplicated — the
 * island may not import from the Vue package, and `hyperlink.ts` is not a
 * markdown module — so this file compared the two copies. A reviewer showed the
 * ceiling of that design: the comparison enumerated a FIXED list of schemes, so
 * adding `|jar` to one copy left all 21 assertions green while the predicates
 * genuinely disagreed about `jar:`. A sample cannot see a set grow.
 *
 * The fix is structural rather than a better sample: `scheme.ts` imports nothing,
 * both sides import it, and there is nothing left that could drift. This file now
 * pins the two properties that remain worth pinning:
 *
 *   1. both entry points really are the same implementation — not two that agree;
 *   2. the classification is right for EVERY scheme in the shared set, plus the
 *      legitimate schemes that must keep flowing through.
 *
 * MUT:island-drift-predicate — SCOPED HONESTLY. Two directions exist and only one
 * was pinned before:
 *
 *   * list → pattern: covered. The pattern is built from `DANGEROUS_SCHEMES`, and
 *     the "derived, not hand-maintained" case rejects every scheme in the list and
 *     accepts schemes that are not in it — so replacing the derivation with a
 *     hand-written pattern that disagrees fails there. (Measured: with the
 *     derivation replaced by a hard-coded alternation, that case reds.)
 *   * list → both predicates being the same function: covered by `toBe` below.
 *
 * Growing the set reds ONLY for the names the probe lists. The grid asserts the
 * five probes (`jar`, `about`, `chrome`, `ms-msdt`, `gopher`) are NOT in the set,
 * so adding one of those fails "… must not be in the list" (measured with `jar`).
 * Adding a name the probes do not mention — `gopher2`, say — passes, and the
 * derived `it.each` merely gains a case (measured).
 * (Both directions are the MUT:island-drift-predicate case below.) The earlier wording said the
 * set could not grow at all, which overstated it in the direction that matters:
 * it described the pin as stronger than it is. (An even earlier version said the
 * opposite — that the set could grow freely — which was wrong the other way round:
 * it described the pin as weaker than it is.)
 */

const here = dirname(fileURLToPath(import.meta.url));

/** Every shape either predicate must classify, with the expected verdict. */
const CASES: Array<{ href: string; dangerous: boolean }> = [
  // Script-executing and local-file schemes, derived from the SHARED set below.
  // Whitespace and control characters inside the scheme.
  { href: "java\tscript:alert(1)", dangerous: true },
  { href: "java\nscript:alert(1)", dangerous: true },
  { href: "j\u0000avascript:alert(1)", dangerous: true },
  { href: "JaVaScRiPt:alert(1)", dangerous: true },
  { href: "  javascript:alert(1)", dangerous: true },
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

describe("the dangerous-URL rule is one implementation", () => {
  it.each(CASES)("classifies %j as dangerous=$dangerous", ({ href, dangerous }) => {
    expect(isDangerousUrl(href), "island isDangerousUrl(" + JSON.stringify(href) + ")").toBe(dangerous);
    expect(isDangerousHref(href), "hyperlink isDangerousHref(" + JSON.stringify(href) + ")").toBe(dangerous);
  });

  it("both entry points are the same function, not two that agree", () => {
    // Identity, not sampled equality: this is what replaced the drift test. Two
    // copies that agree on today's sample are the bug; one shared function is the
    // fix, and `toBe` is the only assertion that can see the difference.
    expect(isDangerousHref).toBe(isDangerousUrl);
  });

  it.each(DANGEROUS_SCHEMES)("treats every scheme in the shared set as dangerous: %s", (scheme) => {
    // DERIVED from the set, not a hand-written list: a scheme added to
    // `DANGEROUS_SCHEMES` is immediately subject to this assertion, and a scheme
    // the predicate forgot would fail here rather than slipping through a sample.
    expect(isDangerousUrl(scheme + ":x"), scheme + ":x").toBe(true);
    expect(isDangerousHref(scheme + ":x"), scheme + ":x").toBe(true);
    // The same scheme in a legitimate-looking position must not be mistaken for
    // one of the SAFE schemes: only an exact scheme match is rejected, so
    // "https:" stays safe.
    expect(isDangerousUrl("x-" + scheme + ":y"), "x-" + scheme + ":y").toBe(false);
  });

  it("the pattern is DERIVED from the list, not hand-maintained beside it", () => {
    // THE HOLE THE PREVIOUS REVISION LEFT. `MUT:island-drift-predicate` claimed
    // the pair covered both directions; a reviewer measured that it did not:
    // adding `jar` to `DANGEROUS_SCHEMES` stayed green (the derived `it.each`
    // simply gained a passing case), and replacing the derived pattern with a
    // hard-coded one that ALSO contained `jar` stayed green too. Only the
    // list → pattern direction was really covered.
    //
    // This is the missing direction: every scheme in the list must be rejected,
    // and a scheme NOT in the list must not be — which is only true if the
    // pattern is built from the list. A hand-written pattern that drifts from the
    // list fails one of the two halves.
    for (const scheme of DANGEROUS_SCHEMES) {
      expect(isDangerousUrl(scheme + ":x"), scheme + " is in the list").toBe(true);
    }
    for (const scheme of ["jar", "about", "chrome", "ms-msdt", "gopher"]) {
      expect(DANGEROUS_SCHEMES as readonly string[], scheme + " must not be in the list")
        .not.toContain(scheme);
      expect(isDangerousUrl(scheme + ":x"), scheme + " is not in the list").toBe(false);
    }
  });

  it("the shared set is non-empty and contains no safe scheme", () => {
    expect(DANGEROUS_SCHEMES.length).toBeGreaterThan(0);
    for (const safe of ["https", "http", "mailto", "tel", "ftp"]) {
      expect(DANGEROUS_SCHEMES as readonly string[]).not.toContain(safe);
    }
  });

  it("the rule is defined in exactly one module", () => {
    // A source check, because the point is structural: neither consumer may
    // restate the scheme alternation.
    const schemeSource = readFileSync(join(here, "scheme.ts"), "utf-8");
    expect(schemeSource).toMatch(/DANGEROUS_SCHEMES\s*=\s*\[/);
    for (const consumer of ["index.ts", "../../runtime/hyperlink.ts"]) {
      const text = readFileSync(join(here, consumer), "utf-8");
      expect(text, consumer + " must not restate the scheme alternation")
        .not.toMatch(/\^\(\?:javascript\|vbscript/);
    }
  });
});
