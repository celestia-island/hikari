#!/usr/bin/env node
// AI-generated: developed with the DeepSeek Harness agent (model
// DeepSeek-V4.1-Flash) directed and reviewed by langyo — SySL-1.0 §2.3
// disclosure.
//
// Build the standalone error landing page:
//
//   src/errorLandingStandalone/{index.html,main.ts,boot.tsx}
//     ->  src/errorLandingStandalone/error-landing.html   (committed)
//
// WHY A COMMITTED ARTIFACT. This page exists for servers that have no SPA
// shell to serve (the error-landing wave brief, SPEC2 §4 B1): plana's
// `ErrorLanding::standalone()` vendors the committed file verbatim and
// hosts serve it raw, the way `res/*.js` reaches sibling repos today. A
// gitignored output would be a missing asset on any checkout that did not
// run node first, and the vendored copy would silently drift from its
// generator. The file is therefore committed, and the drift test
// `src/errorReporting/errorLandingStandalone.test.ts` re-runs THIS module
// in memory and fails when the committed bytes no longer match — a stale
// artifact is red, and so is a hand edit of the artifact.
//
// USAGE (from packages/vue):
//
//   pnpm run gen:error-landing
//
// SOURCING RULE. This driver is TypeScript, like every other script in the
// tree (AGENTS `工具脚本`): Node 24 strips the types at load time, and a
// `.ts` driver is its own declaration — the retired `build-error-landing.d.mts`
// existed only because vue-tsc could not read a `.mjs` source. Its importers
// name it with the `.ts` extension (`allowImportingTsExtensions`), the shape
// every converted driver in this folder is loaded through; every import below
// is a package or a node builtin, which type stripping resolves as-is.
//
// Determinism contract: same tree, same bytes. The provenance marker's
// sha comes from the environment (`HIKARI_ERROR_LANDING_SHA8`, full hashes
// are trimmed to 8 characters) and defaults to the `<dev>` placeholder —
// the committed artifact always carries the placeholder so the byte
// comparison never depends on HEAD. A release lane may stamp a real sha
// by exporting the variable before regenerating.
//
// What the build reuses instead of copying: the island reader
// (`src/errorReporting/serverLanding.ts`), the takeover
// (`src/errorReporting/HkErrorReportingOverlay.tsx`), the family card
// (`src/components/HkErrorLanding.tsx`) and the i18n context — the drift
// test pins all three files to the recorded module graph, so swapping any
// of them for a copy is red.
//
// The i18n context normally eager-imports EVERY locale JSON (592 KB). This
// page needs only the copy its bundled components actually read (the
// errors / errorBoundary / toast / jsonTree / clipboard namespaces, 28
// keys), so a transform narrows `import.meta.glob` in context.ts to that
// subset at build time — the module's own merge/fallback logic is untouched
// and runs on the narrowed table. Loud guards protect the narrowing in both
// directions, because a silent miss would render English copy on every
// non-English locale and an over-wide list ships copy nothing reads: (1) if
// the glob call moves or changes shape, the transform throws instead of
// shipping an empty table; (2) after the build, every `hikari::<ns>.`
// literal found in the bundled sources must belong to LOCALE_KEY_PREFIXES,
// AND every prefix in that list must be read by a bundled source — a new
// namespace, or a dead prefix, fails the build naming it.
//
// The standalone icon subset: the page renders fixed glyphs, so a transform
// narrows src/composables/iconRegistry.ts's ~100-icon dynamic REGISTRY map
// (52 KB raw / 7.1 KiB gzip in the bundle) to the two functional aliases
// and the Info fallback; an after-build pass checks the shipped lucide icon
// modules against the expected set in BOTH directions — an icon the page no
// longer ships and an icon it ships but does not render both fail the build.
//
// Test-only seams (absent in every real run; each is a red-proof channel for
// one guard, so the guards are pinned instead of trusted):
//   HIKARI_ERROR_LANDING_NS_PROBE      inject a virtual module (namespace)
//   HIKARI_ERROR_LANDING_PREFIX_PROBE  list an extra, unread locale prefix
//   HIKARI_ERROR_LANDING_CONTEXT_PROBE a literal read added to context.ts
//   HIKARI_ERROR_LANDING_ICON_PROBE    ship an extra icon through the subset
//   HIKARI_ERROR_LANDING_ICON_EXPECT   expect an icon that is not shipped
//   HIKARI_ERROR_LANDING_SHELL_CRLF    load the shell with CRLF newlines
//   HIKARI_ERROR_LANDING_SHELL_PAD     append N blank lines before the CRLF rewrite
//   HIKARI_ERROR_LANDING_SHELL_LIE     stamp a CRLF count the seam did not deliver
//
// Determinism also covers line endings: the shell HTML's newlines are
// normalized to LF by one pre-parse plugin, and that plugin is the only layer
// doing it (the CRLF test pins its reach), because a Windows checkout
// materializes index.html as CRLF and the committed artifact would then
// differ from an LF build byte-for-byte.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";

import vue from "@vitejs/plugin-vue";
import vueJsx from "@vitejs/plugin-vue-jsx";
import * as lucideIcons from "lucide-vue-next";
import ts from "typescript";
import { build } from "vite";
// Rolldown's own bundle shapes, re-exported by vite — the inliner reads them
// by name. Type-only imports are erased at load, so no runtime path changes.
import type { Plugin, Rolldown } from "vite";

const HERE = dirname(fileURLToPath(import.meta.url));
/** packages/vue */
const VUE_DIR = resolve(HERE, "..");
const ENTRY_DIR = resolve(VUE_DIR, "src/errorLandingStandalone");
const SHELL_HTML = resolve(ENTRY_DIR, "index.html");
const OUTPUT_PATH = resolve(ENTRY_DIR, "error-landing.html");
const CONTEXT_TS = resolve(VUE_DIR, "src/i18n/context.ts");
const LOCALES_DIR = resolve(VUE_DIR, "src/i18n/locales");

/**
 * A module id in the builder's one comparison form: the query stripped and
 * the separators NATIVE (what `resolve` produces for the constants above).
 * Vite hands `transform`/`resolveId` POSIX-style ids on every platform
 * (`D:/…/context.ts` on Windows), while `resolve` yields backslashes there —
 * a bare equality never matched on Windows, so every id-keyed transform
 * silently stood down: the locale-subset and icon-subset rewrites did nothing
 * (the full 592 KB catalog shipped and the namespace guard refused the build)
 * and the recorded import edges never equalled the test's `resolve`-built
 * expectations. `normalize` is a no-op on POSIX, so the Linux/CI bytes and
 * every existing comparison are untouched (found while stamping 0.55.649 on
 * a Windows checkout, 2026-12-30).
 */
