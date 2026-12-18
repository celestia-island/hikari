import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Type-only, so it is erased: nothing here reaches the emitted declarations
// (this file is outside tsconfig.build.json anyway) and nothing reaches the
// bundle. At RUNTIME this audit still knows nothing about the code table —
// the literal below is an independent copy on purpose. What the import buys
// is the compiler's view of the table's union, which is what turns "the copy
// fell behind" from a silent green into a named type error; see
// OAUTH_AUDIT_SUFFIX_TABLE.
import type { OAuthErrorCode } from "../utils/oauthErrorCodes";
import { HK_LOCALE_CATALOG } from "./localeCatalog";

/**
 * t() usage-surface audit (2026-09-19, follow-up to the #599 incident):
 * flatKeyParity.test.ts proves the locale bundles AGREE with en, but both
 * sides of that check live in the JSON — nothing pinned the source side.
 * Renaming a key in the bundles (or deleting it from en only) left every
 * test green while the components fell back to their hard-coded English
 * literals in every language (exactly how the theme.modeTabHint gap sat
 * unnoticed until #599, alongside two older strays this suite landed:
 * emptyState.loading and filePicker.currentPath).
 *
 * This file closes that loop: it statically scans every consumer source
 * file under packages/vue/src for `t("hikari::…")` literals — in ALL
 * THREE quote forms (double, single, backtick) and across line breaks
 * after the opening paren (HkPhoneInput.tsx:194 already uses that split
 * form) — and asserts each referenced key exists, non-empty, in the
 * loader-merged bundle of EVERY locale.
 *
 * The `hikari::` prefix is exactly hikari's own component vocabulary.
 * Unprefixed literals ("common.time.*", "${i18nKey}.*", "locale.title")
 * belong to the HOST-app namespace (registered at runtime via
 * mergeMessages, or passed in as props.t) and are pinned by their own
 * suites (timeKeys.test.ts & co.) — out of scope here by construction.
 *
 * Interpolated keys cannot be pinned by literal, so their CONSTRUCTION
 * SITES are scanned wherever the backtick template appears — adjacency to
 * t() is NOT required (F1: HkStatusBar.tsx:233 builds the key into a
 * variable first) — and each discovered family is whitelisted and, when
 * its enum is closed inside hikari, pinned key-by-key (see
 * CONSTRUCTED_FAMILY_KEYS).
 */
const modules = import.meta.glob<{ default: Record<string, unknown> }>(
  "./locales/*/*.json",
  { eager: true },
);

/** Every language hikari ships bundles for, from the one catalog (not
 *  spelled out here — a 12th language must not need this file edited). */
const EXPECTED_LOCALES: readonly string[] = HK_LOCALE_CATALOG.map((entry) => entry.code);

/** The suite-wide floor. Pinned as a literal ON PURPOSE: this case is the
 *  guard against a catalogue that silently shrank, so it must not read its
 *  own expectation from the catalogue. Grow it deliberately with a language
 *  (MUT: locale-catalog-shrunk] — deleting an entry from the catalog reds
 *  this case and nothing else in this file). */
const EXPECTED_LOCALE_COUNT = 11;

/** The loader's own merge (i18n/context.ts buildLocaleMessages): per locale
 *  directory, the union over every *.json of top-level flat string keys plus
 *  one level of legacy nested sections. */
function buildLocaleUniverse(locale: string): Map<string, string> {
  const merged = new Map<string, string>();
  for (const [path, mod] of Object.entries(modules)) {
    if (!path.includes(`/locales/${locale}/`)) continue;
    for (const [key, value] of Object.entries(mod.default)) {
      if (typeof value === "string") merged.set(key, value);
      else if (value !== null && typeof value === "object") {
        for (const [leaf, text] of Object.entries(value as Record<string, unknown>)) {
          if (typeof text === "string") merged.set(leaf, text);
        }
      }
    }
  }
  return merged;
}

const SRC_ROOT = join(import.meta.dirname, "..");

/** Consumer sources: everything under src/ EXCEPT the i18n suite itself
 *  (its tests exercise the loader with their own literals — bundle-side
 *  guards already cover those keys; scanning them here would just couple
 *  this audit to test churn, not to the real usage surface). */
