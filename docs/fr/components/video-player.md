---
title: Lecteur vidéo (ancien)
icon: video
component:
  layer: layer3
  group: media-viewer
  order: 170
  rust: VideoPlayer
---

# VideoPlayer (legacy) Lecteur vidéo

`VideoPlayer` est une carte réservée à Rust autour d'un élément vidéo HTML5 natif : une boîte bordée et ombrée avec la vidéo en pleine largeur sur une plaque arrière noire et les contrôles propres au navigateur en dessous. Rien des commandes n'appartient à la bibliothèque.

Cette page documente une **surface de migration héritée**. `VideoPlayer` s'est installé dans la crate Rust avant l'existence des pages de composants et il n'a **aucun jumeau Vue** — `packages/vue/src` ne fournit aucun `HkVideoPlayer`, donc rien dans le barillet Vue n'en exporte un et la convention de feuille mirée que décrivent les autres pages n'a ici aucun équivalent. Le composant est documenté pour qu'un hôte Rust puisse continuer à s'en servir et pour qu'un remplacement dispose d'un contrat explicite à partir duquel migrer ; considérez sa forme comme figée plutôt que comme le patron maison des nouvelles interfaces vidéo.

- L'en-tête du fichier dit la même chose que la page : ceci enveloppe l'élément natif de façon plate et minimale, et des contrôles sur mesure appartiennent à un hôte ou à un lecteur tiers. Si une page a besoin d'un curseur à chapitres, d'une bascule image-dans-l'image ou d'une échelle de qualités, c'est du travail d'hôte autour d'un élément vidéo nu.
- Une image fixe avec états de chargement et d'erreur intégrés est [ImagePreview](./image-preview.md) ; une image fixe ouverte en plein écran par-dessus la page est [ImageLightbox](./image-lightbox.md). Ni l'une ni l'autre ne joue de média.
- La moitié audio de la même paire héritée est [AudioPlayer (ancien)](./audio-player.md).

## Importation

```rust
use hikari_components::*;          // VideoPlayer
use hikari_components::prelude::*; // VideoPlayerProps, rsx!, VNode
```

`VideoPlayer` est une fonction ordinaire, `VideoPlayer(VideoPlayerProps { … })` ; dans `rsx!`, la forme élément est `VideoPlayer { … }`. `src` est le seul champ sans défaut ; chaque autre champ peut être omis dans la forme élément et prend son `Default`.

## Le cadre et la vidéo

La racine est un unique `div.hk-video-player` avec la vidéo comme seul enfant. La feuille donne à la racine un fond de conteneur, une bordure de 1 px, un rayon de 8 px, un `overflow: hidden` (pour que les coins de la vidéo soient rognés au cadre) et une ombre portée douce ; la vidéo est en `width: 100%`, `display: block` et se peint sur `#000`, ce qui explique qu'un clip à bandes latérales se lise comme une seule bande sombre contenant une pellicule. Il n'y a aucun prop de ratio d'aspect : l'élément prend le ratio du fichier, donc un clip 16:9 et un clip 4:3 dans la même colonne produisent des hauteurs différentes.

```hikari rust
rsx! {
    VideoPlayer {
        src: "https://example.com/video/product-tour.mp4".to_string(),
        poster: "https://example.com/video/product-tour.jpg".to_string(),
    }
}
```

## Drapeaux de lecture

