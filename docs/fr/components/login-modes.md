---
title: Modes de connexion
icon: git-fork
component:
  layer: layer3
  group: auth-identity
  order: 604
  vue: HkLoginFlow
  parent: login-flow
---

# Modes de connexion

Hikari fournit un seul flux de connexion (`HkLoginFlow`) et, autour de lui, trois éléments qui permettent à chaque front-end Celestia de monter la même interface de connexion à partir du document de politique de connexion du serveur : un adaptateur de découverte, un écran de relais et des lignes de canal capables de devenir de vrais liens.

```mermaid
flowchart LR
  D[Document de politique de connexion] --> A[hkLoginPlanFromDiscovery]
  A -->|local / federated| F[HkLoginFlow]
  A -->|relay| S[HkAuthHandoff status=redirecting]
  S --> R[Connexion centrale]
  R -->|callback| C[HkAuthHandoff status=completing]
  C -->|succès| O[HkAuthHandoff status=success]
  C -->|échec| X[HkAuthHandoff status=failed / expired]
```

## Les trois modes

| Mode | Formulaire de mot de passe | Lignes de fournisseur | Ce que l'hôte monte |
| --- | --- | --- | --- |
| `local` | Un canal d'identifiants | Toute entrée d'un type autre que `oauth` (aujourd'hui `passkey`, `custom`) | `HkLoginFlow` à un seul canal, sans groupe de segments |
| `federated`, `password: true` | Un canal d'identifiants | Toutes les méthodes (`oauth`, `passkey`, `custom`) sous le formulaire | `HkLoginFlow` à un seul canal |
| `federated`, `password: false` | Aucun | Chaque méthode devient son propre canal `sso` | `HkLoginFlow` avec un canal par méthode |
| `relay` | Aucun | Aucune | **Pas de `HkLoginFlow`** — `HkAuthHandoff` redirige vers la connexion centrale |

## Adaptateur de découverte

`loginDiscovery.ts` est un ensemble de fonctions pures : pas de réactivité, pas de point d'accès, pas de construction d'URL. Les types correspondent champ par champ au document transmis (`version`, `mode`, `password`, `methods[]`, `relay`).

```tsx
import {
  hkLoginPlanFromDiscovery, hkRelayEntryHref,
  HkAuthHandoff, HkLoginFlow,
} from "@celestia-island/hikari/vue";

const plan = hkLoginPlanFromDiscovery(policy, {
  credentialsKey: "cloud",          // par défaut "cloud"
  credentialsLabel: "Celestia",     // libellé de segment facultatif
  divider: "Autres moyens de connexion", // facultatif ; omis s'il n'est pas fourni
});
const channel = ref(plan.defaultChannel ?? "");
```

| Export | Résultat |
| --- | --- |
| `hkLoginPlanFromDiscovery(doc, copy?)` | `{ mode, channels, defaultChannel }` ; `channels` vaut `[]` et `defaultChannel` vaut `null` en mode relay |
| `hkRelayEntryHref(doc, returnTo?)` | `null` hors du mode relay ; sinon l'URL d'entrée, l'adresse de retour n'étant ajoutée que si c'est un chemin de même origine |
| `hkIsSameOriginPath(raw)` | `true` pour `/x` ; `false` pour `//host`, `/`, une URL relative ou absolue, et pour tout chemin contenant une barre oblique inverse, un caractère de contrôle ou un caractère de format qui remodèle l'affichage (la règle que kirino applique aux cibles de navigation) |

Les types de méthode inconnus et les méthodes sans `id` sont ignorés — l'adaptateur ne lève jamais d'exception sur un document qu'il ne comprend pas.

## Écran de relais

`HkAuthHandoff` est l'écran de connexion qui n'est pas un formulaire : l'interstitiel du mode relay, l'échange du callback et les états terminaux. Il repose sur `HkAuthScreen` et reprend la grammaire de la carte d'authentification (logo, titre, description).

```tsx
<HkAuthHandoff
  status={state}                 // "redirecting" | "completing" | "success" | "failed" | "expired"
  logoSrc="/logo.svg"
  href={entryHref ?? undefined}  // redirecting : la cible de navigation
  delayMs={600}
  onRedirect={(href) => allow(href)}  // renvoyer false pour annuler
  onRetry={() => restart()}
  onBack={() => router.push("/login")}
/>
```

| Propriété | Par défaut | Effet |
| --- | --- | --- |
| `status` | obligatoire | Spinner et région live polie pour `redirecting` / `completing` ; `role="alert"` pour `failed` / `expired` |
| `title` / `description` | `undefined` | Remplace le texte d'état de `hikari::authHandoff.*` ; pas de description par défaut |
| `logoSrc` | `undefined` | Pas de logo |
| `href` | `undefined` | S'il est fourni, le composant navigue après `delayMs` ; sinon l'hôte navigue sur `redirect` |
| `delayMs` | `0` | Durée d'affichage de l'interstitiel avant la navigation |
| `actions` | `["back"]` pour `failed` / `expired`, `[]` sinon | Boutons intégrés ; le slot `actions` les remplace |

Événements : `redirect(href)`, `retry()`, `back()`. Slots : `header`, `footer` (transmis à `HkAuthScreen`), `actions`.

## Codes d'erreur de connexion

Chaque front-end qui termine un aller-retour OAuth / OIDC reçoit un code d'erreur sur le fil — celui du fournisseur (`access_denied`, `invalid_scope`, …) ou celui du relay (`unlinked`, `already_linked`, …). hikari fournit une seule table pour les deux, si bien qu'un utilisateur lit un même genre de phrase, quelle que soit la couche qui a produit l'échec :

```tsx
import { oauthErrorCodeFromQuery, oauthErrorLine, oauthErrorText, useI18n } from "@celestia-island/hikari";

const { t } = useI18n();
const code = oauthErrorCodeFromQuery(window.location.search);   // reads `error`, then `oauth_error`
const text = oauthErrorText(code, t);                           // a sentence, in the app's locale
```

| Export | Résultat |
| --- | --- |
| `OAUTH_ERROR_CODES` | l'ensemble RFC 6749 §4.1.2.1 : `invalid_request`, `unauthorized_client`, `access_denied`, `unsupported_response_type`, `invalid_scope`, `server_error`, `temporarily_unavailable` |
| `OIDC_ERROR_CODES` | les ajouts d'OpenID Connect Core §3.1.2.6 : `login_required`, `consent_required`, `interaction_required`, `account_selection_required`, `registration_not_supported` |
| `TOKEN_ENDPOINT_ERROR_CODES` | l'ensemble RFC 6749 §5.2 qu'un relay retransmet depuis l'échange de jeton qu'il effectue côté serveur : `invalid_client`, `invalid_grant`, `unsupported_grant_type` |
| `JAR_ERROR_CODES` | l'ensemble RFC 9101 §7 pour les objets de requête signés — exactement quatre, soit tout ce que cette section définit : `invalid_request_uri`, `invalid_request_object`, `request_not_supported`, `request_uri_not_supported` |
| `BEARER_ERROR_CODES` | l'ensemble RFC 6750 qu'une ressource protégée par bearer renvoie pendant le hand-off : `invalid_token`, `insufficient_scope` |
| `OIDC_REQUEST_NOT_SUPPORTED_CODE` | `request_not_supported_oidc` — l'orthographe d'OpenID Connect pour le `request_not_supported` de RFC 9101. Les deux figurent dans la table ; celui d'OIDC est placé dans un espace de noms car la famille `hikari::oauthError.*` ne peut pas contenir deux fois la même clé |
| `HIKARI_HANDOFF_ERROR_CODES` | les raisons de hand-off propres à la famille — **tout** le vocabulaire du fil que le backend d'ayane écrit dans `?oauth_error=` : `denied`, `state`, `code`, `binding`, `mismatch_provider`, `token`, `identity`, `unreachable`, `unlinked`, `already_linked`, `link_failed`, `store`, `unconfigured`, `unknown_provider`, `not_configured` |
| `KNOWN_OAUTH_ERROR_CODES` | l'union de tout ce qui précède — 37 codes, sans doublons |
| `oauthErrorText(code, t?)` | la phrase lisible ; l'anglais lorsqu'aucun traducteur n'est passé. Les graphies relâchées du fil (`" access_denied "`, `"Access_Denied"`) se replient sur leur code |
| `oauthErrorLine(code, t?)` | la même phrase que `oauthErrorText` (un alias — la graphie brute est disponible via `oauthErrorCodeLabel` pour les hôtes qui veulent la journaliser) |
| `oauthErrorKey(code)` | la clé `hikari::oauthError.*` derrière la phrase |
| `oauthErrorCodeLabel(code)` | le code brut tel que l'écran doit l'imprimer (vide pour `""` / `null` / `undefined`) |
| `oauthErrorCodeFromQuery(query)` | le code d'une URL de rappel : d'abord `error`, puis `oauth_error` |

Les trois ensembles RFC derrière la redirection sont là parce qu'un relay côté serveur **les retransmet** : il échange le code lui-même, si bien que la réponse §5.2 du fournisseur n'atteint jamais le navigateur sous forme de redirection — le relay la réémet dans son propre champ `error`. Il en va de même pour un rejet JAR (§9101) et pour un appel protégé par bearer effectué pendant le hand-off (§6750). Un code qui arrive ainsi est une vraie valeur du fil, pas une bizarrerie du serveur, donc les trois se lisent comme des phrases et non comme « Erreur de connexion inconnue ».

Chaque code a sa propre phrase dans les 11 langues. **Un code inconnu échoue de manière ouverte mais n'est pas avalé** : il rend la phrase générique *avec le code conservé* — « Erreur de connexion inconnue (xyz123) » — parce qu'un appel au support qui répète un code est diagnosticable et qu'un appel qui dit « ça a échoué » ne l'est pas. Aucune phrase ne porte de placeholder `{code}` : le code est ajouté par la fonction, si bien que cela fonctionne avec le `t()` de hikari, qui n'interpole pas. Rendez-le sur un écran de relais en le passant comme `description` :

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

Quand la table ne connaît pas un code, signalez la valeur brute de `oauthErrorCodeLabel(code)` (ou envoyez `code` à votre outil de rapport d'erreurs) — c'est la moitié que la phrase générique ne peut pas fournir.

## Lignes liens

Une `HkAuthChannelListEntry` — et une `HkLoginSsoChannel` qui la transmet — peut porter un `href`. La ligne s'affiche alors comme une vraie `<a href>` : le clic milieu et le Ctrl-clic fonctionnent et les robots voient la cible. `select(key)` (ou `sso-click`) se déclenche toujours en premier et la navigation n'est jamais empêchée. Un lien désactivé n'a pas de `href`, est ignoré comme un bouton désactivé et porte `aria-disabled="true"`. Sans `href`, la ligne reste un `<button type="button">`, comme avant.

## Responsabilités de l'hôte

- Valider le document de politique de connexion côté serveur ; hikari fait confiance à ce qu'on lui donne.
- En mode relay, ne pas monter `HkLoginFlow` — monter `HkAuthHandoff`.
- Ne passer que des chemins de même origine comme adresse de retour ; utiliser `hkIsSameOriginPath` ou votre propre liste d'autorisation.
- Les `href` des lignes doivent aussi être des chemins de même origine (le document est validé côté serveur) ; hikari ne les vérifie pas.

## La ligne intégrée du fournisseur d'identité central

Le fournisseur d'identité central (`provider: "erp"` dans le document de politique de connexion) n'a, sur le fil, ni nom ni icône : chaque hôte inventait donc les siens — un `erp` brut dans la ligne, ou un « Celestia ID » tapé à la main sans icône. hikari fournit désormais ces deux valeurs par défaut :

- **Le nom** — `hkCentralAuthName()`, ou le `t(HK_CENTRAL_AUTH_NAME_KEY, HK_CENTRAL_AUTH_NAME_EN)` que vous écririez vous-même (`hikari::loginFlow.providerCelestiaAuth`, présent dans les 11 langues). Préférez `hkCentralAuthName()` : elle lit le contexte de langue de hikari, donc le nom reste traduit même dans un hôte dont le catalogue i18n ne fusionne pas les clés `hikari::`. Appelez-la dans un rendu ou un `computed`, jamais au niveau du module.
- **L'icône** — `hkCentralAuthMarkSrc`, une data URI WebP de 64×64 intégrée. Affichez-la en 16×16 ; la source porte la marge qui lui donne la même taille optique que les glyphes voisins.

Les réglages de l'opérateur restent prioritaires : un `label` ou une `icon` de fournisseur défini dans la configuration du déploiement n'est jamais remplacé. Le nom intégré ne sert que lorsque le label est retombé sur l'id (`hkProviderLabelIsId`), l'icône intégrée que lorsque le serveur n'en a fourni aucune. Un déploiement qui ne configure pas ce fournisseur ne change pas — l'auto-hébergement par défaut reste l'identifiant et le mot de passe locaux.

Une règle d'affichage découle du hand-off : un canal de redirection (sso) n'a normalement pas de seconde étape, donc `step="verify"` y affiche le corps du compte par sécurité. Un hôte qui a reçu une liste de facteurs via le hand-off OAuth transmet `verifyFactors`, et le canal sso rend alors l'étape de vérification comme un canal par identifiants — sinon un déploiement « SSO seul » avec MFA resterait bloqué.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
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

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `string` |
| `account-submit` | `string, string, string` |
| `sso-click` | `string` |
| `provider-select` | `string, string` |
| `verify` | `HkMfaFactor, string` |
| `verify-resend` | — |
| `verify-back` | — |

<!-- api:end -->
