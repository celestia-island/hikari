// AI-generated: developed with the DeepSeek Harness agent (DeepSeek V4.1),
// directed and reviewed by the lead agent — SySL-1.0 §2.3 disclosure.

import { describe, expect, it } from "vitest";

import { useI18n } from "../i18n/context";
import { HK_LOCALE_CATALOG } from "../i18n/localeCatalog";
import {
  BEARER_ERROR_CODES,
  HIKARI_HANDOFF_ERROR_CODES,
  JAR_ERROR_CODES,
  KNOWN_OAUTH_ERROR_CODES,
  OAUTH_ERROR_CODES,
  OIDC_ERROR_CODES,
  OIDC_REQUEST_NOT_SUPPORTED_CODE,
  TOKEN_ENDPOINT_ERROR_CODES,
  isKnownOAuthErrorCode,
  oauthErrorCodeFromQuery,
  oauthErrorCodeLabel,
  oauthErrorKey,
  oauthErrorLine,
  oauthErrorText,
} from "./oauthErrorCodes";

/** The four sets this PR widened the table with, in table order — the
 *  "new codes" every per-code guard below iterates. */
const WIDENED_CODES = [
  ...TOKEN_ENDPOINT_ERROR_CODES,
  ...JAR_ERROR_CODES,
  ...BEARER_ERROR_CODES,
  OIDC_REQUEST_NOT_SUPPORTED_CODE,
] as const;

/** The `hikari::oauthError.*` family exactly as i18n/usageSurface.test.ts
 *  spells it out (CONSTRUCTED_FAMILY_KEYS). Kept in sync BY TEST, not by
 *  import, so neither side can silently follow the other. */
