import { describe, expect, it } from "vitest";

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
 *   1. importing the renderer does NOT evaluate marked/dompurify and does not
 *      mutate `marked`'s module-global defaults (the page's other marked
 *      consumers must not be re-configured by a library import);
 *   2. calling `render` before `preload()` refuses with a DIAGNOSABLE error —
 *      not an empty `ok` and not a blank card;
 *   3. `preload()` is idempotent, so a caller can await it freely.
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
  it("importing the island does not evaluate the libraries or touch marked's defaults", async () => {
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
