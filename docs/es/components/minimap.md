---
title: Minimapa
icon: map
component:
  layer: layer3
  group: media-viewer
  order: 632
  vue: HkMinimap
  rust: Minimap
  parent: image-viewer
---

# Minimap Minimapa

- En [ImageViewer](./image-viewer.md) es el navegador bajo el lienzo durante toda la sesión, `collapsible` para que el usuario pueda ocultarlo; el visor ya no pasa a la forma solo de barra de herramientas en ajuste (dirección del usuario 2026-12-30), así que esa forma es ahora una inclusión voluntaria y explícita del host.
- Móntelo por sí solo sobre cualquier superficie con el mismo modelo de cámara —un lienzo, una escena 3D, un tablero— alimentando `zoom` / `panX` / `panY` y manejando `zoomTo` / `reset` / `panDelta`.
- Sin `imageSrc`, sin cajas y sin `toolbarOnly` no renderiza nada en absoluto; un mapa que no tiene nada que decir no se dibuja.

## Importación

```tsx
import { HkMinimap, type MinimapBox, type MinimapRect } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Minimap, MinimapBox, MinimapRect, MinimapPoint
use hikari_components::prelude::*; // MinimapProps, MinimapZoomRequest, rsx!, VNode
```

La forma en Rust es una función simple, `Minimap(MinimapProps { … })`. En Vue el tipo de caja es `{ id, bounds: { x, y, w, h }, color }`; en Rust la misma forma es `MinimapBox { id, bounds: MinimapRect, … }`, y el punto focal es `Option<MinimapPoint>`. Tanto `content_bounds` como la gobernanza del zoom llevan valores predeterminados, así que un bloque de componente vacío renderiza una barra de herramientas utilizable.

## El mapa, las cajas y el rectángulo de la ventana

El mapa dibujado es un viewBox fijo de 200×110. El rectángulo del mundo que muestra es el contenido inflado por un sobrepaneo de `max(content * 0.5, viewport * 0.3)` en cada eje, ajustado con `min(sx, sy)` y centrado en el eje más corto: ese sobrepaneo es lo que permite al rectángulo de la ventana viajar más allá del borde del contenido sin salirse del mapa. `overpan` es esa inflación como fracción de la extensión del contenido: `0.5` por defecto, y `0` muestra el contenido solo, que es lo que quiere un navegador de imágenes (su rectángulo de la ventana no puede salir de la imagen, así que la imagen llena la tarjeta en lugar de un cuarto de ella); el mínimo ligado a la ventana escala con la fracción — el 60% de la ventana por `overpan`, el 30% con el valor por defecto. Cada caja es un rectángulo redondeado en su propio color al 28% de opacidad; el punto focal es un pequeño círculo relleno con sombra; la ventana es un rectángulo discontinuo, sin relleno, al 85% de opacidad, derivado de la cámara (`left = -panX / zoom`, y después proyectado).

```hikari tsx
import { HkMinimap } from "@celestia-island/hikari";

export default () => (
  <HkMinimap
    boxes={[{ id: "floor", bounds: { x: 0, y: 0, w: 400, h: 300 }, color: "#4f7cff" }]}
    hubPos={{ x: 120, y: 120 }}
    zoom={2}
    panX={-100}
    panY={-60}
    viewportWidth={800}
    viewportHeight={600}
    contentBounds={{ x: 0, y: 0, w: 1200, h: 800 }}
    zoomPercent={200}
    showReset
    collapsible
  />
);
```

```hikari rust
rsx! {
    Minimap {
        boxes: vec![MinimapBox {
            id: "floor".to_string(),
            bounds: MinimapRect { x: 0.0, y: 0.0, w: 400.0, h: 300.0 },
            color: "#4f7cff".to_string(),
        }],
        hub_pos: Some(MinimapPoint { x: 120.0, y: 120.0 }),
        zoom: 2.0,
        pan_x: -100.0,
        pan_y: -60.0,
        viewport_width: 800.0,
        viewport_height: 600.0,
        content_bounds: MinimapRect { x: 0.0, y: 0.0, w: 1200.0, h: 800.0 },
        zoom_percent: 200.0,
        show_reset: true,
    }
}
```

