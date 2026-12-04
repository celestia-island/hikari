---
title: VirtualTree (legacy) Árbol virtual (heredado)
icon: align-vertical-space-around
component:
  layer: layer2
  group: trees
  order: 50
  rust: VirtualTree
---

# VirtualTree (legacy) Árbol virtual (heredado)

`VirtualTree` es una superficie de migración heredada: una ventana de desplazamiento solo de Rust para un árbol grande ya expandido. Aplana todo el árbol `data` en una lista de pares `(node, depth)`, dimensiona un espaciador a `rows × item_height` y renderiza solo las filas dentro de la ventana de desplazamiento más `overscan` filas extra arriba y abajo, cada una fijada en `top: index × item_height` con `padding-left: depth × 24px`. `packages/vue/src` no incluye nada comparable; el virtualizador de listas más cercano en Vue es una familia de componentes distinta.

- **No pliega.** Todo nodo está siempre expandido: `flatten` recurre a cada hijo incondicionalmente, y el componente no posee ningún conjunto de abiertos, ni cheurón, ni `on_toggle`. Es un mecanismo de ventana, no un control de árbol.
- Para un árbol real con plegado, selección y cursor de teclado use [Tree](./tree.md); para una carga JSON use [JsonTree](./json-tree.md); para el marcado heredado por nodo use [TreeNode](./tree-node.md).

## Importación

```rust
use hikari_components::*;          // VirtualTree, VirtualTreeNodeData, VirtualScrollComponent
use hikari_components::prelude::*; // VirtualTreeProps, rsx!, VNode
```

`VirtualTree` es una función simple, `VirtualTree(VirtualTreeProps { … })`. `VirtualTreeNodeData` (el tipo de dato) **no** está en el prelude: tómelo de la raíz del crate. Dentro de `rsx!` toda prop puede omitirse salvo `data`: `height` vale `"400px"` por defecto, `item_height` `32`, `overscan` `5`, `on_scroll` `None`.

## La ventana, y cómo se mueve

`height` es una cadena CSS, no un número: el componente la conserva tal cual para la ventana y además la analiza con `parse::<f64>()` para calcular cuántas filas caben (`container_height / item_height`, redondeado hacia arriba). Solo se analiza una cadena **sin unidad**, así que `"400px"` —el valor predeterminado— recurre a `400.0`, y un host que escriba `"60vh"` o `"24rem"` obtiene en silencio la misma altura de ventana de 400px, y una ventana de `"240px"` sigue creyendo que mide 400px. El espaciador se dimensiona a partir del recuento de filas aplanado, así que la barra de desplazamiento refleja todo el árbol aunque en el DOM solo exista una ventana de filas.

El desplazamiento es la parte interesante: la posición es un `use_signal(0.0)` y el manejador `onscroll` que la escribe se compila **solo para `wasm32`** (`#[cfg(target_arch = "wasm32")]`), porque lee el desplazamiento mediante el ayudante de plataforma `get_scroll_top_by_selector(".hk-virtual-tree-viewport")`. En cualquier otro destino el cuerpo del manejador está vacío: la señal nunca se mueve, la ventana nunca avanza, y la instantánea siempre muestra la primera ventana con relleno `overscan`. `on_scroll` transporta un `f64` y solo se dispara en la ruta wasm.

```hikari rust
let data = vec![
    VirtualTreeNodeData { id: "app".to_string(), title: "App".to_string(), disabled: false, children: vec![
        VirtualTreeNodeData { id: "app-api".to_string(), title: "API".to_string(), disabled: false, children: Vec::new() },
        VirtualTreeNodeData { id: "app-worker".to_string(), title: "Worker".to_string(), disabled: false, children: Vec::new() },
    ] },
    VirtualTreeNodeData { id: "docs".to_string(), title: "Docs".to_string(), disabled: false, children: Vec::new() },
];
rsx! {
    VirtualTree { data, height: "120px".to_string(), item_height: 32, class: String::new() }
}
```

La instantánea es una foto fija: sin evento de desplazamiento wasm la ventana se queda en el desplazamiento 0, y las dos filas bajo la ranura visible simplemente no se construyen.

## Filas, profundidad y la hoja de estilos que no encaja

Una fila es un `div` que lleva la **misma** clase que la raíz —`hk-virtual-tree` (el token `VirtualScrollClass::VirtualTree`)— más una posición absoluta en línea y un atributo `data-key` con el id del nodo; dentro, un `span.hk-tree-node-content` contiene el título. La raíz y las filas comparten por lo tanto un nombre de clase y solo se distinguen por el `overflow: hidden; height: …` en línea de la raíz y por la ausencia de `data-key` en la raíz. La profundidad solo llega al `padding-left` en línea, así que el anidamiento es visual. `disabled` añade `hk-tree-node-disabled` —un nombre de clase que la hoja de estilos no conoce (véase abajo)— y **no** impide que la fila se renderice: no hay ningún manejador de clic en una fila, así que un nodo deshabilitado es indistinguible de uno habilitado salvo por esa clase inerte.

La búsqueda de filas merece conocerse antes de poner esto delante de un árbol grande: para cada fila visible el componente busca en toda la lista aplanada el id del nodo (`position(|(n, _)| n.id == item.id)`) para recuperar su índice, un recorrido O(n) por fila visible en cada renderizado, así que el coste crece con el árbol, que es justo lo que se supone que el componente evita.

