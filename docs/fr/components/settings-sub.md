---
title: Sous-réglages
icon: folder-dot
component:
  layer: layer3
  group: onboarding-system
  order: 683
  parent: settings-dialog
  vue: HkSettingsSub
  rust: SettingsSub
---

# SettingsSub Sous-réglages

`HkSettingsSub` est un sous-bloc titré dans une carte de réglages : un `div` avec un titre `h4` facultatif suivi des contrôles qui appartiennent à ce sous-sujet. Il se place un niveau sous `HkSettingsGroup` — la carte porte le sujet de la section, le sous-bloc en porte une facette (le proxy sous le réseau, les repères sonores sous les notifications) — et il appartient au même vocabulaire que `SettingsHint` pour la ligne atténuée sous un contrôle.

- Utilisez-le quand une carte tient réellement deux groupes de contrôles aux libellés différents. Si rien ne distingue les deux suites, des paragraphes ordinaires dans la carte suffisent et un titre supplémentaire n'allonge que le plan.
- Ce n'est pas une carte : il ne dessine aucun cadre propre dans la feuille de réglages, si bien qu'un sous-bloc niché dans une carte se lit comme un bloc de cette carte plutôt qu'une seconde boîte.
- Les pièces qui complètent l'ensemble sont `SettingsGroup` pour la carte et `SettingsHint` pour la ligne d'explication ; les pages de slug correspondantes ne sont pas dans ce lot, utilisez les noms courts.

## Importation

```tsx
import { HkSettingsSub } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsSubProps, VNode, VText
use tairitsu_vdom::VElement;        // wrappers around the component call
```

`HkSettingsSub` est dans le barillet Vue sous son nom propre et sous `HSettingsSub`. Côté Rust, `SettingsSub` est un **membre `theme::`** : seule `SettingsSubProps` est dans le prelude. Compilées contre cet arbre, les graphies naturelles échouent :

- `use hikari_components::theme::SettingsSub;` + `rsx! { SettingsSub { … } }` → `error: could not find SettingsSub in this scope` ; le bloc de composant se résout contre l'ensemble de props du prelude.
- `rsx! { theme::SettingsSub { … } }`, ou un alias de module plus `th::SettingsSub` → `error: unexpected token` au `::` ; les blocs n'acceptent qu'un identifiant nu.

La forme qui marche est l'appel avec le chemin complet : `hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps { … })` dans une aide renvoyant un `VNode`, intégrée comme enfants `{expr}` d'un élément. Et comme chaque exemple ouvre sur le `use hikari_components::*;` général, un `use` tardif du nom est masqué, si bien qu'aucune des deux formes qui échouent ne peut être réparée par une réimportation.

## Un sous-bloc titré

`title` est facultatif et le bloc se rend toujours. Avec un titre non vide, le composant émet un `h4.hk-settings-sub-title` puis les enfants ; sans titre ou avec un titre vide, il n'y a aucun en-tête et le bloc commence à son premier enfant. Le test de Vue est la véracité, celui du miroir une vérification de non-vacuité — même résultat pour toute entrée qu'un hôte peut raisonnablement passer.

Le niveau de titre est la raison d'être du composant. Un volet de réglages composé comme `SettingsGroup` (`h3`) → `SettingsSub` (`h4`) donne aux technologies d'assistance un plan à deux niveaux sous le titre propre au dialogue, et c'est ce qui rend un long volet navigable par titre plutôt qu'à la tabulation.

```hikari tsx
import { HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <HkSettingsSub title="Proxy">
    <p>Host and port of the HTTP proxy.</p>
    <p>Credentials are stored with the workspace, not in this form.</p>
  </HkSettingsSub>
);
```

```hikari rust
fn sub_block() -> VNode {
    let block = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Proxy".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Host and port of the HTTP proxy.",
            )),
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Credentials are stored with the workspace, not in this form.",
            )),
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![block])
}
rsx! { div { {sub_block()} } }
```

La carte Rust empile ses deux paragraphes dans un `VNode::Fragment` parce que `children` est un seul `Element`, pas une liste. La carte Vue les passe comme enfants ordinaires.

## Imbrication dans une carte

L'usage normal est un sous-bloc dans un groupe, et cette combinaison est ce à quoi ressemble une vraie carte de réglages : une phrase de tête, les contrôles généraux, puis une suite titrée par facette, chacune avec ses lignes d'indication. Rien n'impose l'imbrication — le sous-bloc est un `div` ordinaire — mais rester dans une carte est ce qui garde l'espacement du volet régulier, puisque les règles de la feuille sont écrites pour cette imbrication.

Un sous-bloc est aussi utilisable seul dans une surface qui n'est pas de réglages, parce que ce n'est qu'un `div` plus un `h4` facultatif. C'est ainsi qu'un panneau de préférences intégré dans une autre page peut quand même obtenir une sous-division titrée sans tirer tout le dialogue.

