---
title: Árbol
icon: list-tree
component:
  layer: layer2
  group: trees
  order: 10
  vue: HkTree
  rust: Tree
---

# Tree Árbol

`HkTree` es la vista de filas anidadas de la biblioteca: se le pasa un array de nodos (`{ id, label, children }` más cuatro campos de pintura), y renderiza un `div.hk-tree-row` por nodo visible, recurriendo solo a los nodos que están abiertos. Cada fila es un conmutador de cheurón, un icono inicial opcional y una etiqueta, o, con `tag` / `tagLabel`, un chip de tono junto a esa etiqueta o en su lugar. La **misma hoja de estilos** se incluye en ambos lados (`HkTree.scss`, incluida en el crate de Rust y protegida contra desviaciones), así que las dos formas se pintan igual.

- Un nodo cuyo contenido es **JSON** —mostrar un objeto o array con pistas de tipo y copiar al hacer clic— es [JsonTree](./json-tree.md); esta página es el árbol de filas general.
- Las superficies de árbol heredadas ([TreeNode](./tree-node.md), [VirtualTree](./virtual-tree.md), [DragDropTree](./drag-drop-tree.md)) son componentes separados con sus propios tipos de datos, y ahora cada una se incluye en **ambas mitades** como un espejo de paridad heredada (`HkTreeNode` / `TreeNode`, `HkVirtualTree` / `VirtualTree`, `HkDragDropTree` / `DragDropTree`) — existe para que una página de Rust y una página de Vue dibujen las mismas filas, no como la elección para superficies nuevas.
- La gramática de la fila es la misma que usa [NavItem](./nav-item.md) para los enlaces de barra lateral —celda de cheurón, celda de icono dimensionada por `data-size` (14/16/18px), etiqueta recortada—, pero una fila de navegación navega y una fila de árbol abre.

## Importación

```tsx
import { HkTree, type TreeNode, type TreeSize } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Tree, TreeItem, TreeSize, TreeSelectionState
use hikari_components::prelude::*; // TreeProps, rsx!, VNode, Icon, MdiIcon
```

La forma en Rust es una función simple, `Tree(TreeProps { … })`, y es un componente **controlado**: Vue guarda su conjunto abierto en un `ref<Set>` local, el espejo lo toma como la prop `expanded_keys` e informa de cada transición mediante `on_toggle`. `TreeItem` (los datos de fila) y los ayudantes `tree_*` los publica solo la raíz del crate: **no** están en el prelude, así que el bloque de importación de arriba importa. Dentro de `rsx!` toda prop puede omitirse, incluido `nodes`; un árbol vacío renderiza la raíz y nada más.

## Expandir y contraer

En Vue el conjunto abierto es privado: `expanded` es un `ref<Set<string>>` creado en el setup, la pulsación del cheurón lo alterna y emite `toggle` con la carga del nodo, y ninguna prop puede leerlo o sembrarlo salvo `defaultExpandAll`, que siembra **todos los padres** una vez: el recorrido corre al montar y de nuevo cuando cambia `nodes`, pero `ensureExpanded` se sale en cuanto el conjunto no está vacío (`if (expanded.value.size > 0) return;`). Contraiga todo a mano y la siguiente actualización de `nodes` volverá a expandir todo el árbol; mute el array en su sitio y el `watch` nunca se dispara.

El espejo tampoco puede guardar ese conjunto (un `use_signal` asigna una señal nueva en cada renderizado), así que `expanded_keys` es el estado y `on_toggle` entrega el **id** de la fila pulsada. El pliegue en sí es **nativo** (W289): un nodo expandible se renderiza como `<details class="hk-tree-node" [open]>` con la fila entera sobre un `<summary class="hk-tree-row">` y sus hijos en `div.hk-tree-children`, así que una incrustación estática de `render_to_html()` —las páginas de documentación incluidas— se pliega sin runtime, teclado incluido. El `onclick` propio del summary convive con el alternado nativo y nunca lo detiene: un host con runtime sigue recibiendo `on_select` + `on_active_change` de la fila y, bajo `expand_on_click`, la petición de alternar (o la carga perezosa `on_load`), y re-renderiza su fotograma controlado; una incrustación estática descarta el manejador y deja que el navegador pliegue. Una diferencia de DOM deliberada respecto al árbol por estados de Vue: los hijos de un nodo cerrado están **siempre en el DOM** (el `<details>` cerrado los oculta de forma nativa) —eso es lo que hace plegable una página estática. El `defaultExpandAll` de Vue no tiene contrapartida en prop —un componente controlado no puede sembrarse a sí mismo—, así que llame una vez a `tree_expandable_keys(&nodes)` y pase el resultado como `expanded_keys`; es el mismo recorrido en orden de documento que corre Vue, e incluye un padre perezoso que aún no tiene nada cargado.

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import { FileCode, FolderOpen, Package } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "280px" };

