import { describe, expect, it } from "vitest";

import { isSafeFenceLanguage as LANG_OK } from "../../islands/markdown";

/**
 * Audit hikari-R1-5: the fence-language whitelist.
 *
 * MUT:island-lang-whitelist — the rule now lives ONCE, in the island
 * (`isSafeFenceLanguage`), because that is where the code-block markup is
 * produced. This file used to restate the regex locally, which made it a copy
 * asserting against itself: editing the island's rule left this suite green.
 * Importing the shipped predicate is what makes a change to it observable here.
 */
describe("markdown lang whitelist", () => {
  it("accepts common language tags", () => {
    for (const lang of ["rust", "ts", "c++", "c#", "objective-c", "json5", "node.v2"]) {
      expect(LANG_OK(lang), lang).toBe(true);
    }
  });

  it("rejects injection-shaped tags", () => {
    for (const lang of [
      "<script>alert(1)</script>",
      '" onload="alert(1)',
      "<img src=x onerror=alert(1)>",
      "a b",
      "a=b",
    ]) {
      expect(LANG_OK(lang), lang).toBe(false);
    }
  });

  it("caps length", () => {
    expect(LANG_OK("a".repeat(33))).toBe(false);
    expect(LANG_OK("a".repeat(32))).toBe(true);
  });
});
