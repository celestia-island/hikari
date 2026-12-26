---
title: État de connexion
icon: plug
component:
  layer: layer3
  group: status-feedback
  order: 480
  vue: HkConnectionStatus
  rust: ConnectionStatus
---

# ConnectionStatus État de connexion

`HkConnectionStatus` est le pied de connexion tout compris : une pastille d'état qui énonce le lien, un second feu de circulation facultatif pour un backend, et les trois bandes d'une barre d'état d'administration (gauche, centre, droite). Il compose `useConnectionProbe` + `useEngineHealth` + `useConnectionInfo` + `HkStatusBar` pour qu'un hôte n'assemble pas à la main le même pied dans chaque face.

La propriété importante est ce qu'il ne fait **pas** : il ne touche jamais au réseau. La sonde est injectée. Quand un parent fournit `HK_CONNECTION_PROBE`, cette sonde — et son `retryNow` — est utilisée telle quelle ; sans injection, la coquille rend un état inconnu inerte et n'émet jamais de requête. La moitié santé du moteur a la même forme : un hôte fournit une ref de l'enveloppe `/api/health` par `HK_ENGINE_HEALTH`.

- Une lumière d'état sans versions, sans sonde et sans bandes est un `StatusPill` ; une seule ligne de couples clé / valeur est un `StatusRow`.
- Une rangée d'actions de page est une [ActionBar](./action-bar.md) ; ce composant est un pied, pas une barre d'outils.
- La forme Rust, `ConnectionStatus`, est la même coquille avec l'injection **aplatie en props** — c'est son écart principal, et il est documenté plus bas.

## Importation

```tsx
import {
  HkConnectionStatus,
  HK_CONNECTION_PROBE,
  HK_ENGINE_HEALTH,
  type HkBackendStatus,
  type HkConnectionProbeSource,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ConnectionStatusProps, ConnectionBackendStatus
use hikari_components::prelude::*; // rsx!, VNode
use hikari_components::theme::{ConnectionStatus, ConnectionStateInput}; // the fn + the probe enum
```

Le barillet Vue exporte le composant (aussi comme `HConnectionStatus`) et les deux clés d'injection, si bien qu'un hôte peut fournir une source de sonde. Le côté Rust a besoin du `use` au niveau du bloc depuis `theme::` avant que le composant puisse être écrit dans `rsx!` : `ConnectionStatus` n'est pas à la racine de la crate, et son énumération de sonde `ConnectionStateInput` n'est pas dans le prelude non plus — **les deux** viennent de `hikari_components::theme`. `ConnectionStatusProps` et `ConnectionBackendStatus`, eux, viennent de la racine de la crate.

## Les bandes et la lumière de backend

`standalone` (`true` par défaut) enveloppe les trois bandes dans le `footer.s-status-bar` propre à la coquille ; `standalone={false}` renvoie le fragment nu, ce que vous voulez quand vous composez le pied dans une bande que l'hôte possède déjà. Dedans, la bande gauche tient la pastille d'état de `HkStatusBar` (passée `standalone={false}`), puis l'étiquette `backendStatus` facultative, puis le slot `left`. La bande centrale est toujours présente et toujours vide — c'est un espaceur qu'utilise la grille de la feuille. La bande droite tient le slot `right`.

`backendStatus` est `{ label, state }` avec `state` valant `ok` / `warn` / `error` / `unknown`. Il rend un `.s-status-bar-tag` avec un point coloré dont la couleur vient de l'état, le libellé et le mot d'état ; les mots viennent de `hikari::statusBar.backend.<state>` (OK / Degraded / Error / Unknown) pour qu'un hôte localisé n'ait pas à les passer.

```hikari tsx
import { HkConnectionStatus, type HkBackendStatus } from "@celestia-island/hikari";

const backend: HkBackendStatus = { label: "Backend", state: "warn" };

export default () => <HkConnectionStatus version="0.1.0" backendStatus={backend} />;
```

```hikari rust
use hikari_components::theme::{ConnectionStatus, ConnectionStateInput};
rsx! {
    ConnectionStatus {
        version: "0.1.0".to_string(),
        probe_state: ConnectionStateInput::Connected,
        latency_ms: Some(12.0),
    }
}
```

