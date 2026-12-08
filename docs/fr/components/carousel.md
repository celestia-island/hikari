---
title: Carrousel
icon: gallery-horizontal
component:
  layer: layer3
  group: canvas-visualization
  order: 250
  vue: HkCarousel
  rust: Carousel
---

# Carousel

`HkCarousel` en Vue et `Carousel` en Rust sont le même composant de part et d'autre de la frontière du crate : un curseur d'images/contenu — une piste translatée horizontalement portant les enfants que vous passez, une paire de boutons ronds à flèches, des points ou une ligne d'indicateur, et une minuterie de lecture automatique avec un interrupteur de pause. C'est le seul composant diaporama du crate, et c'est un miroir d'héritage à parité : il existe pour qu'une page Rust et une page Vue dessinent la même bande, non pour que de nouvelles surfaces le choisissent.

- Le modèle de diapositive est « les enfants de la piste, un enfant par diapositive » : le compte de diapositives est le nombre d'enfants passés, et le composant n'assigne aucune largeur à une diapositive — un enfant qui ne remplit pas la piste casse la mathématique du `translateX`. Cela en fait la mauvaise base d'une galerie pilotée par les données — un hôte avec un tableau d'images a intérêt à dessiner la bande lui-même.
- Une image fixe qui doit survivre à un chargement lent ou rompu est [ImagePreview](./image-preview.md) ; une image fixe ouverte plein écran au-dessus de la page est [ImageLightbox](./image-lightbox.md). Une bande de cartes posées en couloirs est [Kanban](./kanban.md).
- Les moitiés audio et vidéo de la même famille de médias héritée sont [AudioPlayer (legacy)](./audio-player.md) et [VideoPlayer (legacy)](./video-player.md).

## Import

```tsx
import { HkCarousel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Carousel, CarouselIndicatorPosition, CarouselIndicatorType
use hikari_components::prelude::*; // CarouselProps, rsx!, VNode
```

Les deux moitiés prennent la même surface de huit champs. La forme Rust est `Carousel(CarouselProps { … })` — dans `rsx!`, la forme élément est `Carousel { … }` — et ses enfants sont les diapositives : le slot par défaut, donc le nombre d'enfants passés *est* le compte de diapositives. La forme Vue écrit les mêmes champs `autoplay`, `showArrows`, `indicatorPosition`, `indicatorType`, `showPause`, `infinite` et `initialPaused`, les diapositives vivant dans le slot par défaut.

**[D]** Une divergence délibérée du miroir : la moitié Rust compte les enfants d'un `VNode::Fragment`, donc un unique enfant hors fragment (un élément nu ou un nœud texte) compte pour zéro diapositive ; la moitié Vue compte les enfants du slot par défaut — chaque enfant est une diapositive, quel que soit le genre de nœud. Nourrissez les deux moitiés d'une liste d'éléments et elles concordent.

## Les diapositives et la piste

La racine est `div.hk-carousel` (relative, `overflow: hidden`, un petit rayon, un fond de conteneur) ; à l'intérieur, `div.hk-carousel-track` est une rangée flex dont le style en ligne est un `translateX` de `-100% × currentIndex`. Chaque enfant de la piste fait donc une diapositive de large **si l'enfant remplit lui-même la piste** — le composant n'assigne aucune largeur à une diapositive, et c'est le piège qui transforme une liste naïve de `<div>` en pile de blocs pleine largeur plutôt qu'en rangée de cartes. Donnez à chaque enfant une largeur explicite ou `flex: 0 0 100%`.

```hikari tsx
import { HkCarousel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "360px" };
const slide: CSSProperties = {
  flex: "0 0 100%",
  height: "140px",
  display: "grid",
  placeItems: "center",
  color: "#c9d1d9",
};

export default () => (
  <div style={frame}>
    <HkCarousel autoplay={0} showPause={false}>
      <div style={{ ...slide, background: "#1d232c" }}>Slide one</div>
      <div style={{ ...slide, background: "#161b22" }}>Slide two</div>
      <div style={{ ...slide, background: "#0d1117" }}>Slide three</div>
    </HkCarousel>
  </div>
);
```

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

Avec `autoplay: 0` la minuterie ne s'arme jamais, donc le bouton de pause n'est pas rendu non plus (`show_pause && autoplay > 0 && total > 1`).

