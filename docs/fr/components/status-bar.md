---
title: Barre d'état
icon: activity
component:
  layer: layer3
  group: page-scaffold
  order: 703
  parent: admin-shell
  vue: HkStatusBar
  rust: StatusBar
---

# StatusBar Barre d'état

`HkStatusBar` est la pastille d'état de la bande de pied : un point de feu de circulation, la version du panneau servi et (facultativement) la version du moteur, avec une carte de détails à la demande qui liste l'état du lien et sa latence, avec une seconde ligne sous les millisecondes nommant le palier de protocole, la région réseau et le numéro d'AS, plus la progression de nouvelle tentative et les rangées supplémentaires qu'un hôte ajoute. C'est la barre qui dit à un opérateur de console si la chose qu'il regarde parle encore à la chose derrière elle.

- Recourez-y comme slot `footer` de [AdminShell](./admin-shell.md) / [FaceShell](./face-shell.md) — une bande fixe réservée au bas du cadre — ou comme pastille nue dans une bande que l'hôte possède déjà (`standalone={false}`).
- `compact` la replie sur le point seul pour les téléphones et les pieds étroits ; l'état voyage alors dans le nom accessible et les rangées de détail passent dans la carte.
- Une pastille qui énonce un *lien* sans aucune rangée de version est `StatusPill` ; une seule rangée de couples clé / valeur est `StatusRow`.

## Importation

```tsx
import { HkStatusBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StatusBar, StatusBarProps, StatusBarConnection, StatusBarExtraDetail
use hikari_components::prelude::*; // rsx!, VNode, VElement, event_handler
```

`HkStatusBar` est dans le barillet Vue sous son nom propre et sous `HStatusBar` ; la barre lit directement le verdict de fraîcheur de données de la page et le magasin de messages de statut, si bien que la plupart des hôtes ne passent rien au-delà des versions et de l'état de connexion. Côté Rust, `StatusBar` est un composant de **racine de crate** aux props dans le prelude ; `StatusBarConnection` (les six états) et la forme de détail supplémentaire sont de racine de crate aussi.

## La pastille, les versions et l'état de connexion

`version` est la ligne de version propre au panneau et vaut `0.1.0` par défaut. `engine_version` ajoute une seconde cellule libellée et se cache quand elle est absente ; `panel_build_hash` et `engine_build_hash` se fondent dans leurs lignes par la règle en ensembles de la famille — chaque jeton séparé par espace de la ligne de version puis l'estampille sont indexés, et un doublon est écarté, si bien qu'aucun couple d'entrées ne peut imprimer une identité deux fois tandis qu'un commit *différent* reste toujours visible (cette dérive est le signal d'intégration périmée qui vaut la peine d'être vu).

`connection_status` vaut `connected`, `degraded`, `reconnecting`, `connecting`, `disconnected` (le défaut) ou `idle`, et c'est ce que peint le point : vert pour un lien sain, **jaune** pour un lien dégradé, ambre pour un lien en reconnexion ou en connexion, rouge pour un lien déconnecté, et le gris neutre pour `idle`. `idle` est le feu de repos « la coquille est vivante mais pas de session » que porte une page de connexion.

`degraded` est l'état de première classe du « le lien marche encore, mais mal » : une voie de repli a gagné la course, ou l'aller-retour est mauvais. Le rouge reste réservé à « aucune voie ne marche du tout » — un lien lent mais fonctionnel était auparavant peint en rouge, ce qui se lisait comme une panne que l'opérateur ne pouvait pas réparer.

```hikari tsx
import { HkStatusBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkStatusBar version="0.12.3+7c1e2a4" engineVersion="0.4.0+91ab7de" connectionStatus="connected" latencyMs={18} standalone={false} />
    <HkStatusBar version="0.12.3" connectionStatus="reconnecting" attemptNumber={2} countdown={4} standalone={false} />
  </div>
);
```

```hikari rust
fn band() -> VNode {
    let bar = StatusBar(StatusBarProps {
        version: "0.12.3+7c1e2a4".to_string(),
        engine_version: Some("0.4.0+91ab7de".to_string()),
        connection_status: StatusBarConnection::Connected,
        latency_ms: Some(18.0),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {band()} } }
```