Lisez les deux cartes ensemble et l'écart central de la page saute aux yeux. La carte TSX n'obtient **aucune sonde** — rien ne fournit `HK_CONNECTION_PROBE` dans un aperçu — si bien que la pastille est inerte et montre l'état neutre / inconnu au repos ; l'étiquette de backend à côté se rend quand même, parce que cette moitié est un simple prop. La carte Rust est informée de ce que la sonde aurait dit (`probe_state: ConnectionStateInput::Connected`, `latency_ms: Some(12.0)`) et peint donc la lumière connectée et la ligne de latence. **Même composant, auteur opposé** : Vue lit son état dans une sonde injectée, Rust le prend comme treize props explicites.

## Dérivation d'état et la surcharge d'inactivité

Les deux côtés replient les mêmes six états bruts de sonde (`connected`, `degraded`, `disconnected`, `connecting`, `reconnecting`, `failed`) dans les quatre de la pastille (`connected`, `degraded`, `reconnecting`, `disconnected`), et les deux donnent à `idle` le dernier mot. `degraded` est un verdict à part entière plutôt qu'une variante de `disconnected` : le lien répond encore, donc la pastille est jaune (« Connexion dégradée ») et jamais rouge — le rouge est réservé à « aucune voie ne marche du tout ». `idle` épingle la lumière et la ligne d'état sur l'état neutre gris au repos — « la coquille est vivante, pas encore de session » — **quoi que rapporte la sonde**, parce que c'est une affirmation sur la coquille plutôt qu'un verdict sur le lien. Les surfaces d'authentification sans session le posent ; les surfaces connectées jamais. Tout le reste — versions, lignes d'information, actions — garde le même câblage.

