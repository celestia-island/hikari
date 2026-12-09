---
title: Barre de commandes média
icon: skip-forward
component:
  layer: layer3
  group: media-viewer
  order: 621
  vue: HkMediaControlBar
  rust: MediaControlBar
  parent: media-player
---

# MediaControlBar Barre de commandes média

- Montez-la quand l'hôte possède déjà l'élément média et veut l'habillage de la famille ; montez [MediaPlayer](./media-player.md) quand l'hôte ne veut rien posséder.
- Les pistes de position et de volume sont toutes deux [MediaSlider](./media-slider.md) — cette barre est le seul endroit où la bibliothèque les compose elle-même.
- Une barre sans lecteur dessous reste utile : un curseur sur un curseur de flux côté serveur, un aperçu d'une politique « muet par défaut », un affichage de progression en lecture seule.

## Importation

```tsx
import { HkMediaControlBar, formatMediaTime } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaControlBar, format_media_time
use hikari_components::prelude::*; // MediaControlBarProps, rsx!, VNode
```

La forme Rust est une fonction ordinaire, `MediaControlBar(MediaControlBarProps { … })`, et l'aide Vue `formatMediaTime` est exportée comme `format_media_time` — les deux mettent en forme `mm:ss` avec une minute non complétée et une seconde toujours à deux chiffres, et les deux mettent en forme une entrée non finie ou négative comme `0:00`.

## La rangée de transport

La rangée est une seule ligne flex : le bouton de lecture (nommé « Play » ou « Pause » selon `playing`), la piste de position avec `progress / 100` comme ratio et `bufferedPct / 100` comme remplissage secondaire, la lecture `current / duration`, le groupe de volume (bouton de sourdine plus une petite piste à `muted ? 0 : volume`), le bouton de vitesse dont le texte visible est `{rate}x`, et — seulement quand `showFullscreen` — la bascule plein écran. Chaque contrôle est un `<button>` natif avec un `aria-label` localisé ; les glyphes sont de la décoration.

```hikari tsx
import { HkMediaControlBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "520px" };

export default () => (
  <div style={column}>
    <HkMediaControlBar playing current={42} duration={180} progress={23.3} bufferedPct={60} volume={0.6} rate={1.25} />
    <HkMediaControlBar playing={false} current={0} duration={0} progress={0} bufferedPct={0} volume={1} rate={1} showFullscreen />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:520px",
        MediaControlBar {
            playing: true,
            current: 42.0,
            duration: 180.0,
            progress: 23.3,
            buffered_pct: 60.0,
            volume: 0.6,
            rate: 1.25,
            show_fullscreen: true,
        }
        MediaControlBar {
            playing: false,
            current: 0.0,
            duration: 0.0,
            progress: 0.0,
            buffered_pct: 0.0,
            volume: 1.0,
            rate: 1.0,
        }
    }
}
```

`[D]` Les deux formes dessinent le même balisage `.hk-btn*` / `.hk-media-*`, et, depuis l'échange des données de glyphes, la même géométrie lucide : Vue utilise des nœuds `lucide-vue-next` et le miroir le jeu typé `MdiIcon` de la crate — dont les corps empaquetés portent la géométrie lucide — dans un `span.hk-icon` nu dont le `<svg>` porte des `width`/`height` explicites, si bien que l'ordre des boutons, les classes, les formes des glyphes et les tailles correspondent. `format_media_time` en Rust reproduit exactement `formatMediaTime`, plancher `0:00` compris.

## Désactivé, muet et le plancher de position

La piste de position se désactive quand `disabled` est posé **ou** que la durée vaut `<= 0` — un flux non chargé ne peut pas être parcouru, et un flux en direct sans longueur connue ne doit pas prétendre le contraire. La piste de volume ne se désactive jamais, mais elle affiche zéro tant que `muted` est actif, si bien que la sourdine fixe le niveau visible sans détruire le volume mémorisé. Le glyphe de haut-parleur suit `muted || volume === 0`.