La première carte est la forme saine — deux cellules de version et un point vert. La seconde est en pleine reconnexion, où la carte montrerait la rangée de nouvelle tentative avec le budget d'essais et le compte à rebours roulant. Le miroir épelle les mêmes champs en snake case et prend les valeurs fusionnées directement, parce que `connectionInfo` y est aplati.

## Le feu dégradé

Un lien dégradé est énoncé, pas caché. La pastille passe au **JAUNE**, son mot d'état lit « Connexion dégradée », et la carte de détails n'ajoute aucune rangée explicative sous ce mot (la rangée d'indice en italique a été retirée le 2026-12-29 — le mot du titre porte le verdict à lui seul). Le feu ne réessaie délibérément **pas** sur une pression (il n'y a rien à réessayer : la voie a répondu), il ne pousse ni échelle de nouvelle tentative ni rangée « Click to retry », et le clignotement de récupération reste l'affaire du seul feu vert — revenir de dégradé à sain est une vraie récupération et clignote ; la première connexion de la vie du composant reste silencieuse.

Le verdict est celui de la sonde, et les deux runtimes le replient de la même façon. Vue peint dégradé quand l'état de la sonde est `degraded`, quand une sonde connectée lève `degraded: true` (une voie de repli a gagné la course), ou quand la qualité dérivée vaut `poor` ; `useConnectionInfo` fait le même repli pour `HkConnectionInfo.state`. Le miroir porte les mêmes trois états (`StatusBarConnection::Degraded`, `ConnectionStateInput::Degraded`, `ConnectionInfoState::Degraded`) et les mêmes deux verdicts de sonde en props (`degraded: bool`, `quality: Option<String>`). Un hôte qui ne connaît qu'un aller-retour en millisecondes n'a pas à le classifier : l'échelle de latence partagée s'en charge — `<= 120ms` excellent, `<= 350ms` bon, `<= 900ms` passable, au-delà mauvais — et c'est la même échelle sur laquelle roule l'encre de la puce de latence.

```hikari tsx
import { HkStatusBar } from "@celestia-island/hikari";

export default () => (
  <HkStatusBar version="0.12.3" connectionStatus="degraded" latencyMs={640} standalone={false} />
);
```

```hikari rust
fn degraded_pill() -> VNode {
    let bar = StatusBar(StatusBarProps {
        version: "0.12.3".to_string(),
        connection_status: StatusBarConnection::Degraded,
        latency_ms: Some(640.0),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {degraded_pill()} } }
```

La carte ci-dessus est la forme jaune : une pastille, un aller-retour de 640 ms, aucun réessai nulle part.

## La carte de détails : état, résumé de latence et nouvelles tentatives

La carte ne s'ouvre que quand l'hôte le demande : `popup_open` est contrôlé dans le miroir et possédé en interne en Vue, et une pression sur la pastille a la même sémantique « demander l'ouverture et, quand le mode le permet, réessayer » des deux côtés. Dedans, le titre est toujours un état définitif — jamais un substitut « chargement » — les rangées de version apparaissent d'emblée, et les éléments dépendants de la sonde (nouvelle tentative, la ligne de transport sous la latence, détails supplémentaires) ne rejoignent la carte qu'une fois leurs faits existants.

`transport_tier` est désormais l'étiquette de protocole de la ligne de résumé sous la pastille de latence, et non une rangée autonome. La valeur sentinelle `none` (ainsi que `unknown`) supprime toute la ligne de transport, ce que passe une coquille de bureau quand « connecté » ne signifie que la face locale est debout et qu'il n'y a aucun transport à décrire. `region`, `asn` et `is_localhost` conservent leurs faits sur cette seconde ligne sous la forme `region · AS<n> · Local` ; la région reste l'analyse dérivée de l'ASN fournie par l'appelant — ce changement ne déplace que son affichage et ne modifie ni le verdict ni sa source de données. `attempt_number` / `max_retries` / `countdown` remplissent la rangée de nouvelle tentative. `extra_details` ajoute des rangées d'hôte (un endpoint de passerelle, un registre) après les rangées de version.

