---
title: Visor de imagen
icon: scan-eye
component:
  layer: layer3
  group: media-viewer
  order: 630
  vue: HkImageViewer
  rust: ImageViewer
---

# ImageViewer Visor de imagen

- el cromo de visión general y zoom es [Minimap](./minimap.md), montado bajo el lienzo en cuanto la imagen ha cargado — con mapa de visión general mientras la vista está en ajuste, un botón de ocultar en la barra de zoom y la tarjeta plegada reducida a un pequeño botón de mapa;
- el modelo de cámara en sí (ajuste, suelo de zoom, fijado del desplazamiento, cursor) es el contrato que comparten ambos lados, y el espejo de Rust lo exporta como funciones puras;
- [HkImageLightbox](./image-lightbox.md) aloja este visor para el caso de ventana completa, y [HkImagePreview](./image-preview.md) es el mosaico que abre uno.

- Recurra a él cuando importen los píxeles y el contenedor sea más pequeño que la imagen: una captura, un escaneo, un diagrama, una foto que haya que inspeccionar.
- Para una imagen que simplemente forma parte de la disposición, un `<img>` es el elemento correcto; el visor se gana el sitio con el zoom y el desplazamiento.
- Arrancar un visor cuesta el casco: mediciones, gestos, un minimapa. Una cuadrícula de miniaturas no debería montar uno por celda.

## Importación

```tsx
import { HkImageViewer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ImageViewer, image_viewer_fit_scale, image_viewer_center_pan
use hikari_components::prelude::*; // ImageViewerProps, rsx!, VNode
```

Vue requiere `src`; `alt` vale `""` por defecto. La forma en Rust es una función simple, `ImageViewer(ImageViewerProps { … })` y, a diferencia de la mayoría de espejos, toma toda la cámara como props, porque no posee estado.

## La cámara: ajuste, zoom y desplazamiento

`fit = min(1, cw / iw, ch / ih)` —nunca un aumento— es a la vez el zoom de reposo y el suelo de zoom; `MAX_ZOOM` (8) es el techo. El desplazamiento se fija de modo que una imagen dibujada más grande que la ventana nunca pueda exponer un hueco (puede moverse entre `viewport - drawn` y `0`), mientras una que cabe se centra. El estado de reposo es ese ajuste centrado, y la colocación inicial de ajuste y centrado nunca anima: el deslizamiento de la transformación se queda desarmado hasta que se ha confirmado cada colocación impulsada por la carga.

Los gestos propios de Vue: la rueda hace zoom sobre el cursor, un doble clic salta entre el ajuste y `min(MAX_ZOOM, fit * 3)`, arrastrar desplaza, y un pellizco táctil de dos dedos hace zoom sobre el punto medio. Todos ellos escriben los mismos tres números de cámara.

```hikari tsx
import { HkImageViewer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "520px" };

export default () => (
  <div style={column}>
    <div style={{ width: "520px", height: "320px" }}>
      <HkImageViewer src="https://example.com/screenshot.png" alt="Build dashboard" />
    </div>
    <div style={{ width: "260px", height: "160px" }}>
      <HkImageViewer src="https://example.com/scan.png" alt="Scanned page" />
    </div>
  </div>
);
```

```hikari rust
let fit = image_viewer_fit_scale(1600.0, 900.0, 520.0, 320.0, 0);
rsx! {
    div { style: "display:grid;gap:24px;width:520px",
        ImageViewer {
            src: "https://example.com/screenshot.png".to_string(),
            alt: "Build dashboard".to_string(),
            content_width: 1600.0,
            content_height: 900.0,
            viewport_width: 520.0,
            viewport_height: 320.0,
            loading: false,
            style: "width:520px;height:320px".to_string(),
        }
        ImageViewer {
            src: "https://example.com/scan.png".to_string(),
            alt: "Scanned page".to_string(),
            content_width: 1600.0,
            content_height: 900.0,
            viewport_width: 260.0,
            viewport_height: 160.0,
            loading: false,
            style: "width:260px;height:160px".to_string(),
        }
    }
}
```

`[D]` El espejo toma la cámara como props porque no posee estado: `scale` es un `Option<f64>` donde `None` (el predeterminado) significa «la cámara en reposo de Vue» (la escala de ajuste) y `Some(zoom)` es una petición explícita, fijada a `[fit, 8]` en tiempo de renderizado. `loading` es el `loaded` de Vue **invertido**, porque una prop de Rust no puede valer `true` por defecto sin mentir sobre el primer renderizado: `loading: true` (el predeterminado) es el estado inicial de Vue. Las cajas de ventana y de contenido también son props: Vue mide `clientWidth` y `naturalWidth`, que un componente no puede hacer en ese host, y un cero en cualquiera de los dos lados significa tamaño desconocido.