const nodes = [
  { id: "app", label: "App", icon: Package, children: [
    { id: "app-api", label: "API", icon: FileCode },
    { id: "app-worker", label: "Worker", icon: FolderOpen, children: [
      { id: "app-worker-jobs", label: "Jobs" },
    ] },
  ] },
  { id: "docs", label: "Docs", icon: FileCode },
];

export default () => (
  <div style={frame}>
    <HkTree nodes={nodes} defaultExpandAll />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreeItem::new("app", "App").icon(MdiIcon::Package).children(vec![
        TreeItem::new("app-api", "API").icon(MdiIcon::FileEdit),
        TreeItem::new("app-worker", "Worker").icon(MdiIcon::Layers).children(vec![
            TreeItem::new("app-worker-jobs", "Jobs"),
        ]),
    ]),
    TreeItem::new("docs", "Docs").icon(MdiIcon::FileEdit),
];
// `defaultExpandAll` equivalent: every parent, in document order.
let open = tree_expandable_keys(&nodes);
rsx! {
    Tree { nodes, expanded_keys: open }
}
```

La instantánea de arriba es un fotograma fijo: la forma de Rust dibuja el estado abierto que se le da y no ejecuta ningún *manejador*. Como el pliegue es `<details>` nativo, pulsar el summary de un contenedor en el navegador sí lo abre; los dos estados se siguen mostrando como dos fotogramas para que un lector estático vea ambos.

## Comportamiento al pulsar y selección

Una pulsación de fila emite `select` con la carga del nodo; con `expandOnClick` **también** alterna un padre, así que la misma pulsación selecciona y abre. La pulsación del cheurón es aparte y detiene la propagación (el manejador de la fila nunca la ve), así que una pulsación de cheurón alterna sin seleccionar.

El espejo conserva los dos nombres pero cambia la carga por el **id** de la fila (`on_select` / `on_toggle`, ambos `EventHandler<String>`), y añade un estado de selección que Vue no tiene: Vue solo emite, no pinta nada y no guarda ningún conjunto. `selected_keys` es una prop controlada, una fila seleccionada informa `data-selected` y `aria-selected="true"`, y un padre resume su subárbol mediante `tree_selection_state` en `data-selection="all|partial"`. Ambas marcas son inertes en la pintura: la hoja canónica no tiene estilo de selección.

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "280px" };

const nodes = [
  { id: "app", label: "App", children: [
    { id: "app-api", label: "API" },
    { id: "app-worker", label: "Worker" },
  ] },
  { id: "docs", label: "Docs" },
];

export default () => (
  <div style={frame}>
    <HkTree nodes={nodes} expandOnClick />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreeItem::new("app", "App").children(vec![
        TreeItem::new("app-api", "API"),
        TreeItem::new("app-worker", "Worker"),
    ]),
    TreeItem::new("docs", "Docs"),
];
rsx! {
    Tree {
        nodes,
        expand_on_click: true,
        expanded_keys: vec!["app".to_string()],
        selected_keys: vec!["app-api".to_string()],
    }
}
```

## Estado, chips y tamaños

`status` es un token de pintura libre que recae en la fila como `data-status`; la hoja conoce seis: `completed` (etiqueta atenuada y tachada), `failed` (texto de peligro), `in_progress` / `running` (peso medio), `warning` (texto de advertencia) y `muted` (atenuado), y cualquier otra cadena es simplemente inerte. `tag` convierte la etiqueta misma en chip; `tagLabel` mantiene la etiqueta simple y antepone un chip; cuando se definen ambas, `tagLabel` gana. `size` es `xs` / `sm` / `md` y vale **`sm`** por defecto en ambos lados.

En el lado de Rust los tipos difieren en lugar del comportamiento: `icon` es un `MdiIcon` tipado dibujado con el `size: 13` de Vue en lugar de un componente, un `TreeItem` es un `Vec<TreeItem>` de hijos en lugar de un array opcional, y el campo heredado `TreeNodeData::disabled` ya no está: Vue expresa «inactivo» con `status`, que la hoja sí pinta.

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "300px", display: "grid", gap: "16px" };

const nodes = [
  { id: "run", label: "Build", status: "running", tagLabel: "v2" },
  { id: "done", label: "Lint", status: "completed" },
  { id: "fail", label: "Tests", status: "failed" },
  { id: "note", label: "Draft", status: "muted", tag: true },
];