La colonne de métadonnées est plafonnée à `min(200px, 45vw)` et alignée à droite ; l'étiquette de protocole garde sa largeur tandis que la cellule réseau se tronque par une ellipse et que la phrase complète reste lisible via son `title`. Pendant la connexion, l'étiquette lit `Probing...` et porte la teinte d'avertissement. Avec la sentinelle `none`/`unknown`, toute la ligne de transport est supprimée (comme avant) ; une pastille de latence, si elle existe, reste seule.

L'encre de la puce de latence roule sur la même échelle que le verdict dégradé : `<= 120ms` et `<= 350ms` se lisent comme sains, `<= 900ms` porte la teinte d'avertissement, et seul un aller-retour plus lent passe au rouge — un panneau à 100 ms sur une liaison montante lente n'est pas une panne.

```hikari tsx
import { HkStatusBar } from "@celestia-island/hikari";

export default () => (
  <HkStatusBar
    version="0.12.3"
    connectionStatus="connecting"
    transportTier="ws"
    latencyMs={42}
    attemptNumber={1}
    countdown={2}
    onRetry={() => {}}
    extraDetails={[{ key: "gateway", label: "Gateway", value: "gw-01.example" }]}
  />
);
```

```hikari rust
fn card_rows() -> VNode {
    let bar = StatusBar(StatusBarProps {
        version: "0.12.3".to_string(),
        connection_status: StatusBarConnection::Connecting,
        transport_tier: Some("ws".to_string()),
        latency_ms: Some(42.0),
        attempt_number: Some(1),
        max_retries: Some(3),
        countdown: Some(2.0),
        extra_details: vec![StatusBarExtraDetail {
            key: "gateway".to_string(),
            label: "Gateway".to_string(),
            value: "gw-01.example".to_string(),
            ..Default::default()
        }],
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {card_rows()} } }
```

La carte ci-dessus est la forme « les faits arrivent » : une latence avec son résumé de protocole en dessous, un budget de nouvelle tentative avec compte à rebours, et une rangée fournie par l'hôte. La rangée de connexion est toujours le titre ; tout le reste apparaît à mesure que ses faits existent.

## Bande autonome, compactage et écarts

`standalone` (`true` par défaut) enveloppe la pastille dans la bande `footer.s-status-bar` propre à la coquille, fixée au bas de la fenêtre avec le z-index de barre d'outils — c'est la forme que veut le slot `footer` de la coquille. `standalone={false}` ne renvoie que la pastille, pour qu'un hôte qui possède son pied puisse la poser dans sa propre barre.

`compact` replie la pastille sur le point : aucun texte d'état en ligne (une direction constante — c'est le nom accessible qui porte l'état) et les rangées de version passent dans la carte. `inline_versions` remontre les rangées de version même en compact, pour les pieds larges qui partagent la bande avec un commutateur centré ; la feuille les replie de nouveau sous 1024 px, où la largeur du commutateur l'emporte.

**[D]** Les écarts du miroir, tels que son propre en-tête les énonce : `connectionInfo` est aplati dans les props que l'hôte fusionne ; il n'y a **ni minuteur d'ouverture / fermeture au survol ni moteur tactile** — le miroir garde la sémantique de tape sur `click` et laisse l'hôte piloter `popup_open` depuis ses propres événements de pointeur ; le clignotement de récupération est un drapeau `recovered` contrôlé calculé par `status_bar_recover_flash` plutôt qu'un minuteur interne de 1200 ms ; le compte à rebours de nouvelle tentative utilise le composant de chiffre miré, mais la cellule de version n'a pas de miroir de défilé, donc une longue identité de branche se rogne au lieu de défiler ; les noms de région se résolvent par la clé i18n puis par le code brut ; et les glyphes lucide de Vue se projetent sur les membres lucide embarqués que dessinent les noms `MdiIcon`. Vue lit aussi lui-même le magasin de messages de statut, tandis que le miroir prend `actions` comme slot d'élément.

