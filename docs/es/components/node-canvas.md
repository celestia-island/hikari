---
title: Lienzo de nodos
icon: waypoints
component:
  layer: layer3
  group: canvas-visualization
  order: 220
  vue: HkNodeCanvas
  rust: NodeCanvas
---

# NodeCanvas Lienzo de nodos

`HkNodeCanvas` es la vista base para una superficie de nodos desplazable y ampliable: una cámara sobre un contenido, con una capa de aristas, una capa Canvas2D opcional, una superposición en espacio de pantalla y un acople de minimapa. Las topologías industriales, las tuberías multimedia, los mapas de temas y los diagramas de escalera son la misma forma —una cámara sobre contenido—, y este es esa forma.

- Recurra a él cuando el contenido sea de forma libre (cualquier cosa que pueda dibujar en unidades de mundo) y la tarea del componente sea la cámara: zoom con rueda sobre una rejilla fija, desplazamiento arrastrando, `fit()`, pellizco, y el mapeo pantalla ↔ mundo.
- Un grafo cuyo contenido es un conjunto de cajas que el componente posiciona por usted, con arrastre de nodos y una cámara propia, es [Board](./board.md). Un tablero de carriles de tarjetas es [Kanban](./kanban.md); el montaje vacío bajo todo es [BlankCanvas](./blank-canvas.md).
- Todo lo demás —el aspecto de los nodos, sus datos, su disposición— es suyo, dibujado por el slot predeterminado en unidades **de mundo**.

## Importación

```tsx
import { HkNodeCanvas, NODE_CANVAS_DEFAULTS } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // NodeCanvas, NodeCanvasCamera, NodeCanvasEdge, NodeCanvasBounds, EdgeRouting, EdgeSide
use hikari_components::prelude::*; // NodeCanvasProps, rsx!, VNode
```

`NODE_CANVAS_DEFAULTS` es el objeto de valores predeterminados (`zoomFactor` 1.05, `minZoom` 0.2, `maxZoom` 4, `zoomGridStep` 0.05, `fitPadding` 40, `fitCap` 1.25); el espejo fija los mismos seis como constantes `NODE_CANVAS_*`. En Rust el espejo es una función simple, `NodeCanvas(NodeCanvasProps { … })`.

## Las cuatro capas y la transformación de la cámara

El renderizado, de arriba abajo:

```text
div.hk-node-canvas [data-pannable] [aria-label] [touch-action:none]
  canvas.hk-node-canvas-canvas     ← your 2D context target (pointer-events: none)
  svg.hk-node-canvas-edges         ← the routed edges, inside the camera transform
    g[transform="translate(X Y) scale(K)"]
  div.hk-node-canvas-layer         ← the default slot: WORLD units
    style="transform: translate(Xpx, Ypx) scale(K)"
  div.hk-node-canvas-overlay       ← the overlay slot: SCREEN units, unscaled
  div.hk-node-canvas-minimap       ← the minimap slot, in a corner
```

La cámara es `{ k, x, y }`: `k` es el factor de zoom (1 es 1:1) y `x` / `y` trasladan el origen del contenido en píxeles de **pantalla**. La capa aplica `translate(x, y) scale(k)` desde un `transform-origin: 0 0`, así que la coordenada de mundo `w` se pinta en `w · k + (x, y)`. La superposición deliberadamente *no* escala: el cromo se mantiene legible a todo zoom.

```hikari tsx
import { HkNodeCanvas } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "220px" };
const node: CSSProperties = {
  position: "absolute",
  left: "0px",
  top: "0px",
  width: "160px",
  height: "64px",
  padding: "12px",
  background: "#1d232c",
  color: "#c9d1d9",
  borderRadius: "8px",
};
const tag: CSSProperties = { position: "absolute", bottom: "8px", right: "8px", color: "#8b949e", fontSize: "12px" };

export default () => (
  <div style={frame}>
    <HkNodeCanvas
      contentBounds={{ x: 0, y: 0, width: 520, height: 260 }}
      minimap={false}
      ariaLabel="Pipeline"
      v-slots={{
        default: () => <div style={node}>Compressor</div>,
        overlay: () => <span style={tag}>1:1</span>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:220px",
        NodeCanvas {
            width: 640.0,
            height: 220.0,
            content_bounds: Some(NodeCanvasBounds { x: 0.0, y: 0.0, width: 520.0, height: 260.0 }),
            minimap: false,
            aria_label: Some("Pipeline".to_string()),
            camera: Some(NodeCanvasCamera { k: 1.0, x: 0.0, y: 0.0 }),
            children: rsx! {
                div { style: "position:absolute;left:0;top:0;width:160px;height:64px;padding:12px;background:#1d232c;color:#c9d1d9;border-radius:8px",
                    "Compressor"
                }
            },
            overlay: rsx! {
                span { style: "position:absolute;bottom:8px;right:8px;color:#8b949e;font-size:12px", "1:1" }
            },
        }
    }
}
```

