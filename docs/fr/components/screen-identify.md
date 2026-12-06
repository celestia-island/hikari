---
title: Identification d'écran
icon: scan-line
component:
  layer: layer3
  group: window-desktop
  order: 690
  vue: HkScreenIdentifyHost
  rust: ScreenIdentifyHost
---

# ScreenIdentifyHost Identification d'écran

`HkScreenIdentifyHost` est la colle qui répond à « quel écran est-ce ? » : montez-le une fois par fenêtre et n'importe quelle partie de l'application peut demander qu'une grande carte numérotée clignote dans un coin de l'écran, par-dessus tout, pendant quelques secondes. Il ne possède ni la numérotation ni le transport — c'est l'application qui décide comment les écrans se trouvent et quel numéro chacun porte ; hikari possède le temps d'affichage, le compte à rebours, la couche et la carte.

- Montez-le une fois, à côté de l'habillage de la coquille — pas par page, pas par route. Un second hôte rendrait une seconde carte.
- La carte qu'il dessine est `HkScreenIdentifyCard`, qui n'est que de la présentation et peut être montée directement quand l'appelant possède déjà la charge utile et la couche. Déclenchez le clignotement depuis n'importe où par le contexte d'identification d'écran, pas par ce composant.
- La couche sur laquelle il se gare est le HUD ambiant, la même bande que possède `AmbientLayer` ; l'hôte ne choisit rien de la couche au-delà du coin.

## Importation

```tsx
import {
  HkScreenIdentifyHost,
  HkScreenIdentifyCard,
  useScreenIdentify,
  showScreenIdentify,
  dismissScreenIdentify,
  type ScreenIdentifyPlacement,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // ScreenIdentifyHostProps, ScreenIdentifyCardProps, ScreenIdentifyPlacement
use tairitsu_vdom::VElement;        // wrappers around the component call
```

Côté Vue, c'est un vrai composant du barillet plus les trois pièces de la moitié d'état — `useScreenIdentify` pour l'accès réactif, et `showScreenIdentify` / `dismissScreenIdentify` pour l'appel impératif que tout module peut faire. Le côté Rust diffère par nature : `ScreenIdentifyHost` et `ScreenIdentifyCard` sont des composants de racine de crate (aucun chemin `theme::` nécessaire), et la moitié d'état est un jeu de fonctions libres — `show_screen_identify`, `dismiss_screen_identify`, `use_screen_identify` — adossées à un signal `thread_local!` plutôt qu'à un singleton de module, parce qu'une page est une fenêtre.

La seule chose à savoir avant d'écrire une barrière : l'hôte lit ce signal au rendu, si bien qu'une page non sollicitée ne rend **rien**. Un exemple statique peut quand même montrer la carte en montant `ScreenIdentifyCard` directement avec une charge utile, ce que fait la seconde section ci-dessous.

## Monter une fois, et les deux moitiés qu'il rejoint

Tout le travail de l'hôte est une ligne dans le rendu : si l'état n'est pas actif, renvoyer un vnode vide ; sinon rendre `ScreenIdentifyCard` dans `AmbientLayer`. Il ne décide d'aucune politique — ni transports, ni numérotation, ni règles d'application.

`placement` est le coin où la carte se gare : `bottom-left` (le siège par défaut), `bottom-right`, `top-left`, `top-right`. La valeur est *logique*, donc dans une locale de droite à gauche la paire gauche / droite se mire tandis que les bords haut / bas restent en place — « bottom-left » désigne le coin où la lecture commence, pas le coin physique. `label` est une surcharge de nom accessible transmise à la carte ; laissez-le absent et la carte compose son propre nom localisé à partir du numéro et du nom d'écran facultatif.

```hikari rust
fn mounted_host() -> VNode {
    let host = ScreenIdentifyHost(ScreenIdentifyHostProps {
        placement: ScreenIdentifyPlacement::BottomRight,
        label: None,
    });
    tairitsu_vdom::VNode::Fragment(vec![host])
}
rsx! { div { {mounted_host()} } }
```

