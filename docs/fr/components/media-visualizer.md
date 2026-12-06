---
title: Visualiseur multimédia
icon: audio-waveform
component:
  layer: layer3
  group: media-viewer
  order: 623
  vue: HkMediaVisualizer
  rust: MediaVisualizer
  parent: media-player
---

# MediaVisualizer Visualiseur multimédia

- Pointez-le sur la ref d'un élément média et il se câble : la source WebAudio est créée paresseusement, une fois par élément, et la boucle de dessin passe par le bus d'images partagé de hikari plutôt que par un `requestAnimationFrame` privé.
- Le lecteur est l'hôte prévu ; montez-le seul quand un hôte possède l'élément `<audio>` et veut le visuel sans les commandes — [MediaControlBar](./media-control-bar.md) est l'habillage séparé pour ce cas.
- Une image de forme d'onde figée n'est pas ce composant : celui-ci est un analyseur en direct, et il n'a rien à dire quand rien ne joue.

## Importation

```tsx
import { HkMediaVisualizer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaVisualizer, media_visualizer_bin_count
use hikari_components::prelude::*; // MediaVisualizerProps, rsx!, VNode
```

Vue exige un prop, `mediaRef` — un `Ref<HTMLMediaElement | null>`, pas un élément. La forme Rust est une fonction ordinaire, `MediaVisualizer(MediaVisualizerProps { … })` dont le seul prop de données est `levels: Vec<u8>`, un octet par bande de fréquence.

## Le canevas et l'analyseur

En Vue, le composant rend un seul `<canvas class="hk-media-visualizer">`. Sur l'événement `play` de l'élément, il crée (ou réutilise) un `AudioContext`, un `AnalyserNode` avec `fftSize = 128`, et un `MediaElementAudioSourceNode` depuis l'élément donné, reprend un contexte suspendu, dimensionne la réserve à `clientWidth * 2`, et peint avec `fillRect` : une barre par bande, hauteur `v * h * 0.85`, teinte balayée de `200` à `280`, une gouttière d'un pixel physique entre les barres. Sur `pause` et `ended`, il arrête la boucle ; au démontage, il déconnecte la source et l'analyseur et ferme le contexte.

Tout échec dans cette chaîne — pas d'`AudioContext`, un contexte qui refuse de reprendre, la création de l'analyseur qui lève — est avalé et le composant ne dessine simplement rien. Un visuel n'est jamais autorisé à casser la lecture.

```hikari tsx
import { HkMediaVisualizer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref, type Ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "420px" };
const media: Ref<HTMLAudioElement | null> = ref(null);

export default () => (
  <div style={wrap}>
    <HkMediaVisualizer mediaRef={media} />
    <audio ref={media} src="https://example.com/recording.mp3" controls />
  </div>
);
```

```hikari rust
let levels: Vec<u8> = (0..16).map(|i| (i * 16) as u8).collect();
rsx! {
    div { style: "display:grid;gap:12px;width:420px",
        MediaVisualizer { levels }
        p { style: "margin:0;font-size:13px", "16 bins" }
    }
}
```

`[D]` Le miroir Rust ne peut pas reproduire le canevas : il n'y a ni `AudioContext`, ni analyseur, ni contexte 2D dans la pile hôte, et un composant là-bas ne peut pas posséder un abonnement aux images. L'analyseur et la boucle restent donc côté hôte et le miroir prend l'**image d'octets** comme prop contrôlé — exactement ce que `getByteFrequencyData` aurait remis à la boucle de dessin. Chaque bande devient un `div[data-el="bar"]` en position absolue portant la même géométrie que celle qu'utilisait `fillRect`, dans une boîte qui gagne `position: relative; overflow: hidden` en ligne pour que les coins arrondis de la feuille rognent encore les barres.

## Images, bandes et état arrêté

`levels` est `frequencyBinCount` octets — 64 pour le `fftSize` par défaut de 128, ce que renvoie `media_visualizer_bin_count(128)` et que nomme `MEDIA_VISUALIZER_FFT_SIZE`. Un niveau de 255 est une barre pleine hauteur à 85 % de la boîte ; 0 est une barre plate sur la ligne de base ; la teinte ne dépend que de l'index de la bande, si bien que le balayage a la même forme à chaque image.

Un `levels` vide est l'état arrêté : la boîte se rend sans barres, ce que montre un canevas effacé en Vue.

```hikari rust
let frame: Vec<u8> = vec![0, 64, 128, 200, 255, 255, 200, 128, 64, 0];
let bins = media_visualizer_bin_count(MEDIA_VISUALIZER_FFT_SIZE);
rsx! {
    div { style: "display:grid;gap:12px;width:420px",
        MediaVisualizer { levels: frame }
        MediaVisualizer { levels: Vec::new() }
        p { style: "margin:0;font-size:13px", {format!("frequencyBinCount for fftSize 128: {bins}")} }
    }
}
```

