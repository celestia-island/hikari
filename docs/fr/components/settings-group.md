---
title: Groupe de réglages
icon: square-library
component:
  layer: layer3
  group: onboarding-system
  order: 682
  parent: settings-dialog
  vue: HkSettingsGroup
  rust: SettingsGroup
---

# SettingsGroup Groupe de réglages

`HkSettingsGroup` est la carte dans laquelle vit un jeu de contrôles à l'intérieur d'un volet de réglages : un élément `section` portant un titre `h3` facultatif puis ce que l'appelant y met. C'est l'une des trois primitives de contenu de la surface de réglages — les autres sont `SettingsSub` pour un bloc titré dans la carte et `SettingsHint` pour la ligne atténuée sous un contrôle — et elle est utilisée par [SettingsDialog](./settings-dialog.md) et par toute page qui monte directement un corps de réglages.

- Une carte titrée dans un volet de configuration, un panneau de préférences ou le corps d'une page par section. Une carte par sujet (« Network », « Appearance », « Notifications »), avec les contrôles en dessous.
- Pour un sous-bloc libellé dans une carte — « Proxy » sous « Network » —, recourez à `SettingsSub` ; pour la phrase qui explique un contrôle, à `SettingsHint`. Ces deux pages ne font pas partie de ce lot, gardez les noms courts.
- Le groupe est présentatif : il ne stocke rien, ne lit aucun contexte, n'enregistre aucun style propre et peut être imbriqué dans tout ce qui accepte un bloc de niveau `div`.

## Importation

```tsx
import { HkSettingsGroup } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*;   // SettingsGroupProps, VNode, VText
use tairitsu_vdom::VElement;          // wrappers around the component call
```

`HkSettingsGroup` est exporté depuis le barillet Vue sous son nom complet et sous l'alias `HSettingsGroup`. Côté Rust, `SettingsGroup` est un **membre de `theme::`** : le prelude publie `SettingsGroupProps`, jamais le composant. Compilé contre cet arbre, la graphie qui paraît évidente est celle qui échoue :

- `use hikari_components::theme::SettingsGroup;` + `rsx! { SettingsGroup { … } }` → `error: could not find SettingsGroup in this scope` — le bloc se résout par le prelude, qui n'a que le type de props.
- `rsx! { theme::SettingsGroup { … } }` (ou un alias `theme as th` suivi de `th::SettingsGroup`) → `error: unexpected token` sur le `::` ; un bloc prend un identifiant nu, pas un chemin.

La forme qui compile est le chemin d'appel : `hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps { … })`, invoqué dans une fonction auxiliaire qui renvoie un `VNode`, et cette fonction auxiliaire embarquée comme enfant `{expr}` d'un vrai élément. Notez que le `use hikari_components::*;` global en tête de chaque exemple ne peut pas être dépassé par un `use` ultérieur, donc rien d'autre ne répare les deux graphies qui échouent.

## Une carte titrée

`title` est facultatif. Quand il est réglé sur une chaîne **non vide**, la carte rend un `h3.hk-settings-group-title` puis les enfants ; quand il est absent ou vide, il n'y a aucun nœud de titre du tout — la boîte se rend encore, elle commence simplement par son premier enfant. C'est toute la surface de props, et c'est délibéré : le composant vous donne la carte et le niveau de titre, pas la mise en page de ce qu'elle contient.

Parce que le titre est un `h3`, un volet de réglages composé de groupes a un vrai plan de titres au troisième niveau, ce qui permet à un utilisateur de lecteur d'écran de sauter entre les sujets au lieu de tabuler à travers chaque contrôle. `SettingsSub` poursuit ce plan en `h4`.

```hikari tsx
import { HkSettingsGroup } from "@celestia-island/hikari";

export default () => (
  <HkSettingsGroup title="Network">
    <p>Requests go through the proxy configured below.</p>
  </HkSettingsGroup>
);
```

```hikari rust
fn group() -> VNode {
    let card = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: Some("Network".to_string()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Requests go through the proxy configured below."
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {group()} } }
```

Les deux cartes sont la même `section` avec le même `h3` et un paragraphe dedans. Le côté Rust écrit l'enfant comme `children:` parce qu'un slot tairitsu est un `Element`, pas une liste d'enfants.

## Une carte sans titre

Laisser `title` absent (ou passer une chaîne vide) supprime le titre et garde le cadre. C'est la forme à utiliser quand le volet environnant portait déjà le titre de la section — un dialogue dont la section active est « Network » n'a pas besoin que chaque carte en dessous répète le mot — ou quand la carte est un dispositif de groupement d'une suite de lignes plutôt qu'un sujet titré.

Les cas « chaîne vide » et « absent » donnent le même résultat dans les deux implémentations : Vue teste la véracité du titre pour décider de rendre le `h3`, et le miroir filtre sur `!text.is_empty()`. Un hôte qui passe `Some("")` depuis une variable n'obtient donc aucun titre plutôt qu'un titre vide, ce qui est le plus prévisible des deux contrats possibles.

```hikari tsx
import { HkSettingsGroup, HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <HkSettingsGroup>
    <p>Untitled: the pane's own heading already names this section.</p>
    <HkSettingsSub title="Proxy">
      <p>A titled block still gets its h4 inside an untitled card.</p>
    </HkSettingsSub>
  </HkSettingsGroup>
);
```