L'*information* de connexion (palier, qualité, latence, région, compteurs de nouvelle tentative) est dérivée, pas passée, côté Vue : `useConnectionInfo` replie l'état, retombe sur un palier de transport conscient de localhost (`?? (isLocalhostUrl() ? "local" : "ws")`), dérive la qualité (le verdict propre de la sonde d'abord, puis l'échelle de latence partagée, puis la table des paliers) et le verdict dégradé (le drapeau de la sonde, l'état lui-même, ou une qualité `poor`), donne aux compteurs des défauts avec `?? 0` / `?? 3` / `?? null`, et rapporte toujours un `asn` nul. Le miroir porte ces étapes comme fonctions pures — `connection_info`, `connection_tier`, `connection_quality`, `connection_quality_from_latency`, `connection_quality_derived`, `connection_is_degraded`, `connection_info_state`, `connection_status` / `connection_status_with_probe`, `connection_is_localhost`, `connection_detect_region` — pour qu'un hôte Rust puisse reproduire n'importe laquelle exactement.

Le verdict dégradé mérite la phrase supplémentaire, parce que c'est l'état qu'un opérateur voit le plus souvent et celui qu'une sonde ne devrait pas avoir à classifier elle-même : la coquille peint dégradé quand l'état de la sonde est `degraded`, quand une sonde connectée lève `degraded: true` (une voie de repli a gagné la course), ou quand la qualité dérivée vaut `poor`. Une sonde qui ne connaît qu'un aller-retour laisse les deux verdicts vides et l'échelle partagée répond — `<= 120ms` excellent, `<= 350ms` bon, `<= 900ms` passable, au-delà mauvais — la même échelle que chevauche l'encre de la puce de latence de la barre d'état.

```tsx
const probe: HkConnectionProbeSource = {
  result: ref<ProbeResult>({
    connected: true,
    state: "degraded",      // the poll lane answered; the push lanes did not
    transportTier: "poll",
    tier: "poll",
    latencyMs: 640,         // classified as "fair" by the shared ladder
    quality: "fair",        // OPTIONAL: the probe's own verdict wins outright
    degraded: true,         // OPTIONAL: a fallback lane won the race
    attemptNumber: 1,
    retryCount: 0,
    retryTotal: 3,
    countdown: 0,
  }),
  retryNow: () => {},
};
app.provide(HK_CONNECTION_PROBE, probe);
```

Le miroir prend les mêmes trois faits en props — `probe_state: ConnectionStateInput::Degraded`, `degraded: bool`, `quality: Option<String>` — et les replie avec `connection_status_with_probe`, pour qu'un hôte Rust reproduise la lumière jaune sans posséder d'objet sonde.
La surcouche de santé du moteur est le seul endroit où le serveur l'emporte sur la supposition locale : une `region` non vide autre que la sentinelle inconnue `"XX"` du backend remplace la région détectée, et un `asn` non nul remplace celui du local. C'est `merge_engine_network` dans le miroir et le computed `mergedInfo` en Vue.

```hikari tsx
import { HkConnectionStatus } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkConnectionStatus idle version="0.1.0" />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ConnectionStatus, ConnectionStateInput};
rsx! {
    ConnectionStatus {
        idle: true,
        version: "0.1.0".to_string(),
        probe_state: ConnectionStateInput::Reconnecting,
        attempt_number: 2,
        retry_total: 3,
        countdown: 4,
    }
}
```

C'est la paire qui prouve la surcharge. La carte Rust reçoit une sonde *reconnecting* avec un compte à rebours de nouvelle tentative en cours — et peint la même lumière neutre qu'affiche la carte TSX, parce qu'`idle` l'emporte sur la sonde des deux côtés. Posez `idle: false` dans le miroir et ces compteurs resurgissent ; ce seul booléen est la différence entre « prêt à se connecter » et « nous réessayons ».

## Écarts

- **Injection → props.** `HK_CONNECTION_PROBE` / `HK_ENGINE_HEALTH` deviennent des props explicites sur le miroir (`probe_state`, `transport_tier`, `latency_ms`, `degraded`, `quality`, `attempt_number`, `retry_total`, `countdown`, `engine_version`, `engine_build_hash`, `engine_region`, `engine_asn`, `locale`, `localhost`, `on_retry`), dont les défauts sont la sonde inerte telle quelle. Aucune lecture de contexte, aucune récupération réseau, jamais.
- **Une bizarrerie gardée telle quelle.** La coquille Vue passe aussi `attemptNumber` comme `retryCount` du hook d'information (`ProbeResult.retryCount` est l'alias déprécié). Le miroir reproduit ce câblage — `retry_count: Some(props.attempt_number)` — pour qu'un hôte qui lit le compteur de nouvelle tentative voie le même nombre des deux côtés.
- **Deux faits d'hôte deviennent props.** `detectRegion()` lit `navigator.language` et `isLocalhostUrl()` lit `window.location.hostname` en Vue ; un hôte wasip2 n'a ni l'un ni l'autre, donc le miroir prend `locale` (`"en"` par défaut) et `localhost` (`false` par défaut).
- **Forme de la surcouche réseau.** Vue fusionne un objet `network` quand l'enveloppe de santé en porte un ; le miroir prend `engine_region` / `engine_asn` comme deux props facultatifs, et la présence de l'un ou de l'autre signifie que l'objet réseau existait. Un objet réseau sans aucun des deux ne fusionne de toute façon rien, si bien que les résultats s'accordent.
- **[D] `inlineVersions` n'existe qu'en Vue.** `HkStatusBar` a une option de mode compact pour garder les lignes de version en ligne sous 1024 px ; `HkConnectionStatus` la transmet, mais la `ConnectionStatusProps` du miroir n'a pas un tel champ et son appel à `StatusBar` n'en passe aucun. Un pied Rust en mode compact replie donc les versions comme le défaut, quoi que veuille l'hôte.
- **[D] Clés i18n.** Les mots de backend lisent `components.hk.statusBar.backend.{ok,warn,error,unknown}` en Rust contre `hikari::statusBar.backend.*` en Vue, avec les mêmes replis anglais (OK / Degraded / Error / Unknown).
- **Obsolescence.** La coquille Vue lit le magasin de fraîcheur des données de la page (`useDataFreshness`) et transmet `dataStatus` plus les voies périmées, pour que la pastille puisse jaunir quand une voie de scrutation prend du retard. Le miroir n'a pas de magasin et n'en modélise rien — un pied Rust rapporte le lien, pas les données de la page.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `version` | `String` | `"0.1.0"` | — |
| `panelBuildHash` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `backendStatus` | <code>Object as PropType&lt;HkBackendStatus &#124; undefined&gt;</code> | `undefined` | — |
| `standalone` | `Boolean` | `true` | — |
| `compact` | `Boolean` | `false` | — |
| `inlineVersions` | `Boolean` | `false` | — |
| `idle` | `Boolean` | `false` | — |

### Rust

