// AI-generated: developed with the DeepSeek Harness agent (DeepSeek V4.1),
// directed and reviewed by the lead agent — SySL-1.0 §2.3 disclosure.

/**
 * The provider sign-in error codes, readable — one table for the whole
 * family.
 *
 * Every front end that finishes an OAuth / OIDC hand-off receives one of two
 * vocabularies on the wire and, until now, each one invented its own answer:
 * a raw server code (`unlinked`, `already_linked`), or a raw
 * authorization-server code (`access_denied`, `invalid_scope`). Both were
 * pasted into sentences ("Sign-in failed: access_denied") or dropped.
 *
 * This module is the single dictionary for both. The RFC 6749 §4.1.2.1 set
 * (plus the OpenID Connect Core §3.1.2.6 extensions) is the normative base;
 * the family's own hand-off reasons (the fourteen values ayane's backend
 * writes into `?oauth_error=`) share the same table, because a user sees one
 * failure and should read one kind of sentence whatever layer produced it.
 *
 * Three more RFC sets ride along, because a relay forwards them through its
 * own `error` field and a forwarded code must not read as "unknown": RFC 6749
 * §5.2 (token endpoint), RFC 9101 (JAR request objects) and RFC 6750 (bearer
 * tokens). See {@link TOKEN_ENDPOINT_ERROR_CODES}, {@link JAR_ERROR_CODES}
 * and {@link BEARER_ERROR_CODES}. OIDC Core's own `registration_not_supported`
 * sits in {@link OIDC_ERROR_CODES}; its copy of RFC 9101's
 * `request_not_supported` is carried as
 * {@link OIDC_REQUEST_NOT_SUPPORTED_CODE}.
 *
 * The two rules a code table has to keep:
 *
 * - **Every known code reads as a sentence**, never as the code.
 * - **An unknown code does not vanish.** It falls back to a generic
 *   sentence that KEEPS THE CODE (`Unknown sign-in error (xyz123)`), because
 *   a support call that says "it said xyz123" is diagnosable and one that
 *   says "it failed" is not. Failing open is about not swallowing, not about
 *   hiding. The code rides as a suffix the function composes, never as a
 *   `{code}` placeholder in the bundle — hikari's own `t()` does not
 *   interpolate, so a placeholder would surface literally.
 *
 * The table is data, not copy: each entry names an i18n key, and every key
 * exists in all 11 hikari locales (`hikari::oauthError.*`).
 *
 * ```tsx
 * import { oauthErrorText, useI18n } from "@celestia-island/hikari";
 *
 * // inside a component: read hikari's own locale context
 * const { t } = useI18n();
 * const text = oauthErrorText(errorCodeFromQuery, t);
 *
 * // outside one: the same call with no translator renders English
 * const plain = oauthErrorText("access_denied");
 * ```
 */

/** RFC 6749 §4.1.2.1 authorization-error codes. */
export const OAUTH_ERROR_CODES = [
  "invalid_request",
  "unauthorized_client",
  "access_denied",
  "unsupported_response_type",
  "invalid_scope",
  "server_error",
  "temporarily_unavailable",
] as const;

/** OpenID Connect Core §3.1.2.6 additions to the RFC 6749 error set.
 *
 *  `registration_not_supported` lives here, not in RFC 9101: OIDC Core
 *  §3.1.2.6 defines it as "the OP does not support use of the `registration`
 *  request parameter (§7.2.1)" — a REQUEST PARAMETER, not RFC 7591's dynamic
 *  client registration. Different failure, different fix, so the copy says
 *  "registration parameter" rather than "dynamic registration". */
export const OIDC_ERROR_CODES = [
  "login_required",
  "consent_required",
  "interaction_required",
  "account_selection_required",
  "registration_not_supported",
] as const;

/** OpenID Connect Core §3.1.2.6's copy of RFC 9101's `request_not_supported`.
 *
 *  Both standards say "the server does not support the `request` parameter",
 *  but they are different servers and different parameters in the flow: RFC
 *  9101's OAuth error is the AUTHORIZATION SERVER refusing a JAR request
 *  object, while OIDC Core's is the PROVIDER refusing the `request` parameter
 *  (OIDC Core §6.1). Same remedy, same spelling — and one
 *  `hikari::oauthError.*` family cannot hold one key twice — so the OIDC
 *  member is namespaced as `request_not_supported_oidc` while the RFC 9101
 *  spelling stays the bare `request_not_supported` carved into
 *  {@link JAR_ERROR_CODES}.
 *
 *  The namespaced form is a TABLE member, not a wire value: no provider
 *  writes `request_not_supported_oidc` into `?error=`. It is kept because a
 *  host that deletes its local dictionary in favour of this one must be able
 *  to read BOTH vocabularies — and because {@link isKnownOAuthErrorCode}
 *  folding it to the generic sentence would be a silent regression for any
 *  host that already normalises the OIDC spelling. */