```hikari tsx
import { HkStatusBar } from "@celestia-island/hikari";

export default () => (
  <HkStatusBar
    version="0.12.3"
    engineVersion="0.4.0"
    connectionStatus="connected"
    standalone={false}
    compact
    inlineVersions
    dataStatus="stale"
    dataLanes={[{ key: 1, label: "Providers list", lastOkAt: 1_700_000_000 }]}
    onRefreshData={() => {}}
  />
);
```

```hikari rust
fn compact_pill() -> VNode {
    let bar = StatusBar(StatusBarProps {
        version: "0.12.3".to_string(),
        engine_version: Some("0.4.0".to_string()),
        connection_status: StatusBarConnection::Connected,
        standalone: false,
        compact: true,
        inline_versions: true,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {compact_pill()} } }
```

La carte Vue est la forme compacte mais en ligne avec un verdict de données périmées — le feu jaune et l'action de relance appartiennent au canal de fraîcheur de Vue, que le miroir ne porte pas (il n'a pas de props de voie). La carte Rust est la même pastille sans la bande, montrant les deux rangées gardées en ligne.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `version` | `String` | `"0.1.0"` | — |
| `engineVersion` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `panelBuildHash` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `engineBuildHash` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `connectionStatus` | <code>String as PropType&lt; "connected" &#124; "degraded" &#124; "reconnecting" &#124; "disconnected" &#124; "connecting" &#124; "idle" &gt;</code> | `"disconnected"` | — |
| `connectionInfo` | <code>Object as PropType&lt;HkConnectionInfo &#124; null&gt;</code> | `null` | — |
| `standalone` | `Boolean` | `true` | — |
| `compact` | `Boolean` | `false` | — |
| `inlineVersions` | `Boolean` | `false` | — |
| `onRetry` | `Function as PropType<() => void>` | `undefined` | — |
| `latencyMs` | `Number` | `null` | — |
| `transportTier` | `String as PropType<string>` | `undefined` | — |
| `attemptNumber` | `Number` | `undefined` | — |
| `countdown` | `Number` | `undefined` | — |
| `extraDetails` | `Array as PropType< Array<{ key: string; icon?: unknown; label: string; value: string }> >` | `undefined` | — |
| `dataStatus` | <code>String as PropType&lt;"idle" &#124; "fresh" &#124; "stale"&gt;</code> | `undefined` | — |
| `dataLanes` | `Array as PropType<Array<{ key: number; label: string; lastOkAt: number }>>` | `undefined` | — |
| `onRefreshData` | `Function as PropType<() => void>` | `undefined` | — |
| `statusMessages` | <code>Array as PropType&lt;readonly HkStatusMessageRow[] &#124; undefined&gt;</code> | `undefined` | — |

### Rust

