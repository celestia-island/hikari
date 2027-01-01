---
title: Árbol JSON
icon: braces
component:
  layer: layer2
  group: trees
  order: 20
  vue: HkJsonTree
  rust: JsonTree
---

# JsonTree Árbol JSON

`HkJsonTree` es el **visor JSON** interactivo: delе una cadena JSON en crudo (`text`) o un objeto ya analizado (`value`), y renderiza un árbol expandible de la carga: una fila por clave, valores tintados por tipo (`null` / `boolean` / `number` / `string`) con una pista de tipo al lado, contenedores resumidos en una línea recortada mientras están cerrados y colapsando a una insignia `{n}` / `Array(n)` mientras están abiertos. Una entrada que no es un contenedor no renderiza **nada** en absoluto, así que el componente puede alimentarse con cualquier salida de herramienta sin una guarda.

- La vista general de filas anidadas —etiquetas, iconos y estados arbitrarios en lugar de una carga JSON— es [Tree](./tree.md); ambas comparten la gramática de cheurón de alternancia e hijos sangrados, y nada más.
- Un árbol JSON es **de solo lectura** por defecto y *niega la selección de texto* a propósito (véase «Copiar, selección y movimiento»); la carga se extrae mediante su recurso de copia.
- El modo `editable` de Vue (edición de clave/valor guiada por menú) es solo de Vue; el espejo no tiene vía de edición: véase «Lo que el espejo no tiene».

## Importación

```tsx
import { HkJsonTree, buildJsonTree, type HJsonNode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // JsonTree, JsonValue, JsonNode
use hikari_components::prelude::*; // JsonTreeProps, rsx!, VNode
```

La forma en Rust es una función simple, `JsonTree(JsonTreeProps { … })`. Solo `JsonTreeProps` está en el prelude; `JsonValue` y `JsonNode` (y los ayudantes de análisis `json_*`) vienen de la raíz del crate. El barrel de Vue exporta el componente con **ambas** grafías —`HkJsonTree` y el alias `HJsonTree`— más `buildJsonTree` y el tipo `HJsonNode`; cualquiera de los dos nombres compila.

## Alimentarlo con una carga

Vue lee `value` primero y recurre a `text`; la vía `text` ejecuta `JSON.parse` y conserva solo objetos y arrays, así que un escalar pelado o un error de sintaxis no renderiza nada. `maxDepth` (predeterminado 8) limita hasta qué profundidad se **construye** el árbol: los contenedores más profundos siguen renderizándose, pero sin hijos bajo ellos.

El espejo toma `text` (analizado internamente, solo contenedores) o un `value` preanalizado que gana sobre él, e implementa su propio lector RFC 8259 porque el crate no depende de `serde_json`. Ese lector acepta grafías no estrictas que `JSON.parse` rechaza (`1.` y `+1`), conserva las claves duplicadas de objeto en orden de origen donde `JSON.parse` conserva el último valor y reordena primero las claves de tipo entero, da error en un desbordamiento como `1e999` donde `JSON.parse` produce `Infinity`, y limita el anidamiento a 128 niveles.

```hikari tsx
import { HkJsonTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

const payload = {
  service: "edge-proxy",
  healthy: true,
  regions: ["fra", "nrt", "iad"],
  limits: { rps: 1200, burst: 60 },
};

export default () => (
  <div style={frame}>
    <HkJsonTree value={payload} />
  </div>
);
```

```hikari rust
let text = r#"{"service":"edge-proxy","healthy":true,"regions":["fra","nrt","iad"],"limits":{"rps":1200,"burst":60}}"#;
rsx! {
    div { style: "width:360px",
        JsonTree { text: text.to_string() }
    }
}
```

## Plegado: el conjunto abierto, y el gemelo controlado del espejo

Vue siembra el conjunto de expansión con la **raíz más sus contenedores directos** y lo reinicia cada vez que el árbol se reconstruye (ids de nodo nuevos); todo plegado posterior es estado interno, y el componente no emite nada sobre él: su único emit es `update:value`, que solo usa la vía editable.

