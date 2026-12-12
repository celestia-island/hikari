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
 * This file imports both barrels directly ("./index" and "../index"); mocking
 * "@celestia-island/hikari" here would swap the barrel under test for the
 * mock's namespace, because the package's self-reference resolves to that same
 * src/index.ts module.
 */
describe("the public barrel", () => {
  it("exports the surface host and its one injection point", () => {
    const host = asIndexable(rootBarrel.HkSurfaceHost);
    expect(host, "HkSurfaceHost must be re-exported").toBeTruthy();
    expect(host.name).toBe("HkSurfaceHost");
    // index.ts exports by name only (every entry in it is named), so a
    // consumer's way in is the named export — pin that it is there rather than
    // leaving "index.ts forgot it" to an external user. MUT:M12 deletes that
    // export line and this whole file goes red.
    expect(rootBarrel).not.toHaveProperty("default");
  });

  it("exports the data-pointer helpers the host hands to callers", () => {
    // A host that resolves an action's context pointers itself needs these, and
    // `TypedAction.context` IS a pointer map, so they are public API rather
    // than host-private helpers. MUT:M12 covers this row too: it removes the
    // index.ts re-export and every name here disappears from the barrel.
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