## Les flèches, l'indicateur et l'interrupteur de pause

`show_arrows` (par défaut `true`) rend deux boutons ronds absolument positionnés, `‹` et `›`, 40px de travers, à 16px de chaque bord et centrés verticalement. Les deux sont `disabled` quand il y a au plus une diapositive. `indicator_type` choisit `Dots` (une rangée centrée de boutons de 8px à 16px au-dessus du bas), `Line` (une barre de 4px sur toute la largeur — qui embarque *quand même* la rangée de points, car le conteneur de la bande n'est bâti qu'une fois et les points y sont étalés dans les deux moitiés) ou `Hidden` ; `indicator_position` désigne `Bottom` / `Top` / `Left` / `Right`, mais seuls bottom et top atteignent réellement la feuille — left et right replient la bande en `hk-carousel-indicators-hidden`, car les classes d'indicateur sont la rangée de points ou la ligne du bas et le commutateur de position n'a pas de CSS pour les cas verticaux.

Les points sont de véritables éléments button portant `aria-label="Slide {n}"`, `disabled` quand il y a au plus une diapositive, et l'actif reçoit `hk-carousel-dot-active`. La pression de chaque point écrit l'index directement. Une scission de localisation : la moitié Vue lit les textes de la bande depuis le catalogue (`hikari::carousel.slideLabel`, `hikari::carousel.play`, `hikari::carousel.pause`), donc les noms suivent la langue de la page ; la moitié Rust écrit les littéraux anglais. Les glyphes des flèches sont du texte nu `‹` / `›` sans nom accessible dans les deux moitiés.

```hikari tsx
import { HkCarousel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "360px" };
const slide: CSSProperties = {
  flex: "0 0 100%",
  height: "120px",
  display: "grid",
  placeItems: "center",
  color: "#c9d1d9",
};

export default () => (
  <div style={column}>
    <HkCarousel autoplay={0} showPause={false}>
      <div style={{ ...slide, background: "#1d232c" }}>Dots</div>
      <div style={{ ...slide, background: "#161b22" }}>Second</div>
    </HkCarousel>
    <HkCarousel autoplay={0} showPause={false} showArrows={false} indicatorType="line">
      <div style={{ ...slide, background: "#1d232c" }}>Line, no arrows</div>
      <div style={{ ...slide, background: "#161b22" }}>Second</div>
    </HkCarousel>
  </div>
);
```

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

