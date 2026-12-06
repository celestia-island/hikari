---
title: Tablero Kanban
icon: kanban
component:
  layer: layer3
  group: canvas-visualization
  order: 230
  vue: HkKanban
  rust: Kanban
---

# Kanban Tablero Kanban

`HkKanban` es la vista base para un tablero de tarjetas tipadas y arrastrables: **carriles** ordenados, cada uno con su propia cabecera, cada uno conteniendo tarjetas que pueden arrastrarse entre carriles. El tablero renderiza los carriles e informa de una soltada completada: el host la aplica, y puede rechazarla.

- Deliberadamente **no** es una variante de cascada: una cascada enumera un flujo en columnas, y un tablero es un conjunto de carriles cuya identidad es su clave y cuyas tarjetas se mueven.
- Un tablero es una vista del modelo del host, nunca su dueño. El contenido de las tarjetas, el dimensionado de carril más allá de `laneSize`, y toda mutación de datos se quedan con el host.
- Una superficie de nodos cableados por aristas es [Board](./board.md); el contenido de forma libre bajo una cámara es [NodeCanvas](./node-canvas.md).

## Importación

```tsx
import { HkKanban } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Kanban, KanbanLane, KanbanCard, KanbanAxis, KanbanDrag, KanbanMove
use hikari_components::prelude::*; // KanbanProps, rsx!, VNode
```

En Rust el espejo es una función simple, `Kanban(KanbanProps { … })`; dentro de `rsx!` la forma de elemento es `Kanban { … }`.

## Carriles, tarjetas y la tira

El renderizado es una raíz, una tira horizontal y un `<section>` por carril.

```text
div.hk-kanban [class] [aria-label] data-axis data-dragging?
  div.hk-scroll-container.hk-kanban-strip data-axis data-dock-tail="true"
    div.hk-kanban-lanes
      section.hk-kanban-lane data-lane data-drop-target?
        header.hk-kanban-lane-header     ← laneHeader slot
        div.hk-kanban-cards
          div.hk-kanban-card data-card data-card-index [draggable]
          div.hk-kanban-lane-tail        ← keeps the empty space hittable
        footer                           ← the laneFooter slot
```

Un array `lanes` vacío renderiza el slot `empty` (la tira no se renderiza en absoluto). `laneSize` es una longitud CSS que llega a la hoja como `--hk-kanban-lane-size`: un ancho en tableros `horizontal` y `both`, y una altura en los `vertical`.

```hikari tsx
import { HkKanban } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

type Lane = { id: string; title: string; cards: string[] };
type Card = { id: string; title: string };

const frame: CSSProperties = { height: "240px" };
const lanes: Lane[] = [
  { id: "todo", title: "To do", cards: ["c1", "c2"] },
  { id: "doing", title: "Doing", cards: ["c3"] },
  { id: "done", title: "Done", cards: [] },
];

export default () => (
  <div style={frame}>
    <HkKanban
      lanes={lanes}
      laneKeyOf={(lane) => (lane as Lane).id}
      cardsOf={(lane) => (lane as Lane).cards}
      cardKeyOf={(card) => (card as string)}
      laneSize="200px"
      ariaLabel="Release board"
      v-slots={{
        laneHeader: (slot: { lane: unknown; laneKey: string }) => (
          <strong>{(slot.lane as Lane).title}</strong>
        ),
        card: (slot: { card: unknown }) => <div>{(slot.card as string).toUpperCase()}</div>,
      }}
    />
  </div>
);
```

```hikari rust
let lanes = vec![
    KanbanLane {
        header: rsx! { strong { "To do" } },
        ..KanbanLane::new("todo", vec![KanbanCard::new("c1", rsx! { div { "C1" } }), KanbanCard::new("c2", rsx! { div { "C2" } })])
    },
    KanbanLane {
        header: rsx! { strong { "Doing" } },
        ..KanbanLane::new("doing", vec![KanbanCard::new("c3", rsx! { div { "C3" } })])
    },
    KanbanLane { header: rsx! { strong { "Done" } }, ..KanbanLane::new("done", vec![]) },
];
rsx! {
    div { style: "height:240px",
        Kanban {
            lanes: lanes,
            lane_size: Some("200px".to_string()),
            aria_label: Some("Release board".to_string()),
        }
    }
}
```