Los campos `children` / `overlay` / `minimap_slot` no tienen valor predeterminado, así que cada uno es `Option<Element>`; `children` y `overlay` toman un bloque `rsx!` desnudo (la regla de slots de este componente). Un slot **vacío** no puede escribirse como `rsx! {}` —la macro lo rechaza con «Expected element, braced expression, or control flow»—, así que un lienzo sin contenido predeterminado pasa un elemento vacío como `rsx! { span { } }`.

## Zoom, desplazamiento, ajuste y el fijado

Vue posee la cámara salvo que pase `camera` como `v-model:camera`; con una cámara controlada refleja sus escrituras por una pequeña cola de peticiones pendientes y deja de autoajustar. El conjunto de gestos:

- **Rueda** hace zoom por `zoomFactor` por muesca, anclado al puntero, ajustado a `zoomGridStep` (`0` desactiva el ajuste) y fijado a `[minZoom, maxZoom]`.
- **Arrastre** desplaza; una pulsación tiene que recorrer antes de contar como arrastre (`PAN_SLOP`), si no es un toque.
- **Pellizco** hace zoom sobre el punto medio de dos punteros táctiles (cuando `pinchable`).
- **`fit()`** enmarca `contentBounds` con `fitPadding` alrededor, limitado a `fitCap` para que un grafo diminuto no se amplíe.
- **`clampToBounds`** (activo por defecto) rechaza cualquier cámara que empuje la envolvente del contenido más de media ventana más allá del borde visible.

`fitOnLoad` enmarca la cámara **propia** del componente al arrancar, y se detiene para siempre en cuanto la cámara se ha movido a mano: así un cambio tardío de `contentBounds` no puede tirar la vista del usuario. `fitControlled` incorpora una cámara del host a ese primer enmarcado.

El espejo convierte todo eso en ayudantes puros que el host impulsa: `node_canvas_zoom_by`, `node_canvas_fit_camera`, `node_canvas_settle`, `node_canvas_clamp_camera_to_bounds`, `node_canvas_lod_level`, `node_canvas_layer_transform`, `node_canvas_world_to_screen`.

```hikari rust
rsx! {
    div { style: "height:220px",
        NodeCanvas {
            width: 640.0,
            height: 220.0,
            content_bounds: Some(NodeCanvasBounds { x: 0.0, y: 0.0, width: 520.0, height: 260.0 }),
            minimap: false,
            camera: Some(NodeCanvasCamera { k: 1.6, x: -40.0, y: -24.0 }),
            children: rsx! {
                div { style: "position:absolute;left:0;top:0;width:160px;height:64px;background:#1d232c;color:#c9d1d9;border-radius:8px;display:grid;place-items:center",
                    "Compressor"
                }
                div { style: "position:absolute;left:260px;top:120px;width:160px;height:64px;background:#1d232c;color:#c9d1d9;border-radius:8px;display:grid;place-items:center",
                    "Radiator"
                }
            },
            overlay: rsx! {
                span { style: "position:absolute;bottom:8px;right:8px;color:#8b949e;font-size:12px", "160%" }
            },
        }
    }
}
```

La instantánea es un **fotograma fijo controlado**: una cámara a 1.6× trasladada fuera del origen. Nada anima y ningún gesto corre: el pliegue de Rust muestra dónde pone la prop `camera` el contenido, que es exactamente lo que verá un host que gobierne la cámara él mismo.

## Aristas: encaminamiento, lados y la consecuencia del marcado inyectado

Una arista es `{ id, from, to, type?, label?, routing?, color?, width?, dashed?, fromSide?, toSide?, subpaths? }`, con `from` / `to` en coordenadas de **mundo**. `edgeRouting` elige la estrategia predeterminada y una arista individual la anula: `bezier` (un cúbico cuyos puntos de control salen por las normales del lado del ancla, el predeterminado), `orthogonal` (un codo de Manhattan) o `direct` (una línea recta). `fromSide` / `toSide` (`N` / `S` / `E` / `W`) fijan por qué lado sale y llega la línea en lugar de dejar que el encaminador lo adivine por el delta; `subpaths` anula del todo la geometría visible para tramos encaminados a mano.

