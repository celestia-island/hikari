---
title: Escenario de mapa de árbol
icon: scaling
component:
  layer: layer3
  group: canvas-visualization
  order: 500
  vue: HkTreemapStage
  rust: TreemapStage
---

# TreemapStage Escenario de mapa de árbol

`HkTreemapStage` es el mapa de árbol en el que se puede **hacer clic para ampliar**. Hacer clic en una celda de grupo baja a él: sus hijos se vuelven a disponer a todo el lienzo, así que celdas que eran astillas de pronto tienen sitio para etiquetas, meta y estructura anidada, y aparecen una migaja más un control flotante de volver para salir de nuevo. Los clics en una hoja emiten una selección en lugar de bajar.

El escenario no es un segundo renderizador: reutiliza la disposición pura de `HkTreemap` (squarify, mortero de tema) y su cromo de celda tal cual, y siempre importa `HkTreemap`, nunca al revés. Esa dirección es deliberada e inusual: las partes compuestas de la biblioteca normalmente las monta *su* padre, mientras aquí **el escenario depende del gráfico**, porque el escenario es el gráfico más una cámara y una ruta de bajada. Ninguna de las dos páginas define `parent` en la otra: véase la nota al final de la primera sección.

- El gráfico estático, sin bajada, sin cámara y sin celdas activables con teclado, es [Treemap](./treemap.md). Úselo cuando la composición se lea, no se opere.
- Una jerarquía que quiera un árbol con filas desplegables en lugar de codificación por área es `Tree` / `DragDropTree`.
- La forma de Rust, `TreemapStage`, conserva la misma disposición y el mismo cromo de celda; la cámara y la ruta de bajada pasan a props controladas, y el minimapa y la barra de zoom no tienen contrapartida.

## Importación

```tsx
import { HkTreemapStage, type HkTreemapNode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TreemapStage, TreemapNode
use hikari_components::prelude::*; // TreemapStageProps, rsx!, VNode
```

`HkTreemapStage` es la exportación por defecto del barrel para el módulo (alias `HTreemapStage`); toma la misma forma `HkTreemapNode` que toma el gráfico, que es la señal a nivel de importación de la dependencia descrita arriba. `TreemapStage` es una función simple en la raíz del crate, `TreemapStage(TreemapStageProps { … })`, y `TreemapStageProps` está en el prelude mientras `TreemapNode` no.

## Bajar, la vista previa y la migaja

Cada celda es un control activable: los grupos **bajan** al hacer clic, las hojas **seleccionan** (`select` con el id de la hoja). Ambas vías están también en el teclado: una celda es un `role="button"` con `tabindex="0"` y maneja Enter y Espacio con `preventDefault`, así que toda la interacción de bajada tiene equivalente de teclado.

Un grupo lo bastante grande para subdividirse pinta sus hijos **en su sitio** como vista previa no interactiva, para que un operador vea parte de la composición antes de decidirse a bajar. Los umbrales son los mismos en ambos lados: un grupo pinta su vista previa desde 120×90 píxeles ampliados, recursa por debajo de 90×70, se detiene a profundidad 3 e impone un mínimo de 2px, y la vista previa usa la misma escalera consciente del zoom que las etiquetas, así que un grupo que se agranda en un peldaño de zoom superior revela también su interior.

En la raíz **no hay cabecera ni título**. Una vez bajado, aparece una `header` con una `nav` de migajas: un botón raíz etiquetado con el `ariaLabel`, después un `span` por salto que contiene un separador y un botón para ese salto, con `data-last` y `aria-current="page"` en el último. Pulsar cualquier migaja trunca la ruta a esa profundidad. El control flotante de volver del conjunto inferior derecho (junto al minimapa) deshace un nivel.

