
// @vitest-environment node
/**
 * Every contract word must resolve, in Vue, to a glyph — never to the fallback.
 * MUT:icon-registry-drops-a-word
 *
 * `iconByName` falls back to `Info` SILENTLY for an unknown key: a word
 * deleted from the registry draws the wrong glyph and says nothing. So this
 * test asserts, per word, that the resolved component is not that fallback.
 *
 * The word list is the generated union, not a copy written here: a hand-written
 * list would be a third place to forget. Its LENGTH is pinned as a literal, so
 * a union that quietly loses a word reds this file rather than shrinking the
 * walk. MUT:icon-vocab-length-pin
 *
 * What this test deliberately does NOT decide: whether the two renderers draw
 * the same PICTURE. Names matching is not shapes matching — `arrow-up` carried
 * the same class on both sides while Rust drew a circled arrow. That question is
 * answered by the drawing comparison in `packages/surface/src/render_tests.rs`
 * (MUT:icon-bell-forgery is that defect reproduced end to end).
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h } from "vue";
import { describe, expect, it } from "vitest";

import HkIcon from "../components/HkIcon";
import { iconByName } from "../composables/iconRegistry";

const here = dirname(fileURLToPath(import.meta.url));

/**
 * The word whose LEGITIMATE glyph is the fallback glyph, so both checks below
 * would misreport it as missing.
 *
 * `iconByName` returns `Info` for an unknown key, and the registry's own
 * `Info` is the same component, so a contract word spelled `info` would draw
 * `lucide-info` (matching the substring this file looks for) and resolve to
 * the very component it compares against. No such word exists today — the
 * vocabulary is the 21 in `SurfaceIcon.ts` — and this constant is what would
 * have to move if one were added. Named here rather than duplicated as a
 * literal in two assertions.
 */
const FALLBACK_WORD = "info";

/**
 * The contract vocabulary, read from the generated union.
 *
 * The union file is itself generated from Rust (`#[ts(export)]` on
 * `SurfaceIcon`), so this reads the contract rather than a retyped copy.
 */
function words(): string[] {
  const source = readFileSync(join(here, "../generated/SurfaceIcon.ts"), "utf-8");
  const match = source.match(/export type SurfaceIcon = ([^;]+);/);
  if (!match) throw new Error("SurfaceIcon.ts carries no union");
  return [...match[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
}

describe("the Vue registry covers the contract vocabulary", () => {
  it("resolves every word to a glyph, never to the Info fallback", async () => {
    const all = words();
    // A REAL length pin, not `> 0`: an empty-ish union would otherwise let
    // this file pass while covering nothing. The number is the contract's size,
    // and the Rust side pins the same number, so a vocabulary change has to be
    // written down in both places.
    expect(all.length).toBe(21);

    const wrong: string[] = [];
    for (const word of all) {
      const html = await renderToString(
        createSSRApp({ render: () => h(HkIcon, { name: word, size: 32 }) }),
      );
      // A substring match, so it is exempted for the one word whose own glyph
      // IS the fallback glyph — see `FALLBACK_WORD`.
      if (word !== FALLBACK_WORD && html.includes("lucide-info")) {
        wrong.push(`${word} -> the Info fallback`);
        continue;
      }
      // lucide writes `lucide lucide-<name>-icon lucide-<name>`. This is a NAME
      // check on purpose: it says the registry has an entry for this word, and
      // says nothing about which shapes that entry draws.
      const expected = `lucide-${word}-icon`;
      if (!html.includes(expected)) {
        const drawn = html.match(/class="(lucide[^"]*)"/)?.[1] ?? "no lucide class";
        wrong.push(`${word} -> ${drawn}`);
      }
    }
    expect(wrong, "every word must resolve to a glyph of its own").toEqual([]);
  });

  it("does not resolve a contract word to the Info fallback", () => {
    // Pinned on the RESOLVER, not only through the component: the component
    // could grow a guard that hides a missing registry entry, and the resolver
    // is what the other call sites use.
    //
    // The assertion is IDENTITY against the fallback, not truthiness.
    // `iconByName` returns a Component for ANY key — Info for an unknown one —
    // and a component is truthy, so `toBeTruthy()` here would pass with every
    // registry entry deleted. That is not hypothetical: it was written that way
    // first, and deleting `ArrowRight` from the registry left it green.
    // MUT:icon-vocab-fallback-identity
    //
    // The identity comparison is exempted for `FALLBACK_WORD`, whose own entry
    // IS the fallback: comparing it would call a correct registry entry missing.
    const fallback = iconByName("__definitely_not_a_registry_key__");
    expect(fallback, "the fallback key must resolve to something").toBeTruthy();
    for (const word of words()) {
      const resolved = iconByName(word);
      expect(resolved, `${word} has no registry entry`).toBeTruthy();
      if (word === FALLBACK_WORD) continue;
      expect(
        resolved,
        `${word} resolves to the Info fallback, so the registry has no entry for it`,
      ).not.toBe(fallback);
    }
  });
});