**Propriétés** — `ConnectionStatus`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `version` | `String` | `"0.1.0".to_string()` | The served panel version line (Vue default `"0.1.0"`). |
| `panel_build_hash` | `Option<String>` | `None` | — |
| `backend_status` | `Option<ConnectionBackendStatus>` | `None` | The secondary backend traffic light (Vue: `backendStatus`). |
| `standalone` | `bool` | `true` | Render the shell's own `footer.s-status-bar` band (Vue default true). |
| `compact` | `bool` | `false` | Forwarded to the StatusBar — collapse the pill to the bare dot. |
| `idle` | `bool` | `false` | Resting override: pins the light to the neutral idle state whatever the probe reports (sessionless surfaces set it). |
| `probe_state` | `ConnectionStateInput` | `ConnectionStateInput::Disconnected` | — |
| `transport_tier` | `Option<String>` | `Some("unknown".to_string())` | Canonical transport tier (INERT sentinel: `"unknown"`). |
| `latency_ms` | `Option<f64>` | `None` | — |
| `quality` | `Option<String>` | `None` | The probe's own quality verdict (Vue: `ProbeResult.quality`), when the transport measured one — it wins over the latency ladder. |
| `degraded` | `bool` | `false` | The probe's degraded verdict (Vue: `ProbeResult.degraded`): the link still answers, but only through a fallback lane or with a poor round-trip. |
| `attempt_number` | `u32` | `0` | 1-based connect-attempt counter (also wired as the hook's `retryCount` — the deprecated-alias quirk, kept verbatim). |
| `retry_total` | `u32` | `0` | — |
| `countdown` | `u32` | `0` | Seconds until the next automatic probe attempt. |
| `engine_version` | `Option<String>` | `None` | — |
| `engine_build_hash` | `Option<String>` | `None` | — |
| `engine_region` | `Option<String>` | `None` | Server-reported region (`XX` is the unknown sentinel, ignored). |
| `engine_asn` | `Option<u32>` | `None` | — |
| `locale` | `String` | `"en".to_string()` | `detectRegion`'s input (Vue: `navigator.language`; wasip2 default `en`). |
| `localhost` | `bool` | `false` | `isLocalhostUrl()`'s verdict (Vue: `window.location.hostname`). |
| `on_retry` | `Option<EventHandler<()>>` | `None` | `retryNow` (Vue's inert default is a no-op). |
| `left` | `Option<Element>` | `None` | Extras after the status tags (Vue: the `left` slot). |
| `right` | `Option<Element>` | `None` | Extras on the far right (Vue: the `right` slot). |
| `actions` | `Option<Element>` | `None` | Forwarded to the StatusBar's status-row cluster (Vue: the `actions` slot). |

<!-- api:end -->

## Accessibilité

- La pastille d'état est un vrai contrôle, pas une décoration : l'étiquette est un `<span role="button" tabindex="0">` qui ouvre le popover de détails. Elle gère elle-même Entrée et Espace (avec `preventDefault`), si bien que toute la pastille est atteignable et opérable au clavier.
- En mode `compact`, la pastille se réduit au point et reçoit un `aria-label` qui épelle l'état et les deux versions ; en mode complet les libellés sont du texte visible, donc aucun `aria-label` n'est ajouté et le nom vient du contenu. Cette séparation est ce qui empêche la forme repliée de devenir un bouton sans nom. Ce nom est le même mot que celui de la ligne d'état visible, si bien qu'un lien dégradé est annoncé « Connexion dégradée » — jamais comme connecté, et jamais comme déconnecté.
- Le point de backend porte son état **en couleur seulement** — le span du point n'a pas d'`aria-hidden`, mais il n'a pas de texte non plus, et le mot d'état repose à côté dans `.s-status-bar-tag-value`, si bien que l'annonce se lit « Backend, Degraded » au lieu de dépendre d'une teinte. Gardez le `label` court et le mot d'état fait le travail.
- La bande centrale est un `<div>` vide sans rôle ni contenu ; elle n'est qu'un espaceur de grille et n'apporte rien à l'arbre d'accessibilité.
- Les slots `left`, `right` et `actions` sont transmis tels quels — noms, rôles et ordre de focus viennent tous de ce que l'hôte y place. Le slot `actions` repose au bord droit de la rangée d'état, qui est la seule affordance de reprise dans le popover après le retrait de la nouvelle tentative libellée.
- Quand la scrutation est déconnectée et que l'hôte n'a câblé aucune action, le popover rend une ligne « Click to retry » en `role="button" tabindex="0"` qui gère Entrée et Espace — le chemin de nouvelle tentative existe donc même sans slot d'hôte.
- La surcharge d'inactivité change l'annonce, pas seulement la peinture : une coquille inactive dit qu'elle est inactive même pendant qu'une sonde se reconnecte, ce qui est le but du prop et se lit correctement pour un utilisateur de lecteur d'écran.

## Composants associés

- [ActionBar](./action-bar.md) — l'autre conteneur `theme::` de cette couche : une rangée d'actions plutôt qu'un pied d'état.
