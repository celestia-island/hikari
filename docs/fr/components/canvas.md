---
title: Canevas (ancien)
icon: brush
component:
  layer: layer3
  group: canvas-visualization
  order: 240
  rust: Canvas
---

# Canvas (legacy) Canevas

`Canvas` est l'enveloppe la plus mince de la crate Rust : un seul élément canevas avec des attributs `width` et `height` et une classe et un style facultatifs. Il ne dessine rien, ne possède aucun contexte et n'exécute aucune boucle — c'est une boîte sur laquelle un hôte peut appeler `getContext("2d")`.

Cette page documente une **surface de migration héritée**. `Canvas` s'est installé dans la crate Rust avant l'existence des pages de composants et il n'a **aucun jumeau Vue** — `packages/vue/src` ne fournit aucun `HkCanvas`, donc rien dans le barillet Vue n'en exporte un. Il est documenté pour qu'un hôte Rust puisse continuer à s'en servir ; une nouvelle surface qui a besoin d'une caméra au-dessus d'un contenu devrait recourir à [NodeCanvas](./node-canvas.md), dont la couche `canvas.hk-node-canvas-canvas` est la même idée avec la caméra, la couche de bords et la surcouche déjà câblées.

- Le nom du fichier promet plus qu'il ne livre : `basic/canvas.rs` s'intitule « Canvas component with requestAnimationFrame integration », et ni les props ni le rendu ne mentionnent `requestAnimationFrame` nulle part. Pas de fonction de rappel d'image, pas de commutateur de mode, pas d'observateur de redimensionnement — juste l'élément.
- Ce que le fichier *définit* et n'utilise jamais, en revanche, est une énumération `CanvasMode` (`Once` / `Loop`, valant `Once` par défaut). Aucun prop ne la porte, et aucun chemin de code ne la lit, donc c'est un type exporté sans effet sur l'arbre rendu.
- Si le but est un montage pleine surface qu'un moteur de rendu peut mesurer et que l'hôte peut libérer proprement, c'est [BlankCanvas](./blank-canvas.md) ; si c'est une caméra au-dessus d'un contenu, c'est [NodeCanvas](./node-canvas.md).

## Importation

```rust
use hikari_components::*;          // Canvas
use hikari_components::prelude::*; // rsx!, VNode
```

`Canvas` est inhabituel parmi les composants de la crate : il déclare ses paramètres **en ligne** plutôt que par une structure de props, si bien qu'il n'y a aucun `CanvasProps` à importer et que c'est le marqueur `#[props(default)]` qui donne à `class` et `style` leurs défauts de chaîne vide. Dans `rsx!`, il s'appelle comme tout autre élément — `Canvas { width: 320, height: 180 }` — avec `width` et `height` obligatoires et `class` / `style` facultatifs.

## L'élément et ses deux tailles obligatoires

`width` et `height` sont des `u32` et s'écrivent comme les **attributs** `width` / `height` du canevas — la taille du tampon de dessin en pixels physiques, pas la boîte CSS. Il n'y a aucun prop pour la taille CSS, donc un canevas rendu à 320×180 dans un conteneur de 640 px de large s'affiche à sa taille d'attribut (la feuille ne pose qu'un `display: block`, un petit rayon de bordure et un fond transparent). Un hôte qui veut que les deux tailles diffèrent les écrit dans `style` et pose les attributs à la résolution de tampon à laquelle il dessinera réellement.

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:flex-start",
        Canvas {
            width: Some(160),
            height: Some(100),
            style: "background:#101418;border:1px solid #30363d".to_string(),
        }
        Canvas {
            width: Some(240),
            height: Some(140),
            style: "background:#161b22;border:1px solid #30363d".to_string(),
        }
    }
}
```

## `class`, `style` et la règle de fusion des classes

`class` n'est pas simplement ajoutée : si elle est vide, l'élément obtient le littéral `hk-canvas`, et sinon les deux sont jointes par une espace (`hk-canvas host-canvas`). Cela compte pour l'ordre CSS — votre classe vient toujours **après** celle de la bibliothèque, donc vos règles l'emportent à spécificité égale sans aucun `!important`.

`style` est écrit sur l'élément tel quel quand il n'est pas vide et omis quand il l'est, ce qui est la façon dont un hôte ajoute un fond, une bordure ou une taille CSS explicite. La règle propre à la feuille n'apporte que `display: block`, `border-radius: var(--radius-sm, 4px)` et `background-color: transparent`.

```hikari rust
rsx! {
    Canvas {
        width: Some(200),
        height: Some(120),
        class: "host-canvas".to_string(),
        style: "width:100%;max-width:320px;background:#0d1117;border-radius:12px".to_string(),
    }
}
```

## Dans un conteneur dimensionné, et à l'impression

L'élément ne prend sa boîte que de `style`, donc les deux choses qu'un hôte veut le plus souvent — un canevas qui remplit une carte, et un canevas qui est une surface de dessin fixe — sont deux styles différents. Le premier pose `width:100%` et une `height` (le tampon de dessin ne suit pas la boîte CSS, donc le tampon reste à la taille d'attribut et le navigateur le met à l'échelle) ; le second pose les deux, laissant les attributs comme résolution de tampon.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:360px",
        Canvas {
            width: Some(320),
            height: Some(160),
            style: "width:100%;background:#0d1117;border:1px solid #30363d;border-radius:8px".to_string(),
        }
        Canvas {
            width: Some(64),
            height: Some(64),
            class: "host-swatch".to_string(),
            style: "background:#1f6feb".to_string(),
        }
    }
}
```

