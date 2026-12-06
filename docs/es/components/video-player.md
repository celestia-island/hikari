---
title: Reproductor de vídeo (heredado)
icon: video
component:
  layer: layer3
  group: media-viewer
  order: 170
  rust: VideoPlayer
---

# VideoPlayer (legacy) Reproductor de vídeo (heredado)

`VideoPlayer` es una tarjeta exclusiva de Rust alrededor de un elemento de vídeo nativo de HTML5: una caja con borde y sombra, con el vídeo a todo el ancho sobre un fondo negro y los controles propios del navegador debajo. Nada del transporte es de la biblioteca.

Esta página documenta una **superficie de migración heredada**. `VideoPlayer` se asentó en el crate de Rust antes de que existieran las páginas de componentes y **no tiene réplica en Vue**: `packages/vue/src` no incluye ningún `HkVideoPlayer`, así que nada en el barrel de Vue exporta uno y la convención de hoja espejada que describen otras páginas no tiene contraparte aquí. El componente está documentado para que un host de Rust pueda seguir usándolo y para que un reemplazo tenga un contrato explícito del que migrar; trate su forma como congelada en lugar de como el patrón de la casa para nuevas interfaces de vídeo.

- La propia cabecera del archivo dice lo mismo que esta página: esto envuelve el elemento nativo de forma plana y minimalista, y los controles personalizados pertenecen a un host o a un reproductor de terceros. Si una página necesita una barra de progreso con marcas de capítulo, un conmutador de imagen en imagen o una escalera de calidades, eso es trabajo de host alrededor de un elemento de vídeo desnudo.
- Una imagen fija con estados de carga y error incorporados es [ImagePreview](./image-preview.md); una imagen fija abierta a pantalla completa sobre la página es [ImageLightbox](./image-lightbox.md). Ninguna reproduce medios.
- La mitad de audio de la misma pareja heredada es [AudioPlayer (legacy)](./audio-player.md).

## Importación

```rust
use hikari_components::*;          // VideoPlayer
use hikari_components::prelude::*; // VideoPlayerProps, rsx!, VNode
```

`VideoPlayer` es una función simple, `VideoPlayer(VideoPlayerProps { … })`; dentro de `rsx!` la forma de elemento es `VideoPlayer { … }`. `src` es el único campo sin valor predeterminado; todo campo demás puede omitirse en la forma de elemento y toma su `Default`.

## El marco y el vídeo

La raíz es un único `div.hk-video-player` cuyo único hijo es el vídeo. La hoja da a la raíz un fondo de contenedor, un borde de 1px, un radio de 8px, `overflow: hidden` (para que las esquinas del vídeo se recorten al marco) y una sombra suave; el vídeo es `width: 100%`, `display: block` y pinta sobre `#000`, y por eso un clip con laterales con bandas negras se lee como una única franja oscura con una tira de película dentro. No hay prop de proporción de aspecto: el elemento toma la proporción propia del archivo, así que un clip de 16:9 y uno de 4:3 en la misma columna producen alturas distintas.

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
- **`poster` es un `String`, no un `Option<String>`.** Con la cadena vacía predeterminada el atributo se escribe igualmente (`poster=""`), lo que la mayoría de navegadores interpreta como «sin póster», pero un host que lea el marcado renderizado ve un atributo vacío en lugar de su ausencia.

Estos son defectos, no características; no los lleve a un reemplazo.

<!-- api:start -->
## API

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

- [AudioPlayer (legacy)](./audio-player.md) — la mitad de audio de la misma pareja heredada de medios, construida de la misma forma.
