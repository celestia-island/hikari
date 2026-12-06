---
title: Reproductor de audio (heredado)
icon: music
component:
  layer: layer3
  group: media-viewer
  order: 160
  rust: AudioPlayer
---

# AudioPlayer (legacy) Reproductor de audio (heredado)

`AudioPlayer` es una tarjeta de medios exclusiva de Rust: una imagen de portada opcional junto a un título y un artista opcionales, sobre un elemento de audio nativo de HTML5 con los controles propios del navegador. Es lo mínimo que muestra «aquí hay una pista» en una página de Rust.

Esta página documenta una **superficie de migración heredada**. `AudioPlayer` se asentó en el crate de Rust antes de que existieran las páginas de componentes y **no tiene réplica en Vue**: `packages/vue/src` no incluye ningún `HkAudioPlayer`, así que nada en el barrel de Vue exporta uno y la hoja espejada compartida que describen otras páginas no tiene contraparte aquí. El componente está documentado para que un host de Rust pueda seguir usándolo y para que un reemplazo tenga un contrato explícito del que migrar; trate su forma como congelada en lugar de como el patrón de la casa para nuevas interfaces de audio.

- Todo el reproductor es un elemento de audio: el transporte, la búsqueda, el volumen y el tiempo transcurrido son del navegador, no de la biblioteca. Si una página necesita una barra de transporte personalizada (un depurador, una forma de onda, una escalera de volumen), eso es marcado del host alrededor de un elemento de audio desnudo, no una prop de este componente.
- Una pista renderizada como entrada de una lista —una fila con portada, título y duración— es una fila de lista, no esta tarjeta. Para la familia de imagen fija del lado de Vue, véase [ImagePreview](./image-preview.md) (el mosaico con estados de carga y error) y [ImageLightbox](./image-lightbox.md) (la vista a ventana completa).
- El elemento canvas desnudo que este crate también conserva es [Canvas (legacy)](./canvas.md); los dos comparten la misma postura de «envuelve un elemento nativo».

## Importación

```rust
use hikari_components::*;          // AudioPlayer, AudioPlayerSize
use hikari_components::prelude::*; // AudioPlayerProps, rsx!, VNode
```

`AudioPlayer` es una función simple, `AudioPlayer(AudioPlayerProps { … })`; dentro de `rsx!` la forma de elemento es `AudioPlayer { … }`. Todo campo tiene valor predeterminado salvo `src` y `size`: `AudioPlayerProps` es una estructura de props, así que un campo obligatorio omitido es un error de compilación en lugar de una sorpresa en tiempo de ejecución. `src` es la URL del medio y `size` es uno de `AudioPlayerSize::Small` / `::Medium` / `::Large`.

## Portada, título y artista

La fila de cabecera se renderiza siempre; sus dos mitades son cada una condicional. `cover` es una URL de imagen y se convierte en un elemento de imagen dentro de una caja cuadrada fija, con texto alternativo tomado de `title` y recurriendo al literal `"Audio cover"`. `title` y `artist` son dos filas de texto en la columna de información; cada una se renderiza solo cuando está presente, así que un reproductor sin ninguna de las dos muestra una banda de cabecera vacía sobre el transporte en lugar de ninguna cabecera.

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

## Tamaños

`size` elige el tercio de la lista de clases que cambia el `max-width` de la tarjeta y las métricas de la cabecera: `Small` mide 280px de ancho con una portada de 48px y un sangrado de cabecera de 12px, `Medium` 360px con una portada de 64px y 16px, `Large` 480px con una portada de 80px y 20px. Los escalones tipográficos del título y el artista suben con él. El ancho es un `max-width` en el contenedor, así que la tarjeta sigue encogiéndose dentro de una columna estrecha.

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

## Marcas de reproducción, `loop_` y las vías de escape de clase y estilo

Las cuatro marcas de reproducción se asignan a los atributos nativos: `autoplay` (`false`), `controls` (`true`), `muted` (`false`) y `loop_` (`false`, escrito con guion bajo final porque `loop` es una palabra clave de Rust; el atributo que escribe es `loop`). Desactivar `controls` deja un reproductor **sin transporte alcanzable por el usuario**: nada en el componente pinta un botón de reproducir, así que solo un host que gobierne el elemento desde fuera puede iniciarlo.

`class` se añade después de la clase de tamaño y `style` se escribe en el contenedor, así que un host puede tematizar o dimensionar una instancia sin bifurcar la hoja. La hoja lee la familia de variables `--hi-*`, con `--hi-color-bg-container` / `--hi-surface` en la tarjeta y `--hi-text-primary` / `--hi-text-secondary` en las dos filas de texto.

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

## Defectos del código fuente que conviene conocer

Tres cosas aquí están mal en el componente mismo. Se listan para que una migración pueda fijarlas, no como comportamiento que copiar:

- **`loop_` no llega limpiamente al atributo.** El renderizado escribe `r#loop: props.loop_`, es decir, un identificador crudo `r#loop` inmediatamente seguido del campo de props `loop_`, y la hoja nunca vuelve a leer ninguno de los dos. Trate `loop_: true` como no probado hasta que una instantánea muestre el atributo; un host que deba repetir debería poseer él mismo el elemento de audio.
- **`size` solo cambia la lista de clases, y las reglas de tamaño de la hoja tienen alcance a la clase propia del contenedor.** `Sm` / `Md` / `Lg` cambian el `max-width` y las métricas de cabecera mediante reglas descendientes sobre `.hk-audio-player-sm` y compañía, así que un host que sobrescriba `class` en el contenedor mantiene juntas la clase de tamaño y la sobrescritura, pero un host que solo cambie `style` obtiene las métricas del tamaño y nada del ancho.
- **`style` es solo un atributo del contenedor.** No hay gancho de estilo por parte; la caja de la portada y las dos filas de texto las dimensiona solo la hoja.

<!-- api:start -->
## API

### Rust

**Propiedades** — `AudioPlayer`

| Propiedad | Tipo | Predeterminado | Descripción |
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

## Accesibilidad

- El transporte es el propio widget `<audio controls>` del navegador: es operable con teclado, lo anuncia el navegador y lo localiza el navegador, y este componente no le añade etiquetas. Con `controls: false` el elemento no es enfocable en absoluto.
- La imagen de portada toma su texto alternativo de `title`, recurriendo al genérico `"Audio cover"`. Las portadas decorativas se anuncian por lo tanto con el nombre de la pista: no pase `cover` cuando la imagen sea pura decoración, o acepte el nombre duplicado.
- `title` y `artist` son `div`s simples, no títulos, así que la tarjeta no añade entradas de esquema a la página.
- `autoplay` combinado con `muted: false` lo bloquea la política de reproducción automática de todo navegador moderno; la combinación operativa habitual es `autoplay` más `muted`, con el usuario quitando el silencio por los controles nativos.

## Componentes relacionados

- [Canvas (legacy)](./canvas.md) — el otro envoltorio heredado del crate alrededor de un único elemento nativo.