Le premier canevas s'étire au conteneur et son tampon reste 320×160, si bien qu'un hôte qui dessine en 320×160 obtient une mise à l'échelle légèrement douce plutôt qu'un redessin net. Le second est un simple échantillon 64×64. Aucun des deux cas ne déclenche de code dans le composant : il n'y a aucune écouteur de redimensionnement, donc c'est l'hôte qui possède le re-rendu sur un changement de taille.

## Pourquoi il est encore là, et quoi utiliser à la place

- **Pas de contexte, pas de cycle de vie.** Le composant n'appelle jamais `getContext`, ne gère jamais le `devicePixelRatio` et ne réagit jamais à un redimensionnement. Un hôte qui dessine dedans possède tout cela — y compris l'effacement du tampon quand la taille CSS de l'élément change, puisque le tampon de dessin ne suit pas la boîte CSS.
- **Aucune affordance d'accessibilité.** Un canevas nu est annoncé comme une image sans nom et sans contenu de repli ; il n'y a aucun prop `aria-label` et aucun enfant dans lequel mettre un texte de repli.
- **`CanvasMode` est mort.** La distinction `Once` / `Loop` suggère une boucle d'images que ce composant n'a pas ; ne bâtissez pas dessus.

Pour tout ce qui va au-delà d'« un élément canevas vide », préférez [NodeCanvas](./node-canvas.md) (caméra, bords, surcouche, mini-carte et un modèle LOD documenté, avec la couche canevas déjà positionnée) ou [BlankCanvas](./blank-canvas.md) (un montage mesuré avec une barrière de disponibilité, pour qu'un moteur de rendu ne s'initialise jamais contre une boîte 0 × 0).

<!-- api:start -->
## API

### Rust

**Propriétés** — `Canvas`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `width` | `u32` | — | — |
| `height` | `u32` | — | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

<!-- api:end -->

## Accessibilité

- L'élément est un canevas nu : il n'a ni rôle, ni nom accessible, ni contenu de repli, si bien qu'un utilisateur de lecteur d'écran apprend qu'il y a un canevas et rien de plus. Le composant n'offre aucun moyen d'ajouter un nom — l'hôte doit l'envelopper et libeller l'enveloppe.
- Rien à l'intérieur n'est focalisable et il n'y a aucun chemin clavier, parce qu'il n'y a aucun modèle d'interaction du tout.
- Tout graphique informatif dessiné dans le tampon est invisible aux technologies d'assistance : c'est à l'hôte de fournir une alternative textuelle, dans l'enveloppe ou à côté.
- Un canevas bitmap dépend de la résolution : les attributs définissent la taille intrinsèque, donc un conteneur qui l'étire produit une image floue sur un écran haute densité, sauf si l'hôte rend le tampon à la taille en pixels physiques lui-même.

## Composants associés

- [NodeCanvas](./node-canvas.md) — la surface caméra-au-dessus-du-contenu avec une couche canevas, pour tout ce qui dépasse un élément vide.
