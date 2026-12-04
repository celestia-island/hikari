---
title: DraggableGrid Cuadrícula arrastrable
icon: grid-3x2
component:
  layer: layer2
  group: tables-lists
  order: 90
  vue: HkDraggableGrid
  rust: DraggableGrid
---

# DraggableGrid Cuadrícula arrastrable

`HkDraggableGrid` es una cuadrícula reordenable: filas de celdas, cada celda con un agarre y un cuerpo, donde pulsar y mover suelta una celda en una ranura de celda real, en el slot de añadir de una fila o en una fila fantasma más allá de la última. Como su hermano de lista, posee el gesto y el marcado, y el host posee el array: `reorder(from, to)` informa de direcciones, nunca de una cuadrícula mutada.

- Recurra a ella cuando los objetos estén en un mosaico que el usuario pueda reorganizar: los mosaicos de un panel de control, los marcos de una galería, un tablero fijado. Para una sola columna la lista es [DraggableList](./draggable-list.md); para una cuadrícula que nunca se reordena, [Masonry](./masonry.md) o [Table](./table.md).
- Las filas son irregulares: `rows` es un `GridItem[][]` y cada fila puede llevar un recuento distinto. Una celda es `{ key, … }`, y `key` es la identidad de la celda tanto en el parche como en la carga del arrastre.
- **El slot de añadir forma parte del contrato.** Una soltada puede aterrizar una posición más allá de la última celda de una fila (la fila añade) o en una fila fantasma tras la última fila real (aparece una fila nueva donde el host elija ponerla).

## Importación

```tsx
import { HkDraggableGrid, type GridItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DraggableGrid, DraggableGridItem, DraggableGridAddress, DraggableGridDrag, DraggableGridDrop
use hikari_components::prelude::*; // DraggableGridProps, rsx!, VNode
```

La forma en Rust es `DraggableGrid(DraggableGridProps { … })`, alimentada por `DraggableGridItem::new(key, content)` construidos en un `Vec<Vec<…>>`. Dentro de `rsx!` solo las dos props de arrastre son indicadores opcionales; `rows`, `locked_keys` y `class` también pueden omitirse.

## Celdas, direcciones y el espacio de soltada

Una dirección es `{ row, col }`. Una **celda real** es `col < row_len`; el **slot de añadir** de una fila es `col == row_len`; la **fila fantasma** es `row == len(rows) && col == 0`. Las dos primeras son lo que un puntero puede producir, la tercera solo aparece tras redirigir el marcador de posición una fila completa: una fila a capacidad (`MAX_COLS = 3`) que no contiene el origen empuja el marcador de posición al primer slot de la siguiente fila.

Marcadores: la celda de origen pasa a `data-dragging="true"` mientras la raíz lleva `data-dragging=""`; la celda del marcador de posición dibuja su borde izquierdo (`data-placeholder="before"`), la fila sobre la que aterriza más allá dibuja su borde derecho (`data-placeholder-row="after"`), y la fantasma se renderiza como `.hk-draggable-grid-row-phantom` con una única celda de destino. Cada fila lleva `data-cols` y la propiedad personalizada `--hk-grid-cols` (al menos 1, para que una fila vacía siga legible).

```hikari tsx
import { HkDraggableGrid, type GridItem } from "@celestia-island/hikari";
import type { GridCellAddress } from "@celestia-island/hikari/components/HkDraggableGrid";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const rows = ref<GridItem[][]>([
  [{ key: "a", title: "CPU" }, { key: "b", title: "Memory" }, { key: "c", title: "Disk" }],
  [{ key: "d", title: "Latency" }, { key: "e", title: "Errors", locked: true }],
]);

function move(from: GridCellAddress, to: GridCellAddress) {
  const next = rows.value.map((cells) => cells.slice());
  const [moved] = next[from.row].splice(from.col, 1);
  while (next.length <= to.row) next.push([]);
  next[to.row].splice(Math.min(to.col, next[to.row].length), 0, moved);
  rows.value = next.filter((cells, index) => cells.length > 0 || index < 2);
}

export default () => (
  <div style={frame}>
    <HkDraggableGrid
      rows={rows.value}
      lockedKeys={["e"]}
      onReorder={(from: GridCellAddress, to: GridCellAddress) => { move(from, to); }}
    >
      {{
        cell: ({ item }: { item: GridItem }) => <span>{String(item.title)}</span>,
      }}
    </HkDraggableGrid>
  </div>
);
```

