---
title: Tablero 3D
icon: boxes
component:
  layer: layer3
  group: canvas-visualization
  order: 660
  vue: HkBoard3D
  rust: Board3D
---

# Board3D Tablero 3D

`HkBoard3D` es la superficie de escena 3D de la familia: un contenedor con un lienzo, una cámara de mundo con órbita / zoom / desplazamiento, chips de etiqueta HTML anclados al mundo, un minimapa estereoscópico opcional y una capa de superposición para el cromo propio de la página. Toda página de tipo escena se construye sobre él.

El tablero posee el *tacto* de la escena —política de cámara, ventanas de órbita, la matemática de ajuste y vuelo, la selección, la sincronización de tema— y la página posee el contenido. Es a [Board](./board.md) lo que una escena 3D es a un grafo de nodos 2D: la misma división de «la superficie posee la cámara, la página posee los objetos», sobre un renderizador Three.js real.

Es un **compuesto**. Sus dos hijos tienen cada uno su página:

- [Minimap3D](./minimap-3d.md) — el minimapa estereoscópico de esquina que el tablero acopla abajo a la derecha.
- [StarSystem](./star-system.md) — una escena de estrella / planeta / satélite lista para usar, construida sobre este tablero.

### Cuándo usarlo

- Recurra a él cuando el contenido sean objetos en posiciones de mundo vistos a través de una cámara móvil: una topología en 3D, una escena de operaciones, un visor de modelos.
- Un grafo de nodos 2D es [Board](./board.md); una cámara sobre DOM arbitrario es [NodeCanvas](./node-canvas.md); un lienzo a sangre simple para un renderizador que posea el host es [BlankCanvas](./blank-canvas.md).
- El crate de Rust es un destino WASI: posee toda la aritmética y la superficie (un slot de lienzo, la capa de etiquetas, el cromo controlado) pero ningún WebGL, ninguna escena y ninguna selección. La segunda sección es esa división.

El tablero lleva por sí mismo las esquinas redondeadas de la tarjeta en la página: la raíz toma el radio de `--radius-lg` del tema y recorta sus propias capas, así que el anfitrión ya no lo envuelve en un marco redondeado. Un anfitrión a sangre completa pone `--hk-surface-radius: 0` en el tablero (Vue) o en un ancestro — la forma Rust no tiene prop de estilo, así que el ajuste viaja por una clase o envoltura del anfitrión.

## Importación

```tsx
import { HkBoard3D, BOARD3D_HELPERS_LAYER, BOARD3D_MAIN_LAYER, type Board3DEngine, type Board3DObjectDef } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Board3D, Board3dLabel, Board3dCameraPose, Board3dPointerPick
use hikari_components::prelude::*; // Board3DProps, rsx!, VNode, Element, EventHandler
```

El componente de Rust es una función simple, `Board3D(Board3DProps { … })`, en la raíz del crate con sus tipos de valor. Dos props son obligatorias porque no tienen valor predeterminado y no son `Option`: `minimap_slot` (un `Element`, montado en el acople) y `children` (la capa de superposición). Omitir cualquiera de ellas es un error de compilación, así que un tablero sin minimapa pasa algo igualmente: un fragmento vacío o un marcador de posición de una línea.

Dos exportaciones del lado de Vue son números de capa en lugar de props: `BOARD3D_MAIN_LAYER` y `BOARD3D_HELPERS_LAYER` son las capas de renderizado que usa el tablero mismo, exportadas para que los objetos auxiliares propios de un host puedan optar al mismo escalonado.

## La superficie, la cámara y los dos lados

Vue construye un `THREE.WebGLRenderer`, una `PerspectiveCamera` y `OrbitControls` al montar, corre un bucle de fotogramas, lanza rayos de selección contra los objetos registrados, y posee todo el ciclo de vida de la GPU. `fov`, `initialPosition`, `initialTarget`, `minDistance`, `maxDistance`, `enablePan` y `transparentBackground` son **estáticos tras el montaje**: la cámara se construye una vez, así que cambiar cualquiera de ellos necesita un remontaje.

