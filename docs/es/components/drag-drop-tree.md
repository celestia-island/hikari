---
title: Árbol de arrastrar y soltar (heredado)
icon: arrow-up-down
component:
  layer: layer2
  group: trees
  order: 60
  rust: DragDropTree
---

# DragDropTree (heredado)

`DragDropTree` es una superficie de migración heredada: la superficie de reordenación de árbol por ratón del crate de Rust. Renderiza un `div.hk-drag-drop-tree` de filas (`div.hk-drag-node`, cada una con un asa `⋮⋮`, un título y sus hijos anidados un nivel más profundo), y convierte una pulsación y suelta entre filas en un evento de drop. `packages/vue/src` no incluye contrapartida; la superficie de reordenación de la biblioteca de Vue es una lista plana arrastrable, no un árbol.

`RenderDragNode`, la fila recursiva de nodo, es donde viven la pulsación, el fantasma y la línea de drop, pero es una `#[component] fn` privada, no parte de la superficie pública: su estructura de props `RenderDragNodeProps` se reexporta y está en el prelude, mientras la función misma solo puede nombrarse desde dentro del crate, así que un host no puede llamarla ni envolverla.

- **Esto es un gesto de ratón, no un arrastre nativo HTML5.** Las filas ya no llevan `draggable`; la reordenación está enlazada a `mousedown` / `mousemove` / `mouseenter` / `mouseleave` / `mouseup` (véase «El gesto»). La interoperabilidad con el arrastre nativo, la imagen de arrastre del navegador y la reordenación táctil se fueron con él: son consecuencias documentadas, no cableado que falte.
- El árbol es una **vista más una notificación de reordenación**, no un mutador de datos: nunca reescribe `data`. El host aplica el movimiento y vuelve a renderizar.
- Para un árbol simple sin reordenación, use [Tree](./tree.md); para el marcado heredado de nodo, [TreeNode](./tree-node.md).

## Importación

```rust
use hikari_components::*;          // DragDropTree, DragTreeNodeData, DragDropTreeProps, RenderDragNodeProps,
                                   // DropTarget, DropEvent, DropPosition, DragLeaveAction,
                                   // drag_press_armed, drag_leave_action, drag_commit_drop, drag_drop_moves
use hikari_components::prelude::*; // DragDropTreeProps, RenderDragNodeProps, rsx!, VNode
```

`DragDropTree` es una función simple, `DragDropTree(DragDropTreeProps { … })`. Dentro de `rsx!` toda prop puede omitirse salvo `data`: `draggable` y `drop_allowed` valen `true`, y las tres devoluciones de llamada `None`. `DragTreeNodeData` es una estructura `#[define_props]` cuyos valores predeterminados están todos vacíos, así que `..Default::default()` funciona cuando solo necesita `item_key` y `title`.

## El gesto

Una reordenación es un gesto de **dos pasos**. `mousedown` en una fila solo *registra* la pulsación (`item_key`, `client_x`, `client_y`) en un `thread_local` a nivel de módulo; el arrastre no se publica hasta que el puntero pasa de `DRAG_ARM_PX` (5px, estrictamente más de 5): `drag_press_armed` es la regla, y se dispara desde el `mousemove` de la fila *o* desde `mouseenter`, porque un movimiento rápido puede sacar la fila de origen antes de que aterrice en ella un evento de movimiento. Solo en ese momento aparece el fantasma, se escribe la clave arrastrada y se dispara `allow_drag` con `(key, true)`.

`mouseenter` en otra fila la ilumina (`hk-drag-node-drag-over`) y dibuja `div.hk-drop-line` bajo ella; `mouseleave` limpia la iluminación. `mouseup` confirma: la fila detiene la propagación, ignora cualquier botón que no sea el primario, y llama a `drag_commit_drop`, que —siempre que el destino sea una fila **distinta** (`drag_drop_moves` rechaza `from == to`, así que una suelta sobre la fila de origen es un clic, no una reordenación)— dispara `allow_drop` y después `on_drop` con un `DropEvent`, y retira el gesto en cualquiera de los dos casos.

Una suelta sobre el relleno del árbol o fuera del árbol la retira el `mouseup` / `mouseleave` de la raíz, el borde más cercano que posee un componente frente al `pointerup` de nivel de documento de Vue; `drag_leave_action` es la regla tras la vía de salida.

```hikari rust
let data = vec![
    DragTreeNodeData {
        item_key: "alpha".to_string(),
        title: "Alpha".to_string(),
        node_children: vec![
            DragTreeNodeData { item_key: "beta".to_string(), title: "Beta".to_string(), ..Default::default() },
        ],
        ..Default::default()
    },
    DragTreeNodeData { item_key: "gamma".to_string(), title: "Gamma".to_string(), ..Default::default() },
];
rsx! {
    DragDropTree { data, class: String::new() }
}
```

La instantánea es un fotograma fijo: las filas y sus asas se dibujan, y no existe estado de gesto porque no corrió ningún manejador.

## Posición de drop, y qué informa de verdad una suelta

`DropPosition` tiene tres valores (`Before`, `After`, `Inside`, siendo el primero el predeterminado) y `DropTarget` lleva `{ target_key, position }`, pero la vía de confirmación **codifica `DropPosition::Inside`** para cada suelta que emite. Las otras dos variantes del enum nunca las produce este componente, así que un host no puede construir «insertar arriba / abajo» solo desde `on_drop`; la posición informada dice siempre «dentro del destino». `allow_drop` se dispara primero (una notificación: su manejador devuelve unit, así que no puede vetar), y después `on_drop`.

`allow_drag` tiene la misma forma: es una notificación en el momento de armar, no una comprobación de permiso. Una fila que no deba iniciar un arrastre se rechaza con `draggable: false` en el árbol o `disabled` en el nodo (el manejador de pulsación comprueba ambos antes de registrar nada), no devolviendo desde la devolución de llamada.