export const OIDC_REQUEST_NOT_SUPPORTED_CODE = "request_not_supported_oidc" as const;

/** RFC 6749 §5.2 token-endpoint errors.
 *
 *  A relay that exchanges the code server-side never puts these on the
 *  redirect itself — it surfaces them through its own `error` field — but
 *  providers do forward them, and a forwarded §5.2 code must read as a
 *  sentence rather than as "unknown". `invalid_grant` in particular is the
 *  one a relay reports after a code was replayed or a refresh token expired,
 *  which is exactly the case a user needs a recovery instruction for. */
export const TOKEN_ENDPOINT_ERROR_CODES = [
  "invalid_client",
  "invalid_grant",
  "unsupported_grant_type",
] as const;

/** RFC 9101 (JAR — JWT-Secured Authorization Request) request-object errors.
 *
 *  RFC 9101 §7 defines exactly four of these — the three below plus
 *  `invalid_request_uri`. They describe a *signed request object* the client
 *  handed the authorization endpoint: one fetched from `request_uri`, one
 *  passed inline, or the server's refusal to take either. They are
 *  configuration diagnoses, not user mistakes — the copy says so.
 *
 *  `registration_not_supported` is NOT here: RFC 9101 does not define it
 *  (it appears nowhere in that document). It belongs to OpenID Connect Core
 *  and is carried in {@link OIDC_ERROR_CODES}. */
export const JAR_ERROR_CODES = [
  "invalid_request_uri",
  "invalid_request_object",
  "request_not_supported",
  "request_uri_not_supported",
] as const;

/** RFC 6750 (bearer tokens) errors a resource endpoint returns.
 *
 *  A sign-in flow only meets these when a host redeems a bearer-protected
 *  resource during the hand-off; they ride on the same table because the
 *  screen is the same screen. */
export const BEARER_ERROR_CODES = [
  "invalid_token",
  "insufficient_scope",
] as const;

/** The family hand-off reasons: what the relay layer writes into
 *  `?oauth_error=` when the provider round-trip breaks.
 *
 *  This is the WIRE vocabulary, not one front end's subset: it is ayane's
 *  `OAuthError::as_str` (crates/core/src/auth.rs) emitted verbatim into a
 *  302 — all fourteen reasons, including the ones ayane's own SPA happened
 *  to fold into a shared sentence (`code`, `mismatch_provider`, `token`,
 *  `identity`, `link_failed`, `store`). A host that deletes its local
 *  dictionary in favour of this table must not lose the ability to read a
 *  reason the server really sends. `unconfigured` is the one member no
 *  server emits today; it stays because deployed front ends pass it. */
export const HIKARI_HANDOFF_ERROR_CODES = [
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
] as const;

/** Every code {@link oauthErrorText} names; anything else takes the
 *  keep-the-code generic sentence.
 *
 *  The RFC-derived members are carved by the spec that produces them — the
 *  §4.1.2.1 base, the OpenID Connect Core §3.1.2.6 additions (its own
 *  `registration_not_supported` plus the namespaced copy of RFC 9101's
 *  `request_not_supported`), then the three sets a relay forwards from the
 *  layers behind the redirect: §5.2 (token endpoint), RFC 9101 (request
 *  objects) and RFC 6750 (bearer). */
export const KNOWN_OAUTH_ERROR_CODES = [
  ...OAUTH_ERROR_CODES,
  ...OIDC_ERROR_CODES,
  OIDC_REQUEST_NOT_SUPPORTED_CODE,
  ...TOKEN_ENDPOINT_ERROR_CODES,
  ...JAR_ERROR_CODES,
  ...BEARER_ERROR_CODES,
  ...HIKARI_HANDOFF_ERROR_CODES,
] as const;

export type OAuthErrorCode = (typeof KNOWN_OAUTH_ERROR_CODES)[number];

/** The parameter names an authorization response / a front end query can
 *  carry the code under. A front end reads both spellings, so it does not
 *  have to decide which layer wrote the URL. */
const CODE_PARAMS = ["error", "oauth_error"] as const;

/** The generic sentence for a code this table does not know. The `{code}`
 *  placeholder is filled with the code itself — see the module note. */
const UNKNOWN_KEY = "hikari::oauthError.unknown";

function entryKey(code: OAuthErrorCode): string {
  return `hikari::oauthError.${code}`;
}

/** The English sentence. Also the `t()` fallback, so a host whose i18n
 *  catalog never merged the `hikari::` keys still reads a sentence. */