`interactiveEdges` está desactivado por defecto. Activarlo añade un trazo de impacto grueso e invisible sobre cada arista, resaltado por hover que atenúa el resto (`hoverDimming`), y los eventos `edge-hover` / `edge-click` / `edge-contextmenu`: una pulsación larga táctil sobre una arista sintetiza el menú contextual, así que puntero y táctil comparten un único camino de menú.

`[D]` La capa de aristas del espejo de Rust es marcado inyectado: el árbol de elementos de tairitsu no tiene vía de creación de espacio de nombres SVG, así que el `<svg>` entero pasa por `dangerous_inner_html` sobre un host `display:contents`. Un subárbol inyectado no lleva binding de eventos del vdom, así que el protocolo hover / clic / contextmenu es **del lado del host** allí. El marcado sigue exponiendo `data-edge-id` y `data-edge-type` en cada trazo, el hover y la selección son props controladas (`hovered_edge_id` / `selected_edge_id`), y las reglas sobreviven como ayudantes puros: `node_canvas_edge_classes`, `node_canvas_edge_hit_width`, `node_canvas_edge_hold_survives`.

```hikari tsx
import { HkNodeCanvas } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

type Camera = { k: number; x: number; y: number };
type Edge = {
  id: string;
  from: { x: number; y: number };
  to: { x: number; y: number };
  label?: string;
  routing?: "bezier" | "orthogonal" | "direct";
  dashed?: boolean;
};

const frame: CSSProperties = { height: "200px" };
const camera: Camera = { k: 1, x: 0, y: 0 };
const edges: Edge[] = [
  { id: "steam", from: { x: 160, y: 32 }, to: { x: 300, y: 32 }, label: "steam", routing: "bezier" },
  { id: "water", from: { x: 160, y: 96 }, to: { x: 300, y: 96 }, routing: "orthogonal", dashed: true },
];

export default () => (
  <div style={frame}>
    <HkNodeCanvas
      camera={camera}
      edges={edges}
      edgeRouting="direct"
      interactiveEdges={true}
      selectedEdgeId="water"
      contentBounds={{ x: 0, y: 0, width: 460, height: 160 }}
      minimap={false}
      ariaLabel="Two-pipe schematic"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:200px",
        NodeCanvas {
            width: 640.0,
            height: 200.0,
            content_bounds: Some(NodeCanvasBounds { x: 0.0, y: 0.0, width: 460.0, height: 160.0 }),
            minimap: false,
            camera: Some(NodeCanvasCamera { k: 1.0, x: 0.0, y: 0.0 }),
            edge_routing: EdgeRouting::Direct,
            interactive_edges: true,
            selected_edge_id: Some("water".to_string()),
            edges: vec![
                NodeCanvasEdge {
                    id: "steam".to_string(),
                    from: NodeCanvasPoint { x: 160.0, y: 32.0 },
                    to: NodeCanvasPoint { x: 300.0, y: 32.0 },
                    label: Some("steam".to_string()),
                    routing: Some(EdgeRouting::Bezier),
                    ..Default::default()
                },
                NodeCanvasEdge {
                    id: "water".to_string(),
                    from: NodeCanvasPoint { x: 160.0, y: 96.0 },
                    to: NodeCanvasPoint { x: 300.0, y: 96.0 },
                    routing: Some(EdgeRouting::Orthogonal),
                    dashed: Some(true),
                    ..Default::default()
                },
            ],
            children: rsx! { span { } },
            overlay: rsx! { span { } },
        }
    }
}
```

`selectedEdgeId` es la selección del host y mantiene esa arista en la clase seleccionada independientemente del hover; en Vue es una prop, en Rust `selected_edge_id`, y ambas formas escriben la carga igual. Los ejemplos de Vue de arriba declaran las formas de cámara y arista en local (`type Camera` / `type Edge`) porque el barrel exporta el componente y `NODE_CANVAS_DEFAULTS` pero no las interfaces de geometría: el componente las reexporta desde su propio módulo, no desde la raíz del paquete.

## Modo impresión y los exportadores retirados

