---
title: Indication de réglage
icon: lightbulb
component:
  layer: layer3
  group: onboarding-system
  order: 684
  parent: settings-dialog
  vue: HkSettingsHint
  rust: SettingsHint
---

# SettingsHint Indication de réglage

`HkSettingsHint` est la petite ligne d'explication atténuée sous un contrôle dans un volet de réglages : un seul élément `p`, la phrase qu'un hôte fourrerait sinon dans l'infobulle d'un libellé ou dans un substitut. C'est le plus petit membre du vocabulaire des réglages — `SettingsGroup` pour la carte, `SettingsSub` pour un bloc titré — et il existe pour que « pourquoi ce contrôle existe » et « ce qui se passe quand vous le changez » se lisent comme de la prose ordinaire dans le volet au lieu de se cacher derrière une icône.

- Utilisez-le pour la conséquence ou la réserve qui n'appartient pas au libellé du contrôle et qui est trop longue pour un attribut d'indication : « Applies to every outgoing request », « Requires a workspace restart ».
- Ne l'utilisez pas comme canal d'erreur : une indication est du texte statique sans région live ni rôle de statut, donc un message de validation appartient à la surface d'erreur propre au champ, pas ici.
- Il n'est délibérément ni une infobulle ni un popover — rien ne s'ouvre, rien n'est survolé, rien n'est focalisable.

## Importation

```tsx
import { HkSettingsHint } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // SettingsHintProps, VNode, VText
use tairitsu_vdom::VElement;        // wrappers around the component call
```

`HkSettingsHint` est exporté par le barillet Vue sous son nom propre et sous `HSettingsHint`. Côté Rust, `SettingsHint` est un **membre `theme::`** et seule `SettingsHintProps` est dans le prelude, donc les graphies directes échouent à la compilation :

- `use hikari_components::theme::SettingsHint;` + `rsx! { SettingsHint { … } }` → `error: could not find SettingsHint in this scope` — `rsx!` résout les blocs de composant par l'ensemble de props du prelude, qui ne contient que le type de props.
- `rsx! { theme::SettingsHint { … } }`, et la forme alias `use hikari_components::theme as th;` + `th::SettingsHint` → `error: unexpected token` au `::` ; un bloc de composant prend un identifiant nu, pas un chemin.

La graphie compilable sur cette page est l'appel : `hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps { … })` dans une fonction d'aide renvoyant un `VNode`, intégrée comme enfants `{expr}` d'un vrai élément. Le `use hikari_components::*;` général qui ouvre chaque exemple est ce qui masque toute réimportation ultérieure, donc aucun alias ne corrige les deux formes qui échouent.

## Une phrase sous un contrôle

Le composant prend un seul prop, et un seul : `children`. Il rend `<p class="hk-settings-hint">` avec ce contenu dedans et rien d'autre — pas de `div` d'enveloppe, pas d'icône, pas de nœud de région live caché. C'est toute la surface de l'API, et c'est intentionnel : une indication est du texte, et toute décision sur *quel* texte revient à l'hôte.

La classe met la ligne dans le type atténué et plus petit de la feuille. Tout ce qui est plus riche qu'une phrase — un lien, un échantillon de code, une paire de valeurs — fonctionne encore comme enfants (le paragraphe est du contenu de flux ordinaire), mais un hôte qui se surprend à mettre des blocs dans une indication cherche en général `SettingsSub` à la place.

```hikari tsx
import { HkSettingsHint } from "@celestia-island/hikari";

export default () => <HkSettingsHint>Applies to every outgoing request.</HkSettingsHint>;
```

```hikari rust
fn hint() -> VNode {
    let line = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Applies to every outgoing request.",
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![line])
}
rsx! { div { {hint()} } }
```

Les deux cartes sont le même paragraphe unique. En Vue, le texte est le slot par défaut ; dans le miroir, c'est `children`, et c'est pourquoi la carte Rust l'épelle comme un champ nommé.

## Placement : sous un champ ou sous un bloc

Une indication appartient immédiatement après le contrôle qu'elle explique, dans le même bloc, pour que l'ordre de lecture soit contrôle → conséquence. Quand plusieurs indications s'accumulent sous une suite de champs, la suite veut en général un titre `SettingsSub` pour que le groupe d'explications ait un nom ; un volet à cinq lignes atténuées sans libellé est plus dur à balayer qu'un volet à deux suites titrées.

Placer l'indication *avant* le contrôle est une autre affirmation — elle devient une phrase d'introduction pour le bloc plutôt qu'une note de bas de page pour le champ. Les deux sont valables ; ce qui ne l'est pas, c'est que l'indication devienne le seul endroit où un comportement obligatoire est énoncé, parce qu'un texte atténué se saute facilement.

```hikari tsx
import { HkInput, HkSettingsHint, HkSettingsSub } from "@celestia-island/hikari";

export default () => (
  <HkSettingsSub title="Proxy">
    <HkInput label="Proxy host" modelValue="proxy.internal.example" />
    <HkSettingsHint>Leave blank to use the system proxy.</HkSettingsHint>
    <HkInput label="Bypass list" modelValue="localhost, 127.0.0.1" />
    <HkSettingsHint>Comma-separated hosts; wildcards are not supported.</HkSettingsHint>
  </HkSettingsSub>
);
```