`[D]` El espejo de Rust no tiene nada de eso. Su lienzo es un **slot**: el host adquiere el elemento por `canvas_id`, abre su propio contexto y conserva la escena, el contenido y el rayo. A cambio, el espejo exporta cada decisión como función pura —`board3d_resolved_pose` (ambos fijados aplicados), `board3d_orbit_window` y `board3d_orbit_elevation_window` (las ventanas normalizadas), las poses de vuelo (`board3d_fly_pose`, `board3d_focus_pose`, `board3d_frame_pose`, `board3d_topdown_pose`), la conversión de selección (`board3d_pointer_ndc`) y la fórmula de recorte (`board3d_clipping_planes`)—, para que un host reproduzca la cámara de Vue byte a byte.

`ready` es lo que condiciona el acople del minimapa; `failed` cambia la superficie por el slot de reserva (o una nota localizada), y `error` lleva el mensaje que capturó el host. La emisión `ready(engine)` de Vue y su emisión `error` no tienen análogo directo: no hay un asa de motor que entregar.

```hikari tsx
import { HkBoard3D, type Board3DEngine } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };

export default () => (
  <div style={stage}>
    <HkBoard3D
      onReady={(engine: Board3DEngine) => { void engine; }}
      initialPosition={[22, 16, 26]}
      transparentBackground
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:480px;height:280px",
        Board3D {
            width: 480.0,
            height: 280.0,
            transparent_background: true,
            minimap_slot: rsx! { span { "" } },
        }
    }
}
```

## Ventanas de órbita, etiquetas y la superposición

La ventana de distancia de la cámara es `minDistance` / `maxDistance` (2 … 600 por defecto); una ventana invertida se normaliza. La ventana de elevación es `minPolarAngle` / `maxPolarAngle` en grados desde el eje `+Y` de la escena, la esfera entera de 0…180° por defecto. **Valores iguales fijan la elevación y dejan el acimut como único eje de órbita** —el plato giratorio que necesita un selector de globo—, y una ventana invertida se normaliza igual. Mientras el tablero no está `interactive`, ambas ventanas se relajan a su rango completo en el lado de Rust, porque una cámara impulsada desde fuera nunca debe ser combatida.

Las etiquetas son chips anclados al mundo: un host registra un objeto con un elemento `label` y un `labelOffset`, y el tablero guarda un `CSS2DObject` por id, así que volver a registrar reemplaza el chip en lugar de apilarlo. En el lado de Rust las etiquetas llegan como datos —`Board3dLabel { id, text, anchor, offset, class }`— y se proyectan con la misma matemática; un chip cuyo anclaje sale del frustum toma `display:none` en lugar de eliminarse.

La capa de superposición es el slot predeterminado: el cromo propio de la página, tendido sobre el lienzo, con la hoja haciendo que los hijos vuelvan a optar a los eventos de puntero. `[D]` El acople de Rust es un contenedor simple sin clases: monta el contenido de minimapa del host y no añade nada, porque la raíz del `HkMinimap3D` de Vue ya lleva las clases `hk-minimap hk-minimap3d` y un envoltorio con las mismas clases produciría un DOM que Vue nunca produce.

```hikari tsx
import { HkBoard3D } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const chrome: CSSProperties = { position: "absolute", inset: "0 0 auto 0", padding: "8px" };

export default () => (
  <div style={stage}>
    <HkBoard3D interactive={false} minimap={false} minPolarAngle={60} maxPolarAngle={60}>
      <div style={chrome}>Turntable: elevation locked at 60°.</div>
    </HkBoard3D>
  </div>
);
```