El espejo toma el conjunto como la prop `expanded`: `None` reproduce el conjunto inicial de Vue (`json_initial_expanded`), y una alternancia se informa mediante `on_toggle` con el id del nodo. Los ids se numeran tras la recursión (post-orden) exactamente como los numera Vue, así que un host que quiera preplegar un nodo concreto tiene que recorrer `JsonNode.children` en lugar de adivinar un índice. Una **cadena larga** (más de 72 caracteres, `JSON_STR_PREVIEW_LEN`) se trata como un contenedor a efectos de plegado: cerrada muestra sus primeros 72 caracteres y una pista `string (n)`, abierta muestra una fila por línea.

```hikari rust
let text = r#"{"regions":["fra","nrt","iad"],"limits":{"rps":1200,"burst":60},"note":"kept short"}"#;
rsx! {
    div { style: "display:grid;gap:16px",
        JsonTree { text: text.to_string(), aria_label: Some("Open to depth 2".to_string()) }
        JsonTree { text: text.to_string(), expanded: Some(Vec::new()), aria_label: Some("All folded".to_string()) }
    }
}
```

Las dos instantáneas de arriba son fotos fijas: la forma de Rust dibuja el estado de plegado que se le da y no ejecuta nada.

## Copiar, selección y movimiento

Una pulsación en una fila **hoja** copia la carga en Vue y dispara `on_copy` con el JSON en crudo en el espejo (no hay portapapeles en el destino wasm). Una pulsación en una fila **padre** alterna en su lugar y nunca copia: el manejador de pulsación de la raíz salta cualquier `.s-jt-row[data-parent]`. `selectable` hace que un host opte por la selección de texto de fila; sin él la hoja niega la selección para que un clic destinado a alternar o copiar no deje media carga seleccionada detrás, y un arrastre de selección que empezó dentro de un árbol optado se conserva en lugar de disparar su manejador.

El espejo conserva el estado de plegado pero no el movimiento: el cheurón rota desde el atributo nativo `open` en el espejo estático (los grupos div de Vue rotan desde `data-open`), el **plegado de altura es solo de Vue** (una transición medida en JS; el renderizador de tairitsu no tiene maquinaria de transición), y Vue además envuelve cada nodo en `.s-jt-group` en ambos estados para que su transición de plegado tenga un hogar estable. El plegado de Vue también respeta el movimiento reducido y el conmutador global de animaciones saltando en lugar de animar. Un plegado nativo de `<details>` solo mueve el cheurón y muestra u oculta los hijos: la insignia o la vista previa recortada del resumen permanecen como se renderizaron inicialmente (el espejo no ejecuta código para reescribirlas).

```hikari tsx
import { HkJsonTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px", display: "grid", gap: "16px" };

const payload = { ids: [10, 11, 12], note: "selectable" };

export default () => (
  <div style={frame}>
    <HkJsonTree value={payload} />
    <HkJsonTree value={payload} selectable ariaLabel="Selectable payload" />
  </div>
);
```

```hikari rust
let text = r#"{"ids":[10,11,12],"note":"selectable"}"#;
rsx! {
    div { style: "width:360px;display:grid;gap:16px",
        JsonTree { text: text.to_string() }
        JsonTree { text: text.to_string(), selectable: true, aria_label: Some("Selectable payload".to_string()) }
    }
}
```

## Lo que el espejo no tiene

- **No hay `editable`.** La edición guiada por menú de Vue (`Editable` en la tabla de la API) abre un menú contextual por fila, lo convierte en un editor en línea y entrega cada confirmación mediante `update:value`. El espejo no tiene ni la prop ni el emit `update:value`: sus únicas señales salientes son `on_toggle` y `on_copy`.
- **Sin transición.** En el lado de Rust nada se pliega con el tiempo; se renderiza el estado final.
- **Una carga de copia distinta para `value`.** Vue convierte `value` a cadena con una indentación de dos espacios (`JSON.stringify(value, null, 2)`); el espejo lo serializa **de forma compacta** con `json_serialize`.
- **Un host de renderizado distinto.** La raíz conserva la clase heredada `s-tool-json-tree` porque los hosts apuntan a ella, y está limitada a una altura máxima de 320px con su propio desplazador de superposición; el espejo compila la misma hoja, así que el tope y las barras de desplazamiento coinciden.

```hikari tsx
import { HkJsonTree } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

const long = "a long value that is kept in one clipped line while the node is folded, and paged when it opens";

export default () => (
  <div style={frame}>
    <HkJsonTree value={{ label: long, count: 3 }} />
  </div>
);
```

