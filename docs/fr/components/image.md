---
title: Image Image
icon: image-upscale
component:
  layer: layer1
  group: typography
  order: 100
  rust: Image
---

# Image Image

`Image` est l'atome d'image réservé à Rust : un `<img>` dimensionné par `fit` et par un couple largeur/hauteur, enveloppé dans une boîte relativement positionnée qui porte le substitut de chargement jusqu'à ce que l'événement `load` de l'image elle-même arrive. C'est l'image simple, pas une visionneuse : ni zoom, ni visionneuse plein écran, ni caméra.

Cette page documente une **surface de migration héritée**. `Image` est l'un des composants qui se sont installés dans la crate Rust avant l'existence des pages de composants, et le système de design n'a pas de jumeau Vue pour lui — `packages/vue/src` ne fournit aucun `HkImage`, donc rien dans le barillet Vue n'en exporte un, et le miroir de feuille de style partagé que décrivent les autres pages n'a ici aucun équivalent. Le composant est documenté pour qu'un hôte Rust puisse continuer à s'en servir et pour que son remplacement éventuel dispose d'un contrat explicite à partir duquel migrer ; considérez sa forme comme figée, et non comme le patron maison des nouvelles images.

- Le remplacement le plus proche est un élément `<img>` natif : `img { src: "…", alt: "…", style: "width:120px;height:80px;object-fit:cover" }` est tout ce que ce composant dessine une fois une taille donnée.
- Le substitut est la seule chose que l'élément ne vous donne pas : la boîte miroitante et le bloc d'icône sont propres à ce composant, montés dès que l'image n'a pas rapporté de chargement — ce qui, parce qu'une capture ne déclenche jamais `load`, est l'aspect d'une `Image` rendue côté serveur jusqu'à ce que le navigateur l'hydrate.
- Une image qui demande une visionneuse plein écran, une nouvelle tentative après échec ou une légende est un autre travail, et cet atome ne livre rien de tout cela.

## Importation

```rust
use hikari_components::*;          // Image, ImageFit, ImagePlaceholder
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

`Image` est une fonction ordinaire, `Image(ImageProps { … })` ; dans `rsx!`, la forme élément est `Image { … }`. **`src` et `alt` sont tous deux obligatoires** : ni l'un ni l'autre n'a de valeur par défaut, et le `#[props(default = …)]` au-dessus de `alt` est inerte dans ce noyau, si bien que la structure de props générée les tient en `Option<String>` et que le composant déballe chacune. Passez `src: Some("…".to_string())` et `alt: "…".to_string()` — exactement ces deux formes — sinon le premier rendu panique avec « `src` is required but was not provided ». Un littéral de chaîne nu (`src: "x"`) est une erreur de compilation, pas une valeur par défaut à l'exécution.

## Ajustement et taille

`fit` vaut `Cover` par défaut et est écrit directement dans `object-fit`, si bien que les cinq variantes de l'énumération sont les cinq mots-clés CSS (`contain`, `cover`, `fill`, `none`, `scale-down`) ; `width`, `height` et `max_width` sont des nombres de pixels convertis en style en ligne, et la boîte reflète `width`/`height` pour que le substitut couvre la même surface que l'image. `responsive` les supplante par `width: 100%` et `height: auto`.

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:flex-start",
        Image {
            src: Some("https://example.com/photos/harbour.png".to_string()),
            alt: "A harbour at dusk".to_string(),
            width: Some(120),
            height: Some(80),
        }
        Image {
            src: Some("https://example.com/photos/ridge.png".to_string()),
            alt: "A ridge line".to_string(),
            width: Some(120),
            height: Some(80),
            fit: ImageFit::Contain,
        }
    }
}
```

## Le substitut de chargement

`placeholder` choisit ce qui est dessiné par-dessus l'image tant qu'elle n'est pas chargée : `Skeleton` (par défaut, une boîte miroitante), `Icon` (un bloc de surface avec un glyphe d'image de 48 px) ou `None`. `show_loading` filtre les deux substituts dessinés — avec `show_loading: false`, il n'y a aucun substitut, quel que soit ce que dit `placeholder`. Le substitut reste monté après une *erreur* de chargement aussi, si bien qu'une URL cassée montre le miroitement plutôt qu'un glyphe d'image cassée.

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:flex-start",
        Image {
            src: Some("https://example.com/photos/skeleton.png".to_string()),
            alt: "Shimmer placeholder".to_string(),
            width: Some(120),
            height: Some(80),
        }
        Image {
            src: Some("https://example.com/photos/icon.png".to_string()),
            alt: "Icon placeholder".to_string(),
            width: Some(120),
            height: Some(80),
            placeholder: ImagePlaceholder::Icon,
        }
        Image {
            src: Some("https://example.com/photos/plain.png".to_string()),
            alt: "No placeholder".to_string(),
            width: Some(120),
            height: Some(80),
            placeholder: ImagePlaceholder::None,
        }
    }
}
```

## Responsive et soupape d'échappement

`responsive` pose `width: 100%; height: auto` sur la boîte et sur l'image, ce qui est la façon de faire remplir sa colonne à une image ; `max_width` s'applique encore, si bien que le couple forme ensemble une image fluide et bornée. `class` est ajoutée après `hk-image` et n'a aucun autre effet — la classe de la boîte est fixe.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Image {
            src: Some("https://example.com/photos/wide.png".to_string()),
            alt: "A wide picture".to_string(),
            max_width: Some(320),
            responsive: true,
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propriétés** — `Image`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `src` | `String` | — | — |
| `alt` | `String` | `"Image".to_string()` | — |
| `fit` | `ImageFit` | `ImageFit::Cover` | — |
| `width` | `Option<u32>` | `None` | — |
| `height` | `Option<u32>` | `None` | — |
| `max_width` | `Option<u32>` | `None` | — |
| `responsive` | `bool` | `false` | — |
| `placeholder` | `ImagePlaceholder` | `ImagePlaceholder::Skeleton` | — |
| `show_loading` | `bool` | `true` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accessibilité

- `alt` est obligatoire, ce qui est la bonne moitié du contrat ; ce à quoi il est *affecté* est une décision de l'appelant. Un `alt` vide marque l'image comme décorative, et le composant n'a aucun moyen de dire à un auteur que l'attribut ne porte aucun sens.
- Le substitut n'est pas caché aux technologies d'assistance : le bloc d'icône dessine un glyphe sans libellé, et le miroitement est une boîte vide, si bien qu'un lecteur les rencontre comme du contenu inconnu pendant le chargement de l'image. Passez `show_loading: false` là où cela compte.
- Une source absente ou cassée garde le substitut au lieu d'annoncer une erreur : rien ne dit à un lecteur que l'image n'arrivera jamais.
- Rien dans le bloc n'est interactif ni focalisable, donc il n'ajoute aucune étape à l'ordre de tabulation ; une image cliquable relève de l'enveloppe de l'hôte.
- L'image est rendue à la `width` et à la `height` données, sans attribut `loading` : une longue page d'images les récupère toutes d'un coup, et le bloc réserve sa boîte pour que la mise en page ne saute pas à leur arrivée.

## Composants associés

- [Typography](./typography.md) — l'atome de texte, pour la légende dont une image a besoin à côté d'elle.
- [Link](./link.md) — l'atome d'ancre, quand une image est la cible d'un lien dans lequel l'hôte l'enveloppe.
- [HkQuote](./quote.md) — le bloc de prose citée, quand une image ne se charge pas et que l'hôte en dit la raison.