```hikari rust
let labels = vec![
    Board3dLabel {
        id: "gate".to_string(),
        text: "Gate".to_string(),
        anchor: [0.0, 0.0, 0.0],
        offset: [0.0, 0.0, 0.0],
        class: String::new(),
    },
];
rsx! {
    div { style: "width:480px;height:280px",
        Board3D {
            width: 480.0,
            height: 280.0,
            labels: labels,
            minimap_slot: rsx! { span { "" } },
            children: rsx! { div { "Overlay chrome" } },
        }
    }
}
```

## Selección, hover y el acople del minimapa

Vue posee la selección: guarda un `lastHover`, lanza rayos al pasar por encima y al hacer clic, aplica una tolerancia Manhattan de 4 px de pulsación a suelta para que un agarre no sea un clic, y emite `objectClick` / `objectHover` con el id registrado. Un agarre cancela cualquier vuelo de cámara en curso.

`[D]` El espejo de Rust no puede lanzar rayos, así que emite en cambio la **sonda**: `on_pick` lleva `Board3dPointerPick { client_x, client_y, ndc }`, donde `ndc` está presente solo cuando el host aportó `canvas_rect` (Vue lee el rectángulo delimitador en vivo). `on_pointer_move` y `on_pointer_leave` llevan el mismo tipo de hecho, y `on_label_click` informa de la activación de un chip. La resolución de hijo a raíz contra los ids del host es `board3d_pick_resolve`. Todo está enlazado a la **familia de ratón** (`mousedown` / `mouseup` / `mousemove`, un id de puntero constante), así que una pantalla táctil no produce ninguna secuencia de `mousemove` y la órbita táctil no está disponible; una pulsación arrastrada fuera del lienzo pierde su suelta, que cancela el `mouseup` propio de la raíz.

El minimapa se acopla abajo a la derecha y monta [Minimap3D](./minimap-3d.md) una vez que el tablero está listo. `minimapCollapsible` le da el recurso de plegado, `minimapDefaultCollapsed` lo monta plegado (el renderizador entonces se inicializa de forma perezosa en la primera expansión, así que un mapa plegado al montar nunca construye una superficie GL), y `minimapDefaultMode` elige el mapa estereoscópico o la bola de navegación. `[D]` En el lado de Rust esas tres son configuración que el host reenvía a su propio contenido de minimapa: `minimap_collapsible`, `minimap_default_collapsed` y `minimap_default_mode` no alcanzan ningún atributo del DOM.

```hikari tsx
import { HkBoard3D, HkMinimap3D } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };

export default () => (
  <div style={stage}>
    <HkBoard3D minimap minimapCollapsible minimapDefaultMode="gizmo" hoverBox={false} />
  </div>
);
```