## Ejes y el modelo de carril

`axis` es `horizontal` (carriles lado a lado, el predeterminado), `vertical` (carriles apilados) o `both`: el eje de carriles de un tablero y su eje de tarjetas son independientes, y `both` desplaza la tira en los dos. `dockTailClearance` gasta el `--hk-scroll-tail-bottom` publicado por el shell como espaciador de cola en el flujo para que un dock flotante nunca cubra la última fila; solo es efectivo en tableros `vertical` / `both`, porque una tira horizontal lleva su cola en el eje transversal, donde no se genera ningún espaciador.

Vue toma cuatro devoluciones de llamada —`laneKeyOf`, `cardsOf`, `cardKeyOf`— porque renderiza valores `unknown` opacos. El espejo las colapsa en `KanbanLane { key, cards, header, footer }` y `KanbanCard { key, content }`, que es la forma de Rust de «un carril con clave que lleva tarjetas con clave». Una clave de carril en blanco recurre a `lane-{index}` y una clave de tarjeta en blanco a `{laneKey}#{index}`, así que todo carril y toda tarjeta siguen siendo direccionables aunque el host no tenga identidad para ellos.

```hikari tsx
import { HkKanban } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

type Lane = { id: string; title: string; cards: string[] };

const frame: CSSProperties = { height: "300px" };
const lanes: Lane[] = [
  { id: "intake", title: "Intake", cards: ["a", "b"] },
  { id: "review", title: "Review", cards: ["c"] },
];

export default () => (
  <div style={frame}>
    <HkKanban
      lanes={lanes}
      laneKeyOf={(lane) => (lane as Lane).id}
      cardsOf={(lane) => (lane as Lane).cards}
      axis="vertical"
      laneSize="96px"
      draggable={false}
      ariaLabel="Intake queue"
      v-slots={{
        laneHeader: (slot: { lane: unknown }) => <strong>{(slot.lane as Lane).title}</strong>,
        card: (slot: { card: unknown }) => <span>{slot.card as string}</span>,
      }}
    />
  </div>
);
```

```hikari rust
let lanes = vec![
    KanbanLane { header: rsx! { strong { "Intake" } }, ..KanbanLane::new("intake", vec![KanbanCard::new("a", rsx! { span { "a" } }), KanbanCard::new("b", rsx! { span { "b" } })]) },
    KanbanLane { header: rsx! { strong { "Review" } }, ..KanbanLane::new("review", vec![KanbanCard::new("c", rsx! { span { "c" } })]) },
];
rsx! {
    div { style: "height:300px",
        Kanban {
            lanes: lanes,
            axis: KanbanAxis::Vertical,
            lane_size: Some("96px".to_string()),
            draggable: false,
            aria_label: Some("Intake queue".to_string()),
        }
    }
}
```

Un tablero `vertical` apila los carriles hacia abajo en la tira y cada carril recibe el `laneSize` como **altura**: la misma prop, otro eje. Con `draggable: false` ninguna tarjeta lleva `draggable="true"` y ninguna vía de soltada está viva.

## Arrastrar y soltar: qué se mueve y qué se informa

Vue cabalga los eventos **nativos** de arrastrar y soltar: `dragstart` en una tarjeta la registra, `dragover` en un carril resalta ese carril como objetivo, `dragleave` limpia el resaltado solo cuando el puntero sale de verdad del carril, y `drop` resuelve dónde dentro del carril aterrizó el puntero y emite `move`.

La carga de `move` nombra ambos extremos: `fromLaneKey` / `fromIndex` / `toLaneKey` / `toIndex`, más la tarjeta. `toIndex` está en **las coordenadas previas a la retirada del carril de destino**: una soltada sobre una tarjeta nombra el índice actual de esa tarjeta, y una soltada en un hueco, en la cabecera, en el pie o en la cola nombra el recuento de tarjetas (la semántica de añadir al final). Un host que inserte en una lista que ya no contiene la tarjeta arrastrada desplaza un puesto a la izquierda en las soltadas hacia delante dentro del mismo carril. Una soltada sobre la tarjeta de la que partió no es un movimiento y no se emite.

El espejo mantiene el mismo contrato con dos diferencias que importan al leer su API:

