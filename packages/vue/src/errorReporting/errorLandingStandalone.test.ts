import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";
import * as lucideIcons from "lucide-vue-next";

import { resetErrorReportingForTests } from "./index";
import {
  SERVER_ERROR_LANDING_ID,
  SERVER_ERROR_LANDING_VERSION,
  parseServerErrorLanding,
  serializeServerErrorLanding,
} from "./serverLanding";

// MUT:hk-error-landing-standalone-drift — re-deriving the artifact bytes
// here instead of calling the builder would let the guard and the
// generator disagree about what the committed file should be; the suite
// consumes the builder's own `--json` channel (a fresh child process —
// vite's sass importer breaks inside vitest worker threads), so the bytes
// it compares against are the generator's exact output.
import {
  DEV_SHA_PLACEHOLDER,
  // IDENTITY_MODULES is only the DEFINITION table (frozen module paths) —
  // importing it guards nothing by itself. The actual guard is the
  // recorded-edge assertions in the "import identity" test below (the
  // `expect(recorded, …)` block in the "builds from the real family modules"
  // test below — cited by name, not by line, because every edit to this file
  // shifts the numbers), which pin the edges the build actually resolved
  // against this table.
  IDENTITY_MODULES,
  SHIPPED_ICON_MODULES,
  findLocaleNamespaces,
  iconExportName,
  iconModuleName,
  probeCollision,
  resolveIconModuleName,
  stampedCrlfCount,
  isIconModule,
} from "../../scripts/build-error-landing.mjs";

import {
  provenanceVersion,
  restampProvenance,
} from "../../scripts/stamp-error-landing-version.mjs";

import { bootErrorLandingPage } from "../errorLandingStandalone/boot";

const HERE = dirname(fileURLToPath(import.meta.url));
/** packages/vue */
const VUE_DIR = resolve(HERE, "../..");
const ENTRY_DIR = resolve(VUE_DIR, "src/errorLandingStandalone");
const ARTIFACT_PATH = resolve(ENTRY_DIR, "error-landing.html");
const BUILDER_PATH = resolve(VUE_DIR, "scripts/build-error-landing.mjs");
const CHECK_SCRIPT = resolve(VUE_DIR, "scripts/check-error-landing-version.mjs");
const WORKFLOW_PATH = resolve(VUE_DIR, "../../.github/workflows/npm-release.yml");
const PKG_VERSION = JSON.parse(readFileSync(resolve(VUE_DIR, "package.json"), "utf8")).version;

interface BuildResult {
  html: string;
  gzipBytes: number;
  recorded: string[];
  /**
   * CRLF pairs the seam STAMPED into the shell input (the delivered artifact
   * carries 0 CR — the normalizer rewrites them first).
   */
  stampedCrlf: number;
  /** CR bytes in the delivered html (0 for every real build). */
  crBytes: number;
  /** sha256 of the marker-stripped html, first 16 hex chars. */
  stripSha: string;
  /** CRLF pairs the pre-parse normalizer saw in its input (independent of the seam). */
  normalizedCrlf: number;
}

/**
 * One build per suite run: the generator is a real vite build (~10s), so
 * every assertion that needs the in-memory result shares this spawn. The
 * `--json` mode writes NOTHING — the drift comparison stays read-only.
 */
let buildPromise: Promise<BuildResult> | null = null;
function getBuild(): Promise<BuildResult> {
  buildPromise ??= new Promise<BuildResult>((resolveBuild, rejectBuild) => {
    const run = spawnSync(process.execPath, [BUILDER_PATH, "--json"], {
      cwd: VUE_DIR,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    });
    if (run.status !== 0) {
      rejectBuild(
        new Error(
          `error-landing build failed (rc=${run.status}):\n${run.stderr?.slice(0, 4000) ?? ""}`,
        ),
      );
      return;
    }
    resolveBuild(JSON.parse(run.stdout) as BuildResult);
  });
  return buildPromise;
}

/** The committed artifact — the file hosts vendor. */
const committed = () => readFileSync(ARTIFACT_PATH, "utf8");

/** Strip the inline payloads so assertions see only load-bearing markup. */
function shellMarkup(html: string): string {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "<script></script>")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/g, "<style></style>");
}

function plantIsland(text: string): HTMLScriptElement {
  const island = document.createElement("script");
  island.id = SERVER_ERROR_LANDING_ID;
  island.type = "application/json";
  island.textContent = text;
  document.head.appendChild(island);
  return island;
}

/** The real copy a locale ships for a key, read from the locale sources. */
function localeString(locale: string, file: string, key: string): string {
  const domain = JSON.parse(readFileSync(resolve(VUE_DIR, `src/i18n/locales/${locale}/${file}`), "utf8"));
  const flat: Record<string, string> = {};
  for (const [k, v] of Object.entries(domain)) {
    if (typeof v === "string") flat[k] = v;
    else if (v !== null && typeof v === "object") Object.assign(flat, v as Record<string, string>);
  }
  return flat[key];
}

afterEach(() => {
  resetErrorReportingForTests();
  document.querySelectorAll("[data-hikari-error-reporting]").forEach((el) => el.remove());
  document.querySelectorAll(".hk-error-reporting-overlay").forEach((el) => el.remove());
  document.getElementById(SERVER_ERROR_LANDING_ID)?.remove();
  vi.restoreAllMocks();
});

/** The fix instruction every staleness failure carries (see the file header). */
const RESTAMP_HINT =
  "the committed error-landing artifact is out of date: run `npm run gen:error-landing` " +
  "from packages/vue/ and commit src/errorLandingStandalone/error-landing.html. A version " +
  "bump through `npm version` restamps it by itself (package.json's `version` hook); a " +
  "version that reached the tree by hand edit needs it too.";

