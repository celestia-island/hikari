---
title: Árbol virtual
icon: align-vertical-space-around
component:
  layer: layer2
  group: trees
  order: 50
  vue: HkVirtualTree
  rust: VirtualTree
---

# VirtualTree

`HkVirtualTree` en Vue y `VirtualTree` en Rust son el mismo mecanismo de ventanas heredado a ambos lados del límite del crate: un viewport de desplazamiento para un árbol grande ya expandido. Ambas mitades aplanan todo el árbol `data` en una lista de pares `(node, depth)`, dimensionan un espaciador a `rows × item_height` y renderizan solo las filas dentro de la ventana de desplazamiento más `overscan` filas extra arriba y abajo — cada una fijada en `top: index × item_height` con `padding-left: depth × 24px`. La superficie de props es la misma de seis campos (`data`, `height`, `itemHeight` / `item_height`, `overscan`, `class`, y el informe de desplazamiento: la prop `onScroll` de Vue frente al `on_scroll` de Rust). Es un espejo de paridad heredada: existe para que una página de Rust y una página de Vue dibujen la misma ventana, no para que las superficies nuevas lo elijan.

- **No pliega.** Todo nodo está siempre expandido — el recorrido de aplanado recurre a cada hijo incondicionalmente, y el componente no posee ningún conjunto de abiertos, ni cheurón, ni conmutador. Es un mecanismo de ventanas, no un control de árbol.
- Para un árbol real con plegado, selección y cursor de teclado use [Tree](./tree.md); para una carga JSON use [JsonTree](./json-tree.md); para el marcado heredado por nodo use [TreeNode](./tree-node.md).

## Importación

```tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // VirtualTree, VirtualTreeNodeData, VirtualScrollComponent
use hikari_components::prelude::*; // VirtualTreeProps, rsx!, VNode
```

La forma en Rust es una función simple, `VirtualTree(VirtualTreeProps { … })`. `VirtualTreeNodeData` (el tipo de dato) **no** está en el prelude: tómelo de la raíz del crate. Dentro de `rsx!` toda prop puede omitirse salvo `data`: `height` vale `"400px"` por defecto, `item_height` `32`, `overscan` `5`, `on_scroll` `None`. La forma en Vue toma los mismos campos con la ortografía de Vue y requiere `data`.

## La ventana, y cómo se mueve

`height` es una cadena CSS, no un número: ambas mitades la conservan tal cual para el estilo en línea del viewport y además la analizan para calcular cuántas filas caben (`container_height / item_height`, redondeado hacia arriba). El análisis es el `height.parse::<f64>().unwrap_or(400.0)` de la forma de Rust, y la mitad de Vue refleja **la gramática completa de `f64`**: se analiza un decimal **sin unidad** con exponente opcional, y también `inf` / `infinity` / `nan` (insensibles a mayúsculas, con signo) — `"NaN"` se analiza a NaN y `"inf"` a ±Infinity; todo lo demás — el predeterminado `"400px"`, cualquier cadena con unidades (`"60vh"`, `"24rem"`) y la cadena vacía — falla el análisis y recurre a `400.0`. Lo que sigue refleja la saturación `as usize` de Rust: el recuento procedente de NaN/±Inf satura, así que una altura `"NaN"` deja visibles solo las filas de relleno `overscan` y una altura `"inf"` ensancha la ventana a todo el árbol. La mitad de Vue ejecuta la misma gramática y la misma saturación, así que también con estos valores exóticos las dos ventanas se mueven igual. El espaciador se dimensiona a partir del recuento de filas aplanado, así que la barra de desplazamiento refleja todo el árbol aunque en el DOM solo exista una ventana de filas.