export default () => (
  <div style={frame}>
    <HkTree nodes={nodes} size="sm" />
    <HkTree nodes={nodes} size="md" />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreeItem::new("run", "Build").status("running").tag_label("v2"),
    TreeItem::new("done", "Lint").status("completed"),
    TreeItem::new("fail", "Tests").status("failed"),
    TreeItem::new("note", "Draft").status("muted").tag(),
];
rsx! {
    div { style: "width:300px;display:grid;gap:16px",
        Tree { nodes: nodes.clone(), size: TreeSize::Sm }
        Tree { nodes, size: TreeSize::Md }
    }
}
```

## Interacción: el cheurón, y el cursor que añade el espejo

Vue no tiene ningún soporte de teclado: la raíz del árbol no toma el foco, las filas son `div`s simples, y la única forma de abrir un nodo es su cheurón. El espejo añade el cursor de árbol estándar sobre la raíz enfocable (`role="tree"`, `tabindex="0"`, `aria-activedescendant` apuntando al id de fila con prefijo del host): Abajo / Arriba recorren la lista aplanada sin dar la vuelta, Derecha abre un padre cerrado y si no entra en uno abierto, Izquierda cierra un padre abierto y si no sale hacia él, e Inicio / Fin van a los extremos.

Una pulsación de fila también informa de la fila activa, así que el cursor sigue al puntero y un host nunca cablea los dos por separado. En la forma de Rust esos dos informes (`on_select` y luego `on_active_change`) van sobre el `onclick` del summary en una fila contenedora y sobre el `onclick` del `div` de la fila en una hoja; bajo `expand_on_click`, una pulsación de contenedor además pide alternar (`on_toggle`) o la carga perezosa (`on_load`) para un padre que aún no tiene nada cargado.

```hikari tsx
import { HkTree } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "8px", width: "280px" };
const logLine: CSSProperties = { fontFamily: "var(--font-mono)", fontSize: "12px" };

const nodes = [
  { id: "app", label: "App", children: [
    { id: "app-api", label: "API" },
    { id: "app-worker", label: "Worker", children: [{ id: "jobs", label: "Jobs" }] },
  ] },
  { id: "docs", label: "Docs" },
];

const log = ref("press a chevron");