## Cargar, cursores y rotación

El `<img>` se monta de inmediato y lleva `.is-loading` hasta que se dispara su propio `load`; mientras tanto hay un indicador encima. El cursor en línea de la región de imagen se deriva, no se estiliza a mano: `zoom-in` en ajuste, `grab` una vez ampliado, `grabbing` mientras se arrastra. El texto `alt` se reenvía tal cual, así que un visor sobre una galería da a cada fotograma su propia descripción.

```hikari tsx
import { HkImageViewer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "400px", height: "300px" };

export default () => (
  <div style={frame}>
    <HkImageViewer src="https://example.com/diagram.svg" alt="Deployment topology" />
  </div>
);
```

```hikari rust
let fit = image_viewer_fit_scale(2400.0, 1200.0, 400.0, 300.0, 0);
let zoomed = image_viewer_clamp_scale(fit * 2.0, fit);
let (pan_x, pan_y) = image_viewer_clamp_pan(
    2400.0 * zoomed,
    1200.0 * zoomed,
    400.0,
    300.0,
    0.0,
    0.0,
);
rsx! {
    ImageViewer {
        src: "https://example.com/diagram.svg".to_string(),
        alt: "Deployment topology".to_string(),
        content_width: 2400.0,
        content_height: 1200.0,
        viewport_width: 400.0,
        viewport_height: 300.0,
        scale: Some(zoomed),
        offset_x: pan_x,
        offset_y: pan_y,
        loading: false,
        style: "width:400px;height:300px".to_string(),
    }
}
```

El par de Rust calcula la cámara como lo harían `setZoom` + `clampPan`, así que el fotograma muestra una vista a 2× anclada en la esquina ya fijada en lugar de un desplazamiento arbitrario. `rotation_turns` es una extensión del lado de Rust: `0` (el predeterminado) produce la cadena de transformación de Vue byte a byte, y un cuarto de vuelta distinto de cero gira la imagen dibujada **y** la caja de ajuste y desplazamiento con ella, que es lo que necesita una foto con etiqueta EXIF o un cambio de orientación. Vue no tiene prop de rotación.

## Controles del host y el minimapa

En Vue el visor renderiza [Minimap](./minimap.md) bajo el lienzo en cuanto la imagen ha cargado y le pasa la cámara y los límites del contenido. La tarjeta permanece entera durante toda la sesión — con el mapa de visión general también en ajuste, donde el rectángulo de ventana discontinuo simplemente cubre la miniatura entera (dirección del usuario 2026-12-30, que sustituye a la anterior forma solo de barra de herramientas en ajuste: el usuario quería el navegador residente, no plegado por defecto) — y es `collapsible`: el asiento al final en línea de la barra de zoom la oculta, y el estado plegado es el pequeño botón de mapa que la devuelve. El visor entrega al minimapa `overpan={0}`: un navegador de imágenes nunca necesita espacio más allá de la imagen — el pan está limitado a ella, así que el rectángulo de la ventana no puede salir de ella — y sin el sobrepaneo histórico de medio contenido la miniatura llena la tarjeta de 200×110 en lugar de un cuarto de ella.

El espejo de Rust no compone el minimapa él mismo (ese cableado es de Vue, y lee el contenedor con mediciones en vivo que un componente sin estado no puede tomar), así que expone en su lugar un slot `controls`: el host monta ahí el navegador que quiera. La matemática de cámara que el host necesita se exporta —`image_viewer_wheel_scale`, `image_viewer_anchor_pan`, `image_viewer_double_click_target`, `image_viewer_transform`— para que un host pueda implementar los gestos y devolver números.

```hikari tsx
import { HkImageViewer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px", height: "360px" };

export default () => (
  <div style={frame}>
    <HkImageViewer src="https://example.com/blueprint.png" alt="Floor plan" />
  </div>
);
```

```hikari rust
rsx! {
    ImageViewer {
        src: "https://example.com/blueprint.png".to_string(),
        alt: "Floor plan".to_string(),
        content_width: 1920.0,
        content_height: 1080.0,
        viewport_width: 520.0,
        viewport_height: 360.0,
        loading: false,
        style: "width:520px;height:360px".to_string(),
        controls: Some(rsx! {
            Minimap {
                zoom_percent: 100.0,
                toolbar_only: true,
                show_reset: true,
            }
        }),
    }
}
```

