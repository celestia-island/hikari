---
title: Tablero
icon: share-2
component:
  layer: layer3
  group: canvas-visualization
  order: 200
  vue: HkBoard
  rust: Board
---

# Board Tablero

`HkBoard` es la superficie compartida de nodos y aristas sobre la que se construye toda página tipo grafo: una cámara de mundo, una rejilla de puntos de ingeniería siempre activa, shells de nodo posicionados en coordenadas de mundo, y aristas SVG encaminadas entre ellos a través de nodos de unión opcionales. El tablero posee el *tacto* del grafo —escalera de zoom, fijado del desplazamiento, ajuste, arrastre de nodos, minimapa— y la página posee la disposición.

- Recurra a él cuando el contenido sea un conjunto de cajas en posiciones de mundo fijas entre las que las cosas conectan: un mapa de topología, una escena de operaciones, un diagrama colocado a mano.
- Un tablero de carriles cuyas tarjetas se mueven entre columnas es [Kanban](./kanban.md); un montaje en blanco a sangre para un renderizador es [BlankCanvas](./blank-canvas.md); una cámara sobre contenido de forma libre sin modelo de nodos es [NodeCanvas](./node-canvas.md). Los tres son deliberadamente distintos: el tablero no es un kanban y nunca lo fue.
- La *disposición* de los nodos sigue siendo cosa de la página: el tablero estandariza cómo se conectan y se mueven las cosas, nunca impone una ordenación.

El tablero lleva por sí mismo las esquinas redondeadas de la tarjeta en la página: la raíz toma el radio de `--radius-lg` del tema y recorta sus propias capas, así que el anfitrión ya no lo envuelve en un marco redondeado. Un anfitrión a sangre completa pone `--hk-surface-radius: 0` en el tablero (Vue) o en un ancestro — la forma Rust no tiene prop de estilo, así que el ajuste viaja por una clase o envoltura del anfitrión.

## Importación

```tsx
import { HkBoard } from "@celestia-island/hikari";
import type { BoardEdgeInput, BoardNodeInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Board, BoardNode, BoardEdge, BoardCamera, BoardViewport
use hikari_components::prelude::*; // BoardProps, rsx!, VNode
```

La forma de Vue se exporta como `HkBoard`; también hay alias `HBoard` y de estilo `HKanban` en el barrel, así que una página existente que importe cualquiera de las dos grafías sigue funcionando. En Rust el espejo es una función simple, `Board(BoardProps { … })`.

## Nodos, coordenadas y uniones ocultas

Un nodo es un **rectángulo de mundo**: `id`, `x`, `y`, `w`, `h`, más `label`, `kind`, `hidden`, `passthrough`, `draggable` opcionales y una carga `data` de forma libre que recibe el slot con alcance. Las posiciones son unidades de mundo —la cámara mapea `screen = world · k + (x, y)` con `transform-origin: 0 0`—, así que las coordenadas de nodo nunca cambian cuando el usuario hace zoom o desplaza.

`hidden: true` es la convención de la unión: el nodo no pinta nada pero sigue contando como extremo de arista, que es como una página cuece un ángulo recto en una ruta. `kind` pasa a ser el modificador `hk-board-node--{kind}`, y un nodo cuyo slot con alcance se omite recurre al shell aportado que muestra `label`.

```hikari tsx
import { HkBoard } from "@celestia-island/hikari";
import type { BoardEdgeInput, BoardNodeInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "260px" };

const nodes: BoardNodeInput[] = [
  { id: "ingest", x: 40, y: 40, w: 140, h: 56, label: "Ingest", kind: "source" },
  { id: "corner", x: 220, y: 150, w: 0, h: 0, hidden: true },
  { id: "store", x: 300, y: 120, w: 150, h: 56, label: "Store", kind: "sink" },
];
const edges: BoardEdgeInput[] = [
  { id: "e1", from: "ingest", to: "corner" },
  { id: "e2", from: "corner", to: "store", dashed: true },
];

export default () => (
  <div style={frame}>
    <HkBoard nodes={nodes} edges={edges} minimap={false} />
  </div>
);
```

