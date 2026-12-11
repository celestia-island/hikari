// @vitest-environment node
/**
 * Emit the 22 glyph BODIES the Vue side draws, so the Rust side can assert
 * the two are the same DRAWING and not merely the same class name.
 *
 * Round 7 found the gap this closes: `arrow-up` produced identical `lucide-*`
 * classes on both sides but a different SVG — Rust draws a circled arrow
 * because `scripts/icons/lucide_map.py` redirects `arrow-up` to
 * `circle-arrow-up`, while Vue's registry hands back lucide's plain `ArrowUp`.
 * Comparing class names could never see that.
 *
 * Written only when `HIKARI_ICON_BODIES` names a path, so a normal test run
 * writes nothing.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import { describe, expect, it } from "vitest";

import HkIcon from "../components/HkIcon";

const here = dirname(fileURLToPath(import.meta.url));

/** The contract vocabulary, read from the generated union (one source). */
export function surfaceWords(): string[] {
  const source = readFileSync(join(here, "../generated/SurfaceIcon.ts"), "utf-8");
  const match = source.match(/export type SurfaceIcon = ([^;]+);/);
  if (!match) throw new Error("SurfaceIcon.ts carries no union");
  return [...match[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
}

describe("icon bodies", () => {
  it("emits every word's svg for the Rust side to compare", async () => {
    const target = process.env.HIKARI_ICON_BODIES;
    const bodies: Record<string, string> = {};
    for (const word of surfaceWords()) {
      const html = await renderToString(
        createSSRApp({ render: () => h(HkIcon, { name: word, size: 32 }) }),
      );
      const start = html.indexOf("<svg");
      const end = html.lastIndexOf("</svg>") + 6;
      bodies[word] = html.slice(start, end);
    }
    if (target) {
      writeFileSync(target, JSON.stringify(bodies, null, 2), "utf-8");
    }
    expect(Object.keys(bodies).length).toBeGreaterThan(0);
  });
});
