---
title: Nodo de árbol
icon: folder-tree
component:
  layer: layer2
  group: trees
  order: 30
  vue: HkTreeNode
  rust: TreeNode
  rust_parts: [TreeNodeArrow, TreeNodeContent, TreeNodeLabel]
---

# TreeNode

`HkTreeNode` en Vue y `TreeNode` en Rust son la misma fila de árbol heredada a ambos lados del límite del crate: un `<li class="hk-tree-node">` ensamblado a mano —una celda de flecha, una franja de contenido sangrada, una etiqueta— más, mientras está abierto, un `<ul class="hk-tree-node-children">` anidado de filas hijas construidas a partir de su propio tipo de datos. La superficie de props son los mismos diez campos en ambas mitades (`nodeKey` / `node_key`, `label`, `nodeChildren` / `node_children`, `icon`, `disabled`, `expanded`, `selected`, `level`, `class`, y el informe de pulsación: el emit `click` de Vue frente al `onclick` de Rust), y la marca de abierto es interna en ambas —`expanded` la siembra una vez y ningún cambio posterior de la prop se lee de vuelta. Es un espejo de paridad heredada: existe para que una página de Rust y una página de Vue dibujen las mismas filas, no para que las superficies nuevas la elijan.

- El árbol al que debería llegar una superficie nueva es [Tree](./tree.md): un componente controlado y dirigido por datos, con `role="tree"`, plegado, selección y un cursor de teclado. `TreeNode` no lleva ninguna de esa maquinaria.
- Una carga JSON renderizada como árbol es [JsonTree](./json-tree.md); una lista muy grande de plana a anidada es [VirtualTree](./virtual-tree.md); reordenar filas con el puntero es [DragDropTree](./drag-drop-tree.md).

## Importación

```tsx
import { HkTreeNode } from "@celestia-island/hikari";
import type { TreeNodeData } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TreeNode, TreeNodeData, TreeNodeArrow, TreeNodeContent, TreeNodeLabel
use hikari_components::prelude::*; // TreeNodeProps, TreeNodeArrowProps, TreeNodeContentProps, TreeNodeLabelProps, rsx!, VNode
```

La forma de Rust son cuatro funciones simples — `TreeNode(TreeNodeProps { … })` más las tres piezas internas, cada una tomando su estructura de props; las cuatro estructuras están en el prelude, mientras que el tipo de datos `TreeNodeData` no, así que un host que construya uno lo importa desde la raíz del crate. Todo campo de `TreeNodeProps` tiene un valor predeterminado salvo `node_key` y `label`, así que dentro de `rsx!` esas dos son las únicas props obligatorias. La forma de Vue es un componente con los mismos campos en la grafía de Vue, y `nodeChildren` toma `TreeNodeData[] | null` — `null` es el `None` de Rust, y un *array vacío* sigue haciendo una fila padre.

## La fila, y el estado que guarda ella misma

Ambas mitades renderizan el mismo esqueleto: la fila es un `li` (Vue) / `li` (Rust) con `role="treeitem"`, `data-node-key`, `data-level`, y `hk-tree-node-parent` añadido cuando se le entregó un `node_children`, más `hk-tree-node-selected` / `hk-tree-node-disabled` a partir de las marcas. La franja de contenido dentro de ella (`div.hk-tree-node-content`) es dueña de la pulsación: en un padre alterna la señal de abierto e informa del clic (`click` / `onclick`); la celda de flecha dentro de ella alterna la misma señal con `stop_propagation`, así que una pulsación del cheurón nunca es una pulsación de la fila. Una fila deshabilitada se traga ambas, y su flecha se renderiza como un `span.hk-tree-node-arrow-placeholder` vacío.

