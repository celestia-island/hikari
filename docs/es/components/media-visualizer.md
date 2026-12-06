---
title: Visualizador de medios
icon: audio-waveform
component:
  layer: layer3
  group: media-viewer
  order: 623
  vue: HkMediaVisualizer
  rust: MediaVisualizer
  parent: media-player
---

# MediaVisualizer Visualizador de medios

- Apúntelo a la referencia de un elemento de medios y se cablea solo: la fuente de WebAudio se crea de forma perezosa, una vez por elemento, y el bucle de dibujo va sobre el bus de fotogramas compartido de hikari en lugar de un `requestAnimationFrame` propio.
- El reproductor es el host previsto; móntelo solo cuando un host posea el elemento `<audio>` y quiera lo visual sin el transporte: [MediaControlBar](./media-control-bar.md) es el cromo separado para ese caso.
- Una imagen de forma de onda fija no es este componente: este es un analizador en vivo, y no tiene nada que decir cuando no se reproduce nada.

## Importación

```tsx
import { HkMediaVisualizer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaVisualizer, media_visualizer_bin_count
use hikari_components::prelude::*; // MediaVisualizerProps, rsx!, VNode
```

Vue requiere una prop, `mediaRef`: un `Ref<HTMLMediaElement | null>`, no un elemento. La forma en Rust es una función simple, `MediaVisualizer(MediaVisualizerProps { … })`, cuya única prop de datos es `levels: Vec<u8>`, un byte por bin de frecuencia.

## El canvas y el analizador

En Vue el componente renderiza un único `<canvas class="hk-media-visualizer">`. En el evento `play` del elemento crea (o reutiliza) un `AudioContext`, un `AnalyserNode` con `fftSize = 128` y un `MediaElementAudioSourceNode` a partir del elemento dado, reanuda un contexto suspendido, dimensiona el almacén de respaldo a `clientWidth * 2` y pinta con `fillRect`: una barra por bin, altura `v * h * 0.85`, tono barrido de `200` a `280`, una canaleta de un píxel de dispositivo entre barras. En `pause` y `ended` detiene el bucle; al desmontar desconecta la fuente y el analizador y cierra el contexto.

Cualquier fallo en esa cadena —que no haya `AudioContext`, un contexto que se niega a reanudarse, que la creación del analizador lance— se traga y el componente simplemente no dibuja nada. Nunca se permite que una visualización rompa la reproducción.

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

`[D]` El espejo de Rust no puede reproducir el canvas: no hay `AudioContext`, ni analizador, ni contexto 2D en la pila del host, y un componente allí no puede poseer una suscripción de fotogramas. Así que el analizador y el bucle se quedan del lado del host y el espejo toma el **fotograma de bytes** como prop controlada: exactamente lo que `getByteFrequencyData` habría entregado al bucle de dibujo. Cada bin se convierte en un `div[data-el="bar"]` posicionado en absoluto que lleva la misma geometría que usaba `fillRect`, dentro de una caja que gana `position: relative; overflow: hidden` en línea para que las esquinas redondeadas de la hoja sigan recortando las barras.

## Fotogramas, bins y el estado detenido

`levels` es `frequencyBinCount` bytes —64 para el `fftSize` predeterminado de 128, que devuelve `media_visualizer_bin_count(128)` y que nombra `MEDIA_VISUALIZER_FFT_SIZE`—. Un nivel de 255 es una barra a altura completa al 85% de la caja; 0 es una barra plana en la línea base; el tono depende solo del índice del bin, así que el barrido tiene la misma forma en todos los fotogramas.

Un `levels` vacío es el estado detenido: la caja se renderiza sin barras, que es lo que muestra un canvas vaciado en Vue.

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

La primera caja es un fotograma con forma de espectro real —subiendo, plano arriba, bajando— y la segunda es el estado detenido a su lado. Ninguna ejecuta nada; los números son toda la entrada.

## Dimensionado y el bucle de fotogramas

Vue posee la geometría propia del canvas: mide `clientWidth` en cada inicio y lo duplica para el almacén de respaldo, lo que mantiene las barras nítidas en pantallas HiDPI. También comparte el ciclo de vida del bus de animaciones: cuando el bus se apaga por inactividad, este bucle de dibujo se va con él, así que un reproductor pausado o desplazado fuera de vista no cuesta nada. La caja de Rust no tiene almacén de respaldo ni bucle: `fft_size` sobrevive solo como las constantes públicas y el ayudante de recuento de bins.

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

Dos visualizadores, cada uno enlazado a su propio elemento en Vue y cada uno alimentado con su propio fotograma en Rust: el nodo de origen se crea una vez **por elemento**, así que una página nunca reubica el audio de un elemento en un segundo analizador. Un fotograma fuerte sobre uno suave es el muestreo propio de un host, y el espejo es una función pura del fotograma: el host posee la tasa de muestreo tanto como los valores. **Límite de la instantánea.** Un fence de Rust dibuja el fotograma fijo de un fotograma; no hay animación, ni analizador detrás, y nada en la instantánea ejecuta un manejador: ese es el contrato, no una función que falte.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `mediaRef` | <code>Object as PropType&lt;Ref&lt;HTMLMediaElement &#124; null&gt;&gt;</code> | — | ✓ |

### Rust

**Propiedades** — `MediaVisualizer`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `levels` | `Vec<u8>` | `[]` | One byte per frequency bin, `0..=255` (Vue: the analyser's `getByteFrequencyData` frame). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root box. |

<!-- api:end -->

## Accesibilidad

- La visualización es decorativa en ambas formas: el `<canvas>` de Vue no tiene alternativa textual, ni rol, ni `aria-label`, y la caja de barras del espejo es un `div` simple de hijos vacíos. Nada del espectro se anuncia, porque nada de él cambia lo que hace el usuario.
- No lleva ninguna parte interactiva: ni foco, ni parada de tabulación, ni objetivo de puntero. Un usuario que no puede ver las barras pierde estilización, no información: el tiempo transcurrido y el estado de reproducción viven en [MediaControlBar](./media-control-bar.md).
- Las barras se separan con una canaleta `calc(… - 1px)` en lugar de solo con un hueco visual, así que el gráfico sigue legible en ajustes de colores forzados y con zoom alto, donde el barrido de tono se aplana a un color por bin.
- Las preferencias de movimiento reducido las respeta solo el contenido dibujado: cuando no se reproduce nada, la caja está vacía; un host que muestree un fotograma estático debería evitar volver a renderizarlo a la tasa de fotogramas, porque un gráfico decorativo que repinta constantemente es ruido para usuarios sensibles al movimiento.

## Componentes relacionados

- [MediaPlayer](./media-player.md) — el envoltorio que enlaza esta visualización a su propio elemento de medios para la reproducción de audio.