```hikari tsx
import { HkScreenIdentifyHost } from "@celestia-island/hikari";

export default () => <HkScreenIdentifyHost placement="bottom-right" />;
```

La carte se rend vide parce qu'aucun clignotement n'est en vol dans un processus frais — c'est le bon état de repos, pas un exemple cassé. Chaque branche du contrat (inactif → montrer → battre → fermer) est une fonction pure sur `ScreenIdentifyState`, si bien qu'un hôte peut tester unitairement son propre câblage sans navigateur.

## La charge utile : numéro, nom et temps d'affichage

Une requête porte le `number` à l'échelle de la flotte (une chaîne côté Rust — Vue accepte un nombre ou une chaîne et imprime l'un ou l'autre), un `name` stable facultatif pour la ligne sous le numéro, et une `duration_ms` facultative. `None` prend le temps d'affichage par défaut de trois secondes ; `Some(0)` garde la carte ouverte jusqu'à sa fermeture — le mode « pas de compte à rebours, je la fermerai moi-même » qu'un hôte veut quand la carte est une invite de confirmation plutôt qu'un clignotement.

Les temps d'affichage s'impriment en **secondes entières** par le chiffre roulant partagé, si bien qu'une valeur au-dessus de neuf secondes rogne son chiffre des dizaines : l'identification est censée être un coup d'œil, et le formateur suppose un reste à un seul chiffre. Un second `show` pendant qu'une identification est en vol ne prolonge pas l'ancienne échéance — il redémarre le clignotement avec la nouvelle charge utile et incrémente un compteur de génération, pour que la chaîne de minuteurs en vol remarque l'écart et s'arrête au lieu de se battre contre la nouvelle.

**Mount once, then call from anywhere** — `show_screen_identify`
takes a `ScreenIdentifyRequest`:

```rust
use hikari_components::overlay::{
    ScreenIdentifyHost, ScreenIdentifyRequest, show_screen_identify,
};
use hikari_components::prelude::*;

// Mount once per window: the host paints whatever the singleton holds.
rsx! {
    ScreenIdentifyHost {}
    // …the app
}

// from anywhere (a tray button, a board node, a shortcut):
show_screen_identify(
    ScreenIdentifyRequest::new("7").with_name("Wall B"),
);
```

**`ScreenIdentifyRequest`**

| Prop | Description | Type | Default |
| --- | --- | --- | --- |
| `ScreenIdentifyRequest` / `number` | fleet number or any short label | `String` | — |
| `ScreenIdentifyRequest` / `name` | stable screen name line | `Option<String>` | `None` |
| `ScreenIdentifyRequest` / `duration_ms` | dwell; `Some(0)` holds open | `Option<u64>` | `None` → 3000 |


## La carte elle-même, et le moteur d'exécution que porte l'hôte

`HkScreenIdentifyCard` est la grammaire visuelle que partagent tous les hôtes : un grand carré borné à la fenêtre, à surface claire fixe et numéro noir, pour que la marque se lise à travers une pièce et paraisse identique dans tous les thèmes ; le numéro est le seul élément sonore, et le nom d'écran facultatif comme le compte à rebours roulant sont des pastilles d'angle. `seconds_left` au-dessus de zéro monte le compte à rebours ; zéro cache entièrement la pastille. `placement` et `label` se comportent exactement comme sur l'hôte, parce que l'hôte ne fait que les transmettre.

**[D]** La moitié d'état est là où le miroir s'écarte de Vue, et ces écarts sont ce sur quoi un hôte Rust doit agir. Vue programme `setTimeout` + `setInterval` ; tairitsu n'a aucun hook de minuteur limité au composant, donc le miroir programme une seule chaîne de `platform::set_timeout` à travers un compteur de génération, et c'est le battement qui franchit l'échéance qui termine le clignotement. Deux défauts de Vue sont corrigés plutôt que mirés : un battement pouvait nettoyer le minuteur de temps d'affichage et laisser le clignotement actif pour toujours, et un battement pouvait peindre un reste nul une image trop tôt. Les clignotements maintenus ouverts (`duration_ms: 0`) ne programment aucune chaîne dans aucune implémentation. Le nom accessible se compose depuis les clés `hikari-i18n` plutôt que depuis le contexte i18n de Vue, et le miroir expose `screen_identify_host_content` comme toute la décision de l'hôte sous forme de fonction pure — inactif ne rend rien, actif rend la carte sur la couche ambiante.

