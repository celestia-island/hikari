// @vitest-environment node
/**
 * Emit the markup each contract word actually DRAWS, so the Rust side can
 * compare picture against picture instead of class against class.
 *
 * The gap this closes: a word's `lucide-*` class triple is derived from the WIRE
 * WORD, not from the module that drew the glyph. `arrow-up` renders
 * `lucide-arrow-up` on both sides while Rust draws a CIRCLED arrow
 * (`scripts/icons/lucide_map.py` redirects it to `circle-arrow-up`) and Vue
 * draws lucide's plain one. Class equality cannot see that, so this dump carries
 * the drawing: the frame attributes, the class triple and every child element
 * with its geometry.
 *
 * Two shapes, because the surface renderer has two branches that a fixture must
 * not conflate:
 *
 * * `named` — what `HkIcon({ name, size: 32 })` draws, which is exactly what
 *   `HkSurfaceHost` mounts for an `emptyState` that carries an icon: the BOX
 *   (`span.hk-icon.hk-icon-32`, the class that owns the 2rem) around the svg
 *   whose frame is lucide's own 24px one;
 * * `default` — what `HkEmptyState` draws when the wire word is ABSENT: a bare
 *   `<svg width="48" height="48">` at stroke 1.5 sitting directly in the icon
 *   box, with no rung class anywhere. Its frame is NOT the named one, so
 *   comparing only the named entry would leave the branch unexercised.
 *
 * Written only when `HIKARI_ICON_BODIES` names a path, so an ordinary test run
 * writes no files. `scripts/sync-icon-bodies.py` re-runs THIS dump and compares
 * the bytes, which is what makes a hand-edited fixture fail.
 * MUT:icon-dump-env-var — dropping this variable reds the sync gate's control B.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h } from "vue";
import { describe, expect, it } from "vitest";

import HkEmptyState from "../components/HkEmptyState";
import HkIcon from "../components/HkIcon";

const here = dirname(fileURLToPath(import.meta.url));

/** The contract vocabulary, read from the generated union rather than retyped. */
function words(): string[] {
  const source = readFileSync(join(here, "../generated/SurfaceIcon.ts"), "utf-8");
  const match = source.match(/export type SurfaceIcon = ([^;]+);/);
  if (!match) throw new Error("SurfaceIcon.ts carries no union");
  return [...match[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
}

/** Render a component to an SSR string. */
async function ssr(node: ReturnType<typeof h>): Promise<string> {
  return await renderToString(createSSRApp({ render: () => node }));
}

/** The `<span class="hk-icon …">…</span>` box `HkIcon` renders. */
async function box(word: string): Promise<string> {
  const html = await ssr(h(HkIcon, { name: word, size: 32 }));
  const start = html.indexOf("<span");
  const end = html.lastIndexOf("</span>");
  if (start < 0 || end < 0) throw new Error(`no icon box for ${word}: ${html}`);
  return html.slice(start, end + "</span>".length);
}

/** The `<svg>` `HkEmptyState` draws when it is given no icon at all. */
async function defaultGlyph(): Promise<string> {
  const html = await ssr(h(HkEmptyState, { title: "Nothing yet" }));
  const iconBox = html.indexOf("hk-empty-icon");
  if (iconBox < 0) throw new Error(`no icon box in the empty state: ${html}`);
  const start = html.indexOf("<svg", iconBox);
  const end = html.lastIndexOf("</svg>");
  if (start < 0 || end < 0) throw new Error(`no svg in the icon box: ${html}`);
  return html.slice(start, end + "</svg>".length);
}

/**
 * `value` with every object's keys sorted, recursively.
 *
 * The gate's canonical form is `json.dumps(..., sort_keys=True)` on the Python
 * side, so the dump has to sort too — otherwise this file's output would match
 * only while the union happened to be declared in alphabetical order, and the
 * next word inserted anywhere else would red `--sync --check` on a fixture that
 * was perfectly correct. Sorting here removes the coupling instead of
 * documenting it: both sides now emit the same order by construction.
 */
function sorted(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sorted);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value as Record<string, unknown>)
        .sort()
        .map((key) => [key, sorted((value as Record<string, unknown>)[key])]),
    );
  }
  return value;
}

describe("icon bodies", () => {
  it("emits every word's drawing for the Rust side to compare", async () => {
    const all = words();
    const named: Record<string, string> = {};
    for (const word of all) named[word] = await box(word);
    const bodies = { default: { svg: await defaultGlyph() }, named };
    const target = process.env.HIKARI_ICON_BODIES;
    if (target) {
      writeFileSync(target, JSON.stringify(sorted(bodies), null, 2) + "\n", "utf-8");
    }
    // A real count pin: an empty-ish union would otherwise let this test carry
    // no coverage at all and still pass.
    expect(Object.keys(named).length).toBe(all.length);
    expect(Object.keys(named).length).toBeGreaterThan(0);
    expect(bodies.default.svg).toContain("<svg");
  });
});
