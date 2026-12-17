---
title: Reproductor de audio
icon: music
component:
  layer: layer3
  group: media-viewer
  order: 160
  vue: HkAudioPlayer
  rust: AudioPlayer
---

# AudioPlayer Reproductor de audio

`HkAudioPlayer` en Vue y `AudioPlayer` en Rust son el mismo componente a ambos lados del límite del crate: una tarjeta de medios con una imagen de portada opcional junto a un título y un artista opcionales, sobre un elemento de audio HTML5 nativo con los controles del propio navegador. Es lo mínimo que muestra «aquí hay una pista» en una página. La superficie de props es la misma de once campos en ambas mitades (`src`, `title`, `artist`, `cover`, `autoplay`, `controls`, `loop_`, `muted`, `size`, `class`, `style`), y ninguna mitad es dueña del transporte: reproducción, búsqueda, volumen y tiempo transcurrido son del navegador, no de la biblioteca.

- Todo el reproductor es un elemento de audio: el transporte, la búsqueda, el volumen y el tiempo transcurrido son del navegador, no de la biblioteca. Si una página necesita una barra de transporte personalizada (un depurador, una forma de onda, una escalera de volumen), eso es marcado del host alrededor de un elemento de audio desnudo, no una prop de este componente.
- Una pista renderizada como entrada de una lista —una fila con portada, título y duración— es una fila de lista, no esta tarjeta. Para la familia de imagen fija del lado de Vue, véase [ImagePreview](./image-preview.md) (el mosaico con estados de carga y error) y [ImageLightbox](./image-lightbox.md) (la vista a ventana completa).
- El elemento canvas desnudo, presente en ambas mitades, es [Canvas](./canvas.md); los dos comparten la misma postura de «envuelve un elemento nativo».

## Importación

```tsx
import { HkAudioPlayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AudioPlayer, AudioPlayerSize
use hikari_components::prelude::*; // AudioPlayerProps, rsx!, VNode
```

`AudioPlayer` es una función simple, `AudioPlayer(AudioPlayerProps { … })`; dentro de `rsx!` la forma de elemento es `AudioPlayer { … }`. `#[define_props]` da a todos los campos un valor predeterminado — `src` la cadena vacía y `size` `AudioPlayerSize::Medium`, tal como imprime la tabla API de abajo —, así que en rigor no hay ningún campo obligatorio; en la práctica el host pasa siempre `src` de forma explícita (una cadena vacía no reproduce nada) y normalmente también `size`. `src` es la URL del medio y `size` es uno de `AudioPlayerSize::Small` / `::Medium` / `::Large`.

La forma Rust es una función simple, `AudioPlayer(AudioPlayerProps { … })`, y `#[define_props]` da a todos los campos un valor por defecto (`src` la cadena vacía, `size` `AudioPlayerSize::Medium`); en rigor no hay campo requerido, y el host normalmente pasa `src` y `size` de forma explícita. La forma Vue toma los mismos campos con la ortografía de Vue: `title`, `artist` y `cover` son cadenas planas donde Rust lee `Option<String>` (la cadena vacía es el caso ausente en ambas mitades), `size` es el nombre del escalón en minúsculas (`"small"` / `"medium"` / `"large"`) donde el enum de Rust es `AudioPlayerSize::Small` / `::Medium` / `::Large`, y `loop_` conserva su guion bajo final en ambas mitades — `loop` es una palabra reservada de Rust, y Vue lleva la misma ortografía para que los dos nombres de prop sigan siendo uno.

## Portada, título y artista

La fila de cabecera se renderiza siempre; sus dos mitades son cada una condicional. `cover` es una URL de imagen y se convierte en un elemento de imagen dentro de una caja cuadrada fija, con texto alternativo tomado de `title` y recurriendo al literal `"Audio cover"`. `title` y `artist` son dos filas de texto en la columna de información; cada una se renderiza solo cuando está presente, así que un reproductor sin ninguna de las dos muestra una banda de cabecera vacía sobre el transporte en lugar de ninguna cabecera.

```hikari tsx
import { HkAudioPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "380px" };

export default () => (
  <div style={frame}>
    <HkAudioPlayer
      src="https://example.com/audio/field-recording-01.mp3"
      title="Field recording 01"
      artist="Ada"
      cover="https://example.com/covers/field-01.png"
    />
  </div>
);
```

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

```hikari tsx
import { HkAudioPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "flex-start", flexWrap: "wrap" as const };

export default () => (
  <div style={row}>
    <HkAudioPlayer src="https://example.com/audio/a.mp3" title="Small" size="small" />
    <HkAudioPlayer src="https://example.com/audio/b.mp3" title="Medium" size="medium" />
    <HkAudioPlayer src="https://example.com/audio/c.mp3" title="Large" size="large" />
  </div>
);
```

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

```hikari tsx
import { HkAudioPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "380px" };

export default () => (
  <div style={column}>
    <HkAudioPlayer
      src="https://example.com/audio/loop.mp3"
      title="Looping bed"
      artist="Ambience"
      autoplay
      loop_
      muted
      size="small"
    />
    <HkAudioPlayer
      src="https://example.com/audio/silent.mp3"
      title="Controls off"
      controls={false}
      class="host-audio"
      style="max-width:320px"
      size="small"
    />
  </div>
);
```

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

- **[RESOLVED 2026-12-17] El `loop_` de Rust no llega limpio al atributo.** El renderizado de Rust escribe `r#loop: props.loop_`, es decir, un identificador raw `r#loop` seguido de inmediato por el campo de props `loop_`, y la hoja no lee ninguno de los dos. Trata `loop_: true` como no demostrado en la mitad Rust hasta que una instantánea muestre el atributo; un anfitrión que necesite repetir allí debe poseer el elemento de audio. La mitad Vue enlaza la misma bandera como lo haría el anfitrión, así que el atributo de bucle queda demostrado solo de ese lado. **Resolved**: the Rust render now writes the attribute through `boolean_attr` under the plain key `loop`, so it lands as `loop=""` when true and is omitted when false — the same presence form as Vue; pinned by `audio_boolean_attributes_use_the_presence_form`.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `title` | `String` | `""` | — |
| `artist` | `String` | `""` | — |
| `cover` | `String` | `""` | — |
| `autoplay` | `Boolean` | `false` | — |
| `controls` | `Boolean` | `true` | — |
| `loop_` | `Boolean` | `false` | — |
| `muted` | `Boolean` | `false` | — |
| `size` | `String as unknown as PropType<HkAudioPlayerSize>` | `"medium"` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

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

- La imagen de portada toma su texto alt de `title`, con una caída al texto de portada genérico (`hikari::audioPlayer.coverAlt` en la mitad Vue, el literal en inglés en la mitad Rust). Las portadas decorativas se anuncian pues como el nombre de la pista — no pases `cover` cuando la imagen es pura decoración, o acepta el nombre duplicado.

## Componentes relacionados

- [Reproductor de vídeo](./video-player.md) — la mitad de vídeo del mismo par de medios, construido de la misma manera.

- [Canvas](./canvas.md) — el otro envoltorio alrededor de un único elemento nativo, reflejado en ambas mitades (`HkCanvas` / `Canvas`).