`printMode` convierte la superficie en una caja de papel fija (`printPaper` elige el tamaño, `auto` sigue a la ventana), descarta `data-pannable`, y desengancha todos los gestos incluida la rueda: una superficie de impresión nunca toma el desplazamiento. El espejo conserva `print_mode` + `print_paper` y fija la caja con `node_canvas_paper_size`.

Vue también expone `exportSVG()` y `exportPNG()`. Están **retirados en el espejo**: construyen nodos de DOM, que un host WASI no puede. La carga vectorial ya está en el DOM como marcado inyectado, así que un host de Rust serializa lo que ha renderizado.

```hikari rust
rsx! {
    div { style: "height:220px",
        NodeCanvas {
            width: 640.0,
            height: 220.0,
            print_mode: true,
            minimap: false,
            aria_label: Some("Printed schematic".to_string()),
            camera: Some(NodeCanvasCamera { k: 1.0, x: 0.0, y: 0.0 }),
            children: rsx! {
                div { style: "position:absolute;left:20px;top:20px;width:200px;height:80px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center",
                    "Printed layout"
                }
            },
            overlay: rsx! { span { } },
        }
    }
}
```

## Interacción

Los gestos de Vue montan la familia de punteros: `pointerdown` / `pointermove` / `pointerup` / `pointercancel` más una suelta a nivel de ventana, con captura de puntero real y un `ResizeObserver` que mantiene al día la medición de la ventana. El espejo rebasa toda la máquina sobre la **familia de ratón** (`mousedown` / `mousemove` / `mouseup`) y guarda su estado de gesto en un registro de módulo con clave `instance_key`, con el `PAN_SLOP` de Vue condicionando aún el primer movimiento.

Las consecuencias están declaradas, no son accidentales:

- **El desplazamiento táctil no está disponible.** Una pantalla táctil no produce secuencia de `mousemove`, así que la cadena de ratón nunca arranca.
- **Un desplazamiento que sale de la superficie deja de rastrear** hasta que el puntero vuelve; el `mouseup` a nivel de raíz termina una suelta dentro de la superficie, y una suelta fuera es del host informarla (`node_canvas_blur` es la vía de escape).
- **El pellizco de dos punteros es inalcanzable** desde los propios bindings del componente: el ratón se lee como un solo id de puntero. La máquina de pellizco pura sigue exportada para un host que rastree ids de puntero reales.
- **La rueda no da ningún paso.** El manejador llama a `preventDefault` mientras `zoomable` (la página no debe desplazarse bajo el lienzo) y no lee nada de la carga: el host gobierna la cámara mediante la prop `camera`.
- **`instance_key` debe ser no vacía** para que los gestos se registren. Una clave sin definir aliasaría todos los lienzos con clave predeterminada en un único hueco compartido del registro, así que las funciones del registro cortocircuitan con la cadena vacía.

```hikari tsx
import { HkNodeCanvas } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "220px" };
const node: CSSProperties = {
  position: "absolute",
  left: "40px",
  top: "40px",
  width: "180px",
  height: "72px",
  padding: "12px",
  background: "#1d232c",
  color: "#c9d1d9",
  borderRadius: "8px",
};

export default () => {
  const camera = ref({ k: 1, x: 0, y: 0 });
  return (
    <div style={frame}>
      <HkNodeCanvas
        v-model:camera={camera.value}
        contentBounds={{ x: 0, y: 0, width: 460, height: 220 }}
        minimap={false}
        ariaLabel="Pannable pipeline"
        v-slots={{ default: () => <div style={node}>Wheel to zoom, drag to pan</div> }}
      />
    </div>
  );
};
```