```hikari rust
use hikari_components::*;

rsx! {
    div { style: "width:480px;height:280px",
        Board3D {
            width: 480.0,
            height: 280.0,
            ready: true,
            minimap_slot: rsx! { Minimap3D { canvas: None } },
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `interactive` | `Boolean` | `true` | — |
| `minimap` | `Boolean` | `true` | — |
| `minimapCollapsible` | `Boolean` | `false` | — |
| `minimapDefaultCollapsed` | `Boolean` | `false` | — |
| `minimapDefaultMode` | `String as PropType<Minimap3DMode>` | `"map"` | — |
| `zoomControls` | `Boolean` | `true` | — |
| `fov` | `Number` | `45` | — |
| `initialPosition` | `asPropType<[number, number, number]>(Array)` | `() => [22, 16, 26]` | — |
| `initialTarget` | `asPropType<[number, number, number]>(Array)` | `() => [0, 0, 0]` | — |
| `minDistance` | `Number` | `2` | — |
| `maxDistance` | `Number` | `600` | — |
| `enablePan` | `Boolean` | `true` | — |
| `minPolarAngle` | `Number` | `0` | — |
| `maxPolarAngle` | `Number` | `180` | — |
| `lighting` | `Object as PropType<LightingRigOptions>` | `() => ({})` | — |
| `autoClipping` | `Boolean` | `false` | — |
| `hoverBox` | `Boolean` | `true` | — |
| `transparentBackground` | `Boolean` | `false` | — |
| `paused` | `Boolean` | `false` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `ready` | `Board3DEngine` |
| `objectClick` | `string` |
| `objectHover` | <code>string &#124; null</code> |
| `error` | `string` |

### Rust

**Propiedades** — `Board3D`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `class` | `String` | `""` | Extra classes the HOST composer carries onto the root (Vue: attr fallthrough onto the single root; Rust: rendered after the root classes). |
| `interactive` | `bool` | `true` | Wire the orbit/zoom/pan gestures and the interactive distance window (Vue: `interactive`). |
| `minimap` | `bool` | `true` | Dock the minimap in the corner (Vue: `minimap`). |
| `minimap_collapsible` | `bool` | `false` | Give the minimap the collapse affordance (Vue: `minimapCollapsible`). |
| `minimap_default_collapsed` | `bool` | `false` | Mount the minimap already folded (Vue: `minimapDefaultCollapsed`). |
| `minimap_default_mode` | `Minimap3DMode` | `Minimap3DMode::Map` | Which form the minimap mounts in (Vue: `minimapDefaultMode` — `"map"` or `"gizmo"`, the navigation controller). |
| `fov` | `f64` | `BOARD3D_DEFAULT_FOV (45.0)` | Vertical field of view in degrees; a degenerate value falls back to 45 (Vue's `init()` guard). |
| `camera_position` | `[f64; 3]` | `BOARD3D_DEFAULT_POSITION` | The controlled eye (Vue: `initialPosition` — static after mount there, because OrbitControls owns the live value). |
| `camera_target` | `[f64; 3]` | `BOARD3D_DEFAULT_TARGET` | The controlled orbit pivot (Vue: `initialTarget` / `controls.target`). |
| `min_distance` | `f64` | `BOARD3D_DEFAULT_MIN_DISTANCE (2.0)` | Orbit distance window (Vue: `minDistance` / `maxDistance`; a reversed window is normalised). |
| `max_distance` | `f64` | `BOARD3D_DEFAULT_MAX_DISTANCE (600.0)` | — |
| `min_polar_angle` | `f64` | `BOARD3D_DEFAULT_MIN_POLAR_ANGLE (0.0)` | Orbit elevation window in DEGREES from the scene's +Y axis (OrbitControls' polar angle; Vue: `minPolarAngle` / `maxPolarAngle`, default the full 0…180° sphere). |
| `max_polar_angle` | `f64` | `BOARD3D_DEFAULT_MAX_POLAR_ANGLE (180.0)` | — |
| `enable_pan` | `bool` | `true` | Wire two-finger / right-drag panning (Vue: `enablePan`). |
| `auto_clipping` | `bool` | `false` | Keep the near/far planes clipped to the framed extent (Vue: `autoClipping`; the formula is `board3d_clipping_planes`). |
| `hover_box` | `bool` | `true` | Wrap the hovered object in the 8-corner frame (Vue: `hoverBox`). |
| `transparent_background` | `bool` | `false` | Clear the canvas to transparent so the page's backdrop shows through (Vue: `transparentBackground`, mirrored as the root's inline `background: transparent`). |
| `paused` | `bool` | `false` | Freeze the frame loop (Vue: `paused`). |
| `ready` | `bool` | `false` | The host has attached its renderer (Vue: `engineRef.value`). |
| `failed` | `bool` | `false` | No WebGL (or the host's renderer never came up) — the board renders the fallback slot / note instead of the live surface (Vue: `failed`). |
| `error` | `Option<String>` | `None` | The failure message the host caught (Vue: the `error` emit payload). |
| `unavailable_text` | `Option<String>` | `None` | Override for the localized fallback note (Vue: `t("hikari::board3d.unavailable", …)`). |
| `width` | `f64` | `0.0` | Canvas WIDTH in CSS px (Vue: `ResizeObserver` on the container; the mirror cannot measure, so the host passes it). |
| `height` | `f64` | `0.0` | Canvas HEIGHT in CSS px (see `width`). |
| `canvas_rect` | `Option<Board3dCanvasRect>` | `None` | The canvas box in drawn pixels, for the pick probe's NDC conversion (Vue: `getBoundingClientRect()` at pick time). |
| `canvas_id` | `Option<String>` | `None` | The canvas element's DOM id, so the host can acquire the element and open its own context on it. |
| `labels` | `Vec<Board3dLabel>` | `[]` | World-anchored label chips (Vue: `setObject({ label, labelOffset })`). |
| `hover_id` | `Option<String>` | `None` | The controlled hovered id (Vue: `lastHover`). |
| `selection_id` | `Option<String>` | `None` | The controlled selected id (Vue: `engine.setSelection(id)`). |
| `instance_key` | `String` | `""` | The host's pointer delegate key (Vue's per-mount closure). |
| `fallback` | `Option<Element>` | `None` | Fallback slot (Vue: `slots.fallback`). |
| `minimap_slot` | `Element` | `(empty)` | Minimap slot: the mirror owns the DOCK (a plain classless container — see the header's composition delta), the host owns the map (Vue mounts `HkMinimap3D` here; the mirrored card is `scene::minimap_3d`). |
| `children` | `Element` | `(empty)` | Default slot: the page's own chrome, laid over the canvas (Vue: the `.hk-board3d-overlay` layer). |
| `on_pick` | `Option<EventHandler<Board3dPointerPick>>` | `None` | A click landed on the board: Vue raycasts here and emits `objectClick` with the registered id; the mirror hands the host the probe. |
| `on_pointer_move` | `Option<EventHandler<Board3dPointerPick>>` | `None` | The pointer moved over the board (Vue: `hoverDirty` → next-frame pick). |
| `on_pointer_leave` | `Option<EventHandler<()>>` | `None` | The pointer left the BOARD (the container, not the canvas — so moving onto a label chip does not drop the hover). |
| `on_label_click` | `Option<EventHandler<String>>` | `None` | A label chip was activated (Vue: the chip's own `click` listener). |

<!-- api:end -->

## Accesibilidad

- El tablero es una superficie visual **sin rol, sin nombre accesible y sin tabindex** en ninguno de los dos lados: es un `div` que contiene un `canvas`. Un usuario de lector de pantalla alcanza los chips de etiqueta como texto pero no recibe ningún anuncio de que existe una escena 3D, y un usuario de teclado no puede enfocarlo.
- Los chips de etiqueta son el contenido accesible: Vue engancha el elemento propio del host (así que el host decide su semántica), y el espejo de Rust proyecta `text` en un `div` que lleva la `class` del host. Dé al elemento registrado texto real y, cuando sea un recurso, un rol real: el tablero solo añade `hk-board3d-label`.
- Toda interacción de cámara —órbita, zoom, desplazamiento, selección— es solo de puntero en ambos lados, y el lado de Rust lo es además solo de la familia de ratón, así que un usuario táctil o de teclado no tiene vía a la cámara. Un host que necesite una debería renderizar sus propios controles en el slot de superposición.
- La nota de reserva («3D is unavailable on this device») es texto plano en un `div`; no es una región viva, así que un host que voltee `failed` después del montaje debería anunciar él mismo el cambio.
- El minimapa es también un instrumento de puntero: sus botones llevan nombres accesibles, pero desplazar la visión general y arrastrar la bola de navegación son gestos de arrastre. Véase [Minimap3D](./minimap-3d.md).
- La sincronización de tema en Vue ocurre por un `MutationObserver` sobre el elemento documento, así que la escena sigue un conmutador claro/oscuro sin que el host haga nada; el lado de Rust toma los colores resueltos del host, que es donde pertenece un escucha de tema propio del host.

## Componentes relacionados

- [Minimap3D](./minimap-3d.md) — el minimapa de esquina que este tablero acopla, con su barra de zoom, su emergente de deslizador y su bola de navegación.
