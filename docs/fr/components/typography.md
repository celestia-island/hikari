---
title: Typography Typographie
icon: case-sensitive
component:
  layer: layer1
  group: typography
  order: 70
  rust: Typography
---

# Typography Typographie

`Typography` est l'atome de texte réservé à Rust : une paire de classes (`hk-typography` plus un palier `hi-typography-{variant}`) enroulée autour de ses enfants, avec onze variantes couvrant les titres, le corps de texte, une légende, le code en ligne, le texte atténué et un surtitre. C'est le seul endroit où la crate nomme une échelle typographique, si bien qu'un hôte qui rend de la prose en Rust y recourt au lieu d'écrire à la main une liste de classes.

Cette page documente une **surface de migration héritée**. `Typography` est l'un des composants qui se sont installés dans la crate Rust avant l'existence des pages de composants, et le système de design n'a pas de jumeau Vue pour lui — `packages/vue/src` ne fournit aucun `HkTypography`, donc rien dans le barillet Vue n'en exporte un, et le miroir de feuille de style partagé que décrivent les autres pages n'a ici aucun équivalent. Le composant est documenté pour qu'un hôte Rust puisse continuer à s'en servir et pour que son remplacement éventuel dispose d'un contrat explicite à partir duquel migrer ; considérez sa forme comme figée, et non comme le patron maison de la nouvelle prose.

- Le remplacement le plus proche est la composition ordinaire dans la prose propre à l'hôte : réglez une fois la typographie de base du document et laissez le vrai balisage porter la structure, plutôt que de vaporiser une enveloppe de texte sur chaque ligne.
- Seule la liste de classes et la balise diffèrent d'une variante à l'autre ; l'échelle typographique elle-même vient de la famille de variables `--hi-*` (une base de `1rem`, des paliers de `0.75rem` à `1.25rem` plus `1.5rem` pour les tailles d'affichage, et de `1.5rem` à `1.875rem` pour les deux plus grands titres), et rien ici ne lie le bloc à un fournisseur de thème : sur un hôte qui ne câble que la famille `--color-*`, le texte garde sa taille mais ne prend aucune encre du thème environnant.
- Une touche clavier n'est pas une variante de texte : c'est [HkKbd](./kbd.md). Un passage de prose cité est [HkQuote](./quote.md).

## Importation

```rust
use hikari_components::*;          // Typography, TextVariant
use hikari_components::prelude::*; // rsx!, VNode
```

`Typography` est une fonction ordinaire, `Typography(TypographyProps { … })` ; dans `rsx!`, la forme élément est `Typography { … }` et `variant`, `class` et `style` peuvent être omis. Le slot par défaut est le champ `children`, qui n'a pas de valeur par défaut propre — un bloc sans enfants rend un élément vide.

## L'échelle typographique

Chaque variante est une classe, et les classes ne diffèrent que par la taille, la graisse et la hauteur de ligne. `Body` est le palier de base ; `H1`…`H6` descendent l'échelle, les trois premières recevant une marge basse ; `Muted` et `Caption` sont les paliers discrets ; `Overline` ajoute de l'interlettrage et met son texte en capitales ; `Code` passe à la famille mono et peint une puce en ligne discrète.

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:420px",
        Typography { variant: TextVariant::H1, "Quarterly review" }
        Typography { variant: TextVariant::H4, "Region totals" }
        Typography { variant: TextVariant::Body, "The figures below are drawn from the same export." }
        Typography { variant: TextVariant::Muted, "Updated a moment ago" }
    }
}
```

## Balises et forme de la prose

La balise suit la variante, pas l'appelant : `Code` rend un élément `<code>` et les six variantes de titre rendent un `<div>` ; tout le reste rend un `<span>`. Cela signifie qu'aucune variante ne produit un élément de titre — `H1` est la *taille* d'un titre, pas son rôle. Quand un bloc doit être un vrai titre pour le plan de la page, placez le bloc `Typography` dans l'élément de titre que l'hôte écrit, pour que le plan et l'échelle typographique restent des décisions séparées.

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:420px",
        Typography { variant: TextVariant::Overline, "Release notes" }
        Typography { variant: TextVariant::H2, "Export finished" }
        Typography { variant: TextVariant::Body, "Run the import again with the same ledger." }
        Typography { variant: TextVariant::Code, "cargo build --offline" }
    }
}
```

## Variantes et soupape d'échappement

Chaque variante s'accompagne de `class` et `style` : `class` est ajoutée après les deux classes propres au composant, et `style` est écrit sur le même élément, pour qu'un hôte puisse ajuster un bloc sans forker la feuille. Ce couple est la façon prévue d'atteindre une taille que l'échelle n'offre pas.

```hikari rust
rsx! {
    div { style: "display:grid;gap:6px;max-width:420px",
        Typography { variant: TextVariant::Caption, "Seeded from the nightly job" }
        Typography { class: "host-lede".to_string(), variant: TextVariant::Body, "A paragraph the host wants slightly larger than body copy." }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propriétés** — `Typography`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `variant` | `TextVariant` | `TextVariant::Body` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## Accessibilité

- Le bloc n'ajoute ni rôle ni nom propre : ce qu'annonce un lecteur d'écran est ce que disent la balise et le texte, et l'échelle n'est que visuelle.
- `H1`…`H6` rendent un `<div>`, donc ils n'ajoutent ni cible focalisable ni entrée dans le plan. La sémantique de titre vient de l'élément que l'hôte écrit autour du bloc ; une page qui utiliserait ces variantes *à la place* de vrais titres se lirait comme une suite de texte indifférenciée.
- `Code` est un élément `<code>`, donc les technologies d'assistance l'annoncent déjà comme du code ; passez le texte littéral comme enfant et laissez la feuille dessiner la puce — le composant n'ajoute aucun `aria-label`.
- `caption`, `muted` et `overline` ne diffèrent de `Body` que par la couleur et la taille. Quand la distinction porte un sens (une ligne d'avertissement, un palier d'échelle obligatoire), dites-le aussi dans le texte ; l'encre de la feuille n'est pas un indice sémantique.
- `style` et `class` sont les seuls réglages : un hôte qui surcharge la taille au-delà de l'échelle devrait aussi vérifier le contraste du résultat, parce que l'encre vient encore du slot de texte du thème.

## Composants associés

- [HkQuote](./quote.md) — le bloc de prose citée avec une barre d'accent, pour un passage qui a quelque chose à dire.
- [HkKbd](./kbd.md) — l'atome de touche clavier, pour un raccourci nommé dans la prose.
- [Comment](./comment.md) — le bloc de commentaire, dont le corps est de la prose que cet atome compose.
