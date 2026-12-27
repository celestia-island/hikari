---
title: Lecteur multimédia
icon: play
component:
  layer: layer3
  group: media-viewer
  order: 620
  vue: HkMediaPlayer
  rust: MediaPlayer
---

# MediaPlayer Lecteur multimédia

- le transport est [MediaControlBar](./media-control-bar.md) — lecture, position, temps, sourdine, vitesse et (vidéo seulement) plein écran ;
- la piste dessous, dans le slot de position comme dans celui de volume, est [MediaSlider](./media-slider.md) ;
- le visuel audio est [MediaVisualizer](./media-visualizer.md), monté au-dessus de l'élément pour `type="audio"` et nulle part pour la vidéo.

- Recourez-y quand une page doit jouer un média et que vous voulez le transport de la famille au lieu des contrôles propres au navigateur.
- Si la surface est « montrer une piste » plutôt que « jouer quelque chose », c'est une carte ordinaire et pas ce composant ; si la surface est une image, cela relève de [HkImageViewer](./image-viewer.md).
- Le lecteur est délibérément petit : tout ce qui est interactif vit dans la barre et le curseur, si bien qu'échanger une pièce ne veut pas dire réécrire la coquille.

## Importation

```tsx
import { HkMediaPlayer, MEDIA_RATES } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaPlayer, MediaPlayerKind, media_player_progress_pct
use hikari_components::prelude::*; // MediaPlayerProps, rsx!, VNode
```

Vue exige `src` et `type` ; `poster` est facultatif. `type` vaut `"video" | "audio"`, et `MEDIA_RATES` est la liste de préréglages `[0.5, 1, 1.25, 1.5, 2]` exportée que le bouton de vitesse fait défiler. La forme Rust est une fonction ordinaire, `MediaPlayer(MediaPlayerProps { … })`, où `type` est `kind: MediaPlayerKind::{Audio, Video}`.

## Deux coquilles et l'élément

`type` décide de la coquille. `"video"` rend un `<video>` avec le `poster` (le cliquer bascule la lecture) et montre le verbe plein écran dans la barre ; `"audio"` rend le visualiseur au-dessus d'un `<audio>` nu et cache le bouton plein écran, parce que le plein écran est un verbe vidéo. La racine porte `hk-media-player` plus le modificateur `--audio` / `--video`, et `is-fullscreen` tant que l'élément est en plein écran.

La coquille s'abonne aux événements propres à l'élément — `timeupdate`, `durationchange`, `loadedmetadata`, `volumechange`, `play`, `pause` et `ended` — et les détache tous au démontage, si bien que l'état réactif (`playing`, `current`, `duration`, `buffered`, `volume`, `muted`) est toujours la vérité de l'élément plutôt qu'une supposition.

```hikari tsx
import { HkMediaPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "480px" };

export default () => (
  <div style={column}>
    <HkMediaPlayer type="video" src="https://example.com/clip.mp4" poster="https://example.com/clip.png" />
    <HkMediaPlayer type="audio" src="https://example.com/recording.mp3" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:480px",
        MediaPlayer {
            kind: MediaPlayerKind::Video,
            src: "https://example.com/clip.mp4".to_string(),
            poster: Some("https://example.com/clip.png".to_string()),
            playing: false,
            current: 0.0,
            duration: 128.0,
            buffered: 96.0,
        }
        MediaPlayer {
            kind: MediaPlayerKind::Audio,
            src: "https://example.com/recording.mp3".to_string(),
            playing: true,
            current: 42.0,
            duration: 180.0,
            buffered: 150.0,
            volume: 0.6,
            rate_index: 2,
        }
    }
}
```

`[D]` Rust ne rend que la coquille — la pile d'hôte n'a aucun élément média, donc rien ne peut y être créé ou piloté. C'est l'hôte qui possède l'élément et la lecture et qui nourrit l'état ; `src` et `poster` sont portés pour cet élément d'hôte et ne sont **pas rendus**. Pour `kind: Video`, l'hôte monte sa propre surface de lecteur par le slot `stage`, qui atterrit dans le même siège `div.hk-media-player-video` qu'occupe le `<video>` de Vue. Le plein écran est de même côté hôte : `is_fullscreen` est un prop et `on_toggle_fullscreen` demande à l'hôte de l'accomplir.

## État de lecture et les nombres dérivés

La barre ne reçoit jamais d'état brut ; elle reçoit deux pourcentages dérivés que la coquille calcule : `progress = current / duration * 100` et `bufferedPct = buffered / duration * 100`, tous deux zéro tant que la durée est nulle ou inconnue. Le miroir Rust exporte ces calculs comme `media_player_progress_pct` et `media_player_buffered_pct` — avec une différence délibérée : ils bornent dans `0..=100`, parce qu'un `current` contrôlé peut arriver au-delà d'une durée que l'hôte n'a pas encore relue, là où le `timeupdate` propre à un élément ne le peut pas.