Esta es la tarjeta interactiva: la rueda hace zoom sobre el puntero y ajusta a la rejilla de 0.05, un arrastre de fondo desplaza, y `fit()` está disponible mediante el asa expuesta del componente. No hay contrapartida de Rust: una instantánea es un fotograma fijo y la tarjeta entera es el gesto.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `camera` | <code>Object as PropType&lt;NodeCanvasCamera &#124; undefined&gt;</code> | `undefined` | — |
| `contentBounds` | <code>Object as PropType&lt;NodeCanvasBounds &#124; null&gt;</code> | `null` | — |
| `minZoom` | `Number` | `NODE_CANVAS_DEFAULTS.minZoom` | — |
| `maxZoom` | `Number` | `NODE_CANVAS_DEFAULTS.maxZoom` | — |
| `zoomFactor` | `Number` | `NODE_CANVAS_DEFAULTS.zoomFactor` | — |
| `zoomGridStep` | `Number` | `NODE_CANVAS_DEFAULTS.zoomGridStep` | — |
| `fitPadding` | `Number` | `NODE_CANVAS_DEFAULTS.fitPadding` | — |
| `fitCap` | `Number` | `NODE_CANVAS_DEFAULTS.fitCap` | — |
| `fitFloor` | `Number` | `undefined` | — |
| `fitOnLoad` | `Boolean` | `true` | — |
| `fitControlled` | `Boolean` | `false` | — |
| `pannable` | `Boolean` | `true` | — |
| `zoomable` | `Boolean` | `true` | — |
| `clampToBounds` | `Boolean` | `true` | — |
| `minimap` | `Boolean` | `true` | — |
| `minimapPlacement` | `String as PropType<MinimapPlacement>` | `"bottom-right"` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `edges` | `Array as PropType<NodeCanvasEdge[]>` | `() => []` | — |
| `edgeRouting` | `String as PropType<EdgeRouting>` | `"bezier" as EdgeRouting` | — |
| `interactiveEdges` | `Boolean` | `false` | — |
| `selectedEdgeId` | <code>String as PropType&lt;string &#124; null &#124; undefined&gt;</code> | `undefined` | — |
| `hoverDimming` | `Boolean` | `true` | — |
| `lodThresholds` | `Object as PropType<LodThresholds>` | `() => ({ ...LOD_DEFAULTS })` | — |
| `onFrame` | <code>Function as PropType&lt;((frame: NodeCanvasFrameContext) =&gt; void) &#124; undefined&gt;</code> | `undefined` | — |
| `printMode` | `Boolean` | `false` | — |
| `printPaper` | `String as PropType<PrintPaper>` | `"auto" as PrintPaper` | — |
| `tweenMs` | `Number` | `0` | — |
| `pinchable` | `Boolean` | `true` | — |
| `respectReducedMotion` | `Boolean` | `true` | — |
| `pointerScale` | <code>Function as PropType&lt;(() =&gt; { x: number; y: number }) &#124; undefined&gt;</code> | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:camera` | — |
| `edge-hover` | — |
| `edge-click` | — |
| `edge-contextmenu` | — |

### Rust

