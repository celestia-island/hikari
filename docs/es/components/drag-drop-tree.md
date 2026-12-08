---
title: Árbol de arrastrar y soltar
icon: arrow-up-down
component:
  layer: layer2
  group: trees
  order: 60
  vue: HkDragDropTree
  rust: DragDropTree
---

# DragDropTree

`HkDragDropTree` en Vue y `DragDropTree` en Rust son la misma superficie heredada de reordenación de árbol a ambos lados de la frontera del crate: un `div.hk-drag-drop-tree` de filas (`div.hk-drag-node`, cada una con un asa `⋮⋮`, un título y sus hijos anidados un nivel más profundo), donde una pulsación y suelta entre filas se convierte en un `DropEvent`. Ambas mitades ejecutan la **misma máquina de estados movida por el ratón** — una pulsación se registra en `mousedown`, se arma pasado un umbral de 5px, se resalta fila a fila bajo el puntero y se confirma al soltar — y ninguna de las dos mitades usa arrastrar y soltar HTML5 nativo. La superficie de props son los mismos siete campos (`data`, `draggable`, `dropAllowed` / `drop_allowed`, `class` y las tres retrollamadas de gesto `allowDrag` / `allow_drag`, `allowDrop` / `allow_drop`, `onDrop` / `on_drop`), y ambas mitades exportan en torno a ella el mismo vocabulario (`DropTarget`, `DropEvent`, `DropPosition`, `DRAG_ARM_PX`, y las reglas puras `dragPressArmed` / `drag_press_armed`, `dragLeaveAction` / `drag_leave_action`, `dragDropMoves` / `drag_drop_moves`).

- **Esto es un gesto de ratón, no arrastre HTML5 nativo.** Las filas no llevan atributo `draggable` en ninguna de las dos mitades; la reordenación está ligada a `mousedown` / `mousemove` / `mouseenter` / `mouseleave` / `mouseup` (véase «El gesto»). La interoperabilidad con el arrastre nativo, la imagen de arrastre del navegador y la reordenación táctil no están disponibles — consecuencias documentadas del reenlace de la L88 de la mitad de Rust, guardadas fielmente por el espejo.
- El árbol es una **vista más una notificación de reordenación**, no un mutador de datos: nunca reescribe `data`. El movimiento lo aplica y vuelve a renderizar el host.
- Para un árbol sencillo sin reordenación, use [Tree](./tree.md); para el marcado de nodo heredado, [TreeNode](./tree-node.md); para una lista plana con la misma gramática, [HkDraggableList](./draggable-list.md) — es su regla de distancia de armado la que sigue `DRAG_ARM_PX`.

## Importación

```tsx
import {
  HkDragDropTree,
  DRAG_ARM_PX,
  dragPressArmed,
  dragLeaveAction,
  dragDropMoves,
} from "@celestia-island/hikari";
import type {
  DragTreeNodeData,
  DropTarget,
  DropEvent,
  DropPosition,
  DragLeaveAction,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DragDropTree, DragTreeNodeData, DropTarget, DropEvent, DropPosition,
                                   // DragLeaveAction, DRAG_ARM_PX, drag_press_armed, drag_leave_action,
                                   // drag_commit_drop, drag_drop_moves
use hikari_components::prelude::*; // DragDropTreeProps, rsx!, VNode
```

La forma en Rust es una función simple, `DragDropTree(DragDropTreeProps { … })`. Dentro de `rsx!` toda prop puede omitirse salvo `data`: `draggable` y `drop_allowed` valen `true` por defecto, las tres retrollamadas `None`. `DragTreeNodeData` es una estructura `#[define_props]` cuyos valores predeterminados están todos vacíos, así que `..Default::default()` funciona cuando solo necesita `item_key` y `title`. El renderizador recursivo de filas es privado en la mitad de Rust (`RenderDragNode`, no forma parte de la superficie pública); la mitad de Vue renderiza las filas mediante un closure interno de la misma manera, así que ninguna de las dos mitades pide al host que construya las filas.

## El gesto

Una reordenación es un gesto **de dos pasos**, y ambas mitades ejecutan las mismas dos compuertas:

1. **El armado** — un `mousedown` sobre una fila solo *registra* la pulsación (clave, `clientX`, `clientY`); el arrastre no se publica hasta que el puntero se ha movido más allá de `DRAG_ARM_PX` (5px, estrictamente más que 5 — `dragPressArmed` / `drag_press_armed` es la regla, el mismo retorno temprano `Math.hypot(...) <= ARM_PX` que ejecuta `HkDraggableList`). El armado se dispara desde el `mousemove` de la fila **o** desde `mouseenter`, porque un chasquido rápido puede dejar la fila de origen antes de que un evento de movimiento aterrice en ella; la clave de origen siempre viene de la pulsación pendiente, nunca de la fila a la que entró el puntero. Solo en ese momento se alza el fantasma, se escribe la clave arrastrada y `allowDrag` se dispara una vez con `(key, true)` — una notificación, no un veto.
2. **La confirmación** — una soltada sobre la fila donde empezó la pulsación es un CLIC, no una reordenación (`dragDropMoves` / `drag_drop_moves` rechaza `from == to`, el mismo rechazo que aplica la regla de reordenación del selector de cabecera), y retira el gesto **sin** emisión. Una soltada sobre otra fila dispara `allowDrop` y luego `onDrop` con un `DropEvent`, y retira el gesto de cualquier manera.

`mouseenter` sobre una fila la resalta (`hk-drag-node-drag-over`) y dibuja `div.hk-drop-line` debajo mientras `drop_allowed` está activo; `mouseleave` borra el resaltado. Solo el botón principal confirma, y la fila detiene la propagación para que una fila anidada no pueda confirmar una segunda soltada.

Salir de la superficie pasa por el sustituto `window pointerup` (`dragLeaveAction` / `drag_leave_action`): una pulsación pendiente se retira sin más (nada estaba armado), y un arrastre armado se retira a menos que un objetivo de drag-over sobreviviera a la salida — que es lo que limpia un fantasma dejado por una soltada sobre el cromo del SO. El `mouseup` de la raíz retira una soltada que aterrizó en el relleno del árbol.

```hikari tsx
import { HkDragDropTree } from "@celestia-island/hikari";
import type { DragTreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: DragTreeNodeData[] = [
  {
    itemKey: "alpha",
    title: "Alpha",
    nodeChildren: [{ itemKey: "beta", title: "Beta", nodeChildren: [], disabled: false }],
    disabled: false,
  },
  { itemKey: "gamma", title: "Gamma", nodeChildren: [], disabled: false },
];
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };

export default () => (
  <div style={frame}>
    <HkDragDropTree
      data={data}
      onDrop={(e) => console.log(`move ${e.draggedKey} into ${e.targetKey}`)}
    />
  </div>
);
```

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

La instantánea es un fotograma fijo: las filas y sus asas se dibujan, y no existe ningún estado de gesto porque ningún manejador se ejecutó.

## La posición de soltada y lo que una soltada realmente informa

`DropPosition` tiene tres valores (`Before`, `After`, `Inside`) y `DropTarget` lleva `{ targetKey, position }` / `{ target_key, position }` — pero la ruta de confirmación **graba `Inside` a fuego** para cada soltada que emite, en ambas mitades. Las otras dos variantes de la enumeración nunca se producen, así que un host no puede construir «insertar arriba / abajo» a partir del solo `onDrop`; la posición informada siempre dice «dentro del objetivo». `allowDrop` se dispara primero (también una notificación — su manejador no puede vetar), luego `onDrop`.

`allowDrag` tiene la misma forma: es una notificación en el momento del armado, no una comprobación de permiso. Una fila que no debe iniciar un arrastre la rechaza `draggable: false` en el árbol o `disabled: true` en el nodo (el manejador de pulsación comprueba ambos antes de registrar nada), no el valor de retorno de la retrollamada. `drop_allowed: false` / `dropAllowed: false` solo cierra **el resaltado y la línea de soltada** — una soltada aún se confirma.

```hikari tsx
import { HkDragDropTree } from "@celestia-island/hikari";
import type { DragTreeNodeData, DropEvent } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: DragTreeNodeData[] = [
  { itemKey: "alpha", title: "Alpha", nodeChildren: [], disabled: false },
  { itemKey: "beta", title: "Beta", nodeChildren: [], disabled: false },
];
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };

export default () => (
  <div style={frame}>
    <HkDragDropTree data={data} onDrop={(e: DropEvent) => console.log(e.targetKey)} />
    <HkDragDropTree data={data} draggable={false} dropAllowed={false} />
  </div>
);
```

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

Con `draggable: false` el glifo `⋮⋮` desaparece de cada asa (está cerrado sobre `draggable` y sobre que el nodo no esté `disabled`), mientras que las filas y los hijos siguen renderizándose — así que el segundo árbol se lee como una lista plana, que es exactamente la forma para la que existe esta marca.

## Filas, asas y profundidad

