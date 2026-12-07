---
title: Lien
icon: link
component:
  layer: layer1
  group: typography
  order: 90
  rust: Link
---

# Link Lien

`Link` est l'atome d'ancre réservé à Rust : un `<a>` avec la classe `hk-link`, l'`href` de l'hôte, un `target` facultatif et les enfants pour texte — la grammaire d'états livrée ajoute un soulignement et un décalage au survol, un anneau de focus, un état pressé et une encre de lien visité. C'est le seul endroit où la crate nomme un lien, si bien qu'un hôte Rust qui veut l'ancre maison y recourt au lieu d'écrire un `<a>` à la main.

Cette page documente une **surface de migration héritée**. `Link` est l'un des composants qui se sont installés dans la crate Rust avant l'existence des pages de composants, et le système de design n'a pas de jumeau Vue pour lui — `packages/vue/src` ne fournit aucun `HkLink`, donc rien dans le barillet Vue n'en exporte un, et le miroir de feuille de style partagé que décrivent les autres pages n'a ici aucun équivalent. Le composant est documenté pour qu'un hôte Rust puisse continuer à s'en servir et pour que son remplacement éventuel dispose d'un contrat explicite à partir duquel migrer ; considérez sa forme comme figée, et non comme le patron maison des nouveaux liens.

- Le remplacement le plus proche est un élément `<a>` natif : `a { href: "https://example.com", class: "hk-link", "Read the handbook" }` obtient l'aspect de ce composant avec la sémantique de l'élément standard, et une `Icon` à côté du texte tient lieu de repère de tête.
- Seuls `href` et `target` sont posés à partir de props ; tout le reste de ce dont un lien a couramment besoin — `rel`, `hreflang`, `download`, `aria-*` — le composant ne l'expose pas, si bien que ces liens relèvent du `<a>` de l'hôte.
- Les classes de taille de la feuille (`hk-link-xs`…`hk-link-lg`), de couleur (`hk-link-secondary`, `-danger`), `-underlined`, `-ghost` et `-external` n'ont aucun prop derrière elles : elles ne sont atteignables qu'en passant la chaîne de classe par `class`.

## Importation

```rust
use hikari_components::*;          // Link, LinkProps
use hikari_components::prelude::*; // rsx!, VNode
```

`Link` est une fonction ordinaire, `Link(LinkProps { … })` ; dans `rsx!`, la forme élément est `Link { … }` et chaque prop peut être omise — un `href` omis rend `href="#"`, soit la page courante. Le DSL de props ne lit que la forme entre parenthèses `#[default(expr)]` ; l'écriture avec signe égal `#[default = "#"]` est analysée comme une paire nom/valeur puis abandonnée en silence — c'est ainsi que ce lien a longtemps affiché `""` alors que sa source annonçait `"#"` ; la source déclare désormais la valeur par défaut dans la forme que lit la macro. Passez le `String` que vous voulez, et passez des enfants — c'est eux le texte, et la feuille ne dessine aucun substitut.

<!-- MUT:P1 — si le DSL de props accepte `#[default = expr]`, cette phrase et la valeur par défaut qu'elle déclare deviennent fausses ensemble — le `href` rendu redevient `""` et `props_default_form_tests.rs::the_link_renders_its_documented_default_href` passe au rouge. MUT:P2 — quand la macro amont fera du signe égal une erreur, la prémisse de MUT:P1 expire : réécrivez cette phrase, ne supprimez pas l'ancre. -->

## Href et target

`href` est écrit sur l'ancre tel quel ; le composant ne le normalise ni ne le valide, si bien qu'une chaîne vide est un lien vers la page courante. `target` est omis quand il est vide — un `target` vide équivaut à pas de `target`, pas à `target="_blank"`.

```hikari rust
rsx! {
    div { style: "display:grid;gap:6px",
        Link { href: "https://example.com/handbook".to_string(), "Read the handbook" }
        Link { href: "https://example.com/changelog".to_string(), target: "_blank".to_string(), "Open the changelog" }
    }
}
```

## Accroches de classe

`class` est ajoutée après `hk-link`, et `style` est écrit sur l'ancre. La feuille livre les classes modificatrices que le composant ne pose jamais lui-même, si bien qu'un hôte qui veut un lien souligné, discret ou destructif passe le nom de classe plutôt qu'un prop.

```hikari rust
rsx! {
    div { style: "display:grid;gap:6px",
        Link { href: "https://example.com/a".to_string(), class: "hk-link-underlined".to_string(), "Always underlined" }
        Link { href: "https://example.com/b".to_string(), class: "hk-link-ghost".to_string(), "Underlines on hover" }
        Link { href: "https://example.com/c".to_string(), class: "hk-link-danger".to_string(), "Destructive action" }
    }
}
```

## Position en ligne

L'ancre est en `display: inline-flex`, si bien qu'elle se comporte comme une boîte en ligne dans la prose — et comme une boîte inline-flex, elle garde une ligne de base et un alignement propres, qu'une phrase d'introduction peut repousser sur une ligne parasite au-dessus. Gardez un `Link` sur sa propre ligne ou dans une courte rangée flex quand la mise en page ambiante est serrée.

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:8px",
        span { "Documentation" }
        Link { href: "https://example.com/docs".to_string(), "Open" }
        span { "Changelog" }
        Link { href: "https://example.com/changelog".to_string(), "Open" }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propriétés** — `Link`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `href` | `String` | `"#".to_string()` | — |
| `target` | `String` | `""` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## Accessibilité

- Le nom vient des enfants et il n'y a pas de `aria-label` ; un lien dont le texte est « Open » répété d'une ligne à l'autre se lit comme plusieurs liens identiques, donc faites dire au texte où il mène.
- `target="_blank"` est appliqué sans `rel` : le nouvel onglet n'obtient pas de `noopener`. Le composant n'expose aucun `rel`, donc un lien externe qui en a besoin relève du `<a>` de l'hôte.
- La feuille dessine un contour `focus-visible` (`2px`, décalage `2px`), si bien que l'ancre est atteignable et visible au clavier ; l'état pressé met aussi l'ancre à l'échelle, ce que le bloc de mouvement réduit de la feuille désactive.
- L'état visité a sa propre encre (`--hi-secondary`) — utile dans la prose, trompeur pour un lien en forme de bouton. Rien n'annonce l'état visité à un lecteur d'écran ; la couleur est le seul indice.
- `hk-link-underlined` existe parce que le lien par défaut n'est pas souligné avant le survol : un lien qui porte du sens dans un bloc de texte devrait la passer plutôt que de se fier à la couleur seule.

## Composants associés

- [Typography](./typography.md) — l'atome de texte, pour la prose dans laquelle un lien se place.
- [Arrow](./arrow.md) — l'indicateur de direction, quand un lien a besoin d'un repère après son texte.
- [HkQuote](./quote.md) — le bloc de prose citée, quand le lien est la sortie d'un message énoncé.
