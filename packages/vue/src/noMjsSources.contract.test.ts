/**
 * Sourcing rule: no source file in this tree is `.mjs` / `.cjs`.
 *
 * The workspace rule (`AGENTS.md`, `工具脚本`, 2026-12-16) retired these
 * extensions outright: `.mjs` is never used, `.js` only as a build output,
 * and scripts are Python 3 or TypeScript. A tree's own lint cannot express
 * "no file of this kind anywhere" — a new file is exactly the case no
 * existing assertion covers — so the list is pinned here, where `pnpm test`
 * runs it on every push.
 *
 * WHY AN ALLOWLIST AND NOT A BAN
 * One driver is still JavaScript while its conversion lands under its own
 * claim (`hikari/error-landing-closure`, which owns the generator file), so
 * the pin holds the exact committed set and fails on any OTHER file. The
 * allowlist is a debt ledger, not an exemption mechanism: an entry that stops
 * existing also goes red, so the list cannot rot into a list of names nobody
 * removed.
 *
 * WHY `git` AND NOT `readdir`
 * A plain tree walk cannot tell a committed source from a build output that
 * happens to be on disk, and it walks `node_modules`, `dist` and the
 * generated `src/wasm` tree (all ignored) at every run. `git ls-files` asks
 * the index the exact question this rule is about — "does this tree TRACK an
 * `.mjs`?". `--others --exclude-standard` is added so a stray file is caught
 * before it is ever committed; without `.git` (a packed tarball) the walk
 * fallback below answers the same question with its own prune list.
 *
 * The split has one known soft spot, stated here rather than discovered later:
 * the ignore rules blind only the UNTRACKED half, so adding `*.mjs` to
 * `.gitignore` would hide a new uncommitted file from `--others`. The
 * enforcement itself does not move — `--cached` lists the index regardless of
 * ignore rules, so every committed `.mjs` is still reported, and a committed
 * file is the state this rule exists to forbid.
 *
 * MUT:no-mjs-sources — dropping a `.mjs` anywhere in the tree (tracked or
 * merely present) reddens ["tracks no .mjs / .cjs source outside the
 * allowlist"] naming the path; emptying `ALLOWED` while
 * `build-error-landing.mjs` is still tracked reddens the second direction.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { dirname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const HERE = dirname(fileURLToPath(import.meta.url));
/** packages/vue */
const VUE_DIR = resolve(HERE, "..");
/** repository root */
const REPO_ROOT = resolve(VUE_DIR, "../..");

/** Extensions the sourcing rule retires: never a source file in this tree. */
const RETIRED = [".mjs", ".cjs"] as const;

/**
 * The exact committed set, with the follow-up that owns each entry. Empty is
 * the goal; add a name here only with the claim that will delete it.
 */
const ALLOWED: readonly string[] = [
  // Owned by claim `hikari/error-landing-closure` (conversion in flight).
  "packages/vue/scripts/build-error-landing.mjs",
];

/**
 * Extensions the same scanner must still SEE. They are the control, not part of
 * the rule: if the scan stops finding these the scan is broken, not the tree
 * clean (see the control in the first test).
 */
const RETIRED_CONTROL_EXTENSIONS = [".ts"] as const;

/** Directories a walk must never descend into (mirrors .gitignore's intent). */
const PRUNE = new Set(["node_modules", ".git", "dist", "target", "coverage", "build"]);

/**
 * Every `.mjs` / `.cjs` the tree carries, repo-relative and `/`-separated.
 *
 * `git` is the authority (index + untracked-but-not-ignored); the walk is the
 * fallback for a checkout with no repository behind it. Both filters are the
 * same retired-extension list, so a file is reported by either route.
 */
function retiredScriptFiles(
  extensions: readonly string[] = RETIRED,
): { readonly files: string[]; readonly via: "git" | "walk" } {
  try {
    const listed = execFileSync(
      "git",
      ["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
      { cwd: REPO_ROOT, encoding: "utf8", maxBuffer: 32 * 1024 * 1024 },
    );
    const files = listed
      .split("\0")
      .filter((path) => path.length > 0)
      .filter((path) => extensions.some((extension) => path.endsWith(extension)))
      .sort();
    return { files, via: "git" };
  } catch {
    // No repository (or no `git`): fall back to the tree itself.
  }

  const found: string[] = [];
  const walk = (directory: string): void => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (!PRUNE.has(entry.name)) walk(resolve(directory, entry.name));
        continue;
      }
      if (extensions.some((extension) => entry.name.endsWith(extension))) {
        found.push(relative(REPO_ROOT, resolve(directory, entry.name)).split(sep).join("/"));
      }
    }
  };
  walk(REPO_ROOT);
  return { files: found.sort(), via: "walk" };
}

describe("sourcing rule: no .mjs / .cjs sources", () => {
  it("tracks no .mjs / .cjs source outside the allowlist", () => {
    const { files, via } = retiredScriptFiles();

    // A scan that saw nothing proves nothing: the empty set must mean "the
    // tree carries none", never "the command did not run". The control below
    // makes the assertion a measurement — it re-runs the SAME command with the
    // TypeScript extensions and requires a large, non-empty result. A tree
    // whose scan came back empty for every extension (wrong root, broken
    // `git`, a pruned walk) fails here instead of passing the assertion above
    // by vacuity.
    const control = retiredScriptFiles(RETIRED_CONTROL_EXTENSIONS);
    expect(control.files.length, "the scanner sees this tree's sources").toBeGreaterThan(100);
    // The control must take the SAME route as the measured scan: a `git`
    // failure that silently demoted one call and not the other would compare
    // two different questions and call it agreement.
    expect(control.via, "both scans resolved through the same route").toBe(via);

    expect(
      files,
      "source files are .ts (or .py); .mjs / .cjs are retired (AGENTS 工具脚本). " +
        "Convert the file to TypeScript, or add it to ALLOWED with the claim that deletes it.",
    ).toEqual([...ALLOWED].sort());
  });

  it("keeps every allowlist entry real, so the ledger cannot rot", () => {
    for (const path of ALLOWED) {
      expect(existsSync(resolve(REPO_ROOT, path)), `${path} is still in the tree`).toBe(true);
      const retired = path.endsWith(".mjs") || path.endsWith(".cjs");
      expect(retired, `${path} names a retired file`).toBe(true);
    }
  });

  it("detects a retired file that a future edit would introduce", () => {
    // The scanner's own control, independent of the tree: a synthetic list
    // proves the filter keeps the extensions apart from the TypeScript ones
    // (a `.mts` is a legal sibling and must NOT be reported).
    const matches = (path: string): boolean =>
      RETIRED.some((extension) => path.endsWith(extension));
    expect(matches("scripts/example.mjs")).toBe(true);
    expect(matches("scripts/example.cjs")).toBe(true);
    expect(matches("scripts/example.ts")).toBe(false);
    expect(matches("scripts/example.mts")).toBe(false);
    expect(matches("scripts/example.js")).toBe(false);
  });
});
