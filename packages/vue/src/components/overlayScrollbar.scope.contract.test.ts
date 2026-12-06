import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const srcRoot = join(here, "..");

/**
 * Source contract: EVERY overlay attach rides the scroll scope EXPLICITLY
 * (R2 review finding, 2026-12 scroll-scope slice).
 *
 * useOverlayScrollbar's attach resolves the scope two ways: inject from
 * the calling context (works only while a component instance is current —
 * the standard onMounted path) or the explicit `opts.scope` value captured
 * in setup. Seven consumers (HkMasterDetail, HkModal, HkNotificationBell,
 * HkMarkdownRenderer, HkPopover, HkDrawer, HkSelectPanel) attach from
 * WATCHER callbacks — there `useScrollScope()` sees no instance, returns
 * null, and the viewport silently never registers. Behaviour-neutral
 * today (their default role "overlay" is never arbitrated) but a latent
 * hole for every future scroll policy built on the registry: those
 * surfaces would be missing from it.
 *
 * So the family rule is now structural and scanned on every run: a file
 * that calls `attachOverlayScrollbars` must capture the scope once in
 * setup (`useScrollScope()`) and hand it to EVERY attach call as
 * `scope: scrollScope`. No call-site context sniffing — the explicit pass
 * is uniform, and the engine's precedence pin below keeps the explicit
 * value (including an honest null, "this tree has no scope") governing
 * re-attaches. A future attach site that omits `scope:` turns this
 * contract red instead of silently dropping out of the registry.
 * Mutation that must turn it red: delete any `scope: scrollScope` from an
 * attach opts (verified, see the PR's mutation table).
 */

function sourcesUnder(dir: string, acc: Array<{ path: string; src: string }> = []): Array<{ path: string; src: string }> {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) sourcesUnder(full, acc);
    else if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) {
      acc.push({ path: full, src: readFileSync(full, "utf8") });
    }
  }
  return acc;
}

/** Extract the argument list text of every `attachOverlayScrollbars(...)`
 *  call — paren-balanced, string-literal aware. */
function attachArgLists(src: string): string[] {
  const args: string[] = [];
  const needle = "attachOverlayScrollbars(";
  let at = src.indexOf(needle);
  while (at !== -1) {
    let depth = 0;
    let quote: string | null = null;
    let i = at + needle.length - 1;
    const start = i + 1;
    for (; i < src.length; i += 1) {
      const ch = src[i]!;
      if (quote) {
        if (ch === "\\") i += 1;
        else if (ch === quote) quote = null;
        continue;
      }
      if (ch === '"' || ch === "'" || ch === "`") quote = ch;
      else if (ch === "(") depth += 1;
      else if (ch === ")") {
        depth -= 1;
        if (depth === 0) break;
      }
    }
    args.push(src.slice(start, i));
    at = src.indexOf(needle, i + 1);
  }
  return args;
}

const sources = sourcesUnder(srcRoot).filter(
  ({ path }) => !path.endsWith(".test.ts") && !path.endsWith(".test.tsx"),
);
const attachFiles = sources
  .map(({ path, src }) => ({ path, src, args: attachArgLists(src) }))
  // The engine module is the DEFINITION site, not a call site — its
  // declaration matches the needle and its parameter list names `opts:`,
  // which no real call ever does.
  .filter(({ args }) => args.length > 0 && !args[0]!.includes("opts:"));

const totalCalls = attachFiles.reduce((sum, f) => sum + f.args.length, 0);

describe("every overlay attach rides the scope explicitly (source contract)", () => {
  it("scans the real tree (zero-yield positive controls)", () => {
    expect(attachFiles.length).toBeGreaterThanOrEqual(10);
    expect(totalCalls).toBeGreaterThanOrEqual(12);
    const names = attachFiles.map((f) => f.path.split("/").pop());
    // The two structurally-different shapes the rule must both cover: the
    // shell's own container (prop-forwarded) and a Teleport-heavy body
    // attach (watcher-driven).
    expect(names).toContain("HkSidebar.tsx");
    expect(names).toContain("HkModal.tsx");
    expect(names).toContain("HkScrollContainer.tsx");
  });

  it("every attachOverlayScrollbars opts carries an explicit scope:", () => {
    const offenders: string[] = [];
    for (const file of attachFiles) {
      const rel = file.path.slice(srcRoot.length + 1);
      for (const [index, args] of file.args.entries()) {
        if (!/(^|[,{\s])scope\s*:/.test(args)) {
          offenders.push(`${rel} (call #${index + 1})`);
        }
      }
    }
    expect(
      offenders,
      "an attach without an explicit scope silently drops out of the scroll "
        + "registry when its call site re-fires from a watcher callback — "
        + "capture the scope once in setup (useScrollScope()) and pass "
        + "`scope: scrollScope` in every attach opts (see "
        + "overlayScrollbar.scope.contract.test.ts header)",
    ).toEqual([]);
  });

  it("every attaching file captures the scope once in setup (useScrollScope)", () => {
    const offenders = attachFiles
      .filter((file) => !file.src.includes("useScrollScope()"))
      .map((file) => file.path.slice(srcRoot.length + 1));
    expect(offenders, "the explicit scope must come from a setup-time capture").toEqual([]);
  });

  it("the engine keeps explicit-scope precedence over inject", () => {
    const engine = readFileSync(join(srcRoot, "composables", "useOverlayScrollbar.ts"), "utf8");
    expect(engine).toContain("opts.scope !== undefined ? opts.scope : useScrollScope()");
  });
});
