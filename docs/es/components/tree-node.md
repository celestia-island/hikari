---
title: Nodo de árbol (heredado)
icon: folder-tree
component:
  layer: layer2
  group: trees
  order: 30
  rust: TreeNode
  rust_parts: [TreeNodeArrow, TreeNodeContent, TreeNodeLabel]
---

# TreeNode (heredado)

`TreeNode` es una superficie de migración heredada: la **fila de árbol ensamblada a mano** del crate de Rust. Una llamada renderiza un `<li class="hk-tree-node">` —celda de flecha, fila de contenido sangrada, etiqueta— más, mientras está abierto, un `<ul class="hk-tree-node-children">` anidado de `TreeNode` hijos construidos a partir de su propio tipo de datos. Sus tres piezas internas también son componentes separados: `TreeNodeArrow` es el cheurón de abrir y cerrar, `TreeNodeContent` la franja pulsable sangrada, y `TreeNodeLabel` el par de icono y texto.

`packages/vue/src` no incluye contrapartida: la grafía de Vue más cercana es [HkTree](./tree.md), que posee la misma idea de filas anidadas con un array de datos en lugar de llamadas de componentes anidadas. El código nuevo de Rust debería usar [Tree](./tree.md); esta página mantiene compilando las páginas existentes y documenta lo que las cuatro piezas hacen de verdad.

- **No es un espejo de `Tree`.** `TreeNode` lleva su propio tipo de datos (`TreeNodeData`: `key` / `label` / `children` / `disabled`), posee su estado abierto, no tiene estado de selección, ni pintura de estado, ni tipo de icono, ni soporte de teclado. `Tree` es el sustituto controlado que espeja Vue: véanse los deltas en [Tree](./tree.md).
- Las tres piezas internas no tienen páginas propias; se documentan aquí con el componente que las dispone.
- Una carga JSON renderizada como árbol es [JsonTree](./json-tree.md); una lista muy grande de plana a anidada es [VirtualTree](./virtual-tree.md); reordenar filas con el puntero es [DragDropTree](./drag-drop-tree.md).

## Importación

```rust
use hikari_components::*;          // TreeNode, TreeNodeData, TreeNodeArrow, TreeNodeContent, TreeNodeLabel
use hikari_components::prelude::*; // TreeNodeProps, TreeNodeArrowProps, TreeNodeContentProps, TreeNodeLabelProps, rsx!, VNode
```

Cada uno es una función simple que toma su estructura de props: `TreeNode(TreeNodeProps { … })`, `TreeNodeArrow(TreeNodeArrowProps { … })`, `TreeNodeContent(TreeNodeContentProps { … })`, `TreeNodeLabel(TreeNodeLabelProps { … })`. Las cuatro estructuras de props están en el prelude; el tipo de datos `TreeNodeData` **no**, así que un host que construya uno lo importa desde la raíz del crate. Todo campo de `TreeNodeProps` tiene un valor predeterminado salvo `node_key` y `label`, así que dentro de `rsx!` esas dos son las únicas props obligatorias.

## La fila, y el estado que guarda ella misma

`TreeNode` renderiza `li` con `role="treeitem"`, `data-node-key`, `data-level` (siempre `"0"`: véase la nota de defectos abajo), y tres cadenas ARIA escritas como atributos que el renderizador emite con **guiones bajos**, no guiones: `aria_expanded` (la marca de abierto, o `"false"` para una hoja), `aria_selected` y `aria_disabled`, así que ninguna tecnología de asistencia las ve como ARIA (véase la nota de defectos abajo). También añade `hk-tree-node-parent` cuando se le pasó un `node_children`, más `hk-tree-node-selected` / `hk-tree-node-disabled` a partir de las marcas.

