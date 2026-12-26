---
title: Reproductor multimedia
icon: play
component:
  layer: layer3
  group: media-viewer
  order: 620
  vue: HkMediaPlayer
  rust: MediaPlayer
---

# MediaPlayer Reproductor multimedia

- el transporte es [MediaControlBar](./media-control-bar.md): reproducir, buscar, tiempo, silencio, velocidad y (solo vídeo) pantalla completa;
- la pista bajo él, tanto en el hueco de búsqueda como en el de volumen, es [MediaSlider](./media-slider.md);
- el visual de audio es [MediaVisualizer](./media-visualizer.md), montado sobre el elemento para `type="audio"` y en ningún sitio para vídeo.

- Recurra a él cuando una página deba reproducir multimedia y quiera el transporte de la familia en lugar de los controles propios del navegador.
- Si la superficie es «mostrar una pista» en lugar de «reproducir algo», eso es una tarjeta simple y no este componente; si la superficie es una imagen, es asunto de [HkImageViewer](./image-viewer.md).
- El reproductor es deliberadamente pequeño: todo lo interactivo vive en la barra y en el deslizador, así que cambiar una pieza no significa reescribir el shell.

## Importación

```tsx
import { HkMediaPlayer, MEDIA_RATES } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaPlayer, MediaPlayerKind, media_player_progress_pct
use hikari_components::prelude::*; // MediaPlayerProps, rsx!, VNode
```

Vue requiere `src` y `type`; `poster` es opcional. `type` es `"video" | "audio"`, y `MEDIA_RATES` es la lista preestablecida exportada `[0.5, 1, 1.25, 1.5, 2]` que recorre el botón de velocidad. La forma en Rust es una función simple, `MediaPlayer(MediaPlayerProps { … })`, donde `type` es `kind: MediaPlayerKind::{Audio, Video}`.

## Dos shells y el elemento

`type` decide el shell. `"video"` renderiza un `<video>` con el `poster` (pulsarlo alterna la reproducción) y muestra el verbo de pantalla completa en la barra; `"audio"` renderiza el visualizador sobre un `<audio>` desnudo y oculta el botón de pantalla completa, porque la pantalla completa es un verbo de vídeo. La raíz lleva `hk-media-player` más el modificador `--audio` / `--video`, e `is-fullscreen` mientras el elemento está a pantalla completa.

El shell se suscribe a los eventos propios del elemento `timeupdate`, `durationchange`, `loadedmetadata`, `volumechange`, `play`, `pause` y `ended`, y los desengancha todos al desmontar, así que el estado reactivo (`playing`, `current`, `duration`, `buffered`, `volume`, `muted`) es siempre la verdad del elemento, no una suposición.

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

`[D]` Rust renderiza solo el shell: la pila del host no tiene elemento multimedia, así que no se puede crear ni gobernar nada allí. El host posee el elemento y la reproducción y le mete el estado; `src` y `poster` se llevan para ese elemento del host y **no se renderizan**. Para `kind: Video` el host monta su propia superficie de reproductor mediante el slot `stage`, que aterriza dentro del mismo asiento `div.hk-media-player-video` que ocupa el `<video>` de Vue. La pantalla completa es igualmente del host: `is_fullscreen` es una prop y `on_toggle_fullscreen` pide al host que la realice.

## Estado de reproducción y los números derivados

La barra nunca recibe estado en crudo; recibe dos porcentajes derivados que el shell calcula: `progress = current / duration * 100` y `bufferedPct = buffered / duration * 100`, ambos cero mientras la duración es cero o desconocida. El espejo de Rust exporta esos computeds como `media_player_progress_pct` y `media_player_buffered_pct`, con una diferencia deliberada: se fijan en `0..=100`, porque un `current` controlado puede llegar más allá de una duración que el host aún no ha vuelto a leer, mientras que el `timeupdate` propio de un elemento no puede.

`volume` se fija en `0..1` al escribirse, y un volumen cero **es** silencio: `setVolume` fija `muted` en `val === 0`. `rate` viene de `MEDIA_RATES`, y `rateIdx` empieza en 1 para que la velocidad inicial sea `1x`; el botón de velocidad lo recorre módulo la longitud de la lista.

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

La tarjeta de audio de arriba es una pista a medio reproducir, silenciada y a 1.25×: el estado que le entregaría un par real de `volumechange` + `timeupdate`. `MEDIA_PLAYER_RATES` es la grafía de Rust de la misma lista preestablecida.

