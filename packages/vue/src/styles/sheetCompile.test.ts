import { readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import * as sass from "sass";
import { beforeAll, describe, expect, it } from "vitest";

/**
 * Every shipped sheet must compile (2026-09-17).
 *
 * Regression: hikari #564 ("Highlight the timeline step on hover instead of
 * scaling it") left a stray `}` at the end of `HkTimeline.scss`. The sheet
 * was uncompilable from the moment it merged and nothing noticed, because
 *   · the entry sheet (`styles/index.scss`) does not `@use` component sheets,
 *   · component tests import the TSX, never the SCSS,
 *   · and the one contract that DOES compile sheets
 *     (`components/textClip.contract.test.ts`) only compiles the ones it
 *     reviews — HkTimeline is not among them.
 * So the first thing to compile it would have been a downstream app.
 *
 * This guard compiles every `.scss` under `src/` with the same sass a
 * consumer uses (~250 sheets, ~3s warm). The compiles are synchronous,
 * so the sweep is done ONCE per run in `beforeAll` (an explicit 60s
 * hook budget since L14623) and memoized per sheet: measured on a 32-core box, the
 * sweep alone already takes 3.4-4.1s idle-adjacent and 5.7s under a
 * concurrent build, which is past the 5s per-test budget this file used
 * to time out against whenever anything else compiled on the machine.
 * MUT:sheet-compile-load-timeout
 * comment-gate-ok: the hook budget is a load-dependent timeout, not a
 * mutation-testable branch; the suite's own pass/fail is the enforcement.
 * The tests below only read memoized results. A failure names the file
 * and sass's own message.
 */

const srcDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function sheetsIn(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    if (entry === "node_modules") continue;
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) out.push(...sheetsIn(path));
    else if (entry.endsWith(".scss")) out.push(path);
  }
  return out;
}

function compile(file: string): string | null {
  try {
    sass.compile(file, {
      loadPaths: [srcDir, join(srcDir, "styles"), join(srcDir, "styles", "theme")],
      // `@import` and the JS-API bridge are deprecated, not errors: the
      // legacy Gen-1 sheets still use them and that is not this guard's job.
      silenceDeprecations: ["import", "global-builtin", "legacy-js-api"],
    });
    return null;
  } catch (error) {
    return String((error as Error).message).split("\n")[0];
  }
}

// One compile per sheet per run, memoized by resolved path. Sheets
// cannot change while this file runs, so caching is sound, and it keeps
// the entry sheet (the largest single compile) from being paid twice:
// the self-test and the sweep both touch `styles/index.scss`.
const compiled = new Map<string, string | null>();

function compileCached(file: string): string | null {
  let result = compiled.get(file);
  if (result === undefined) {
    result = compile(file);
    compiled.set(file, result);
  }
  return result;
}

describe("every shipped stylesheet compiles", () => {
  const sheets = sheetsIn(srcDir);

  // Compile everything once, governed by an EXPLICIT hook budget instead of
  // any single test's 5s budget; the tests below read the memoized results
  // in O(1).
  //
  // L14623: the default 10s hook budget is NOT enough under a loaded farm —
  // the sweep was observed timing out at 5s, 15s and 30s on the same tree
  // (isolated runs green). 60s sits above the worst observed 30s timeout
  // while keeping the guard meaningful: a broken sheet fails the compile
  // (sass message), not the clock, so this budget hides no compile
  // regression.
  // comment-gate-ok: a timeout budget is not mutation-testable — the failure
  // is load-dependent; the bite is the suite passing or failing on the sass
  // compile itself, which the instrument self-test below already pins.
  beforeAll(
    () => {
      for (const sheet of sheets) compileCached(sheet);
    },
    60_000,
  );

  it("walks the whole source tree (positive control)", () => {
    // A mis-rooted walk would make the sweep below pass vacuously.
    expect(sheets.length, "sheets found under src/").toBeGreaterThan(100);
  });

  it("reports failures (instrument self-test)", () => {
    expect(compileCached(resolve(srcDir, "styles", "index.scss")), "the entry sheet compiles").toBeNull();
    // The instrument must be able to see the defect class it guards: sass
    // rejects an unbalanced block, and this is exactly the error #564 shipped.
    expect(() => sass.compileString(".hk-probe { color: red;\n}\n}")).toThrow(/unmatched/i);
  });

  it("compiles every sheet, naming the ones that fail", () => {
    const failures = sheets
      .map((file) => ({ file: relative(srcDir, file), error: compileCached(file) }))
      .filter((row): row is { file: string; error: string } => row.error !== null);
    expect(failures, failures.map((f) => `${f.file}: ${f.error}`).join("\n")).toEqual([]);
  });
});