```hikari tsx
import { HkMediaControlBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "520px" };

export default () => (
  <div style={column}>
    <HkMediaControlBar playing current={12} duration={180} progress={6.7} bufferedPct={100} volume={0.8} rate={1} disabled />
    <HkMediaControlBar playing={false} current={0} duration={180} progress={0} bufferedPct={0} volume={0} muted rate={1} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:520px",
        MediaControlBar {
            playing: true,
            current: 12.0,
            duration: 180.0,
            progress: 6.7,
            buffered_pct: 100.0,
            volume: 0.8,
            disabled: true,
        }
        MediaControlBar {
            playing: false,
            current: 0.0,
            duration: 180.0,
            progress: 0.0,
            volume: 0.0,
            muted: true,
        }
    }
}
```

La seconde barre est la règle propre à Vue « un volume nul, c'est la sourdine » vue de l'autre côté : le lecteur fixe `muted` quand le volume atteint zéro, donc `volume: 0` et `muted: true` voyagent ensemble et c'est le haut-parleur barré que l'utilisateur voit.

## Câbler les intentions

Chaque contrôle émet et ne fait rien d'autre. `togglePlay`, `seek(ratio)`, `setVolume(v)`, `toggleMute`, `cycleRate` et `toggleFullscreen` sont des intentions à sens unique — l'hôte les applique à son propre élément et renvoie le nouvel état par les props au rendu suivant. C'est ce qui rend la barre utilisable au-dessus d'un contrôleur dont la barre n'a jamais entendu parler.

```hikari tsx
import { HkMediaControlBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "520px" };
const playing = ref(false);
const volume = ref(1);
const rate = ref(1);
const last = ref("—");

function cycle(current: number): number {
  const presets = [0.5, 1, 1.25, 1.5, 2];
  return presets[(presets.indexOf(current) + 1) % presets.length] ?? 1;
}

export default () => (
  <div style={wrap}>
    <HkMediaControlBar
      playing={playing.value}
      current={0}
      duration={180}
      progress={0}
      bufferedPct={0}
      volume={volume.value}
      rate={rate.value}
      onTogglePlay={() => { playing.value = !playing.value; last.value = "play toggled"; }}
      onSeek={(ratio: number) => { last.value = `seek ${Math.round(ratio * 100)}%`; }}
      onSetVolume={(value: number) => { volume.value = value; last.value = "volume set"; }}
      onToggleMute={() => { volume.value = volume.value === 0 ? 1 : 0; }}
      onCycleRate={() => { rate.value = cycle(rate.value); }}
    />
    <p style={{ margin: 0, fontSize: "13px" }}>{last.value}</p>
  </div>
);
```

```hikari rust
rsx! {
    MediaControlBar {
        playing: true,
        current: 42.0,
        duration: 180.0,
        progress: 23.3,
        buffered_pct: 60.0,
        rate: 1.5,
        on_toggle_play: Some(event_handler(move |_unit: ()| {})),
        on_seek: Some(event_handler(move |ratio: f64| { let _ = ratio; })),
        on_cycle_rate: Some(event_handler(move |_unit: ()| {})),
    }
}
```

Chaque gestionnaire Rust est une fermeture `move` propre, remise comme `Some(event_handler(…))` ; dans la barre, le même `Callback` est cloné par écouteur avant d'être stocké, et c'est pourquoi le lecteur miré peut transmettre une intention à la fois dans la barre et dans l'état de son propre élément sans que le premier consommateur la consomme.

**Limite de capture.** La barrière Rust rend une image fixe à partir des props qu'on lui a remis ; aucun gestionnaire ne s'exécute, donc le rappel `seek` ci-dessus ne se déclenche jamais dans la capture. Une barre rendue avec `duration: 0` montre une piste de position désactivée, ce qui est l'état de repos honnête plutôt qu'un bug de l'aperçu.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `playing` | `Boolean` | `false` | — |
| `current` | `Number` | `0` | — |
| `duration` | `Number` | `0` | — |
| `progress` | `Number` | `0` | — |
| `bufferedPct` | `Number` | `0` | — |
| `volume` | `Number` | `1` | — |
| `muted` | `Boolean` | `false` | — |
| `rate` | `Number` | `1` | — |
| `isFullscreen` | `Boolean` | `false` | — |
| `showFullscreen` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `togglePlay` | — |
| `seek` | `number` |
| `setVolume` | `number` |
| `toggleMute` | — |
| `cycleRate` | — |
| `toggleFullscreen` | — |