- **La cadena de gestos es de ratón, no DnD nativo.** Los eventos `drag*` se encaminan por un canal genérico sin datos, así que un manejador `DragEvent` tipado nunca se dispara sobre el objetivo real. El espejo rebasa la cadena sobre `mousedown` → `mouseenter` → `mouseleave` → `mouseup` más un `mouseup` a nivel de raíz, el mismo paradigma que usan su lista y su cuadrícula arrastrables. **El arrastre táctil no está disponible** (un toque sigue haciendo clic), y una suelta fuera del tablero nunca le llega.
- **`dragging` y `over_lane` son props, no refs internos.** Un componente de tairitsu no puede guardar estado, así que la tarjeta en vuelo (`KanbanDrag { lane_key, index, card_key }`) y el carril resaltado son controlados. El espejo informa mediante `on_card_drag_start`, `on_lane_drag_over`, `on_lane_drag_leave`, `on_move` y `on_drag_end`, y el host vuelve a escribir las dos props. `over_index` es la prueba de impacto en bruto que midió el host, que `kanban_drop_index` convierte en el mismo índice que calcula Vue.

```hikari tsx
import { HkKanban } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

type Lane = { id: string; title: string; cards: string[] };

const frame: CSSProperties = { height: "240px" };

export default () => {
  const lanes = ref<Lane[]>([
    { id: "todo", title: "To do", cards: ["c1", "c2"] },
    { id: "doing", title: "Doing", cards: [] },
  ]);
  const moves = ref(0);
  return (
    <div style={frame}>
      <HkKanban
        lanes={lanes.value}
        laneKeyOf={(lane) => (lane as Lane).id}
        cardsOf={(lane) => (lane as Lane).cards}
        cardKeyOf={(card) => (card as string)}
        draggable={true}
        laneSize="180px"
        ariaLabel="Draggable board"
        onMove={(move: { card: unknown; fromLaneKey: string; toLaneKey: string; toIndex: number }) => {
          moves.value += 1;
          const from = lanes.value.find((lane) => lane.id === move.fromLaneKey);
          const to = lanes.value.find((lane) => lane.id === move.toLaneKey);
          const card = move.card as string;
          if (!from || !to) return;
          from.cards = from.cards.filter((entry) => entry !== card);
          to.cards = [...to.cards.slice(0, move.toIndex), card, ...to.cards.slice(move.toIndex)];
        }}
        v-slots={{
          laneHeader: (slot: { lane: unknown }) => <strong>{(slot.lane as Lane).title}</strong>,
          card: (slot: { card: unknown }) => <span>{slot.card as string}</span>,
        }}
      />
      <p>Moves applied: {moves.value}</p>
    </div>
  );
};
```

```hikari rust
let lanes = vec![
    KanbanLane { header: rsx! { strong { "To do" } }, ..KanbanLane::new("todo", vec![KanbanCard::new("c1", rsx! { span { "c1" } }), KanbanCard::new("c2", rsx! { span { "c2" } })]) },
    KanbanLane { header: rsx! { strong { "Doing" } }, ..KanbanLane::new("doing", vec![]) },
];
rsx! {
    div { style: "height:240px",
        Kanban {
            lanes: lanes,
            draggable: true,
            lane_size: Some("180px".to_string()),
            dragging: Some(KanbanDrag { lane_key: "todo".to_string(), index: 1, card_key: "c2".to_string() }),
            over_lane: Some("doing".to_string()),
            aria_label: Some("Draggable board".to_string()),
        }
    }
}
```

La tarjeta de Vue es la interactiva: arrastre «c2» fuera de *To do* y suéltelo en *Doing*, y el tablero aplica el movimiento que escribió el host. La tarjeta de Rust es ese mismo gesto congelado en su instante más informativo —la raíz lleva `data-dragging` y el carril *Doing* lleva `data-drop-target`—, porque una instantánea nunca ejecuta un arrastre.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `lanes` | `Array as PropType<readonly unknown[]>` | — | ✓ |
| `laneKeyOf` | `Function as PropType<(lane: unknown, index: number) => string>` | — | ✓ |
| `cardsOf` | `Function as PropType<(lane: unknown, index: number) => readonly unknown[]>` | — | ✓ |
| `cardKeyOf` | `Function as PropType<(card: unknown, index: number) => string>` | `undefined` | — |
| `axis` | `String as PropType<KanbanAxis>` | `"horizontal"` | — |
| `laneSize` | `String` | `undefined` | — |
| `draggable` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `dockTailClearance` | `Boolean` | `false` | — |
| `dockMode` | <code>String as PropType&lt;"pin" &#124; "ride"&gt;</code> | `"pin"` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `move` | — |