`[D]` El mapa de Rust es una única cadena de marcado de confianza renderizada mediante `dangerous_inner_html` sobre un host `display: contents`, porque la pila del host crea elementos en el espacio de nombres HTML y un hijo `svg { … }` de `rsx!` nunca se pintaría. Toda cadena de consumidor que entra en ese marcado (`color`, `imageSrc`) se escapa como atributo, y los números los formatea el mismo ayudante que mantiene `100` en lugar del `100.0` de Rust en la etiqueta de porcentaje.

## Un fondo de imagen, y la forma solo de barra de herramientas

`imageSrc` convierte el mapa en un navegador de imagen: la imagen llena su `imageBounds` (recurriendo a `contentBounds`) y las cajas se dibujan sobre ella. Esa es la forma que usa el visor, y también por lo que el mapa se renderiza aunque no haya cajas en cuanto se define un `imageSrc`: la imagen misma es contenido.

`toolbarOnly` descarta el mapa y conserva la barra de zoom. Existe para una única situación: un host cuyo rectángulo de ventana no informa nada en reposo pero que aun así debe al usuario controles de zoom. El visor antes optaba por ella en el zoom de ajuste; desde el 2026-12-30 mantiene en su lugar la tarjeta entera residente y `collapsible`, así que la forma es una elección explícita del host.

```hikari tsx
import { HkMinimap } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "24px", width: "520px" }}>
    <HkMinimap
      imageSrc="https://example.com/floor-plan.png"
      imageBounds={{ x: 0, y: 0, w: 1920, h: 1080 }}
      zoom={1.5}
      panX={-200}
      panY={-120}
      viewportWidth={520}
      viewportHeight={360}
      contentBounds={{ x: 0, y: 0, w: 1920, h: 1080 }}
      zoomPercent={150}
      minZoomPercent={30}
      maxZoomPercent={800}
      showReset
    />
    <HkMinimap toolbarOnly zoomPercent={100} minZoomPercent={30} maxZoomPercent={800} showReset />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:520px",
        Minimap {
            image_src: Some("https://example.com/floor-plan.png".to_string()),
            image_bounds: Some(MinimapRect { x: 0.0, y: 0.0, w: 1920.0, h: 1080.0 }),
            zoom: 1.5,
            pan_x: -200.0,
            pan_y: -120.0,
            viewport_width: 520.0,
            viewport_height: 360.0,
            content_bounds: MinimapRect { x: 0.0, y: 0.0, w: 1920.0, h: 1080.0 },
            zoom_percent: 150.0,
            min_zoom_percent: 30.0,
            max_zoom_percent: 800.0,
            show_reset: true,
        }
        Minimap {
            toolbar_only: true,
            zoom_percent: 100.0,
            min_zoom_percent: 30.0,
            max_zoom_percent: 800.0,
            show_reset: true,
        }
    }
}
```

La gobernanza de arriba es una cámara de 30%–800%, que es lo que necesita un visor con un `MAX_ZOOM` de 8 y una escala de ajuste pequeña: el rango predeterminado es una cámara de 50%–200% con pasos del 5%, y un host con un rango nativo más amplio anula los tres.

## La barra de zoom y su deslizador

La barra se reparte en tres asientos: el botón de restablecer (cuando su prop lo permite) al inicio en línea, el par ± de zoom flanqueando la etiqueta de porcentaje centrada como un solo grupo, y el botón de plegar (cuando su prop lo permite) al final en línea. `zoomStepPercent` da el paso a los botones, fijado en `[minZoomPercent, maxZoomPercent]`; un botón se deshabilita en su extremo del rango mediante `canZoomIn` / `canZoomOut`, que el host calcula cuando su suelo de cámara es dinámico.