const moduleKey = (id: string): string => normalize(id.split("?")[0]!);

// The artifact must be byte-identical no matter who invokes the builder —
// and the drift test invokes it from vitest workers, whose NODE_ENV=test
// leaks into the child and makes the jsx/vue plugins emit dev-mode code
// (different bytes for the same tree). The artifact generator is a
// production build by definition; pin the environment before vite loads.
process.env.NODE_ENV = "production";

/** The committed artifact (the vendoring source for hosts). */
export const ERROR_LANDING_OUTPUT: string = OUTPUT_PATH;

/** Island contract version carried by the provenance marker. Kept in step
 *  with `SERVER_ERROR_LANDING_VERSION` (serverLanding.ts) by a drift-test
 *  assertion that pins both to 1. */
const ISLAND_CONTRACT_VERSION = 1;

/** Placeholder written into the committed artifact's provenance marker. */
export const DEV_SHA_PLACEHOLDER = "<dev>";

/**
 * The i18n namespaces the page's bundled components read. The build
 * cross-checks this list BOTH ways against the `hikari::<ns>.` literals
 * found in the bundled sources: a namespace that is read but not listed
 * fails the build (it would fall back to English on every non-English
 * locale), and a prefix that is listed but read by nothing fails it too (an
 * over-wide subset ships copy the page never uses — the regression #1959
 * introduced by listing every catalog namespace: 93 of them, 88 read by no
 * bundled source).
 *
 * The subset is NAMESPACE-LEVEL: every catalog key of a listed namespace
 * ships, so a new key inside an allowed namespace cannot silently miss the
 * table, and a namespace whose key is built dynamically must be listed whole
 * as well. The five namespaces ship 28 keys across the 11 locales; 26 of
 * those keys are read statically by the retained closure —
 * `hikari::errorBoundary.title` has no reader, and
 * `hikari::clipboard.clickToCopy` is read only by HkCodeHighlight / HkTable /
 * HkCopyBadge, none of which this page bundles.
 */
const MEASURED_LOCALE_KEY_PREFIXES: readonly string[] = [
  "hikari::errors.",
  "hikari::errorBoundary.",
  "hikari::toast.",
  "hikari::jsonTree.",
  "hikari::clipboard.",
];

/**
 * `HIKARI_ERROR_LANDING_PREFIX_PROBE` appends one extra prefix to the list at
 * build time — the red-proof channel for the listed-but-unread guard, which
 * needs a prefix no bundled source reads without editing a tracked file.
 * Absent in every real run.
 */
const PREFIX_PROBE = process.env.HIKARI_ERROR_LANDING_PREFIX_PROBE;

/**
 * The prefixes this build narrows to: the measured five, plus the probe
 * prefix when the test channel sets one. A probe prefix that nothing reads is
 * exactly what the guard below must refuse; it is not added to the measured
 * set, so the ceiling check still judges the same five namespaces.
 */
export const LOCALE_KEY_PREFIXES: readonly string[] = Object.freeze(
  PREFIX_PROBE === undefined
    ? [...MEASURED_LOCALE_KEY_PREFIXES]
    : [...MEASURED_LOCALE_KEY_PREFIXES, PREFIX_PROBE].sort(),
);

/** Namespaces covered by {@link LOCALE_KEY_PREFIXES} (`errors`, `toast`, …). */
const ALLOWED_LOCALE_NAMESPACES = new Set<string>(
  LOCALE_KEY_PREFIXES.map((prefix) => prefix.slice("hikari::".length, -1)),
);

/**
 * Quoted `hikari::<ns>.` literals — the shape every `t("hikari::…")`
 * call has. Applied to STRING-LITERAL text only (see {@link
 * findLocaleNamespaces}), never to raw source: a doc comment that merely
 * quotes an example key must read as nothing.
 */
const LOCALE_NS_RE = /hikari::([A-Za-z0-9_-]+)\./g;

/**
 * Every locale namespace the STRING LITERALS of `code` read
 * (`t("hikari::errors.x")` → `errors`). The literals come from a
 * TypeScript AST walk, so a doc comment quoting an example key
 * (`context.ts` carries one for the flat-key style) reads as nothing —
 * a raw regex over the file would false-positive on exactly that.
 * The parser follows the file's syntax: a `.tsx` / `.jsx` path parses as
 * TSX, so a `t()` in a JSX attribute or child is scanned like any other
 * literal (under the TS parser those subtrees were skipped and the
 * errorBoundary reads in boot.tsx and the overlay went unseen).
 * Pure, so the drift test can drive the same scan the build runs.
 */
export function findLocaleNamespaces(code: string, id = ""): string[] {
  const found = new Set<string>();
  const scriptKind = /\.(tsx|jsx)$/i.test(id) ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const source = ts.createSourceFile("ns-scan.ts", code, ts.ScriptTarget.ES2020, true, scriptKind);
  const visit = (node: ts.Node): void => {
    if (
      ts.isStringLiteral(node) ||
      ts.isNoSubstitutionTemplateLiteral(node)
    ) {
      for (const match of node.text.matchAll(LOCALE_NS_RE)) found.add(match[1]);
    } else if (ts.isTemplateExpression(node)) {
      for (const part of [node.head, ...node.templateSpans.map((span) => span.literal)]) {
        for (const match of part.text.matchAll(LOCALE_NS_RE)) found.add(match[1]);
      }
    }
    node.forEachChild(visit);
  };
  visit(source);
  return [...found];
}

/**
 * Blank out the locale-table entries the subset transform injects into
 * context.ts so the namespace scan does not count them as reads. The table is
 * the page's own copy, not a consumer: counting it would make every listed
 * namespace look read and hide an over-wide list from the guard.
 *
 * The rule is key-shaped, not call-shaped: a string literal counts as injected
 * when it is one of the keys the narrowed table carries, wherever it sits in
 * the file. A read of a SHIPPED key written inside context.ts is therefore
 * blanked too, and only a read of a key outside the injected set survives to
 * red the cross-check — which is precisely the case the guard must catch (a
 * namespace the subset does not carry). A genuine read of a bundled key needs
 * no reporting: it resolves from the table either way.
 */
