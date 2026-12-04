---
title: DraggableList Lista arrastrable
icon: grip
component:
  layer: layer2
  group: tables-lists
  order: 80
  vue: HkDraggableList
  rust: DraggableList
---

# DraggableList Lista arrastrable

`HkDraggableList` es una lista reordenable: una columna `role="list"` de filas, cada una con un agarre en su borde inicial y un carril de acciones al final, donde pulsar y mover entrega al host un orden nuevo en lugar de animar uno por sí misma. Posee el gesto (umbral, fantasma, marcador de posición, guarda de clic) y el marcado; el orden de las filas sigue siendo el array del host.

- Recurra a ella cuando los objetos tengan un orden que el usuario pueda cambiar: una escalera de factores, el orden de columnas de una vista guardada, una cola de tareas. Para una lista que nadie reordena, [ListRow](./list-row.md) o [Table](./table.md) es más simple; para una cuadrícula de mosaicos reordenada en dos dimensiones, [DraggableGrid](./draggable-grid.md).
- El componente **nunca reordena sus propias props**. `reorder(fromIndex, toIndex)` es una petición: el host la aplica a su array y le devuelve el nuevo, así que cada reordenación es una única escritura deshacible.
- Los filtros por encima de la lista pertenecen a [FilterBar](./filter-bar.md) o [FilterTrigger](./filter-trigger.md); esta página cubre solo la lista.

## Importación

```tsx
import { HkDraggableList, type DragListItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DraggableList, DraggableListItem, DraggableListDrag, DraggableListDrop
use hikari_components::prelude::*; // DraggableListProps, rsx!, VNode
```

La forma en Rust es una función simple, `DraggableList(DraggableListProps { … })`, alimentada por `DraggableListItem::new(key, content)` (más `.with_actions(…)`). Dentro de `rsx!` `items`, `locked_keys` y `class` pueden omitirse; las dos props de arrastre son `Option`s y valen por defecto «asentado».

## Filas, claves y el ciclo de vida del arrastre

Un elemento es `{ key, locked?, … }`: `key` es la identidad de la fila (su clave de parche y lo que informan los manejadores de eventos), `locked` se acepta pero nunca se lee: el bloqueo se expresa solo con `lockedKeys`. El cuerpo de la fila y el carril de acciones vienen de los slots `item` y `actions` (`{ item, index, locked }` cada uno). Las filas son `role="listitem"` dentro de `role="list"`, y el nombre accesible de la lista es `label` (`aria-label`); sin él la lista sigue siendo una lista, solo sin nombre.

Un arrastre fija tres cosas visibles. La **fila de origen** pasa a `data-dragging="true"` (atenuada); la raíz pasa a `data-dragging=""` mientras el gesto está vivo; la fila **bajo el marcador de posición** lleva `data-placeholder="before"` cuando está por encima del origen y `after` cuando está por debajo: el borde es el hueco al que la fila se moverá. Las filas bloqueadas pasan a `data-locked="true"` y ocultan su agarre (`data-hidden`), manteniendo el carril reservado para que las columnas de contenido sigan alineadas. Cuando todas las filas están bloqueadas la raíz lleva `data-all-locked="true"` y la hoja colapsa el carril: una lista que no puede reordenarse no debería mostrar agarres que no hacen nada.

El orden solo cambia en la escritura del host: `reorder(from, to)` se dispara al soltar, y solo cuando el marcador de posición se movió de la fila de origen.

```hikari tsx
import { HkDraggableList, type DragListItem } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const items = ref([
  { key: "density", title: "Density" },
  { key: "region", title: "Region" },
  { key: "tier", title: "Tier" },
  { key: "tenant", title: "Tenant", locked: true },
]);

export default () => (
  <div style={frame}>
    <HkDraggableList
      items={items.value}
      lockedKeys={["tenant"]}
      label="Panel order"
      onReorder={(fromIndex: number, toIndex: number) => {
        const next = items.value.slice();
        const [moved] = next.splice(fromIndex, 1);
        next.splice(toIndex, 0, moved);
        items.value = next;
      }}
    >
      {{
        item: ({ item }: { item: DragListItem }) => <span>{String(item.title)}</span>,
      }}
    </HkDraggableList>
    <p>Order: {items.value.map((item) => item.title).join(" · ")}</p>
  </div>
);
```

```hikari rust
fn row(key: &str, title: &str) -> DraggableListItem {
    DraggableListItem::new(
        key,
        rsx! { span { "{title}" } },
    )
}

rsx! {
    div { style: "width:360px",
        DraggableList {
            items: vec![
                row("density", "Density"),
                row("region", "Region"),
                row("tier", "Tier"),
                row("tenant", "Tenant"),
            ],
            locked_keys: vec!["tenant".to_string()],
            label: Some("Panel order".to_string()),
        }
    }
}
```