El par de Rust monta el espejo de **[Minimap](./minimap.md)** en el slot `controls` —el único navegador que sí tiene gemelo en Rust—, que es exactamente lo que haría un host para reproducir la composición de Vue. `[D]` El manejo de puntero difiere en un punto que conviene conocer: el espejo vincula la cadena real `pointerdown` / `pointermove` / `pointerup` / `pointercancel` y reenvía el evento tipado, pero una suelta **fuera** del lienzo no tiene `pointerup` ahí (no hay captura del lado del componente), así que se recupera del primer `pointermove` que informe `buttons == 0`, y solo mientras el host mantenga `dragging: true`, que es el contrato que hace posible esa recuperación.

**Límite de instantánea.** Un fence de Rust renderiza la cámara fija que se le ha dado: el `<img>` está presente con su transformación y su cursor, el indicador falta cuando `loading: false`, y ningún manejador de gesto corre nunca en la instantánea.

## Capa: dibujar en el espacio de la imagen

El slot `overlay` es donde un anfitrión dibuja **en los píxeles de la propia imagen**—— asas de selección, trazos, marcadores—— sin re-implementar la cámara. Su envoltorio cabalga sobre la misma transformación que cabalga el `<img>` (una cadena calculada: mismo pan, mismo zoom, mismo deslizamiento armado), de modo que todo lo que el slot dibuja sigue a los píxeles que anota a través de cada gesto. El slot recibe `{ width, height, zoom }`: el tamaño natural es el marco de coordenadas y `zoom` es la escala de la cámara—— dimensionar el cromo a `1 / zoom` mantiene asas y trazos constantes en pantalla.

```hikari tsx
import { HkImageViewer, type HkImageViewerOverlaySlotProps } from "@celestia-island/hikari";

// A frame drawn around a region of interest, in image pixels.
export default () => (
  <HkImageViewer src="https://example.com/scan.png" alt="Scanned page">
    {{ overlay: ({ width, height }: HkImageViewerOverlaySlotProps) => (
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%" style="display: block">
        <rect x={120} y={80} width={300} height={200} fill="none" stroke="#e11d48" stroke-width={4} />
      </svg>
    ) }}
  </HkImageViewer>
);
```

Contrato de puntero: el envoltorio es **transparente al puntero**. Un puntero sobre una región sin dibujar alcanza la imagen y se desplaza exactamente como antes; el contenido del slot opta con `pointer-events: auto`, y un puntero que aterriza sobre contenido optado **nunca desplaza el visor ni es capturado por él** (a menos que el contenido devuelva la región — véase abajo)—— ese gesto pertenece al consumidor—— mientras el zoom con la rueda, el zoom por doble clic y el pellizco a dos dedos siguen funcionando desde cualquier parte (un consumidor en pleno trazo ve el segundo `pointerdown` y puede cancelar su trazo). La capa solo se monta cuando la imagen ha cargado (un marco sin dimensiones no tiene coordenadas) y cae con un cambio de `src` hasta que la nueva imagen se resuelve.

 El envoltorio rastrea los punteros optados en **fase de captura**, así que un consumidor puede detener la propagación sobre su propio contenido — un `pointerup` tragado no deja ningún dedo fantasma — y una captura que el consumidor toma y libera es suya: el visor nunca retira un puntero que no capturó. El slot se re-invoca en cada render de cámara ( cada fotograma de pan / zoom le pasa props nuevos ), así que guarda el estado de dibujo en componentes hijos o fuera del slot, nunca en el cierre del slot ; y el segundo `pointerdown` que escucha un consumidor que cancela su trazo es visible desde el contenedor del visor o por encima — y desde el propio elemento del consumidor cuando el dedo aterriza en él ; un elemento fuera del camino del evento ( contenido de slot que el dedo no alcanzó ) no puede verlo.

El contenido optado puede devolver una región **al visor**: un elemento (o un ancestro hasta el envoltorio) que lleve `data-hk-viewer-pan`. Un puntero que aterriza ahí desplaza y es capturado exactamente como si hubiera aterrizado sobre la imagen — la mano lo agarra — mientras el consumidor sigue viendo la pulsación burbujeante (puede deseleccionar con ella). El envoltorio lleva el cursor propio de la imagen (`zoom-in` en ajuste, `grab` con zoom, `grabbing` mientras desplaza), así que el contenido del slot que deja heredar el cursor se lee como la misma superficie; la herramienta `select` de [ImageAnnotator](./image-annotator.md) marca así su espacio vacío.

`[D]` La capa es solo de Vue: el espejo de Rust aún no tiene slot para ella—— la superficie `controls` del espejo es el asiento del minimapa, no una capa de dibujo.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `alt` | `String` | `""` | — |

### Rust

