---
title: Login Modes
icon: git-fork
component:
  layer: layer3
  group: auth-identity
  order: 604
  vue: HkLoginFlow
  parent: login-flow
---

# Login Modes

Hikari ships one sign-in flow (`HkLoginFlow`) and three things around it that let every Celestia front end mount the same login UI from the server's login-policy document: a discovery adapter, a hand-off screen, and link-capable channel rows.

```mermaid
flowchart LR
  D[Login-policy document] --> A[hkLoginPlanFromDiscovery]
  A -->|local / federated| F[HkLoginFlow]
  A -->|relay| S[HkAuthHandoff status=redirecting]
  S --> R[Central sign-in]
  R -->|callback| C[HkAuthHandoff status=completing]
  C -->|ok| O[HkAuthHandoff status=success]
  C -->|error| X[HkAuthHandoff status=failed / expired]
  C -->|signed in, no access| F[HkAuthHandoff status=forbidden]
```

## The three modes

| Mode | Password form | Provider rows | What the host mounts |
| --- | --- | --- | --- |
| `local` | One credentials channel | Every non-`oauth` kind of entrance (today `passkey`, `custom`) | `HkLoginFlow` with a single channel — no segment group |
| `federated`, `password: true` | One credentials channel | Every method (`oauth`, `passkey`, `custom`) becomes its own `sso` channel, beside the credentials one — nothing is stacked under a form | `HkLoginFlow` with one channel per method, the credentials channel first |
| `federated`, `password: false` | None | Every method becomes its own `sso` channel | `HkLoginFlow` with one channel per method |
| `relay` | None | None | **No `HkLoginFlow`** — `HkAuthHandoff` redirects to the central sign-in |

## Discovery adapter

`loginDiscovery.ts` is a set of pure functions: no reactivity, no endpoint, no URL building. The types mirror the wire document (`version`, `mode`, `password`, `methods[]`, `relay`) field for field.

```tsx
import {
  hkLoginPlanFromDiscovery,
  type HkLoginDiscovery,
  type HkLoginPlan,
} from "@celestia-island/hikari";

// Whatever the server sent: version, mode, password, methods[], relay?.
declare const policy: HkLoginDiscovery;

const plan: HkLoginPlan = hkLoginPlanFromDiscovery(policy, {
  credentialsKey: "cloud",      // default "cloud"
  credentialsLabel: "Celestia", // optional segment label
});
const channel = plan.defaultChannel ?? "";
```

`plan.channels` is the `v-model` seed the host feeds to `HkLoginFlow`; the mount itself is
`<HkLoginFlow channels={plan.channels} modelValue={channel} … />`.

`copy` has exactly two fields. There is no `divider`: the divider facility retired with the 2026-11-26 method-selection grammar, and passing it is a type error — the alternative sign-in rows are channels, not a section under the form.

| Export | Result |
| --- | --- |
| `hkLoginPlanFromDiscovery(doc, copy?)` | `{ mode, channels, defaultChannel }`; `channels` is `[]` and `defaultChannel` is `null` in relay mode |
| `hkRelayEntryHref(doc, returnTo?)` | `null` outside relay mode; otherwise the entry URL, with the return address appended only when it is a same-origin path |
| `hkIsSameOriginPath(raw)` | `true` for `/x`; `false` for `//host`, `/`, relative or absolute URLs, and any path with a backslash, a control character or a display-reshaping format character (the rule kirino applies to navigation targets) |

Unknown method kinds and methods with an empty `id` are ignored — the adapter never throws on a document it does not understand.

## Hand-off screen

`HkAuthHandoff` is the sign-in screen that is not a form: the relay splash, the callback exchange, and the terminal states. It is built on `HkAuthScreen` and uses the auth card grammar (logo, title, description).

```tsx
<HkAuthHandoff
  status={state}                 // "redirecting" | "completing" | "success" | "failed" | "expired" | "forbidden"
  logoSrc="/logo.svg"
  href={entryHref ?? undefined}  // redirecting: the navigation target
  delayMs={600}
  onRedirect={(href) => allow(href)}  // return false to cancel
  onRetry={() => restart()}
  onBack={() => router.push("/login")}
/>
```

| Prop | Default | Effect |
| --- | --- | --- |
| `status` | required | Spinner and a polite live region for `redirecting` / `completing`; `role="alert"` for `failed` / `expired` / `forbidden` |
| `title` / `description` | `undefined` | Override the status copy from `hikari::authHandoff.*`; no description by default |
| `logoSrc` | `undefined` | No logo |
| `href` | `undefined` | With it the component navigates after `delayMs`; without it the host navigates on `redirect` |
| `delayMs` | `0` | How long the splash shows before navigating |
| `actions` | `["back"]` for `failed` / `expired` / `forbidden`, `[]` otherwise | Built-in buttons; the `actions` slot replaces them. A host that wants a retry passes it: `failed` never renders one by default |

Events: `redirect(href)`, `retry()`, `back()`. Slots: `header`, `footer` (forwarded to `HkAuthScreen`), `actions`.

