---
title: Carte d'identification d'écran
icon: monitor-smartphone
component:
  layer: layer3
  group: window-desktop
  order: 691
  parent: screen-identify
  vue: HkScreenIdentifyCard
  rust: ScreenIdentifyCard
---

# ScreenIdentifyCard Carte d'identification d'écran

`HkScreenIdentifyCard` est la grande carte numérotée qui répond à « quel écran est-ce ? » — un grand carré avec un numéro noir, un nom d'écran facultatif dessous, et une pastille de compte à rebours roulante dans le coin. Elle appartient à la famille d'identification d'écran dont l'hôte ([ScreenIdentifyHost](./screen-identify.md)) la monte sur la couche HUD ambiante ; la carte elle-même n'est que de la présentation et ne peint que ce qu'on lui donne.

- Montez-la directement seulement quand l'appelant possède déjà les deux moitiés que l'hôte fournit d'ordinaire : l'état de charge utile / compte à rebours et la couche sur laquelle elle se gare. Sinon montez l'hôte une fois et déclenchez les clignotements par le contexte d'identification d'écran.
- La carte est délibérément à l'épreuve du thème : une surface claire fixe et un chiffre noir, pour qu'un numéro scotché sur un mur d'écrans se lise pareil dans tous les thèmes et soit reconnaissable à travers une pièce.
- Une petite pastille d'état qui énonce une connexion, pas une identité d'écran, est `StatusPill` — une autre famille et un autre travail.

## Importation

```tsx
import { HkScreenIdentifyCard, type ScreenIdentifyPlacement } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // ScreenIdentifyCardProps, ScreenIdentifyPlacement, VNode
use tairitsu_vdom::VElement;        // wrappers around the component call
```

`HkScreenIdentifyCard` est l'export par défaut du barillet Vue pour la carte (à côté du type `ScreenIdentifyPlacement`) ; l'hôte réexporte le même module. Côté Rust, `ScreenIdentifyCard` et `ScreenIdentifyCardProps` sont tous deux de **racine de crate** — aucun chemin `theme::`, aucune importation supplémentaire, parce que les props de la carte sont dans le prelude. La graphie en bloc `rsx!` fonctionne pour elle, contrairement aux miroirs `theme::` ailleurs dans ce lot :

```rust
rsx! { ScreenIdentifyCard { number: "3".to_string() } }
```

Les exemples ici utilisent la forme d'appel explicite (`ScreenIdentifyCard(ScreenIdentifyCardProps { … })`) parce qu'ils enveloppent la carte dans un conteneur dimensionné, et la forme d'appel garde le type de retour de l'aide évident.

## Le numéro, le nom et le libellé

`number` est obligatoire et c'est ce que la carte hurle : par convention un numéro d'écran à l'échelle de la flotte, à base 1, bien que n'importe quel libellé court fasse l'affaire. Le miroir Rust le prend comme `String` parce que la carte ne fait que l'imprimer — Vue accepte un nombre ou une chaîne et imprime l'un ou l'autre de la même façon. `name` est le nom stable de l'écran imprimé dessous (un libellé de fenêtre, un nom de salle, un titre d'utilisateur) ; vide ou absent, la ligne ne se rend pas.

`label` supplante le nom accessible composé. Laissé absent, la carte compose le nom à partir du numéro et, quand il est présent, du nom : la phrase localisée « Screen {number} » ou « Screen {number}, {name} ». Un hôte qui veut une autre formulation — une locale à l'ordre des mots différent — devrait passer `label` plutôt que restyler la phrase.

```hikari tsx
import { HkScreenIdentifyCard } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkScreenIdentifyCard number={7} />
    <HkScreenIdentifyCard number={7} name="Studio left" />
    <HkScreenIdentifyCard number="Lobby B" name="Reception" label="Reception display, lobby B" />
  </div>
);
```

```hikari rust
fn cards() -> VNode {
    let bare = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "7".to_string(),
        ..Default::default()
    });
    let named = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "7".to_string(),
        name: Some("Studio left".to_string()),
        ..Default::default()
    });
    let overridden = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "Lobby B".to_string(),
        name: Some("Reception".to_string()),
        label: Some("Reception display, lobby B".to_string()),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bare, named, overridden])
}
rsx! { div { {cards()} } }
```

Trois formes de la même carte : numéro seul, numéro plus nom, et un libellé explicite pour le cas où la phrase composée nommerait l'écran maladroitement. La ligne de nom de la carte du milieu est ce qui rend un numéro lisible à quelqu'un debout à la machine ; le numéro est ce qui le rend lisible à travers la pièce.

## La pastille de compte à rebours et les coins

`secondsLeft` (Vue) / `seconds_left` (miroir) est tout le contrat du compte à rebours : au-dessus de zéro, la pastille de chiffre roulant se monte dans le coin ; zéro ou absent, elle se cache entièrement. Il n'y a aucun prop pour le temps d'affichage lui-même — la carte ne possède pas de minuteur, elle rend un nombre que la moitié d'état a calculé. Cela garde la carte utilisable dans une capture statique et le minutage testable sans navigateur.

`placement` place la carte : `bottom-left` (par défaut), `bottom-right`, `top-left`, `top-right`. La valeur est logique plutôt que physique, si bien qu'une locale de droite à gauche mire la paire gauche / droite tandis que les bords haut / bas restent où ils sont ; la feuille s'indexe sur `inset-inline-*` pour la paire horizontale et sur `top` / `bottom` pour la verticale. Côté Rust, `countdown_key` est un prop réservé au miroir : c'est l'identité sur laquelle s'indexe le registre de bascule partagé, pour qu'un nouveau clignotement du même numéro reparte d'un emplacement au repos au lieu de s'animer vers le bas depuis le clignotement précédent. Une valeur vide retombe sur le numéro seul.

