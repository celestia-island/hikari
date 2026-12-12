import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import * as rootBarrel from "../index";
import * as surfaceBarrel from "./index";
import { asIndexable } from "../utils/typing";

/** The package directory (`packages/vue`), which owns the `exports` map. */
const PACKAGE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

/** `package.json` as published — the map an outside consumer resolves against. */
const MANIFEST = JSON.parse(
  readFileSync(resolve(PACKAGE_ROOT, "package.json"), "utf-8"),
) as { exports: Record<string, unknown> };

/**
 * The public barrel guard for the surface host
 * (HkAddTile.barrel.test.ts shape): deleting the export lines from index.ts
 * kept the ENTIRE suite green, because the host's own tests reach the module
 * through "./HkSurfaceHost" — only an external consumer would have noticed.
 *
 * Two DIFFERENT failures are pinned here, because they are two different
 * layers and a guard on one proves nothing about the other:
 *
 * 1. the ROOT barrel (`../index`, what `@celestia-island/hikari` resolves to)
 *    names the host and the data helpers. That is a module-level fact and
 *    `import * as rootBarrel` proves it directly.
 * 2. the SUBPATH (`@celestia-island/hikari/surface`) is reachable at all.
 *    That is NOT provable by importing: this file reaches the directory by
 *    relative path, which bypasses `exports` entirely, and vitest's config
 *    aliases the bare specifier to `src/index.ts` anyway. So the map itself is
 *    read from `package.json` and its targets checked — the mechanical form of
 *    that claim available inside the test process.
 *
 * The claim this file makes is therefore exactly: the map has the keys, in the
 * shape the sibling `./components/*` keys use, pointing at files that exist. A
 * live resolver check (`import.meta.resolve`) is out of scope here, because
 * vitest's config aliases the bare specifier to `src/index.ts`.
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
    // leaving "index.ts forgot it" to an external user.
    // MUT:surface-barrel-export-line-dropped deletes that export line and three
    // of this file's four tests go red (the exports-map test reads
    // package.json and survives it).
    expect(rootBarrel).not.toHaveProperty("default");
  });

  it("exports the data-pointer helpers the host hands to callers", () => {
    // A host that resolves an action's context pointers itself needs these, and
    // `TypedAction.context` IS a pointer map, so they are public API rather
    // than host-private helpers. MUT:surface-barrel-export-line-dropped covers
    // this row too: `applyComponentPatch` rides the SAME export statement as
    // `HkSurfaceHost`, so deleting that one line takes this test down with the
    // host test.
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

  it("lists ./surface in the package exports map, in the sibling key shape", () => {
    // `exports` is an EXCLUSIVE map: a directory with no key is not importable
    // from outside the package at all, however complete its source is. The
    // imports above cannot see this — a relative path never consults the map —
    // so the map is read as data.
    //
    // MUT:surface-exports-key-dropped deletes the ./surface key from
    // package.json; this test, alone in the suite, goes red.
    // MUT:surface-barrel-export-line-dropped is the OTHER half (the index.ts
    // re-export) and leaves this test green, which is why the two mutations
    // need two anchors.
    const exportsMap = MANIFEST.exports;
    expect(
      exportsMap["./surface"],
      "./surface must be listed: exports is an exclusive map, so a directory with no key here is not importable from outside the package at all",
    ).toBeTruthy();
    expect(exportsMap["./surface"]).toEqual({
      import: "./src/surface/index.ts",
      types: "./src/surface/index.ts",
    });

    // The per-module key, in the SAME shape as its siblings: same key names,
    // so a consumer reads `@celestia-island/hikari/surface/HkSurfaceHost` the
    // way it already reads `.../components/HkAddTile`.
    expect(exportsMap["./surface/*"]).toEqual({
      types: "./dist/types/surface/*.d.ts",
      default: "./src/surface/*",
    });
    expect(Object.keys(exportsMap["./surface/*"] as object).sort()).toEqual(
      Object.keys(exportsMap["./components/*"] as object).sort(),
    );

    // A key whose target has moved is the same failure one layer down, and the
    // import specifier marked above is blind to it for the same reason.
    const entry = (exportsMap["./surface"] as { import: string }).import;
    expect(existsSync(resolve(PACKAGE_ROOT, entry)), `${entry} must exist`).toBe(true);
    expect(
      existsSync(resolve(PACKAGE_ROOT, "src/surface/HkSurfaceHost.tsx")),
      "the wildcard target must resolve the host module",
    ).toBe(true);
  });
});