La première boîte est une image en forme de spectre réel — montée, plateau, descente — et la seconde est l'état arrêté à côté. Ni l'une ni l'autre n'exécute quoi que ce soit ; les nombres sont toute l'entrée.

## Dimensionnement et boucle d'images

Vue possède la géométrie propre du canevas : il mesure `clientWidth` à chaque démarrage et le double pour la réserve, ce qui garde les barres nettes sur les écrans haute densité. Il partage aussi le cycle de vie du bus d'animation : quand le bus s'éteint faute d'activité, cette boucle de dessin s'en va avec lui, si bien qu'un lecteur en pause ou hors écran ne coûte rien. La boîte Rust n'a ni réserve ni boucle — `fft_size` ne survit que comme constantes publiques et comme aide au nombre de bandes.

```hikari tsx
import { HkMediaVisualizer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref, type Ref } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "420px" };
const first: Ref<HTMLAudioElement | null> = ref(null);
const second: Ref<HTMLAudioElement | null> = ref(null);

export default () => (
  <div style={column}>
    <div style={{ display: "grid", gap: "8px" }}>
      <HkMediaVisualizer mediaRef={first} />
      <audio ref={first} src="https://example.com/short.mp3" controls />
    </div>
    <div style={{ display: "grid", gap: "8px" }}>
      <HkMediaVisualizer mediaRef={second} />
      <audio ref={second} src="https://example.com/full.mp3" controls />
    </div>
  </div>
);
```

```hikari rust
let playing = vec![12, 40, 96, 160, 220, 255, 210, 150, 90, 44, 20, 8];
let quiet = vec![4, 6, 5, 9, 7, 5, 6, 4];
rsx! {
    div { style: "display:grid;gap:24px;width:420px",
        div { style: "display:grid;gap:8px",
            MediaVisualizer { levels: playing }
        }
        div { style: "display:grid;gap:8px",
            MediaVisualizer { levels: quiet }
        }
    }
}
```

Deux visualiseurs, chacun lié à son propre élément en Vue et chacun alimenté de sa propre image en Rust : le nœud source est créé une fois **par élément**, si bien qu'une page ne reparente jamais l'audio d'un élément vers un second analyseur. Une image forte au-dessus d'une faible relève de l'échantillonnage propre à l'hôte, et le miroir est une fonction pure de l'image — l'hôte possède la fréquence d'échantillonnage autant que les valeurs. **Limite de capture.** Une barrière Rust dessine l'image fixe d'une image ; il n'y a ni animation ni analyseur derrière, et rien dans la capture n'exécute de gestionnaire — c'est le contrat, pas une fonctionnalité manquante.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `mediaRef` | <code>Object as PropType&lt;Ref&lt;HTMLMediaElement &#124; null&gt;&gt;</code> | — | ✓ |

### Rust

**Propriétés** — `MediaVisualizer`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `levels` | `Vec<u8>` | `[]` | One byte per frequency bin, `0..=255` (Vue: the analyser's `getByteFrequencyData` frame). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root box. |

<!-- api:end -->

## Accessibilité

- Le visuel est décoratif dans les deux formes : le `<canvas>` de Vue n'a ni texte alternatif, ni rôle, ni `aria-label`, et la boîte à barres du miroir est un `div` ordinaire d'enfants vides. Rien du spectre n'est annoncé, parce que rien de ce spectre ne change ce que l'utilisateur peut faire.
- Il ne porte aucune partie interactive : ni focus, ni étape de tabulation, ni cible de pointeur. Un utilisateur qui ne voit pas les barres perd du style, pas de l'information — le temps écoulé et l'état de lecture vivent dans [MediaControlBar](./media-control-bar.md).
- Les barres sont espacées par une gouttière `calc(… - 1px)` plutôt que par un simple écart visuel, pour que le diagramme reste lisible en couleurs forcées et à fort zoom, où le balayage de teinte s'aplatit en une couleur par bande.
- Les préférences de mouvement réduit ne sont respectées que par le contenu dessiné : quand rien ne joue, la boîte est vide ; un hôte qui échantillonne une image statique devrait éviter de la re-rendre au rythme des images, parce qu'un diagramme décoratif repeint sans cesse est du bruit pour les utilisateurs sensibles au mouvement.

## Composants associés

- [MediaPlayer](./media-player.md) — l'enveloppe qui lie ce visuel à son propre élément média pour la lecture audio.