const FAMILY_LITERAL = [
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

/** The languages to check, taken from the ONE catalog instead of spelled out
 *  here: a 12th language widens these checks without anyone editing this file
 *  (`localeCatalog.parity.test.ts` pins the catalog to the bundles, so a
 *  catalog entry without a bundle is caught there). The per-locale wording
 *  map below keeps its own explicit order — a table read in catalog order
 *  would renumber every row when the catalog moves — and the test case
 *  asserts that map covers exactly this list (`MUT: locale-catalog-shrunk`). */
const EXPECTED_LOCALES: readonly string[] = HK_LOCALE_CATALOG.map((entry) => entry.code);

/** Fold a sentence to the form the per-locale uniqueness case compares:
 *  surrounding whitespace off, Unicode composed (NFC), case down. Deliberately
 *  the whole of it — no punctuation stripping, no whitespace collapsing — so
 *  the case flags exactly "two codes read the same", not a pair a reader
 *  would call different (two codes whose normalised forms are distinct stay
 *  distinct here). Case folding matters where a re-keyed sentence keeps every
 *  word (de nouns, ru / ar word order) — MUT: oauth-locale-sentence-duplicated]. */
function normaliseSentence(text: string): string {
  return text.trim().normalize("NFC").toLowerCase();
}

const modules = import.meta.glob<{ default: Record<string, unknown> }>(
  "../i18n/locales/*/components.json",
  { eager: true },
);

/** The flat keys a locale bundle carries (the `hikari::oauthError.*`
 *  family is appended as flat leaves, see i18n/context.ts). */
function flatKeysOf(locale: string): Set<string> {
  const out = new Set<string>();
  for (const [path, mod] of Object.entries(modules)) {
    if (!path.includes(`/${locale}/`)) continue;
    for (const key of Object.keys(mod.default)) out.add(key);
  }
  return out;
}

function messageOf(locale: string, key: string): string | undefined {
  for (const [path, mod] of Object.entries(modules)) {
    if (!path.includes(`/${locale}/`)) continue;
    const value = mod.default[key];
    if (typeof value === "string") return value;
  }
  return undefined;
}

describe("oauth error codes / catalogue", () => {
  it("the RFC 6749 §4.1.2.1 set is complete and correctly spelled", () => {
    // The seven codes an authorization server may return in §4.1.2.1. A
    // missing one silently degrades to the generic branch — a user who
    // clicked "cancel" reads "Unknown sign-in error" instead of "cancelled".
    // MUT: oauth-access-denied-dropped (removing access_denied from the
    // table) turns this red.
    expect([...OAUTH_ERROR_CODES]).toEqual([
      "invalid_request",
      "unauthorized_client",
      "access_denied",
      "unsupported_response_type",
      "invalid_scope",
      "server_error",
      "temporarily_unavailable",
    ]);
  });

  it("the OpenID Connect §3.1.2.6 additions are present", () => {
    // MUT: oauth-oidc-set-dropped (dropping login_required/consent_required/
    // interaction_required/account_selection_required) turns this red.
    // `registration_not_supported` belongs HERE, not in RFC 9101: OIDC Core
    // §3.1.2.6 defines it as "the OP does not support use of the
    // `registration` REQUEST PARAMETER (§7.2.1)" — not RFC 7591's dynamic
    // client registration. RFC 9101 does not define it at all.
    // MUT: oauth-registration-not-supported-misfiled (moving it back to
    // JAR_ERROR_CODES) reds this and the JAR set test below.
    expect([...OIDC_ERROR_CODES]).toEqual([
      "login_required",
      "consent_required",
      "interaction_required",
      "account_selection_required",
      "registration_not_supported",
    ]);
  });

  it("the family hand-off reasons are the whole WIRE vocabulary (ayane's 14 + unconfigured)", () => {
    // ayane's `OAuthError::as_str` (crates/core/src/auth.rs) writes these
    // straight into `?oauth_error=` on a 302 — all fifteen (the fourteen
    // `OAuthError::as_str` values plus `unconfigured`), including the
    // six its own SPA happened to fold into shared sentences. A host that
    // deletes its local dictionary for this table would otherwise turn a
    // real server reason ("store", "link_failed") into "Unknown".
    // MUT: oauth-handoff-wire-set-dropped.
    expect([...HIKARI_HANDOFF_ERROR_CODES]).toEqual([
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
    ]);
  });

  it("every code ayane can put on the wire resolves to its own sentence", () => {
    // The four CallbackProblem arms that map to a reason, plus the link and
    // store paths. MUT: oauth-wire-code-not-in-table — this is the migration
    // contract: after ayane drops `oauthErrorKey`, these must not read as
    // the generic sentence.
    const wire = [
      "denied",
      "state",
      "code",
      "binding",
      "mismatch_provider",
      "token",
      "identity",
      "unreachable",
      "unknown_provider",
      "not_configured",
      "unlinked",
      "already_linked",
      "link_failed",
      "store",
    ];
    for (const code of wire) {
      expect(isKnownOAuthErrorCode(code), code).toBe(true);
      const text = oauthErrorText(code);
      expect(text, code).not.toContain("Unknown sign-in error");
      expect(text.trim(), code).not.toBe(code);
    }
  });

  it("every relay-forwarded RFC code resolves to its own sentence", () => {
    // MUT: oauth-wire-code-not-in-table — dropping any one of the three sets
    // from KNOWN_OAUTH_ERROR_CODES reds a named code below (the assertion
    // message carries the code, so the report names the set).
    //
    // The same family as the hand-off case above, widened: a server-side
    // relay does not only forward hand-off reasons — a code a provider handed
    // IT (§5.2 on the token exchange), a code a resource endpoint returned on
    // a bearer-protected call (§6750), and the JAR set (§9101) all arrive on
    // the relay's own `error` field.
    //
    // The `request_not_supported_oidc` member is deliberately NOT here: no
    // server writes that spelling. It is a table member (see the two-key
    // case above), and its copy is pinned by the narrowed-code guards.
    const forwarded = [
      ...TOKEN_ENDPOINT_ERROR_CODES,
      ...JAR_ERROR_CODES,
      ...BEARER_ERROR_CODES,
    ];
    // Guard against a silently-empty list (a filter that stopped matching
    // reads as green): nine codes across the three sets (3 + 4 + 2 —
    // `registration_not_supported` is OIDC Core's, not RFC 9101's).
    expect(forwarded.length).toBe(9);
    for (const code of forwarded) {
      expect(isKnownOAuthErrorCode(code), code).toBe(true);
      const text = oauthErrorText(code);
      expect(text, code).not.toContain("Unknown sign-in error");
      expect(text.trim(), code).not.toBe(code);
      // …and the real translator path, with the same guarantee.
      const { t } = useI18n();
      expect(oauthErrorText(code, t), code).not.toContain("Unknown sign-in error");
    }
  });

  it("KNOWN_OAUTH_ERROR_CODES is the union without duplicates", () => {
    expect(KNOWN_OAUTH_ERROR_CODES.length).toBe(
      OAUTH_ERROR_CODES.length +
        OIDC_ERROR_CODES.length +
        1 + // OIDC_REQUEST_NOT_SUPPORTED_CODE
        TOKEN_ENDPOINT_ERROR_CODES.length +
        JAR_ERROR_CODES.length +
        BEARER_ERROR_CODES.length +
        HIKARI_HANDOFF_ERROR_CODES.length,
    );
    expect(new Set(KNOWN_OAUTH_ERROR_CODES).size).toBe(KNOWN_OAUTH_ERROR_CODES.length);
  });

  it("RFC 6749 §5.2 token-endpoint set is complete and correctly spelled", () => {
    // MUT: oauth-token-endpoint-set-dropped (removing invalid_grant from
    // TOKEN_ENDPOINT_ERROR_CODES) reds this. A relay reports invalid_grant
    // after a replayed code or an expired refresh token — dropping it turns
    // the user's most common retry reason into "Unknown sign-in error".
    expect([...TOKEN_ENDPOINT_ERROR_CODES]).toEqual([
      "invalid_client",
      "invalid_grant",
      "unsupported_grant_type",
    ]);
  });

  it("RFC 9101 JAR set is complete and correctly spelled", () => {
    // RFC 9101 §7 defines exactly four request-object errors. It does NOT
    // define `registration_not_supported` — that is OIDC Core's (see the OIDC
    // set test). A copy of the JAR list is what someone would add it to by
    // pattern-matching the name, so this pins the spec's actual membership.
    // MUT: oauth-jar-set-dropped (removing any member) reds this.
    expect([...JAR_ERROR_CODES]).toEqual([
      "invalid_request_uri",
      "invalid_request_object",
      "request_not_supported",
      "request_uri_not_supported",
    ]);
  });

  it("RFC 6750 bearer set is complete and correctly spelled", () => {
    // MUT: oauth-bearer-set-dropped (removing insufficient_scope) reds this.
    expect([...BEARER_ERROR_CODES]).toEqual(["invalid_token", "insufficient_scope"]);
  });

  it("RFC 9101 and OIDC both carry `request_not_supported`, under two keys", () => {
    // The one code two standards spell the same way. The dictionary has to
    // hold BOTH vocabularies, and one `hikari::oauthError.*` family cannot
    // hold one key twice — so the RFC 9101 spelling keeps the bare name and
    // the OIDC copy is namespaced. Carrying only one of them would silently
    // drop a real code from one of the two standards.
    // MUT: oauth-request-not-supported-oidc-dropped (deleting the namespaced
    // member) reds both assertions below.
    expect(JAR_ERROR_CODES).toContain("request_not_supported");
    expect(OIDC_REQUEST_NOT_SUPPORTED_CODE).toBe("request_not_supported_oidc");
    expect(KNOWN_OAUTH_ERROR_CODES).toContain("request_not_supported");
    expect(KNOWN_OAUTH_ERROR_CODES).toContain(OIDC_REQUEST_NOT_SUPPORTED_CODE);
    // Two distinct keys, not one key read twice.
    expect(oauthErrorKey("request_not_supported")).toBe(
      "hikari::oauthError.request_not_supported",
    );
    expect(oauthErrorKey(OIDC_REQUEST_NOT_SUPPORTED_CODE)).toBe(
      "hikari::oauthError.request_not_supported_oidc",
    );
  });

  it("no two RFC-derived codes share an English sentence", () => {
    // A code whose sentence is a verbatim copy of another code's sentence is
    // a code nobody wrote: the reader is told the wrong reason and sent to the
    // wrong fix. This is exactly how `request_not_supported_oidc` shipped as a
    // duplicate of `interaction_required` — the "none of it English" guard
    // below could not see it, because that guard compares each locale against
    // the en value and the en value itself was the wrong one.
    //
    // SCOPE: the RFC-derived sets only. Three hand-off reasons
    // (`unconfigured` / `unknown_provider` / `not_configured`) share one
    // sentence ON PURPOSE — they are one deployment-side misconfiguration the
    // server names three ways — and they predate this table's widening. A
    // repo-wide uniqueness rule would have to either fail on them or whitelist
    // them; scoping to the standards sets states the invariant without a
    // carve-out that someone later deletes.
    // MUT: oauth-two-codes-one-sentence (copying any RFC-derived code's en
    // sentence onto another) reds this and names both codes.
    const standards = [
      ...OAUTH_ERROR_CODES,
      ...OIDC_ERROR_CODES,
      OIDC_REQUEST_NOT_SUPPORTED_CODE,
      ...TOKEN_ENDPOINT_ERROR_CODES,
      ...JAR_ERROR_CODES,
      ...BEARER_ERROR_CODES,
    ];
    const seen = new Map<string, string>();
    const dupes: string[] = [];
    for (const code of standards) {
      const english = messageOf("en", `hikari::oauthError.${code}`);
      expect(english, `en lacks hikari::oauthError.${code}`).toBeTruthy();
      const previous = seen.get(english!);
      if (previous !== undefined) dupes.push(`${previous} === ${code}`);
      else seen.set(english!, code);
    }
    expect(dupes, "RFC-derived codes sharing one English sentence").toEqual([]);
    // The count assertion is what makes the map meaningful: with fewer
    // distinct sentences than codes, something above did not read the bundle.
    expect(seen.size).toBe(standards.length);
    expect(standards.length).toBe(22);

    // The sentence table has TWO English sources: the `en` bundle (read above
    // through `messageOf`) and the private `EN` map `oauthErrorText(code)`
    // falls back to when no translator is passed. They are independent
    // literals, so a sentence can be fixed in one and not the other and the
    // uniqueness check above — which only reads the bundle — stays green.
    // The no-translator read IS the `EN` value, so comparing the two read
    // paths per code pins the two sources together without exporting `EN`.
    // SCOPE: this pins the two ENGLISH sources only. Sentence uniqueness
    // across all eleven bundles is the sibling case below; this one covers
    // the no-translator `EN` fallback, which the bundle case cannot see.
    // MUT: oauth-en-and-bundle-drift (changing one code's sentence in `EN`
    // only) reds this and names the code.
    for (const code of KNOWN_OAUTH_ERROR_CODES) {
      expect(oauthErrorText(code), `EN vs en bundle drift at ${code}`).toBe(
        messageOf("en", `hikari::oauthError.${code}`),
      );
    }
  });

  it("no two RFC-derived codes share a sentence in any of the 11 locales", () => {
    // The English case above only reads `en`. The other ten bundles were
    // recorded as distinct (raw and normalised) in #1753 R3/R4 with nothing
    // asserting it, so a translator could copy one code's sentence onto
    // another in one locale and every existing case would stay green: the
    // "none of it English" case only asks whether each value differs from
    // the en one.
    //
    // One `it`, a loop over locales rather than eleven cases, on purpose: the
    // failure report names the locale, both codes and the shared sentence
    // either way, and one case lets the "every locale was actually read"
    // count sit in the same breath. Eleven cases could be half-deleted and
    // every survivor would still pass.
    //
    // Two rounds per locale, because a copy can be exact (raw) or "the same
    // words, re-keyed" (normalised) — both are one code reading as another.
    //
    // SCOPE: the RFC-derived sets only, exactly like the English case: three
    // hand-off reasons (`unconfigured` / `unknown_provider` / `not_configured`)
    // share one sentence on purpose — one deployment-side misconfiguration the
    // server names three ways.
    // MUT: oauth-locale-sentence-duplicated] (copying invalid_client's ja
    // sentence onto invalid_grant) reds this and names ja, both codes and the
    // sentence.
    const standards = [...WIDENED_CODES, ...OAUTH_ERROR_CODES, ...OIDC_ERROR_CODES];
    // The RFC-derived sets, in the same order as the English case. Built from
    // the exported constants, with the count asserted below so a set that
    // silently stopped contributing cannot shorten the scan.
    expect(new Set(standards).size).toBe(22);
    const colliding: string[] = [];
    const read: string[] = [];
    for (const locale of EXPECTED_LOCALES) {
      read.push(locale);
      const round = (fold: (text: string) => string): void => {
        const seen = new Map<string, string>();
        const found: string[] = [];
        for (const code of standards) {
          const message = messageOf(locale, `hikari::oauthError.${code}`);
          expect(message, `${locale} lacks hikari::oauthError.${code}`).toBeTruthy();
          const key = fold(message!);
          const previous = seen.get(key);
          if (previous !== undefined) found.push(`${previous} === ${code}`);
          else seen.set(key, code);
        }
        // Report the pair BEFORE the count, and in the assertion message
        // rather than only in the aggregate list: the count assertion is the
        // one that fires first, and "expected 21 to be 22" alone tells the
        // reader nothing about which two codes collided.
        expect(found, `${locale} codes sharing one sentence`).toEqual([]);
        colliding.push(...found.map((pair) => `${locale}: ${pair}`));
        // Same count discipline as the English case: a map shorter than the
        // set means the bundle was not read (or a duplicate slipped past the
        // assertion above, which cannot happen for a Map).
        expect(seen.size, `${locale} distinct sentences`).toBe(standards.length);
      };
      round((text) => text);
      round(normaliseSentence);
    }
    expect(colliding, "RFC-derived codes sharing one sentence, per locale").toEqual([]);
    expect(read, "every locale was read, not a subset").toEqual(EXPECTED_LOCALES);
  });

  it("every widened code has readable copy in all 11 locales, none of it English", () => {
    // Per-code, per-locale: this is the guard a key-parity check cannot be —
    // parity only says the key exists somewhere, not that its value is a
    // translation. A locale that received the English sentence as a
    // placeholder passes every existence check and ships English to a
    // Japanese reader.
    //
    // The non-English proof is "the value differs from the en value". It is
    // checked per locale rather than per code so that a code whose ten
    // translations all collapsed to one string still reds.
    // MUT: oauth-widened-locale-placeholder (copying the en sentence into
    // one locale's bundle) reds this.
    const en = (code: string) => messageOf("en", `hikari::oauthError.${code}`);
    for (const code of WIDENED_CODES) {
      const english = en(code);
      expect(english, `en lacks hikari::oauthError.${code}`).toBeTruthy();
      for (const locale of EXPECTED_LOCALES) {
        const message = messageOf(locale, `hikari::oauthError.${code}`);
        expect(message, `${locale} lacks hikari::oauthError.${code}`).toBeTruthy();
        expect(message, `${locale} ${code} echoes the code`).not.toBe(code);
        if (locale === "en") continue;
        expect(message, `${locale} ${code} is the English placeholder`).not.toBe(english);
      }
    }
  });

  it("every widened code reads as its own sentence, never the generic one", () => {
    // The whole point of widening: a forwarded §5.2 / 9101 / 6750 code must
    // not land in the "Unknown sign-in error (…)" branch.
    // MUT: oauth-widened-codes-fall-through (dropping a set from
    // KNOWN_OAUTH_ERROR_CODES while keeping its constant) reds this.
    const generic = oauthErrorText("no-such-code");
    for (const code of WIDENED_CODES) {
      expect(isKnownOAuthErrorCode(code), code).toBe(true);
      const text = oauthErrorText(code);
      expect(text, code).not.toBe(generic);
      expect(text, code).not.toContain("Unknown sign-in error");
      expect(text.trim(), code).not.toBe(code);
    }
    // And through the REAL translator, which is the path a host actually
    // takes (hikari's `t()` cannot interpolate, so a placeholder would leak).
    const { t } = useI18n();
    for (const code of WIDENED_CODES) {
      const line = oauthErrorText(code, t);
      expect(line, code).not.toContain("Unknown sign-in error");
      expect(line, code).not.toContain("{code}");
      expect(line, code).not.toContain("hikari::");
    }
  });

  it("every known code reads as a sentence, in all 11 locales", () => {
    // MUT: oauth-locale-entry-missing (deleting one locale's
    // hikari::oauthError.invalid_scope) — a missing entry silently falls
    // back to English at runtime, which is exactly what this guard catches.
    for (const locale of EXPECTED_LOCALES) {
      const keys = flatKeysOf(locale);
      for (const code of KNOWN_OAUTH_ERROR_CODES) {
        const key = `hikari::oauthError.${code}`;
        expect(keys.has(key), `${locale} lacks ${key}`).toBe(true);
        const message = messageOf(locale, key);
        // A message that merely repeats the code is not "readable": the
        // whole point of the table is that no screen shows a raw code.
        expect(message, `${locale} ${key} is empty`).toBeTruthy();
        expect(message, `${locale} ${key} echoes the code`).not.toBe(code);
      }
      // The generic entry is what an unknown code falls back to; without it
      // the fallback would itself render as a missing key.
      expect(keys.has("hikari::oauthError.unknown"), `${locale} lacks the generic entry`).toBe(true);
    }
  });

  it("NO bundled sentence carries a {code} placeholder, in any locale", () => {
    // The code rides as a suffix composed by oauthErrorText, never as template
    // text: hikari's own `t()` does not interpolate, so a placeholder would
    // surface literally on the screen of the host this table exists for
    // (2026-12-04 review, S3-1). MUT: oauth-placeholder-returns.
    for (const locale of EXPECTED_LOCALES) {
      for (const code of KNOWN_OAUTH_ERROR_CODES) {
        expect(messageOf(locale, `hikari::oauthError.${code}`), `${locale} ${code}`).not.toContain(
          "{code}",
        );
      }
      expect(messageOf(locale, "hikari::oauthError.unknown"), locale).not.toContain("{code}");
    }
  });

  it("no locale carries a key the table does not know (no stale family)", () => {
    // The reverse parity direction: a `hikari::oauthError.*` key left behind
    // after a code is renamed is dead weight that hides a half-finished
    // migration. The en bundle is the authority for the family's shape.
    const known = new Set([
      ...KNOWN_OAUTH_ERROR_CODES.map((code) => `hikari::oauthError.${code}`),
      "hikari::oauthError.unknown",
    ]);
    for (const locale of EXPECTED_LOCALES) {
      const stray = [...flatKeysOf(locale)]
        .filter((key) => key.startsWith("hikari::oauthError."))
        .filter((key) => !known.has(key));
      expect(stray, locale).toEqual([]);
    }
  });
});

describe("oauth error codes / oauthErrorText", () => {
  it("a known code renders its own sentence (English default)", () => {
    // MUT: oauth-known-falls-through (returning the generic sentence for a
    // known code) — a cancelled sign-in would read as "Unknown sign-in
    // error (access_denied)".
    const text = oauthErrorText("access_denied");
    expect(text).toContain("cancelled");
    expect(text).not.toContain("access_denied");
    expect(text).not.toContain("Unknown");
  });

  it("every known code renders a sentence distinct from the generic one", () => {
    const generic = oauthErrorText("no-such-code");
    for (const code of KNOWN_OAUTH_ERROR_CODES) {
      const text = oauthErrorText(code);
      expect(text, code).not.toBe(generic);
      expect(text, code).not.toContain("Unknown sign-in error");
      // The raw wire literal is never the whole message.
      // MUT: oauth-known-echoes-code (copying the code into its own entry).
      expect(text.trim(), code).not.toBe(code);
    }
  });

  it("an unknown code keeps the code in the generic sentence", () => {
    // MUT: oauth-unknown-code-swallowed (returning a bare "Something went
    // wrong") — the user then cannot report anything, and nobody can tell
    // which provider code broke.
    expect(oauthErrorText("xyz123")).toBe("Unknown sign-in error (xyz123)");
  });

  it("empty / 'null' / 'undefined' codes still produce the generic sentence", () => {
    // Servers write `error=null` literally. The line never degrades to a
    // bare "()" or an empty card body: the null-ish spellings read as text,
    // the empty string adds nothing at all.
    // The null-ish spellings are ABSENT codes, not evidence: a screen that
    // prints "(null)" teaches the user nothing to report.
    for (const code of ["null", "undefined"]) {
      expect(oauthErrorText(code)).toBe("Unknown sign-in error");
    }
    // MUT: oauth-empty-code-bracketed (an empty value rendering "()").
    expect(oauthErrorText("")).toBe("Unknown sign-in error");
    expect(oauthErrorText("   ")).toBe("Unknown sign-in error");
  });

  it("a translator is consulted with the code's key and the English fallback", () => {
    const calls: Array<[string, string, Record<string, unknown> | undefined]> = [];
    const t = (key: string, fallback: string, named?: Record<string, unknown>) => {
      calls.push([key, fallback, named]);
      return `T:${key}`;
    };
    expect(oauthErrorText("invalid_scope", t)).toBe("T:hikari::oauthError.invalid_scope");
    expect(calls[0]![0]).toBe("hikari::oauthError.invalid_scope");
    // The fallback handed to `t` is the English sentence: a host catalog
    // that lacks the key still renders prose, not the key.
    expect(calls[0]![1]).toContain("asked for more");

    // The generic branch also goes through `t` — and its result is completed
    // with the code HERE, so a translator that cannot interpolate still
    // renders a diagnosable line.
    expect(oauthErrorText("brand_new_code", t)).toBe(
      "T:hikari::oauthError.unknown (brand_new_code)",
    );
    // MUT: oauth-generic-uses-template (handing `{code}` to the translator
    // as template text) — hikari's real `t()` cannot fill it.
    expect(calls[1]![1]).not.toContain("{code}");
  });

  it("hikari's own translator resolves all 11 locales from the real bundle", () => {
    // The end-to-end proof: the table's keys exist where the component will
    // actually read them. `useI18n` is a module singleton over the locale
    // modules — whatever it returns for a key IS what ships.
    const { t } = useI18n();
    // MUT: oauth-key-prefix-drift (renaming the flat family to
    // `hikari::oauthErrors.*` in the code but not the bundles) — every key
    // below would then fall back to the English string.
    expect(t("hikari::oauthError.access_denied", "MISSING")).not.toBe("MISSING");
    expect(t("hikari::oauthError.unknown", "MISSING")).not.toBe("MISSING");
    for (const code of KNOWN_OAUTH_ERROR_CODES) {
      expect(t(`hikari::oauthError.${code}`, "MISSING"), code).not.toBe("MISSING");
    }
  });
});

describe("oauth error codes / the table vs the audit's literal list", () => {
  it("the i18n audit's literal family equals this table's closed set", () => {
    // i18n/usageSurface.test.ts cannot import this module (an import would
    // let the audit agree with a table that lost a code), so it spells the
    // family out. Two literal copies drift; this compares them, and the
    // direction that matters is both: a code added here must be added there,
    // and a code dropped there must be dropped here.
    // MUT: oauth-family-audit-drift (adding a code to the table alone).
    expect(FAMILY_LITERAL.sort()).toEqual([...KNOWN_OAUTH_ERROR_CODES, "unknown"].sort());
  });
});

describe("oauth error codes / the REAL translator", () => {
  it("hikari's own t() never leaves a {code} literal on screen", () => {
    // The end-to-end shape: a host calls oauthErrorText(code, useI18n().t).
    // `t` does not interpolate named params, so any sentence that still had
    // a placeholder would print it verbatim — the defect this pins.
    const { t } = useI18n();
    // MUT: oauth-placeholder-returns (restoring "{code}" in the unknown
    // bundle entry or in EN_UNKNOWN) makes the unknown branches below red.
    expect(oauthErrorText("xyz123", t)).not.toContain("{code}");
    expect(oauthErrorText("xyz123", t)).toContain("xyz123");
    expect(oauthErrorLine("xyz123", t)).not.toContain("{code}");
    expect(oauthErrorLine("xyz123", t)).toContain("xyz123");
    // And no known code's sentence carries one either.
    for (const code of KNOWN_OAUTH_ERROR_CODES) {
      expect(oauthErrorText(code, t), code).not.toContain("{code}");
      expect(oauthErrorText(code, t), code).not.toContain("hikari::");
    }
  });

  it("a merchant-typed code cannot inject markup — the line stays text", () => {
    // The code is attacker-controlled (it comes from a URL). Both branches
    // are plain strings handed to a text node; the test pins that the code
    // is never interpreted, only appended.
    const line = oauthErrorLine("<img src=x onerror=alert(1)>");
    expect(line).toContain("<img src=x onerror=alert(1)>");
    expect(line.startsWith("Unknown sign-in error (")).toBe(true);
    // MUT: oauth-code-normalised-on-output (printing the folded lookup form
    // would silently rewrite the evidence the user reports).
    expect(oauthErrorLine(" XYZ123 ")).toContain("XYZ123");
  });
});

describe("oauth error codes / sloppy wire spellings", () => {
  it("surrounding whitespace and ASCII case are folded for lookup only", () => {
    // A provider (or a proxy) can hand back `+access_denied+` or
    // `Access_Denied`; the RFC spells every code lower case, so folding is
    // loss-free. MUT: oauth-no-normalise — without it these fall to the
    // generic branch and a cancelled sign-in reads as a bug.
    expect(oauthErrorText(" Access_Denied ")).toBe(oauthErrorText("access_denied"));
    expect(oauthErrorText("ACCESS_DENIED")).toBe(oauthErrorText("access_denied"));
    expect(isKnownOAuthErrorCode(" access_denied ")).toBe(true);
    expect(isKnownOAuthErrorCode("Access_Denied")).toBe(true);
    expect(oauthErrorKey("Access_Denied")).toBe("hikari::oauthError.access_denied");
    // ...and the LINE still shows only the sentence; the raw spelling stays
    // available from oauthErrorCodeLabel for the host's own logging.
    expect(oauthErrorLine("Access_Denied")).toBe(oauthErrorText("access_denied"));
    expect(oauthErrorCodeLabel(" Access_Denied ")).toBe("Access_Denied");
  });

  it("folding does not invent matches: a genuinely unknown code stays unknown", () => {
    expect(oauthErrorText("access_denied_typo")).toContain("Unknown sign-in error");
    expect(isKnownOAuthErrorCode("not_a_real_code")).toBe(false);
  });
});

describe("oauth error codes / copy consistency", () => {
  it("`binding` names the BROWSER, not the account, in every locale", () => {
    // kirino mints BindingMismatch when a bound attempt comes back from a
    // different browser (src/auth/passport/oauth.rs: the browser_binding
    // check, the login-CSRF defence). The English sentence says "another
    // browser session"; a translation that says "cannot link this identity
    // to your account" describes a DIFFERENT reason and would send the user
    // to the wrong remedy. MUT: oauth-binding-locale-drift (one locale
    // reverted to the old linking wording).
    const en = messageOf("en", "hikari::oauthError.binding") ?? "";
    expect(en.toLowerCase()).toContain("browser");
    for (const locale of EXPECTED_LOCALES) {
      const message = messageOf(locale, `hikari::oauthError.binding`) ?? "";
      expect(message, locale).toBeTruthy();
      // The browser word is what the copy has to carry; each locale spells
      // it its own way, so the check is per-locale rather than substring-of-en.
      const browserWord: Record<string, string> = {
        en: "browser",
        de: "Browser",
        fr: "navigateur",
        es: "navegador",
        pt: "navegador",
        ru: "браузер",
        ja: "ブラウザー",
        ko: "브라우저",
        ar: "متصفح",
        "zh-Hans": "浏览器",
        "zh-Hant": "瀏覽器",
      };
      expect(message, locale).toContain(browserWord[locale]!);
    }
  });
});

describe("oauth error codes / key, label, line and query helpers", () => {
  it("oauthErrorKey maps known codes to their entry and unknown ones to the generic", () => {
    expect(oauthErrorKey("server_error")).toBe("hikari::oauthError.server_error");
    // MUT: oauth-key-unknown-not-generic (an unknown code mapping to its own
    // fabricated key renders the raw key on screen).
    expect(oauthErrorKey("wat")).toBe("hikari::oauthError.unknown");
  });

  it("isKnownOAuthErrorCode is a real type guard over the whole union", () => {
    for (const code of KNOWN_OAUTH_ERROR_CODES) {
      expect(isKnownOAuthErrorCode(code), code).toBe(true);
    }
    // Sloppy but unambiguous wire spellings fold to a known code; a typo
    // and a fragment do not.
    for (const code of ["", "invalid_request_typo", "denied2", "xyz"]) {
      expect(isKnownOAuthErrorCode(code), code).toBe(false);
    }
    expect(isKnownOAuthErrorCode("Access_Denied")).toBe(true);
    expect(isKnownOAuthErrorCode(" invalid_request ")).toBe(true);
  });

  it("oauthErrorCodeLabel prints the raw code and blanks the absent ones", () => {
    // The diagnostic half: the raw wire value, untranslated.
    // MUT: oauth-label-prettified (mapping the code through the table).
    expect(oauthErrorCodeLabel("xyz123")).toBe("xyz123");
    // MUT: oauth-label-prints-null (a literal `null` reaching the screen as
    // the word "null" — the classic server-quirk artefact).
    for (const blank of ["", "null", "undefined"]) {
      expect(oauthErrorCodeLabel(blank)).toBe("");
    }
  });

  it("oauthErrorLine appends the raw code only when the table does not know it", () => {
    expect(oauthErrorLine("access_denied")).toBe(oauthErrorText("access_denied"));
    // An unknown code carries its raw label once, in brackets — a second
    // copy after the delimiter would read as two different codes.
    // MUT: oauth-line-drops-unknown-code (forgetting the code entirely is
    // the "one line" variant a card actually renders).
    expect(oauthErrorLine("xyz123")).toBe("Unknown sign-in error (xyz123)");
    expect(oauthErrorLine("")).not.toMatch(/ · $/);
    // A folded-KNOWN code renders its sentence alone: the spelling is
    // diagnostic, not actionable, and a second copy reads as two codes.
    // MUT: oauth-folded-known-tail (re-adding ` · <raw>` for a folded hit —
    // this assertion is the only thing that sees it).
    expect(oauthErrorLine("Access_Denied")).toBe(oauthErrorText("access_denied"));
    expect(oauthErrorLine(" Access_Denied ")).not.toContain("·");
    expect(oauthErrorLine("Access_Denied")).not.toContain("Access_Denied");
  });

  it("oauthErrorCodeFromQuery reads RFC 6749 `error` then the family's `oauth_error`", () => {
    // MUT: oauth-query-order (preferring oauth_error over error would let a
    // stale relay reason mask the provider's own code).
    expect(oauthErrorCodeFromQuery("?code=abc&error=access_denied&state=s1")).toBe("access_denied");
    expect(oauthErrorCodeFromQuery("?oauth_error=unlinked")).toBe("unlinked");
    expect(oauthErrorCodeFromQuery("code=abc&error=invalid_scope")).toBe("invalid_scope");
    expect(oauthErrorCodeFromQuery("?error=")).toBe("");
    expect(oauthErrorCodeFromQuery("?code=abc")).toBe("");
    expect(oauthErrorCodeFromQuery("")).toBe("");
  });

  it("a callback carrying BOTH wins on `error`: the provider outranks the relay", () => {
    // The relay appends its own `oauth_error` to the provider's redirect, so
    // a URL with both is the normal case for a refused provider hop.
    // MUT: oauth-query-both (reading oauth_error first) — this it() is the
    // one that pins the priority; the per-name cases above cannot.
    expect(oauthErrorCodeFromQuery("?oauth_error=unconfigured&error=access_denied")).toBe(
      "access_denied",
    );
    expect(oauthErrorCodeFromQuery("?error=access_denied&oauth_error=unconfigured")).toBe(
      "access_denied",
    );
  });

  it("oauthErrorCodeFromQuery percent-decodes what the server wrote", () => {
    // A provider that URI-encodes its code must still match the table.
    expect(oauthErrorCodeFromQuery("?error=access%5Fdenied")).toBe("access_denied");
  });
});