## Cablear las intenciones de vuelta

El shell realiza sus propias intenciones en local: reproduce y pausa el elemento, busca escribiendo `currentTime`, aplica volumen y velocidad al elemento, y alterna la pantalla completa en la raíz. Los seis eventos de la barra se cablean directamente a esos manejadores locales, y el reproductor mismo no declara ningún emit: un host que necesite reaccionar a la reproducción observa el elemento al que puede llegar por su propio ref, no este componente.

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

El par de Rust muestra el contrato controlado: toda intención que Vue realiza en local es aquí una devolución de llamada (`on_toggle_play`, `on_seek`, `on_set_volume`, `on_toggle_mute`, `on_cycle_rate`, `on_toggle_fullscreen`), y el host hace el trabajo. Un `current` controlado por debajo de `duration` con `buffered` relleno es lo que hace que la barra de búsqueda muestre a la vez un relleno reproducido y un carril de búfer; una instantánea nunca ejecuta ninguno de los manejadores que se le dieron.

**Límite de instantánea.** Un fence de Rust renderiza un fotograma fijo: el transporte muestra los números que llevan las props (`0:42 / 3:00`), la barra de búsqueda está deshabilitada cuando `duration` es cero, y no existe ningún elemento multimedia detrás. Ese es el contrato previsto —el espejo es una función pura de sus props—, no una vista previa rota.

## El reloj, el seek y la captura expuestos

La instancia expone la superficie sobre la que se construye una anotación de segmento / de fotograma:

- `currentTime` y `duration` — el reloj en vivo, en segundos;
- `seekTo(time)` — un seek absoluto, acotado a la duración;
- `captureFrame()` — solo vídeo: pinta el fotograma actual sobre un canvas al tamaño intrínseco del elemento y resuelve un blob PNG (el «original» sobre el que se dibuja la anotación); el audio no tiene nada que pintar y resuelve `null`; un vídeo de otro origen sin CORS contamina el canvas y la promesa se RECHAZA con el SecurityError del navegador — captúrelo.
- `media` y `playing` — el elemento multimedia crudo (para lo que la familia no envuelve) y el estado de reproducción en vivo.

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

Una anotación de fotograma no necesita nunca la `<video>` bruta: el reproductor entrega la imagen, y el tramo del segmento va sobre la forma de intervalo de [MediaSlider](./media-slider.md).

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `type` | `String as PropType<MediaKind>` | — | ✓ |
| `poster` | `String` | `undefined` | — |

### Rust

**Propiedades** — `MediaPlayer`

| Propiedad | Tipo | Predeterminado | Descripción |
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

## Accesibilidad

- Todo control del transporte es un `<button>` nativo: los botones de reproducir/pausar y de silencio llevan un `aria-label` localizado («Play» / «Pause», «Mute» / «Unmute») que cambia con el estado, y los glifos son decoración: la etiqueta es todo el nombre.
- Ambas pistas son `role="slider"` con `aria-valuemin="0"`, `aria-valuemax="100"`, `aria-valuenow` fijado desde la proporción y un `aria-label` («Seek», «Volume»). Se renderizan con `tabindex="-1"`, así que **no** están en el orden de tabulación: el arrastre es un gesto de puntero o táctil, y un usuario de teclado no puede recorrer con las teclas de flecha. Un host que necesite búsqueda por teclado gobierna el elemento desde sus propios controles.
- La pista de búsqueda se deshabilita mientras la duración es cero o la barra está `disabled`, así que un flujo sin cargar no puede recorrerse; el volumen y el estado de silencio propios del elemento nativo son lo que refleja el botón de silencio.
- La lectura de tiempo transcurrido es texto plano («0:42 / 3:00»), no una región viva: un lector de pantalla no se bombardea cada vez que avanza un segundo, y el `aria-valuenow` del deslizador es la fuente programática de la posición.
- El visualizador de audio es un `canvas` sin alternativa textual y sin rol; no lleva información que el usuario necesite, así que su ausencia del árbol de accesibilidad es correcta.
- El botón de pantalla completa solo existe para `type="video"`: un reproductor de audio no tiene verbo de pantalla completa que anunciar.

## Componentes relacionados

- [MediaControlBar](./media-control-bar.md) — el transporte que este shell renderiza al fondo de sus dos shells.