Cada nodo es un `div.hk-drag-node` (más `hk-drag-node-dragging` / `-drag-over` / `-disabled`), que contiene `div.hk-drag-handle` → el glifo `⋮⋮` (solo cuando `draggable` y no `disabled`) → `div.hk-node-content` con el título, y, mientras se arrastra, un `div.hk-drag-ghost`. Los hijos van a `div.hk-node-children`, con la sangría del `--hi-drag-indent` de la hoja (24px). Ambas mitades embarcan la misma hoja para este cromo — la mitad de Rust compila la hoja espejo incluida ella misma (`vue-mirror/components/HkDragDropTree.scss`; la antigua `styles/components/drag.scss` se retiró con la ola de espejos), y la mitad de Vue importa precisamente la hoja que refleja — así que el fantasma, la línea de soltada y el muro del desactivado se pintan idénticamente.

El anidamiento lo lleva `depth`, pero nada visible lo consume: la hoja sangra a través de los envoltorios `.hk-node-children` anidados, y `depth` solo baja por la recursión. Un nodo `disabled` se atenúa, obtiene `cursor: not-allowed` y — por la regla de la hoja — `pointer-events: none`, lo que saca de alcance del puntero todo su subárbol, no solo el nodo.

El árbol no se aplana ni se pliega: cada nodo renderiza a sus hijos incondicionalmente, así que un árbol grande se renderiza entero y no puede plegarse.

```hikari tsx
import { HkDragDropTree } from "@celestia-island/hikari";
import type { DragTreeNodeData } from "@celestia-island/hikari";

const data: DragTreeNodeData[] = [
  {
    itemKey: "root",
    title: "Root",
    nodeChildren: [
      {
        itemKey: "child",
        title: "Child",
        nodeChildren: [
          { itemKey: "grandchild", title: "Grandchild", nodeChildren: [], disabled: false },
        ],
        disabled: false,
      },
      { itemKey: "off", title: "Disabled", nodeChildren: [], disabled: true },
    ],
    disabled: false,
  },
];

export default () => <HkDragDropTree data={data} class="host-drag" />;
```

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

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `data` | `Array as PropType<DragTreeNodeData[]>` | — | ✓ |
| `draggable` | `Boolean` | `true` | — |
| `dropAllowed` | `Boolean` | `true` | — |
| `allowDrag` | `Function as PropType<(key: string, ok: boolean) => void>` | `undefined` | — |
| `allowDrop` | `Function as PropType<(target: DropTarget, ok: boolean) => void>` | `undefined` | — |
| `onDrop` | `Function as PropType<(event: DropEvent) => void>` | `undefined` | — |
| `class` | `String` | `""` | — |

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

- **Toda la superficie es solo de puntero, en ambas mitades.** Las filas son `div`s: sin `tabindex`, sin rol, sin atajos de teclado y sin equivalente de «mover arriba / abajo». Un usuario de teclado o de lector de pantalla no puede reordenar nada, ni siquiera puede enterarse de que la reordenación existe.
- **Sin semántica de árbol.** La raíz `div.hk-drag-drop-tree` no tiene `role="tree"`, las filas ni `role="treeitem"` ni `aria-level`, y no hay `aria-grabbed` / `aria-dropeffect` (ambos obsoletos, y ausentes aquí de todos modos). El anidamiento no se anuncia como nada.
- **Sin anuncio vivo del gesto.** El fantasma, la línea de soltada y el resaltado son `div`s solo con clases — sin texto, sin región `aria-live` — así que un cambio de objetivo de soltada es invisible para un lector de pantalla aunque la fila fuera enfocable.
- El asa `⋮⋮` es texto plano en un `span` sin etiqueta: se lee como dos puntos suspensivos verticales sin explicación, y es la única pista que dice «esta fila se mueve».
- Un nodo `disabled` se atenúa y queda inerte al puntero, pero nada anuncia el estado; la clase `hk-drag-node-disabled` es la única portadora.
- El gesto tiene también una **entrada solo de puntero**, inevitable: el armado exige un `mousemove` más allá de 5px, y una pantalla táctil no produce ningún `mousemove`, así que la reordenación no está disponible en dispositivos táctiles. Un host que necesite reordenación táctil necesita otra superficie.

## Componentes relacionados

- [Tree](./tree.md) — el árbol soportado, con plegado, selección y cursor de teclado.
- [TreeNode](./tree-node.md) — el marcado de nodo heredado, sin el gesto de reordenación.
- [VirtualTree](./virtual-tree.md) — el viewport de aplanado heredado para árboles grandes.
- [HkDraggableList](./draggable-list.md) — la superficie de reordenación de Vue para una lista plana; es su regla de distancia de armado la que sigue `DRAG_ARM_PX`.