**Propiedades** — `ImageViewer`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `src` | `String` | `""` | Image URL (Vue: `src`, required there; Rust props must be `Default`-constructible, so an empty string is the "unset" value). |
| `alt` | `String` | `""` | Alternate text (Vue default `""`). |
| `scale` | `Option<f64>` | `None` | Camera zoom (Vue's `zoom`). |
| `offset_x` | `f64` | `0.0` | Camera pan X in container px (Vue's `panX`), clamped at render time. |
| `offset_y` | `f64` | `0.0` | Camera pan Y in container px (Vue's `panY`), clamped at render time. |
| `rotation_turns` | `u8` | `0` | Quarter turns of host-side rotation (&#91;D&#93; extension; `0` = Vue). |
| `loading` | `bool` | `true` | Vue's `!loaded`: render the spinner, fade the image in and report "not zoomed" while the load is pending. |
| `animatable` | `bool` | `false` | Vue's `.is-animatable`: arm the transform glide (see the header &#91;D&#93;). |
| `dragging` | `bool` | `false` | Vue's `dragging` flag. |
| `content_width` | `f64` | `0.0` | Natural image width in px (Vue: `naturalWidth`). |
| `content_height` | `f64` | `0.0` | Natural image height in px (Vue: `naturalHeight`). |
| `viewport_width` | `f64` | `0.0` | Container width in px (Vue: `clientWidth`). |
| `viewport_height` | `f64` | `0.0` | Container height in px (Vue: `clientHeight`). |
| `class` | `String` | `""` | Host class appended after `hk-image-viewer`. |
| `style` | `String` | `""` | Host style attribute (Vue attribute fallthrough; omitted when empty). |
| `controls` | `Option<Element>` | `None` | Host control surface (&#91;D&#93; stand-in for Vue's `HkMinimap`), rendered inside the canvas once the load has settled. |
| `on_load` | `Option<EventHandler<()>>` | `None` | The image finished loading (Vue's `load` handler) — the host flips `loading` from here. |
| `on_error` | `Option<EventHandler<()>>` | `None` | The image failed (Vue surfaces no error UI; see the header). |
| `on_wheel` | `Option<EventHandler<WheelEvent>>` | `None` | Wheel pass-through (Vue: `passive:false` + `preventDefault` + zoom). |
| `on_pointer_down` | `Option<EventHandler<PointerEvent>>` | `None` | Pointerdown pass-through (Vue: registers the pointer + captures it). |
| `on_pointer_move` | `Option<EventHandler<PointerEvent>>` | `None` | Pointermove pass-through (Vue: panned / pinch frames). |
| `on_pointer_up` | `Option<EventHandler<PointerEvent>>` | `None` | Pointerup pass-through (Vue: retires the pointer). |
| `on_pointer_cancel` | `Option<EventHandler<PointerEvent>>` | `None` | Pointercancel pass-through (Vue: retires the pointer). |
| `on_lost_pointer_capture` | `Option<EventHandler<PointerEvent>>` | `None` | Capture-loss pass-through. |
| `on_double_click` | `Option<EventHandler<MouseEvent>>` | `None` | Double-click pass-through (Vue: `setZoom` to `image_viewer_double_click_target`, anchored at the pointer). |

<!-- api:end -->

## Accesibilidad

- El `<img>` lleva `alt` tal cual, así que el contenido accesible del visor es exactamente la descripción que escribió el host: un `alt` vacío lo hace decorativo, que es la decisión correcta dentro de un lightbox que ya nombra la imagen en otro sitio.
- El lienzo no es enfocable y los gestos los impulsa el puntero: un usuario de teclado no puede desplazarlo ni hacer zoom. Los botones del minimapa ([Minimap](./minimap.md)) son la vía de zoom alcanzable con teclado, y un host que necesite desplazamiento por teclado tiene que añadir sus propios controles.
- El indicador de carga no tiene etiqueta de texto; que la imagen se anuncie todavía sin píxeles es el estado honesto, y un error tampoco se renderiza como superficie distinta: el manejador `error` informa del fallo y el host decide qué mostrar.
- El cursor derivado es solo un recurso visual (nunca pasa a ser el nombre accesible de nada), así que nada del gesto cambia lo que lee un lector de pantalla.
- El zoom se expresa visualmente y en la lectura de porcentaje del minimapa; no hay `aria-valuenow` en el lienzo mismo, así que un usuario de lector de pantalla aprende el nivel de zoom por la etiqueta del navegador, no por la imagen.

## Componentes relacionados

- [Minimap](./minimap.md) — el cromo de visión general y zoom que este visor monta bajo su lienzo, y el único camino de zoom accesible con teclado.
