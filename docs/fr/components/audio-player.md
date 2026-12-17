---
title: Lecteur audio
icon: music
component:
  layer: layer3
  group: media-viewer
  order: 160
  vue: HkAudioPlayer
  rust: AudioPlayer
---

# AudioPlayer Lecteur audio

`HkAudioPlayer` côté Vue et `AudioPlayer` côté Rust sont le même composant de part et d'autre de la frontière du crate : une carte média avec une image de pochette facultative à côté d'un titre et d'un artiste facultatifs, au-dessus d'un élément audio HTML5 natif avec les contrôles du navigateur lui-même. C'est ce qu'il y a de plus petit pour afficher « voici une piste » sur une page. La surface de props est la même, les onze champs des deux côtés (`src`, `title`, `artist`, `cover`, `autoplay`, `controls`, `loop_`, `muted`, `size`, `class`, `style`), et aucun des deux côtés ne possède le transport : lecture, avance, volume et temps écoulé appartiennent au navigateur, pas à la bibliothèque.

- Tout le lecteur est un seul élément audio : commandes, navigation, volume et temps écoulé sont ceux du navigateur, pas ceux de la bibliothèque. Si une page a besoin d'une barre de commandes sur mesure (un curseur, une forme d'onde, une échelle de volume), c'est du balisage d'hôte autour d'un élément audio nu, pas un prop de ce composant.
- Une piste rendue comme entrée d'une liste — une ligne avec couverture, titre et durée — est une ligne de liste, pas cette carte. Pour la famille d'images fixes côté Vue, voir [ImagePreview](./image-preview.md) (la tuile avec états de chargement et d'erreur) et [ImageLightbox](./image-lightbox.md) (la vue plein écran).
- L'élément canevas nu, présent sur les deux moitiés, est [Canvas](./canvas.md) ; les deux partagent la même posture « envelopper un élément natif ».

## Importation

```tsx
import { HkAudioPlayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AudioPlayer, AudioPlayerSize
use hikari_components::prelude::*; // AudioPlayerProps, rsx!, VNode
```

`AudioPlayer` est une fonction ordinaire, `AudioPlayer(AudioPlayerProps { … })` ; dans `rsx!`, la forme élément est `AudioPlayer { … }`. `#[define_props]` donne à chaque champ une valeur par défaut — `src` la chaîne vide et `size` `AudioPlayerSize::Medium`, exactement comme la table API ci-dessous l'imprime —, si bien qu'aucun champ n'est strictement obligatoire ; en pratique l'hôte passe toujours `src` explicitement (une chaîne vide ne joue rien) et généralement `size` aussi. `src` est l'URL du média et `size` vaut l'un de `AudioPlayerSize::Small` / `::Medium` / `::Large`.

La forme Rust est une fonction simple, `AudioPlayer(AudioPlayerProps { … })`, et `#[define_props]` donne une valeur par défaut à chaque champ (`src` la chaîne vide, `size` `AudioPlayerSize::Medium`) ; aucun champ n'est strictement requis, et l'hôte passe en général `src` et `size` explicitement. La forme Vue prend les mêmes champs avec l'orthographe de Vue : `title`, `artist` et `cover` sont des chaînes simples là où Rust lit `Option<String>` (la chaîne vide est le cas absent des deux côtés), `size` est le nom d'échelon en minuscules (`"small"` / `"medium"` / `"large"`) là où l'énumération Rust est `AudioPlayerSize::Small` / `::Medium` / `::Large`, et `loop_` garde son underscore final des deux côtés — `loop` est un mot-clé Rust, et Vue porte la même orthographe pour que les deux noms de prop n'en fassent qu'un.

## Couverture, titre et artiste

La rangée d'en-tête se rend toujours ; ses deux moitiés sont chacune conditionnelles. `cover` est une URL d'image et devient un élément image dans une boîte carrée fixe, avec un texte alternatif pris de `title` et le littéral `"Audio cover"` en repli. `title` et `artist` sont deux lignes de texte dans la colonne d'information ; chacune ne se rend que si elle est présente, si bien qu'un lecteur sans ni l'une ni l'autre montre une bande d'en-tête vide au-dessus des commandes plutôt qu'aucun en-tête.

```hikari tsx
import { HkAudioPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "380px" };

export default () => (
  <div style={frame}>
    <HkAudioPlayer
      src="https://example.com/audio/field-recording-01.mp3"
      title="Field recording 01"
      artist="Ada"
      cover="https://example.com/covers/field-01.png"
    />
  </div>
);
```

```hikari rust
rsx! {
    AudioPlayer {
        src: "https://example.com/audio/field-recording-01.mp3".to_string(),
        title: Some("Field recording 01".to_string()),
        artist: Some("Ada".to_string()),
        cover: Some("https://example.com/covers/field-01.png".to_string()),
        size: AudioPlayerSize::Medium,
    }
}
```

## Tailles

`size` choisit le tiers de la liste de classes qui change la `max-width` de la carte et les métriques de l'en-tête : `Small` fait 280 px de large avec une couverture de 48 px et un retrait d'en-tête de 12 px, `Medium` 360 px avec une couverture de 64 px et 16 px, `Large` 480 px avec une couverture de 80 px et 20 px. La typographie du titre et de l'artiste monte avec. La largeur est une `max-width` sur le conteneur, donc la carte se rétrécit encore dans une colonne étroite.

```hikari tsx
import { HkAudioPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "flex-start", flexWrap: "wrap" as const };

export default () => (
  <div style={row}>
    <HkAudioPlayer src="https://example.com/audio/a.mp3" title="Small" size="small" />
    <HkAudioPlayer src="https://example.com/audio/b.mp3" title="Medium" size="medium" />
    <HkAudioPlayer src="https://example.com/audio/c.mp3" title="Large" size="large" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap",
        AudioPlayer {
            src: "https://example.com/audio/a.mp3".to_string(),
            title: Some("Small".to_string()),
            size: AudioPlayerSize::Small,
        }
        AudioPlayer {
            src: "https://example.com/audio/b.mp3".to_string(),
            title: Some("Medium".to_string()),
            size: AudioPlayerSize::Medium,
        }
        AudioPlayer {
            src: "https://example.com/audio/c.mp3".to_string(),
            title: Some("Large".to_string()),
            size: AudioPlayerSize::Large,
        }
    }
}
```

## Drapeaux de lecture, `loop_` et les soupapes class / style

Les quatre drapeaux de lecture correspondent aux attributs natifs : `autoplay` (`false`), `controls` (`true`), `muted` (`false`) et `loop_` (`false`, orthographié avec un tiret bas final parce que `loop` est un mot-clé Rust — l'attribut qu'il écrit est `loop`). Couper `controls` laisse un lecteur **sans aucune commande atteignable par l'utilisateur** : rien dans le composant ne peint de bouton de lecture, donc seul un hôte qui pilote l'élément de l'extérieur peut le lancer.

`class` est ajoutée après la classe de taille et `style` est écrit sur le conteneur, si bien qu'un hôte peut thémer ou dimensionner une instance sans forker la feuille. La feuille lit la famille de variables `--hi-*`, avec `--hi-color-bg-container` / `--hi-surface` sur la carte et `--hi-text-primary` / `--hi-text-secondary` sur les deux lignes de texte.

```hikari tsx
import { HkAudioPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "380px" };

export default () => (
  <div style={column}>
    <HkAudioPlayer
      src="https://example.com/audio/loop.mp3"
      title="Looping bed"
      artist="Ambience"
      autoplay
      loop_
      muted
      size="small"
    />
    <HkAudioPlayer
      src="https://example.com/audio/silent.mp3"
      title="Controls off"
      controls={false}
      class="host-audio"
      style="max-width:320px"
      size="small"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:380px",
        AudioPlayer {
            src: "https://example.com/audio/loop.mp3".to_string(),
            title: Some("Looping bed".to_string()),
            artist: Some("Ambience".to_string()),
            autoplay: true,
            loop_: true,
            muted: true,
            size: AudioPlayerSize::Small,
        }
        AudioPlayer {
            src: "https://example.com/audio/silent.mp3".to_string(),
            title: Some("Controls off".to_string()),
            controls: false,
            class: "host-audio".to_string(),
            style: "max-width:320px".to_string(),
            size: AudioPlayerSize::Small,
        }
    }
}
```

## Défauts de la source à connaître

Trois choses ici sont fausses dans le composant lui-même. Elles sont listées pour qu'une migration puisse les circonscrire, pas comme comportement à copier :

- **[RESOLVED 2026-12-17] Le `loop_` de Rust n'atteint pas l'attribut proprement.** Le rendu Rust écrit `r#loop: props.loop_`, c'est-à-dire un identifiant brut `r#loop` immédiatement suivi du champ de props `loop_`, et la feuille ne relit ni l'un ni l'autre. Traitez `loop_: true` comme non démontré côté Rust jusqu'à ce qu'un instantané montre l'attribut ; un hôte qui doit boucler là possède l'élément audio lui-même. La moitié Vue lie le même drapeau comme le ferait un hôte, donc l'attribut de boucle n'est démontré que de ce côté. **Resolved**: the Rust render now writes the attribute through `boolean_attr` under the plain key `loop`, so it lands as `loop=""` when true and is omitted when false — the same presence form as Vue; pinned by `audio_boolean_attributes_use_the_presence_form`.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `title` | `String` | `""` | — |
| `artist` | `String` | `""` | — |
| `cover` | `String` | `""` | — |
| `autoplay` | `Boolean` | `false` | — |
| `controls` | `Boolean` | `true` | — |
| `loop_` | `Boolean` | `false` | — |
| `muted` | `Boolean` | `false` | — |
| `size` | `String as unknown as PropType<HkAudioPlayerSize>` | `"medium"` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

### Rust

**Propriétés** — `AudioPlayer`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `src` | `String` | `""` | — |
| `title` | `Option<String>` | `None` | — |
| `artist` | `Option<String>` | `None` | — |
| `cover` | `Option<String>` | `None` | — |
| `autoplay` | `bool` | `false` | — |
| `controls` | `bool` | `true` | — |
| `loop_` | `bool` | `false` | — |
| `muted` | `bool` | `false` | — |
| `size` | `AudioPlayerSize` | `AudioPlayerSize::Medium` | — |
| `class` | `String` | `String::default()` | — |
| `style` | `String` | `String::default()` | — |

<!-- api:end -->

## Accessibilité

- L'image de pochette prend son texte alt de `title`, avec un repli sur le texte de pochette générique (`hikari::audioPlayer.coverAlt` côté Vue, le littéral anglais côté Rust). Les pochettes décoratives sont donc annoncées comme le nom de la piste — ne passez pas `cover` quand l'image est de pure décoration, ou acceptez le nom dupliqué.

## Composants associés

- [Lecteur vidéo](./video-player.md) — la moitié vidéo de la même paire média, construite de la même façon.

- [Canvas](./canvas.md) — l'autre enveloppe autour d'un seul élément natif, en miroir sur les deux moitiés (`HkCanvas` / `Canvas`).
