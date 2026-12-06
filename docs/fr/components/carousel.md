---
title: Carrousel (ancien)
icon: gallery-horizontal
component:
  layer: layer3
  group: canvas-visualization
  order: 250
  rust: Carousel
---

# Carousel (legacy) Carrousel

`Carousel` est le carrousel d'images et de contenu de la crate Rust : une piste à défilement horizontal des enfants que vous passez, une paire de boutons flèches, des points ou une ligne d'indicateur, et un minuteur de lecture automatique facultatif avec une bascule de pause. C'est le seul composant de diaporama de la crate.

Cette page documente une **surface de migration héritée**. `Carousel` s'est installé dans la crate Rust avant l'existence des pages de composants et il n'a **aucun jumeau Vue** — `packages/vue/src` ne fournit aucun `HkCarousel`, donc rien dans le barillet Vue n'en exporte un. Le composant est documenté pour qu'un hôte Rust puisse continuer à s'en servir et pour qu'un remplacement dispose d'un contrat explicite à partir duquel migrer ; considérez sa forme comme figée plutôt que comme le patron maison des nouveaux diaporamas.

- Le modèle de diapositive est « les enfants de la piste, un par diapositive » : `total` est le nombre d'enfants du fragment, et un enfant qui n'est pas un élément (un nœud de texte, un fragment imbriqué) casse le compte. Cela en fait une mauvaise base pour une galerie pilotée par les données — un hôte qui a un tableau d'images ferait mieux de rendre la bande lui-même.
- Une image unique qui doit survivre à un chargement lent ou cassé est [ImagePreview](./image-preview.md) ; une image unique ouverte en plein écran par-dessus la page est [ImageLightbox](./image-lightbox.md). Une bande de cartes disposée en voies est un [Kanban](./kanban.md).
- Les moitiés audio et vidéo de la même famille média héritée sont [AudioPlayer (ancien)](./audio-player.md) et [VideoPlayer (ancien)](./video-player.md).

## Importation

```rust
use hikari_components::*;          // Carousel, CarouselIndicatorPosition, CarouselIndicatorType
use hikari_components::prelude::*; // CarouselProps, rsx!, VNode
```

`Carousel` est une fonction ordinaire, `Carousel(CarouselProps { … })` ; dans `rsx!`, la forme élément est `Carousel { … }`. Ses enfants sont les diapositives — le slot par défaut — donc le nombre d'enfants que vous passez *est* le nombre de diapositives.

## Diapositives et piste

La racine est `div.hk-carousel` (relative, `overflow: hidden`, un petit rayon, un fond de conteneur) ; à l'intérieur, `div.hk-carousel-track` est une rangée flex dont le style en ligne est un `translateX` de `-100% × currentIndex`. Chaque enfant de la piste fait donc une diapositive de large **si l'enfant remplit lui-même la piste** — le composant ne fixe aucune largeur sur une diapositive, ce qui est le piège qui transforme une liste naïve de `<div>` en pile de blocs pleine largeur plutôt qu'en rangée de cartes. Donnez à chaque enfant une largeur explicite ou `flex: 0 0 100%`.

```hikari rust
rsx! {
    div { style: "max-width:360px",
        Carousel {
            autoplay: 0,
            show_pause: false,
            div { style: "height:140px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Slide one" }
            div { style: "height:140px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Slide two" }
            div { style: "height:140px;background:#0d1117;color:#c9d1d9;display:grid;place-items:center", "Slide three" }
        }
    }
}
```

Avec `autoplay: 0`, le minuteur ne s'arme jamais, si bien que le bouton de pause n'est pas rendu non plus (`show_pause && autoplay > 0 && total > 1`).

## Flèches, indicateurs et bascule de pause

`show_arrows` (`true` par défaut) rend deux boutons ronds en position absolue, `‹` et `›`, de 40 px, à 16 px de chaque côté et centrés verticalement. Les deux sont `disabled` quand il y a au plus une diapositive. `indicator_type` choisit `Dots` (une rangée centrée de points de 8 px à 16 px du bas), `Line` (une barre pleine largeur de 4 px) ou `Hidden` ; `indicator_position` nomme `Bottom` / `Top` / `Left` / `Right`, mais seuls bas et haut atteignent réellement la feuille — gauche et droite replient l'indicateur en caché, parce que les classes d'indicateur sont la rangée de points ou la ligne basse et que le commutateur de position n'a aucun CSS pour les cas verticaux.

