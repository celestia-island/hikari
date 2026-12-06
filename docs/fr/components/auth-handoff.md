---
title: Passation d'authentification
icon: log-out
component:
  layer: layer3
  group: auth-identity
  order: 30
  vue: HkAuthHandoff
---

# AuthHandoff Passation d'authentification

`HkAuthHandoff` est l'écran de connexion qui **n'est pas** un formulaire : le splash de relais avant que le navigateur ne parte vers une connexion centrale, l'état « completing » pendant qu'un rappel est échangé, et les quatre états terminaux — succès, échec, expiration, interdiction. C'est la grammaire de la carte d'authentification (logo, titre, description) montée sur [AuthScreen](./auth-screen.md), pilotée entièrement par un seul prop `status`.

- Recourez-y chaque fois qu'une étape de connexion n'a pas de champs : une redirection d'authentification unique, un gestionnaire de rappel OAuth, une page où un utilisateur atterrit une fois l'échange de jeton déjà terminé.
- C'est un composant **contrôlé** : il ne bâtit aucune URL et ne lit aucun jeton. C'est l'hôte qui passe `href` (ou navigue lui-même sur l'événement `redirect`) et qui décide ce que signifient `retry` et `back`.
- Une surface à champs est une [AuthCard](./auth-card.md) ; ce composant ne peint jamais qu'un statut.

Ce composant est **Vue uniquement** — la crate Rust n'a aucun miroir `AuthHandoff`.

## Importation

```tsx
import {
  HkAuthHandoff,
  type HkAuthHandoffAction,
  type HkAuthHandoffStatus,
} from "@celestia-island/hikari";
```

`status` est le seul prop obligatoire ; tout le reste a un défaut, et ce sont les défauts qui rendent le composant autosuffisant : `title` retombe sur le texte de statut du paquet `hikari::authHandoff.*`, `delayMs` vaut `0`, et `actions` retombe sur `["back"]` pour `failed` / `expired` / `forbidden` et sur aucun bouton pour les trois autres états.

## Les six statuts

`status` vaut `"redirecting" | "completing" | "success" | "failed" | "expired" | "forbidden"`, et il décide de trois choses indépendantes :

- **le texte** — le titre par défaut vient du paquet (« Redirecting to sign-in… », « Completing sign-in… », « Signed in », « Sign-in could not be completed », « Your session expired. Sign in to continue. », « You do not have access to this page »). Passer `title` le supplante entièrement ; passer `description` ajoute une ligne dessous.
- **la région live** — `redirecting` et `completing` sont transitoires : la racine est `role="status"` avec `aria-live="polite"` et porte la classe `is-transient`, et un indicateur centré se peint dans le corps. `success`, `failed`, `expired` et `forbidden` sont terminaux : pas d'indicateur, et les trois états de refus basculent la racine en `role="alert"`.
- **le corps** — un indicateur pour les états transitoires ; une pastille de succès (libellée avec le même texte du paquet) pour `success`, et seulement quand un `title` a aussi été passé ; la rangée d'actions sinon.

La racine porte aussi `hk-auth-handoff--<status>`, pour que les feuilles de style de l'hôte puissent cibler un seul état. Une description de refus (échec, expiration, interdiction) ne se rend pas comme un sous-titre : elle se rend comme une [Alert](./alert.md) d'erreur avec la région live coupée, parce que la racine possède déjà l'annonce.

### `forbidden` — connecté, mais pas autorisé ici

