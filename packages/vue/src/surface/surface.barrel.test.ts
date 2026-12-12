import { describe, expect, it } from "vitest";

import * as rootBarrel from "../index";
import * as surfaceBarrel from "./index";
import { asIndexable } from "../utils/typing";

/**
 * The public barrel guard for the surface host
 * (HkAddTile.barrel.test.ts shape): deleting the export lines from index.ts
 * kept the ENTIRE suite green, because the host's own tests reach the module
 * through "./HkSurfaceHost" — only an external consumer would have noticed.
 *
 * The library's claim is that this directory is the ONE renderer serving every
 * host, and `package.json`'s `exports` is an exclusive map: a module that is
 * not listed there cannot be imported from outside the package at all. So the
 * guard checks BOTH halves the claim needs — the root barrel (what
 * `@celestia-island/hikari` resolves to) and the `./surface` subpath barrel
 * (what `@celestia-island/hikari/surface` resolves to).
 *
 * This file deliberately does NOT mock "@celestia-island/hikari": the
 * package's self-reference resolves to the very same src/index.ts module as
 * "../index", so a vi.mock here would replace the barrel under test with the
 * mock's own namespace.
 */
describe("the public barrel", () => {
  it("exports the surface host and its one injection point", () => {
    const host = asIndexable(rootBarrel.HkSurfaceHost);
    expect(host, "HkSurfaceHost must be re-exported").toBeTruthy();
    expect(host.name).toBe("HkSurfaceHost");
    // The root barrel has never carried a default export (every entry in it is
    // named), so a consumer's only way in is the named one — pin that it is
    // there rather than leaving "index.ts forgot it" to an external user.
    expect(rootBarrel).not.toHaveProperty("default");
  });

  it("exports the data-pointer helpers the host hands to callers", () => {
    // A host that resolves an action's context pointers itself needs these; a
    // surface consumer that only receives the rendered tree does not. Both are
    // public because `TypedAction.context` IS a pointer map.
    const names = [
      "applyComponentPatch",
      "applyDataPatch",
      "readPointer",
      "writePointer",
      "removePointer",
      "cloneValue",
      "decodeSegment",
      "pointerSegments",
    ];
    for (const name of names) {
      expect(
        typeof asIndexable(rootBarrel)[name],
        `${name} must be re-exported from index.ts`,
      ).toBe("function");
    }
  });

  it("exposes the same names through the ./surface subpath barrel", () => {
    // `exports` maps "./surface" to this directory; a subpath barrel that
    // drifts from the root one is the same defect one level down.
    expect(surfaceBarrel.HkSurfaceHost).toBe(rootBarrel.HkSurfaceHost);
    expect(surfaceBarrel.applyDataPatch).toBe(rootBarrel.applyDataPatch);
    // ... and the subpath barrel's default export is the SAME component the
    // root barrel exports by name, not a second copy of it.
    expect(surfaceBarrel.default).toBe(rootBarrel.HkSurfaceHost);
  });
});