Los atributos de estado son el único lugar donde las mitades aún difieren visiblemente — un defecto que carga la mitad de Rust y que la mitad de Vue no reproduce: Rust escribe los tres atributos mediante claves de `rsx!` que se quedan en **snake_case**, así que el marcado lleva `aria_expanded` / `aria_selected` / `aria_disabled`, que la tecnología de asistencia no lee. El `aria_hidden` del cheurón tenía el mismo problema y **fue corregido** en [#1833](https://github.com/celestia-island/hikari/pull/1833) — el cheurón ahora se oculta de la tecnología de asistencia igual que su homólogo de Vue. `data-level` nunca fue parte del defecto: el escritor de atributos hace pasar el `usize` por su camino entero y emite la profundidad **real** tal cual — una fila anidada lleva `data-level="1"` — justo lo que la mitad de Vue escribe en `data-level` (verificado contra la instantánea renderizada). El canal de profundidad y la sangría, por tanto, son compartidos: `data-level` más el `padding-left: level * 24px` en línea de la franja de contenido. Traten las tres grafías con guion bajo como fallos que arreglar en ese componente, no como contrato.

La marca de abierto es **interna**: `expanded` la siembra (`use_signal(|| props.expanded)` en Rust, `ref(props.expanded)` en Vue) y la flecha y la franja de contenido alternan cada una esa misma celda — así que un host puede fijar el estado inicial pero no leerlo de vuelta, y no hay evento que informe de un plegado. Los hijos se construyen a partir de `node_children` en `level + 1`, y la recursión lleva solo los campos de datos: el `icon`, el `expanded`, el `selected` y el informe de pulsación del padre se descartan, así que una fila anidada siempre está cerrada hasta que alguien la pulsa.

```hikari tsx
import { HkTreeNode } from "@celestia-island/hikari";
import type { TreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const children: TreeNodeData[] = [
  { key: "app-api", label: "API", children: null, disabled: false },
  { key: "app-worker", label: "Worker", children: null, disabled: false },
];
const tree: CSSProperties = { display: "grid", gap: "4px", maxWidth: "360px" };

export default () => (
  <ul role="tree" style={tree}>
    <HkTreeNode nodeKey="app" label="App" nodeChildren={children} expanded />
    <HkTreeNode nodeKey="docs" label="Docs" expanded />
  </ul>
);
```

```hikari rust
let children = vec![
    TreeNodeData { key: "app-api".to_string(), label: "API".to_string(), children: None, disabled: false },
    TreeNodeData { key: "app-worker".to_string(), label: "Worker".to_string(), children: None, disabled: false },
];
rsx! {
    ul { role: "tree",
        TreeNode {
            node_key: "app".to_string(),
            label: "App".to_string(),
            node_children: Some(children),
            expanded: true,
        }
        TreeNode {
            node_key: "docs".to_string(),
            label: "Docs".to_string(),
            expanded: true,
        }
    }
}
```

La instantánea es un fotograma fijo: `expanded: true` dibuja el estado abierto y no se ejecuta ninguna pulsación.

## El icono, la etiqueta y las tres piezas internas

`icon` toma un elemento renderizado en Rust (`Option<Element>`) y un componente en Vue (`PropType<Component>`); en cualquier caso aterriza dentro de `span.hk-tree-node-icon` antes de la etiqueta. `TreeNodeLabel` —la mitad de la etiqueta— es un **fragmento** de dos spans: la celda del icono (solo cuando se pasó un icono) y `span.hk-tree-node-label` con el texto. No aporta envoltorio propio, y ninguna de las mitades inventa uno.

`TreeNodeArrow` es la celda del cheurón: habilitada, renderiza `span.hk-tree-node-arrow` (más `hk-tree-node-arrow-expanded` mientras está abierto) sosteniendo un cheurón de 14px —apuntando **hacia abajo** cuando está abierto y **hacia la derecha** cuando está cerrado, lo cual la hoja de Vue pinta como una rotación del mismo glifo— y pone `"aria-hidden": "true"` en el span (esta grafía con guion bajo **fue corregida** en [#1833](https://github.com/celestia-island/hikari/pull/1833)) y detiene la propagación antes de alternar. Deshabilitada, ambas mitades renderizan el span de marcador de posición y no cablean ningún manejador, y por eso una fila deshabilitada no tiene cheurón que pulsar. `TreeNodeContent` es la franja de la fila: `div.hk-tree-node-content`, `padding-left: {level * 24}px`, y `hi-tree-node-disabled` cuando está deshabilitada (el prefijo `hi-` es la grafía del propio fuente, no una errata aquí —el espejo de Vue lleva la misma clase literal en la franja).

```hikari tsx
import { HkTreeNode } from "@celestia-island/hikari";
import { Package } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const tree: CSSProperties = { display: "grid", gap: "4px", maxWidth: "360px" };

export default () => (
  <ul role="tree" style={tree}>
    <HkTreeNode
      nodeKey="app"
      label="App"
      icon={Package}
      nodeChildren={[{ key: "app-api", label: "API", children: null, disabled: false }]}
      expanded
    />
    <HkTreeNode nodeKey="archive" label="Archive" icon={Package} disabled level={1} />
  </ul>
);
```

```hikari rust
let icon = rsx! { Icon { icon: MdiIcon::Package, size: 16 } };
rsx! {
    ul { role: "tree",
        TreeNode {
            node_key: "app".to_string(),
            label: "App".to_string(),
            icon: Some(icon.clone()),
            node_children: Some(vec![
                TreeNodeData { key: "app-api".to_string(), label: "API".to_string(), children: None, disabled: false },
            ]),
            expanded: true,
        }
        TreeNode {
            node_key: "archive".to_string(),
            label: "Archive".to_string(),
            icon: Some(icon),
            disabled: true,
            level: 1,
        }
    }
}
```

## Usar las piezas por separado (la mitad de Rust)

Las tres piezas internas son públicas y construibles por su cuenta en Rust —un host que quiera otra gramática de fila (una sangría más gruesa, una etiqueta sin cheurón) puede montar `TreeNodeContent` + `TreeNodeLabel` él mismo—. El espejo de Vue las renderiza en línea y no exporta piezas separadas, así que esta es una vía solo de Rust. Dos cosas que saber antes de hacerlo:

- `TreeNodeContent.onclick` y `TreeNodeArrow.onclick` **no son opcionales**: `EventHandler<MouseEvent>` sin `Option`, así que una llamada `rsx!` debe pasar un manejador **desnudo** — `onclick: noop.clone()`, no `Some(…)`. Cada tipo tiene además un `Default` escrito a mano que instala un manejador vacío, así que `..Default::default()` los rellena.
- `TreeNodeContent.children` es opcional, y `TreeNodeLabel.label` es **obligatoria** —una fila de etiqueta construida sin ella no compila.

El resultado ya no es un `TreeNode`: la clase de padre, `data-node-key`, `data-level` y los tres atributos ARIA vienen del `<li>` exterior, así que una fila hecha a mano los pierde todos y con ellos la poca semántica que el componente tenía.

```hikari rust
let noop = EventHandler::new(|_event: MouseEvent| {});
rsx! {
    div { style: "display:grid;gap:8px",
        TreeNodeArrow { expanded: false, onclick: noop.clone() }
        TreeNodeArrow { expanded: true, onclick: noop.clone() }
        TreeNodeArrow { disabled: true, onclick: noop.clone() }
        TreeNodeContent {
            level: 1,
            onclick: noop.clone(),
            TreeNodeLabel { label: "Node label".to_string() }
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
| `nodeKey` | `String` | — | ✓ |
| `label` | `String` | — | ✓ |
| `nodeChildren` | <code>Object as PropType&lt;TreeNodeData[] &#124; null&gt;</code> | `null` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `expanded` | `Boolean` | `false` | — |
| `selected` | `Boolean` | `false` | — |
| `level` | `Number` | `0` | — |
| `class` | `String` | `""` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**Propiedades** — `TreeNode`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `node_key` | `String` | `""` | — |
| `label` | `String` | `""` | — |
| `node_children` | `Option<Vec<TreeNodeData>>` | `None` | — |
| `icon` | `Option<Element>` | `None` | — |
| `disabled` | `bool` | `false` | — |
| `expanded` | `bool` | `false` | — |
| `selected` | `bool` | `false` | — |
| `level` | `usize` | `0` | — |
| `class` | `String` | `""` | — |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | — |


**Propiedades** — `TreeNodeArrow`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `expanded` | `bool` | `false` | — |
| `disabled` | `bool` | `false` | — |
| `class` | `String` | `String::new()` | — |
| `onclick` | `EventHandler<MouseEvent>` | <code>EventHandler::new(&#124;_&#124; {})</code> | — |


**Propiedades** — `TreeNodeContent`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `level` | `usize` | `0` | — |
| `disabled` | `bool` | `false` | — |
| `class` | `String` | `String::new()` | — |
| `onclick` | `EventHandler<MouseEvent>` | <code>EventHandler::new(&#124;_&#124; {})</code> | — |
| `children` | `Element` | `VNode::empty()` | — |


**Propiedades** — `TreeNodeLabel`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `label` | `String` | `""` | — |
| `icon` | `Option<Element>` | `None` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accesibilidad

- El `li` es `role="treeitem"` pero su contenedor es el marcado del host: ninguna mitad emite un `role="tree"` propio, y el `ul` de hijos es `role="group"` solo mientras está abierto. Envuelva el nivel superior usted mismo y ponga `aria-label` en ese envoltorio, porque nada en el componente nombra el árbol.
- **Las mitades difieren en lo que ve un lector de pantalla.** La mitad de Vue escribe `aria-expanded` / `aria-selected` / `aria-disabled` correctos; las claves de atributo de la mitad de Rust se degradan a `aria_expanded` / `aria_selected` / `aria_disabled`, así que ninguna tecnología de asistencia lee su estado. El `aria_hidden` del cheurón **fue corregido** en [#1833](https://github.com/celestia-island/hikari/pull/1833), y el glifo ya no se filtra como un elemento sin etiqueta. `data-level` lleva la profundidad real en **ambas** mitades (Rust renderiza el `usize` tal cual — una fila anidada se lee `data-level="1"`); `aria-level` no lo escribe ninguna.
- `data-node-key` es el único asidero estable que un host tiene sobre una fila, porque ninguna mitad escribe un `id`; el cableado tipo `aria-activedescendant` es imposible por la misma razón.
- **No existe vía de teclado en ninguna mitad.** El `li` no es enfocable y la franja de contenido es un `div` simple con un manejador de clic: ni `tabindex`, ni atajos de tecla, ni cursor móvil. `Tree` añade exactamente esto (`role="tree"`, `tabindex="0"`, `aria-activedescendant`, teclas de flecha); migrar es la vía para tener acceso por teclado.
- Lo deshabilitado no se anuncia en ningún sitio: la fila sigue siendo pulsable en sentido del DOM —el manejador comprueba la marca en lugar del navegador— y el `pointer-events: none` de la hoja de Vue sobre la franja es pintura, no semántica.

## Componentes relacionados

- [Tree](./tree.md) — el árbol compatible en ambos lenguajes; el objetivo de migración de este componente.
- [JsonTree](./json-tree.md) — una carga JSON como árbol desplegable.
- [VirtualTree](./virtual-tree.md) — el árbol aplanador heredado para grandes conjuntos de datos.
- [DragDropTree](./drag-drop-tree.md) — la superficie heredada de reordenación por puntero para filas de árbol.
