// Types for scripts/build-error-landing.mjs — the standalone error-landing
// artifact generator. The drift test (src/errorReporting/
// errorLandingStandalone.test.ts) imports the builder's constants and
// result shape; vue-tsc has no JS sources in its program, so this
// declaration is what keeps that import typed.

/** Absolute path of the committed artifact the CLI writes. */
export declare const ERROR_LANDING_OUTPUT: string;

/** The placeholder written into the committed artifact's provenance sha. */
export declare const DEV_SHA_PLACEHOLDER: "<dev>";

/** The family modules the built page must be built from (import identity). */
export declare const IDENTITY_MODULES: Readonly<Record<"islandReader" | "takeover" | "card", string>>;

/**
 * The i18n namespaces this build narrows to: the measured five, plus
 * `HIKARI_ERROR_LANDING_PREFIX_PROBE` when a test channel sets one.
 */
export declare const LOCALE_KEY_PREFIXES: readonly string[];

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
 * Build the artifact bytes in memory (writes nothing). Deterministic for
 * the same tree; the provenance sha comes from `options.sha`, then
 * `HIKARI_ERROR_LANDING_SHA8`, then the `<dev>` placeholder. `nsProbe`
 * injects one virtual module into the graph — the drift test's red-proof
 * channel for the locale-namespace cross-check; production callers pass
 * nothing.
 */
export declare function buildErrorLandingHtml(options?: {
  version?: string;
  sha?: string;
  nsProbe?: { name: string; source: string };
}): Promise<ErrorLandingBuildResult>;

/** `<meta name="hk-error-landing" content="v1 <version> <sha>">`. */
export declare function provenanceMeta(version: string, sha: string): string;

/** The narrowed locale module table for the i18n context's glob. */
export declare function buildLocaleSubset(): {
  modules: Record<string, { default: Record<string, string> }>;
  locales: string[];
};

/**
 * Every locale namespace a source reads (quoted `hikari::<ns>.`). `id` (the
 * file path) picks the parser syntax — a `.tsx` / `.jsx` path parses as
 * TSX so JSX attribute and child literals are scanned.
 */
export declare function findLocaleNamespaces(source: string, id?: string): string[];

/** The icons the standalone page ships, as lucide module names (`trash-2`). */
export declare const SHIPPED_ICON_MODULES: readonly string[];

/** `Trash2` → `trash-2`: the lucide module name of an exported icon. */
export declare function iconModuleName(exportName: string): string;

/** `trash-2` → `Trash2`: the exported name of a lucide module. */
export declare function iconExportName(moduleName: string): string;

/**
 * True when `name` is a lucide export that IS one of the shipped components.
 * Compared by resolved component, not spelling, so every lucide alias
 * (`LucideX`, `XIcon`, `CurlyBraces`, `Trash2Icon`, …) of a shipped glyph
 * collides; a name lucide does not export never does.
 */
export declare function probeCollision(name: string): boolean;

/** `XIcon` / `X` → `x`; a name resolving outside the shipped set maps by spelling. */
export declare function resolveIconModuleName(name: string): string;

/**
 * CRLF pairs the test seam STAMPED into the shell input, read back out of the
 * marker it wrote (0 when the seam did not run). The delivered artifact itself
 * carries 0 CR bytes — the pre-parse normalizer rewrites them first.
 */
export declare function stampedCrlfCount(html: string): number;

/** True when `name` is a lucide export backed by a file in `dist/esm/icons`. */
export declare function isIconModule(name: string): boolean;