```hikari rust
fn cell(key: &str, title: &str) -> DraggableGridItem {
    DraggableGridItem::new(key, rsx! { span { "{title}" } })
}

rsx! {
    div { style: "width:360px",
        DraggableGrid {
            rows: vec![
                vec![cell("a", "CPU"), cell("b", "Memory"), cell("c", "Disk")],
                vec![cell("d", "Latency"), cell("e", "Errors")],
            ],
            locked_keys: vec!["e".to_string()],
        }
    }
}
```

**El arrastre no puede correr en una instantánea.** Mueva una celda TSX con el ratón: el marcador de posición sigue al puntero, el slot de añadir al final de una fila es alcanzable, y la soltada llega a `reorder`. La tarjeta de Rust renderiza la misma cuadrícula asentada; sus props describen en cambio un fotograma a mitad de arrastre (siguiente sección), y nada en `rsx!` inicia un gesto.

## La forma de Rust: direcciones a partir de claves, estado a partir de props

El arrastre del espejo es `dragging_key` (una clave de celda, resuelta a su primera dirección en orden de fila) más `placeholder` (un `DraggableGridAddress`). Omitir `placeholder` conserva la dirección de origen, que es el valor de Vue en el momento de pulsar. `on_drag_start` se dispara desde la pulsación de una celda e informa `DraggableGridDrag { from, key }`; `on_drag_over` informa la celda en la que entró el puntero; `on_drop` informa `DraggableGridDrop { from, to }` (el mismo par que emite `reorder` de Vue), y `on_drag_end` cierra el gesto.

Todo lo que Vue mide es aquí aritmética: `draggable_grid_row_for` recorre los puntos medios de fila, `draggable_grid_col_for` recorre los puntos medios de celda de una fila y recurre al slot de añadir (`cell_mids.len()`), `draggable_grid_full_row_redirect` porta la regla de capacidad, y `draggable_grid_address_in_bounds` condiciona un marcador de posición proporcionado por el host antes de que pueda pasar a ser objetivo de soltada. El fantasma, la captura de puntero, la división del zoom y la programación de fotogramas son del host: el espejo renderiza las reglas de hoja de `div.hk-draggable-grid-ghost` pero no el nodo.

```hikari tsx
import { HkDraggableGrid, type GridItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const rows: GridItem[][] = [
  [{ key: "a", title: "CPU" }, { key: "b", title: "Memory" }, { key: "c", title: "Disk" }],
  [{ key: "d", title: "Latency" }],
];

export default () => (
  <div style={frame}>
    <HkDraggableGrid rows={rows}>
      {{ cell: ({ item }: { item: GridItem }) => <span>{String(item.title)}</span> }}
    </HkDraggableGrid>
  </div>
);
```

```hikari rust
fn cell(key: &str, title: &str) -> DraggableGridItem {
    DraggableGridItem::new(key, rsx! { span { "{title}" } })
}

rsx! {
    div { style: "width:360px",
        div { style: "display:grid;gap:16px",
            DraggableGrid {
                rows: vec![
                    vec![cell("a", "CPU"), cell("b", "Memory"), cell("c", "Disk")],
                    vec![cell("d", "Latency")],
                ],
            }
            DraggableGrid {
                rows: vec![
                    vec![cell("a", "CPU"), cell("b", "Memory"), cell("c", "Disk")],
                    vec![cell("d", "Latency")],
                ],
                dragging_key: Some("a".to_string()),
                placeholder: Some(DraggableGridAddress::new(2, 0)),
            }
        }
    }
}
```

La segunda cuadrícula de Rust es la fila fantasma en su estado abierto: el marcador de posición está en `(2, 0)`, más allá de las dos filas reales, así que `.hk-draggable-grid-row-phantom` se renderiza bajo la cuadrícula. Ninguna prop TSX puede pedir ese fotograma; la tarjeta TSX solo lo alcanza arrastrando más allá de la última fila.

## Relleno, el slot de añadir y los ayudantes de geometría

Las filas se rellenan por su recuento de celdas: una fila de tres, dos, uno; la forma irregular la construye usted, y el `--hk-grid-cols` de la hoja mantiene honesto el estiramiento de cada fila. El slot de añadir es un objetivo de soltada legal pero **no una celda**, así que un host que aplane la cuadrícula para una API lineal debería usar `draggable_grid_linear_index` (que devuelve `None` para un slot) y `draggable_grid_address_at` (su inversa sobre las mismas filas irregulares) en lugar de adivinar un paso.

```hikari tsx
import { HkDraggableGrid, type GridItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "320px" };
const rows: GridItem[][] = [
  [{ key: "a", title: "A" }],
  [{ key: "b", title: "B", locked: true }, { key: "c", title: "C" }, { key: "d", title: "D" }],
  [],
  [{ key: "e", title: "E" }],
];

export default () => (
  <div style={frame}>
    <HkDraggableGrid rows={rows}>
      {{ cell: ({ item }: { item: GridItem }) => <span>{String(item.title)}</span> }}
    </HkDraggableGrid>
  </div>
);
```