```hikari tsx
import { HkSettingsGroup, HkSettingsSub, HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <HkSettingsGroup title="Network">
    <p>Requests leave this workspace through one transport.</p>
    <HkSettingsSub title="Proxy">
      <p>Host and port of the HTTP proxy.</p>
      <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>
    </HkSettingsSub>
    <HkSettingsSub title="Certificates">
      <p>A pinned certificate replaces the system trust store.</p>
    </HkSettingsSub>
  </HkSettingsGroup>
);
```

```hikari rust
fn network_card() -> VNode {
    let hint = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Applies to every outgoing request.",
        )),
    });
    let proxy = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Proxy".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new("Host and port of the HTTP proxy.")),
            hint,
        ]),
    });
    let certs = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Certificates".to_string()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "A pinned certificate replaces the system trust store.",
        )),
    });
    let card = hikari_components::theme::SettingsGroup(hikari_components::theme::SettingsGroupProps {
        title: Some("Network".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
                "Requests leave this workspace through one transport.",
            )),
            proxy,
            certs,
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {network_card()} } }
```

Deux facettes sous un même sujet, l'une portant une indication — le couple h3/h4 du plan est ce entre quoi un lecteur saute. Le côté Rust bâtit de bas en haut pour la lisibilité ; l'arbre rendu est la même imbrication.

## Blocs nus et écarts du miroir

Sans titre, le sous-bloc émet quand même son enveloppe `div.hk-settings-sub`, ce qu'un hôte devrait utiliser quand il veut l'espacement de sous-bloc de la feuille sans libellé visible — une suite de champs qui vont ensemble mais n'ont aucun nom qui vaille d'être imprimé. Vue ne saute que le `h4` dans ce cas, jamais l'enveloppe, et le miroir fait de même, si bien que le modèle de boîte reste stable entre les hôtes qui titrent leurs suites et ceux qui ne le font pas.

**[D]** Le miroir expose `settings_sub_node(title, children)` comme rendu pur à côté du composant, pour qu'un hôte puisse bâtir le bloc identique hors arbre. Il ne porte pas non plus de feuille de style : les règles `.hk-settings-sub*` viennent avec la feuille de réglages que le dialogue et le corps enregistrent, donc un sous-bloc rendu sur une page qui ne monte ni l'un ni l'autre ressemble à un `div` non stylé avec un `h4`. C'est un fait de paquetage de la famille, pas un défaut de ce composant, mais c'est la chose qui surprend les hôtes qui intègrent un fragment du vocabulaire seul.

```hikari tsx
import { HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkSettingsSub>
      <p>Untitled: the wrapper and its spacing survive, the heading does not.</p>
    </HkSettingsSub>
    <HkSettingsSub title="">
      <p>An empty title is treated the same way — no heading node.</p>
    </HkSettingsSub>
  </div>
);
```

```hikari rust
fn bare_blocks() -> VNode {
    let plain = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: None,
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Untitled: the wrapper and its spacing survive, the heading does not.",
        )),
    });
    let empty = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some(String::new()),
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "An empty title is treated the same way — no heading node.",
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![plain, empty])
}
rsx! { div { {bare_blocks()} } }
```

Les deux cartes montrent que « non posé » et « chaîne vide » se replient sur le même rendu, ce qui compte pour un hôte qui interpole un titre depuis une variable : il n'a jamais à traiter `""` à part.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |

### Rust

**Propriétés** — `SettingsSub`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## Accessibilité

- Avec un titre, le bloc rend un vrai `h4`, un niveau sous le `h3` de la carte, si bien que le volet a un véritable plan à deux niveaux. Sans titre, il n'y a aucun en-tête — le bloc n'apporte alors rien au plan et n'est atteignable que comme contenu, ce qui est l'usage voulu pour une suite sans nom.
- Le texte de l'en-tête est la chaîne `title` telle quelle ; rien ne la localise, donc une interface traduite doit traduire chez l'hôte.
- Le composant n'ajoute ni rôle, ni repère, ni étape de tabulation. Tout ce qui est focalisable dedans vient des enfants, et le bloc lui-même ne prend jamais le focus, n'annonce aucun état d'occupation et n'interfère pas avec la sémantique de formulaire environnante.
- Parce que l'enveloppe est un `div`, un sous-bloc n'est pas un repère : un lecteur d'écran ne peut pas y sauter comme à une région. Le titre est la seule prise de navigation, et c'est la raison d'en poser un quand la suite a un nom.
- Le style `.hk-settings-sub*` est livré avec la feuille de réglages plutôt qu'avec ce composant, donc un sous-bloc hors d'une surface de réglages se rend comme du balisage ordinaire — structure d'abord, habit seulement dans un volet de réglages.

## Composants associés

- [SettingsDialog](./settings-dialog.md) — la fenêtre dont le volet est rempli par ces blocs, et le composant qui apporte la feuille de réglages dont dépendent les classes du bloc.