function stripLocaleTableLiterals(code: string): string {
  const injected = injectedLocaleKeys();
  return code.replace(/(["`])(hikari::[A-Za-z0-9_-]+\.[A-Za-z0-9_.-]*)\1/g, (match, quote: string, key: string) =>
    injected.has(key) ? quote + quote : match,
  );
}

/** Every key the narrowed table carries, computed once per build. */
let injectedLocaleKeyCache: Set<string> | null = null;
function injectedLocaleKeys(): Set<string> {
  if (injectedLocaleKeyCache === null) {
    injectedLocaleKeyCache = new Set<string>();
    for (const module of Object.values(buildLocaleSubset().modules)) {
      for (const key of Object.keys(module.default)) injectedLocaleKeyCache.add(key);
    }
  }
  return injectedLocaleKeyCache;
}

/**
 * CRLF pairs the pre-parse normalizer actually REWROTE this build, counted
 * inside its replace callback — one increment per replacement performed.
 *
 * Independence does NOT rest on removing the seam's marker: the marker IS in
 * this plugin's input (only the stripSha digest and the test strip it, both
 * later), and a normalizer that read it would echo whatever number the seam
 * claimed. What makes the two readings independent is that this one is
 * produced by the rewrite itself — a replacement the callback performs is a
 * CRLF that really was there — so the count cannot be stated without doing it.
 */
let normalizedCrlf = 0;

const ICON_REGISTRY_TS = resolve(VUE_DIR, "src/composables/iconRegistry.ts");

/**
 * Determinism for the HTML shell: Vite's HTML pipeline rewrites index.html
 * and preserves its newline style, so a Windows checkout (core.autocrlf)
 * changes the number of blank lines around <body> even when the finished
 * string would be normalized afterwards. Normalizing the shell BEFORE Vite
 * parses it is therefore the only layer that can: this plugin, pinned by the
 * CRLF test through the seam's reported reach.
 */
function shellLineEndingsPlugin(): Plugin {
  return {
    name: "hk-error-landing-shell-lf",
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        // The observation is this rewrite itself: one increment per replacement
        // the callback actually performs. The number is what this plugin DID to
        // its input — it cannot be produced by reading the seam's marker,
        // which is why a normalizer that merely echoed that marker disagrees with
        // the delivered bytes instead of agreeing with them.
        const source = String(html);
        const rewritten = source.replace(/\r\n/g, () => {
          normalizedCrlf += 1;
          return "\n";
        });
        return rewritten.replace(/\r/g, "\n");
      },
    },
  };
}

/**
 * The marker the CRLF seam stamps into the shell it delivers. It is the
 * observation point: the drift test reads it out of the ARTIFACT, so a seam
 * that stops delivering a rewrite cannot keep reporting one (the defect a
 * module-level counter could not see, because counting and delivering could
 * be separated). It never appears without HIKARI_ERROR_LANDING_SHELL_CRLF=1.
 */
const CRLF_PROBE_MARKER_RE = /<!--hk-crlf-probe:(\d+)-->/;

/**
 * CRLF pairs the seam STAMPED into the shell input, read back from the marker
 * in the finished artifact (0 when the seam did not run). The artifact itself
 * carries no CR bytes: the normalizer rewrites them before Vite parses.
 */
export function stampedCrlfCount(html: string): number {
  return Number(CRLF_PROBE_MARKER_RE.exec(html)?.[1] ?? 0);
}

/**
 * Stamp `payload` with how many CRLF pairs IT carries and return the stamped
 * string. The count is computed from the very value returned, so the marker
 * cannot describe a payload other than its own; the pre-parse normalizer then
 * independently reports how many pairs actually reached it, and the drift test
 * requires the two to be equal. Neither half alone is trusted.
 */
function markCrlfPayload(payload: string): string {
  const actual = (payload.match(/\r\n/g) ?? []).length;
  // HIKARI_ERROR_LANDING_SHELL_LIE makes the seam STAMP a number it did not
  // deliver. It exists so the test can prove the normalizer's reading is
  // independent: echoing the marker would repeat the lie, counting would not.
  const lie = Number(process.env.HIKARI_ERROR_LANDING_SHELL_LIE ?? "0");
  const pairs = lie > 0 ? lie : actual;
  return `<!--hk-crlf-probe:` + pairs + `-->` + payload;
}

function crlfShellProbePlugin(): Plugin {
  return {
    name: "hk-error-landing-shell-crlf-probe",
    enforce: "pre",
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        if (process.env.HIKARI_ERROR_LANDING_SHELL_CRLF !== "1") return html;
        // HIKARI_ERROR_LANDING_SHELL_PAD appends blank lines before the rewrite,
        // so a test can require the reported count to TRACK a number it did not
        // know in advance. A constant marker cannot follow it.
        const pad = Number(process.env.HIKARI_ERROR_LANDING_SHELL_PAD ?? "0");
        const shell = pad > 0 ? html.replace(/\r\n?/g, "\n") + "\n".repeat(pad) : html;
        return markCrlfPayload(shell.replace(/\r\n?/g, "\n").replace(/\n/g, "\r\n"));
      },
    },
  };
}

/**
 * The lucide icons the standalone page's graph references DIRECTLY
 * (HkErrorLanding, HkToast, HkJsonTree) plus the icons HkIcon's two
 * functional aliases resolve (close → X, back → ChevronLeft). The page
 * never passes a dynamic `icon` / `suffix` name to a button, so every
 * other entry of iconRegistry.ts's REGISTRY map is dead weight on this
 * page. Any icon module outside this set in the chunk fails the build, so
 * the subset cannot silently widen or let the registry back in.
 */
const MEASURED_BUNDLED_ICONS = new Set<string>([
  "braces",
  "chevron-left",
  "chevron-right",
  "circle-check-big",
  "circle-x",
  "copy",
  "info",
  "key-round",
  "pencil",
  "plus",
  "trash-2",
  "triangle-alert",
  "x",
]);

const ICON_PROBE = process.env.HIKARI_ERROR_LANDING_ICON_PROBE;
const ICON_EXPECT = process.env.HIKARI_ERROR_LANDING_ICON_EXPECT;

/**
 * The two red-proof channels for the symmetric after-build icon check, both
 * absent in every real run: HIKARI_ERROR_LANDING_ICON_PROBE=Camera pushes one
 * extra icon through the narrowed registry (it reaches the REGISTRY map, and so
 * the bundle, where the shipped-set check must refuse it), while
 * HIKARI_ERROR_LANDING_ICON_EXPECT=<icon> requires one icon the build does not
 * ship (where the presence check must refuse the absence).
 */