```hikari tsx
import { HkScreenIdentifyCard, type ScreenIdentifyPlacement } from "@celestia-island/hikari";

const corners: ScreenIdentifyPlacement[] = ["top-left", "top-right", "bottom-left", "bottom-right"];

export default () => (
  <div>
    {corners.map((placement) => (
      <HkScreenIdentifyCard key={placement} number={4} name="Wall 4" secondsLeft={2} placement={placement} />
    ))}
  </div>
);
```

```hikari rust
fn corners() -> VNode {
    let top_left = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "4".to_string(),
        name: Some("Wall 4".to_string()),
        seconds_left: 2,
        placement: ScreenIdentifyPlacement::TopLeft,
        ..Default::default()
    });
    let bottom_right = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "4".to_string(),
        name: Some("Wall 4".to_string()),
        seconds_left: 2,
        placement: ScreenIdentifyPlacement::BottomRight,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![top_left, bottom_right])
}
rsx! { div { {corners()} } }
```

Deux des quatre coins, chacun avec deux secondes restantes. L'attribut `data-placement` que porte chaque carte est ce sur quoi la feuille indexe la géométrie du coin, si bien que la valeur et la position visible ne peuvent pas diverger.

## Présentationnel par contrat, et le travail de l'hôte

La carte ne possède rien : elle peint le numéro, le nom et les secondes qu'on lui a remis, puis revient. Tout ce qui fait qu'une identification *ressemble* à une identification — le temps d'affichage, le battement, la fermeture automatique, le redémarrage sur une seconde requête, la couche qui garde la carte au-dessus des fenêtres — appartient à la moitié d'état et à l'hôte. Cette séparation est ce qui permet d'utiliser la même carte dans un aperçu de documentation statique, dans un test et dans l'application vivante sans aucune branche de comportement.

**[D]** Le miroir passe le compte à rebours par le composant de chiffre propre à la crate et nomme donc son DOM généré de la même façon ; ce qu'il ne peut pas reproduire, c'est le remontage que Vue obtient gratuitement — ce qui est exactement la raison d'être de `countdown_key`. Le libellé accessible se compose à partir des clés `hikari-i18n` (`components.hk.screenIdentify.label` / `labelNamed`) avec la même substitution `{number}` / `{name}` que fait Vue, et un `label` non vide l'emporte dans les deux implémentations.

```hikari tsx
import { HkScreenIdentifyCard } from "@celestia-island/hikari";

export default () => (
  <HkScreenIdentifyCard number={12} name="Board room" secondsLeft={0} placement="bottom-left" />
);
```

```hikari rust
fn held_card() -> VNode {
    let card = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "12".to_string(),
        name: Some("Board room".to_string()),
        seconds_left: 0,
        placement: ScreenIdentifyPlacement::BottomLeft,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {held_card()} } }
```

La carte à zéro seconde est l'état maintenu ouvert (`duration_ms: 0` dans une requête), où la pastille est absente parce qu'il n'y a aucun temps d'affichage à décompter ; la carte reste jusqu'à ce que l'hôte la ferme. Les deux implémentations rendent exactement cela.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `number` | <code>[Number, String] as PropType&lt;number &#124; string&gt;</code> | — | ✓ |
| `name` | `String` | `undefined` | — |
| `secondsLeft` | `Number` | `0` | — |
| `placement` | `String as PropType<ScreenIdentifyPlacement>` | `"bottom-left"` | — |
| `label` | `String` | `undefined` | — |

### Rust

**Propriétés** — `ScreenIdentifyCard`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `number` | `String` | `""` | Fleet-wide screen number (or any short label). |
| `name` | `Option<String>` | `None` | Stable screen name printed under the number (optional). |
| `seconds_left` | `u32` | `0` | Whole seconds left; 0 hides the countdown badge (Vue: `secondsLeft`). |
| `placement` | `ScreenIdentifyPlacement` | `ScreenIdentifyPlacement::BottomLeft` | Screen corner (Vue: `placement`, default `bottom-left`). |
| `label` | `Option<String>` | `None` | Accessible label override. |
| `countdown_key` | `String` | `""` | Mirror-only: identity for the shared `CountdownDigit` flip registry (the same seam `CountdownDigitProps::instance_key` documents). |

<!-- api:end -->

## Accessibilité

- La carte est `role="status"` nommée par la phrase composée — « Screen 7 » ou « Screen 7, Studio left » — ou par le `label` explicite. `role="status"` est une région live polie, donc le numéro est annoncé quand la carte apparaît plutôt que seulement quand quelque chose a le focus.
- La pastille de compte à rebours est dans un span `aria-hidden` : elle change à chaque battement, et annoncer un nombre qui bat enterrerait l'annonce qui compte. Le temps d'affichage est fait pour être ressenti, pas lu.
- La carte n'expose aucun élément focalisable et aucune cible de clic. Un utilisateur qui a besoin de la faire disparaître compte sur la fin du temps d'affichage ou sur le `dismissScreenIdentify` de l'hôte ; il n'y a délibérément aucun bouton de fermeture vers lequel tabuler.
- La ligne de nom est du texte ordinaire dans la région libellée, pas un second nom — si bien qu'un lecteur d'écran entend une phrase plutôt qu'un numéro suivi d'un fragment sans libellé.
- Le placement est logique (sensible à inline-start), donc la position de l'annonce ne change pas pendant que le coin visuel se mire ; les hôtes qui positionnent un habillage frère dans le même coin devraient utiliser la même valeur logique.

## Composants associés

- [ScreenIdentifyHost](./screen-identify.md) — le composant qui monte cette carte sur la couche HUD ambiante et possède le temps d'affichage, le compte à rebours et le canal de déclenchement.
