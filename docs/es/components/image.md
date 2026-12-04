---
title: Image Imagen
icon: image-upscale
component:
  layer: layer1
  group: typography
  order: 100
  rust: Image
---

# Image Imagen

`Image` es el átomo de imagen exclusivo de Rust: un `<img>` dimensionado por `fit` y por un par de ancho y alto, envuelto en una caja posicionada relativamente que lleva el marcador de carga hasta que llega el propio evento de carga de la imagen. Es la imagen simple, no un visor: sin zoom, sin lightbox, sin cámara.

Esta página documenta una **superficie de migración heredada**. `Image` es uno de los componentes que se asentaron en el crate de Rust antes de que existieran las páginas de componentes, y el sistema de diseño no tiene una réplica en Vue para él: `packages/vue/src` no incluye ningún `HkImage`, así que nada en el barrel de Vue exporta uno y el espejo de hoja de estilos compartida que describen las demás páginas no tiene contraparte aquí. El componente está documentado para que un host de Rust pueda seguir usándolo y para que el reemplazo definitivo tenga un contrato explícito del que migrar; trate su forma como congelada, no como el patrón de la casa para nuevas imágenes.

- El reemplazo más cercano es un elemento `<img>` nativo: `img { src: "…", alt: "…", style: "width:120px;height:80px;object-fit:cover" }` es todo lo que este componente dibuja una vez dado un tamaño.
- El marcador de posición es lo único que el elemento no le da: la caja con brillo y el bloque de icono son propios de este componente y se montan siempre que la imagen no haya informado de una carga, lo que, como una instantánea nunca dispara `load`, es el aspecto de un `Image` renderizado por el servidor hasta que el navegador lo hidrata.
- Una imagen que necesite un lightbox, un reintento de fallo o una leyenda es otro trabajo, y este átomo no incluye ninguno de ellos.

## Importación

```rust
use hikari_components::*;          // Image, ImageFit, ImagePlaceholder
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

`Image` es una función simple, `Image(ImageProps { … })`; dentro de `rsx!` la forma de elemento es `Image { … }`. **Tanto `src` como `alt` son obligatorias**: ninguna tiene valor predeterminado, y el `#[props(default = …)]` sobre `alt` es inerte en este kernel, así que la estructura de props generada los guarda como `Option<String>` y el componente desenvuelve cada uno. Pase `src: Some("…".to_string())` y `alt: "…".to_string()`, exactamente esas dos formas, o el primer renderizado entra en pánico con «`src` is required but was not provided». Un literal de cadena pelado (`src: "x"`) es un error de compilación, no un valor predeterminado en tiempo de ejecución.

## Ajuste y tamaño

`fit` vale `Cover` por defecto y se escribe directamente en `object-fit`, así que las cinco variantes del enum son las cinco palabras clave de CSS (`contain`, `cover`, `fill`, `none`, `scale-down`); `width`, `height` y `max_width` son números de píxeles convertidos en el estilo en línea, y la caja refleja `width`/`height` para que el marcador de posición cubra la misma área que la imagen. `responsive` los sustituye por `width: 100%` y `height: auto`.

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:flex-start",
        Image {
            src: Some("https://example.com/photos/harbour.png".to_string()),
            alt: "A harbour at dusk".to_string(),
            width: Some(120),
            height: Some(80),
        }
        Image {
            src: Some("https://example.com/photos/ridge.png".to_string()),
            alt: "A ridge line".to_string(),
            width: Some(120),
            height: Some(80),
            fit: ImageFit::Contain,
        }
    }
}
```

## El marcador de carga

`placeholder` elige qué se dibuja sobre la imagen mientras no está cargada: `Skeleton` (el valor predeterminado, una caja con brillo), `Icon` (un bloque de superficie con un glifo de imagen de 48px) o `None`. `show_loading` condiciona los dos dibujados: con `show_loading: false` no hay ningún marcador de posición, diga lo que diga `placeholder`. El marcador de posición sigue montado tras un *error* de carga, así que una URL rota muestra el brillo en lugar de un glifo de imagen rota.

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:flex-start",
        Image {
            src: Some("https://example.com/photos/skeleton.png".to_string()),
            alt: "Shimmer placeholder".to_string(),
            width: Some(120),
            height: Some(80),
        }
        Image {
            src: Some("https://example.com/photos/icon.png".to_string()),
            alt: "Icon placeholder".to_string(),
            width: Some(120),
            height: Some(80),
            placeholder: ImagePlaceholder::Icon,
        }
        Image {
            src: Some("https://example.com/photos/plain.png".to_string()),
            alt: "No placeholder".to_string(),
            width: Some(120),
            height: Some(80),
            placeholder: ImagePlaceholder::None,
        }
    }
}
```

## Responsive y la vía de escape

`responsive` fija `width: 100%; height: auto` tanto en la caja como en la imagen, que es la forma de hacer que una imagen llene su columna; `max_width` se sigue aplicando, así que el par junto es una imagen fluida y limitada. `class` se añade después de `hk-image` y no tiene otro efecto: la clase de la caja es fija.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Image {
            src: Some("https://example.com/photos/wide.png".to_string()),
            alt: "A wide picture".to_string(),
            max_width: Some(320),
            responsive: true,
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propiedades** — `Image`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `src` | `String` | — | — |
| `alt` | `String` | `"Image".to_string()` | — |
| `fit` | `ImageFit` | `ImageFit::Cover` | — |
| `width` | `Option<u32>` | `None` | — |
| `height` | `Option<u32>` | `None` | — |
| `max_width` | `Option<u32>` | `None` | — |
| `responsive` | `bool` | `false` | — |
| `placeholder` | `ImagePlaceholder` | `ImagePlaceholder::Skeleton` | — |
| `show_loading` | `bool` | `true` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accesibilidad

- `alt` es obligatorio, que es la buena mitad del contrato; a qué se *define* es decisión de quien llama. Un `alt` vacío marca la imagen como decorativa, y el componente no tiene forma de avisar a un autor de que el atributo no transporta significado.
- El marcador de posición no se oculta a la tecnología de asistencia: el bloque de icono dibuja un glifo sin etiqueta, y el brillo es una caja vacía, así que un lector se los encuentra como contenido desconocido mientras la imagen carga. Pase `show_loading: false` donde eso importe.
- Una fuente ausente o rota conserva el marcador de posición en lugar de anunciar un error: nada dice a un lector que la imagen nunca llegará.
- Nada del bloque es interactivo ni enfocable, así que no añade ninguna parada al orden de tabulación; una imagen clicable es el envoltorio del host.
- La imagen se renderiza al `width` y `height` que digan, sin atributo `loading`: una página larga de imágenes las descarga todas de una vez, y el bloque reserva su caja para que el diseño no salte cuando lleguen.

## Componentes relacionados

- [Typography](./typography.md) — el átomo de texto, para la leyenda que una imagen necesita a su lado.
- [Link](./link.md) — el átomo de ancla, cuando una imagen es el objetivo de un enlace en el que el host la envuelve.
- [HkQuote](./quote.md) — el bloque de prosa citada, cuando una imagen no puede cargar y el host dice por qué.