const REGISTRY_ICON_NAMES: readonly string[] = [
  "ChevronLeft",
  "Info",
  "X",
];

/**
 * `ChevronLeft` → `chevron-left`: the lucide MODULE name for an export.
 * Letter→digit boundaries count too — lucide writes `Trash2` as `trash-2`,
 * and a mapping that only split camelCase would claim `trash2`, miss the
 * shipped entry and let a probe naming it through.
 */
export function iconModuleName(exportName: string): string {
  return exportName
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1-$2")
    .replace(/([a-zA-Z])(\d)/g, "$1-$2")
    .toLowerCase();
}

/** `trash-2` → `Trash2`: the inverse, for reading the shipped set back. */
export function iconExportName(moduleName: string): string {
  return moduleName
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

/** The icons this page ships, as lucide MODULE names, sorted. */
export const SHIPPED_ICON_MODULES: readonly string[] = Object.freeze([...MEASURED_BUNDLED_ICONS].sort());

/**
 * The lucide namespace read by export NAME. The package's declaration lists
 * its exports and carries no string index, while every lookup here is by a
 * runtime name (a probe, a resolved module) — so the read goes through a
 * record view of the same namespace object. An unknown name reads `undefined`.
 */
function lucideExport(name: string): unknown {
  return (lucideIcons as Record<string, unknown>)[name];
}

/**
 * The shipped components themselves, resolved through lucide's REAL export
 * table. Spelling is not the contract: lucide exports one component under
 * many names (`X`, `LucideX`, `XIcon`; `Braces`, `CurlyBraces`; `Trash2`,
 * `Trash2Icon`), and a refusal that compares strings catches only the
 * spellings somebody remembered to list. Two names collide when they resolve
 * to the SAME object.
 */
const SHIPPED_ICON_COMPONENTS = new Set<unknown>(
  SHIPPED_ICON_MODULES.map((module) => lucideExport(iconExportName(module))).filter(
    (component) => component !== undefined,
  ),
);

/**
 * True when `name` is a lucide export that IS one of the shipped components.
 * A name lucide does not export is never a collision (the build's own
 * chained guard is what refuses it), and an alias of a shipped component
 * always is.
 */
export function probeCollision(name: string): boolean {
  const component = lucideExport(name);
  return component !== undefined && SHIPPED_ICON_COMPONENTS.has(component);
}

/**
 * `Trash2` / `Trash2Icon` / `trash-2` → `trash-2`: the shipped MODULE name when
 * the name resolves to a shipped component, else the plain module spelling.
 * Both seams normalise through this, so `ICON_EXPECT=XIcon` means `X`.
 */
export function resolveIconModuleName(name: string): string {
  const component = lucideExport(name);
  if (component !== undefined) {
    for (const module of SHIPPED_ICON_MODULES) {
      if (lucideExport(iconExportName(module)) === component) return module;
    }
  }
  return iconModuleName(name);
}

/**
 * The lucide `dist/esm/icons` directory the after-build scan matches. A probe
 * may only name a component that has a file HERE: the after-build check reads
 * icon MODULE paths, so a lucide export that is not an icon (`Icon`,
 * `createLucideIcon`) would slip past it and produce the third outcome —
 * rc=0 with different bytes and every guard green.
 */
const LUCIDE_ICONS_DIR = resolve(
  dirname(createRequire(import.meta.url).resolve("lucide-vue-next/package.json")),
  "dist/esm/icons",
);

/**
 * True when `name` is a lucide export backed by a file in the icons directory
 * — i.e. a glyph the after-build scan can actually see. Names lucide does not
 * export, and exports that are machinery rather than glyphs, are both false.
 */
export function isIconModule(name: string): boolean {
  if (lucideExport(name) === undefined) return false;
  return existsSync(resolve(LUCIDE_ICONS_DIR, `${iconModuleName(name)}.js`));
}

// The probe must be unable to do anything but red the build or leave the
// artifact untouched. A name that RESOLVES to a component the page already
// ships would rewrite the registry literals into a different (but still
// allowed) bundle — a third outcome that would let a broken seam pass for a
// working one, so it is refused here at module scope, before any build runs.
// The test is resolution, not spelling: every alias lucide exports for a
// shipped component collides, whether or not its letters look like the
// module name. This check runs FIRST so an alias reports the collision it
// is; the icon-module proof below then covers everything that is not a
// shipped component, including lucide exports that are not glyphs at all.

if (ICON_PROBE !== undefined && probeCollision(ICON_PROBE)) {
  throw new Error(
    "error-landing test seam: HIKARI_ERROR_LANDING_ICON_PROBE=" +
      ICON_PROBE +
      " resolves to an icon the page already ships — the probe may only name a " +
      "component the shipped set does NOT render (which must red) or stay unset",
  );
}

if (ICON_PROBE !== undefined && !isIconModule(ICON_PROBE)) {
  throw new Error(
    "error-landing test seam: HIKARI_ERROR_LANDING_ICON_PROBE=" +
      ICON_PROBE +
      " names a lucide export that is not an icon module — the probe must name a " +
      "glyph, so that either the shipped-set refusal or the after-build icon scan " +
      "judges it; anything else would ship different bytes with every guard green",
  );
}
const PROBED_REGISTRY_ICONS: readonly string[] =
  ICON_PROBE === undefined ? REGISTRY_ICON_NAMES : [...REGISTRY_ICON_NAMES, ICON_PROBE].sort();

/** The icons the page must ship — the measured set plus any expected probe. */
if (ICON_EXPECT !== undefined && !isIconModule(ICON_EXPECT) && !MEASURED_BUNDLED_ICONS.has(resolveIconModuleName(ICON_EXPECT))) {
  throw new Error(
    "error-landing test seam: HIKARI_ERROR_LANDING_ICON_EXPECT=" +
      ICON_EXPECT +
      " names a lucide export that is not an icon module — an expectation must name " +
      "a glyph, or it could be silently satisfied by something that is not one",
  );
}

const REQUIRED_BUNDLED_ICONS = new Set<string>(
  ICON_EXPECT === undefined
    ? [...MEASURED_BUNDLED_ICONS]
    : [...MEASURED_BUNDLED_ICONS, resolveIconModuleName(ICON_EXPECT)],
);

/**
 * The icons the page may ship. Deliberately NOT widened by the probe: the
 * probe's whole purpose is to put an icon in the bundle that this set does not
 * allow, which is the shape of a component that started resolving a glyph by
 * dynamic name.
 */
const ALLOWED_BUNDLED_ICONS = new Set<string>(MEASURED_BUNDLED_ICONS);

/**
 * Narrow iconRegistry.ts's dynamic lucide map for this page. The module's
 * functional-icon logic (material packs, sanitizer, close/back aliases) is
 * untouched — only the `lucide-vue-next` import list and the REGISTRY map
 * that holds ~100 icons for runtime `byName` lookups are swapped for the
 * three names this page can resolve. A shape change throws instead of
 * quietly shipping the whole registry again.
 */
function iconRegistrySubsetPlugin(): Plugin {
  const IMPORT_RE = /^import \{[^\n]*\} from "lucide-vue-next";$/m;
  const REGISTRY_RE = /^const REGISTRY: Record<string, Component> = \{[\s\S]*?^\};$/m;
  return {
    name: "hk-error-landing-icon-subset",
    enforce: "pre",
    transform(code, id) {
      if (moduleKey(id) !== ICON_REGISTRY_TS) return null;
      const imports = code.match(new RegExp(IMPORT_RE.source, "gm")) ?? [];
      const registries = code.match(new RegExp(REGISTRY_RE.source, "gm")) ?? [];
      if (imports.length !== 1 || registries.length !== 1) {
        throw new Error(
          "error-landing build: src/composables/iconRegistry.ts no longer matches the " +
            "shape the standalone icon subset rewrites (expected one " +
            '`import { … } from "lucide-vue-next"` line and one ' +
            "`const REGISTRY: Record<string, Component> = { … };` map) — update " +
            "scripts/build-error-landing.ts before this page can build",
        );
      }
      // Without a probe the rewrite emits exactly the shipped literals, so a
      // test build and a real build produce the same bytes.
      const narrowedImport =
        ICON_PROBE === undefined
          ? 'import { ChevronLeft, Info, X } from "lucide-vue-next";'
          : 'import { ' + PROBED_REGISTRY_ICONS.join(", ") + ' } from "lucide-vue-next";';
      const narrowedRegistry =
        ICON_PROBE === undefined
          ? "const REGISTRY: Record<string, Component> = { Info, X, ChevronLeft };"
          : "const REGISTRY: Record<string, Component> = { " +
            PROBED_REGISTRY_ICONS.join(", ") +
            " };";
      return code.replace(IMPORT_RE, narrowedImport).replace(REGISTRY_RE, narrowedRegistry);
    },
  };
}

/** The family modules the built page MUST be built from (import identity). */
export const IDENTITY_MODULES: Readonly<Record<"islandReader" | "takeover" | "card", string>> = Object.freeze({
  islandReader: resolve(VUE_DIR, "src/errorReporting/serverLanding.ts"),
  takeover: resolve(VUE_DIR, "src/errorReporting/HkErrorReportingOverlay.tsx"),
  card: resolve(VUE_DIR, "src/components/HkErrorLanding.tsx"),
});

/** Flatten one locale JSON the same way `buildLocaleMessages` does:
 *  string leaves at the top level, nested domains Object.assigned in. */
function flattenDomain(domain: Record<string, unknown>): Record<string, string> {
  const flat: Record<string, string> = {};
  for (const [key, value] of Object.entries(domain)) {
    if (typeof value === "string") flat[key] = value;
    else if (value !== null && typeof value === "object") Object.assign(flat, value);
  }
  return flat;
}

/**
 * The narrowed locale module table for `import.meta.glob` in context.ts:
 * `{ "./locales/<locale>/<file>.json": { default: { key: string } } }`,
 * covering every locale directory and keeping only the keys the page's
 * components read. Sorted at every level — the emitted bytes must not
 * depend on readdir order.
 */
export function buildLocaleSubset(): {
  modules: Record<string, { default: Record<string, string> }>;
  locales: string[];
} {
  const modules: Record<string, { default: Record<string, string> }> = {};
  const locales = readdirSync(LOCALES_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  for (const locale of locales) {
    const files = readdirSync(resolve(LOCALES_DIR, locale))
      .filter((name) => name.endsWith(".json"))
      .sort();
    for (const file of files) {
      const flat = flattenDomain(JSON.parse(readFileSync(resolve(LOCALES_DIR, locale, file), "utf8")));
      const subset: Record<string, string> = {};
      for (const key of Object.keys(flat).sort()) {
        if (LOCALE_KEY_PREFIXES.some((prefix) => key.startsWith(prefix))) {
          subset[key] = flat[key];
        }
      }
      modules[`./locales/${locale}/${file}`] = { default: subset };
    }
  }
  return { modules, locales };
}

/**
 * The vite plugin that swaps the full-catalog glob in context.ts for the
 * subset table. A shape change in the glob call throws — a silent no-op
 * would ship the page with empty message tables (every string falling
 * back to the English literal), which is exactly the failure the 2026-09-08
 * flat-keys incident taught this package to refuse.
 */
function localeSubsetPlugin(): Plugin {
  const { modules } = buildLocaleSubset();
  const GLOB_RE =
    /import\.meta\.glob\s*<[^>]*>\s*\(\s*(['"])\.\/locales\/\*\*\/\*\.json\1\s*,\s*\{[^}]*\}\s*,?\s*\)/s;
  return {
    name: "hk-error-landing-locale-subset",
    enforce: "pre",
    transform(code, id) {
      if (moduleKey(id) !== CONTEXT_TS) return null;
      const matches = code.match(new RegExp(GLOB_RE.source, "gs")) ?? [];
      if (matches.length !== 1) {
        throw new Error(
          "error-landing build: expected exactly one import.meta.glob of " +
            "'./locales/**/*.json' in src/i18n/context.ts, found " +
            `${matches.length} — the locale-subset transform must be ` +
            "updated before this page can build",
        );
      }
      return code.replace(GLOB_RE, JSON.stringify(modules));
    },
  };
}

/**
 * Record the import EDGES (importer -> resolved id) that feed the bundle,
 * so the drift test can pin import identity where a copy would show: the
 * entry's own imports. A file merely being IN the graph is not enough —
 * the card reaches the bundle transitively through the takeover, so a
 * boot.tsx that swaps its card import for a hand-rolled copy would keep
 * the real file "in the graph" while the page renders the copy. Edges
 * are recorded as `${importer} -> ${resolved}` strings.
 *
 * The same pass collects every locale namespace the bundled sources READ
 * (quoted `hikari::<ns>.` literals); after the build, {@link
 * buildErrorLandingHtml} refuses the artifact when one falls outside
 * {@link LOCALE_KEY_PREFIXES} — that is the cross-check keeping the i18n
 * subset honest: a component gaining a new namespace without extending
 * the subset would render English copy on every other locale, silently.
 */
function importIdentityPlugin(
  recorded: Set<string>,
  nsReads: Record<string, Set<string>>,
): Plugin {
  return {
    name: "hk-error-landing-import-identity",
    enforce: "pre",
    async resolveId(source, importer) {
      if (importer && !importer.includes("node_modules")) {
        const resolved = await this.resolve(source, importer, { skipSelf: true });
        if (resolved && !resolved.external) {
          recorded.add(`${moduleKey(importer)} -> ${moduleKey(resolved.id)}`);
        }
      }
      return null;
    },
    transform(code, id) {
      const plain = moduleKey(id);
      if (plain.includes("node_modules") || /\.(scss|css)\b/.test(plain)) return null;
      // context.ts holds the message table itself: after the locale
      // transform its injected subset would otherwise "read" every listed
      // namespace and hide an over-wide list from the guard. Drop only those
      // table keys — a real t("...") read anywhere else in the file still
      // counts, so a component-style read added to context.ts is still caught.
      const contextProbe = process.env.HIKARI_ERROR_LANDING_CONTEXT_PROBE;
      const withProbe =
        plain === CONTEXT_TS && contextProbe
          ? code + '\nconst __hkLocaleContextProbe = "' + contextProbe + '";\n'
          : code;
      const scanned =
        plain === CONTEXT_TS ? stripLocaleTableLiterals(withProbe) : withProbe;
      for (const ns of findLocaleNamespaces(scanned, plain)) {
        (nsReads[ns] ??= new Set<string>()).add(plain);
      }
      return null;
    },
  };
}

/** `<meta name="hk-error-landing" content="v1 <version> <sha>">`. */
export function provenanceMeta(version: string, sha: string): string {
  return `<meta name="hk-error-landing" content="v${ISLAND_CONTRACT_VERSION} ${version} ${sha}">`;
}

function readPackageVersion(): string {
  return JSON.parse(readFileSync(resolve(VUE_DIR, "package.json"), "utf8")).version;
}

function assertSelfContained(html: string): void {
  // Everything a browser fetches must be inside this one file: strip the
  // inline script/style bodies (bundled code may legitimately mention
  // URLs as DATA — the island serializer's escapes, error strings) and
  // refuse any load-bearing reference in the remaining markup.
  const markup = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "<script></script>")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/g, "<style></style>");
  const offenses: string[] = [];
  if (/\b(src|href)\s*=/i.test(markup)) offenses.push("a src/href attribute");
  if (/<link\b/i.test(markup)) offenses.push("a <link> element");
  if (/https?:\/\//.test(markup)) offenses.push("an absolute http(s) URL");
  if (/url\s*\(/i.test(markup)) offenses.push("a css url() reference");
  if (offenses.length > 0) {
    throw new Error(
      "error-landing build: the artifact is not self-contained — " +
        offenses.join(", ") +
        " survives outside the inline blocks",
    );
  }
}

/** The options of {@link buildErrorLandingHtml}; every field is optional. */
export interface ErrorLandingBuildOptions {
  /** The provenance version; defaults to packages/vue/package.json's. */
  version?: string;
  /** The provenance sha; defaults to `HIKARI_ERROR_LANDING_SHA8`, then `<dev>`. */
  sha?: string;
  /**
   * Injects one extra virtual module into the graph — the red-proof channel
   * of the drift test, which needs to run a build that FAILS on an
   * out-of-subset namespace without touching tracked files. The probe module
   * passes through the same namespace scan as every real bundled source;
   * production callers pass nothing.
   */
  nsProbe?: { name: string; source: string };
}

/**
 * The in-memory build result: the artifact bytes and the measurements the
 * drift test and the `--json` channel consume. Seven keys, exactly.
 */
export interface ErrorLandingBuildResult {
  /** The full artifact html (single file, inline style + module script). */
  html: string;
  /** Gzipped size of `html` at level 9, in bytes. */
  gzipBytes: number;
  /** Sorted `importer -> resolved` edges of the build's module graph. */
  recorded: string[];
  /**
   * CRLF pairs the test seam STAMPED into the shell input it handed Vite, read
   * back from the seam's own marker. The DELIVERED artifact carries 0 CR bytes
   * (the pre-parse normalizer rewrites every pair before delivery); what proves
   * the shell arrived is the marker-stripped artifact equalling the LF build.
   * 0 for every build without the switch, and equally 0 for a seam that
   * stopped stamping.
   */
  stampedCrlf: number;
  /**
   * CR bytes in the DELIVERED html. 0 for every real build: the pre-parse
   * normalizer rewrites them, so a non-zero value here means the pipeline
   * changed shape.
   */
  crBytes: number;
  /** sha256 of the marker-stripped html, first 16 hex chars — the artifact identity. */
  stripSha: string;
  /**
   * CRLF pairs the PRE-PARSE NORMALIZER saw in its input — an observation
   * independent of the seam that produced the payload. 0 without the switch.
   */
  normalizedCrlf: number;
}

/**
 * Build the artifact bytes in memory. Pure with respect to the repo tree
 * (nothing is written); the CLI entry below writes and the drift test
 * compares. Returns the html, its gzipped size and the recorded module
 * graph for import-identity assertions.
 *
 * Deterministic for the same tree; the provenance sha comes from
 * `options.sha`, then `HIKARI_ERROR_LANDING_SHA8`, then the `<dev>`
 * placeholder.
 */
export async function buildErrorLandingHtml(
  options: ErrorLandingBuildOptions = {},
): Promise<ErrorLandingBuildResult> {
  // The narrowed table is rebuilt per invocation; a cached key set from an
  // earlier build in this process would describe a different subset.
  injectedLocaleKeyCache = null;
  normalizedCrlf = 0;
  const version = options.version ?? readPackageVersion();
  const rawSha =
    options.sha ?? process.env.HIKARI_ERROR_LANDING_SHA8 ?? DEV_SHA_PLACEHOLDER;
  const sha = rawSha === DEV_SHA_PLACEHOLDER ? rawSha : rawSha.slice(0, 8);
  const recorded = new Set<string>();
  const nsReads: Record<string, Set<string>> = {};

  const plugins: Plugin[] = [
    crlfShellProbePlugin(),
    localeSubsetPlugin(),
    shellLineEndingsPlugin(),
    iconRegistrySubsetPlugin(),
    importIdentityPlugin(recorded, nsReads),
    vue(),
    vueJsx(),
  ];
  if (options.nsProbe) {
    const probe = options.nsProbe;
    plugins.push({
      name: "hk-error-landing-ns-probe",
      enforce: "pre",
      resolveId(source) {
        return source === probe.name ? `\0hk-error-landing-ns-probe` : null;
      },
      load(id) {
        return id === "\0hk-error-landing-ns-probe" ? probe.source : null;
      },
      // The probe must be REACHABLE or rolldown fetches it — and the
      // scan — never. A side-effect import off the entry does that.
      transform(code, id) {
        if (moduleKey(id) === resolve(ENTRY_DIR, "main.ts")) {
          return `${code}\nimport "${probe.name}";\n`;
        }
        return null;
      },
    });
  }

  const result = await build({
    root: VUE_DIR,
    mode: "production",
    base: "./",
    configFile: false,
    logLevel: "warn",
    publicDir: false,
    plugins,
    // Runtime-only Vue: no component in this graph carries a template
    // (every family piece is a tsx/ts render function), so the template
    // compiler would be dead weight in a page measured in kilobytes.
    resolve: {
      alias: [
        // The barrel is the whole library (every component + wasm surface);
        // bundled components importing from it would pull all of it in.
        // The shim re-exports the same names from the same real modules.
        { find: /^@celestia-island\/hikari$/, replacement: resolve(ENTRY_DIR, "barrelShim.ts") },
        { find: /^vue$/, replacement: resolve(VUE_DIR, "node_modules/vue/dist/vue.runtime.esm-bundler.js") },
      ],
    },
    define: {
      "process.env.NODE_ENV": JSON.stringify("production"),
      __VUE_OPTIONS_API__: "false",
      __VUE_PROD_DEVTOOLS__: "false",
      __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: "false",
    },
    oxc: false,
    build: {
      write: false,
      outDir: resolve(VUE_DIR, "node_modules/.tmp/error-landing-build"),
      emptyOutDir: true,
      cssCodeSplit: false,
      minify: "oxc",
      target: "es2020",
      cssTarget: "es2020",
      modulePreload: { polyfill: false },
      rollupOptions: {
        input: SHELL_HTML,
        output: {
          entryFileNames: "assets/[name].js",
          chunkFileNames: "assets/[name].js",
          assetFileNames: "assets/[name].[ext]",
        },
      },
    },
  });

  // `build` without `build.watch` resolves a bundle; the watcher arm of its
  // return union is unreachable here. The cast is type-only (erased at load).
  const bundle = (Array.isArray(result) ? result[0] : result) as Rolldown.RolldownOutput;
  const output = bundle.output;

  // The scan must have collected SOMETHING before the cross-check below
  // may judge it: the bundled graph genuinely reads hikari::<ns>.
  // literals (every family component resolves its labels through them).
  // An empty map means the scan pass stopped running — the cross-check
  // would then pass vacuously on an unseen graph — so fail loudly.
  if (Object.keys(nsReads).length === 0) {
    throw new Error(
      "error-landing build: the locale-namespace scan collected nothing from the " +
        "bundled sources — the scan pass did not run; refusing a vacuous cross-check",
    );
  }

  // The i18n subset cross-check: every namespace the bundled sources read
  // must be covered by LOCALE_KEY_PREFIXES, or the subset would carry no
  // copy for it and every non-English locale would fall back to the
  // English literal at runtime. Fail naming the namespace and the files.
  const unknownNamespaces = Object.keys(nsReads).filter(
    (ns) => !ALLOWED_LOCALE_NAMESPACES.has(ns),
  );
  if (unknownNamespaces.length > 0) {
    const detail = unknownNamespaces
      .map((ns) => `${ns} (read by ${[...nsReads[ns]].map((f) => f.replace(VUE_DIR + "/", "")).join(", ")})`)
      .join("; ");
    throw new Error(
      "error-landing build: bundled sources read locale namespaces outside the " +
        `narrowed subset — extend LOCALE_KEY_PREFIXES in scripts/build-error-landing.ts ` +
        `so their copy ships: ${detail}`,
    );
  }

  // The other half of the subset guard: a prefix in LOCALE_KEY_PREFIXES that
  // no bundled source reads is copy the page ships for nothing. #1959 widened
  // the list to 93 namespaces off a guard run that saw the narrowed table as
  // a reader (88 of those 93 then had no reader of their own); this direction
  // makes an over-wide list fail loudly instead.
  const unreadNamespaces = [...ALLOWED_LOCALE_NAMESPACES]
    .filter((ns) => !Object.hasOwn(nsReads, ns))
    .sort();
  if (unreadNamespaces.length > 0) {
    throw new Error(
      "error-landing build: LOCALE_KEY_PREFIXES carries locale namespaces no bundled " +
        "source reads — drop them so the page ships only the copy it uses: " +
        unreadNamespaces.join(", "),
    );
  }

  const chunks = output.filter((item): item is Rolldown.OutputChunk => item.type === "chunk");
  const styles = output.filter(
    (item): item is Rolldown.OutputAsset => item.type === "asset" && item.fileName.endsWith(".css"),
  );
  const htmlAsset = output.find(
    (item): item is Rolldown.OutputAsset => item.type === "asset" && item.fileName.endsWith(".html"),
  );
  const otherAssets = output.filter(
    (item) => item.type === "asset" && item !== htmlAsset && !styles.includes(item),
  );
  if (!htmlAsset || chunks.length !== 1 || styles.length !== 1 || otherAssets.length !== 0) {
    throw new Error(
      "error-landing build: expected one html + one js chunk + one css sheet and " +
        `no other assets, got html=${Boolean(htmlAsset)} chunks=${chunks.length} ` +
        `css=${styles.length} other=${otherAssets.length}`,
    );
  }

  // The icon subset must hold after tree-shaking: only the lucide icon
  // modules the page imports directly (plus the functional aliases) may
  // reach the chunk. An empty scan is refused rather than passed — it means
  // the module graph shape moved and the guard would be vacuous.
  const iconModules = Object.keys(chunks[0].modules ?? {})
    .map((id) => /node_modules\/lucide-vue-next\/dist\/esm\/icons\/([^/]+)\.js$/.exec(id)?.[1])
    .filter((name) => name !== undefined);
  if (iconModules.length === 0) {
    throw new Error(
      "error-landing build: the lucide icon modules could not be read from the chunk — " +
        "refusing a vacuous icon-subset cross-check",
    );
  }
  const unexpectedIcons = iconModules
    .filter((name) => !ALLOWED_BUNDLED_ICONS.has(name))
    .sort();
  if (unexpectedIcons.length > 0) {
    throw new Error(
      "error-landing build: the standalone page pulled lucide icons it does not render — " +
        `${unexpectedIcons.join(", ")}. Its glyphs are literal children or direct imports; ` +
        "if a component now resolves an icon by dynamic name, extend the icon subset in " +
        "scripts/build-error-landing.ts deliberately instead of shipping the whole registry",
    );
  }
  const shippedIcons = new Set<string>(iconModules);
  const missingIcons = [...REQUIRED_BUNDLED_ICONS].filter((name) => !shippedIcons.has(name)).sort();
  if (missingIcons.length > 0) {
    throw new Error(
      "error-landing build: the standalone page stopped shipping lucide icons its " +
        "components render — " +
        missingIcons.join(", ") +
        ". Restore the import (or the icon subset entry) in " +
        "scripts/build-error-landing.ts; a glyph that silently disappears leaves the card " +
        "with an empty box",
    );
  }

  // Determinism: the shell's newlines follow the builder's git checkout, and
  // a Windows checkout with core.autocrlf=true materializes index.html as
  // CRLF (the #1959 artifact carried 16 CR bytes in its shell — 15 CRLF pairs
  // plus one lone CR, all outside the script/style bodies — for exactly that
  // reason). The pre-parse plugin above is the single layer that normalizes
  // them, and the CRLF test pins it by rebuilding through the probe seam;
  // there is deliberately no second replace here, because an unpinned second
  // layer only blurs which one is load-bearing.
  let html = String(htmlAsset.source);
  const js = chunks[0].code;
  // The stylesheet is emitted as text; the read goes through `String` the way
  // the html above does, for the same reason (an asset source is typed `string | Uint8Array`).
  const css = String(styles[0].source);

  // Inline payloads must not be able to terminate their host element: a
  // literal `</script` inside the bundle would cut the module short.
  if (/<\/script/i.test(js)) throw new Error("error-landing build: bundle contains </script");
  if (/<\/style/i.test(css)) throw new Error("error-landing build: stylesheet contains </style>");

  const scriptRe = /<script\b[^>]*\bsrc=[^>]*><\/script>/;
  const styleRe = /<link\b[^>]*rel="stylesheet"[^>]*>/;
  if (!scriptRe.test(html) || !styleRe.test(html)) {
    throw new Error(
      "error-landing build: shell is missing the vite-injected script/link tags — " +
        "the inliner found nothing to replace",
    );
  }
  html = html.replace(scriptRe, () => `<script type="module">\n${js}\n</script>`);
  html = html.replace(styleRe, () => `<style>\n${css}\n</style>`);

  // Provenance, right after the charset declaration so a vendored copy is
  // identifiable from its first screenful.
  const meta = provenanceMeta(version, sha);
  if (!html.includes("<head>")) throw new Error("error-landing build: shell has no <head>");
  html = html.replace("<head>", `<head>\n    ${meta}`);

  // Contract floor: the built page reads the island by the family id.
  if (!js.includes("hk-server-error")) {
    throw new Error("error-landing build: the island reader id is missing from the bundle");
  }
  if (!html.includes(meta)) {
    throw new Error("error-landing build: provenance meta was not injected");
  }
  assertSelfContained(html);
  if (html.includes("/assets/")) {
    throw new Error("error-landing build: an asset reference survived the inlining");
  }

  return {
    html,
    gzipBytes: gzipSync(Buffer.from(html, "utf8"), { level: 9 }).length,
    recorded: [...recorded].sort(),
    /** CR bytes in the DELIVERED html — 0 for every real build (LF normalized). */
    crBytes: (html.match(/\r/g) ?? []).length,
    /** sha256 of the html with the test seam marker stripped, first 16 hex chars. */
    stripSha: createHash("sha256").update(html.replace(CRLF_PROBE_MARKER_RE, ""), "utf8").digest("hex").slice(0, 16),
    /** CRLF pairs the test seam STAMPED into the shell input (the artifact carries 0 CR). */
    stampedCrlf: stampedCrlfCount(html),
    /** CRLF pairs the PRE-PARSE NORMALIZER saw in its input (0 without the switch). */
    normalizedCrlf,
  };
}

const invokedDirectly =
  process.argv[1] !== undefined &&
  import.meta.url === new URL(`file://${resolve(process.argv[1])}`).href;

if (invokedDirectly) {
  // `HIKARI_ERROR_LANDING_NS_PROBE` (JSON `{name, source}`) injects one
  // virtual module into the graph — the red-proof channel of the drift
  // test's out-of-subset namespace case, which needs a build that fails
  // without touching tracked files. Absent in every real run.
  const probeEnv = process.env.HIKARI_ERROR_LANDING_NS_PROBE;
  const nsProbe = probeEnv ? (JSON.parse(probeEnv) as { name: string; source: string }) : undefined;
  // `--json`: print the build result (html + size + module graph) to
  // stdout without writing anything — the machine-readable channel the
  // drift test consumes. The build runs in this fresh process because
  // vite's sass importer breaks inside vitest worker threads (async dart
  // bindings lose their URL context there); a child process is immune.
  if (process.argv.includes("--json")) {
    const result = await buildErrorLandingHtml({ nsProbe });
    process.stdout.write(JSON.stringify(result));
  } else {
    const { html, gzipBytes } = await buildErrorLandingHtml({ nsProbe });
    const { writeFileSync } = await import("node:fs");
    writeFileSync(OUTPUT_PATH, html, "utf8");
    const kib = (bytes: number): string => `${(bytes / 1024).toFixed(1)} KiB`;
    process.stdout.write(
      `wrote ${OUTPUT_PATH} (${html.length} bytes, gzip ${kib(gzipBytes)})\n`,
    );
  }
}