`forbidden` est l'état d'un appelant qui EST connecté et qui, malgré cela, ne peut pas ouvrir cette surface : une page réservée aux administrateurs, un autre locataire, une fonctionnalité que l'offre ne couvre pas. C'est délibérément la même coquille et la même grammaire de carte que `failed` (un seul composant, pas de seconde surface d'accès refusé), et il suit la grammaire d'erreur de la famille : un titre, une ligne lisible, une action de reprise. Son jeu d'actions par défaut est `["back"]` — une nouvelle tentative ne peut pas accorder une permission, donc la nouvelle tentative est le choix explicite de l'hôte (`actions={["retry", "back"]}`) pour les refus qu'une seconde tentative peut réellement lever.

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";

export default () => (
  <HkAuthHandoff
    status="forbidden"
    title="Administrators only"
    description="This page needs the admin role. Ask a workspace owner to grant it."
    onBack={() => { window.location.assign("/"); }}
  />
);
```

Un refus revenu sous forme de code de fournisseur se lit mieux avec la table partagée : `description={oauthErrorLine(code, t)}` (voir [modes de connexion](./layer3/login-modes.md#sign-in-error-codes)).

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={stack}>
    <HkAuthHandoff status="redirecting" title="Redirecting to sign-in…" />
    <HkAuthHandoff status="completing" title="Completing sign-in…" />
  </div>
);
```

Parce que la coquille réclame `min-height: 100dvh`, chaque carte de cette colonne est un bloc de la taille d'une page ; un hôte en monte exactement une à la fois, et ne les empile que dans un document comme celui-ci.

## Le contrat de redirection

`redirecting` est le seul état qui agit de lui-même. Au montage — et de nouveau chaque fois que `status`, `href` ou `delayMs` changent — le composant arme un minuteur de `delayMs` millisecondes puis :

1. émet `redirect` avec la cible (`href`, ou la chaîne vide quand il n'a pas été donné) ;
2. lit ce que le gestionnaire a renvoyé. `emit()` ne peut pas remonter une valeur de retour, si bien que l'écouteur brut est appelé directement depuis le vnode du composant et que **`false` est un veto** — le gestionnaire doit `return false` pour annuler ;
3. si rien n'a mis son veto et que `href` était posé, affecte `window.location`.

Sans `href`, le composant ne navigue nulle part et c'est l'hôte qui fait le déplacement dans son gestionnaire `redirect`. Le minuteur est nettoyé au démontage, pour qu'un splash dont on s'éloigne ne se déclenche pas plus tard.

`[D]` Le veto de `redirect` ne marche que depuis un `false` retourné directement : un gestionnaire écrit comme une fonction fléchée à corps de bloc qui ne renvoie rien ne met pas son veto, et un gestionnaire enregistré par une enveloppe qui avale la valeur de retour perd aussi le veto.
```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";
import { ref } from "vue";

const target = ref("/login");
const note = ref("Navigation is vetoed below, so this panel stays put.");

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkAuthHandoff
      status="redirecting"
      href={target.value}
      delayMs={60000}
      description={note.value}
      onRedirect={(href: string) => {
        note.value = `Would have navigated to ${href}`;
        return false;
      }}
    />
  </div>
);
```

L'exemple utilise un `delayMs` long pour que l'aperçu ne navigue pas en pleine lecture ; c'est le veto qui le garde à l'écran après que le minuteur s'est déclenché.

## Actions, slots et les verbes retry / back

`actions` est la liste des boutons intégrés, dans l'ordre de rendu, prise de `"retry" | "back"`. Chacun devient un [Button](./button.md) libellé depuis le paquet (« Try again » / « Back to sign in ») ; le premier ne se lit comme `primary` que dans la forme par défaut d'échec / expiration / interdiction, tout le reste est `secondary`.

Le slot `actions` l'emporte carrément : quand l'hôte le fournit, la liste intégrée n'est pas rendue du tout. `header` et `footer` sont transmis à la coquille, ce qui est la façon dont une bande de marque ou un jeu de liens rejoint la page de passation.

`retry` et `back` sont de simples événements. Ce qu'ils signifient est entièrement l'affaire de l'hôte — une nouvelle tentative relance habituellement l'échange, un retour route habituellement vers la page de connexion.

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";
import { ref } from "vue";

const status = ref<"failed" | "expired" | "forbidden">("failed");
const trail = ref("no action yet");

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <div style={{ display: "flex", gap: "8px" }}>
      <button type="button" onClick={() => { status.value = "failed"; }}>failed</button>
      <button type="button" onClick={() => { status.value = "expired"; }}>expired</button>
      <button type="button" onClick={() => { status.value = "forbidden"; }}>forbidden</button>
      <span>{trail.value}</span>
    </div>
    <HkAuthHandoff
      status={status.value}
      description="The provider did not return a usable assertion."
      onRetry={() => { trail.value = "retry"; }}
      onBack={() => { trail.value = "back"; }}
    />
  </div>
);
```

## The screen is optional

The component brings its own screen by default: `HkAuthScreen` around the card, which is where the `min-height: 100dvh`, the header strip and the footer come from. A host that **already** owns the page — an app shell with its own `<main>`, a login page that wraps the card in its own `AuthScreen`, a stage that swaps hand-off states in place — passes `screen={false}`; leaving the default on nests two shells, which is two `100dvh` rows and a second `<main>` landmark in one document (celestia-erp #403 R2/R3: 996px of page in a 900px viewport).

`screen={false}` renders the card and nothing else:

- the same state root — `hk-auth-handoff--<status>`, the `is-transient` class, `role="status"` / `role="alert"` and the polite live region — so every status, action and announcement behaves exactly as it does on the full screen;
- **no** `HkAuthScreen`, therefore **no** `<main>`, no header strip, no footer and no `100dvh` of its own; the card is the only element the component renders;
- the `header` and `footer` slots are not rendered — there is no shell to feed, so that chrome belongs on your screen. The `actions` slot still lands, because it belongs to the card.

The live region stays the card's own: the card is the element that changes when `status` changes, so the host screen needs none — and must not wrap a second one around it, or every flip is announced twice.

```hikari tsx
import { HkAuthHandoff, HkAuthScreen } from "@celestia-island/hikari";
import { ref } from "vue";

const status = ref<"failed" | "expired" | "forbidden">("failed");

export default () => (
  <HkAuthScreen>
    {{
      header: () => <strong>Workspace</strong>,
      default: () => (
        <HkAuthHandoff status={status.value} screen={false} onBack={() => { /* route away */ }} />
      ),
    }}
  </HkAuthScreen>
);
```

The same shape inside a host shell that brings its OWN landmark is the erp case — the host's `<main>` is the only one on the page:

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";

export default () => (
  <main class="app-stage">
    <HkAuthHandoff status="forbidden" screen={false} description="This page needs the admin role." />
  </main>
);
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `status` | `String as PropType<HkAuthHandoffStatus>` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `description` | `String` | `undefined` | — |
| `logoSrc` | `String` | `undefined` | — |
| `href` | `String` | `undefined` | — |
| `delayMs` | `Number` | `0` | — |
| `actions` | `Array as PropType<readonly HkAuthHandoffAction[]>` | `undefined` | — |
| `screen` | `Boolean` | `true` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `redirect` | `string` |
| `retry` | — |
| `back` | — |

<!-- api:end -->

## Accessibilité

- La région live est sur la racine de la carte, et sa politesse suit le statut : `polite` en transitoire, rien de plus au succès, et `role="alert"` (implicitement assertif) pour l'échec, l'expiration et l'interdiction. La description d'échec n'ouvre délibérément **pas** une seconde région live — l'alerte d'erreur dedans a `ownsLiveRegion={false}` — pour qu'un basculement d'état soit annoncé une fois.
- `role="status"` et `role="alert"` viennent tous deux du même élément selon le statut, si bien qu'un changement de statut est à la fois un changement de rôle et de texte de l'élément. Les hôtes qui changent `status` sur une instance montée obtiennent une annonce par changement ; un hôte qui remonte à chaque statut obtient une région neuve à chaque fois.
- Le logo est décoratif par construction : c'est un `<img>` avec `alt=""` et `aria-hidden="true"`, si bien qu'il ne dispute jamais au titre le nom accessible de la carte.
- La pastille de succès est du texte ordinaire dans la carte, pas une région live, donc elle n'est annoncée que comme partie du corps de la carte quand le focus ou l'ordre de lecture l'atteint.
- Les boutons d'action sont des boutons ordinaires dans l'ordre de lecture après le corps. Il n'y a aucune gestion du focus : rien n'est focalisé au montage et rien n'est restauré au démontage, donc un hôte qui navigue impérativement devrait réfléchir à l'endroit où le focus atterrit sur la page où il va.
- L'indicateur que peignent les états transitoires est un `<div>` sans rôle et sans texte : c'est une décoration, et l'annonce vient de la région live propre à la carte. Il n'y a pas d'état « occupé » sur la carte pendant qu'une redirection est en attente.
- Le minuteur de redirection est invisible aux technologies d'assistance — rien n'annonce « navigation dans N secondes ». Un hôte qui le veut devrait rendre son propre compte à rebours comme `description` et tenir `delayMs` en pas avec lui.

## Composants associés

- [AuthScreen](./auth-screen.md) — la coquille sur laquelle cet écran est bâti.
- [AuthCard](./auth-card.md) — la même grammaire de carte pour une surface qui a des champs.
- [Alert](./alert.md) — la ligne d'erreur qu'une passation en échec, expirée ou interdite rend pour sa description.
- [modes de connexion](./layer3/login-modes.md#sign-in-error-codes) — la table des codes d'erreur RFC 6749 / OIDC et `oauthErrorText`.
- [Button](./button.md) — le bouton que deviennent les actions intégrées `retry` / `back`.