`autoplay` est un **intervalle en millisecondes** (`5000` par défaut ; `0` désactive la minuterie et, avec elle, le bouton de pause). La minuterie est **à coup unique** dans les deux moitiés : chaque armement tire `autoplay` millisecondes plus tard, avance **une** diapositive et ne se réarme jamais de lui-même — un cycle pause/reprise le réarme une fois. En Rust, l'effet qui l'arme ne suit automatiquement que le drapeau de pause (l'intervalle et le compte de diapositives y sont des copies capturées) ; le miroir Vue observe les trois, donc un intervalle ou un compte changés réarment aussi sa minuterie — une divergence documentée entre les moitiés. Mettre en pause **n'annule pas** un coup armé : l'effet Rust n'a pas de nettoyage (le descripteur de temporisation est jeté), donc un coup armé avant la pause touche quand même ensuite et avance d'une diapositive de plus avant que le carrousel ne se taise. Le miroir Vue garde ce trait exprès ; ses autres points de réarmement (un nouvel intervalle, un nouveau compte, la reprise) jetent bien d'abord toute minuterie restante, donc jamais plus d'un coup n'est en vol.

`infinite` décide ce que fait un tir à la fin : avec `infinite` l'index suivant boucle, sans lui le mouvement s'arrête à la dernière diapositive — mais le tir armé a lieu quand même, donc réarmer à répétition n'accumule que des coups à blanc. Pour une galerie sans boucle, mettez `autoplay: 0`. Les boutons flèches bouclent aux deux bouts dans les deux moitiés, `infinite` ou non.

`initial_paused` sème le drapeau de pause ; le bouton de pause (présent seulement avec `show_pause && autoplay > 0 && total > 1`) le bascule et échange le glyphe lecture contre le glyphe pause avec l'`aria-label` "Play" / "Pause" (les clés de catalogue ci-dessus en Vue, les littéraux en Rust).

```hikari tsx
import { HkCarousel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "360px" };
const slide: CSSProperties = {
  flex: "0 0 100%",
  height: "130px",
  display: "grid",
  placeItems: "center",
  color: "#c9d1d9",
};

export default () => (
  <div style={frame}>
    <HkCarousel autoplay={4000} infinite initialPaused indicatorType="line">
      <div style={{ ...slide, background: "#1d232c" }}>Paused at start</div>
      <div style={{ ...slide, background: "#161b22" }}>Second</div>
    </HkCarousel>
  </div>
);
```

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

L'instantané montre l'état en pause : le bouton de pause porte le glyphe lecture et l'étiquette "Play". Un instantané ne fait jamais tourner la minuterie, donc la diapositive où il est stationné est la première, quoi que dise l'intervalle.

## Notes sources : ce qu'une migration ne doit pas hériter

- **Une diapositive n'a pas de largeur.** La piste est une rangée flex de vos enfants, et le composant n'assigne à aucun d'eux une largeur de diapositive ; un enfant qui ne remplit pas la piste dérive hors de l'alignement avec la mathématique du `translateX`. C'est la plus grande raison de construire une galerie plutôt que d'en envelopper une.
- **`indicator_position` est en partie inerte.** `Top` et `Bottom` aboutissent tous deux à la même liste de classes de la rangée de points, et `Left` / `Right` replient la bande en `hk-carousel-indicators-hidden` parce que la feuille n'a pas de règle d'indicateur vertical.
- **Un tir par armement.** La minuterie de lecture automatique avance d'exactement une diapositive par armement et ne se réarme que par l'interrupteur de pause — ce n'est pas une boucle d'intervalle — et mettre en pause n'annule pas un coup armé : un coup armé avant la pause touche quand même, une diapositive plus tard. Une page qui veut une lecture automatique continue possède une vraie minuterie et pilote l'index (les flèches et les points de ce miroir sont le chemin d'écriture).
- **Pas de prop `class` ni `style` sur le carrousel** : un hôte ne peut dimensionner ni thématiser la racine sans un sélecteur d'ancêtre.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `autoplay` | `Number` | `5000` | — |
| `showArrows` | `Boolean` | `true` | — |
| `indicatorPosition` | `String as PropType<HkCarouselIndicatorPosition>` | `"bottom"` | — |
| `indicatorType` | `String as PropType<HkCarouselIndicatorType>` | `"dots"` | — |
| `showPause` | `Boolean` | `true` | — |
| `infinite` | `Boolean` | `false` | — |
| `initialPaused` | `Boolean` | `false` | — |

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

- Les flèches ne portent qu'un glyphe (`‹` / `›`) sans `aria-label` dans les deux moitiés : un lecteur d'écran les annonce comme « bouton » deux fois. Les points ont des noms (« Slide 1 », « Slide 2 » — localisés en Vue, littéraux anglais en Rust), et c'est ce qui rend la rangée de points le contrôle le plus utilisable.
- Pas de `role="region"`, pas de `aria-roledescription="carousel"`, pas de région live : changer de diapositive n'annonce rien, et un utilisateur qui ne regardait pas la bande ne saura pas qu'elle a bougé.
- La lecture automatique est une source de mouvement et de changement de contenu sans égard pour la préférence reduced-motion ni pause automatique au survol ou au focus. `initial_paused: true` (ou `autoplay: 0`) est la seule valeur par défaut sûre tant qu'un hôte n'a pas câblé sa propre pause — et la minuterie à un tir par armement signifie que le mouvement continu exige de toute façon une boucle pilotée par l'hôte.
- Chaque diapositive est ce que vous avez rendu : si c'est une image, donnez-lui un vrai texte alt ; le carrousel n'en ajoute aucun.
- Le contenu des diapositives est dans le DOM qu'il soit à l'écran ou non (la piste est translatée, pas filtrée), donc un lecteur d'écran lit chaque diapositive et un ordre de tabulation parcourt tout.

## Composants liés

- [ImagePreview](./image-preview.md) — la tuile image unique avec états de chargement, d'erreur et de réessai, pour une image plutôt qu'une bande.
- [ImageLightbox](./image-lightbox.md) — la visionneuse plein écran pour une image ouverte au-dessus de la page.
