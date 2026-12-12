// @vitest-environment node
/**
 * SSR gate + parity dump for `HkSurfaceHost`.
 *
 * Two jobs, in one file because they need the same fixture:
 *
 * 1. the host renders on a SERVER — a `window`/`document` read in setup or
 *    in the render function would throw here (no such globals in this
 *    environment), which is the precondition for the parity dump meaning
 *    anything;
 * 2. with `HIKARI_SURFACE_DUMP` set to a path, the rendered page body is
 *    written there for `scripts/surface_parity.py` to compare against the
 *    Rust render of the SAME fixture. Without the variable the dump is
 *    skipped, so a normal test run writes no files.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import { describe, expect, it } from "vitest";

import { SURFACE_CATALOG_REVISION } from "../generated/CatalogRevision";
import type { SurfaceMessage } from "../generated/SurfaceMessage";
import { HkSurfaceHost } from "./HkSurfaceHost";

const here = dirname(fileURLToPath(import.meta.url));
// The one fixture both renderers read. `HIKARI_SURFACE_FIXTURE` lets
// `scripts/surface_parity.py --fixture` point BOTH halves at another document:
// the comparator runs each renderer in its own process, so an argument cannot
// travel except through the environment — and an ignored argument here would
// make a run over fixture B compare Rust(B) against Vue(batch1).
const FIXTURE =
  process.env.HIKARI_SURFACE_FIXTURE ??
  join(here, "../../../surface/fixtures/batch1.surface.json");

type OpenSurface = Extract<SurfaceMessage, { type: "openSurface" }>;

function fixture(): OpenSurface {
  const raw = JSON.parse(readFileSync(FIXTURE, "utf-8")) as SurfaceMessage;
  if (raw.type !== "openSurface") throw new Error(`${FIXTURE} is not an openSurface`);
  return raw;
}

async function ssrSurface(
  surface: OpenSurface,
  onAction: (event: string, context: Record<string, unknown>) => void = () => {},
): Promise<string> {
  return await renderToString(
    createSSRApp({
      render: () => h(HkSurfaceHost, { surface, onAction }),
    }),
  );
}

describe("HkSurfaceHost on a server", () => {
  it("renders the batch-1 fixture with no DOM globals", async () => {
    expect(typeof globalThis.document).toBe("undefined");
    expect(typeof globalThis.window).toBe("undefined");

    const surface = fixture();
    expect(surface.catalogRevision).toBe(SURFACE_CATALOG_REVISION);

    const html = await ssrSurface(surface);

    // The frame both renderers must agree on.
    expect(html).toContain('class="hk-surface"');
    expect(html).toContain(`data-surface-id="${surface.surfaceId}"`);
    // Node seats: every node in the fixture reaches the page.
    for (const node of surface.components) {
      expect(html).toContain(`data-surface-node="${node.id}"`);
    }
    // The empty state renders its real panel, not an error card.
    expect(html).toContain("hk-empty-state");
    expect(html).toContain("No channel yet");
    expect(html).toContain("Create one to see its readings.");
    expect(html).not.toContain("hk-surface-error");
  });

  it("refuses a catalog revision it was not compiled against", async () => {
    const surface = { ...fixture(), catalogRevision: "hikari-surface@0.0.0-stale" };
    const html = await ssrSurface(surface);
    expect(html).toContain("hk-surface-error");
    expect(html).toContain("Catalog revision mismatch");
    expect(html).not.toContain('class="hk-surface"');
  });

  it("writes the parity dump when HIKARI_SURFACE_DUMP names a path", async () => {
    const target = process.env.HIKARI_SURFACE_DUMP;
    if (!target) {
      // Not a skip-on-failure: the dump is an opt-in side effect, and a normal
      // run must leave the working tree untouched.
      expect(target).toBeUndefined();
      return;
    }
    const html = await ssrSurface(fixture());
    writeFileSync(target, html, "utf-8");
    expect(html.length).toBeGreaterThan(0);
  });
});