```hikari rust
let calls = EventHandler::new(|_event: DropEvent| {});
let allowed = EventHandler::new(|_target: (DropTarget, bool)| {});
let data = vec![
    DragTreeNodeData { item_key: "alpha".to_string(), title: "Alpha".to_string(), ..Default::default() },
    DragTreeNodeData { item_key: "beta".to_string(), title: "Beta".to_string(), ..Default::default() },
];
rsx! {
    div { style: "display:grid;gap:16px;max-width:320px",
        DragDropTree {
            data: data.clone(),
            on_drop: Some(calls.clone()),
            class: String::new(),
        }
        DragDropTree {
            data,
            draggable: false,
            drop_allowed: false,
            allow_drag: Some(EventHandler::new(|_pair: (String, bool)| {})),
            allow_drop: Some(allowed.clone()),
            on_drop: Some(calls.clone()),
            class: String::new(),
        }
    }
}
```

La instantánea es un fotograma fijo: muestra las mismas filas con el gesto deshabilitado. Con `draggable: false` el glifo `⋮⋮` desaparece de todas las asas (está condicionado a `draggable` y a que el nodo no esté deshabilitado), mientras las filas y los hijos siguen renderizándose, así que el segundo árbol se lee como una lista simple, que es exactamente la forma para la que sirve esta marca.

## Filas, asas y profundidad

Cada nodo es un `div.hk-drag-node` (más `hk-drag-node-dragging` / `-drag-over` / `-disabled`), que contiene `div.hk-drag-handle` → el glifo `⋮⋮` (solo cuando `draggable` y no `disabled`) → `div.hk-node-content` con el título, y, mientras se arrastra, un `div.hk-drag-ghost`. Los hijos van en `div.hk-node-children`, sangrado por el `--hi-drag-indent` de la hoja (24px).

El anidamiento lo lleva `depth`, pero nada visible lo consume: la hoja sangra mediante los envoltorios anidados `.hk-node-children`, y `depth` solo viaja por la recursión (no se escribe en el marcado). Un nodo `disabled` se atenúa, toma `cursor: not-allowed` y —por la regla de la hoja— `pointer-events: none`, lo que saca de alcance del puntero todo su subárbol, no solo el nodo.

El árbol no está aplanado ni es plegable: cada nodo renderiza sus hijos incondicionalmente, así que un árbol grande se renderiza entero y no puede colapsarse.

```hikari rust
let data = vec![
    DragTreeNodeData {
        item_key: "root".to_string(),
        title: "Root".to_string(),
        node_children: vec![
            DragTreeNodeData {
                item_key: "child".to_string(),
                title: "Child".to_string(),
                node_children: vec![
                    DragTreeNodeData { item_key: "grandchild".to_string(), title: "Grandchild".to_string(), ..Default::default() },
                ],
                ..Default::default()
            },
            DragTreeNodeData { item_key: "off".to_string(), title: "Disabled".to_string(), disabled: true, ..Default::default() },
        ],
        ..Default::default()
    },
];
rsx! {
    DragDropTree { data, class: "host-drag".to_string() }
}
```

<!-- api:start -->
## API

### Rust

**Propiedades** — `DragDropTree`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `data` | `Vec<DragTreeNodeData>` | `[]` | — |
| `draggable` | `bool` | `true` | — |
| `drop_allowed` | `bool` | `true` | — |
| `allow_drag` | `Option<EventHandler<(String, bool)>>` | `None` | — |
| `allow_drop` | `Option<EventHandler<(DropTarget, bool)>>` | `None` | — |
| `on_drop` | `Option<EventHandler<DropEvent>>` | `None` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accesibilidad

- **Toda la superficie es solo de puntero.** Las filas son `div`s: sin `tabindex`, sin rol, sin enlaces de teclado y sin equivalente de «mover arriba / abajo». Un usuario de teclado o de lector de pantalla no puede reordenar nada, ni siquiera enterarse de que existe la reordenación.
- **Sin semántica de árbol.** La raíz `div.hk-drag-drop-tree` no tiene `role="tree"`, las filas no tienen `role="treeitem"` ni `aria-level`, y no hay `aria-grabbed` / `aria-dropeffect` (los dos obsoletos, y ausentes aquí de todos modos). El anidamiento no se anuncia como nada.
- **Sin anuncio vivo del gesto.** El fantasma, la línea de drop y la iluminación son `div`s solo con clases —sin texto, sin región `aria-live`—, así que un cambio de destino de drop es invisible para un lector de pantalla aunque la fila fuera enfocable.
- El asa `⋮⋮` es texto simple en un `span` sin etiqueta: se lee como dos puntos suspensivos verticales sin explicación, y es el único recurso que dice «esta fila se mueve».
- Un nodo `disabled` se atenúa y es inerte al puntero, pero nada anuncia el estado; la clase `hk-drag-node-disabled` es el único portador.
- El gesto también tiene una apertura **solo de puntero** inevitable: armar requiere un `mousemove` de más de 5px, y una pantalla táctil no produce ningún `mousemove`, así que la reordenación no está disponible en dispositivos táctiles.

## Componentes relacionados

- [Tree](./tree.md) — el árbol soportado, con plegado, selección y un cursor de teclado.
- [TreeNode](./tree-node.md) — el marcado heredado de nodo, sin el gesto de reordenación.
- [VirtualTree](./virtual-tree.md) — la ventana de aplanado heredada para árboles grandes.
- `HkDraggableList` — la superficie de reordenación de Vue, para una lista plana; su regla de distancia de armado es la que sigue `DRAG_ARM_PX`.
