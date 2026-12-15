import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const here = dirname(fileURLToPath(import.meta.url));
const ISLAND_DIR = join(here, "../../islands/markdown");

/**
 * EVERY shipped module in the island directory, DISCOVERED rather than listed.
 *
 * MUT:island-source-shape — the loop below reads this list, so a module-scope
 * engine mention in any island module reds it ("expected 2 to be 1"). Measured
 * on `scheme.ts` and on an added `probeExtra.ts`.
 *
 * The first version was a HAND-WRITTEN two-file list under a comment claiming it
 * covered every module. A reviewer added `probeExtra.ts` with a module-scope
 * engine mention, imported it from `index.ts`, and this suite stayed 5/5 with
 * nothing red — a list cannot see a file it does not name. Reading the directory
 * means a new module is covered the moment it exists.
 *
 * Test files are excluded: a `.test.ts` ships in the tarball but is not a module
 * of the island's import graph (nothing imports one).
 */
const ISLAND_SOURCES = readdirSync(ISLAND_DIR)
  .filter((name) => name.endsWith(".ts") && !name.endsWith(".test.ts"))
  .sort()
  .map((name) => join(ISLAND_DIR, name));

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

/**
 * The island's engine mentions, read from the AST.
 *
 * WHY AN AST AND NOT A REGEX. The first version of this pin matched
 * `import … from "marked"`. A reviewer then measured FIVE eager shapes that all
 * stayed green under it — bare `import "marked"`, `export { marked } from`,
 * a single-quoted unused value import, a module-scope
 * `Promise.all([import("marked"), …])`, and `typeof import("marked")` used as a
 * value — while the engines were back on the initial payload. Two of those had
 * no witness anywhere else.
 *
 * The lesson is that the property is about SYNTAX CLASS, not spelling, so it is
 * asserted against the parsed module: import declarations, export declarations
 * and dynamic `import()` calls are exactly the constructs that decide what the
 * bundler pulls in, and the compiler is a better reader of them than a regex.
 */
type EngineUse =
  | { kind: "dynamic-import"; insidePreload: boolean }
  | { kind: "type-only-import" }
  // A `typeof import("engine")` type query: erased by the compiler, so it cannot
  // put anything on the wire.
  | { kind: "type-position" }
  // An `import()` whose argument the compiler cannot read statically. Counted as
  // a failure rather than skipped: the claim being pinned is "the ONLY runtime
  // mention is one dynamic import() inside preload()", and an unreadable one is a
  // hole in that claim.
  | { kind: "COMPUTED"; detail: string }
  | { kind: "RUNTIME"; detail: string };

function engineUses(source: string, engine: string): EngineUse[] {
  const file = ts.createSourceFile(
    "island.ts",
    source,
    ts.ScriptTarget.Latest,
    /* setParentNodes */ true,
    ts.ScriptKind.TS,
  );
  const uses: EngineUse[] = [];

  const preload = file.statements.find(
    (node): node is ts.FunctionDeclaration =>
      ts.isFunctionDeclaration(node) && node.name?.text === "preload",
  );

  const withinPreload = (node: ts.Node): boolean =>
    preload !== undefined &&
    node.getStart(file) >= preload.getStart(file) &&
    node.getEnd() <= preload.getEnd();

  const visit = (node: ts.Node): void => {
    // `import … from "engine"` — legal only as `import type`.
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)
        && node.moduleSpecifier.text === engine) {
      const clause = node.importClause;
      // Mirrors the gate's classifier: clause-level \`import type\`, a fully
      // type-only named-binding list, and a default binding that makes the whole
      // import runtime even when the named ones are types.
      const bindings = clause?.namedBindings;
      const allNamedTypeOnly = bindings !== undefined && "elements" in bindings
        && bindings.elements.length > 0
        && bindings.elements.every((element) => element.isTypeOnly);
      const typeOnly = clause?.isTypeOnly === true
        || (clause?.name === undefined && allNamedTypeOnly);
      if (typeOnly) {
        uses.push({ kind: "type-only-import" });
      } else {
        uses.push({
          kind: "RUNTIME",
          detail: clause === undefined
            ? 'a bare side-effect import ("' + engine + '")'
            : 'a value import from "' + engine + '"',
        });
      }
    }

    // `export … from "engine"` — always a runtime edge.
    // (MUT:island-source-shape — the export-from shape is one of the five the
    // AST pin must red; measured red in the round-6 mutation lane.)
    if (ts.isExportDeclaration(node) && node.moduleSpecifier !== undefined
        && ts.isStringLiteral(node.moduleSpecifier)
        && node.moduleSpecifier.text === engine) {
      uses.push({ kind: "RUNTIME", detail: 'an export-from "' + engine + '"' });
    }

    // `import("engine")` — the ONLY allowed runtime mention, and only in preload.
    // A `typeof import("engine")` type query is not a call expression, so it does
    // not reach here; it is erased by the compiler.
    if (ts.isCallExpression(node)
        && node.expression.kind === ts.SyntaxKind.ImportKeyword
        && node.arguments.length === 1
        && ts.isStringLiteral(node.arguments[0])
        && node.arguments[0].text === engine) {
      uses.push({ kind: "dynamic-import", insidePreload: withinPreload(node) });
    }

    // A dynamic import() whose argument is not a string literal: not readable
    // statically, so it is reported and the caller fails on it.
    if (ts.isCallExpression(node)
        && node.expression.kind === ts.SyntaxKind.ImportKeyword
        && !(node.arguments.length === 1 && ts.isStringLiteral(node.arguments[0]))) {
      uses.push({
        kind: "COMPUTED",
        detail: "import() with a computed argument at offset " + node.getStart(file),
      });
    }

    ts.forEachChild(node, visit);
  };
  visit(file);
  return uses;
}