El desplazamiento es donde las mitades llegan al mismo número con cableados distintos: la posición es una señal/ref y el manejador que la escribe es el evento de desplazamiento del viewport. El manejador de Rust se compila **solo para `wasm32`** (lee el desplazamiento mediante el ayudante de plataforma `get_scroll_top_by_selector(".hk-virtual-tree-viewport")`), así que en cualquier otro destino su ventana nunca avanza; la mitad de Vue vincula el evento `scroll` nativo y lee `scrollTop` directamente, así que la misma devolución de llamada (`onScroll` / `on_scroll`, que transporta el desplazamiento) funciona en cualquier navegador y simplemente nunca se dispara en el servidor. Ambas aritméticas de ventana son las mismas tres líneas: `start = floor(scrollTop / item_height)`, el recuento visible `ceil(window / item_height)`, y `overscan` filas añadidas en ambos extremos.

```hikari tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: VirtualTreeNodeData[] = [
  {
    id: "app",
    title: "App",
    disabled: false,
    children: [
      { id: "app-api", title: "API", disabled: false, children: [] },
      { id: "app-worker", title: "Worker", disabled: false, children: [] },
    ],
  },
  { id: "docs", title: "Docs", disabled: false, children: [] },
];
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkVirtualTree data={data} height="120px" itemHeight={32} />
  </div>
);
```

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

La instantánea es una foto fija: sin desplazamiento la ventana se queda en el desplazamiento 0, y las filas bajo la ranura visible simplemente no se construyen.

## Filas, profundidad y la hoja que por fin encaja

Una fila es un `div` que lleva la **misma** clase que la raíz — `hk-virtual-tree` — más una posición absoluta en línea y un atributo `data-key` con el id del nodo; dentro, un `span.hk-tree-node-content` contiene el título. La raíz y las filas comparten por lo tanto un nombre de clase y solo se distinguen por el `overflow: hidden; height: …` en línea de la raíz y por la ausencia de `data-key` en la raíz. La profundidad solo llega al `padding-left` en línea, así que el anidamiento es visual. `disabled` añade `hk-tree-node-disabled` y **no** impide que la fila se renderice: no hay ningún manejador de clic en una fila, así que un nodo deshabilitado solo se distingue de uno habilitado por el pintado.

La búsqueda de filas merece conocerse antes de poner esto delante de un árbol grande: para cada fila visible el componente busca en toda la lista aplanada el id del nodo para recuperar su índice — un recorrido O(n) por fila visible en cada renderizado, así que el coste crece con el árbol, que es justo lo que se supone que el componente evita. Los id duplicados colapsan sobre la posición de la primera aparición, en ambas mitades.

**Historia de la hoja:** la hoja propia del crate (`styles/components/virtual-scroll.scss`) estilizaba nombres `hk-virtual-scroll-*` que este componente nunca emite — un desajuste que dejó las filas de Rust sin pintar. Esa hoja antigua se retiró con la ola de espejos, y la mitad de Rust ahora compila la hoja espejo incluida (`vue-mirror/components/HkVirtualTree.scss`) directamente desde el registro: la hoja que coincide con el marcado en tiempo de ejecución es la única pintura de la familia, y ambas mitades renderizan desde ella.

```hikari tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: VirtualTreeNodeData[] = [
  {
    id: "top",
    title: "Root",
    disabled: false,
    children: [
      { id: "child", title: "Child", disabled: false, children: [] },
      { id: "off", title: "Disabled child", disabled: true, children: [] },
    ],
  },
];
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkVirtualTree data={data} height="160px" itemHeight={36} overscan={5} />
    <HkVirtualTree data={data} height="160px" itemHeight={36} overscan={0} class="host-virtual" />
  </div>
);
```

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

## Comportamiento con el que quien llama debe contar