`volume` est borné dans `0..1` à l'écriture, et un volume nul **est** la sourdine : `setVolume` fixe `muted` à `val === 0`. `rate` vient de `MEDIA_RATES`, et `rateIdx` part de 1 pour que la vitesse initiale soit `1x` ; le bouton de vitesse le fait défiler modulo la longueur de la liste.

```hikari tsx
import { HkMediaPlayer, MEDIA_RATES } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "480px" };

export default () => (
  <div style={column}>
    <HkMediaPlayer type="audio" src="https://example.com/recording.mp3" />
    <p style={{ margin: 0, fontSize: "13px" }}>Speed presets: {MEDIA_RATES.join(", ")}</p>
  </div>
);
```

```hikari rust
let playable = MEDIA_PLAYER_RATES[2];
rsx! {
    div { style: "display:grid;gap:24px;width:480px",
        MediaPlayer {
            kind: MediaPlayerKind::Audio,
            src: "https://example.com/recording.mp3".to_string(),
            playing: true,
            current: 90.0,
            duration: 180.0,
            buffered: 120.0,
            volume: 0.0,
            muted: true,
            rate_index: 2,
        }
        p { style: "margin:0;font-size:13px", "Rate at index 2: ", {playable.to_string()} }
    }
}
```

La carte audio ci-dessus est une piste à moitié lue, muette, à 1,25× — l'état qu'un vrai couple `volumechange` + `timeupdate` lui remettrait. `MEDIA_PLAYER_RATES` est l'orthographe Rust de la même liste de préréglages.

## Reboucler les intentions

La coquille accomplit ses propres intentions localement : elle lance et met en pause l'élément, se positionne en écrivant `currentTime`, applique volume et vitesse à l'élément, et bascule le plein écran sur la racine. Les six événements de la barre sont câblés directement dans ces gestionnaires locaux, et le lecteur lui-même ne déclare aucune émission — un hôte qui doit réagir à la lecture observe l'élément qu'il peut atteindre par sa propre ref, pas ce composant.

```hikari tsx
import { HkMediaPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "480px" };
const src = ref("https://example.com/recording.mp3");

export default () => (
  <div style={wrap}>
    <HkMediaPlayer type="audio" src={src.value} />
    <div style={{ display: "flex", gap: "8px" }}>
      <button type="button" onClick={() => { src.value = "https://example.com/recording-2.mp3"; }}>
        Load another track
      </button>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        MediaPlayer {
            kind: MediaPlayerKind::Audio,
            src: "https://example.com/recording.mp3".to_string(),
            playing: false,
            current: 0.0,
            duration: 0.0,
            on_toggle_play: Some(event_handler(move |_unit: ()| {})),
            on_seek: Some(event_handler(move |ratio: f64| { let _ = ratio; })),
        }
    }
}
```

La paire Rust montre le contrat contrôlé : chaque intention que Vue accomplit localement est ici une fonction de rappel (`on_toggle_play`, `on_seek`, `on_set_volume`, `on_toggle_mute`, `on_cycle_rate`, `on_toggle_fullscreen`), et c'est l'hôte qui fait le travail. Un `current` contrôlé sous la `duration` avec un `buffered` rempli est ce qui fait montrer à la barre de position un remplissage joué et une voie tamponnée à la fois ; une capture n'exécute jamais les gestionnaires qu'on lui a donnés.

**Limite de capture.** Une barrière Rust rend une image fixe : le transport montre les nombres que portent les props (`0:42 / 3:00`), la barre de position est désactivée quand `duration` est nulle, et aucun élément média n'existe derrière. C'est le contrat prévu — le miroir est une fonction pure de ses props — pas un aperçu cassé.

## L'horloge, le seek et la capture exposés

L'instance expose la surface sur laquelle repose une annotation de segment / d'image :

- `currentTime` et `duration` — l'horloge en direct, en secondes ;
- `seekTo(time)` — un seek absolu, borné à la durée ;
- `captureFrame()` — vidéo seulement : peint l'image courante sur un canvas à la taille intrinsèque de l'élément et renvoie un blob PNG (l'« original » sur lequel on dessine une annotation d'image) ; l'audio n'a rien à peindre et renvoie `null` ; une vidéo inter-origine sans CORS contamine le canvas et la promesse est REJETÉE avec le SecurityError du navigateur — attrapez-le.
- `media` et `playing` — l'élément média brut (pour ce que la famille n'enveloppe pas) et l'état de lecture en direct.