**Propiedades** — `NodeCanvas`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `camera` | `Option<NodeCanvasCamera>` | `None` | The controlled camera (Vue: `camera`, `v-model:camera`). |
| `inner_camera` | `Option<NodeCanvasCamera>` | `None` | Vue's internal seed camera (used only when `camera` is absent — Vue's `inner` ref, which `fitOnLoad` frames). |
| `content_bounds` | `Option<NodeCanvasBounds>` | `None` | The content hull, in world units — what `fit` frames and what the bounds clamp refuses to strand. |
| `width` | `f64` | `0.0` | The measured viewport in CSS px (Vue: the `ResizeObserver`). |
| `height` | `f64` | `0.0` | — |
| `origin` | `Option<NodeCanvasPoint>` | `None` | The root box's client-space origin, subtracted from a pointer position before a wheel zoom or a pinch (Vue: `getBoundingClientRect()`). |
| `min_zoom` | `f64` | `NODE_CANVAS_MIN_ZOOM (0.2)` | Smallest zoom the camera will settle on. |
| `max_zoom` | `f64` | `NODE_CANVAS_MAX_ZOOM (4.0)` | Largest zoom the camera will settle on. |
| `zoom_factor` | `f64` | `NODE_CANVAS_ZOOM_FACTOR (1.05)` | One wheel/trackpad step multiplies zoom by this factor. |
| `zoom_grid_step` | `f64` | `NODE_CANVAS_ZOOM_GRID_STEP (0.05)` | Zoom is snapped to this grid (0 disables snapping). |
| `fit_padding` | `f64` | `NODE_CANVAS_FIT_PADDING (40.0)` | Padding (px) left around the content when fitting. |
| `fit_cap` | `f64` | `NODE_CANVAS_FIT_CAP (1.25)` | Largest zoom `fit` will choose. |
| `fit_floor` | `Option<f64>` | `None` | Smallest zoom `fit` will choose, independent of the manual minimum. |
| `fit_on_load` | `bool` | `true` | Frame the content immediately instead of starting at 1:1. |
| `fit_controlled` | `bool` | `false` | Also frame a host-supplied `camera` (Vue: `fitControlled`). |
| `pannable` | `bool` | `true` | Whether dragging pans the camera. |
| `zoomable` | `bool` | `true` | Whether the wheel zooms. |
| `clamp_to_bounds` | `bool` | `true` | Keep the content within reach (the bounds clamp). |
| `minimap` | `bool` | `true` | Mount the minimap in the corner (Vue: `minimap`). |
| `minimap_placement` | `MinimapPlacement` | `MinimapPlacement::BottomRight` | Which corner the minimap takes. |
| `aria_label` | `Option<String>` | `None` | The surface's accessible name. |
| `edges` | `Vec<NodeCanvasEdge>` | `[]` | Edges to render between nodes. |
| `edge_routing` | `EdgeRouting` | `EdgeRouting::Bezier` | Default routing strategy for edges (each edge may override it). |
| `interactive_edges` | `bool` | `false` | Make the edge layer interactive: halo ink, the hover/dim class table and the fat hit strokes. |
| `selected_edge_id` | `Option<String>` | `None` | The edge id that stays highlighted regardless of hover — the host's selection. |
| `hover_dimming` | `bool` | `true` | Dim the edges that are neither hovered nor selected while one IS hovered. |
| `lod_thresholds` | `LodThresholds` | `LodThresholds::default()` | Zoom thresholds for level of detail. |
| `print_mode` | `bool` | `false` | Print mode: no gestures, a fixed paper box. |
| `print_paper` | `PrintPaper` | `PrintPaper::Auto` | Paper size for print mode (`auto` follows the viewport). |
| `tween_ms` | `f64` | `0.0` | Camera tween duration in ms (0 disables tweening). |
| `pinchable` | `bool` | `true` | Two-finger pinch-to-zoom on touch devices. |
| `respect_reduced_motion` | `bool` | `true` | Snap tweens when reduced motion is active. |
| `reduced_motion` | `bool` | `false` | Whether reduced motion is active (Vue: a `matchMedia` computed). |
| `pointer_scale` | `(f64, f64)` | `(1.0, 1.0)` | DPI scale provider: maps pointer coordinates to drawn coordinates for a canvas inside a CSS `zoom`/`transform: scale()` container. |
| `hovered_edge_id` | `Option<String>` | `None` | The controlled hovered edge id (Vue's `hoveredEdgeId` ref — see the header for why it cannot be the component's). |
| `instance_key` | `String` | `""` | The gesture registry key (Vue's per-mount closures). |
| `canvas_id` | `Option<String>` | `None` | The canvas element's DOM id, so the host can acquire the 2D context. |
| `children` | `Element` | `(empty)` | Default slot: the host draws node content in WORLD coordinates. |
| `overlay` | `Element` | `(empty)` | Overlay slot: screen-coordinate chrome (inspectors, rails, HUD). |
| `minimap_slot` | `Element` | `(empty)` | Minimap slot: the component owns where the map sits, the host owns what it shows. |
| `on_camera_change` | `Option<EventHandler<NodeCanvasCamera>>` | `None` | A gesture (or an imperative camera move) resolved to a new camera. |

<!-- api:end -->

## Accesibilidad

- La raíz es un div que toma su `aria-label` de `ariaLabel`, pero un `div` sin rol no es una región con nombre: la etiqueta es en su mayor parte inerte. Envuelva el lienzo en el referente que la página necesite.
- Nada de dentro es enfocable, y ninguna de las dos formas incluye desplazamiento ni zoom por teclado. Una superficie solo de ratón es la lectura honesta; una vía de teclado es trabajo del host.
- `touch-action: none` se define en línea solo cuando `pannable` o `zoomable` y solo fuera del modo impresión, así que una superficie que consume el gesto detiene el desplazamiento de la página bajo el dedo y una superficie de impresión nunca lo hace.
- Los trazos de impacto de aristas existen solo mientras `interactiveEdges`, y son elementos de camino que no son enfocables: el menú contextual que abren es solo de puntero y táctil. Aporte una segunda vía a la misma acción.
- `printMode` quita la superficie de gestos pero conserva la carga visual, que es la forma correcta de «renderiza esto, no interactúes con ello».

## Componentes relacionados

- [Board](./board.md) — el tablero de nodos y aristas que posiciona sus cajas por usted y posee su propia cámara.