```hikari tsx
import { HkTreemapStage, type HkTreemapNode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const nodes: HkTreemapNode[] = [
  {
    id: "api",
    label: "api",
    value: 0,
    color: "#3b82f6",
    children: [
      { id: "api-edge", label: "edge-proxy", value: 40 },
      { id: "api-bill", label: "billing", value: 24 },
    ],
  },
  { id: "web", label: "web", value: 36, color: "#6366f1" },
];

export default () => (
  <div style={frame}>
    <HkTreemapStage nodes={nodes} />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreemapNode {
        id: "api".to_string(),
        label: "api".to_string(),
        value: 0.0,
        color: Some("#3b82f6".to_string()),
        children: Some(vec![
            TreemapNode { id: "api-edge".to_string(), label: "edge-proxy".to_string(), value: 40.0, ..Default::default() },
            TreemapNode { id: "api-bill".to_string(), label: "billing".to_string(), value: 24.0, ..Default::default() },
        ]),
        ..Default::default()
    },
    TreemapNode { id: "web".to_string(), label: "web".to_string(), value: 36.0, color: Some("#6366f1".to_string()), ..Default::default() },
];
rsx! {
    TreemapStage { nodes, width: 480.0, height: 240.0 }
}
```

Ambas tarjetas están en el nivel **raíz**, y ese es el límite honesto de la instantánea: la forma de Rust es una imagen fija, así que no puede mostrar un nivel bajado salvo que el host pase uno. Lo que sí muestra es la vista previa: la celda del grupo `api` ya pinta sus dos hijos dentro de sí misma como bloques `hk-treemap-stage__nested-cell` con `data-depth="0"`, y esas vistas previas son justo lo que hace que un grupo parezca bajable antes de pulsarlo. En la tarjeta TSX, pulsar `api` se mueve a ese nivel y aparece la migaja.

## La cámara: zoom, desplazamiento y el minimapa

La cámara escala y traslada la capa de celdas. La barra de zoom cuelga del minimapa plegable de la esquina inferior derecha y avanza entre el 50% y el 200% en peldaños del 10%; arrastrar el minimapa desplaza; la rueda hace zoom sobre el punto local del lienzo del puntero. Los peldaños mayores agrandan las celdas, lo que empuja a más de ellas por encima de los suelos de la escalera de etiqueta/meta: «el detalle aparece al ampliar» es propiedad de la disposición, no de un renderizador aparte.

El minimapa está **plegado** por defecto en su botón semitransparente de icono de mapa (el hover lo hace opaco), y el botón de minimizar de su barra de zoom lo vuelve a plegar. Tanto `zoomPercent` como `minimapCollapsed` son opcionalmente controlados: pásalos para impulsar la cámara desde fuera, omítelos y el componente posee el estado y sigue emitiendo `update:zoomPercent` / `update:minimapCollapsed`.

```hikari tsx
import { HkTreemapStage, type HkTreemapNode } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const zoom = ref(100);
const nodes: HkTreemapNode[] = [
  {
    id: "api",
    label: "api",
    value: 0,
    color: "#3b82f6",
    children: [
      { id: "api-edge", label: "edge-proxy", value: 40 },
      { id: "api-bill", label: "billing", value: 24 },
    ],
  },
  { id: "web", label: "web", value: 36, color: "#6366f1" },
];

export default () => (
  <div style={frame}>
    <HkTreemapStage
      nodes={nodes}
      v-model:zoomPercent={zoom.value}
      onSelect={(id: string) => { void id; }}
    />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreemapNode {
        id: "api".to_string(),
        label: "api".to_string(),
        value: 0.0,
        color: Some("#3b82f6".to_string()),
        children: Some(vec![
            TreemapNode { id: "api-edge".to_string(), label: "edge-proxy".to_string(), value: 40.0, ..Default::default() },
            TreemapNode { id: "api-bill".to_string(), label: "billing".to_string(), value: 24.0, ..Default::default() },
        ]),
        ..Default::default()
    },
    TreemapNode { id: "web".to_string(), label: "web".to_string(), value: 36.0, color: Some("#6366f1".to_string()), ..Default::default() },
];
rsx! {
    TreemapStage {
        nodes,
        width: 480.0,
        height: 240.0,
        drill_path: vec!["api".to_string()],
        zoom_percent: 150.0,
        pan_x: 0.0,
        pan_y: 0.0,
    }
}
```