```hikari rust
fn cell(key: &str, title: &str) -> DraggableGridItem {
    DraggableGridItem::new(key, rsx! { span { "{title}" } })
}

rsx! {
    div { style: "width:320px",
        DraggableGrid {
            rows: vec![
                vec![cell("a", "A")],
                vec![cell("b", "B"), cell("c", "C"), cell("d", "D")],
                vec![],
                vec![cell("e", "E")],
            ],
            locked_keys: vec!["b".to_string()],
        }
    }
}
```

Una fila vacía sigue reclamando una columna (`draggable_grid_col_count`) para que su marcador de inserción y su `flex-basis` mantengan la fila legible; una fila vacía tampoco posee índice lineal, así que `draggable_grid_address_at(&[[], [a]], 0)` es `(1, 0)`. El slot `handle` sustituye el agarre en cada celda, y `class` se añade a la raíz. Aquí no hay elección de eje: una cuadrícula tiene dos.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `rows` | `Array as PropType<GridItem[][]>` | — | ✓ |
| `lockedKeys` | `Array as PropType<string[]>` | `() => []` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `reorder` | `GridCellAddress, GridCellAddress` |

### Rust

**Propiedades** — `DraggableGrid`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `rows` | `Vec<Vec<DraggableGridItem>>` | `[]` | The rows of cells, in render order (Vue: `rows`, required). |
| `locked_keys` | `Vec<String>` | `[]` | Cell keys that may not start a drag (Vue: `lockedKeys`). |
| `dragging_key` | `Option<String>` | `None` | CONTROLLED: the key of the cell being dragged (Vue: `drag.from`). |
| `placeholder` | `Option<DraggableGridAddress>` | `None` | CONTROLLED: the placeholder slot (Vue: `drag.placeholder`). |
| `handle` | `Option<Element>` | `None` | Custom grip glyph (Vue: the `handle` slot, one glyph for every row). |
| `class` | `String` | `""` | Extra class appended to the root (Vue merges the fallthrough class). |
| `on_drag_start` | `Option<EventHandler<DraggableGridDrag>>` | `None` | Fires when a press starts a drag candidate (Vue: `onPointerDown`). |
| `on_drag_over` | `Option<EventHandler<DraggableGridAddress>>` | `None` | Fires with the cell the pointer entered (Vue: the recomputed placeholder). |
| `on_drop` | `Option<EventHandler<DraggableGridDrop>>` | `None` | Fires with Vue's `reorder(from, to)` payload when the drop is real. |
| `on_drag_end` | `Option<EventHandler<DraggableGridDrag>>` | `None` | Fires when a drag is released (Vue: `drag.value = null`). |

<!-- api:end -->

## Accesibilidad

- La cuadrícula es una **disposición puramente visual**: sin `role`, sin `aria-label`, y las celdas son `div`s simples con un dibujo como agarre. Los lectores de pantalla ven el contenido de las celdas en orden de DOM y nada más, así que si el orden de las celdas transporta significado, refléjelo en su propio marcado (una lista anidada, o controles etiquetados) en lugar de confiar en este componente.
- El agarre es decoración sin rol y sin tabindex, y el gesto de reordenación es solo de puntero. Ofrezca una ruta de teclado en el contenido de su celda —botones arriba / izquierda / derecha / abajo, un menú «mover», o un ordenar mediante selector— cuando reordenar sea un requisito y no una comodidad.
- Las celdas bloqueadas (`lockedKeys`) solo se marcan con `data-locked` y un agarre oculto; el estado no llega a la tecnología de asistencia. Dígalo en el contenido propio de la celda, o deshabilite también los controles de movimiento por teclado de la celda.
- El arrastre no produce ningún anuncio: la atenuación, los bordes y la fantasma son visuales. Anuncie la soltada en una región viva si la reordenación forma parte de una tarea, y mantenga el foco en un control de dentro de la celda movida.
- Fijar la capacidad de fila en tres es una convención de disposición, no semántica: una fila que contiene más celdas que `MAX_COLS` simplemente no puede dejarse para un añadido de siguiente fila, y la redirección fantasma nunca se dispara para ella.

## Componentes relacionados

- [DraggableList](./draggable-list.md) — el hermano de una sola columna, con un marcador de bloqueo que la lista convierte en un carril de agarre colapsado.
- [Masonry](./masonry.md) — un mosaico estático, cuando los mosaicos nunca se mueven.
- [Table](./table.md) — el contenedor de filas para datos tabulares.
- [FilterBar](./filter-bar.md) — la tira encima de un tablero o de una plantilla.