### Rust

**Propiedades** — `Kanban`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `lanes` | `Vec<KanbanLane>` | `[]` | The lanes, in display order (Vue `lanes`, required). |
| `axis` | `KanbanAxis` | `KanbanAxis::Horizontal` | Which way the board scrolls (Vue `axis`). |
| `lane_size` | `Option<String>` | `None` | CSS width (horizontal / both) or height (vertical) of one lane (Vue `laneSize`; omitted when unset). |
| `draggable` | `bool` | `false` | Whether cards can be dragged between lanes (Vue `draggable`). |
| `aria_label` | `Option<String>` | `None` | Accessible name for the board region (Vue `ariaLabel`). |
| `dock_tail_clearance` | `bool` | `false` | Spend the shell-published `--hk-scroll-tail-bottom` as an in-flow tail spacer (Vue `dockTailClearance`). |
| `dragging` | `Option<KanbanDrag>` | `None` | The card in flight — CONTROLLED (Vue's internal `dragging` ref). |
| `over_lane` | `Option<String>` | `None` | The lane the pointer is over — CONTROLLED (Vue's internal `dropTarget` ref). |
| `over_index` | `Option<i64>` | `None` | The raw landing index the host's hit test read inside `over_lane` (Vue: `dropIndexWithin`'s `data-card-index` reading). |
| `empty` | `Option<Element>` | `None` | What to render when there are no lanes (Vue's `empty` slot). |
| `class` | `String` | `""` | Extra class appended to the board root (Vue's attribute fallthrough). |
| `on_card_drag_start` | `Option<EventHandler<KanbanDrag>>` | `None` | Fired when a card drag starts (Vue: `onDragStart` writing `dragging`). |
| `on_lane_drag_over` | `Option<EventHandler<String>>` | `None` | Fired when a lane becomes a candidate target (Vue: `onDragOver` assigning `dropTarget`); only while `draggable` AND a card is in flight. |
| `on_lane_drag_leave` | `Option<EventHandler<String>>` | `None` | Fired when the pointer leaves a lane (Vue: `onDragLeave` clearing `dropTarget`). |
| `on_move` | `Option<EventHandler<KanbanMove>>` | `None` | Fired with the resolved move (Vue: the `move` emit). |
| `on_drag_end` | `Option<EventHandler<()>>` | `None` | Fired when the drag gesture ends (Vue: `onDragEnd`, which clears both internal refs — both are host state here). |

<!-- api:end -->

## Accesibilidad

- `ariaLabel` nombra la región raíz del tablero. Los carriles son elementos section con un atributo `data-lane` pero sin nombre accesible propio: el slot de cabecera es donde vive el nombre del carril, y un elemento `strong` no es un título, así que nada del esquema dice «To do» / «Doing».
- Las tarjetas son divs. No son enfocables, no tienen rol y, en la forma de Vue, llevan `draggable="true"`, que el navegador expone como un recurso solo de puntero. No hay ninguna forma de teclado de coger una tarjeta ni ningún anuncio de un movimiento.
- La cadena de ratón del espejo elimina del todo el contrato de arrastre nativo, así que un lector de pantalla ve una tarjeta en movimiento como contenido corriente: ni `aria-grabbed`, ni `aria-dropeffect`, ni anuncio de soltada en ninguno de los dos lados.
- La tira es un contenedor de desplazamiento; un usuario de teclado solo llega a ella si es enfocable, cosa que el componente no dispone. Dé un `tabindex` al envoltorio del host cuando los carriles deban poder desplazarse sin puntero.
- `dragging` y `over_lane` son ganchos de estilización sin contrapartida accesible: el resaltado es solo color, así que un usuario con daltonismo no recibe confirmación de que el carril aceptará la tarjeta. El informe del movimiento es la señal fiable.

## Componentes relacionados

- [Board](./board.md) — la superficie de nodos y aristas, para grafos en lugar de carriles de tarjetas.