```hikari rust
let nodes = vec![
    BoardNode { id: "ingest".to_string(), x: 40.0, y: 40.0, w: 140.0, h: 56.0, label: "Ingest".to_string(), kind: "source".to_string(), ..Default::default() },
    BoardNode { id: "corner".to_string(), x: 220.0, y: 150.0, hidden: true, ..Default::default() },
    BoardNode { id: "store".to_string(), x: 300.0, y: 120.0, w: 150.0, h: 56.0, label: "Store".to_string(), kind: "sink".to_string(), ..Default::default() },
];
let edges = vec![
    BoardEdge::new("e1", "ingest", "corner"),
    BoardEdge { dashed: true, ..BoardEdge::new("e2", "corner", "store") },
];
rsx! {
    div { style: "position:relative;height:260px",
        Board {
            nodes: nodes,
            edges: edges,
            minimap: false,
            camera: BoardCamera::new(0.0, 0.0, 1.0),
            viewport: BoardViewport::new(800.0, 260.0),
        }
    }
}
```

El espejo de Rust renderiza el mismo DOM desde los mismos datos, pero lo renderiza en la cámara **controlada** que usted pasa, no en una cámara que haya ajustado por usted: Vue ajusta al montar (`fitOnMount` vale `true` por defecto), y el espejo no tiene montaje al que engancharse, así que pinta lo que diga `camera`. Esa es la primera diferencia que desempaqueta la sección siguiente.

## Aristas, anclajes y encaminamiento

Una arista es `id`, `from`, `to`, una lista `via` opcional de ids de unión, un `style` de ruta, un modo de anclaje en cada extremo, `ink`, `dashed` y `width`. Los anclajes eligen por dónde sale la línea de una caja —centro, lado más cercano, arriba, arriba-izquierda, o la dispersión `fan` que da a cada arista que sale del mismo nodo su propio hueco—, y la ruta decide la forma entre los dos puntos de anclaje. `via` encadena la arista por los centros de los nodos de unión, que es como una tirada ortogonal simple se vuelve una escalera.

`width` vale 1.5 por defecto e `ink` `rgb(var(--color-primary) / 38%)`. Una **cadena vacía** en `ink` no es «sin tinta»: es un trazo en blanco, porque la reserva solo se aplica a un valor ausente.

```hikari tsx
import { HkBoard } from "@celestia-island/hikari";
import type { BoardEdgeInput, BoardNodeInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "280px" };

const nodes: BoardNodeInput[] = [
  { id: "hub", x: 30, y: 100, w: 130, h: 60, label: "Hub", draggable: true },
  { id: "a", x: 300, y: 20, w: 120, h: 52, label: "Branch A" },
  { id: "b", x: 300, y: 110, w: 120, h: 52, label: "Branch B" },
  { id: "c", x: 300, y: 200, w: 120, h: 52, label: "Branch C" },
];
const edges: BoardEdgeInput[] = [
  { id: "ha", from: "hub", to: "a", style: "bezier", anchorFrom: "fan" },
  { id: "hb", from: "hub", to: "b", style: "orthogonal", anchorFrom: "fan" },
  { id: "hc", from: "hub", to: "c", style: "straight", anchorFrom: "fan", dashed: true },
];

export default () => (
  <div style={frame}>
    <HkBoard nodes={nodes} edges={edges} minimap={false} gridSize={20} />
  </div>
);
```

```hikari rust
let nodes = vec![
    BoardNode { draggable: true, label: "Hub".to_string(), ..BoardNode::new("hub", 30.0, 100.0, 130.0, 60.0) },
    BoardNode { label: "Branch A".to_string(), ..BoardNode::new("a", 300.0, 20.0, 120.0, 52.0) },
    BoardNode { label: "Branch B".to_string(), ..BoardNode::new("b", 300.0, 110.0, 120.0, 52.0) },
    BoardNode { label: "Branch C".to_string(), ..BoardNode::new("c", 300.0, 200.0, 120.0, 52.0) },
];
let edges = vec![
    BoardEdge { anchor_from: BoardAnchorMode::Fan, style: BoardEdgeStyle::Bezier, ..BoardEdge::new("ha", "hub", "a") },
    BoardEdge { anchor_from: BoardAnchorMode::Fan, style: BoardEdgeStyle::Orthogonal, ..BoardEdge::new("hb", "hub", "b") },
    BoardEdge { anchor_from: BoardAnchorMode::Fan, style: BoardEdgeStyle::Straight, dashed: true, ..BoardEdge::new("hc", "hub", "c") },
];
rsx! {
    div { style: "position:relative;height:280px",
        Board {
            nodes: nodes,
            edges: edges,
            grid_size: 20.0,
            minimap: false,
            camera: BoardCamera::new(0.0, 0.0, 1.0),
            viewport: BoardViewport::new(800.0, 280.0),
        }
    }
}
```