**Dos defectos del código fuente, reproducidos en la instantánea:** los tres atributos están escritos con **guiones bajos**. La posición de atributo de `rsx!` no convierte una clave snake_case en una con guiones, así que el marcado lleva `aria_expanded` / `aria_selected` / `aria_disabled`, que la tecnología de asistencia no lee: el componente no anuncia ningún estado en absoluto. `TreeNodeArrow` tenía el mismo problema con `aria_hidden`, que **fue corregido** en [#1833](https://github.com/celestia-island/hikari/pull/1833). Aparte, `data-level` se escribe desde un `usize` mediante `"data-level": level`, que el escritor de atributos emite como el **índice de cadena** `"0"` para todo valor; la profundidad real llega igualmente a la sangría porque `level` también se pasa a `TreeNodeContent` como entero. Ninguno de los dos es comportamiento que esta página pueda prometer: trátelos como fallos que arreglar en el componente, no como contrato.

La marca de abierto es **interna**: `expanded` siembra una señal (`use_signal(() => props.expanded)`) y tanto la flecha como la fila de contenido alternan esa misma señal, así que un host puede fijar el estado inicial pero no leerlo de vuelta, y no hay evento que informe de una alternancia. `level` solo se escribe en `data-level`; la sangría es tarea del `TreeNodeContent` interior, que multiplica `level` por 24px.

Los hijos se construyen a partir de `node_children`, un `Vec<TreeNodeData>`, en `level + 1`: una llamada recursiva con la `key`, la `label`, los `children` y el `disabled` del hijo. Note lo que la recursión **no** lleva: el `icon`, el `expanded`, el `selected` y el `onclick` del padre se descartan, así que una fila anidada siempre está cerrada hasta que alguien la pulsa y nunca hereda el manejador de pulsación del padre.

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

La instantánea es un fotograma fijo: `expanded: true` dibuja el estado abierto y los manejadores de pulsación nunca se ejecutan.

## Las tres piezas internas

`TreeNodeArrow` es la celda del cheurón. Habilitada, renderiza `span.hk-tree-node-arrow` (más `hk-tree-node-arrow-expanded` mientras está abierto) con una `Arrow` de 14px —el glifo de flecha propio del crate, que apunta **hacia abajo** cuando está abierto y **hacia la derecha** cuando está cerrado—, pone `"aria-hidden": "true"` en el span (corregido en [#1833](https://github.com/celestia-island/hikari/pull/1833)), y detiene la propagación antes de llamar a su `onclick`, así que el manejador de la fila nunca ve una pulsación del cheurón. Deshabilitada, renderiza en su lugar un `span.hk-tree-node-arrow-placeholder` vacío y no cablea ningún manejador, y por eso una fila deshabilitada no tiene cheurón que pulsar.

`TreeNodeContent` es la franja de la fila: `div.hk-tree-node-content`, `padding-left: {level * 24}px`, `hi-tree-node-disabled` cuando está deshabilitada (el prefijo `hi-` es la grafía del propio fuente, no una errata aquí), y su `onclick` condicionado a la misma marca. `TreeNodeLabel` es un **fragmento** de dos spans —`span.hk-tree-node-icon` (solo cuando se pasó un elemento `icon`) y `span.hk-tree-node-label` con el texto— así que no aporta envoltorio propio.

Leer las tres juntas explica el cableado de props en `TreeNode`: el nodo exterior entrega a `TreeNodeContent` un `onclick` que alterna la señal de abierto (solo para un padre) y después llama al `onclick` del host; y entrega a `TreeNodeArrow` su propio manejador que alterna y detiene la propagación. Un nodo deshabilitado se traga por lo tanto los dos: la fila de contenido comprueba `!disabled` antes de llamar a nada, y la flecha se renderiza como el marcador de posición.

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

## Usar las piezas por separado

Las tres piezas internas son públicas y construibles por su cuenta —el crate no lo prohíbe, y un host que quiera otra gramática de fila (una sangría más gruesa, una etiqueta sin cheurón) puede montar `TreeNodeContent` + `TreeNodeLabel` él mismo—. Dos cosas que saber antes de hacerlo:

- `TreeNodeContent.onclick` y `TreeNodeArrow.onclick` **no son opcionales**: `EventHandler<MouseEvent>` sin `Option`, así que una llamada `rsx!` debe pasar un manejador **desnudo**: `onclick: noop.clone()`, no `Some(…)`, que es la forma que les entrega el propio `TreeNode`. Cada tipo tiene además un `Default` escrito a mano que instala un manejador vacío, así que `..Default::default()` los rellena, y un valor de manejador es clonable, así que un cierre puede servir a varias llamadas (el ejemplo de abajo lo hace exactamente así).
- `TreeNodeContent.children` es opcional, y `TreeNodeLabel.label` es **obligatoria**: una fila de etiqueta construida sin ella no compila.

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

- El `li` es `role="treeitem"` pero su contenedor es el marcado del host: el componente no emite ningún `role="tree"` propio, y el `ul` de hijos es `role="group"` solo mientras está abierto. Un host que anide nodos sin un ancestro `role="tree"` produce un rol de elemento huérfano: envuelva el nivel superior (y ponga `aria-label` en ese envoltorio, porque nada en `TreeNode` nombra el árbol).
- **Los atributos de estado no los lee la tecnología de asistencia.** `aria-expanded` / `aria-selected` / `aria-disabled` llegan al DOM como `aria_expanded` / `aria_selected` / `aria_disabled` (verificado en la instantánea renderizada); el `aria-hidden` del cheurón **fue corregido** en [#1833](https://github.com/celestia-island/hikari/pull/1833). Así que un lector de pantalla ve un `treeitem` sin estado expandido, seleccionado ni deshabilitado, y el glifo del cheurón queda expuesto como elemento en línea sin etiqueta. Arreglar las claves de los atributos es un cambio de componente.
- `aria-level` no se escribe en absoluto, y `data-level` —su sustituto— se renderiza como `"0"` en todas las filas (véase la nota de defectos de arriba), así que ni la estructura anunciada ni el atributo de datos llevan profundidad. Solo el anidamiento y el relleno de 24px por nivel dicen dónde está una fila.
- `data-node-key` es el único asidero estable que un host tiene sobre una fila, porque el componente no escribe ningún `id`; el cableado tipo `aria-activedescendant` es imposible por la misma razón.
- **No existe ninguna vía de teclado.** El `li` no es enfocable y la fila de contenido es un `div` simple con un manejador de clic: ni `tabindex`, ni atajos de tecla, ni cursor móvil. Un árbol de `TreeNode` solo puede abrirse con el puntero. `Tree` añade exactamente esto (`role="tree"`, `tabindex="0"`, `aria-activedescendant`, teclas de flecha); migrar es la vía para tener acceso por teclado.
- Lo deshabilitado no se anuncia en ningún sitio (el atributo `aria-disabled` no sobrevive al guion bajo) y la fila sigue siendo pulsable en sentido del DOM: el manejador comprueba la marca en lugar del navegador; no hay atributo `disabled` ni retirada del orden de tabulación (donde de todas formas no está).

## Componentes relacionados

- [Tree](./tree.md) — el árbol compatible en ambos lenguajes; el objetivo de migración de este componente.
- [JsonTree](./json-tree.md) — una carga JSON como árbol desplegable.
- [VirtualTree](./virtual-tree.md) — el árbol aplanador heredado para grandes conjuntos de datos.
- [DragDropTree](./drag-drop-tree.md) — la superficie heredada de reordenación por puntero para filas de árbol.
