---
title: Flèche
icon: arrow-right
component:
  layer: layer1
  group: typography
  order: 80
  rust: Arrow
---

# Arrow Flèche

`Arrow` est l'indicateur de direction réservé à Rust : un seul glyphe — le chevron lucide — dans un `span` tourné par une classe de direction, de sorte qu'un caret replié, un caret déplié et un repère « aller » sont le même composant à quatre valeurs de `transform`. Il ne porte ni état ni événement ; c'est le glyphe, pas le révélateur.

Cette page documente un **composant natif de la crate Rust (l'original d'avant le miroir)**. `Arrow` est né dans la crate Rust avant l'existence des pages de composants, et il se compose encore aujourd'hui à l'intérieur de composants vivants : le `Menu` vivant le dessine comme le caret du titre d'un sous-menu, et `TreeNodeArrow` — le caret de dépliage/repliage d'un nœud d'arbre — n'est qu'une fine enveloppe par-dessus. Le système de design n'a pas de jumeau Vue pour lui — `packages/vue/src` ne fournit aucun `HkArrow`, donc rien dans le barillet Vue n'en exporte un, et le miroir de feuille de style partagé que décrivent les autres pages n'a ici aucun équivalent. Le composant est documenté pour que ces appelants et un hôte Rust puissent continuer à s'en servir ; considérez sa forme comme figée, et que les nouvelles surfaces ne la prennent pas pour le patron maison des nouveaux indicateurs.

- Le remplacement le plus proche est un glyphe d'icône que l'hôte fait tourner lui-même : `MdiIcon::ArrowRight` (ou `MdiIcon::ChevronRight`) via `Icon`, dans une enveloppe dont le `style` porte la rotation.
- Le glyphe est un seul chevron dans toutes les directions : `Direction` ne change jamais le repère dessiné, seulement la rotation appliquée à l'enveloppe — `Right` vaut `0deg`, `Down` `90deg`, `Up` `-90deg` et `Left` `180deg`. Un chevron et une flèche ne sont donc pas deux apparences ici.
- Un chevron qui replie ou déplie les enfants d'un nœud d'arborescence relève de cette arborescence, pas de cet atome : l'atome n'a ni état déplié ni gestionnaire de clic.

## Importation

```rust
use hikari_components::*;          // Arrow, ArrowDirection
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

`Arrow` est une fonction ordinaire, `Arrow(ArrowProps { … })` ; dans `rsx!`, la forme élément est `Arrow { … }` et chaque prop peut être omise. Il n'a pas d'enfants : rien de ce qui lui est passé comme enfant n'est rendu.

## Direction

`direction` vaut `Right` (la valeur par défaut), `Down`, `Up` ou `Left`, et elle est portée par une classe de rotation posée sur le `span` d'enveloppe. Comme le repère de base pointe vers la droite, `Right` est le cas non tourné et les trois autres sont le même glyphe tourné d'un quart, d'un quart négatif et d'un demi.

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:8px",
        span { "Collapsed" }
        Arrow { direction: ArrowDirection::Right, size: 16 }
        span { "Expanded" }
        Arrow { direction: ArrowDirection::Down, size: 16 }
        Arrow { direction: ArrowDirection::Up, size: 16 }
        Arrow { direction: ArrowDirection::Left, size: 16 }
    }
}
```

## Taille

`size` est un `u32` et vaut `16` par défaut. Seuls `14`, `16` et `20` ont leur propre classe de taille ; **tout autre nombre dimensionne quand même le glyphe** (l'icône est dessinée à ce nombre de pixels), mais le `span` d'enveloppe ne reçoit aucune classe de largeur ni de hauteur, si bien que la boîte qu'il occupe cesse de correspondre au repère. Passez l'un des trois paliers plutôt qu'un nombre quelconque, et vérifiez la mise en page si vous ne pouvez pas faire autrement.

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:12px",
        Arrow { direction: ArrowDirection::Right, size: 14 }
        Arrow { direction: ArrowDirection::Right, size: 16 }
        Arrow { direction: ArrowDirection::Right, size: 20 }
    }
}
```

## Décoration et soupape d'échappement

Le repère est une décoration, et la feuille de style a une utilitaire faite exactement pour cela : `hk-hidden` applique `display: none`, ce qui permet à un hôte de retirer la flèche sans démonter le bloc. `class` est ajoutée après les propres classes de direction et de taille du composant, si bien qu'une règle de l'hôte de spécificité égale peut surcharger la rotation.

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:12px",
        Arrow { direction: ArrowDirection::Right, size: 16 }
        Arrow { direction: ArrowDirection::Right, size: 16, class: "hk-hidden".to_string() }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propriétés** — `Arrow`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `direction` | `ArrowDirection` | `ArrowDirection::Right` | — |
| `size` | `u32` | `16` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accessibilité

- Le repère est décoratif : le glyphe est une icône dans un `span`, et le composant ne pose ni `aria-hidden`, ni `role`, ni libellé. Quand la flèche est la seule chose qui indique au lecteur ce qui va se produire (un caret de révélation, un repère « suivant »), mettez le sens dans le texte voisin, ou masquez la flèche et nommez le contrôle.
- Le `span` n'est ni interactif ni focalisable : il n'ajoute donc aucune étape à l'ordre de tabulation et aucune cible de clic ; le contrôle qui bascule quelque chose est le bouton de l'hôte, et la flèche en est la décoration.
- La rotation est un `transform` CSS. La feuille de style ne fournit aucune transition pour elle (celle qui existait est commentée à dessein, pour qu'un effet de lueur autour du repère ne l'anime pas), si bien qu'un changement de direction est instantané — rien à respecter sous `prefers-reduced-motion`.
- La taille est transmise directement au glyphe, si bien qu'un `size` très inférieur à `14` réduit le repère en dessous de toute cible confortable ; si la flèche porte du sens, tenez-la à l'un des trois paliers nommés.

## Composants associés

- [HkQuote](./quote.md) — le bloc de prose citée ; sa barre d'accent est l'autre repère directionnel en ligne du système.
- [HkKbd](./kbd.md) — l'atome de touche clavier, pour un raccourci auquel la flèche est associée.