`BoardEdgeStyle` y `BoardAnchorMode` en Rust son los mismos cuatro estilos de ruta (straight / bezier / orthogonal, el predeterminado, / spine) y los mismos cinco modos de anclaje (center, nearest, top, top-left, fan) que Vue nombra en props de cadena, así que las dos tarjetas dibujan las mismas tres rutas. Un nodo con `label` vacío **y** sin contenido de slot renderiza una caja de shell vacía en ambos lados: defina la etiqueta o aporte contenido.

## La cámara: ajustada en Vue, controlada en Rust

Vue posee la cámara en un composable: una escalera geométrica de zoom del 5% con un asentamiento animado, zoom de rueda anclado en el puntero, pellizco de dos dedos, desplazamiento de fondo fijado, ajuste y reinicio, más un `ResizeObserver` que mantiene al día la medición de la ventana. El espejo no puede retener nada de eso —la capa de vnode no posee ningún nodo de DOM que medir y los componentes no pueden retener estado de señal—, así que toma la cámara, la ventana y el minimapa como **props** y entrega en cambio la superficie de decisión como funciones puras:

- **Escalera** — `board_clamp_k`, `board_level_of`, `board_k_of`, `quantize_board_k`, `board_step_rung`.
- **Mapeo** — `board_to_screen`, `board_to_world`, `board_zoom_at`.
- **Encuadre** — `board_clamp_pan`, `board_fit`, `board_tween_cam`, `board_ease_out_cubic`, `board_tween_progress`.
- **Contenido** — `board_bbox`, `board_content_bounds`.
- **Gestos** — `board_drag_position`, `board_drag_moved`, `board_press_is_click`.
- **Aristas** — `board_fan_ordinals`, `board_anchor`, `board_edge_path`, `board_via_path`, `board_edge_paths`.

Así que un host de Rust escribe la cámara que quiera en `camera` y vuelve a leer los eventos de gesto para producir la siguiente. Los valores predeterminados son los de Vue: `min_k` 0.2, `max_k` 4, `grid_size` 24, una ventana de 800×600, y un tope de ajuste de 1.25 salvo que `fit_cap` lo anule. **[D]** Una prop no se reenvía deliberadamente: `on_wheel` se declara pero el espejo enlaza su propio escucha de rueda solo a `preventDefault` (un tablero interactivo no debe dejar que la página se desplace bajo el gesto) y nunca lo llama. Eso es una elección, no un límite de la plataforma: la cámara es del host, impulsada a través de `camera`.

```hikari rust
rsx! {
    div { style: "position:relative;height:240px",
        Board {
            nodes: vec![
                BoardNode::new("zoomed", 40.0, 40.0, 160.0, 64.0),
                BoardNode::new("neighbour", 260.0, 140.0, 160.0, 64.0),
            ],
            grid: false,
            minimap: false,
            camera: BoardCamera::new(-60.0, -30.0, 1.6),
            viewport: BoardViewport::new(560.0, 240.0),
        }
    }
}
```

Este es el fotograma fijo controlado que muestra el pliegue de Rust: una cámara a 1.6× enfocada fuera del origen, con la rejilla apagada para que la transformación sea legible en una sola instantánea. Nada de él está animando, porque una instantánea nunca ejecuta una interpolación.

## Interacción

El tablero de Vue es interactivo por defecto (`interactive`): la rueda hace zoom alrededor del puntero, un arrastre sobre el fondo desplaza dentro del fijado, un nodo `draggable` se mueve en coordenadas de mundo y emite `node-move` con la referencia viva del nodo más el nuevo `x` / `y`, y cualquier pulsación de nodo emite `nodeClick` al soltar. `minimap` monta `HkMinimap` fijado abajo a la derecha, cableado a la misma cámara.

El espejo de Rust reenvía los eventos en crudo: `on_pointer_down` / `on_pointer_move` / `on_pointer_up` / `on_pointer_cancel` (todos condicionados por `interactive`, exactamente como los manejadores de Vue) y, por nodo, `on_node_pointer_down` con el rectángulo de mundo del nodo más el puntero tipado. La corrección `pxScale()` de Chromium es del host, alimentada al `px_scale` de `board_drag_position`.

- **`nodeClick` se deriva distinto.** Vue rastrea la pulsación en la raíz y aplica una tolerancia de 3px, así que un arrastre que termina sobre un nodo no es un clic. El espejo dispara `on_node_click` desde el propio evento `click` de la caja del nodo: un clic nativo **no tiene umbral de desplazamiento**, así que un arrastre que termina en el mismo nodo también lo dispara. Un host que deba tragarse los clics de cola de arrastre lo condiciona con `board_press_is_click`.
- **El final de un gesto se recupera, no se observa.** Vue escucha en `window` la suelta; un componente aquí no puede. El pointerup propio de la raíz cubre cada suelta dentro del tablero, y el primer movimiento de puntero que informe de que no hay botones pulsados mientras la pulsación sigue enganchada se informa como la suelta que ocurrió en otro sitio.
- **El pellizco de dos dedos queda fuera de alcance.** El espejo rastrea una pulsación, así que el pellizco no puede reconstruirse desde sus propios eventos; `board_zoom_at` sigue exportado para un host que rastree ids de puntero reales.