```hikari rust
fn identify_card() -> VNode {
    let card = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "3".to_string(),
        name: Some("Studio left".to_string()),
        seconds_left: 3,
        placement: ScreenIdentifyPlacement::TopRight,
        label: None,
        countdown_key: String::new(),
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {identify_card()} } }
```

```hikari tsx
import { HkScreenIdentifyCard } from "@celestia-island/hikari";

export default () => (
  <HkScreenIdentifyCard number={3} name="Studio left" secondsLeft={3} placement="top-right" />
);
```

C'est la carte que l'hôte dessine pendant qu'un clignotement est vivant : le numéro, le nom stable en dessous, et trois secondes sur la pastille. `countdown_key` est une identité réservée au miroir pour le registre de bascule partagé — l'hôte compose numéro plus génération du clignotement pour qu'un nouveau clignotement du même numéro reparte d'un emplacement au repos ; une valeur vide retombe sur le numéro seul, exactement comme ici.

La couche ambiante sous la carte est ce qui fait survivre la marque : elle repose sur la bande HUD, qui se peint au-dessus de tout popup, arrière-plan de dialogue modal compris, et elle tient ses propres événements de pointeur à l'écart pour que la carte ne bloque jamais un clic. La carte porte `role="status"` et le nom accessible ; la couche ne porte délibérément aucun libellé, parce qu'un second repère pour un hôte décoratif n'ajouterait que du bruit.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `placement` | `String as PropType<ScreenIdentifyPlacement>` | `"bottom-left"` | — |
| `label` | `String` | `undefined` | — |

### Rust

**Propriétés** — `ScreenIdentifyHost`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `placement` | `ScreenIdentifyPlacement` | `ScreenIdentifyPlacement::BottomLeft` | Screen corner; defaults to the shared bottom-left seat. |
| `label` | `Option<String>` | `None` | Accessible label override forwarded to the card. |

<!-- api:end -->

## Accessibilité

- La carte est `role="status"` avec un `aria-label` composé du numéro et du nom facultatif — « Screen 3 » ou « Screen 3, Studio left » — ou du prop `label` explicite quand il est passé. Le span du numéro et celui du nom sont du texte ordinaire dans cette région de statut libellée.
- La pastille de compte à rebours est `aria-hidden` : les secondes sont un repère de rythme visuel, pas une information dont un lecteur d'écran a besoin, et annoncer un nombre changeant sur une région de statut ne serait que du bruit. Le temps d'affichage se ressent donc, il ne se lit pas.
- Rien sur la carte n'est focalisable et la couche ambiante au-dessus est inerte au pointeur, si bien que le clignotement ne vole jamais le focus et n'intercepte jamais une pression. C'est pourquoi `dismissScreenIdentify` existe comme chemin programmatique plutôt que comme bouton.
- Parce que l'hôte ne rend rien au repos, une région de statut n'apparaît dans l'arbre d'accessibilité que pendant qu'un clignotement est vivant — le comportement d'annonce polie qu'un nœud `role="status"` est censé avoir, plutôt qu'une région vide permanente.
- La valeur de placement est logique, donc elle se mire dans une locale de droite à gauche ; les bords haut / bas ne bougent pas. Un hôte qui place un autre habillage près du même coin devrait utiliser le même siège logique.

## Composants associés

- [AmbientLayer](./ambient-layer.md) — la bande HUD sur laquelle l'hôte gare la carte, et le composant qui possède le fait de peindre au-dessus de tout popup, arrière-plan de dialogue modal compris.