```hikari rust
fn untitled_group() -> VNode {
    let inner = hikari_components::theme::SettingsSub(
        hikari_components::theme::SettingsSubProps {
            title: Some("Proxy".to_string()),
            children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "A titled block still gets its h4 inside an untitled card.",
            )),
        },
    );
    let card = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: None,
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Untitled: the pane's own heading already names this section.",
            )),
            inner,
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {untitled_group()} } }
```

L'imbrication montre la hiérarchie voulue : une carte sans titre contenant du corps de texte plus un sous-bloc titré. Le fragment d'enveloppe est la façon dont le miroir empile deux voisins, puisque `children` est un `Element` unique.

## Composition dans un volet et écarts du miroir

Le groupe est ce dont le volet de réglages est fait. Un volet pratique se lit : une carte par sujet, chacune avec une courte phrase de tête, les contrôles, et les lignes `SettingsHint` sous les contrôles qui demandent une explication ; des sous-blocs dans une carte quand un sujet a deux publics (réglages de proxy et réglages de certificat, par exemple). Le dialogue n'impose rien de tout cela — son slot de volet rend ce que l'hôte produit — mais c'est ce vocabulaire qui empêche un hôte de réinventer les mêmes boîtes avec des styles en ligne.

**[D]** Le miroir diffère de Vue de trois petites façons documentées. Il y a un moteur de rendu pur, `settings_group_node(title, children)`, exporté à côté du composant pour qu'un hôte puisse bâtir la carte identique hors arbre (pour une liste virtualisée, par exemple) au lieu de passer uniquement par un montage. La garde du titre est une vérification explicite de chaîne vide plutôt qu'un test de véracité, si bien qu'un hôte qui interpole une chaîne vide dans le prop n'obtient de titre dans aucun des deux langages. Et le composant ne porte aucune feuille de style propre dans aucun des deux langages ; les règles `.hk-settings-group*` viennent de la feuille de réglages livrée avec le dialogue, ce qui signifie qu'une page qui monte un groupe **sans** jamais monter `SettingsBody` ou `SettingsDialog` obtient le balisage mais pas la parure.

```hikari tsx
import { HkSettingsGroup, HkSettingsSub, HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkSettingsGroup title="Network">
      <p>Requests go through the proxy below.</p>
      <HkSettingsSub title="Proxy">
        <p>Host and port of the HTTP proxy.</p>
      </HkSettingsSub>
      <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
    </HkSettingsGroup>
    <HkSettingsGroup title="Appearance">
      <p>Theme and density follow the workspace defaults.</p>
    </HkSettingsGroup>
  </div>
);
```

```hikari rust
fn pane() -> VNode {
    let network = hikari_components::theme::SettingsGroup(
        hikari_components::theme::SettingsGroupProps {
            title: Some("Network".to_string()),
            children: tairitsu_vdom::VNode::Fragment(vec![
                tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                    "Requests go through the proxy below.",
                )),
                hikari_components::theme::SettingsSub(
                    hikari_components::theme::SettingsSubProps {
                        title: Some("Proxy".to_string()),
                        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                            "Host and port of the HTTP proxy.",
                        )),
                    },
                ),
                hikari_components::theme::SettingsHint(
                    hikari_components::theme::SettingsHintProps {
                        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                            "Applies to every outgoing request.",
                        )),
                    },
                ),
            ]),
        },
    );
    let appearance = hikari_components::theme::SettingsGroup(
        hikari_components::theme::SettingsGroupProps {
            title: Some("Appearance".to_string()),
            children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Theme and density follow the workspace defaults.",
            )),
        },
    );
    tairitsu_vdom::VNode::Fragment(vec![network, appearance])
}
rsx! { div { {pane()} } }
```

Deux cartes dans l'ordre où un rail les présenterait, la première portant un sous-bloc et une indication. Retirez les appels `SettingsSub` et `SettingsHint` et vous avez encore deux cartes valides — le vocabulaire est composable, pas obligatoire.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |

### Rust

**Propriétés** — `SettingsGroup`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## Accessibilité

- La carte est un vrai `<section>` avec un titre `<h3>`, donc un volet de réglages bâti de groupes a une structure navigable plutôt qu'un mur de lignes. Une carte sans titre n'a pas de titre, ce qui signifie aussi qu'elle n'apporte rien au plan — c'est l'usage voulu seulement quand un titre environnant nomme déjà le sujet.
- Le texte du titre vient tel quel de `title`, et il n'y a pas d'autre nom accessible sur la section, donc le titre est ce qu'un lecteur d'écran annonce pour la région. Le traduire est le travail de l'hôte ; rien dans le composant ne localise de chaînes.
- Le composant n'ajoute ni rôle, ni repère, ni étape de tabulation propre : c'est un bloc ordinaire, et tout ce qui est atteignable à l'intérieur vient des enfants (`SettingsSub` poursuit le plan en `h4`, l'indication est un `p`).
- Parce que la carte ne porte aucune surface interactive, il n'y a rien à focaliser et rien à annoncer comme occupé, déplié ou désactivé — un hôte qui a besoin de ces états place le contrôle, pas la carte.
- le style `.hk-settings-group*` arrive avec la feuille de réglages, si bien qu'un groupe monté hors d'une surface de réglages ressemble à une `section` non stylée — bon à savoir avant de juger l'apparence d'un exemple plutôt que son balisage.

## Composants associés

- [SettingsDialog](./settings-dialog.md) — la fenêtre et le rail qui hébergent ces cartes, et le composant qui livre la feuille de réglages dont dépendent les classes de la carte.