**[D]** `snap` es solo de Vue: la regla de aterrizaje se entrega como la función pura `snapGridPoint`, así que el host decide si un nodo arrastrado aterriza en la retícula y en qué unidades; `board_drag_position` sigue siendo el aterrizaje sin ajuste (unidades de mundo enteras) y no recibe un argumento de rejilla. Es la misma división que `on_wheel` arriba: el gesto es del host y el espejo aporta SOLO la geometría: no lleva regla de ajuste, así que un host Rust que quiera el mismo aterrizaje porta `snapGridPoint` y lo aplica al aterrizaje sin redondear (`start + delta`), no al ya redondeado `board_drag_position`. Es independiente de `grid`: ese solo pinta los puntos, así que `grid: false` con `snap: true` sigue ajustando a límites no dibujados.

```hikari tsx
import { HkBoard } from "@celestia-island/hikari";
import type { BoardEdgeInput, BoardNodeInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "260px" };

const layout: BoardNodeInput[] = [
  { id: "left", x: 40, y: 90, w: 140, h: 60, label: "Drag me", draggable: true },
  { id: "right", x: 320, y: 90, w: 140, h: 60, label: "Target" },
];
const edges: BoardEdgeInput[] = [{ id: "l-r", from: "left", to: "right" }];

export default () => {
  const nodes = ref<BoardNodeInput[]>(layout.map((node) => ({ ...node })));
  const moves = ref(0);
  return (
    <div>
      <div style={frame}>
        <HkBoard
          nodes={nodes.value}
          edges={edges}
          minimap={false}
          onNodeMove={(node: BoardNodeInput, x: number, y: number) => {
            moves.value += 1;
            const target = nodes.value.find((candidate) => candidate.id === node.id);
            if (target) {
              target.x = x;
              target.y = y;
            }
          }}
        />
      </div>
      <p>Node moves reported: {moves.value}</p>
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "position:relative;height:260px",
        Board {
            nodes: vec![
                BoardNode { draggable: true, label: "Drag me".to_string(), ..BoardNode::new("left", 40.0, 90.0, 140.0, 60.0) },
                BoardNode { label: "Target".to_string(), ..BoardNode::new("right", 320.0, 90.0, 140.0, 60.0) },
            ],
            edges: vec![BoardEdge::new("l-r", "left", "right")],
            minimap: false,
            camera: BoardCamera::new(0.0, 0.0, 1.0),
            viewport: BoardViewport::new(800.0, 260.0),
        }
    }
}
```

El ejemplo de Vue es el interactivo: el tablero muta el objeto de nodo **en su sitio** durante un arrastre y emite la referencia viva, así que el host debe pasar objetos de nodo mutables y profundamente reactivos, no copias congeladas. El ejemplo de Rust es el mismo grafo como fotograma fijo: una instantánea nunca ejecuta un gesto, así que la caja «Drag me» se queda donde la ponen los datos.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `nodes` | `Array as PropType<BoardNodeInput[]>` | `() => []` | — |
| `edges` | `Array as PropType<BoardEdgeInput[]>` | `() => []` | — |
| `interactive` | `Boolean` | `true` | — |
| `grid` | `Boolean` | `true` | — |
| `gridSize` | `Number` | `24` | — |
| `snap` | `Boolean` | `false` | — |
| `minimap` | `Boolean` | `true` | — |
| `minimapCollapsible` | `Boolean` | `false` | — |
| `zoomLadder` | `String as PropType<BoardZoomLadder>` | `"geometric"` | — |
| `zoomStepPercent` | `Number` | `5` | — |
| `pan` | `String as PropType<BoardPanMode>` | `"clamp"` | — |
| `minK` | `Number` | `0.2` | — |
| `maxK` | `Number` | `4` | — |
| `fitCap` | `Number` | `undefined` | — |
| `fitEndReserve` | `Number` | `0` | — |
| `animated` | `Boolean` | `true` | — |
| `fitOnMount` | `Boolean` | `true` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `nodeClick` | `BoardNodeInput` |
| `nodeMove` | `BoardNodeInput, number, number` |
| `viewportChange` | `BoardCamera` |