**Propriétés** — `StatusBar`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `has_connection_info` | `Option<bool>` | `None` | Whether Vue's `connectionInfo` object exists (`None` derives it from the flattened fields; see the header's flattening delta). |
| `version` | `String` | `"0.1.0".to_string()` | The served panel version line (Vue default `"0.1.0"`). |
| `engine_version` | `Option<String>` | `None` | The engine's version line; `None` hides the engine row. |
| `panel_build_hash` | `Option<String>` | `None` | The panel's build stamp (merged once with `version`). |
| `engine_build_hash` | `Option<String>` | `None` | The engine's build stamp. |
| `connection_status` | `StatusBarConnection` | `StatusBarConnection::Disconnected` | Connection state. |
| `quality` | `Option<String>` | `None` | Probe quality (<code>excellent &#124; good &#124; fair &#124; unknown &#124; …</code>). |
| `latency_ms` | `Option<f64>` | `None` | Round-trip latency in ms. |
| `transport_tier` | `Option<String>` | `None` | Transport tier (`ws` / `http` / `none` / `unknown` …); `None` reads as `ws`, like Vue's `props.transportTier ?? info.tier ?? "ws"`. |
| `attempt_number` | `Option<u32>` | `None` | Retry attempt number (the retry row renders while connecting). |
| `max_retries` | `Option<u32>` | `None` | The retry budget (defaults to 3, like Vue). |
| `countdown` | `Option<f64>` | `None` | Countdown seconds until the next retry. |
| `region` | `Option<String>` | `None` | The probed network region code. |
| `asn` | `Option<u32>` | `None` | The probed AS number. |
| `is_localhost` | `bool` | `false` | The panel is a local one (no transport/region facts). |
| `standalone` | `bool` | `true` | Render the shell's own `footer.s-status-bar` band (Vue default true); `false` renders the tag alone for a host that owns its footer. |
| `compact` | `bool` | `false` | Collapse the pill to the bare dot (the version rows move into the details card via the sheet's `[data-compact]` rule). |
| `inline_versions` | `bool` | `false` | Keep the version rows inline even when `compact` — the sheet's `[data-compact][data-inline-versions]` rule shows what `[data-compact]` alone hides, and folds them back below 1024px (the mirrored sheet carries the fold). |
| `extra_details` | `Vec<StatusBarExtraDetail>` | `[]` | Extra rows appended after the version rows. |
| `popup_open` | `bool` | `false` | CONTROLLED details-card visibility (Vue: `popupOpen`). |
| `popup_touch_opened` | `bool` | `false` | Whether the open card was opened by a TAP — Vue uses it to close on an outside tap instead of the mouseleave timer (touch has no hover model). |
| `popup_anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect to anchor the card against (`feedback::popover::anchor_rect_from_element_id` measures one by id). |
| `recovered` | `bool` | `false` | CONTROLLED recovery-flash flag (Vue: the `recovering` ref); see `status_bar_recover_flash`. |
| `actions` | `Option<Element>` | `None` | The host's action cluster for the card's header row (Vue: the `actions` slot). |
| `on_retry` | `Option<EventHandler<()>>` | `None` | Retry requested (Vue: `props.onRetry`). |
| `on_popup_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired card state (Vue: the popover's `update:modelValue`, plus the hover/tap engines the mirror leaves to the host). |

<!-- api:end -->

## Accessibilité

- La pastille est un élément `role="button"` avec `tabindex="0"` et un `aria-label` décrivant l'état du lien ; en mode compact, ce libellé est aussi l'endroit où vit le texte d'état, pour que le point ne soit jamais le seul porteur du sens. Ce nom prononce aussi le mot dégradé (« Connexion dégradée · 0.12.3 ») : un point jaune seul laisserait un utilisateur de lecteur d'écran avec une couleur et aucun verdict.
- Les cellules de version portent des attributs `title` avec le texte entier, pour qu'une identité de branche rognée reste lisible au survol et par un lecteur d'écran qui lit le titre, même là où le défilé la ferait défiler autrement.
- Le compte à rebours dans la rangée de nouvelle tentative est le chiffre roulant partagé et il est décoratif de la même façon que le compte à rebours d'identification d'écran — le budget de nouvelle tentative est énoncé en mots à côté.
- La carte de détails est une surface popup ancrée à la pastille, pas un dialogue modal : elle ne piège pas le focus et ne bloque pas la page. Un hôte qui l'ouvre sur une tape devrait aussi faire marcher la fermeture à la tape extérieure, parce que le miroir ne porte aucun minuteur de fermeture au survol propre.
- La bande est en `position: fixed` en bas avec le z-index de barre d'outils ; réserver sa hauteur par la coquille (un slot `footer` rempli ou `footer_height`) est ce qui garde les dernières rangées de contenu hors de dessous.
- Le verdict de données de la page — quand un hôte en fournit un — ne prime sur rien : un lien déconnecté est rouge et un lien en connexion ambre quoi qu'il arrive, et un verdict périmé ne s'affiche jamais que sur un feu autrement sain, pour que le feu ne mente jamais sur le lien en rapportant des données périmées. Un lien dégradé garde son verdict dégradé pour la même raison : la voie de données de la page ne peut pas rendre vert un lien qui marche mais lentement.

## Composants associés

- [AdminShell](./admin-shell.md) — le cadre dont le slot `footer` accueille cette bande, et le composant qui réserve sa hauteur sous le corps défilant.
