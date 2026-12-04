---
title: PersistentToast Notification persistante
icon: bell-ring
component:
  layer: layer2
  group: popovers
  order: 200
  vue: HkPersistentToast
  rust: PersistentToast
---

# PersistentToast Notification persistante

`HkPersistentToast` est la puce d'état persistante des barres d'habillage : une icône de teinte (ou un indicateur) plus un libellé qui se tronque au lieu de passer à la ligne, une croix facultative à côté, et — quand un slot `detail` existe — une carte riche qui s'ouvre sous la puce au survol ou au focus et que l'on peut épingler d'un clic. Elle ne se ferme jamais d'elle-même : l'hôte la monte tant qu'une condition tient (un chargement en cours, une panne amont) et la démonte quand la condition disparaît.

- Recourez-y quand l'état appartient à la **barre** plutôt qu'au contenu de la page — une puce de chargement dans une barre de titre, un indicateur de panne dans une bande d'état — et que le détail mérite plus qu'une infobulle.
- Un message transitoire qui doit disparaître de lui-même est une [Toast](./toast.md) ; une question sur laquelle le flux attend est une [BlockingToast](./blocking-toast.md) ; une rangée de ces puces avec un débordement « +N » est un [PersistentToastGroup](./persistent-toast-group.md).
- Sans slot `detail`, la puce est un simple `span` — du texte d'état avec une icône, rien à survoler, rien à focaliser.

## Importation

```tsx
import { HkPersistentToast } from "@celestia-island/hikari";
import type { PersistentToastTone } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PersistentToast, PersistentToastTone, use_portal, PersistentToastComponent,
                                   // persistent_toast_card_style, persistent_toast_wrap_style,
                                   // persistent_toast_is_escape
use hikari_components::prelude::*; // PersistentToastProps, rsx!, VNode, EventHandler
```

Le composant Vue est exporté sous deux noms, le déprécié `HPersistentToast` et `HkPersistentToast` — importez la graphie `Hk`. La forme Rust est `PersistentToast(PersistentToastProps { … })`.

Hors d'une barrière, une puce s'appelle directement — `PersistentToast(PersistentToastProps { … })`. Dans un bloc `rsx!`, `PersistentToast { … }` ne compile que quand aucun `detail` n'est fourni : une carte s'ouvre quand un pointeur atteint la puce, et ce chemin appelle `use_portal()`, qui fait un `expect()` sur un `PortalProvider` au-dessus de la puce. Une barrière sans fournisseur échoue donc à l'exécution avec `called `Option::unwrap()` on a `None` value` (le site de panique est `use_context::<PortalContext>().expect("PortalContext not found")`).

## Teintes, libellé et la croix

Vue déclare cinq teintes ; Rust en déclare quatre — `loading` rend l'indicateur CSS de la feuille, `warning` / `error` le triangle d'alerte et `info` le glyphe d'information. Le libellé se tronque et ne passe jamais à la ligne — la puce est de l'habillage, et un long texte ne doit pas remettre en page une barre de titre. `iconOnly` abandonne entièrement le span de libellé et déplace le libellé dans le nom accessible de la puce, pour les barres étroites. `dismissible` rend la croix comme bouton **frère** de la puce, jamais enfant (un bouton dans un bouton est du balisage mort) et émet `dismiss`.

```hikari tsx
import { HkPersistentToast } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkPersistentToast tone="loading" label="Loading stats" />
    <HkPersistentToast tone="success" label="All services healthy" />
    <HkPersistentToast tone="warning" label="Upstream fault" dismissible />
    <HkPersistentToast tone="error" label="Persistence unavailable" dismissible />
  </div>
);
```

```hikari rust
rsx! {
    div {
        PersistentToast { tone: PersistentToastTone::Loading, label: "Loading stats".to_string() }
        PersistentToast { tone: PersistentToastTone::Info, label: "All services healthy".to_string() }
        PersistentToast {
            tone: PersistentToastTone::Warning,
            label: "Upstream fault".to_string(),
            dismissible: true,
        }
        PersistentToast {
            tone: PersistentToastTone::Error,
            label: "Persistence unavailable".to_string(),
            dismissible: true,
        }
    }
}
```

