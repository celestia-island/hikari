import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

/**
 * Source contract for the popout host's open-settle direct write. The
 * FLIP this guards against cannot be observed in happy-dom: the glide is
 * a real-browser CSS transition on rows whose inverse transform only
 * exists when the anchor math has real rects (a 2026-12-16 recording of
 * chest's workspace-name locale menu caught it; the demo-harness frame
 * sampler measured row0 opening at translateX(+30.9px) and gliding left
 * for 0.3s). So the load-bearing fact is pinned structurally: the
 * position pass must land its coords on the host SYNCHRONOUSLY (same
 * task, before the confirming reactive flush) — the HkPopover #1778
 * parity this panel was missing. MUT:panel-sync-host-write reverts the
 * write and must go red here.
 */
const here = dirname(fileURLToPath(import.meta.url));
const src = readFileSync(join(here, "HkSelectPanel.tsx"), "utf8");

describe("HkSelectPanel popout host sync write (source contract)", () => {
  it("writes the assigned coords onto the host synchronously, popout branch only", () => {
    const fn = src.slice(src.indexOf("function positionPanel()"), src.indexOf("function onResize()"));
    // The write sits AFTER the coords assignment and is gated to the
    // popout branch — sheet panels are CSS-docked and must never take
    // inline coords.
    const coordsAt = fn.indexOf("coords.value = {");
    expect(coordsAt).toBeGreaterThan(-1);
    const write = fn.slice(coordsAt);
    expect(write).toMatch(/if \(!sheetMode\.value\) \{/);
    expect(write).toMatch(/popoutHostRef\.value/);
    expect(write).toMatch(/\[key\] = String\(value\);/);
    // And it is a direct write, not a frame hop.
    expect(write).not.toMatch(/requestAnimationFrame/);
  });
});