Les quatre drapeaux atterrissent tels quels sur les attributs natifs : `autoplay` (`false`), `controls` (`true`), `muted` (`false`) et `loop_` (`false` — le tiret bas final tient le mot-clé Rust hors de l'identifiant ; l'attribut qu'il alimente est `loop`). Avec `controls: false`, la surface montre l'affiche ou la première image et rien d'autre : le composant ne peint aucune affordance de lecture propre, donc un fichier sans affiche avec les contrôles coupés ressemble à une image fixe.

`muted` compte plus ici que pour l'audio : une vidéo `autoplay` n'est admise par un navigateur que si elle est muette (ou si l'utilisateur a accordé la lecture), donc le couple d'autoplay pratique est `autoplay` avec `muted`, et l'utilisateur réactive le son par les contrôles natifs.

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:520px",
        VideoPlayer {
            src: "https://example.com/video/ambient-loop.mp4".to_string(),
            autoplay: true,
            muted: true,
            loop_: true,
        }
        VideoPlayer {
            src: "https://example.com/video/poster-only.mp4".to_string(),
            poster: "https://example.com/video/poster-only.jpg".to_string(),
            controls: false,
        }
    }
}
```

## Les soupapes d'échappement du conteneur, et la portée de la feuille

`class` est ajoutée après `hk-video-player`, et `style` est écrit sur le conteneur, si bien qu'un hôte peut plafonner la largeur, donner au cadre un ratio d'aspect fixe par l'enveloppe, ou ajouter sa propre marge sans forker la feuille. La feuille porte aussi deux règles propres à WebKit qui reteintent le panneau de contrôles natif (`::-webkit-media-controls-panel`) et les deux lectures de temps, en utilisant `--hi-color-bg-elevated` et `--hi-color-text-primary` — sur Firefox et sur Safari avant que ces pseudo-éléments ne soient exposés, les contrôles gardent les couleurs du navigateur et le reteintage est simplement inerte.

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap",
        VideoPlayer {
            src: "https://example.com/video/clip-a.mp4".to_string(),
            class: "host-video".to_string(),
            style: "max-width:240px".to_string(),
        }
        VideoPlayer {
            src: "https://example.com/video/clip-b.mp4".to_string(),
            style: "max-width:240px;border-radius:16px".to_string(),
        }
    }
}
```

## Défauts de la source à connaître

- **La note « no video support » n'est pas du texte.** Le rendu porte un commentaire `// Your browser does not support the video tag.` dans l'élément vidéo, qui ne rend rien : le texte de repli qu'un lecteur verrait sur un navigateur ancien est un commentaire de source, pas du balisage. Si ce repli compte, l'hôte l'écrit.
- **`title` n'est pas un prop et il n'y a aucun nom accessible.** Le composant n'expose aucun canal de libellé du tout, si bien que le nom accessible d'une vidéo vient d'un `aria-label` sur l'enveloppe de l'hôte — l'élément lui-même est annoncé par le navigateur comme une « video » sans nom.
- **`poster` est une `String`, pas un `Option<String>`.** Avec la chaîne vide par défaut, l'attribut est quand même écrit (`poster=""`), ce que la plupart des navigateurs traitent comme « pas d'affiche », mais un hôte qui lit le balisage rendu voit un attribut vide plutôt que son absence.

Ce sont des défauts, pas des fonctionnalités ; ne les transportez pas dans un remplacement.

<!-- api:start -->
## API

### Rust

**Propriétés** — `VideoPlayer`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `src` | `String` | `""` | — |
| `poster` | `String` | `String::default()` | — |
| `autoplay` | `bool` | `false` | — |
| `controls` | `bool` | `true` | — |
| `loop_` | `bool` | `false` | — |
| `muted` | `bool` | `false` | — |
| `class` | `String` | `String::default()` | — |
| `style` | `String` | `String::default()` | — |

<!-- api:end -->

## Accessibilité

- Les commandes sont celles du navigateur : `controls` donne un widget opérable au clavier, annoncé et localisé, et le composant n'ajoute ni libellés, ni piste de sous-titres, ni transcription. Les sous-titres doivent être écrits comme enfants `<track>`, et ce composant ne prend aucun enfant.
- Avec `controls: false`, la vidéo n'est pas focalisable et il n'y a aucun moyen de la lancer au clavier ; cette combinaison ne convient qu'à une boucle décorative `autoplay` + `muted`.
- Une boucle `autoplay` + `muted` satisfait l'attente « pas de son imprévu » ; un `autoplay` avec du son est bloqué par le navigateur et, là où il ne l'est pas, la viole. Une animation en boucle est aussi un mouvement qui continue de bouger — respectez la préférence de mouvement réduit de l'utilisateur au niveau de l'hôte, puisque le composant n'a aucun commutateur pour cela.
- Le cadre est un div ordinaire sans rôle, donc il n'ajoute aucun repère ; une galerie de clips n'a donc aucun groupement sauf si l'hôte en fournit un.

## Composants associés

- [AudioPlayer (ancien)](./audio-player.md) — la moitié audio de la même paire média héritée, bâtie de la même façon.