Les quatre mêmes puces dans les deux cartes : un indicateur, deux glyphes d'information, un triangle d'alerte — et une croix sur les deux fermables. Pressez une croix dans la carte TSX et rien n'arrive à la puce : la fermeture est une décision de l'**hôte** (`dismiss` lui dit que l'utilisateur l'a demandé) et la page de documentation n'a pas d'hôte.

## La carte de détail : survol, épinglage, Échap

Avec un slot `detail`, la puce devient un **bouton**. La survoler pendant `openDelay` (150 ms) ou la focaliser ouvre la carte ancrée sous la puce, alignée sur la fin ; déplacer le pointeur sur la carte annule le minuteur de fermeture, la quitter le réarme à `closeGrace` (250 ms). Un clic **épingle** la carte : une carte épinglée ignore la sortie du survol et ne se ferme que sur son propre Échap, un clic sur la puce ou un clic extérieur. L'enveloppe porte `role="status"` + `aria-live="polite"`, si bien qu'un changement de libellé est annoncé sans voler le focus — la propriété sur laquelle repose une puce de chargement de barre de titre.

```hikari tsx
import { HkPersistentToast } from "@celestia-island/hikari";

export default () => (
  <HkPersistentToast
    tone="error"
    label="Upstream fault"
    dismissible
    detailLabel="Fault detail"
    v-slots={{ detail: () => <p>Retrying in 30 seconds.</p> }}
  />
);
```

```hikari rust
rsx! {
    div {
        PersistentToast {
            tone: PersistentToastTone::Error,
            label: "Upstream fault".to_string(),
            dismissible: true,
            detail_label: "Fault detail".to_string(),
            detail: Some(rsx! {
                p { "Retrying in 30 seconds." }
            }),
        }
    }
}
```

Les deux cartes montrent la face **fermée** — la puce avec sa croix — parce que l'état ouvert de la carte est de l'interaction, pas du balisage : survolez ou cliquez la puce TSX pour voir la carte, et cette carte se rend depuis le slot `detail`. La carte Rust garde son `detail` dans le même document ; une capture ne peut pas l'ouvrir.

> **Écarts Rust, déclarés dans la source.** Le miroir positionne la carte en CSS plutôt que par une lecture de mise en page : l'enveloppe est en `position: relative` et la carte en `position: absolute; top: calc(100% + 6px); inset-inline-end: 0`, si bien que l'écart aligné sur la fin de 6 px survit sans `getBoundingClientRect`, et le bornage de 8 px à la fenêtre plus l'écouteur de redimensionnement ont disparu. La carte reste dans l'enveloppe de la puce au lieu de se téléporter vers la racine de surcouche, ce qui imbrique un `div` dans le `span` de l'enveloppe. Il n'y a **aucune jointure d'écouteur au niveau du document**, donc une carte épinglée se ferme sur un clic de la puce, sur Échap tant que la puce est focalisée, ou sur la perte de focus de la puce — pas sur un clic extérieur. La carte garde la classe `hii-dropdown-content` de Vue mais pas la surface de verre qu'elle nomme (cette feuille est côté Vue), donc elle se peint avec la géométrie de cette feuille seulement. Et le glyphe de la puce ne peut pas porter `aria-hidden` comme le fait le svg lucide.

> **Manques Rust.** Les lignes `rsx!` qui ne posent que des champs `.to_string()` / d'énumération (les puces ci-dessus et ci-dessous) construisent ; une ligne qui passe aussi `detail:` compile, mais sa carte est inatteignable sauf si un `PortalProvider` se trouve au-dessus de la puce. `PersistentToastTone` n'a pas de variante `Success` — le `tone="success"` de Vue (un glyphe de coche et la règle de feuille `hk-persistent-toast--success`) n'a pas de jumeau Rust, donc une puce de succès y est dessinée avec `Info`. L'état d'interaction vit dans un registre de module indexé par `instance_key` (avec un repli sur `tone|label`), parce qu'un signal par rendu réinitialiserait l'état même qui a déclenché le rendu. Deux puces d'une même barre avec la même teinte **et** le même libellé partagent leur état ouvert/épinglé, et une puce dont le libellé change pendant que sa carte est ouverte perd cet état ouvert — passez `instance_key` quand cela peut arriver. `PersistentToast` n'a pas non plus de pendant `icon_only` : `iconOnly` est un prop réservé à Vue.

