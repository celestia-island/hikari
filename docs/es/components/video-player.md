---
title: Reproductor de vídeo
icon: video
component:
  layer: layer3
  group: media-viewer
  order: 170
  vue: HkVideoPlayer
  rust: VideoPlayer
---

# VideoPlayer Reproductor de vídeo

`HkVideoPlayer` en Vue y `VideoPlayer` en Rust son el mismo componente a ambos lados del límite del crate: una tarjeta con borde y sombra alrededor de un elemento de vídeo HTML5 nativo, el vídeo a ancho completo sobre un fondo negro con los controles del propio navegador debajo. Nada del transporte es de la biblioteca. La superficie de props es la misma de ocho campos en ambas mitades (`src`, `poster`, `autoplay`, `controls`, `loop_`, `muted`, `class`, `style`).

- La propia cabecera del archivo dice lo mismo que esta página: esto envuelve el elemento nativo de forma plana y minimalista, y los controles personalizados pertenecen a un host o a un reproductor de terceros. Si una página necesita una barra de progreso con marcas de capítulo, un conmutador de imagen en imagen o una escalera de calidades, eso es trabajo de host alrededor de un elemento de vídeo desnudo.
- Una imagen fija con estados de carga y error incorporados es [ImagePreview](./image-preview.md); una imagen fija abierta a pantalla completa sobre la página es [ImageLightbox](./image-lightbox.md). Ninguna reproduce medios.
- La mitad de audio de la misma pareja heredada es [Reproductor de audio](./audio-player.md).

## Importación

```tsx
import { HkVideoPlayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // VideoPlayer
use hikari_components::prelude::*; // VideoPlayerProps, rsx!, VNode
```

`VideoPlayer` es una función simple, `VideoPlayer(VideoPlayerProps { … })`; dentro de `rsx!` la forma de elemento es `VideoPlayer { … }`. `#[define_props]` da a todos los campos un valor predeterminado — `src` la cadena vacía, tal como imprime la tabla API de abajo —, así que en la forma de elemento puede omitirse cualquier campo; solo que sin `src` no hay medio que reproducir, y el host siempre lo pasa explícitamente.

La forma Rust es una función simple, `VideoPlayer(VideoPlayerProps { … })`; `#[define_props]` da a todos los campos un valor por defecto (`src` la cadena vacía), y todos pueden omitirse en la forma de elemento. El host siempre pasa `src` explícitamente. La forma Vue toma los mismos campos con la ortografía de Vue: `poster` es una cadena plana en ambas mitades (el campo de Rust es un `String`, no una opción — la cadena vacía por defecto sigue escribiendo el atributo, y la mayoría de los navegadores lo leen como «sin póster»), y `loop_` conserva su guion bajo final en ambas mitades — `loop` es una palabra reservada de Rust, y Vue lleva la misma ortografía para que los dos nombres de prop sigan siendo uno.

## El marco y el vídeo

La raíz es un único `div.hk-video-player` cuyo único hijo es el vídeo. La hoja da a la raíz un fondo de contenedor, un borde de 1px, un radio de 8px, `overflow: hidden` (para que las esquinas del vídeo se recorten al marco) y una sombra suave; el vídeo es `width: 100%`, `display: block` y pinta sobre `#000`, y por eso un clip con laterales con bandas negras se lee como una única franja oscura con una tira de película dentro. No hay prop de proporción de aspecto: el elemento toma la proporción propia del archivo, así que un clip de 16:9 y uno de 4:3 en la misma columna producen alturas distintas.

```hikari tsx
import { HkVideoPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "480px" };

export default () => (
  <div style={frame}>
    <HkVideoPlayer
      src="https://example.com/video/product-tour.mp4"
      poster="https://example.com/video/product-tour.jpg"
    />
  </div>
);
```

```hikari rust
rsx! {
    VideoPlayer {
        src: "https://example.com/video/product-tour.mp4".to_string(),
        poster: "https://example.com/video/product-tour.jpg".to_string(),
    }
}
```

## Marcas de reproducción

Las cuatro marcas llegan a los atributos nativos sin cambios: `autoplay` (`false`), `controls` (`true`), `muted` (`false`) y `loop_` (`false`: el guion bajo final mantiene la palabra clave de Rust fuera del identificador; el atributo que alimenta es `loop`). Con `controls: false` la superficie muestra el póster o el primer fotograma y nada más: el componente no pinta ningún recurso de reproducción propio, así que un archivo sin póster y con los controles desactivados parece una imagen fija.

