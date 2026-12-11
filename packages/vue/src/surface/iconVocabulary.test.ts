// @vitest-environment node
/**
 * Every icon word must resolve to the glyph its WIRE NAME names.
 *
 * The Rust side pins this in `render_tests.rs` (each word renders its own
 * `lucide-<word>` class triple). This is the same invariant on the Vue half,
 * and it exists because nothing used to guard it: `iconByName` falls back to
 * `Info` SILENTLY for an unknown key, and the parity fixture only ever renders
 * `package`, so deleting a registry entry was invisible (review round 6).
 *
 * The word list is the contract's, read from the fixture rather than retyped,
 * so this cannot drift into a third hand-written copy.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";
import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";

import HkIcon from "../components/HkIcon";
import { iconByName } from "../composables/iconRegistry";

const here = dirname(fileURLToPath(import.meta.url));
const FIXTURE = join(here, "../../../surface/fixtures/batch1.surface.json");

/** The vocabulary words, taken from the generated binding so there is one source. */
function words(): string[] {
  const source = readFileSync(join(here, "../generated/SurfaceIcon.ts"), "utf-8");
  const match = source.match(/export type SurfaceIcon = ([^;]+);/);
  if (!match) throw new Error("SurfaceIcon.ts carries no union");
  return [...match[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
}

describe("the icon registry covers the contract vocabulary", () => {
  it("resolves every word to the glyph of that NAME, never the Info fallback", async () => {
    const all = words();
    // A REAL length pin. `toBeGreaterThan(0)` would pass on an empty-ish union
    // and let this test quietly stop covering the vocabulary.
    //
    // The number is deliberately hand-written and must match the Rust
    // `SurfaceIcon` list: `render_tests.rs` pins its own walk at the same count,
    // so the two sides cannot drift one word at a time without one of them
    // failing. Changing the vocabulary is supposed to make both edit sites move.
    expect(all.length).toBe(21);

    const wrong: string[] = [];
    for (const word of all) {
      const html = await renderToString(
        createSSRApp({ render: () => h(HkIcon, { name: word, size: 32 }) }),
      );
      // lucide writes `lucide lucide-<name>-icon lucide-<name>`.
      const expected = `lucide-${word}-icon`;
      if (!html.includes(expected)) {
        wrong.push(`${word} -> ${html.match(/class="(lucide[^"]*)"/)?.[1] ?? "no lucide class"}`);
      }
    }
    expect(wrong, "every word must draw its own glyph").toEqual([]);
  });

  it("does not silently fall back to Info for a word in the contract", async () => {
    // `iconByName` returns the Info component for anything unknown, so a missing
    // registry entry is a silent wrong glyph. Pinned directly.
    for (const word of words()) {
      const component = iconByName(word);
      const html = await renderToString(createSSRApp({ render: () => h(component) }));
      expect(html, `${word} must not resolve to Info`).not.toContain("lucide-info");
    }
  });
});