### Rust

**Propriétés** — `MediaControlBar`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `playing` | `bool` | `false` | — |
| `current` | `f64` | `0.0` | Elapsed seconds (Vue: `current`). |
| `duration` | `f64` | `0.0` | Total seconds (Vue: `duration`); `<= 0` disables the seek track. |
| `progress` | `f64` | `0.0` | Seek position in percent of the duration (Vue: `progress`). |
| `buffered_pct` | `f64` | `0.0` | Buffered share in percent of the duration (Vue: `bufferedPct`). |
| `volume` | `f64` | `1.0` | Volume in `0..1` (Vue default 1). |
| `muted` | `bool` | `false` | — |
| `rate` | `f64` | `1.0` | Playback rate preset currently active (Vue default 1). |
| `is_fullscreen` | `bool` | `false` | — |
| `show_fullscreen` | `bool` | `false` | Render the fullscreen verb (Vue: `showFullscreen`, set by the video player only). |
| `disabled` | `bool` | `false` | — |
| `on_toggle_play` | `Option<EventHandler<()>>` | `None` | Vue: `togglePlay`. |
| `on_seek` | `Option<EventHandler<f64>>` | `None` | Vue: `seek` — the `0..1` ratio picked on the seek track. |
| `on_set_volume` | `Option<EventHandler<f64>>` | `None` | Vue: `setVolume` — the `0..1` volume picked on the volume track. |
| `on_toggle_mute` | `Option<EventHandler<()>>` | `None` | Vue: `toggleMute`. |
| `on_cycle_rate` | `Option<EventHandler<()>>` | `None` | Vue: `cycleRate`. |
| `on_toggle_fullscreen` | `Option<EventHandler<()>>` | `None` | Vue: `toggleFullscreen`. |

<!-- api:end -->

## Accessibilité

- Chaque bouton est un `<button type="button">` natif dont le nom accessible est son `aria-label` localisé — « Play » / « Pause », « Mute » / « Unmute », « Playback speed », « Fullscreen » / « Exit fullscreen » — et le glyphe dedans est en `aria-hidden`.
- Les deux pistes sont `role="slider"` avec `aria-valuemin="0"`, `aria-valuemax="100"` et un `aria-valuenow` calculé depuis le ratio, nommées « Seek » et « Volume ». Elles portent `tabindex="-1"`, donc elles sont atteignables au pointeur mais **pas** à la tabulation ; un utilisateur au clavier peut presser les boutons mais pas se déplacer.
- Le texte visible du bouton de vitesse (`1.25x`) n'est pas son nom accessible : le libellé est le « Playback speed » localisé, donc c'est l'action qui est annoncée, pas la valeur. Un utilisateur de lecteur d'écran apprend la valeur à la lecture du rendu suivant.
- Le texte écoulé / total est un span ordinaire, pas une région live — il change à chaque seconde pendant la lecture et annoncer chaque battement rendrait la barre inutilisable avec un lecteur d'écran.
- `disabled` s'applique par contrôle : la piste de position se désactive sur une durée inconnue, donc la rangée de boutons au-dessus reste vivante — un flux non chargé a encore un bouton de lecture.
- Le bouton plein écran n'apparaît que quand `showFullscreen` est posé, ce que le lecteur ne fait que pour la vidéo ; une barre audio n'a donc aucune affordance plein écran pour troubler un parcours clavier.

## Composants associés

- [MediaPlayer](./media-player.md) — la coquille qui possède l'élément et rend cette barre sous ses deux modes.