describe("standalone error-landing artifact: rebuild contract", () => {
  it("keeps the committed artifact byte-identical to a fresh rebuild", async () => {
    const built = await getBuild();
    expect(committed(), RESTAMP_HINT).toBe(built.html);
  }, 240_000);

  it("stamps the provenance marker with the island-contract version, package version and build sha", async () => {
    const built = await getBuild();
    const expected = `<meta name="hk-error-landing" content="v1 ${PKG_VERSION} ${DEV_SHA_PLACEHOLDER}">`;
    // The island-contract half of the marker must stay in step with the
    // reader's own constant: if serverLanding.ts ever moves to a second
    // island version, a v1 marker on a built page would lie about what it
    // parses — this pin is what forces that change through both files.
    expect(SERVER_ERROR_LANDING_VERSION).toBe(1);
    expect(built.html).toContain(expected);
    expect(committed(), RESTAMP_HINT).toContain(expected);
  }, 240_000);

  it("makes zero external requests: no src/href attributes, links or remote URLs in the markup", async () => {
    const built = await getBuild();
    const markup = shellMarkup(built.html);
    expect(markup).not.toMatch(/\b(src|href)\s*=/i);
    expect(markup).not.toMatch(/<link\b/i);
    expect(markup).not.toMatch(/https?:\/\//);
    expect(markup).not.toMatch(/url\s*\(/i);
  }, 240_000);

  it("carries the island reader: the family id survives into the inline bundle", async () => {
    const { html } = await getBuild();
    // The id is a string constant of serverLanding.ts — its presence in
    // the minified bundle is the reader having been bundled, and its
    // absence is exactly what dropping the reader from the entry does.
    expect(html).toContain(SERVER_ERROR_LANDING_ID);
    expect(committed()).toContain(SERVER_ERROR_LANDING_ID);
  }, 240_000);

  it("ships the error copy of every catalog locale inside the bundle", async () => {
    const { html } = await getBuild();
    const { readdirSync } = await import("node:fs");
    const locales = readdirSync(resolve(VUE_DIR, "src/i18n/locales"), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);
    expect(locales.length).toBeGreaterThanOrEqual(11);
    for (const locale of locales) {
      const title = localeString(locale, "errors.json", "hikari::errors.defaultTitle");
      expect(title, `locale ${locale} ships its defaultTitle`).toBeTruthy();
      expect(html).toContain(title);
    }
  }, 240_000);

  it("keeps the gzipped artifact under the ceiling recorded in the PR", async () => {
    const { gzipBytes } = await getBuild();
    // The wave brief's target for this page was < 25 KiB gzipped; the
    // full-reuse contract (the family overlay, card and JSON tree are
    // imports, copies being banned) measures at ~66 KiB and the decision
    // which constraint bends is the PR's open question. This pin holds
    // the artifact at its recorded size so it cannot silently grow while
    // that decision is open — 70 KiB is the ceiling, not the target.
    expect(gzipBytes).toBeLessThan(70 * 1024);
    expect(gzipBytes).toBeGreaterThan(0);
  }, 240_000);
});

// The release lane reaches these scripts BY NAME (`npm run check:error-
// landing`), and the npm `version` hook by the name npm reserves
// (`version`). A rename applied to the workflow or the docstrings but not
// to package.json fails the release lane — before the Vitest shards on the
// tag lane, right after the bump on the dispatch lane — so the names are
// pinned against each other here, where a one-sided rename is red in
// milliseconds.
describe("release lane hooks: the names the workflow and npm call are declared", () => {
  it("declares every npm script the release workflow invokes", () => {
    const scripts = JSON.parse(readFileSync(resolve(VUE_DIR, "package.json"), "utf8")).scripts;
    const workflow = readFileSync(WORKFLOW_PATH, "utf8");
    // `npm run-script X`, `npm exec X` and a doubled space are all ways the
    // same invocation gets written; matching only the literal `npm run X`
    // would let a rewrite disable this guard without turning it red.
    const invoked = [
      ...workflow.matchAll(/\bnpm\s+(?:run-script|run)\s+([\w:.-]+)/g),
      ...workflow.matchAll(/\bnpm\s+exec\s+(?:--\s+)?([\w:.-]+)/g),
    ].map((match) => match[1]);
    expect(invoked.length, "the workflow invokes at least one package script").toBeGreaterThan(0);
    for (const name of invoked) {
      expect(scripts, `npm-release.yml runs \`npm run ${name}\``).toHaveProperty([name]);
    }
  });

  it("wires the error-landing scripts under the names npm and the workflow use", () => {
    const scripts = JSON.parse(readFileSync(resolve(VUE_DIR, "package.json"), "utf8")).scripts;
    // `version` is npm's own lifecycle name: `npm version` runs it, and no
    // other spelling would ever fire.
    expect(scripts.version).toContain("stamp-error-landing-version.mjs");
    expect(scripts["check:error-landing"]).toContain("check-error-landing-version.mjs");
    expect(scripts["gen:error-landing"]).toContain("build-error-landing.mjs");
    // The retired name of the check — a stale reference would be a no-op.
    expect(scripts, "the check is not left under its retired name").not.toHaveProperty(
      "ready:error-landing",
    );
  });
});

// The mechanical half of the bump: `npm version` runs
// `scripts/stamp-error-landing-version.mjs` through package.json's `version`
// hook, which swaps the marker's version field — twice (npm 0.55.534 and
// 0.55.538) a bump skipped that, and the release lane went red on the
// provenance test after ~10 minutes. These pins drive the swap on the
// committed artifact: the edit must be exactly the version field, and a
// marker that is missing or duplicated in any shape must fail loudly (a
// silent no-op would leave the release lane to catch it instead)
// (MUT:restamp-swap-field-only — the swap pin below reddens on a duplicated
// or malformed marker; MUT:check-script-exit-codes — the child-process tests
// at the end of this file redden when the check itself is gutted).
describe("standalone error-landing artifact: version restamp", () => {
  it("swaps only the version field of the committed artifact's provenance marker", () => {
    const html = committed();
    const before = provenanceVersion(html);
    expect(before, "the committed artifact carries a readable marker").toBe(PKG_VERSION);
    const pushed = restampProvenance(html, "9.9.9");
    expect(provenanceVersion(pushed)).toBe("9.9.9");
    // Exactly the version field changed — a restamp that rewrote anything
    // else (a rebuild in disguise) would diverge here.
    expect(pushed).toBe(html.replace(`content="v1 ${PKG_VERSION} `, 'content="v1 9.9.9 '));
    // Round trip: restamping to the package version is the identity.
    expect(restampProvenance(pushed, PKG_VERSION)).toBe(html);
  });

  it("refuses an artifact whose provenance marker is missing rather than passing silently", () => {
    expect(() => restampProvenance("<!doctype html><html><head></head></html>", PKG_VERSION)).toThrow(
      /0 hk-error-landing markers, expected exactly one/,
    );
  });

  it("refuses a second marker in any shape — not just one that looks like the shape it rewrites", () => {
    // MUT:hk-error-landing-marker-uniqueness — the restamp rewrites the ONE
    // marker shape this generator emits. A duplicate in another shape (a
    // hand-added legacy tag, a merge accident) would be invisible to that
    // rewrite and would survive it stale, so uniqueness is counted by the
    // marker NAME. Drop the name-level count and this assertion goes red.
    const sameShape = `${committed()}<meta name="hk-error-landing" content="v1 0.0.0 <dev>">`;
    expect(() => restampProvenance(sameShape, PKG_VERSION)).toThrow(/2 hk-error-landing markers/);
    const otherShape = `${committed()}<meta name="hk-error-landing" content="0.0.0">`;
    expect(() => restampProvenance(otherShape, PKG_VERSION)).toThrow(/2 hk-error-landing markers/);
  });
});

describe("standalone error-landing artifact: import identity", () => {
  it("builds from the real family modules — a copy cannot stand in", async () => {
    const { recorded } = await getBuild();
    // MUT:hk-error-landing-standalone-identity — these are the import
    // EDGES the build actually resolved. File presence in the graph is
    // not the pin: the card also reaches the bundle transitively through
    // the takeover, so only the entry's own edge proves the page renders
    // the real card (swapping boot.tsx's import for a hand-rolled copy
    // removes exactly this edge and the assertion goes red).
    const boot = resolve(ENTRY_DIR, "boot.tsx");
    const reportingIndex = resolve(VUE_DIR, "src/errorReporting/index.ts");
    expect(recorded, "boot reads the island through the real reader").toContain(
      `${boot} -> ${IDENTITY_MODULES.islandReader}`,
    );
    expect(recorded, "boot renders the real family card").toContain(
      `${boot} -> ${IDENTITY_MODULES.card}`,
    );
    expect(recorded, "the takeover mounts the real overlay component").toContain(
      `${reportingIndex} -> ${IDENTITY_MODULES.takeover}`,
    );
  }, 240_000);

  it("imports the family card and the island reader by specifier in the entry", () => {
    const boot = readFileSync(resolve(ENTRY_DIR, "boot.tsx"), "utf8");
    expect(boot).toContain('from "../components/HkErrorLanding"');
    expect(boot).toContain('from "../errorReporting/serverLanding"');
    expect(boot).toContain('readServerErrorLanding');
  });

  it("scans JSX attribute and child literals for locale namespaces", () => {
    // MUT:hk-error-landing-jsx-ns-scan — parsing every file as plain TS
    // skipped JSX subtrees, so boot.tsx's whole render and the overlay's
    // Retry label went unseen and the cross-check could not fail on a new
    // namespace introduced there. A .tsx path now parses as TSX.
    const source =
      'export const View = () => (\n' +
      '  <HkButton title={t("hikari::errors.defaultTitle", "x")}>\n' +
      '    {t("hikari::errorBoundary.retry", "Retry")}\n' +
      '  </HkButton>\n' +
      ');';
    expect(findLocaleNamespaces(source, "probe.tsx").sort()).toEqual(["errorBoundary", "errors"]);
  });

  it("fails the build, naming the namespace, when a bundled source reads copy outside the subset", async () => {
    // MUT:hk-error-landing-ns-cross-check — the i18n subset is the page's
    // size-bearing wall: a component that starts reading a namespace the
    // subset does not carry renders English copy on every other locale,
    // silently. The build refuses that, naming the namespace. The probe
    // rides the builder's env seam (`HIKARI_ERROR_LANDING_NS_PROBE`, a
    // virtual module through the SAME scan as real sources) so this red
    // proof exercises the real build path without touching tracked files.
    // Negative control: the suite's drift test — the current tree, with
    // nothing outside the subset — builds green on every run.
    const run = spawnSync(process.execPath, [BUILDER_PATH, "--json"], {
      cwd: VUE_DIR,
      encoding: "utf8",
      env: {
        ...process.env,
        HIKARI_ERROR_LANDING_NS_PROBE: JSON.stringify({
          name: "virtual:hk-ns-probe",
          source: 'export const probeTitle = "hikari::probeNamespace.title";',
        }),
      },
    });
    expect(run.status, "the out-of-subset namespace fails the build").not.toBe(0);
    expect(run.stderr ?? "").toMatch(/probeNamespace/);
    expect(run.stderr ?? "").toMatch(/LOCALE_KEY_PREFIXES/);
  }, 240_000);

  it("fails the build, naming the namespace, when a listed locale prefix no bundled source reads", async () => {
    // MUT:hk-error-landing-unread-ns-guard — the guard reddens when the list
    // carries a prefix nothing in the bundle reads: that copy ships for
    // nothing, and the #1959 widening (93 prefixes, 88 with no reader) is
    // exactly this shape. The probe rides the builder's env seam
    // (HIKARI_ERROR_LANDING_PREFIX_PROBE), so no tracked file changes and the
    // build runs the same code path a real over-wide list would. Negative
    // control: without the probe the same tree builds green (the drift test).
    const run = spawnSync(process.execPath, [BUILDER_PATH, "--json"], {
      cwd: VUE_DIR,
      encoding: "utf8",
      env: { ...process.env, HIKARI_ERROR_LANDING_PREFIX_PROBE: "hikari::about." },
    });
    expect(run.status, "a listed-but-unread prefix fails the build").not.toBe(0);
    expect(run.stderr ?? "").toMatch(/no bundled source reads/);
    expect(run.stderr ?? "").toMatch(/about/);
  }, 240_000);

  it("counts a real read inside context.ts even though the injected table is ignored", async () => {
    // MUT:hk-error-landing-context-self-read — the locale transform injects the
    // message table into context.ts, and a scan that accepted the whole file
    // would read every listed namespace back and never see an over-wide list
    // (that self-read is how #1959 harvested 93 prefixes). Only the injected
    // catalog keys are dropped, so a genuine read in the same file still
    // reddens the cross-check. The probe adds exactly such a read.
    const run = spawnSync(process.execPath, [BUILDER_PATH, "--json"], {
      cwd: VUE_DIR,
      encoding: "utf8",
      env: {
        ...process.env,
        HIKARI_ERROR_LANDING_CONTEXT_PROBE: "hikari::filePicker.title",
      },
    });
    expect(run.status, "a read added to context.ts fails the build").not.toBe(0);
    expect(run.stderr ?? "").toMatch(/filePicker/);
    expect(run.stderr ?? "").toMatch(/context\.ts/);
  }, 240_000);

  it("fails the build when the bundle ships lucide icons the page does not render", async () => {
    // MUT:hk-error-landing-icon-guard — the after-build icon check reddens in
    // both directions. This half proves the shipped-set wall: the probe pushes
    // one extra icon through the narrowed registry, and a build that shipped
    // it would be the ~100-icon REGISTRY creeping back into a last-resort page.
    const run = spawnSync(process.execPath, [BUILDER_PATH, "--json"], {
      cwd: VUE_DIR,
      encoding: "utf8",
      env: { ...process.env, HIKARI_ERROR_LANDING_ICON_PROBE: "Camera" },
    });
    expect(run.status, "an icon outside the shipped set fails the build").not.toBe(0);
    expect(run.stderr ?? "").toMatch(/pulled lucide icons it does not render/);
    expect(run.stderr ?? "").toMatch(/camera/);
  }, 240_000);

  it("refuses an icon probe that names an icon the page already ships", async () => {
    // MUT:hk-error-landing-icon-probe-inert — the probe seam may only red the
    // build or leave it untouched. A name the page already ships is neither: it
    // rewrites the registry literals into a DIFFERENT but still-allowed bundle,
    // so a broken seam would look like a working one. Module scope refuses it
    // before a build starts, which is what this pins.
    const run = spawnSync(process.execPath, [BUILDER_PATH, "--json"], {
      cwd: VUE_DIR,
      encoding: "utf8",
      env: { ...process.env, HIKARI_ERROR_LANDING_ICON_PROBE: "Copy" },
    });
    expect(run.status, "a shipped icon in the probe fails the build").not.toBe(0);
    expect(run.stderr ?? "").toMatch(/already ships/);
    // MUT:hk-error-landing-icon-name-shape — the refusal must be name-shape
    // blind. `Trash2` is a SHIPPED icon whose lucide module is `trash-2`; a
    // mapping that only splits camelCase reads it as `trash2`, misses the
    // shipped set and lets the probe through, emitting a different artifact
    // (gzip 60190 / 193680 B / sha f97db5d2) with every guard green.
    const digit = spawnSync(process.execPath, [BUILDER_PATH, "--json"], {
      cwd: VUE_DIR,
      encoding: "utf8",
      env: { ...process.env, HIKARI_ERROR_LANDING_ICON_PROBE: "Trash2" },
    });
    expect(digit.status, "a digit-suffixed shipped icon in the probe fails the build").not.toBe(0);
    expect(digit.stderr ?? "").toMatch(/already ships/);
    // MUT:hk-error-landing-icon-alias — and the refusal must be blind to
    // ALIASES too, which is the same defect one level deeper: lucide exports
    // one component under many names, so spelling-based comparison catches
    // only the spellings somebody listed. Each of these resolves to a shipped
    // component and would otherwise emit a different artifact, green.
    for (const alias of ["LucideX", "XIcon", "CopyIcon", "CurlyBraces", "Trash2Icon"]) {
      const aliased = spawnSync(process.execPath, [BUILDER_PATH, "--json"], {
        cwd: VUE_DIR,
        encoding: "utf8",
        env: { ...process.env, HIKARI_ERROR_LANDING_ICON_PROBE: alias },
      });
      expect(aliased.status, `the alias ${alias} of a shipped icon fails the build`).not.toBe(0);
      expect(aliased.stderr ?? "", `the alias ${alias} is refused by resolution`).toMatch(/already ships/);
    }
    // MUT:hk-error-landing-icon-module-shape — a probe must be PROVEN to be an
    // icon module before it is spliced into the registry. `Icon` and
    // `createLucideIcon` are real lucide exports, but they are machinery, not
    // glyphs: splicing one ships different bytes (60189 / 193678 / 847f9250 and
    // 60193 / 193689 / 8e21ac2c) while the after-build scan, which matches
    // icons/<name>.js paths, sees nothing to refuse.
    for (const nonIcon of ["Icon", "createLucideIcon"]) {
      const machinery = spawnSync(process.execPath, [BUILDER_PATH, "--json"], {
        cwd: VUE_DIR,
        encoding: "utf8",
        env: { ...process.env, HIKARI_ERROR_LANDING_ICON_PROBE: nonIcon },
      });
      expect(machinery.status, `${nonIcon} is not an icon module and fails the build`).not.toBe(0);
      expect(machinery.stderr ?? "", `${nonIcon} is refused as machinery`).toMatch(/not an icon module/);
    }
    // An unknown name is refused for the same reason, not spliced.
    const unknown = spawnSync(process.execPath, [BUILDER_PATH, "--json"], {
      cwd: VUE_DIR,
      encoding: "utf8",
      env: { ...process.env, HIKARI_ERROR_LANDING_ICON_PROBE: "NotARealIconName" },
    });
    expect(unknown.status, "an unknown probe name fails the build").not.toBe(0);
    expect(unknown.stderr ?? "").toMatch(/not an icon module/);
  }, 240_000);

  it("round-trips every shipped icon name through the lucide module mapping", () => {
    // MUT:hk-error-landing-icon-name-shape (module half) — the refusal above is
    // only as good as this mapping: every shipped module name must come back
    // from its export name unchanged, or the probe could name a shipped glyph
    // the refusal does not recognise. Digit boundaries are the case that broke.
    expect(SHIPPED_ICON_MODULES.length).toBe(13);
    const mismatched = SHIPPED_ICON_MODULES.filter((name) => iconModuleName(iconExportName(name)) !== name);
    expect(mismatched, "every shipped icon name round-trips").toEqual([]);
    expect(iconModuleName("Trash2")).toBe("trash-2");
    expect(iconModuleName("ChevronLeft")).toBe("chevron-left");
    expect(iconExportName("trash-2")).toBe("Trash2");
  });

  it("resolves an ICON_EXPECT alias through the same mapping the refusal uses", async () => {
    // MUT:hk-error-landing-icon-expect-resolution — the expectation side must
    // normalise exactly like the refusal, or the body's "XIcon means X" claim
    // is untested: with a spelling mapping, ICON_EXPECT=XIcon becomes
    // `x-icon`, which the bundle does not ship, and the build reds naming a
    // glyph that is in fact present.
    const plain = await getBuild();
    const aliasRun = spawnSync(process.execPath, [BUILDER_PATH, "--json"], {
      cwd: VUE_DIR,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
      env: { ...process.env, HIKARI_ERROR_LANDING_ICON_EXPECT: "XIcon" },
    });
    expect(aliasRun.status, "an alias of a shipped icon satisfies the expectation").toBe(0);
    expect((JSON.parse(aliasRun.stdout) as BuildResult).html, "the expectation changes no bytes").toBe(plain.html);
    const machinery = spawnSync(process.execPath, [BUILDER_PATH, "--json"], {
      cwd: VUE_DIR,
      encoding: "utf8",
      env: { ...process.env, HIKARI_ERROR_LANDING_ICON_EXPECT: "Icon" },
    });
    expect(machinery.status, "a non-icon export cannot satisfy an expectation").not.toBe(0);
    expect(machinery.stderr ?? "").toMatch(/not an icon module/);
  }, 240_000);

  it("only accepts lucide exports backed by an icon module file", () => {
    // MUT:hk-error-landing-icon-module-shape (module half) — the proof the
    // refusal leans on: a name is a usable probe only when lucide ships
    // icons/<module>.js for it, which is exactly what the after-build scan
    // matches. Everything else would be spliced in and never judged.
    for (const module of SHIPPED_ICON_MODULES) {
      expect(isIconModule(iconExportName(module)), `${module} is an icon module`).toBe(true);
    }
    expect(isIconModule("Camera"), "an unshipped lucide glyph is still an icon module").toBe(true);
    expect(isIconModule("Icon"), "Icon is machinery, not a glyph").toBe(false);
    expect(isIconModule("createLucideIcon"), "createLucideIcon is machinery, not a glyph").toBe(false);
    expect(isIconModule("NotARealIconName"), "an unknown name is not an icon module").toBe(false);
  });

  it("resolves every lucide alias of a shipped component to that component", () => {
    // MUT:hk-error-landing-icon-alias (resolution half) — the refusal compares
    // RESOLVED COMPONENTS, so its coverage is exactly "every export name that
    // is one of the 13 shipped components". This pins the resolution map
    // itself: all 13 must resolve, an unshipped glyph must not, and the
    // aliases the reviewer measured must land on the shipped components.
    const shippedComponents = SHIPPED_ICON_MODULES.map((module) =>
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (lucideIcons as any)[iconExportName(module)],
    );
    expect(shippedComponents.filter((c) => c === undefined), "every shipped module resolves in lucide").toEqual([]);
    expect(shippedComponents.length).toBe(13);
    for (const module of SHIPPED_ICON_MODULES) {
      const exportName = iconExportName(module);
      expect(probeCollision(exportName), `${exportName} collides with itself`).toBe(true);
      expect(resolveIconModuleName(exportName), `${exportName} resolves to its module`).toBe(module);
    }
    for (const alias of ["LucideX", "XIcon", "CopyIcon", "CurlyBraces", "Trash2Icon", "CheckCircle"]) {
      expect(probeCollision(alias), `${alias} collides through its component`).toBe(true);
    }
    // A name lucide does not export is not a collision: the build's chained
    // guard is what refuses those, and this seam must stay out of its way.
    expect(probeCollision("NotARealIconName"), "an unknown name is not a collision").toBe(false);
    expect(probeCollision("Camera"), "an unshipped lucide glyph is not a collision").toBe(false);
    // ICON_EXPECT normalises through the same resolution, so XIcon means X.
    expect(resolveIconModuleName("XIcon")).toBe("x");
    expect(resolveIconModuleName("Camera")).toBe("camera");
  });

  it("fails the build when a rendered icon stops shipping", async () => {
    // MUT:hk-error-landing-icon-presence — the other half of the same guard: an
    // icon the page renders but the bundle no longer carries leaves an empty
    // glyph box on the card, which no other test would notice because the
    // component shell still renders. The probe requires one icon the build
    // does not ship, and the build must refuse naming it.
    const run = spawnSync(process.execPath, [BUILDER_PATH, "--json"], {
      cwd: VUE_DIR,
      encoding: "utf8",
      env: { ...process.env, HIKARI_ERROR_LANDING_ICON_EXPECT: "Camera" },
    });
    expect(run.status, "a required-but-absent icon fails the build").not.toBe(0);
    expect(run.stderr ?? "").toMatch(/stopped shipping lucide icons/);
    expect(run.stderr ?? "").toMatch(/camera/);
  }, 240_000);

  it("emits the same bytes for a CRLF shell checkout as for an LF one", async () => {
    // MUT:hk-error-landing-crlf-guard — the artifact is compared byte-for-byte
    // with a fresh rebuild, so a machine-dependent newline style reddens the
    // drift test on somebody else's checkout with no local signal (the #1959
    // artifact carried 16 CR bytes in its shell for exactly that reason). This
    // pin builds with the shell reloaded as CRLF and requires the LF build's
    // own bytes: the pre-parse normalization is what makes them equal.
    const lf = await getBuild();
    // The plain build proves the seam is OFF by default: a seam that fired in
    // every build would corrupt the shipped artifact, and the byte comparison
    // below cannot see it because both sides would carry the same text.
    // The observation is the DELIVERED artifact, never a module counter: the
    // plain build must carry no seam marker at all, or a seam that fired in
    // every build would corrupt the shipped page behind a green comparison.
    expect(stampedCrlfCount(lf.html), "the seam is inert without its switch").toBe(0);
    expect(lf.normalizedCrlf, "no CRLF reaches the normalizer without the switch").toBe(0);
    expect(lf.html, "no seam marker in the shipped artifact").not.toMatch(/hk-crlf-probe/);
    const run = spawnSync(process.execPath, [BUILDER_PATH, "--json"], {
      cwd: VUE_DIR,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
      env: { ...process.env, HIKARI_ERROR_LANDING_SHELL_CRLF: "1" },
    });
    expect(run.status, "the CRLF-shell build must succeed").toBe(0);
    const crlf = JSON.parse(run.stdout) as BuildResult;
    // Reachability read out of the delivered bytes: the seam stamps how many
    // CRLF pairs it injected, so a seam that stops delivering a rewrite cannot
    // keep reporting one — counting and delivering are the same value.
    const marked = stampedCrlfCount(crlf.html);
    // MUT:hk-error-landing-crlf-observed — the two halves must AGREE. The seam
    // reports what it stamped into the payload it delivered; the pre-parse
    // normalizer independently reports what actually reached it. A seam that
    // stamps a count it did not deliver, or a constant, or a reader that
    // returns any marker value, makes the two disagree here.
    expect(marked, "the seam actually delivered CRLF pairs").toBeGreaterThan(0);
    expect(marked, "the seam's count matches what the normalizer saw").toBe(crlf.normalizedCrlf);
    expect(crlf.normalizedCrlf, "CRLF really reached the normalizer").toBeGreaterThan(0);
    // The expected number is the SHELL's own newline count, not a literal: a
    // hardcoded 22 would keep passing if the shell gained or lost a line, and
    // would also make a seam that stamps a constant indistinguishable from one
    // that measures.
    const shellNewlines = (readFileSync(resolve(ENTRY_DIR, "index.html"), "utf8").match(/\n/g) ?? []).length;
    expect(shellNewlines, "the shell has newlines to rewrite").toBeGreaterThan(0);
    expect(marked, "the delivered count is the shell's real CRLF count").toBe(shellNewlines);
    // MUT:hk-error-landing-crlf-observed (count-tracks-input half) — pad the
    // shell by a number the test picks, and require the reported count to
    // FOLLOW it. A seam that stamps a constant, or a reader that answers any
    // marker with a fixed value, cannot track a number it cannot see.
    const padded = spawnSync(process.execPath, [BUILDER_PATH, "--json"], {
      cwd: VUE_DIR,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
      env: {
        ...process.env,
        HIKARI_ERROR_LANDING_SHELL_CRLF: "1",
        HIKARI_ERROR_LANDING_SHELL_PAD: "7",
      },
    });
    expect(padded.status, "the padded probe build succeeds").toBe(0);
    const paddedBuild = JSON.parse(padded.stdout) as BuildResult;
    expect(stampedCrlfCount(paddedBuild.html), "the marker tracks the added lines").toBe(shellNewlines + 7);
    expect(paddedBuild.normalizedCrlf, "the normalizer tracks them too").toBe(shellNewlines + 7);
    expect(paddedBuild.html.replace(/<!--hk-crlf-probe:\d+-->/, ""), "padding changes only the newlines").toHaveLength(lf.html.length + 7);
    expect(crlf.html, "the seam marker names its own count").toMatch(/<!--hk-crlf-probe:\d+-->/);
    // MUT:hk-error-landing-crlf-independent — the JSON FIELDS are asserted
    // directly, not just read back out of the html: a build that hardcodes
    // either field (0, or the other field's value) would otherwise pass while
    // the artifact said something else. And the normalizer's number must be one
    // the seam could not have handed it: a seam that stamps 99 while delivering
    // 22 splits the pair here, which is the whole point of taking the two
    // readings from different plugins.
    expect(crlf.stampedCrlf, "the stamped field matches the marker").toBe(marked);
    expect(crlf.normalizedCrlf, "the normalized field matches the marker").toBe(marked);
    expect(crlf.stampedCrlf, "the plain fields are not hardcoded away").toBe(shellNewlines);
    expect(paddedBuild.stampedCrlf, "the stamped field follows the padding").toBe(shellNewlines + 7);
    expect(paddedBuild.normalizedCrlf, "the normalized field follows the padding too").toBe(shellNewlines + 7);
    expect((crlf.html.match(/\r\n/g) ?? []).length, "the delivered artifact carries no CRLF of its own").toBe(0);
    // MUT:hk-error-landing-crlf-normalizer-independent — the reading that really
    // matters: make the seam STAMP a number it did not deliver (99 while shipping
    // 22 pairs). A normalizer that consults the marker repeats 99 and agrees with
    // the lie; one whose number comes from performing the rewrite reports 22.
    // The marker is still present in that plugin's input — this pins the
    // mechanism, not a strip that does not happen.
    const lied = spawnSync(process.execPath, [BUILDER_PATH, "--json"], {
      cwd: VUE_DIR,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
      env: {
        ...process.env,
        HIKARI_ERROR_LANDING_SHELL_CRLF: "1",
        HIKARI_ERROR_LANDING_SHELL_LIE: "99",
      },
    });
    expect(lied.status, "the lying-seam build succeeds").toBe(0);
    const liedBuild = JSON.parse(lied.stdout) as BuildResult;
    expect(liedBuild.stampedCrlf, "the seam stamped its lie").toBe(99);
    expect(liedBuild.normalizedCrlf, "the normalizer counted what it rewrote, not the stamp").toBe(shellNewlines);
    expect(liedBuild.normalizedCrlf, "the two readings disagree when the stamp lies").not.toBe(liedBuild.stampedCrlf);
    // MUT:hk-error-landing-crlf-fields — the other two payload keys are
    // load-bearing facts, not decoration: the delivered html must never carry a
    // CR byte (that is what the pre-parse normalization buys, and the reason the
    // field above is named for the stamp), and the artifact identity must be the
    // sha of the marker-stripped html. Both are computed here from the plain
    // build rather than hardcoded, so a field that stops tracking the artifact
    // disagrees with a value the test derived itself.
    expect(crlf.crBytes, "the CRLF-shell build delivers no CR bytes").toBe(0);
    expect(lf.crBytes, "the plain build delivers no CR bytes").toBe(0);
    expect((crlf.html.match(/\r/g) ?? []).length, "the delivered bytes agree: no CR").toBe(crlf.crBytes);
    const plainSha = createHash("sha256").update(lf.html, "utf8").digest("hex").slice(0, 16);
    expect(crlf.stripSha, "the seam build's stripSha is the LF build's artifact identity").toBe(plainSha);
    expect(lf.stripSha, "the plain build reports its own artifact identity").toBe(plainSha);
    // MUT:hk-error-landing-lie-inert — the lie seam is INERT without the CRLF
    // switch, exactly like PAD: it may not stamp, count, or move a byte on its
    // own. Without this case a LIE that stamped unconditionally stayed green,
    // because the only build that exercised it also had the switch on.
    const lieAlone = spawnSync(process.execPath, [BUILDER_PATH, "--json"], {
      cwd: VUE_DIR,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
      env: { ...process.env, HIKARI_ERROR_LANDING_SHELL_LIE: "99" },
    });
    expect(lieAlone.status, "the LIE-alone build succeeds").toBe(0);
    const lieAloneBuild = JSON.parse(lieAlone.stdout) as BuildResult;
    expect(lieAloneBuild.stampedCrlf, "no stamp without the switch").toBe(0);
    expect(lieAloneBuild.normalizedCrlf, "nothing rewritten without the switch").toBe(0);
    expect(lieAloneBuild.crBytes, "no CR bytes without the switch").toBe(0);
    expect(lieAloneBuild.html, "no seam marker without the switch").not.toMatch(/hk-crlf-probe/);
    expect(lieAloneBuild.html, "the LIE-alone build is byte-identical to the plain build").toBe(lf.html);
    // MUT:hk-error-landing-pad-inert — same shape for PAD alone: it is inert
    // without the CRLF switch too, and
    // the only PAD case so far was CRLF+PAD=7 — which cannot see a PAD that
    // stamped or rewrote on its own.
    const padAlone = spawnSync(process.execPath, [BUILDER_PATH, "--json"], {
      cwd: VUE_DIR,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
      env: { ...process.env, HIKARI_ERROR_LANDING_SHELL_PAD: "7" },
    });
    expect(padAlone.status, "the PAD-alone build succeeds").toBe(0);
    const padAloneBuild = JSON.parse(padAlone.stdout) as BuildResult;
    expect(padAloneBuild.stampedCrlf, "no stamp without the switch").toBe(0);
    expect(padAloneBuild.normalizedCrlf, "nothing rewritten without the switch").toBe(0);
    expect(padAloneBuild.html, "the PAD-alone build is byte-identical to the plain build").toBe(lf.html);
    // Normalization must make the delivered page identical to the LF build once
    // the seam's own marker is removed: that is what the pre-parse plugin is
    // for, and the marker belongs to the seam, not to the page.
    const stripped = crlf.html.replace(/<!--hk-crlf-probe:\d+-->/, "");
    expect(stripped, "the CRLF shell normalizes to the LF build byte for byte").toBe(lf.html);
    expect(Buffer.byteLength(stripped, "utf8")).toBe(Buffer.byteLength(lf.html, "utf8"));
  }, 240_000);
});

describe("standalone boot logic (the behavior the artifact ships)", () => {
  it("raises the family takeover from a valid island — status chip, code chip, details, copy action", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const island = plantIsland(
      serializeServerErrorLanding({
        status: 502,
        code: "identity_provider_unreachable",
        message: "identity provider unreachable",
        raw: { error: "identity provider unreachable" },
      }),
    );
    await bootErrorLandingPage(document);
    await nextTick();
    await nextTick();

    // The takeover mounted on the document body — the family overlay, not
    // a page-local imitation.
    const takeover = document.querySelector<HTMLElement>("[data-hikari-error-reporting]");
    expect(takeover).not.toBeNull();
    // MUT:hk-error-landing-standalone-reader — the status chip is the
    // island having been READ AND PARSED through the family reader; an
    // entry that stops calling readServerErrorLanding never reaches this
    // card shape (the neutral card has no chips), so this assertion is
    // the one that goes red.
    expect(takeover!.querySelector(".hk-error-landing__status")?.textContent).toBe("HTTP 502");
    expect(takeover!.querySelector(".hk-error-landing__code")?.textContent).toBe(
      "identity_provider_unreachable",
    );
    // The raw-details pane carries the server's payload.
    expect(takeover!.querySelector(".hk-error-landing__details")).not.toBeNull();
    // Actions: copy + home + retry, the family takeover's set.
    const actions = [...takeover!.querySelectorAll(".hk-error-landing__actions button")].map(
      (el) => el.textContent?.trim(),
    );
    expect(actions.some((text) => text?.includes("Back to home"))).toBe(true);
    expect(actions.some((text) => text?.includes("Retry"))).toBe(true);
    expect(actions.some((text) => text?.includes("Copy error details"))).toBe(true);
    // The island is consumed: a re-read (HMR, second install) sees nothing.
    expect(document.getElementById(SERVER_ERROR_LANDING_ID)).toBeNull();
  });

  it("renders the neutral family card when the island is missing — no chips, never blank", async () => {
    await bootErrorLandingPage(document);
    await nextTick();
    await nextTick();

    const host = document.querySelector<HTMLElement>(".hk-error-reporting-overlay");
    expect(host).not.toBeNull();
    const card = host!.querySelector(".hk-error-landing__card");
    expect(card).not.toBeNull();
    // Neutral: no status chip, no code chip — there is no server verdict
    // to show — but the family card shape with generic copy and actions.
    expect(host!.querySelector(".hk-error-landing__status")).toBeNull();
    expect(host!.querySelector(".hk-error-landing__code")).toBeNull();
    expect(host!.querySelector(".hk-error-landing__title")?.textContent).toBe(
      "Something went wrong",
    );
    const actions = [...host!.querySelectorAll(".hk-error-landing__actions button")].map(
      (el) => el.textContent?.trim(),
    );
    expect(actions).toHaveLength(2);
    expect(actions.some((text) => text?.includes("Back to home"))).toBe(true);
    expect(actions.some((text) => text?.includes("Retry"))).toBe(true);
  });

  it("renders the neutral family card when the island is malformed — still never blank", async () => {
    plantIsland("{not json");
    await bootErrorLandingPage(document);
    await nextTick();
    await nextTick();

    const host = document.querySelector<HTMLElement>(".hk-error-reporting-overlay");
    expect(host).not.toBeNull();
    expect(host!.querySelector(".hk-error-landing__card")).not.toBeNull();
    expect(host!.querySelector(".hk-error-landing__title")?.textContent).toBe(
      "Something went wrong",
    );
    expect(host!.querySelector(".hk-error-landing__status")).toBeNull();
    // The unusable island is consumed, not retried on every boot.
    expect(document.getElementById(SERVER_ERROR_LANDING_ID)).toBeNull();
  });

  it("rejects a future island version like the family reader does", async () => {
    plantIsland('{"v":2,"status":502,"message":"x"}');
    expect(parseServerErrorLanding('{"v":2,"status":502,"message":"x"}')).toBeNull();
    await bootErrorLandingPage(document);
    await nextTick();
    await nextTick();
    const host = document.querySelector<HTMLElement>(".hk-error-reporting-overlay");
    expect(host).not.toBeNull();
    expect(host!.querySelector(".hk-error-landing__status")).toBeNull();
  });

  it("resolves the card language from navigator.language alone", async () => {
    const jaRetry = localeString("ja", "components.json", "hikari::errorBoundary.retry");
    expect(jaRetry).toBeTruthy();
    const original = Object.getOwnPropertyDescriptor(Navigator.prototype, "language");
    Object.defineProperty(Navigator.prototype, "language", { value: "ja-JP", configurable: true });
    try {
      await bootErrorLandingPage(document);
      await nextTick();
      await nextTick();
      const host = document.querySelector<HTMLElement>(".hk-error-reporting-overlay");
      expect(host).not.toBeNull();
      const buttons = [...host!.querySelectorAll(".hk-error-landing__actions button")].map(
        (el) => el.textContent?.trim(),
      );
      expect(buttons.some((text) => text?.includes(jaRetry))).toBe(true);
      expect(document.documentElement.lang).toBe("ja");
    } finally {
      if (original) Object.defineProperty(Navigator.prototype, "language", original);
    }
  });
});

describe("the check script itself is wired and honest", () => {
  // R8: the check script was the one defense with NO regression guard —
  // gutting it left the whole suite green. These two drive the REAL script
  // as a child process and assert its exit codes, so a broken or gutted
  // check reddens here instead of only in the release lane.
  // (MUT:check-script-gutted — the child-process tests at the end of this
  // file redden when the check itself is gutted.)
  const committedArtifact = () => readFileSync(ARTIFACT_PATH, "utf8");

  it("exits 0 when the committed artifact agrees with the tree's version", () => {
    const run = spawnSync(process.execPath, [CHECK_SCRIPT], {
      cwd: VUE_DIR,
      encoding: "utf8",
    });
    expect(
      run.status,
      `the check must pass on a consistent tree (stderr: ${run.stderr})`,
    ).toBe(0);
  });

  it("exits 1 and names the fix when the artifact lags the tree's version", () => {
    const committed = committedArtifact();
    const drifted = committed.replace(
      /content="v1 [^"]+"/,
      'content="v1 0.0.1-drifted"',
    );
    // The message rides expect(), which vitest accepts and DELIVERS on
    // failure; toBe takes exactly one argument, so the chai-shaped form
    // silently dropped it (MUT:error-landing-message).
    expect(drifted, "the drift edit must change the bytes").not.toBe(committed);
    try {
      writeFileSync(ARTIFACT_PATH, drifted);
      const run = spawnSync(process.execPath, [CHECK_SCRIPT], {
        cwd: VUE_DIR,
        encoding: "utf8",
      });
      expect(run.status, "a lagging artifact must fail the check").toBe(1);
      expect(run.stdout + run.stderr).toContain("gen:error-landing");
    } finally {
      // Restore regardless of outcome: a corrupted committed artifact must
      // never outlive this test (parallel shards read the same file).
      // (MUT:revision-three-way — R9 probe ② reddened the exit-1 test under a
      // gutted comparison, proving this restore-and-assert pair has teeth.)
      writeFileSync(ARTIFACT_PATH, committed);
    }
    // Same mutation, second slot: the restore-guard message CATCHES a stale
    // artifact only if expect() carries it too (MUT:error-landing-restore-message).
    expect(committedArtifact(), "the artifact is restored").toBe(committed);
  });
});