```hikari rust
let long = "a long value that is kept in one clipped line while the node is folded, and paged when it opens";
let text = format!(r#"{{"label":"{long}","count":3}}"#);
rsx! {
    div { style: "width:360px",
        JsonTree { text }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `text` | `String` | `""` | — |
| `value` | `null` | `undefined` | — |
| `maxDepth` | `Number` | `8` | — |
| `ariaLabel` | `String` | `""` | — |
| `selectable` | `Boolean` | `false` | — |
| `editable` | `Boolean` | `false` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:value` | — |

### Rust

**Propiedades** — `JsonTree`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `text` | `String` | `""` | Raw JSON text, parsed internally (containers only). |
| `value` | `Option<JsonValue>` | `None` | Pre-parsed value; takes precedence over `text` (Vue: `value`). |
| `max_depth` | `usize` | `JSON_TREE_MAX_DEPTH (8)` | Child depth to build (Vue default 8). |
| `expanded` | `Option<Vec<usize>>` | `None` | Controlled expansion set; `None` uses Vue's initial set. |
| `aria_label` | `Option<String>` | `None` | Accessible name for the tree role. |
| `selectable` | `bool` | `false` | Deliberate opt-in to row text selection (Vue `selectable`; the sheet denies selection by default). |
| `on_toggle` | `Option<EventHandler<usize>>` | `None` | A parent row was clicked (its node id). |
| `on_copy` | `Option<EventHandler<String>>` | `None` | A leaf row was clicked (the raw JSON text). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accesibilidad

- La raíz es `role="tree"` y lleva `aria-label` de `ariaLabel` / `aria_label`: una cadena vacía no escribe ningún atributo en ninguna de las dos formas, así que nombre el árbol siempre que haya más de uno en una página.
- **Los grupos plegables son `<details>/<summary>` nativos.** Sus filas son `summary.s-jt-row` (las filas hoja siguen siendo `div.s-jt-row`), sin `role="treeitem"` ni `aria-level`, así que la estructura anunciada sigue siendo «un árbol que contiene texto plano»; el lector de pantalla obtiene el texto de clave/valor mientras la posición y el estado de plegado viven en el grupo. El estado abierto es semántico: el atributo `open` del `details` y el cheurón rotado, mientras la forma Vue marca los grupos abiertos con `data-open`. El plegado nativo no reescribe el texto del resumen: la insignia o la vista previa mostrada es la del estado en el momento de renderizar.
- **Los grupos plegables funcionan con el teclado de fábrica.** Contenedores y grupos de cadenas largas son `summary.s-jt-row`: el navegador soporta nativamente el foco con Tab y el plegado con Enter/Espacio; el copy de una fila hoja sigue siendo solo de puntero, el árbol no tiene `tabindex` ni cursor móvil, y un host que quiera acceso fila a fila gobierna `expanded` desde sus propios controles.
- El recurso de copia es una pulsación en una fila hoja sin botón, etiqueta ni anuncio: un usuario de lector de pantalla no puede alcanzarlo. Si copiar importa, ponga un botón real junto al árbol y llame al mismo camino de código (`on_copy` en el espejo es la costura para ello).
- Las cadenas largas y los contenedores se **recortan a propósito** (`.s-jt-clamp` / `.s-jt-preview`): el texto colapsado no es el valor completo, así que nunca trate lo visible como la carga.
- La selección se niega por defecto, lo que también quita el valor a un lector que quiera copiar un fragmento; `selectable` es el opt-in deliberado y no cambia nada de lo que anuncia la tecnología de asistencia.
- El color es la única señal del tipo de un valor (`.s-jv-null` / `bool` / `num` / `str`), así que el tipo también se escribe como texto plano junto al valor (`s-jt-type`), que es la parte que sobrevive sin hoja de estilos.

## Componentes relacionados

- [Tree](./tree.md) — la vista general de filas anidadas con etiquetas, iconos y estados.
- [TreeNode](./tree-node.md) — el nodo heredado, reflejado en ambas mitades (`HkTreeNode` / `TreeNode`): una única hoja con su propio marcado de flecha / contenido / etiqueta.
- `HkToolBlock` — el panel de salida de herramientas de chat que consume este visor para sus resultados JSON.
- [Collapse](./collapse.md) — el plegado animado heredado, si un host quiere una transición de altura que el árbol JSON de Rust no tiene.