La etiqueta es un botón que abre un deslizador emergente desde la barra. `zoomTo` lleva un `source`: `"step"` para los botones ±, una petición **relativa** de un peldaño que el consumidor puede aplicar direccionalmente, y `"slider"` para el emergente, un objetivo **absoluto** al que el consumidor debe aterrizar sin pasarse nunca. El deslizador mismo está acotado solo por mín/máx: los extremos que condicionan los botones deliberadamente no lo condicionan, así que un host con un suelo dinámico fija dentro de su propio manejador `zoomTo`.

```hikari tsx
import { HkMinimap } from "@celestia-island/hikari";
import { ref } from "vue";

const zoom = ref(100);
const log = ref("—");

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "320px" }}>
    <HkMinimap
      toolbarOnly
      zoomPercent={zoom.value}
      zoomStepPercent={10}
      minZoomPercent={50}
      maxZoomPercent={200}
      showReset
      onZoomTo={(percent: number, source?: "slider" | "step") => {
        zoom.value = percent;
        log.value = `${source ?? "slider"} → ${percent}%`;
      }}
      onReset={() => { zoom.value = 100; log.value = "reset"; }}
    />
    <p style={{ margin: 0, fontSize: "13px" }}>{log.value}</p>
  </div>
);
```

```hikari rust
rsx! {
    Minimap {
        toolbar_only: true,
        zoom_percent: 110.0,
        zoom_step_percent: 10.0,
        min_zoom_percent: 50.0,
        max_zoom_percent: 200.0,
        show_reset: true,
        on_zoom_to: Some(event_handler(move |request: MinimapZoomRequest| {
            let _ = (request.percent, request.source);
        })),
        on_reset: Some(event_handler(move |_event: MouseEvent| {})),
        on_collapsed_change: Some(event_handler(move |_collapsed: bool| {})),
    }
}
```

`[D]` Vue emite `zoomTo(percent, source)`; el espejo pliega los dos en un único `MinimapZoomRequest { percent, source }`, un `MinimapZoomSource::{Step, Slider}`. El emergente del deslizador está **controlado** en Rust (`slider_open` + `on_slider_open_change`), porque el crate no tiene una costura de escucha a nivel de documento: Vue instala escuchas `pointerdown` / `keydown` en fase de captura sobre `document` mientras el emergente está abierto, las etiquetas lo alternan, y un arrastre real del mapa lo descarta; el espejo conserva la alternancia y el descarte por arrastre pero deja Escape y el clic exterior al host.