describe("the markdown engines load lazily", () => {
  it("across the island's shipped modules, each engine has ONE runtime mention, inside preload()", () => {
    // AGGREGATED over every shipped island module, not just the renderer. The
    // island is two modules; pinning only `index.ts` left `void import("marked")`
    // added to `scheme.ts` completely invisible — measured: this suite stayed
    // green, and so did `--check` and `--selftest`. MUT:island-source-shape is
    // the loop below that now reds for it.
    for (const engine of ["marked", "dompurify"]) {
      const runtime: string[] = [];
      const dynamic: Array<{ module: string; insidePreload: boolean }> = [];
      const unreadable: string[] = [];

      for (const islandSource of ISLAND_SOURCES) {
        const label = islandSource.split("/islands/markdown/").pop() ?? islandSource;
        const source = readFileSync(islandSource, "utf-8");
        const uses = engineUses(source, engine);
        for (const use of uses) {
          if (use.kind === "RUNTIME") runtime.push(label + ": " + use.detail);
          else if (use.kind === "dynamic-import") {
            dynamic.push({ module: label, insidePreload: use.insidePreload });
          } else if (use.kind === "COMPUTED") unreadable.push(label + ": " + use.detail);
        }
      }

      expect(
        runtime,
        engine + " must not be reached by a static import, an export-from, or a " +
          "bare side-effect import — each of those loads it for every consumer",
      ).toEqual([]);

      // A specifier the compiler cannot read statically is a HOLE in the claim
      // below, so it is a failure rather than a silent exclusion.
      expect(
        unreadable,
        "an import() with a computed specifier cannot be checked; use a literal",
      ).toEqual([]);

      expect(dynamic.length, "exactly one dynamic import() of " + engine).toBe(1);
      expect(
        dynamic[0].insidePreload,
        "the dynamic import() of " + engine + " must live inside preload() in " +
          dynamic[0].module + ", not at module scope",
      ).toBe(true);
    }
  });

  it("no module-scope setOptions re-configures the shared parser", () => {
    // `setOptions` mutates `marked`'s module-global defaults, so calling it at
    // module scope would silently change how every other marked consumer in the
    // page parses. Measured: this WAS green while marked was being evaluated,
    // which is why the source check exists alongside the runtime one.
    // (MUT:island-source-shape — the regex below is what reds for it now.)
    const moduleScopeSetOptions = /^(?!\s*(?:\/\/|\*|\/\*))\s*[A-Za-z_$][\w$.]*\.setOptions\(/m;
    for (const islandSource of ISLAND_SOURCES) {
      const source = readFileSync(islandSource, "utf-8");
      expect(
        source,
        "setOptions at module scope re-configures the whole page: " +
          islandSource.split("/islands/markdown/").pop(),
      ).not.toMatch(moduleScopeSetOptions);
    }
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