```hikari rust
rsx! {
    div {
        PersistentToast {
            tone: PersistentToastTone::Loading,
            label: "Loading stats".to_string(),
            instance_key: "stats".to_string(),
        }
        PersistentToast {
            tone: PersistentToastTone::Loading,
            label: "Loading stats".to_string(),
            instance_key: "stats-archive".to_string(),
        }
    }
}
```

Deux puces de teinte et de libellé identiques, tenues séparées par `instance_key` — sans lui, un survol de la première ouvrirait les deux cartes. Vue n'a pas une telle jointure parce que chaque puce possède sa propre instance de composant.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `tone` | `String as PropType<PersistentToastTone>` | `"info"` | — |
| `label` | `String` | `""` | — |
| `detailLabel` | `String` | `""` | — |
| `dismissible` | `Boolean` | `false` | — |
| `openDelay` | `Number` | `150` | — |
| `closeGrace` | `Number` | `250` | — |
| `iconOnly` | `Boolean` | `false` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `dismiss` | — |

### Rust

**Propriétés** — `PersistentToast`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `tone` | `PersistentToastTone` | `PersistentToastTone::Info` | Chip tone: `loading` renders the spinner, the rest a static glyph. |
| `label` | `String` | `""` | Text beside the icon (truncates, never wraps). |
| `detail_label` | `String` | `""` | `aria-label` of the detail card (Vue: `detailLabel`). |
| `dismissible` | `bool` | `false` | Render the ✕ affordance beside the chip and fire `Self::on_dismiss`. |
| `open_delay` | `u32` | `150` | Hover delay before the card opens (ms). |
| `close_grace` | `u32` | `250` | Grace period before the card closes after a hover-out (ms). |
| `detail` | `Option<Element>` | `None` | The card content (Vue: the `detail` slot). |
| `on_dismiss` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the ✕ is clicked (Vue: the `dismiss` emit). |
| `instance_key` | `String` | `""` | Interaction-state identity (see the STATE HOME delta). |

<!-- api:end -->

## Accessibilité

- L'enveloppe est une région live (`role="status"`, `aria-live="polite"`) : un libellé qui change pendant que la puce repose dans une barre est annoncé une fois, poliment, sans déplacer le focus.
- Une puce interactive est un vrai `button` avec `aria-expanded`, `aria-haspopup` et `aria-controls` pointant vers l'identifiant de la carte, si bien que le type de contrôle, l'état ouvert et le popup qu'il possède sont tous énoncés. Une puce non interactive est un `span` — correctement non focalisable.
- En mode `iconOnly`, le libellé passe dans `aria-label`, si bien que la puce garde un nom tout en n'affichant que son glyphe.
- La croix est un bouton à icône frère avec le nom i18n `Dismiss` ; la carte est un `role="group"` dont le nom est `detailLabel` (quand il est fourni) — un groupe, pas un dialogue, parce qu'elle ne piège jamais l'interaction.
- La carte s'ouvre au survol **et** au focus, et un clic l'épingle, si bien que les utilisateurs au clavier et au tactile obtiennent la même carte qu'un utilisateur à la souris.
- Le glyphe de teinte est décoratif ; c'est le libellé qui porte le sens. Ne comptez pas sur la teinte seule : dites quelle est la condition dans le libellé.

## Composants associés

- [PersistentToastGroup](./persistent-toast-group.md) — la rangée de ces puces avec un débordement « +N ».
- [Toast](./toast.md) — la pile transitoire pour les messages qui se retirent eux-mêmes.
- [BlockingToast](./blocking-toast.md) — l'invite qui attend une réponse.
- [IconButton](./icon-button.md) — la croix ghost sur laquelle repose la fermeture.