export default () => (
  <div style={frame}>
    <div style={logLine}>{log.value}</div>
    <HkTree
      nodes={nodes}
      onToggle={(node: { id: string }) => { log.value = `toggle ${node.id}`; }}
      onSelect={(node: { id: string }) => { log.value = `select ${node.id}`; }}
    />
  </div>
);
```

La forma de Rust es solo declarativa —la instantánea no ejecuta ningún manejador—, así que los mismos estados se alcanzan pasando las props que el host habría guardado. El pliegue nativo de `<details>` es la única interacción que una instantánea estática *sí* responde en el navegador; todo lo demás (seleccionar, activar, el alternado controlado) necesita un host con runtime.

## Carga perezosa y la lista visible

La carga perezosa es una extensión del espejo: Vue recibe siempre el árbol entero. Un nodo construido con `.expandable()` se declara como un padre sin nada cargado aún, renderiza el cheurón de padre, y una **petición de expansión** sobre él emite `on_load` una vez mientras `lazy` está activo: el único disparador de obtención. `loading_keys` marca las filas que se están obteniendo como `data-loading`, lo que es inerte en la pintura (la hoja no tiene indicador). Nada se asigna ni se recuerda dentro del componente: el host rellena `children` y quita la clave.

```hikari rust
let nodes = vec![
    TreeItem::new("app", "App").children(vec![
        TreeItem::new("app-api", "API"),
        TreeItem::new("app-worker", "Worker").expandable(),
    ]),
    TreeItem::new("docs", "Docs"),
];
let loaded = vec![tree_subtree_keys(&nodes[0])];
rsx! {
    div { style: "display:grid;gap:16px",
        Tree {
            nodes: nodes.clone(),
            lazy: true,
            expanded_keys: vec!["app".to_string()],
            loading_keys: loaded[0].clone(),
        }
        Tree {
            nodes,
            lazy: true,
            expanded_keys: vec!["app".to_string()],
            loading_keys: loaded[0].clone(),
            id_prefix: "second-".to_string(),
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
| `nodes` | `Array as PropType<TreeNode[]>` | `() => []` | — |
| `size` | `String as PropType<TreeSize>` | `"sm"` | — |
| `defaultExpandAll` | `Boolean` | `false` | — |
| `indent` | `Number` | `16` | — |
| `expandOnClick` | `Boolean` | `false` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `select` | `TreeNode` |
| `toggle` | `TreeNode` |

### Rust

**Propiedades** — `Tree`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `nodes` | `Vec<TreeItem>` | `[]` | The roots (Vue: `nodes`, default `[]`). |
| `size` | `TreeSize` | `TreeSize::Sm` | Size step, carried as the root's `data-size`. |
| `indent` | `u32` | `16` | Indent step in px (Vue: `indent`, default 16). |
| `expand_on_click` | `bool` | `false` | A row click also toggles a parent (Vue: `expandOnClick`). |
| `expanded_keys` | `Vec<String>` | `[]` | Controlled open ids (Vue: the local `expanded` set). |
| `selected_keys` | `Vec<String>` | `[]` | Controlled selected ids (mirror extension — Vue emits `select` only). |
| `active_key` | `Option<String>` | `None` | The keyboard cursor's row (mirror extension). |
| `lazy` | `bool` | `false` | Lazy-load shell: an expansion request on an unloaded parent emits `TreeProps::on_load`. |
| `loading_keys` | `Vec<String>` | `[]` | Rows whose children the host is fetching (`data-loading`). |
| `id_prefix` | `String` | `""` | Prefix for the row ids (`id_prefix + item.id`), so several trees on one page keep `aria-activedescendant` unique. |
| `on_toggle` | `Option<EventHandler<String>>` | `None` | Fires with the toggled row id (Vue: the `toggle` emit, node payload). |
| `on_select` | `Option<EventHandler<String>>` | `None` | Fires with the selected row id (Vue: the `select` emit, node payload). |
| `on_active_change` | `Option<EventHandler<String>>` | `None` | Fires with the row id the cursor moved to (mirror extension). |
| `on_load` | `Option<EventHandler<String>>` | `None` | Fires with a lazy parent's id when its children should be fetched (mirror extension). |
| `class` | `String` | `""` | Appended to `div.hk-tree`. |

<!-- api:end -->

## Accesibilidad

- La raíz es `role="tree"` con `tabindex="0"` y sin nombre accesible propio: no hay prop `aria-label`, así que el árbol se anuncia como un árbol sin nombre. Nómbrelo desde el título circundante o ponga la etiqueta en el marcado propio del host encima.
- Cada fila es `role="treeitem"` con `aria-level`. Los hijos de un nodo abierto viven en un `div.hk-tree-children` **envuelto en `role="group"`** (la forma ARIA `treeitem > group > treeitem`), así que la tecnología de asistencia recibe el número de nivel y un límite de grupo declarado; la línea guía es CSS decorativo.
- El `span` del cheurón no tiene `aria-expanded` ni etiqueta en ninguna de las dos formas: el estado abierto es el atributo `data-open` y un glifo rotado, que es solo visual. **En Rust la fila contenedora es un `<summary aria-expanded>` nativo**: enfocable, plegable con Enter / Espacio, anunciada desde la semántica propia del elemento `<details>` (una incrustación estática no vuelve a sincronizar el atributo `aria-expanded` cuando el usuario pliega —el anuncio nativo del disclosure es el autoritario—), además del cursor de árbol (Derecha / Izquierda). En Vue las filas son `div` simples y no hay ninguna vía de teclado; el espejo de Rust va aquí por delante de la mitad Vue.
- En Vue nada del árbol es enfocable —la raíz no toma parada de tabulación y ninguna fila es un control—, así que un árbol de Vue es solo de puntero. La raíz enfocable del espejo, el `aria-activedescendant` y el cursor son la vía accesible, y `aria-selected` / `data-selected` son los únicos hechos de selección anunciados.
- La celda de icono es un glifo decorativo sin etiqueta, y una fila con estado se anuncia solo por su texto de etiqueta: `completed` / `failed` / `muted` nunca pasan a palabras, así que un host que necesite el estado hablado tiene que ponerlo en la etiqueta o en un texto hermano.

## Componentes relacionados

- [JsonTree](./json-tree.md) — la misma gramática de fila aplicada a una carga JSON: contenedores, pistas de tipo y copiar.
- [NavItem](./nav-item.md) — la fila de barra lateral, con ramas de enlace y acordeón en lugar de semántica de árbol.
- [TreeNode](./tree-node.md) — el nodo heredado con sus propias partes de flecha / contenido / etiqueta, reflejado en ambas mitades (`HkTreeNode` / `TreeNode`).
- [DragDropTree](./drag-drop-tree.md) — la superficie de reordenación heredada, reflejada en ambas mitades (`HkDragDropTree` / `DragDropTree`), cuando las filas deben moverse.