```hikari rust
let data = vec![
    VirtualTreeNodeData { id: "top".to_string(), title: "Root".to_string(), disabled: false, children: vec![
        VirtualTreeNodeData { id: "child".to_string(), title: "Child".to_string(), disabled: false, children: Vec::new() },
        VirtualTreeNodeData { id: "off".to_string(), title: "Disabled child".to_string(), disabled: true, children: Vec::new() },
    ] },
];
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        VirtualTree { data: data.clone(), height: "160px".to_string(), item_height: 36, overscan: 5, class: String::new() }
        VirtualTree { data, height: "160px".to_string(), item_height: 36, overscan: 0, class: "host-virtual".to_string() }
    }
}
```

**Desajuste de hoja (defecto del código fuente, visible en la instantánea):** la hoja de estilos que este componente incluye (`styles/components/virtual-scroll.scss`, importada por `styles/index.scss`) estiliza `.hk-virtual-scroll`, `.hk-virtual-scroll-item` y `.hk-virtual-scroll-content` —los nombres que usó un componente *distinto*— mientras que este componente renderiza `hk-virtual-tree` / `hk-virtual-tree-viewport`. Ninguna de las reglas de la hoja coincide, y el nombre de clase `hk-virtual-tree` de la raíz también recae en cada fila; los espaciadores, el posicionamiento absoluto y toda la geometría de fila vienen solo de los estilos en línea. Trate el renderizado como marcado de estado final y no como la hoja de arriba.

## Comportamiento con el que quien llama debe contar

- **Todo nodo es visible.** No hay forma de filtrar, plegar ni ocultar una rama; para mostrar un árbol parcial, entregue un `data` podado.
- **La ventana se dimensiona antes de conocer los datos.** `container_height` se calcula una vez a partir de `height`, fuera de las memos, así que cambiar `height` en tiempo de ejecución no vuelve a derivar el recuento visible.
- **La señal de desplazamiento está limitada por destino.** Un host que no es wasm (incluida la instantánea de documentación renderizada por el servidor) renderiza la ventana cero para siempre: por eso esta página no tiene ejemplo de interacción, porque fuera del navegador no hay nada con lo que interactuar.
- **Los desplazamientos son por nodo, no por ventana.** Las filas visibles se renderizan desde su índice absoluto en la lista aplanada, así que el corte es una ventana de **todas** las filas que empieza cerca del desplazamiento de scroll: las filas `overscan` de antes del inicio se incluyen en cada renderizado, que es el propósito, pero también significa que un árbol más corto que la ventana se renderiza entero (que es lo que muestran todas las instantáneas de aquí).
- **Sin estado de carga ni vacío.** Un `data` vacío renderiza el envoltorio con un espaciador de altura cero; las reglas `.hk-virtual-scroll-empty` / `-loading` de la hoja son para los otros nombres de clase y nunca aparecen.

```hikari rust
let data = (0..12)
    .map(|index| VirtualTreeNodeData {
        id: format!("node-{index}"),
        title: format!("Row {index}"),
        disabled: false,
        children: Vec::new(),
    })
    .collect::<Vec<_>>();
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        VirtualTree { data: data.clone(), height: "96px".to_string(), item_height: 24, class: String::new() }
        VirtualTree { data, height: "96px".to_string(), item_height: 24, class: String::new() }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propiedades** — `VirtualTree`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `data` | `Vec<VirtualTreeNodeData>` | `[]` | — |
| `height` | `String` | `"400px".to_string()` | — |
| `item_height` | `u32` | `32` | — |
| `overscan` | `u32` | `5` | — |
| `class` | `String` | `""` | — |
| `on_scroll` | `Option<EventHandler<f64>>` | `None` | — |

<!-- api:end -->

## Accesibilidad

- **La raíz no es una región con nombre.** La raíz es un `div.hk-virtual-tree` simple sin `role="tree"`, sin `aria-label`, sin `aria-multiselectable`; las filas tampoco llevan `role="treeitem"` ni `aria-level`. Lo que recibe un lector de pantalla es una tirada de `div`s con texto, con el anidamiento expresado solo por el relleno, y como las filas comparten el nombre de clase de la raíz, ni un selector del lado del host puede distinguir unos de otros sin `data-key`.
- **La ventana no es una región de desplazamiento a la que pueda entrar.** El desplazador es `div.hk-virtual-tree-viewport` con `overflow-y: auto` y sin `tabindex`, así que no es una parada de foco; un usuario de teclado no puede desplazarlo con las teclas de flecha salvo que el navegador decida hacerlo, y las filas que la ventana no ha renderizado no están en el árbol de accesibilidad: el contenido anunciado cambia mientras el usuario de puntero se desplaza.
- **Ninguna fila es enfocable y nada está seleccionado ni expandido.** No hay `aria-selected`, ni `aria-expanded`, ni `aria-disabled` en ninguna parte, y `disabled` se transporta con un nombre de clase inerte, así que un nodo deshabilitado se anuncia exactamente igual que uno habilitado.
- El espaciador (`position:absolute; height: rows × item_height; pointer-events: none`) es un `div` vacío; es inofensivo para un lector, pero es el único elemento que dice a la página cuánto mide la lista, y no está expuesto.
- Como solo la ventana visible existe en el DOM, **la búsqueda en página y la lectura completa del lector de pantalla ven una fracción de la lista**. Para una lista grande accesible el host necesita sus propios controles (un filtro, un paginador) en lugar de un virtualizador puro.

## Componentes relacionados

- [Tree](./tree.md) — el árbol soportado con plegado, selección y un cursor de teclado.
- [TreeNode](./tree-node.md) — el marcado heredado por nodo que este componente aplana.
- [JsonTree](./json-tree.md) — el visor JSON, con una raíz real `role="tree"`.
- [DragDropTree](./drag-drop-tree.md) — la superficie heredada de reordenación sobre la misma idea de datos de árbol.