El plegado también está controlado en el lado de Rust: el `collapsed` de Vue es `undefined` para la forma no controlada (el componente posee la marca), mientras el espejo toma `collapsed` como prop e informa de la intención en `on_collapsed_change`. El plegado también descarta el emergente, como en Vue.

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:320px",
        Minimap {
            boxes: vec![MinimapBox {
                id: "layer".to_string(),
                bounds: MinimapRect { x: 0.0, y: 0.0, w: 400.0, h: 300.0 },
                color: "#4f7cff".to_string(),
            }],
            collapsible: true,
            slider_open: true,
            zoom_percent: 125.0,
            min_zoom_percent: 50.0,
            max_zoom_percent: 200.0,
        }
        Minimap { collapsible: true, collapsed: true }
    }
}
```

El segundo mapa de arriba es el recurso plegado: un pequeño botón semitransparente de icono de mapa que se sienta donde se sentaba la tarjeta, y cuya pulsación informa de `false` en `on_collapsed_change` para que el host pueda expandirlo otra vez.

**Límite de instantánea.** Un fence de Rust renderiza el cromo fijo del estado que se le dio —el mapa, la barra y el emergente cuando `slider_open` está definido— y ningún manejador corre, así que una instantánea nunca muestra un arrastre en curso ni un emergente que el host abrió en respuesta a una pulsación.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `boxes` | `Array as PropType<MinimapBox[]>` | `() => []` | — |
| `hubPos` | <code>Object as PropType&lt;{ x: number; y: number } &#124; null&gt;</code> | `null` | — |
| `imageSrc` | `String` | `undefined` | — |
| `imageBounds` | <code>Object as PropType&lt;MinimapRect &#124; undefined&gt;</code> | `undefined` | — |
| `zoom` | `Number` | `1` | — |
| `panX` | `Number` | `0` | — |
| `panY` | `Number` | `0` | — |
| `viewportWidth` | `Number` | `800` | — |
| `viewportHeight` | `Number` | `600` | — |
| `contentBounds` | `Object as PropType<MinimapRect>` | `() => ({ x: 0, y: 0, w: 1200, h: 800 })` | — |
| `overpan` | `Number` | `0.5` | — |
| `zoomPercent` | `Number` | `100` | — |
| `canZoomIn` | `Boolean` | `true` | — |
| `canZoomOut` | `Boolean` | `true` | — |
| `zoomStepPercent` | `Number` | `5` | — |
| `minZoomPercent` | `Number` | `50` | — |
| `maxZoomPercent` | `Number` | `200` | — |
| `showReset` | `Boolean` | `false` | — |
| `toolbarOnly` | `Boolean` | `false` | — |
| `collapsible` | `Boolean` | `false` | — |
| `collapsed` | `Boolean` | `undefined` | — |
| `onZoomTo` | <code>Function as PropType&lt;(percent: number, source?: "slider" &#124; "step") =&gt; void&gt;</code> | `undefined` | — |
| `onReset` | `Function as PropType<() => void>` | `undefined` | — |
| `onPanDelta` | `Function as PropType<(dx: number, dy: number) => void>` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:collapsed` | `boolean` |
| `zoomTo` | <code>number, "slider" &#124; "step"</code> |
| `reset` | — |
| `panDelta` | `number, number` |

### Rust