```hikari rust
fn proxy_block() -> VNode {
    let first = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Leave blank to use the system proxy.",
        )),
    });
    let second = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Comma-separated hosts; wildcards are not supported.",
        )),
    });
    let proxy = hikari_components::theme::SettingsSub(hikari_components::theme::SettingsSubProps {
        title: Some("Proxy".to_string()),
        children: tairitsu_vdom::VNode::Fragment(vec![
            rsx! {
                Input {
                    label: Some("Proxy host".to_string()),
                    model_value: "proxy.internal.example".to_string(),
                }
            },
            first,
            rsx! {
                Input {
                    label: Some("Bypass list".to_string()),
                    model_value: "localhost, 127.0.0.1".to_string(),
                }
            },
            second,
        ]),
    });
    tairitsu_vdom::VNode::Fragment(vec![proxy])
}
rsx! { div { {proxy_block()} } }
```

La paire repose dans une suite titrée, chaque indication directement sous son propre libellé — l'ordre de lecture est tout l'intérêt. La carte Rust fait passer les libellés par la prop `label` de `Input`, le même composant de champ que la forme TSX emploie.

## Texte, teinte et écarts du miroir

L'indication est volontairement monochrome. Il n'y a ni prop de teinte, ni gravité, ni icône : la couleur atténuée de la feuille est le seul signal, et c'est la phrase qui doit porter le sens. Un hôte qui a besoin d'un avertissement dans le volet devrait le dire en mots (« Changing this restarts the workspace ») au lieu d'attendre du composant qu'il le colore — et si l'avertissement est actionnable, il appartient à côté de l'action, pas dans un texte atténué.

**[D]** Deux différences documentées par rapport au côté Vue. Le miroir livre un rendu pur, `settings_hint_node(children)`, à côté du composant pour qu'un hôte puisse bâtir la ligne identique hors arbre, et il passe le vnode enfant intact plutôt que de ré-envelopper le texte. Comme le reste du vocabulaire, le style `.hk-settings-hint` arrive avec la feuille de réglages que le dialogue ou le corps enregistre — une indication rendue sur une page qui ne monte ni l'un ni l'autre est un paragraphe ordinaire.

```hikari tsx
import { HkSettingsHint } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkSettingsHint>Changing the transport restarts the workspace.</HkSettingsHint>
    <HkSettingsHint>
      Two sentences still fit: the first states the consequence, the second states the exception.
    </HkSettingsHint>
  </div>
);
```

```hikari rust
fn hints() -> VNode {
    let restart = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Changing the transport restarts the workspace.",
        )),
    });
    let longer = hikari_components::theme::SettingsHint(hikari_components::theme::SettingsHintProps {
        children: tairitsu_vdom::VNode::Text(tairitsu_vdom::VText::new(
            "Two sentences still fit: the first states the consequence, the second states the exception.",
        )),
    });
    tairitsu_vdom::VNode::Fragment(vec![restart, longer])
}
rsx! { div { {hints()} } }
```

Les deux cartes montrent les deux longueurs réalistes : une proposition et une paire de phrases. Tout ce qui est plus long se lit comme de la prose dans le volet et appartient sans doute à la documentation vers laquelle le volet renvoie.

<!-- api:start -->
## API

### Vue

### Rust

**Propriétés** — `SettingsHint`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## Accessibilité

- L'indication est un `<p>` sans rôle, sans `aria-live` et sans focalisation possible. Elle est lue dans l'ordre du document après le contrôle qu'elle suit, ce qui est exactement pourquoi le placement compte : une indication lue avant son contrôle explique la mauvaise chose.
- Elle n'est pas câblée au contrôle comme description — il n'y a ni relation `aria-describedby` ni convention d'id. Un hôte qui veut qu'un lecteur d'écran annonce l'explication avec le champ doit poser lui-même `aria-describedby` et donner un id à l'enveloppe de l'indication en l'enveloppant, parce que le composant ne rend aucun id.
- Parce que le texte n'est atténué que par le style, la phrase reste dans l'arbre d'accessibilité à pleine force ; l'atténuation est un traitement visuel, pas une décision d'exposition.
- Ne l'utilisez pas comme canal d'erreur ou de statut : elle n'a aucune région live, donc un message échangé dedans n'est pas annoncé. Le retour de validation appartient à la surface d'erreur propre au champ.
- Le contrat d'un seul contenu signifie qu'un hôte ne peut pas y mettre un `<button>` par accident en attendant qu'il soit annoncé comme une action — ce serait un bouton dans un paragraphe. Recourez à `SettingsSub` quand le bloc a besoin de contrôles.

## Composants associés

- [SettingsDialog](./settings-dialog.md) — la fenêtre de réglages dont le volet est annoté par ces lignes, et le composant qui enregistre la feuille de réglages qui donne à une indication son type atténué.