Este par es el estado de bajada que el primer par no podía mostrar. A la tarjeta de Rust se le pasa `drill_path: ["api"]`, así que renderiza el nivel bajado: la `header` con la migaja (migaja raíz «Treemap», después la migaja `api` con `aria-current="page"`), los dos hijos re-dispuestos a todo el lienzo, y el botón flotante de volver. La tarjeta TSX conserva los mismos datos con un **zoom controlado externamente** para mostrar el otro protocolo: `v-model:zoomPercent` entrega la cámara al host, y `onSelect` informa de la activación de una hoja.

**[D] la cámara y la ruta de bajada son props en Rust y refs en Vue.** Vue posee `drillPath`, `zoom` y `pan` internamente y emite solo los protocolos de zoom/plegado; el espejo no tiene estado de señal en ningún punto del crate, así que los posee el host y el componente expone los bordes de activación: `on_drill` (se activó un grupo: añada este id a `drill_path`), `on_select` (se activó una hoja) y `on_pop` (una migaja o el botón de volver pidieron `drill_path[..len]`). Los ayudantes puros `treemap_stage_resolve_drill`, `treemap_stage_rescale_pan`, `treemap_stage_step_zoom` y `treemap_stage_clamp_zoom` permiten a un host reproducir exactamente el comportamiento de Vue, incluida la regla de «una recarga que quitó un salto trunca la ruta y reinicia la cámara», que pasa a ser una decisión explícita del host.

## Lo que el espejo deja al host

Tres piezas del escenario no tienen contrapartida en Rust, y cada una es una ausencia deliberada y no un descuido:

- **Sin minimapa y sin barra de zoom.** `HkMinimap` no está espejado en esta ola, y el gesto de rueda necesita `drawnScale` y geometría de puntero que el crate no posee. `minimap_collapsed` solo impulsa por lo tanto **el sangrado lógico del botón de volver** (`12 + (30|160) + 8`), así que un host que monte su propio conjunto de controles en esa esquina obtiene la colocación exacta de Vue; los peldaños se exportan como `TREEMAP_STAGE_MIN_ZOOM` / `TREEMAP_STAGE_MAX_ZOOM` / `TREEMAP_STAGE_STEP_ZOOM`.
- **Sin API de medición.** Vue mide el lienzo (`clientWidth` / `clientHeight`); el espejo toma la caja como props `width` / `height` (320 cada una por defecto). Pase el ancho realmente renderizado.
- **Sin información sobre herramientas por celda.** Vue envuelve cada celda en `HkTooltip`; el `Tooltip` espejado no puede ser el marco absoluto de la celda, así que la celda lleva un `title` nativo junto a su `aria-label`: mismo texto, presentación de plataforma.

Las claves de i18n siguen el mismo patrón que el resto de la capa: Vue lee `hikari::treemap.drillPath` / `hikari::treemap.back`, el espejo lee `components.hk.treemap.*` con las mismas reservas inglesas («Drill path», «Back»).