**El arrastre mismo no puede mostrarse en la tarjeta de Rust.** El espejo no tiene motor de puntero: arrastre las filas TSX y la lista se reordena porque el host aplicó `reorder`; la tarjeta de Rust es una instantánea asentada de la misma lista, y su `rsx!` nunca ejecuta un gesto. El lado de Rust pinta el *estado* del arrastre a partir de props (abajo), así que una vista previa estática es todo lo que puede ser.

## La forma de Rust: un espejo de estado, no un motor

`DraggableList` renderiza el mismo DOM que `HkDraggableList` renderiza a mitad de arrastre, pero a partir de props en lugar de un gesto. `dragging_index` es el `drag.fromIndex` de Vue, `placeholder_index` es el `drag.placeholderIndex`, y dejar `placeholder_index` sin definir conserva el valor predeterminado propio de Vue: el marcador de posición empieza en la fila de origen. Cada punto que Vue observa con una medición del DOM es aquí o bien una devolución de llamada o bien una función pura: `on_drag_start` se dispara con la pulsación de la fila, `on_drag_over` con la fila en la que entra el puntero (la propia prueba de impacto del navegador), y `draggable_list_placeholder_for` vuelve a ejecutar el recorrido por puntos medios de Vue a partir de puntos medios medidos que suministra el host. La captura de puntero, el fantasma clonado (`div.hk-draggable-list-ghost` no se renderiza: sus reglas de hoja sí se registran, así que una superposición del host que opte por la clase pinta igual), la histéresis de armado de 5px (`draggable_list_armed`) y el tragado de clic de 300ms (`draggable_list_swallow_click`, con la marca de tiempo que guarda el host) son del host, porque ninguno de ellos puede vivir en un espejo que no guarda nada.

```hikari tsx
import { HkDraggableList, type DragListItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "320px" };
const rows: DragListItem[] = [
  { key: "a", title: "Alpha" },
  { key: "b", title: "Bravo" },
  { key: "c", title: "Charlie" },
];

export default () => (
  <div style={frame}>
    <HkDraggableList items={rows} label="Settled">
      {{ item: ({ item }: { item: DragListItem }) => <span>{String(item.title)}</span> }}
    </HkDraggableList>
  </div>
);
```

```hikari rust
fn row(key: &str, title: &str) -> DraggableListItem {
    DraggableListItem::new(key, rsx! { span { "{title}" } })
}

rsx! {
    div { style: "width:320px",
        div { style: "display:grid;gap:12px",
            DraggableList {
                items: vec![row("a", "Alpha"), row("b", "Bravo"), row("c", "Charlie")],
                label: Some("Settled".to_string()),
            }
            DraggableList {
                items: vec![row("a", "Alpha"), row("b", "Bravo"), row("c", "Charlie")],
                label: Some("Mid-drag, row 0 dragged onto row 2".to_string()),
                dragging_index: Some(0),
                placeholder_index: Some(2),
            }
        }
    }
}
```

La segunda lista de Rust es el estado al que la tarjeta TSX solo llega arrastrando: la fila 0 es el origen atenuado y la fila 2 escribe `data-placeholder="after"`. Ambas tarjetas muestran **primero la misma lista asentada**; en el lado de Rust una instantánea equivalente es todo lo disponible, así que un lector que compare las dos debería arrastrar la primera lista TSX y mirar la segunda lista de Rust.

## Bloqueo, el carril del agarre y filas con forma de host

Tres cosas deciden qué puede mostrar una fila. `lockedKeys` es el único canal de bloqueo (con coincidencia por clave), y cambia tres superficies a la vez: el `data-locked` de la fila, su agarre oculto y el marcador de raíz de todo bloqueado. El slot `handle` sustituye el agarre predeterminado en cada fila: páselo para dibujar un glifo distinto, no para mover el agarre, cuyo carril es fijo para que las filas sigan alineadas. El slot `actions` se renderiza en un carril junto al contenido (nunca dentro de él), así que una fila conserva un cuerpo a todo el ancho sean los botones que sean, y las filas bloqueadas pueden seguir llevando acciones.

`axis="horizontal"` dispone las filas en una fila que nunca ajusta y cambia solo la geometría del puntero: el armado lee `|dx|` en lugar de la hipotenusa, el fantasma sigue ambos ejes, y el marcador de posición compara puntos medios horizontales. Los roles, los slots, el carril reservado y el contrato de confirmación al soltar son idénticos en ambos ejes. `class` se añade después de la clase raíz propia del componente; el carril de contenido es cosa del host estilizarlo.

