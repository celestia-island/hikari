import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const here = dirname(fileURLToPath(import.meta.url));
const ISLAND_SOURCE = join(here, "../../islands/markdown/index.ts");

/**
 * The markdown engines are loaded LAZILY, and this file is the pin on that.
 *
 * WHY IT EXISTS: a reviewer re-added a VALUE import (`import { marked } from
 * "marked"`) to the island and NOTHING red. The property was documented in three
 * places and tested nowhere, so the regression it guards had no witness — the
 * exact "comment as evidence" shape this repository forbids.
 *
 * WHAT IS PINNED, in the order the failures would hurt:
 *
 *   1. the island's SOURCE carries no VALUE import of either engine and no
 *      module-scope `setOptions` — a source-shape assertion, because a runtime
 *      one cannot see this: an unused value import still evaluates the module at
 *      import time, and `isReady()` would stay false for it
 *      (MUT:island-lazy-load / MUT:island-source-shape — restoring a value import
 *      reds the source-shape case below, measured in the round-4 mutation lane);
 *   2. importing the island leaves `isReady()` FALSE — i.e. the engines have not
 *      been loaded YET. (Not "marked was not evaluated": that is the source
 *      assertion's job, above. Measured in the round-4 mutation lane: a
 *      module-scope `setOptions` evaluated marked with this suite still green —
 *      MUT:island-source-shape is the case that now reds for it.)
 *   3. calling `render` before `preload()` refuses with a DIAGNOSABLE error —
 *      not an empty `ok` and not a blank card;
 *   4. `preload()` is idempotent, so a caller can await it freely.
 *
 * The bundle-byte half of the same property is asserted in
 * `scripts/check_published_markdown_island.py`, which builds a consumer entry
 * point and greps the OUTPUT — a source-level assertion cannot see what a bundler
 * decides to include.
 *
 * MUT:island-lazy-load — turning the island's `import type` back into a value
 * import, or applying `marked.setOptions` at module scope, reds the first case
 * here; removing the cold-render guard reds the second. Both were measured.
 */

describe("the markdown engines load lazily", () => {
  it("the island's SOURCE has no value import of the engines and no module-scope setOptions", () => {
    // A SOURCE-SHAPE pin, because the runtime one below cannot see this: a value
    // import whose binding is never read still evaluates the module at import
    // time, and `isReady()` would still be false for it. Measured: adding
    // `import { marked } from "marked"` plus a module-scope
    // `marked.setOptions(...)` left the three runtime assertions green while the
    // engines were back on the initial payload.
    //
    // The idiomatic shape for this in the repository is a source assertion (see
    // `hkMarkdownTableWrap.test.ts`, which reads the island's own file).
    const source = readFileSync(ISLAND_SOURCE, "utf-8");
    // Every mention of the two engines must be TYPE-ONLY, or a dynamic import().
    for (const engine of ["marked", "dompurify"]) {
      const staticValueImport = new RegExp(
        '^\\s*import\\s+(?!type\\b)[^;]*from\\s+"' + engine + '"',
        "m",
      );
      expect(source, "a VALUE import of " + engine + " re-evaluates it at import time")
        .not.toMatch(staticValueImport);
    }
    // `setOptions` mutates the shared parser's module-global defaults, so it must
    // never be called at module scope — a library import must not re-configure
    // every other marked consumer in the page.
    const moduleScopeSetOptions = /^(?!\s*(?:\/\/|\*|\/\*))\s*[A-Za-z_$][\w$.]*\.setOptions\(/m;
    expect(source, "setOptions at module scope re-configures the whole page")
      .not.toMatch(moduleScopeSetOptions);
  });
  it("importing the island leaves the engines unloaded", async () => {
    // MUT:island-lazy-load — the runtime half of the pair. Together with the
    // source-shape case above it catches both shapes of the regression: a value
    // import (source) and a missing guard (here).
    //
    // vitest isolates the module registry per TEST FILE, so this file is the only
    // thing that has touched the island in this realm: whatever state it observes
    // at import time was produced by the import.
    const island = await import("../../islands/markdown");
    // The module loaded and exposes its contract…
    expect(typeof island.render).toBe("function");
    expect(typeof island.preload).toBe("function");
    // …but has NOT loaded the engines. This is the strict assertion the previous
    // revision lacked: reading `marked.defaults` here would PROVE nothing,
    // because importing `marked` to read it evaluates the very library under
    // test. The island's own readiness flag is the observable that cannot be
    // satisfied by the measurement itself.
    expect(island.isReady()).toBe(false);
  });

  it("refuses a cold render with a diagnosable message instead of an empty ok", async () => {
    const island = await import("../../islands/markdown");
    // Still cold: the previous case only imported the module. A render now must
    // REFUSE with the message that names the fix — not return "", because an empty
    // ok is what the WIT contract reserves for an empty document.
    expect(island.isReady()).toBe(false);
    expect(() => island.render("# x")).toThrow(/preload\(\)/);
    // The refusal is a thrown Error carrying a sentence, not a bare truthiness
    // failure: the adapter turns the message into the WIT err text.
    try {
      island.render("# x");
    } catch (error) {
      expect(error).toBeInstanceOf(Error);
      expect((error as Error).message).toMatch(/not loaded/);
      expect((error as Error).message).toMatch(/preload/);
    }
  });

  it("preload() is idempotent and makes render synchronous afterwards", async () => {
    const island = await import("../../islands/markdown");
    await island.preload();
    expect(island.isReady()).toBe(true);
    await island.preload(); // must not reject or deadlock on a second call
    const html = island.render("# hi");
    expect(html).toContain("hi");
    expect(typeof html).toBe("string");
  });
});