**Una nota sobre este par de páginas.** `HkTreemapStage` importa `HkTreemap`; lo contrario nunca es cierto. Las dos páginas son por lo tanto **hermanas planas** en la navegación (`order` 490 y 500, ambas sin `parent`) en lugar de un compuesto y su hijo. Un grupo compuesto implicaría que el escenario forma parte del gráfico, cuando la dependencia va al revés: el gráfico es el núcleo de disposición reutilizable y el escenario es la superficie construida sobre él. Si busca las reglas de disposición que obedece una celda, están documentadas en [Treemap](./treemap.md); si quiere operar la composición, está en la página correcta.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `nodes` | `Array as PropType<HkTreemapNode[]>` | `() => []` | — |
| `valueFormatter` | `Function as PropType<HkTreemapValueFormatter>` | `undefined` | — |
| `emptyText` | `String` | `"No data"` | — |
| `ariaLabel` | `String` | `"Treemap"` | — |
| `zoomPercent` | `Number` | `undefined` | — |
| `minimapCollapsed` | `Boolean` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:zoomPercent` | `number` |
| `update:minimapCollapsed` | `boolean` |
| `select` | `string` |

### Rust

**Propiedades** — `TreemapStage`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `nodes` | `Vec<TreemapNode>` | `[]` | Caller-supplied tree (Vue: `nodes`, default `[]`). |
| `width` | `f64` | `320.0` | Canvas WIDTH in px (Vue measures the canvas; see the header). |
| `height` | `f64` | `320.0` | Canvas HEIGHT in px (Vue measures the canvas; see the header). |
| `drill_path` | `Vec<String>` | `[]` | The controlled drill path: ids from the root down to the shown level (Vue owns this internally). |
| `zoom_percent` | `f64` | `TREEMAP_STAGE_DEFAULT_ZOOM (100.0)` | The camera's zoom percent, clamped to 50–200 on render. |
| `pan_x` | `f64` | `0.0` | The camera's pan in canvas-local px. |
| `pan_y` | `f64` | `0.0` | — |
| `minimap_collapsed` | `bool` | `true` | Whether the (host-owned) minimap cluster is folded — it only moves the back button's inset here (see the header). |
| `empty_text` | `String` | `"No data".to_string()` | Text of the empty state (Vue: `emptyText`). |
| `aria_label` | `String` | `"Treemap".to_string()` | Accessible name of the canvas, and the ROOT breadcrumb's label (Vue: `ariaLabel`). |
| `value_formatter` | `Option<Callback<f64, String>>` | `None` | Value formatter (Vue: `valueFormatter`); `None` is Vue's default. |
| `on_drill` | `Option<EventHandler<String>>` | `None` | A GROUP cell was activated: append this id to `drill_path` (Vue: `pushDrill`'s drill branch). |
| `on_select` | `Option<EventHandler<String>>` | `None` | A LEAF cell was activated (Vue: `pushDrill`'s select emit). |
| `on_pop` | `Option<EventHandler<usize>>` | `None` | A breadcrumb / the back button asked for `drill_path[..len]` (Vue: `popTo`). |

<!-- api:end -->

## Accesibilidad

- El lienzo es un `role="application"` nombrado por `ariaLabel` («Treemap» por defecto). Es un rol fuerte —dice a la tecnología de asistencia que el host posee el modelo de interacción— y aquí es honesto, porque el escenario sí intercepta flechas, Enter y Espacio en lugar de dejarlos a la semántica de desplazamiento y botones del navegador.
- Cada celda es un `role="button"` con `tabindex="0"`, su nombre es el texto completo de la celda (`label: value · percent`), y Enter / Espacio la activan con `preventDefault`. Los grupos bajan, las hojas seleccionan, y los dos son indistinguibles desde fuera: a un usuario de lector de pantalla se le dice «api: 64 · 64%, button» y solo el resultado revela de qué tipo era.
- Los bloques de vista previa anidados dentro de una celda de grupo son `aria-hidden="true"` en ambos lados, así que la vista previa nunca duplica el anuncio de los hijos a los que está a punto de bajarse.
- La migaja es una `nav` con `aria-label` «Drill path»; los separadores son `aria-hidden`, y la migaja del nivel actual lleva `aria-current="page"`. Cada migaja es un botón real, así que subir es una vía normal de Tab y Enter y el control de volver es un extra, no la única salida.
- El control de volver es un botón cuyo único nombre es el `aria-label` «Back»; el glifo de cheurón es decorativo.
- Los estados vacíos son texto: `.hk-treemap__empty` cuando no hay datos en absoluto, y el `.hk-treemap-stage__empty` de nivel de escenario cuando un nivel bajado se quedó vacío (un grupo cuyos hijos desaparecieron todos tras una recarga). Ambos se anuncian como texto corriente.
- El zoom y el desplazamiento no tienen equivalente de teclado en ninguna implementación: la barra de zoom y el minimapa son recursos de puntero, y la rueda es solo de puntero. Un usuario de teclado puede bajar y volver, pero no puede cambiar la cámara; si una página depende de un peldaño concreto para ser legible, defina `zoomPercent` desde el host en lugar de pedir al usuario que se desplace.

## Componentes relacionados

- [Treemap](./treemap.md) — el gráfico estático sobre el que se construye este escenario: el mismo núcleo de disposición, el mismo cromo de celda, y el resumen aria que hereda.