### When the caller is signed in but may not be here

`forbidden` is the sixth status and the only one that is not about an exchange: the user IS signed in, and this surface is one the account may not open (an admin-only page, a tenant it does not belong to, a feature the plan does not include). It uses the same shell and card grammar as `failed` — deliberately no separate component — and differs in three ways a host can rely on:

- **copy** — `hikari::authHandoff.forbidden` ("You do not have access to this page", all 11 locales); `title` / `description` override it as usual.
- **announcement** — `role="alert"` on the root, and a `description` renders as the icon-led error alert, exactly like `failed`.
- **recovery** — the default action set is `["back"]` and nothing else. A retry cannot grant a permission, so the component does not offer one; a host whose refusal is transient (say, a tenant switch the user can complete) passes `actions={["retry", "back"]}` itself.

```tsx
import { HkAuthHandoff } from "@celestia-island/hikari";

export default () => (
  <HkAuthHandoff
    status="forbidden"
    title="Administrators only"
    description="This page needs the admin role. Ask a workspace owner to grant it."
    onBack={() => router.push("/")}
  />
);
```

Statuses in one sentence, so a host can pick without reading the component: `redirecting` / `completing` = work in progress (spinner, polite region); `success` = done, no actions; `failed` / `expired` / `forbidden` = refused (alert region, `back` only by default).

## Sign-in error codes

Every front end that finishes an OAuth / OIDC round-trip receives an error code on the wire — the provider's (`access_denied`, `invalid_scope`, …) or the relay's own (`unlinked`, `already_linked`, …). hikari ships one table for both, so a user reads one kind of sentence whatever layer produced the failure:

```tsx
import { oauthErrorCodeFromQuery, oauthErrorLine, oauthErrorText, useI18n } from "@celestia-island/hikari";

const { t } = useI18n();
const code = oauthErrorCodeFromQuery(window.location.search);   // reads `error`, then `oauth_error`
const text = oauthErrorText(code, t);                           // a sentence, in the app's locale
```

| Export | Result |
| --- | --- |
| `OAUTH_ERROR_CODES` | the RFC 6749 §4.1.2.1 set: `invalid_request`, `unauthorized_client`, `access_denied`, `unsupported_response_type`, `invalid_scope`, `server_error`, `temporarily_unavailable` |
| `OIDC_ERROR_CODES` | the OpenID Connect Core §3.1.2.6 additions: `login_required`, `consent_required`, `interaction_required`, `account_selection_required`, `registration_not_supported` |
| `TOKEN_ENDPOINT_ERROR_CODES` | the RFC 6749 §5.2 set a relay forwards from the token exchange it performs server-side: `invalid_client`, `invalid_grant`, `unsupported_grant_type` |
| `JAR_ERROR_CODES` | the RFC 9101 §7 set for signed request objects — exactly four, which is all that section defines: `invalid_request_uri`, `invalid_request_object`, `request_not_supported`, `request_uri_not_supported` |
| `BEARER_ERROR_CODES` | the RFC 6750 set a bearer-protected resource returns during the hand-off: `invalid_token`, `insufficient_scope` |
| `OIDC_REQUEST_NOT_SUPPORTED_CODE` | `request_not_supported_oidc` — OpenID Connect's spelling of RFC 9101's `request_not_supported`. Both are in the table; the OIDC one is namespaced because the `hikari::oauthError.*` family cannot hold one key twice |
| `HIKARI_HANDOFF_ERROR_CODES` | the family's own hand-off reasons — the **whole** wire vocabulary ayane's backend writes into `?oauth_error=`: `denied`, `state`, `code`, `binding`, `mismatch_provider`, `token`, `identity`, `unreachable`, `unlinked`, `already_linked`, `link_failed`, `store`, `unconfigured`, `unknown_provider`, `not_configured` |
| `KNOWN_OAUTH_ERROR_CODES` | the union of all of the above — 37 codes, no duplicates |
| `oauthErrorText(code, t?)` | the readable sentence; English when no translator is passed. Sloppy wire spellings (`" access_denied "`, `"Access_Denied"`) fold to their code |
| `oauthErrorLine(code, t?)` | the same sentence as `oauthErrorText` (an alias — the raw spelling is available from `oauthErrorCodeLabel` for hosts that want to log it) |
| `oauthErrorKey(code)` | the `hikari::oauthError.*` key behind the sentence |
| `oauthErrorCodeLabel(code)` | the raw code as the screen should print it (blank for `""` / `null` / `undefined`) |
| `oauthErrorCodeFromQuery(query)` | the code off a callback URL: `error` first, then `oauth_error` |

The three RFC sets behind the redirect are there because a server-side relay **forwards** them: it exchanges the code itself, so the provider's §5.2 answer never reaches the browser as a redirect — the relay re-emits it on its own `error` field. The same holds for a JAR rejection (§9101) and for a bearer-protected call made during the hand-off (§6750). A code that arrives that way is a real wire value, not a server quirk, so all three read as sentences rather than as "Unknown sign-in error".