```hikari tsx
import { HkDraggableList, type DragListItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const rows: DragListItem[] = [
  { key: "left", title: "Left" },
  { key: "center", title: "Center" },
  { key: "right", title: "Right" },
];

export default () => (
  <div style={frame}>
    <HkDraggableList items={rows} axis="horizontal" label="Column order">
      {{
        item: ({ item }: { item: DragListItem }) => <span>{String(item.title)}</span>,
        actions: ({ item }: { item: DragListItem }) => <button type="button">{`Toggle ${String(item.title)}`}</button>,
      }}
    </HkDraggableList>
  </div>
);
```

```hikari rust
fn cell(key: &str, title: &str) -> DraggableListItem {
    DraggableListItem::new(key, rsx! { span { "{title}" } }).with_actions(rsx! {
        button { "{format!("Toggle {title}")}" }
    })
}

rsx! {
    div { style: "width:420px",
        DraggableList {
            items: vec![cell("left", "Left"), cell("center", "Center"), cell("right", "Right")],
            label: Some("Column order".to_string()),
        }
    }
}
```

El carril final es por elemento en Rust (`DraggableListItem::actions`) donde el de Vue es un único slot a nivel de componente: rellene todos los elementos y el DOM es idéntico byte a byte, no rellene ninguno y coincide con la salida sin slot de Vue, y el caso mixto —imposible en Vue— renderiza el carril solo donde se dio. `axis` no tiene contrapartida en Rust; el espejo es la lista vertical, y su slot `handle` es el único agarre para todas las filas.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `items` | `Array as PropType<DragListItem[]>` | — | ✓ |
| `lockedKeys` | `Array as PropType<string[]>` | `() => []` | — |
| `label` | `String` | `undefined` | — |
| `axis` | <code>String as PropType&lt;"vertical" &#124; "horizontal"&gt;</code> | `"vertical"` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `reorder` | `number, number` |

### Rust

**Propiedades** — `DraggableList`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `items` | `Vec<DraggableListItem>` | `[]` | The rows, in render order (Vue: `items`, required). |
| `locked_keys` | `Vec<String>` | `[]` | Row keys that may not be dragged (Vue: `lockedKeys`). |
| `label` | `Option<String>` | `None` | The list's accessible name (Vue: `aria-label` on the `role="list"` root; `""` renders no attribute — Vue's <code>props.label &#124;&#124; undefined</code>). |
| `dragging_index` | `Option<usize>` | `None` | CONTROLLED: the source row index (Vue: `drag.fromIndex`). |
| `placeholder_index` | `Option<usize>` | `None` | CONTROLLED: the placeholder row index (Vue: `drag.placeholderIndex`). |
| `handle` | `Option<Element>` | `None` | Custom grip glyph (Vue: the `handle` slot, one glyph for every row). |
| `class` | `String` | `""` | Extra class appended to the root (Vue merges the fallthrough class). |
| `on_drag_start` | `Option<EventHandler<DraggableListDrag>>` | `None` | Fires when a press starts a drag candidate (Vue: `onPointerDown`). |
| `on_drag_over` | `Option<EventHandler<usize>>` | `None` | Fires with the row index the pointer entered (Vue: the recomputed placeholder). |
| `on_drop` | `Option<EventHandler<DraggableListDrop>>` | `None` | Fires with Vue's `reorder(fromIndex, toIndex)` payload when the drop is real. |
| `on_drag_end` | `Option<EventHandler<DraggableListDrag>>` | `None` | Fires when a drag is released (Vue: `drag.value = null`). |

<!-- api:end -->

## Accesibilidad

- La raíz es un `role="list"` y cada fila un `role="listitem"`; la estructura se anuncia tanto si `label` la nombra como si no, así que pase `label` («Panel order») y mantenga significativo el texto propio de las filas.
- El agarre es un dibujo, no un control: no lleva rol, ni nombre, ni tabindex, y es decoración `aria-hidden`. El gesto de reordenación es solo de puntero: un usuario de teclado no tiene equivalente en este componente, así que exponga el mismo cambio de orden mediante sus propios controles (botones de subir / bajar en el slot `actions`, o un agarre en otro widget) cuando el orden importe.
- El estado bloqueado se expresa con `data-locked` y el agarre oculto, no con `aria-disabled`; si el bloqueo debe llegar a la tecnología de asistencia, dígalo en el contenido de la fila o en un `aria-label` en el control propio de la fila.
- Nada del arrastre se anuncia: el fantasma, el borde del marcador de posición y la atenuación del origen son estado visual. Una reordenación se completa en silencio, así que el host debería anunciar el resultado (una región viva cortés, o el foco quedándose en el control propio de la fila movida).

## Componentes relacionados

- [DraggableGrid](./draggable-grid.md) — el mismo gesto sobre filas de celdas, con un slot de añadir y una fila fantasma.
- [ListRow](./list-row.md) — una fila estática, cuando nada se reordena.
- [Table](./table.md) — el contenedor tabular al que alimentan estas listas.
- [FilterBar](./filter-bar.md) — la fila de filtros bajo la que suele estar una lista reordenable.