```hikari tsx
import { HkMediaPlayer } from "@celestia-island/hikari";
import { ref } from "vue";

/** What a frame annotation needs from the player. */
type SegmentSurface = {
  seekTo(t: number): void;
  captureFrame(): Promise<Blob | null>;
};

export default () => {
  const player = ref<SegmentSurface | null>(null);
  const frame = ref<Blob | null>(null);
  const annotateThisFrame = async () => {
    frame.value = await player.value?.captureFrame() ?? null;
  };
  return (
    <div>
      <HkMediaPlayer ref={player} src="/clip.mp4" type="video" />
      <button type="button" onClick={annotateThisFrame}>
        {frame.value ? "Frame grabbed" : "Grab this frame"}
      </button>
    </div>
  );
};
```

Une annotation d'image n'a donc jamais besoin de la `<video>` brute : le lecteur remet l'image, et la plage du segment repose sur la forme intervalle de [MediaSlider](./media-slider.md).

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `type` | `String as PropType<MediaKind>` | — | ✓ |
| `poster` | `String` | `undefined` | — |

### Rust

**Propriétés** — `MediaPlayer`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `kind` | `MediaPlayerKind` | `MediaPlayerKind::Audio` | Which shell to render (Vue: `type`, required there). |
| `src` | `String` | `""` | Media source, carried for the host's media element (not rendered). |
| `poster` | `Option<String>` | `None` | Poster image, carried for the host's media element (not rendered). |
| `playing` | `bool` | `false` | Whether playback is running (Vue: internal `playing`). |
| `current` | `f64` | `0.0` | Elapsed seconds (Vue: internal `current`). |
| `duration` | `f64` | `0.0` | Total seconds (Vue: internal `duration`). |
| `buffered` | `f64` | `0.0` | Buffered seconds (Vue: internal `buffered`). |
| `volume` | `f64` | `1.0` | Volume in `0..1` (Vue initialises it from the element, `1` before load). |
| `muted` | `bool` | `false` | — |
| `rate_index` | `usize` | `1` | Index into `MEDIA_PLAYER_RATES` (Vue: internal `rateIdx`, starts at 1 so the initial rate is `1x`). |
| `is_fullscreen` | `bool` | `false` | — |
| `spectrum` | `Vec<u8>` | `[]` | Frequency-bin frame for the audio visualizer (Vue: the analyser's `getByteFrequencyData` bytes; empty = not playing). |
| `stage` | `Option<Element>` | `None` | Host media surface for the video shell (see the file header deltas). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |
| `on_toggle_play` | `Option<EventHandler<()>>` | `None` | Vue: `togglePlay` — the host starts/stops its element. |
| `on_seek` | `Option<EventHandler<f64>>` | `None` | Vue: `seekToRatio` — `0..1` across the duration. |
| `on_set_volume` | `Option<EventHandler<f64>>` | `None` | Vue: `setVolume` — `0..1`. |
| `on_toggle_mute` | `Option<EventHandler<()>>` | `None` | Vue: `toggleMute`. |
| `on_cycle_rate` | `Option<EventHandler<()>>` | `None` | Vue: `cycleRate` — the host advances `rate_index`. |
| `on_toggle_fullscreen` | `Option<EventHandler<()>>` | `None` | Vue: `toggleFullscreen`. |

<!-- api:end -->

## Accessibilité

- Chaque contrôle du transport est un `<button>` natif : les boutons lecture / pause et sourdine portent un `aria-label` localisé (« Play » / « Pause », « Mute » / « Unmute ») qui change avec l'état, et les glyphes sont de la décoration — le libellé est tout le nom.
- Les deux pistes sont `role="slider"` avec `aria-valuemin="0"`, `aria-valuemax="100"`, un `aria-valuenow` posé depuis le ratio et un `aria-label` (« Seek », « Volume »). Elles sont rendues avec `tabindex="-1"`, donc elles ne sont **pas** dans l'ordre de tabulation : le glisser est un geste de pointeur ou tactile, et un utilisateur au clavier ne peut pas se déplacer aux flèches. Un hôte qui a besoin d'un déplacement clavier pilote l'élément depuis ses propres contrôles.
- La piste de position se désactive tant que la durée est nulle ou que la barre est `disabled`, pour qu'un flux non chargé ne puisse pas être parcouru ; ce sont le volume et l'état muet propres à l'élément natif que le bouton de sourdine reflète.
- La lecture du temps écoulé est du texte ordinaire (« 0:42 / 3:00 »), pas une région live : un lecteur d'écran n'est pas inondé à chaque seconde qui bat, et l'`aria-valuenow` du curseur est la source programmatique de la position.
- Le visualiseur audio est un `canvas` sans alternative textuelle et sans rôle ; il ne porte aucune information dont l'utilisateur a besoin, donc son absence de l'arbre d'accessibilité est correcte.
- Le bouton plein écran n'existe que pour `type="video"` — un lecteur audio n'a aucun verbe plein écran à annoncer.

## Composants associés

- [MediaControlBar](./media-control-bar.md) — le transport que cette coquille rend au bas de ses deux coquilles.