Every code has its own sentence in all 11 locales. **An unknown code fails open but is not swallowed**: it renders the generic sentence *with the code kept* — "Unknown sign-in error (xyz123)" — because a support call that repeats a code is diagnosable and one that says "it failed" is not. No sentence carries a `{code}` placeholder: the code is appended by the function, so it works with hikari's own `t()`, which does not interpolate. Render it on a hand-off screen by passing it as the `description`:

```tsx
import { HkAuthHandoff, oauthErrorCodeFromQuery, oauthErrorLine, useI18n } from "@celestia-island/hikari";

export default () => {
  const { t } = useI18n();
  const code = oauthErrorCodeFromQuery(window.location.search);
  return (
    <HkAuthHandoff
      status="failed"
      description={oauthErrorLine(code, t)}
      onBack={() => { window.location.assign("/login"); }}
    />
  );
};
```

While the table does not know a code, report the raw value from `oauthErrorCodeLabel(code)` (or send `code` to your error reporter) — that is the half the generic sentence cannot supply.

## Link rows

An `HkAuthChannelListEntry` — and an `HkLoginSsoChannel` that forwards it — may carry `href`. The row then renders as a real `<a href>`: middle-click and ctrl-click work and crawlers see the target. `select(key)` (or `sso-click`) still fires first and navigation is never prevented. A disabled link has no `href`, is skipped like a disabled button and carries `aria-disabled="true"`. Without `href` the row stays a `<button type="button">`, as before.

## Host responsibilities

- Validate the login-policy document on the server; hikari trusts what it is handed.
- In relay mode, do not mount `HkLoginFlow` — mount `HkAuthHandoff`.
- Only pass same-origin paths as return addresses; use `hkIsSameOriginPath` or your own allow-list.
- Row `href` values are same-origin paths too (the document is validated on the server); hikari does not check them.

## The built-in central identity provider row

The central identity provider (`provider: "erp"` in the login-policy document) has no name or icon of its own on the wire, so every host used to invent one — a bare `erp` in the row, or a hand-typed "Celestia ID" with no mark. hikari ships both defaults:

- **Name** — `hkCentralAuthName()`, or the `t(HK_CENTRAL_AUTH_NAME_KEY, HK_CENTRAL_AUTH_NAME_EN)` you would write by hand (`hikari::loginFlow.providerCelestiaAuth`, shipped in all 11 locales). Prefer `hkCentralAuthName()`: it reads hikari's own locale context, so it stays translated even in a host whose i18n catalog does not merge the `hikari::` keys. Call it in a render or a `computed`, not at module scope.
- **Icon** — `hkCentralAuthMarkSrc`, a 64×64 inline WebP data URI. Render it at 16×16; the source carries the margin that keeps it the same optical size as the surrounding glyphs.

Operators still win: a provider `label` or `icon` set in the deployment's own configuration is never replaced. The built-in name is used only when the label has degenerated to the id (`hkProviderLabelIsId`), and the built-in icon only when the server supplied none. A deployment that does not configure this provider is unchanged — the self-hosted default is still local username/password.

One rendering rule follows from the hand-off: a redirect (sso) channel normally has no second step, so `step="verify"` on it shows the account body as a fail-safe. A host that received an MFA ladder through the OAuth hand-off passes `verifyFactors`, and the sso channel then renders the step-up like a credentials channel — otherwise an SSO-only deployment with MFA would dead-end.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `channels` | `asPropType<HkLoginChannel[]>(Array)` | — | ✓ |
| `modelValue` | `String` | — | ✓ |
| `step` | <code>String as PropType&lt;"account" &#124; "verify"&gt;</code> | `"account"` | — |
| `loading` | `Boolean` | `false` | — |
| `logoSrc` | `String` | `undefined` | — |
| `title` | `String` | `undefined` | — |
| `subtitle` | `String` | `undefined` | — |
| `verifyTitle` | `String` | `undefined` | — |
| `verifySubtitle` | `String` | `undefined` | — |
| `initialUsername` | `String` | `""` | — |
| `verifyFactors` | `Array as PropType<readonly string[]>` | `() => []` | — |
| `verifyProven` | `String` | `undefined` | — |
| `verifyAccountName` | `String` | `""` | — |
| `verifyLoading` | `Boolean` | `false` | — |
| `verifyResending` | `Boolean` | `false` | — |
| `passkeyRetryHint` | `String` | `undefined` | — |
| `verifyShowFactorPicker` | `Boolean` | `true` | — |
| `framed` | `Boolean` | `true` | — |

**Emits**

| Event | Payload |
| --- | --- |
| `update:modelValue` | `string` |
| `account-submit` | `string, string, string` |
| `sso-click` | `string` |
| `provider-select` | `string, string` |
| `verify` | `HkMfaFactor, string` |
| `verify-resend` | — |
| `verify-back` | — |

<!-- api:end -->
