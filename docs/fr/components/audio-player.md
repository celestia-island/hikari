---
title: Lecteur audio (ancien)
icon: music
component:
  layer: layer3
  group: media-viewer
  order: 160
  rust: AudioPlayer
---

# AudioPlayer (legacy) Lecteur audio

`AudioPlayer` est une carte média réservée à Rust : une image de couverture facultative à côté d'un titre et d'un artiste facultatifs, au-dessus d'un élément audio HTML5 natif avec les contrôles propres au navigateur. C'est la plus petite chose qui montre « voici une piste » sur une page Rust.

Cette page documente une **surface de migration héritée**. `AudioPlayer` s'est installé dans la crate Rust avant l'existence des pages de composants et il n'a **aucun jumeau Vue** — `packages/vue/src` ne fournit aucun `HkAudioPlayer`, donc rien dans le barillet Vue n'en exporte un et la feuille mirée partagée que décrivent les autres pages n'a ici aucun équivalent. Le composant est documenté pour qu'un hôte Rust puisse continuer à s'en servir et pour qu'un remplacement dispose d'un contrat explicite à partir duquel migrer ; considérez sa forme comme figée plutôt que comme le patron maison des nouvelles interfaces audio.

- Tout le lecteur est un seul élément audio : commandes, navigation, volume et temps écoulé sont ceux du navigateur, pas ceux de la bibliothèque. Si une page a besoin d'une barre de commandes sur mesure (un curseur, une forme d'onde, une échelle de volume), c'est du balisage d'hôte autour d'un élément audio nu, pas un prop de ce composant.
- Une piste rendue comme entrée d'une liste — une ligne avec couverture, titre et durée — est une ligne de liste, pas cette carte. Pour la famille d'images fixes côté Vue, voir [ImagePreview](./image-preview.md) (la tuile avec états de chargement et d'erreur) et [ImageLightbox](./image-lightbox.md) (la vue plein écran).
- L'élément canevas nu que la crate porte aussi est [Canvas (ancien)](./canvas.md) ; les deux partagent la même posture « envelopper un élément natif ».

## Importation

```rust
use hikari_components::*;          // AudioPlayer, AudioPlayerSize
use hikari_components::prelude::*; // AudioPlayerProps, rsx!, VNode
```

`AudioPlayer` est une fonction ordinaire, `AudioPlayer(AudioPlayerProps { … })` ; dans `rsx!`, la forme élément est `AudioPlayer { … }`. Chaque champ a un défaut sauf `src` et `size` — `AudioPlayerProps` est une structure de props, donc un champ obligatoire omis est une erreur de compilation plutôt qu'une surprise à l'exécution. `src` est l'URL du média et `size` vaut l'un de `AudioPlayerSize::Small` / `::Medium` / `::Large`.

## Couverture, titre et artiste

La rangée d'en-tête se rend toujours ; ses deux moitiés sont chacune conditionnelles. `cover` est une URL d'image et devient un élément image dans une boîte carrée fixe, avec un texte alternatif pris de `title` et le littéral `"Audio cover"` en repli. `title` et `artist` sont deux lignes de texte dans la colonne d'information ; chacune ne se rend que si elle est présente, si bien qu'un lecteur sans ni l'une ni l'autre montre une bande d'en-tête vide au-dessus des commandes plutôt qu'aucun en-tête.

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

- **`loop_` n'atteint pas proprement l'attribut.** Le rendu écrit `r#loop: props.loop_`, c'est-à-dire un identifiant brut `r#loop` immédiatement suivi du champ de props `loop_`, et la feuille ne relit ni l'un ni l'autre. Traitez `loop_: true` comme non prouvé tant qu'une capture ne montre pas l'attribut ; un hôte qui doit boucler devrait posséder lui-même l'élément audio.
- **`size` ne change que la liste de classes, et les règles de taille de la feuille sont limitées à la classe propre du conteneur.** `Sm` / `Md` / `Lg` changent la `max-width` et les métriques de l'en-tête par des règles descendantes sur `.hk-audio-player-sm` et ses voisines, si bien qu'un hôte qui surcharge `class` sur le conteneur garde la classe de taille et la surcharge ensemble — mais un hôte qui ne change que `style` obtient les métriques de la taille et aucune largeur.
- **`style` n'est qu'un attribut de conteneur.** Il n'y a pas d'accroche de style par partie ; la boîte de couverture et les deux lignes de texte ne sont dimensionnées que par la feuille.

<!-- api:start -->
## API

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

- Les commandes sont le widget `<audio controls>` propre au navigateur : il est opérable au clavier, annoncé par le navigateur et localisé par le navigateur, et ce composant ne lui ajoute aucun libellé. Avec `controls: false`, l'élément n'est pas du tout focalisable.
- L'image de couverture prend son texte alternatif de `title`, avec le générique `"Audio cover"` en repli. Les couvertures décoratives sont donc annoncées comme le nom de la piste — ne passez pas de `cover` quand l'image est pure décoration, ou acceptez le nom dupliqué.
- `title` et `artist` sont de simples `div`, pas des titres, donc la carte n'ajoute aucune entrée au plan de la page.
- `autoplay` combiné à `muted: false` est bloqué par la politique de lecture automatique de tout navigateur moderne ; la combinaison qui fonctionne couramment est `autoplay` avec `muted`, l'utilisateur réactivant le son par les contrôles natifs.

## Composants associés

- [Canvas (ancien)](./canvas.md) — l'autre enveloppe héritée de la crate autour d'un seul élément natif.