const EN: Record<OAuthErrorCode, string> = {
  invalid_request:
    "The sign-in request was rejected as malformed. Start the sign-in again.",
  unauthorized_client:
    "This application is not allowed to use this sign-in method. Ask an administrator to check the client registration.",
  access_denied: "The sign-in was cancelled. Try again when you are ready.",
  unsupported_response_type:
    "The provider does not support the sign-in response this application asked for. This is a configuration problem on our side.",
  invalid_scope:
    "This application asked for more than the provider allows. Ask an administrator to review the requested scopes.",
  server_error:
    "The provider ran into an internal error. Wait a moment and try again.",
  temporarily_unavailable:
    "The provider is temporarily unavailable. Try again in a few minutes.",
  login_required:
    "You need to sign in with the provider before continuing.",
  consent_required:
    "The provider needs your consent before it can share your account. Sign in again and approve the request.",
  interaction_required:
    "The provider needs more information from you before the sign-in can finish. Sign in again to continue.",
  account_selection_required:
    "Choose the account the provider should sign you in with.",
  invalid_client:
    "The provider did not accept this application's client credentials. Ask an administrator to check the client registration and its secret.",
  invalid_grant:
    "The provider rejected the grant this sign-in used — it is expired, already used, or was never issued for this application. Start the sign-in again.",
  unsupported_grant_type:
    "This application asked for a grant type the provider does not support. This is a configuration problem on our side.",
  invalid_request_uri:
    "The provider could not fetch this sign-in's request object from the address it was given. Start the sign-in again.",
  invalid_request_object:
    "The provider could not read this sign-in's signed request object. This is a configuration problem on our side.",
  request_not_supported:
    "The provider does not accept signed request objects at all. This is a configuration problem on our side.",
  request_uri_not_supported:
    "The provider does not fetch request objects from a URL. This is a configuration problem on our side.",
  registration_not_supported:
    "The provider does not accept the registration request parameter. This is a configuration problem on our side.",
  request_not_supported_oidc:
    "The provider does not accept the way this sign-in carried its request. This is a configuration problem on our side.",
  invalid_token:
    "The provider rejected the access token for this sign-in. Start the sign-in again.",
  insufficient_scope:
    "The access token does not cover what this sign-in asked for. Sign in again and approve the requested permissions.",
  denied: "The sign-in was declined. Try again, or use another account.",
  state:
    "This sign-in response is no longer valid, usually because it took too long. Start the sign-in again.",
  code:
    "The provider did not return the authorization code this sign-in needs. Start the sign-in again.",
  binding:
    "This sign-in was started in another browser session. Start it again in this window.",
  mismatch_provider:
    "The provider answered for a different account than the one that started the sign-in. Start it again.",
  token:
    "The provider's answer could not be verified. Start the sign-in again.",
  identity:
    "The provider returned no usable identity for this account. Ask an administrator to check the provider configuration.",
  unlinked: "This identity is not linked to any account yet.",
  unreachable:
    "The identity provider could not be reached. Try again in a moment.",
  already_linked:
    "This identity is already linked to another account. Sign in to that account, or unlink it first.",
  link_failed:
    "The identity could not be linked to this account. Try again, or ask an administrator to check the link configuration.",
  store:
    "The sign-in could not be saved on our side. Try again in a moment.",
  unconfigured:
    "This sign-in method is not configured for this deployment. Ask an administrator to finish the setup.",
  unknown_provider:
    "This sign-in method is not configured for this deployment. Ask an administrator to finish the setup.",
  not_configured:
    "This sign-in method is not configured for this deployment. Ask an administrator to finish the setup.",
};

const EN_UNKNOWN = "Unknown sign-in error";

/** A translator in the shape of `useI18n().t` (and of
 *  `formatRelativeTime`'s — one translator contract in this package). No
 *  bundled sentence needs interpolation, so a plain two-argument `t` is
 *  enough; `named` exists for hosts that forward their own catalogs. */
export type OAuthErrorTranslate = (
  key: string,
  fallback: string,
  named?: Record<string, unknown>,
) => string;

/** Is `code` one this table names? Accepts the wire's sloppy spellings
 *  (`" access_denied "`, `"Access_Denied"`); see
 *  {@link normalizeOauthErrorCode}. */
export function isKnownOAuthErrorCode(code: string): code is OAuthErrorCode {
  return knownCode(code) !== null;
}

/** The lookup form of a wire code: surrounding whitespace trimmed, ASCII
 *  case folded. A query value arrives as `+access_denied+` or
 *  `Access_Denied` more often than it should — the RFC spells every code in
 *  lower case, so folding is loss-free for the normative set, and the six
 *  family reasons are lower case snake_case too. The raw value is still what
 *  the screen PRINTS (see {@link oauthErrorCodeLabel}): normalising the look
 *  must not rewrite the evidence. */
export function normalizeOauthErrorCode(code: string): string {
  return code.trim().toLowerCase();
}

