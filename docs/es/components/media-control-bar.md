---
title: Barra de control de medios
icon: skip-forward
component:
  layer: layer3
  group: media-viewer
  order: 621
  vue: HkMediaControlBar
  rust: MediaControlBar
  parent: media-player
---

# MediaControlBar Barra de control de medios

- Móntela cuando el host ya posea el elemento de medios y quiera el cromo de la familia; monte [MediaPlayer](./media-player.md) cuando el host no quiera poseer nada.
- Las pistas de búsqueda y de volumen son ambas [MediaSlider](./media-slider.md): esta barra es el único sitio donde la biblioteca las compone ella misma.
- Una barra sin reproductor debajo sigue siendo útil: un depurador sobre un cursor de flujo del lado del servidor, una vista previa de una política de «silenciado por defecto», una visualización de progreso de solo lectura.

## Importación

```tsx
import { HkMediaControlBar, formatMediaTime } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaControlBar, format_media_time
use hikari_components::prelude::*; // MediaControlBarProps, rsx!, VNode
```

La forma en Rust es una función simple, `MediaControlBar(MediaControlBarProps { … })`, y el ayudante de Vue `formatMediaTime` se exporta como `format_media_time`: ambos formatean `mm:ss` con un minuto sin relleno y un segundo siempre de dos dígitos, y ambos formatean una entrada no finita o negativa como `0:00`.

## La fila de transporte

La fila es una línea flex: el botón de reproducir (con nombre «Play» o «Pause» según `playing`), la pista de búsqueda con `progress / 100` como su ratio y `bufferedPct / 100` como su relleno secundario, la lectura `current / duration`, el grupo de volumen (botón de silencio más una pista pequeña en `muted ? 0 : volume`), el botón de velocidad cuyo texto visible es `{rate}x`, y —solo cuando `showFullscreen`— el conmutador de pantalla completa. Todo control es un `<button>` nativo con un `aria-label` localizado; los glifos son decoración.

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

`[D]` Las dos formas dibujan el mismo marcado `.hk-btn*` / `.hk-media-*`, y, desde el intercambio de datos de glifos, la misma geometría lucide: Vue usa nodos de `lucide-vue-next` y el espejo usa el conjunto tipado `MdiIcon` del crate — cuyos cuerpos empaquetados llevan geometría lucide — dentro de un `span.hk-icon` desnudo cuyo `<svg>` lleva `width`/`height` explícitos, así que el orden de botones, las clases, las formas de los glifos y los tamaños coinciden. `format_media_time` en Rust reproduce `formatMediaTime` exactamente, incluido el suelo de `0:00`.

## Deshabilitado, silenciado y el suelo de búsqueda

La pista de búsqueda se deshabilita cuando `disabled` está activo **o** la duración es `<= 0`: un flujo sin cargar no se puede depurar, y un flujo en vivo sin longitud conocida no debe fingir que puede. La pista de volumen nunca se deshabilita, pero muestra cero mientras `muted` está activo, así que silenciar fija el nivel visible sin destruir el volumen recordado. El glifo de altavoz sigue a `muted || volume === 0`.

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

La segunda barra es la propia regla de Vue de «volumen cero es silenciado» llegando desde el otro lado: el reproductor fija `muted` cuando el volumen llega a cero, así que `volume: 0` y `muted: true` viajan juntos y el altavoz tachado es lo que ve el usuario.

## Cablear las intenciones

Todo control emite y no hace nada más. `togglePlay`, `seek(ratio)`, `setVolume(v)`, `toggleMute`, `cycleRate` y `toggleFullscreen` son intenciones unidireccionales: el host las aplica a su propio elemento y devuelve el nuevo estado a través de las props en el siguiente renderizado. Eso es lo que hace la barra usable sobre un controlador del que la barra nunca ha oído hablar.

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

Cada manejador de Rust es un cierre `move` propio, entregado como `Some(event_handler(…))`; dentro de la barra el mismo `Callback` se clona por escucha antes de guardarse, y por eso el reproductor espejado puede reenviar una intención tanto a la barra como al estado de su propio elemento sin que el primer consumidor la consuma.

**Límite de la instantánea.** El fence de Rust renderiza un único fotograma fijo a partir de las props que se le dan; no se ejecuta ningún manejador, así que la devolución de llamada `seek` de arriba nunca se dispara en la instantánea. Una barra renderizada con `duration: 0` muestra una pista de búsqueda deshabilitada, que es el estado de reposo honesto en lugar de un fallo de la vista previa.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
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

**Eventos**

| Evento | Argumento |
| --- | --- |
| `togglePlay` | — |
| `seek` | `number` |
| `setVolume` | `number` |
| `toggleMute` | — |
| `cycleRate` | — |
| `toggleFullscreen` | — |

### Rust

**Propiedades** — `MediaControlBar`

| Propiedad | Tipo | Predeterminado | Descripción |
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

## Accesibilidad

- Cada botón es un `<button type="button">` nativo cuyo nombre accesible es su `aria-label` localizado —«Play» / «Pause», «Mute» / «Unmute», «Playback speed», «Fullscreen» / «Exit fullscreen»— y el glifo de dentro es `aria-hidden`.
- Ambas pistas son `role="slider"` con `aria-valuemin="0"`, `aria-valuemax="100"` y un `aria-valuenow` calculado a partir del ratio, con nombre «Seek» y «Volume». Llevan `tabindex="-1"`, así que son alcanzables con el puntero pero **no** con Tab; un usuario de teclado puede pulsar los botones pero no puede depurar.
- El texto visible del botón de velocidad (`1.25x`) no es su nombre accesible: la etiqueta es el «Playback speed» localizado, así que se anuncia la acción en lugar del valor. Un usuario de lector de pantalla aprende el valor por la lectura del siguiente renderizado.
- El texto de transcurrido y total es un span simple, no una región viva: cambia cada segundo durante la reproducción y anunciar cada tic haría la barra inservible con un lector de pantalla.
- `disabled` se aplica por control: la pista de búsqueda se deshabilita con una duración desconocida, así que la fila de botones de encima sigue viva: un flujo sin cargar todavía tiene botón de reproducir.
- El botón de pantalla completa solo aparece cuando `showFullscreen` está definido, algo que el reproductor hace solo para vídeo; una barra de audio no tiene por lo tanto ningún recurso de pantalla completa que confunda un recorrido de teclado.

## Componentes relacionados

- [MediaPlayer](./media-player.md) — el envoltorio que posee el elemento y renderiza esta barra bajo sus dos modos.