function walkSources(dir: string, acc: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const info = statSync(path);
    if (info.isDirectory()) {
      if (dir === SRC_ROOT && name === "i18n") continue;
      walkSources(path, acc);
    } else if (/\.(ts|tsx|vue)$/.test(name)) acc.push(path);
  }
  return acc;
}

/** Static literal call sites. The `\s*` tolerates a line break between
 *  `t(` and the key; the character class covers ", ', and ` so a template
 *  literal WITHOUT interpolation is still a pinned literal. */
const STATIC_USE_RE = /\bt\(\s*(["'`])hikari::[A-Za-z0-9_.]+\1/g;
/** Constructed key families: a template key with `${…}` interpolation can
 *  never be resolved statically — they are enumerated in
 *  DYNAMIC_KEY_FAMILIES. The regex matches the template construction
 *  ANYWHERE in source, NOT only adjacent to `t(`: F1 (verify-hk603,
 *  2026-09-19) — HkStatusBar.tsx builds `hikari::statusBar.tier.${tier}`
 *  into a variable and only calls t(tierLabelKey) 135 lines later, so the
 *  old adjacency-only regex never saw the family at all. */
const CONSTRUCTED_KEY_RE = /`hikari::[A-Za-z0-9_.]*\$\{/g;

interface Site {
  key: string;
  where: string;
}

function scanSources(): { statics: Site[]; constructed: Site[] } {
  const statics: Site[] = [];
  const constructed: Site[] = [];
  for (const path of walkSources(SRC_ROOT)) {
    const text = readFileSync(path, "utf8");
    const rel = path.slice(SRC_ROOT.length + 1);
    for (const match of text.matchAll(STATIC_USE_RE)) {
      const key = match[0].slice(match[0].indexOf("hikari::"), -1);
      statics.push({ key, where: `${rel}:${text.slice(0, match.index).split("\n").length}` });
    }
    for (const match of text.matchAll(CONSTRUCTED_KEY_RE)) {
      // The literal portion before "${" — e.g. "hikari::context." — which
      // is the family prefix the whitelist is keyed by.
      const family = match[0].slice(1, -2);
      constructed.push({ key: family, where: `${rel}:${text.slice(0, match.index).split("\n").length}` });
    }
  }
  return { statics, constructed };
}

/** Interpolated key families that intentionally escape the static scan,
 *  each with the reason it cannot be pinned by literal. Both directions
 *  are enforced below: every family found in source must be listed, and
 *  every listed family must still exist in source, so this whitelist
 *  cannot rot into silence. */
const DYNAMIC_KEY_FAMILIES: Record<string, string> = {
  "hikari::emergencyAlert.kicker.": "HkEmergencyAlert — the per-severity kicker word (danger/warning).",
  "hikari::statusBar.backend.": "HkConnectionStatus — enumerated connection-state suffixes.",
  "hikari::statusBar.region.": "HkStatusBar region names — OPTIONAL per-locale overrides over Intl.DisplayNames (see LOCALE_SPECIFIC_NESTED in flatKeyParity.test.ts).",
  "hikari::statusBar.tier.": "HkStatusBar transport tiers — constructed into a variable at a distance from its t() call (F1); the four concrete ids are pinned by name in CONSTRUCTED_FAMILY_KEYS below.",
  "hikari::theme.groups.": "Registry type: group/slot ids are registered by downstream apps; t() resolves via a resolveLocalizedText fallback, never a hikari bundle.",
  "hikari::theme.tokens.": "HkColorSchemeEditor token enum — closed set defined in platform.json locales.",
  "hikari::remoteInput.btn.": "HkRemoteInputDock — the button pad's per-button labels (left/middle/right).",
  "hikari::oauthError.": "utils/oauthErrorCodes — the code table names each entry's key from its code (`hikari::oauthError.${code}`); the closed set is KNOWN_OAUTH_ERROR_CODES plus `unknown`.",
};

/** The suffixes of `hikari::oauthError.` as a named list: the record entry
 *  above points at it, so the record is written exactly once. Written out by
 *  hand on purpose — a VALUE import of the code table would let this audit
 *  agree with whatever the table says, including a table that lost a code.
 *
 *  Two guards keep the copy honest, and each names the two cases it covers
 *  (measured). Each case carries its own MUT id:
 *
 *  - the type ANNOTATION here (`: readonly (OAuthErrorCode | "unknown")[]`),
 *    under MUT: oauth-audit-suffix-stray]: a suffix the code table does not
 *    know is TS2322 and names it. The annotation is what makes the guard
 *    bite; `satisfies` on the same `as const` list would ALSO catch a stray
 *    (TS2322, measured) but stays silent when an entry is missing — one
 *    direction is not enough for this file, so the annotation is kept;
 *  - the mapped literal below, built by hand from the same 38 strings: a
 *    code missing from BOTH copies is TS2741, named. Delete a suffix here
 *    only and the COMPILER stays silent (both copies then lack it; a literal
 *    cannot be closed over its own contents at compile time) — the run-time
 *    case below is that fixed point, and it names the omission
 *    (MUT: oauth-audit-list-only]). */
const OAUTH_AUDIT_SUFFIXES: readonly (OAuthErrorCode | "unknown")[] = [
  "invalid_request",
  "unauthorized_client",
  "access_denied",
  "unsupported_response_type",
  "invalid_scope",
  "server_error",
  "temporarily_unavailable",
  "login_required",
  "consent_required",
  "interaction_required",
  "account_selection_required",
  "invalid_client",
  "invalid_grant",
  "unsupported_grant_type",
  "invalid_request_uri",
  "invalid_request_object",
  "request_not_supported",
  "request_uri_not_supported",
  "registration_not_supported",
  "request_not_supported_oidc",
  "invalid_token",
  "insufficient_scope",
  "denied",
  "state",
  "code",
  "binding",
  "mismatch_provider",
  "token",
  "identity",
  "unreachable",
  "unlinked",
  "already_linked",
  "link_failed",
  "store",
  "unconfigured",
  "unknown_provider",
  "not_configured",
  "unknown",
];

/** Concrete suffixes each constructed family resolves to, for families whose
 *  enum is closed INSIDE hikari (the whitelist reason records which). Each
 *  listed key is asserted to exist, non-empty, in every locale — that is
 *  the tooth the adjacency regex lacked: deleting the whole family from
 *  every bundle used to leave every audit pin green (F1 blind spot).
 *  Families resolved by downstream apps (theme.groups.) or optional
 *  per-locale overrides (statusBar.region.) deliberately stay out. */
const CONSTRUCTED_FAMILY_KEYS: Record<string, string[]> = {
  "hikari::statusBar.tier.": ["local", "poll", "sse", "ws"],
  // The emergency kicker is a closed set inside hikari (severity union),
  // so — unlike registry-type families — the concrete keys MUST exist in
  // every locale; listing them here keeps the existence loop from going
  // blind if both suffixes vanish from all bundles at once (R6 S2).
  "hikari::emergencyAlert.kicker.": ["danger", "warning"],
  // The pad is a closed three-button set inside hikari; the concrete
  // keys must exist in every locale.
  "hikari::remoteInput.btn.": ["left", "middle", "right"],
  // The sign-in error table is a closed set inside hikari (RFC 6749
  // §4.1.2.1 + §5.2 + OIDC Core §3.1.2.6 + RFC 9101 + RFC 6750 + the family
  // hand-off reasons), so its concrete keys
  // must exist in every locale. Written out literally on purpose: importing
  // the table here would let this audit agree with whatever the table says,
  // including a table that lost a code. The reverse direction (the table vs
  // the bundles, and the no-`{code}` rule) is pinned in
  // utils/oauthErrorCodes.test.ts, where the literals above and the table's
  // own constants are compared.
  // MUT: oauth-family-audit-drift-two-sided] (removing a code from the list
  // alone reds oauth-error-codes' family-equality case; omitting it from both
  // copies reds the audit case below, and from the mapped literal alone reds
  // `vue-tsc` — see OAUTH_AUDIT_SUFFIX_TABLE).
  "hikari::oauthError.": [...OAUTH_AUDIT_SUFFIXES],
};

/** The compiler half of the audit: a mapped type over the code table's OWN
 *  union, spelled as a hand-written literal of the same 38 suffix strings as
 *  the list at the top of this file.
 *
 *  Why the shape is a mapped type (and not `satisfies` on the list): the
 *  object is checked for COMPLETENESS — a missing member is TS2741, which
 *  names it; a member the table does not have is TS2353. That is the "the
 *  audit literal fell behind the table" case #1753 R2 reported, and vitest
 *  cannot see it at all (a green suite with a shorter list is this file's
 *  original blind spot). MUT: oauth-audit-suffix-omitted].
 *
 *  Why the same strings appear twice, measured shape by shape: `satisfies`
 *  on an array only checks MEMBERSHIP, so a missing entry is silent; a
 *  mapped-type literal is the only shape here that pins completeness. But a
 *  mapped object needs a literal to measure, and a VALUE-DERIVED table
 *  (`Object.fromEntries(...) as { [K in Code]: 0 }`) pins neither direction —
 *  deriving the table from the list makes a deleted entry invisible (measured:
 *  still typechecks clean). So one literal is the list, the other is the
 *  mapped object, and the run-time case below pins the two copies to each
 *  other (MUT: oauth-audit-suffix-list-only] is the disagreement it catches;
 *  MUT: oauth-audit-suffix-omitted] is the delete-this-literal case).
 *
 *  The values are never read, only the key set; `0` keeps the literal inert.
 *  No `// eslint-disable` on the unused binding: hikari ships no eslint
 *  config, so such a directive would suppress nothing.
 *
 *  MUT: oauth-audit-suffix-omitted] (delete "link_failed" from this literal)
 *  reds `vue-tsc` with TS2741 naming link_failed; that row also reds the
 *  run-time case, since the copies then disagree. MUT: oauth-audit-suffix-both-copies]
 *  (delete it from both copies) reds the run-time size assertion. */
const OAUTH_AUDIT_SUFFIX_TABLE: { readonly [K in OAuthErrorCode | "unknown"]: 0 } = {
  invalid_request: 0,
  unauthorized_client: 0,
  access_denied: 0,
  unsupported_response_type: 0,
  invalid_scope: 0,
  server_error: 0,
  temporarily_unavailable: 0,
  login_required: 0,
  consent_required: 0,
  interaction_required: 0,
  account_selection_required: 0,
  invalid_client: 0,
  invalid_grant: 0,
  unsupported_grant_type: 0,
  invalid_request_uri: 0,
  invalid_request_object: 0,
  request_not_supported: 0,
  request_uri_not_supported: 0,
  registration_not_supported: 0,
  request_not_supported_oidc: 0,
  invalid_token: 0,
  insufficient_scope: 0,
  denied: 0,
  state: 0,
  code: 0,
  binding: 0,
  mismatch_provider: 0,
  token: 0,
  identity: 0,
  unreachable: 0,
  unlinked: 0,
  already_linked: 0,
  link_failed: 0,
  store: 0,
  unconfigured: 0,
  unknown_provider: 0,
  not_configured: 0,
  unknown: 0,
};

describe("the audit literal and the error table agree, by type", () => {
  it("the two literals name the same suffixes, and both list each one once", () => {
    // The fixed point between the two compile-time guards above (see the
    // mapped-type comment). Two copies of the same 38 strings exist because
    // neither compile-time check can see everything; what they CAN see is a
    // disagreement, so the run-time job is to make every disagreement loud:
    // a suffix in one copy and not the other, a repeat, or a length that
    // silently shrank. A green here with a green compiler is the only state
    // in which both copies are known to be the table's whole key set.
    //
    // MUT: oauth-audit-suffix-omitted] (delete "link_failed" from both copies)
    // reds this `it`, naming the size and the two sides; deleting it from the
    // mapped literal alone reds `vue-tsc` (TS2741) and this case too, since
    // the two copies then disagree.
    const listed = [...new Set(OAUTH_AUDIT_SUFFIXES)].sort();
    const tabled = Object.keys(OAUTH_AUDIT_SUFFIX_TABLE).sort();
    expect(listed, "the list and the mapped literal name different suffixes").toEqual(tabled);
    expect(new Set(OAUTH_AUDIT_SUFFIXES).size, "a suffix appears twice in the list").toBe(
      OAUTH_AUDIT_SUFFIXES.length,
    );
    expect(OAUTH_AUDIT_SUFFIXES.length, "the family is 22 standards codes + 15 hand-off + unknown").toBe(
      38,
    );
    expect(
      [...(CONSTRUCTED_FAMILY_KEYS["hikari::oauthError."] as readonly string[])].sort(),
      "the record entry reads the list, not a copy of it",
    ).toEqual(listed);
  });
});

describe("t() usage surface vs locale bundles", () => {
  const universes = new Map(EXPECTED_LOCALES.map((l) => [l, buildLocaleUniverse(l)]));
  const { statics, constructed } = scanSources();

  it("covers every catalogued locale in the merged bundle universe", () => {
    expect(EXPECTED_LOCALES.length, "the catalog is the documented language set").toBe(
      EXPECTED_LOCALE_COUNT,
    );
    const found = new Set(
      Object.keys(modules)
        .map((p) => p.match(/locales\/([^/]+)\//)?.[1])
        .filter((l): l is string => Boolean(l)),
    );
    expect([...found].sort()).toEqual([...EXPECTED_LOCALES].sort());
  });

  it("scanner self-proof: the extraction actually extracts (no vacuous pass)", () => {
    // Zero-hit discipline: a broken regex/walk yields zeros that LOOK green.
    // Pin the floor near today's real volume (446 files, 325 sites, 270
    // distinct keys) so a hollowed scanner goes loudly red, and pin known
    // positives — including one multi-line call form — by name and file.
    expect(walkSources(SRC_ROOT).length).toBeGreaterThan(400);
    expect(statics.length).toBeGreaterThan(320);
    expect(new Set(statics.map((s) => s.key)).size).toBeGreaterThan(260);
    const firstSiteOf = (key: string) =>
      statics.find((s) => s.key === key)?.where ?? "NOT FOUND";
    expect(firstSiteOf("hikari::theme.modeTabHint")).toMatch(/HkColorSchemeEditor\.tsx/);
    expect(firstSiteOf("hikari::emptyState.loading")).toMatch(/HkEmptyState\.tsx/);
    // The canonical file-picker surface (HkFileBrowserDialog is its
    // compatibility re-export, so either family file is a true positive).
    expect(firstSiteOf("hikari::filePicker.currentPath")).toMatch(/HkFilePicker\.tsx/);
    // Split-across-lines call form (t( and the key on different lines):
    expect(firstSiteOf("hikari::phoneInput.searchCountries")).toMatch(/HkPhoneInput\.tsx/);
    // Constructed-key scan positive (F1): the tier template is built into a
    // variable 135 lines away from its t() call — the scan must still see it.
    expect(
      constructed.find((s) => s.key === "hikari::statusBar.tier.")?.where ?? "NOT FOUND",
    ).toMatch(/HkStatusBar\.tsx/);
  });

  it("resolves every statically referenced hikari:: key in every locale, non-empty", () => {
    expect(statics.length, "source scan found call sites").toBeGreaterThan(0);
    const violations: string[] = [];
    const reported = new Set<string>();
    for (const { key, where } of statics) {
      for (const locale of EXPECTED_LOCALES) {
        const value = universes.get(locale)!.get(key);
        if (typeof value !== "string" || value.length === 0) {
          if (reported.has(key)) continue;
          reported.add(key);
          violations.push(
            `${key} (first referenced at ${where}) is missing or empty in ${locale}`,
          );
        }
      }
    }
    expect(violations, "every referenced key must resolve in all 11 locales").toEqual([]);
  });

  it("enumerates exactly the whitelisted constructed key families, both directions", () => {
    const found = [...new Set(constructed.map((s) => s.key))].sort();
    expect(found, "families constructed in source but missing from the whitelist").toEqual(
      Object.keys(DYNAMIC_KEY_FAMILIES).sort(),
    );
    for (const family of Object.keys(DYNAMIC_KEY_FAMILIES)) {
      expect(found, `${family} is whitelisted but no longer constructed — prune it`).toContain(family);
    }
  });

  it("resolves every named concrete key of the constructed families in every locale", () => {
    const violations: string[] = [];
    for (const [family, suffixes] of Object.entries(CONSTRUCTED_FAMILY_KEYS)) {
      expect(
        DYNAMIC_KEY_FAMILIES[family],
        `${family} carries named keys but has no whitelist entry`,
      ).toBeDefined();
      for (const suffix of suffixes) {
        const key = family + suffix;
        for (const locale of EXPECTED_LOCALES) {
          const value = universes.get(locale)!.get(key);
          if (typeof value !== "string" || value.length === 0) {
            violations.push(`${key} is missing or empty in ${locale}`);
          }
        }
      }
    }
    expect(
      violations,
      "constructed families' concrete keys must resolve in all 11 locales",
    ).toEqual([]);
  });
});