- **Todo nodo es visible.** No hay forma de filtrar, plegar ni ocultar una rama; para mostrar un árbol parcial, entregue un `data` podado.
- **La ventana se dimensiona antes de conocer los datos — y ante un cambio las mitades divergen.** En la mitad de Rust, `container_height` se fija una vez (el memo nunca vuelve a leer `height`), así que cambiar `height` en tiempo de ejecución no vuelve a derivar el recuento visible; la mitad de Vue reanaliza `height` de forma reactiva (un `computed`), y el mismo cambio mueve su ventana.
- **El informe de desplazamiento está vigilado por el entorno.** La mitad de Rust solo informa bajo wasm; la mitad de Vue informa en cada evento de desplazamiento real. Una instantánea estática renderiza la ventana cero en ambas — por eso esta página no tiene ejemplo de interacción.
- **Los desplazamientos son por nodo, no por ventana.** Las filas visibles se renderizan desde su índice absoluto en la lista aplanada, así que el corte es una ventana de **todas** las filas que empieza cerca del desplazamiento — las filas `overscan` de antes del inicio se incluyen en cada renderizado, y un árbol más corto que la ventana se renderiza entero.
- **Sin estado de carga ni vacío.** Un `data` vacío renderiza el envoltorio con un espaciador de altura cero en ambas mitades.

```hikari tsx
import { HkVirtualTree } from "@celestia-island/hikari";
import type { VirtualTreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: VirtualTreeNodeData[] = Array.from({ length: 12 }, (_, index) => ({
  id: `node-${index}`,
  title: `Row ${index}`,
  disabled: false,
  children: [],
}));
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkVirtualTree data={data} height="96px" itemHeight={24} />
    <HkVirtualTree data={data} height="96px" itemHeight={24} />
  </div>
);
```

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

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `data` | `Array as PropType<VirtualTreeNodeData[]>` | — | ✓ |
| `height` | `String` | `"400px"` | — |
| `itemHeight` | `Number` | `32` | — |
| `overscan` | `Number` | `5` | — |
| `class` | `String` | `""` | — |
| `onScroll` | `Function as PropType<(scrollTop: number) => void>` | `undefined` | — |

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

- **La raíz no es una región con nombre.** La raíz es un `div.hk-virtual-tree` simple sin `role="tree"`, sin `aria-label`; las filas tampoco llevan `role="treeitem"` ni `aria-level`. Lo que recibe un lector de pantalla es una tirada de `div`s con texto, con el anidamiento expresado solo por el relleno, y como las filas comparten el nombre de clase de la raíz, ni un selector del lado del host puede distinguir unos de otros sin `data-key`.
- **El viewport no es una región de desplazamiento en la que pueda entrar un usuario de teclado.** El desplazador es `div.hk-virtual-tree-viewport` con `overflow-y: auto` y sin `tabindex`, así que no es una parada de foco; las filas que la ventana no ha renderizado no están en el árbol de accesibilidad — el contenido anunciado cambia mientras el usuario de puntero se desplaza.
- **Ninguna fila es enfocable y nada está seleccionado ni expandido.** No hay `aria-selected`, ni `aria-expanded`, ni `aria-disabled` en ninguna parte, y `disabled` se transporta con un nombre de clase inerte, así que un nodo deshabilitado se anuncia exactamente igual que uno habilitado.
- El espaciador (`position:absolute; height: rows × item_height; pointer-events: none`) es un `div` vacío; es inofensivo para un lector, pero es el único elemento que dice a la página cuánto mide la lista, y no está expuesto.
- Como solo la ventana visible existe en el DOM, **la búsqueda en página y la lectura completa del lector de pantalla ven una fracción de la lista**. Para una lista grande accesible el host necesita sus propios controles (un filtro, un paginador) en lugar de un virtualizador puro.

## Componentes relacionados

- [Tree](./tree.md) — el árbol soportado con plegado, selección y un cursor de teclado.
- [TreeNode](./tree-node.md) — el marcado heredado por nodo que este componente aplana.
- [JsonTree](./json-tree.md) — el visor JSON, con una raíz real `role="tree"`.
- [DragDropTree](./drag-drop-tree.md) — la superficie heredada de reordenación sobre la misma idea de datos de árbol.
