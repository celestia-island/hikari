---
title: Comment Commentaire
icon: message-square
component:
  layer: layer1
  group: data-display
  order: 180
  rust: Comment
---

# Comment Commentaire

`Comment` est le bloc de commentaire réservé à Rust : un en-tête portant un avatar facultatif, un auteur facultatif et un horodatage facultatif, un corps de texte, une rangée d'actions facultative et un bloc imbriqué facultatif. C'est la carte dans laquelle un message unique d'un fil est dessiné.

Cette page documente une **surface de migration héritée**. `Comment` est l'un des composants qui se sont installés dans la crate Rust avant l'existence des pages de composants, et le système de design n'a pas de jumeau Vue pour lui — `packages/vue/src` ne fournit aucun `HkComment`, donc rien dans le barillet Vue n'en exporte un, et le miroir de feuille de style partagé que décrivent les autres pages n'a ici aucun équivalent. Le composant est documenté pour qu'un hôte Rust puisse continuer à s'en servir et pour que son remplacement éventuel dispose d'un contrat explicite à partir duquel migrer ; considérez sa forme comme figée, et non comme le patron maison des nouvelles interfaces de commentaire.

- Le bloc est une image fixe : `content` est du texte, et les parties autour (`actions`, `nested`) sont des éléments que l'hôte construit, si bien qu'un contrôle de repli ou un déclencheur « charger les réponses » est du balisage de l'hôte, pas du composant. Sa feuille est écrite dans la famille de variables `--hi-*` et rien ici ne la lie à un fournisseur de thème : sur un hôte qui ne câble que la famille `--color-*`, la carte garde sa mise en page mais ne prend aucune encre du thème environnant.
- L'identifiant d'auteur d'un commentaire est habituellement un [HkCopyBadge](./copy-badge.md) dans `actions`, et un chiffre cité dans le corps peut être un [HkPrice](./price.md) ou une [HkShareBar](./share-bar.md).
- Un compte vivant à côté d'un fil (un total de réponses roulant, par exemple) est un [HkRollingNumber](./rolling-number.md) ; ce bloc ne porte aucun chiffre propre.

## Importation

```rust
use hikari_components::*;          // Comment, CommentProps
use hikari_components::prelude::*; // rsx!, VNode
```

`Comment` est une fonction ordinaire, `Comment(CommentProps { … })` ; dans `rsx!`, la forme élément est `Comment { … }` et chaque prop peut être omise. `content` est le seul champ sans valeur par défaut, et son propre `Default` est la chaîne vide, si bien qu'un corps omis rend une ligne de contenu vide plutôt que rien.

## Auteur, avatar et horodatage

`avatar` est une URL d'image et devient un `<img>` avec le texte alternatif fixe « Avatar » ; il n'est rendu que s'il est présent. `author` et `datetime` sont deux spans de texte empilés dans la colonne de métadonnées — le composant n'analyse pas l'horodatage, donc passez-le déjà formaté et déjà localisé. Sans avatar, l'en-tête montre la colonne de métadonnées seule ; sans auteur ni horodatage, l'en-tête est une ligne vide, donc passez au moins l'un des deux.

```hikari rust
rsx! {
    Comment {
        avatar: Some("https://example.com/avatars/ada.png".to_string()),
        author: Some("Ada".to_string()),
        datetime: Some("2 hours ago".to_string()),
        content: "The export finished — the totals match the ledger.".to_string(),
    }
}
```

## Contenu, actions et imbrication

`content` est rendu comme du texte dans sa propre ligne, se coupe sur les limites de mot et garde les sauts de ligne à `1.6`. `actions` est un slot d'élément rendu sous le corps — une rangée de boutons, une pastille de copie, un lien — et `nested` est un slot d'élément rendu en dessous, dans le bloc, en retrait et bordé sur le bord de début en ligne : y montez un `Comment` enfant pour une réponse d'un niveau. La profondeur en dessous relève du balisage de l'hôte, pas du composant.

`class` est ajoutée à la liste de classes du conteneur et `style` est écrit sur le conteneur, si bien qu'un hôte peut thémer une instance unique sans forker la feuille.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Comment {
            avatar: Some("https://example.com/avatars/ada.png".to_string()),
            author: Some("Ada".to_string()),
            datetime: Some("2 hours ago".to_string()),
            content: "The export finished — the totals match the ledger.".to_string(),
            actions: Some(rsx! {
                button { "Reply" }
            }),
            nested: Some(rsx! {
                Comment {
                    author: Some("Grace".to_string()),
                    datetime: Some("1 hour ago".to_string()),
                    content: "Re-checked the third page, it agrees.".to_string(),
                }
            }),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propriétés** — `Comment`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `author` | `Option<String>` | `None` | — |
| `avatar` | `Option<String>` | `None` | — |
| `content` | `String` | `""` | — |
| `datetime` | `Option<String>` | `None` | — |
| `actions` | `Option<Element>` | `None` | — |
| `nested` | `Option<Element>` | `None` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

<!-- api:end -->

## Accessibilité

- La structure n'a aucun titre : l'auteur est un `<span>`, pas un titre, si bien qu'un fil de commentaires n'ajoute aucune entrée au plan de la page. Si un message doit être un repère, c'est l'hôte qui l'enveloppe.
- L'avatar est un `<img>` avec le texte alternatif constant « Avatar » — il ne nomme rien. Quand l'avatar est la seule chose qui identifie l'auteur, mettez aussi le nom dans `author`.
- `actions` et `nested` sont des conteneurs ordinaires : ordre de focus, noms et rôles viennent tous des éléments que l'hôte y place.
- L'horodatage est du texte statique ; le composant n'annonce jamais de mise à jour. Pour un avis « nouvelle réponse », placez une région live dans l'hôte, pas ici.
- Rien dans le bloc n'est interactif de lui-même, donc il n'ajoute aucune étape à l'ordre de tabulation.

## Composants associés

- [HkCopyBadge](./copy-badge.md) — l'étiquette interactive, typiquement l'identifiant d'auteur dans `actions`.
- [HkShareBar](./share-bar.md) — la rangée de proportions, quand un message cite une répartition.
- [HkPrice](./price.md) — un montant cité dans le corps.
- [HkRollingNumber](./rolling-number.md) — un chiffre vivant à côté d'un fil.
- [HkQrCode](./qr-code.md) — une cible de scan partagée dans un message.