Les points sont de vrais boutons portant `aria-label="Slide {n}"`, `disabled` quand il y a au plus une diapositive, et l'actif reçoit `hk-carousel-dot-active`. La pression de chaque point écrit directement l'index.

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;max-width:360px",
        Carousel {
            autoplay: 0,
            show_pause: false,
            indicator_type: CarouselIndicatorType::Dots,
            div { style: "height:120px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Dots" }
            div { style: "height:120px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Second" }
        }
        Carousel {
            autoplay: 0,
            show_pause: false,
            show_arrows: false,
            indicator_type: CarouselIndicatorType::Line,
            div { style: "height:120px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Line, no arrows" }
            div { style: "height:120px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Second" }
        }
    }
}
```

## Lecture automatique, `infinite` et `initial_paused`

`autoplay` est un **intervalle en millisecondes** (`5000` par défaut ; `0` le désactive). Le minuteur est un `set_timeout` à usage unique réarmé par un `use_effect` : chaque tick se déclenche `autoplay` millisecondes plus tard et l'effet ne se relance que quand l'intervalle, le drapeau de pause ou le nombre de diapositives change — il ne se relance **pas** quand l'index change, si bien que le minuteur est armé une fois et que la diapositive qu'il avance est celle où l'index se trouve à ce moment-là.

`infinite` décide de ce qui se passe à la fin : avec `infinite`, l'index suivant boucle, et sans lui le mouvement s'arrête à la dernière diapositive — mais le minuteur continue de se réarmer, si bien qu'un carrousel en lecture automatique non infini occupe l'horloge pour toujours après avoir atteint la fin. Réglez `autoplay: 0` pour une galerie qui ne boucle pas.

`initial_paused` amorce le drapeau de pause ; le bouton de pause (montré seulement avec `show_pause && autoplay > 0 && total > 1`) le bascule et alterne entre un glyphe lecture et un glyphe pause avec `aria-label` « Play » / « Pause ».

```hikari rust
rsx! {
    div { style: "max-width:360px",
        Carousel {
            autoplay: 4000,
            infinite: true,
            initial_paused: true,
            indicator_type: CarouselIndicatorType::Line,
            div { style: "height:130px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Paused at start" }
            div { style: "height:130px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Second" }
        }
    }
}
```

La capture montre l'état en pause : le bouton de pause porte le glyphe lecture et le libellé « Play ». Une capture n'exécute jamais le minuteur, donc la diapositive sur laquelle il est parqué est la première, quoi que dise l'intervalle.

## Notes sur la source : ce qu'une migration ne doit pas hériter

- **Une diapositive n'a pas de largeur.** La piste est une rangée flex de vos enfants, et le composant n'en assigne aucun à une largeur de diapositive ; un enfant qui ne remplit pas la piste dérive hors de l'alignement de l'arithmétique `translateX`. C'est la plus grande raison de bâtir une galerie plutôt que d'en envelopper une.
- **`indicator_position` est en partie inerte.** `Top` et `Bottom` correspondent tous deux à la même liste de classes de rangée de points, et `Left` / `Right` replient l'indicateur en `hk-carousel-indicators-hidden` parce que la feuille n'a aucune règle d'indicateur vertical.
- **Les extras du genre `show_slider` n'existent pas ici** — mais le manque équivalent existe : il n'y a ni prop `class` ni prop `style` sur le carrousel, donc un hôte ne peut ni dimensionner ni thémer la racine sans sélecteur d'ancêtre.
- **Le minuteur se réarme quoi qu'il arrive à la fin.** Sans `infinite`, l'index cesse d'avancer à la dernière diapositive tandis que le timeout continue d'être programmé.

<!-- api:start -->
## API

### Rust

**Propriétés** — `Carousel`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |
| `autoplay` | `u64` | `5000` | — |
| `show_arrows` | `bool` | `true` | — |
| `indicator_position` | `CarouselIndicatorPosition` | `CarouselIndicatorPosition::Bottom` | — |
| `indicator_type` | `CarouselIndicatorType` | `CarouselIndicatorType::Dots` | — |
| `show_pause` | `bool` | `true` | — |
| `infinite` | `bool` | `false` | — |
| `initial_paused` | `bool` | `false` | — |

<!-- api:end -->

## Accessibilité

- Les flèches ne portent qu'un glyphe (`‹` / `›`) et aucun `aria-label`, si bien qu'un lecteur d'écran les annonce comme « bouton » deux fois. Les points ont des noms (« Slide 1 », « Slide 2 »), ce qui est ce qui rend la rangée de points le contrôle le plus utilisable.
- Il n'y a ni `role="region"`, ni `aria-roledescription="carousel"`, ni région live : changer de diapositive n'annonce rien, et un utilisateur qui ne regardait pas la bande ne saura pas qu'elle a bougé.
- La lecture automatique est une source de mouvement et de changement de contenu qui ne respecte pas la préférence de mouvement réduit et ne se met pas en pause au survol ou au focus. Passer `initial_paused: true` (ou `autoplay: 0`) est le seul défaut sûr jusqu'à ce qu'un hôte câble une pause à lui.
- Chaque diapositive est ce que vous avez rendu : si c'est une image, donnez-lui un vrai texte alternatif ; le carrousel n'en ajoute aucun.
- Le contenu des diapositives est dans le DOM qu'il soit ou non à l'écran (la piste est translatée, pas filtrée), donc un lecteur d'écran lit chaque diapositive et un ordre de tabulation les traverse toutes.

## Composants associés

- [ImagePreview](./image-preview.md) — la tuile d'image unique avec états de chargement, d'erreur et de nouvelle tentative, pour une image plutôt qu'une bande.