`muted` importa aquí más que en el audio: un vídeo con `autoplay` solo lo admite un navegador cuando está silenciado (o cuando el usuario ha concedido la reproducción), así que la pareja práctica de reproducción automática es `autoplay` con `muted`, y el usuario activa el sonido por los controles nativos.

```hikari tsx
import { HkVideoPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "520px" };

export default () => (
  <div style={column}>
    <HkVideoPlayer
      src="https://example.com/video/ambient-loop.mp4"
      autoplay
      muted
      loop_
    />
    <HkVideoPlayer
      src="https://example.com/video/poster-only.mp4"
      poster="https://example.com/video/poster-only.jpg"
      controls={false}
    />
  </div>
);
```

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

## Las vías de escape del contenedor, y el alcance de la hoja

`class` se añade después de `hk-video-player`, y `style` se escribe en el contenedor, así que un host puede limitar el ancho, dar al marco una proporción de aspecto fija mediante el envoltorio, o añadir su propio margen sin bifurcar la hoja. La hoja también lleva dos reglas solo de WebKit que retiñen el panel de controles nativo (`::-webkit-media-controls-panel`) y las dos lecturas de tiempo, usando `--hi-color-bg-elevated` y `--hi-color-text-primary`: en Firefox y en Safari antes de que se expusieran estos pseudo-elementos, los controles conservan los colores propios del navegador y el retinte simplemente es inerte.

```hikari tsx
import { HkVideoPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "flex-start", flexWrap: "wrap" as const };

export default () => (
  <div style={row}>
    <HkVideoPlayer src="https://example.com/video/clip-a.mp4" class="host-video" style="max-width:240px" />
    <HkVideoPlayer src="https://example.com/video/clip-b.mp4" style="max-width:240px;border-radius:16px" />
  </div>
);
```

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

## Defectos del código fuente que conviene conocer

- **La nota de «sin soporte de vídeo» no es texto.** El renderizado lleva un comentario `// Your browser does not support the video tag.` dentro del elemento de vídeo, que no renderiza nada: el texto de reserva que un lector vería en un navegador antiguo es un comentario del código fuente, no marcado. Si esa reserva importa, el host la escribe.
- **`title` no es una prop y no hay nombre accesible.** El componente no expone ningún canal de etiqueta, así que el nombre accesible de un vídeo viene del `aria-label` del envoltorio del host: el elemento en sí lo anuncia el navegador como un «video» sin nombre.
- **`poster` es un `String`, no un `Option<String>`.** Con la cadena vacía predeterminada el atributo se escribe igualmente (`poster=""`), lo que la mayoría de navegadores interpreta como «sin póster», pero un host que lea el marcado renderizado ve un atributo vacío en lugar de su ausencia. Ambas mitades se comportan igual — si ese texto de reserva importa, el anfitrión lo escribe. La mitad Vue refleja el campo como una cadena plana por la misma razón.

Estos son defectos, no características; no los lleve a un reemplazo.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `poster` | `String` | `""` | — |
| `autoplay` | `Boolean` | `false` | — |
| `controls` | `Boolean` | `true` | — |
| `loop_` | `Boolean` | `false` | — |
| `muted` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

### Rust

**Propiedades** — `VideoPlayer`

| Propiedad | Tipo | Predeterminado | Descripción |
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

## Accesibilidad

- El transporte es del navegador: `controls` da un widget operable con teclado, anunciado y localizado, y el componente no añade etiquetas, ni pista de subtítulos, ni transcripción. Los subtítulos tienen que escribirse como hijos `<track>`, y este componente no acepta hijos.
- Con `controls: false` el vídeo no es enfocable y no hay forma de iniciarlo desde el teclado; esa combinación solo es apropiada para un bucle decorativo `autoplay` + `muted`.
- Un bucle `autoplay` + `muted` satisface la expectativa de «sin audio sorpresa»; un `autoplay` con sonido lo bloquea el navegador y, donde no lo bloquea, la incumple. Una animación en bucle es también movimiento que sigue moviéndose: respete la preferencia de movimiento reducido del usuario a nivel de host, ya que el componente no tiene conmutador para ello.
- El marco es un div simple sin rol, así que no añade ningún referente; una galería de clips no tiene por lo tanto agrupación salvo que la aporte el host.

## Componentes relacionados

- [Reproductor de audio](./audio-player.md) — la mitad de audio del mismo par de medios heredado, construido de la misma manera.