/** Is `code` one this table names? Accepts the wire's sloppy spellings. */
function knownCode(code: string): OAuthErrorCode | null {
  const normalized = normalizeOauthErrorCode(code);
  return (KNOWN_OAUTH_ERROR_CODES as readonly string[]).includes(normalized)
    ? (normalized as OAuthErrorCode)
    : null;
}

/** The i18n key the readable sentence for `code` lives under. An unknown
 *  code maps to the generic key (its sentence is completed with the code by
 *  {@link oauthErrorText}). */
export function oauthErrorKey(code: string): string {
  const known = knownCode(code);
  return known ? entryKey(known) : UNKNOWN_KEY;
}

/** The readable sentence for a provider / hand-off error code.
 *
 *  Known code → its own sentence, translated by `t` when one is passed and
 *  English (the `t` fallback) otherwise. Unknown code — including the empty
 *  string and the literal `null` some servers write — → the generic
 *  sentence, and the code is NEVER dropped: it is appended by
 *  {@link oauthErrorCodeLabel}, because the bundled sentences carry no
 *  placeholder for it.
 *
 *  That last part is deliberate (2026-12-04 review, S3-1): hikari's own
 *  `useI18n().t` does NOT interpolate named params, so a `{code}`
 *  placeholder in the bundle would render literally on screen for every
 *  host that passes `t` — the exact case this component exists to serve.
 *  The code therefore travels as a SUFFIX composed here, not as template
 *  text: {@link oauthErrorText} can never return a `{code}` literal, with
 *  or without a translator. */
export function oauthErrorText(code: string, t?: OAuthErrorTranslate): string {
  const known = knownCode(code);
  if (known) {
    return t ? t(entryKey(known), EN[known]) : EN[known];
  }
  const generic = t ? t(UNKNOWN_KEY, EN_UNKNOWN) : EN_UNKNOWN;
  const label = oauthErrorCodeLabel(code);
  return label ? `${generic} (${label})` : generic;
}

/** The separator a host can use when it puts {@link oauthErrorCodeLabel}
 *  beside a sentence itself (`oauthErrorText(code, t) + OAUTH_ERROR_CODE_DELIMITER +
 *  oauthErrorCodeLabel(code)`). `oauthErrorLine` does not need it: a known
 *  code renders its sentence alone, and an unknown one is completed inside
 *  the sentence. Chosen so the value survives copy/paste into a ticket. */
export const OAUTH_ERROR_CODE_DELIMITER = " · ";

/** The code as the screen should print it — the RAW wire value (not the
 *  trimmed / folded lookup form), never a translation and never a prettified
 *  guess, with transport whitespace trimmed off the ends. This is the
 *  diagnostic half of {@link oauthErrorText}: a host that shows "Something
 *  went wrong" plus this label has shown both halves of the contract. An
 *  empty, blank or `null` code has nothing to print and yields the empty
 *  string. */
export function oauthErrorCodeLabel(code: string): string {
  const trimmed = code.trim();
  return trimmed === "" || trimmed === "null" || trimmed === "undefined" ? "" : trimmed;
}

/** One line for a screen that has room for a sentence and wants the code
 *  beside it. A KNOWN code renders its sentence alone — including a known
 *  code that arrived in a sloppy spelling (`"Access_Denied"`): the reader
 *  needs the recovery instruction, and the spelling is diagnostic, not
 *  actionable. An UNKNOWN code is the only one that appends anything, and
 *  it carries the raw value so the line stays reportable.
 *
 *  Adding a second copy of a code does nothing for the reader and reads as
 *  two different codes; the raw spelling stays available from
 *  {@link oauthErrorCodeLabel} for whatever the host logs. */
export function oauthErrorLine(code: string, t?: OAuthErrorTranslate): string {
  // The unknown branch already folds the label into the sentence brackets
  // (see oauthErrorText), so there is nothing left to append here.
  return oauthErrorText(code, t);
}

/** Pull the provider error code out of a callback URL's query string (or a
 *  bare query string). Reads `error` first — the RFC 6749 name — then the
 *  family's `oauth_error`. Returns the empty string when neither is
 *  present, so callers can branch on one falsy check.
 *
 *  This is a READER, not a validator: the value is returned verbatim, and
 *  {@link oauthErrorText} is what makes it safe to render (both branches
 *  are plain strings; the code only ever appears as the bracketed suffix of
 *  the generic sentence, inside a text node). */
export function oauthErrorCodeFromQuery(query: string): string {
  const raw = query.startsWith("?") ? query.slice(1) : query;
  if (raw === "") return "";
  const params = new URLSearchParams(raw);
  for (const name of CODE_PARAMS) {
    const value = params.get(name);
    if (value !== null && value !== "") return value;
  }
  return "";
}