**Propiedades** — `Minimap`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `boxes` | `Vec<MinimapBox>` | `[]` | The content blocks to draw (Vue: `boxes`, default `[]`). |
| `hub_pos` | `Option<MinimapPoint>` | `None` | The hub marker (Vue: `hubPos`, default `null`). |
| `image_src` | `Option<String>` | `None` | Optional background image source (Vue: `imageSrc`); when set the map renders even with no boxes (image-navigator form). |
| `image_bounds` | `Option<MinimapRect>` | `None` | The background image's world rect (Vue: `imageBounds`, falling back to `MinimapProps::content_bounds` like `imageBounds ?? contentBounds`). |
| `zoom` | `f64` | `1.0` | The main surface's camera scale (`translate(panX, panY) scale(zoom)`). |
| `pan_x` | `f64` | `0.0` | The main surface's camera pan, inline axis. |
| `pan_y` | `f64` | `0.0` | The main surface's camera pan, block axis. |
| `viewport_width` | `f64` | `800.0` | The viewport's width in px (Vue measures it; the host passes it). |
| `viewport_height` | `f64` | `600.0` | The viewport's height in px. |
| `content_bounds` | `MinimapRect` | `MINIMAP_DEFAULT_CONTENT_BOUNDS (MinimapRect { x: 0.0, y: 0.0, w: 1200.0, h: 800.0, })` | The pannable content's world rect (Vue: `contentBounds`). |
| `overpan` | `f64` | `MINIMAP_DEFAULT_OVERPAN (MINIMAP_OVERPAN_CONTENT_RATIO)` | Overpan around the content on every side, as a fraction of the content's extent (Vue: `overpan`, default 0.5 — half the content again on each side, floored at 60% of the viewport's extent times the same fraction, i.e. 30% at the default). |
| `zoom_percent` | `f64` | `MINIMAP_DEFAULT_ZOOM_PERCENT (100.0)` | The zoom bar's current percent (Vue: `zoomPercent`). |
| `can_zoom_in` | `bool` | `true` | Extra zoom-in allowance (Vue: `canZoomIn`). |
| `can_zoom_out` | `bool` | `true` | Extra zoom-out allowance (Vue: `canZoomOut`). |
| `zoom_step_percent` | `f64` | `MINIMAP_ZOOM_STEP_PERCENT (5.0)` | The zoom bar's fixed step (Vue: `zoomStepPercent`). |
| `min_zoom_percent` | `f64` | `MINIMAP_MIN_ZOOM_PERCENT (50.0)` | The zoom bar's floor (Vue: `minZoomPercent`). |
| `max_zoom_percent` | `f64` | `MINIMAP_MAX_ZOOM_PERCENT (200.0)` | The zoom bar's ceiling (Vue: `maxZoomPercent`). |
| `show_reset` | `bool` | `false` | Render the reset button (Vue: `showReset`). |
| `toolbar_only` | `bool` | `false` | Render the zoom bar alone, with no overview map (Vue: `toolbarOnly`). |
| `collapsible` | `bool` | `false` | Render the minimize button (Vue: `collapsible`). |
| `collapsed` | `bool` | `false` | The collapsed state (Vue: `collapsed`; controlled here, see the header) — the card folds into the semi-transparent map-icon button. |
| `slider_open` | `bool` | `false` | Whether the slider pop is open (Vue's internal `sliderOpen`; controlled here, see the header). |
| `on_zoom_to` | `Option<EventHandler<MinimapZoomRequest>>` | `None` | Zoom request — a clamped percent plus the gesture source (Vue: `zoomTo`). |
| `on_reset` | `Option<EventHandler<MouseEvent>>` | `None` | Reset intent (Vue: `reset`). |
| `on_pan_delta` | `Option<EventHandler<(f64, f64)>>` | `None` | Pan request in world px (Vue: `panDelta`). |
| `on_collapsed_change` | `Option<EventHandler<bool>>` | `None` | Collapse intent (Vue: `update:collapsed`). |
| `on_slider_open_change` | `Option<EventHandler<bool>>` | `None` | Slider-pop open/close intent (Vue's local `sliderOpen` writes). |

<!-- api:end -->

## Accesibilidad

- La barra de zoom es una fila de elementos `<button>` nativos, cada uno nombrado por un `aria-label` localizado («Zoom out», «Zoom in», «Reset view», «Hide minimap»); los glifos son decoración `aria-hidden`.
- La etiqueta de porcentaje es un botón con `aria-haspopup="dialog"` y `aria-expanded`, así que un lector de pantalla sabe que abre algo y si ese algo está abierto. El deslizador del emergente es un deslizador normal con el nivel de zoom como valor.
- Un botón de paso se deshabilita en su extremo del rango (`disabled` nativo), así que sale del orden de tabulación mientras el estado se mantiene; el botón de restablecer está ausente en lugar de deshabilitado cuando no se ofrece, que es la forma honesta de «no hay nada que restablecer».
- El mapa mismo es decoración: el `svg` no lleva rol, ni título, ni alternativa textual, y las formas de dentro no son alcanzables. El estado real de la cámara es el porcentaje de la etiqueta, que es el único número que un usuario de lector de pantalla oye.
- El recurso plegado es un único botón llamado «Show minimap» cuyo contenido visible es un glifo de mapa, `aria-hidden`: así que la etiqueta es todo el nombre y el glifo no puede leerse como texto.
- Las dos vías de puntero son solo de ratón en el espejo de Rust: la tarjeta enlaza `mousedown` / `mousemove` / `mouseup`, así que el táctil no produce ningún arrastre, y un arrastre que sale de la tarjeta deja de emitir hasta que el puntero vuelve (el `mouseup` propio de la tarjeta y la guarda `buttons == 0` lo terminan igualmente). Los botones de zoom son la vía alcanzable con teclado en ambos lados, y el desplazamiento se queda en la superficie del host.

## Componentes relacionados

- [ImageViewer](./image-viewer.md) — el visor que este mapa navega, y el modelo de cámara que ambos asumen.