### Rust

**Propiedades** — `Board`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `nodes` | `Vec<BoardNode>` | `[]` | The nodes, in paint order (Vue `nodes`). |
| `edges` | `Vec<BoardEdge>` | `[]` | The edges (Vue `edges`). |
| `interactive` | `bool` | `true` | Wire wheel / pointer gestures (Vue `interactive`; node presses always reach the host, because Vue tracks them for clicks regardless). |
| `grid` | `bool` | `true` | The engineering dot grid (Vue `grid`). |
| `grid_size` | `f64` | `BOARD_DEFAULT_GRID_SIZE (24.0)` | World units per grid step (Vue `gridSize`). |
| `minimap` | `bool` | `true` | The minimap dock (Vue `minimap`). |
| `camera` | `BoardCamera` | `Default::default()` | The camera — CONTROLLED (Vue: `useBoardCamera`'s `camera` ref). |
| `viewport` | `BoardViewport` | `Default::default()` | The measured viewport box (Vue: `viewportSize`, fed by the ResizeObserver). |
| `min_k` | `f64` | `BOARD_DEFAULT_MIN_K (BOARD_K_MIN)` | The ladder's floor (Vue `minK`). |
| `max_k` | `f64` | `BOARD_DEFAULT_MAX_K (BOARD_K_MAX)` | The ladder's ceiling (Vue `maxK`). |
| `fit_cap` | `Option<f64>` | `None` | Ceiling for the fit zoom (Vue `fitCap`; `None` keeps `BOARD_FIT_CAP`). |
| `animated` | `bool` | `true` | Animate camera settles (Vue `animated`; a reduced-motion host snaps instead, which is its call). |
| `fit_on_mount` | `bool` | `true` | Fit the board on mount and after an unplaced start (Vue `fitOnMount`). |
| `minimap_content` | `Option<Element>` | `None` | The rendered minimap (see the header note on the dock). |
| `class` | `String` | `""` | Extra class appended to the board root (Vue's attribute fallthrough). |
| `on_wheel` | `Option<EventHandler<WheelEvent>>` | `None` | Wheel gesture (Vue: the imperative non-passive listener). |
| `on_pointer_down` | `Option<EventHandler<PointerEvent>>` | `None` | Viewport pointer press (Vue `onPointerDown`). |
| `on_pointer_move` | `Option<EventHandler<PointerEvent>>` | `None` | Viewport pointer move (Vue `onPointerMove`). |
| `on_pointer_up` | `Option<EventHandler<PointerEvent>>` | `None` | Viewport pointer release (Vue `onPointerUp`; Vue resolves a node click here — see `board_press_is_click`). |
| `on_pointer_cancel` | `Option<EventHandler<PointerEvent>>` | `None` | Viewport pointer cancel (Vue `onPointerCancel`: an aborted gesture must never synthesise a click). |
| `on_node_pointer_down` | `Option<EventHandler<BoardNodePress>>` | `None` | A press that started on a node (Vue `onNodePointerDown`). |
| `on_node_click` | `Option<EventHandler<BoardNodeRef>>` | `None` | A node's click (Vue `nodeClick`). |

<!-- api:end -->

## Accesibilidad

- La raíz del tablero es un div sin rol ni nombre accesible, y los shells de nodo son divs: el grafo se anuncia como una tirada de texto, sin noción de nodos, aristas o conexiones. Un host que necesite el grafo navegable debería exponer una representación paralela en texto o lista de los mismos datos.
- Nada de la superficie es enfocable. No hay desplazamiento por teclado, ni zoom por teclado, ni nodo enfocable: un usuario de teclado no puede llegar al grafo. El minimapa no cambia eso.
- Los nodos `draggable` informan de un clic **y** de una pulsación; la tolerancia de 3px de Vue es lo que impide que un arrastre se convierta allí en un clic, y el espejo de Rust no tiene esa guarda (véase la sección de interacción), así que un host de Rust debe condicionarlo.
- El ratón y el lápiz impulsan los gestos del espejo por la familia de puntero real; una pantalla táctil produce un toque funcional y un desplazamiento de un dedo funcional solo donde el host reenvíe la cadena de puntero, y no hay pellizco.
- La rejilla de puntos es decorativa (`pointer-events: none`) y no se anuncia; `grid: false` la elimina visualmente pero mantiene el elemento montado.

## Componentes relacionados

- [Kanban](./kanban.md) — el tablero de carriles y tarjetas, para elementos de trabajo que se mueven entre columnas en lugar de nodos cableados entre sí.
