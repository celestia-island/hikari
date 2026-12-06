---
title: Mapa de árbol
icon: layout-dashboard
component:
  layer: layer3
  group: canvas-visualization
  order: 490
  vue: HkTreemap
  rust: Treemap
---

# Treemap Mapa de árbol

`HkTreemap` es el mapa de árbol escuadrado nativo de la familia: celdas pintadas con DOM, sin biblioteca de gráficos, sin `<svg>`. Las celdas se disponen con el algoritmo squarify (Bruls / Huizing / van Wijk) para que una composición se lea como área: la hoja más grande es la caja más grande, y toda caja lleva su etiqueta y su proporción en la medida en que haya sitio.

El orden de lectura es una escalera, no un corte: una celda alta muestra etiqueta, valor y proporción; una más corta muestra solo la etiqueta; una celda demasiado pequeña para texto se queda en un bloque de color silencioso cuya información sobre herramientas lleva la descripción completa. El resumen visualmente oculto y la pista de hover describen siempre toda hoja, encaje o no en pantalla.

- La versión **interactiva** —pulsar un grupo para ahondar en él, desplazar y hacer zoom, migaja de pan— es [TreemapStage](./treemap-stage.md). Esta página es el gráfico estático; esa página es la superficie que se opera.
- Una composición que es una proporción en lugar de una jerarquía es `DonutChart` o `BarChart`; un mapa de árbol carga área a un árbol.
- La forma de Rust, `Treemap`, comparte el núcleo de disposición con `TreemapStage` —literalmente las mismas funciones puras en `data::treemap`— y difiere de Vue en tres puntos documentados (medición, informaciones sobre herramientas, formateador).

## Importación

```tsx
import { HkTreemap, type HkTreemapNode, type HkTreemapValueFormatter } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Treemap, TreemapNode
use hikari_components::prelude::*; // TreemapProps, rsx!, VNode
```

`HkTreemap` es la exportación por defecto del barrel para este módulo (`HkTreemap`, con `HTreemap` como alias), y también exporta los dos tipos que necesita un host: `HkTreemapNode` y `HkTreemapValueFormatter`. `Treemap` es una función simple en la raíz del crate, `Treemap(TreemapProps { … })`, y `TreemapNode` es un nombre de la raíz del crate que **no** está en el prelude (`TreemapProps` sí).

## El modelo de nodo

Un nodo es `{ id, label, value, color?, children?, labelItalic? }`. Un nodo con una lista `children` **no vacía es un grupo**: su propio `value` nunca se cree, se deriva de sus descendientes, así que pase `0` y deje que la disposición sume las hojas. Un nodo sin hijos es una hoja y su `value` es su área.

`color` es un color sRGB opaco opcional: `#rgb`, `#rrggbb`, `#rrggbbaa`, `rgb()` / `rgba()` o `hsl()` / `hsla()`. Las celdas se pintan con DOM, así que técnicamente cualquier color CSS serviría en tiempo de renderizado, pero la tinta de contraste de la etiqueta y la leyenda siguen necesitando un valor concreto analizable, así que los colores no analizables o translúcidos recurren al color heredado de la paleta. El analizador es estricto en el lado de Rust (una cadena con basura al final como `"10x"` no analiza y recurre, donde el `parseFloat` de JavaScript la habría truncado).

`labelItalic` marca un cubo que es explícitamente **desconocido** o no atribuido: renderiza la etiqueta en cursiva para que la caja no se lea como una categoría ordinaria, y lo heredan los descendientes.

```hikari tsx
import { HkTreemap, type HkTreemapNode } from "@celestia-island/hikari";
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
    <HkTreemap nodes={nodes} height={240} />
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
    Treemap { nodes, width: 480.0, height: 240.0 }
}
```

El grupo `api` de arriba declara `value: 0` **a propósito**: su peso real (64) viene de sus dos hijos, y la leyenda sigue imprimiendo `api 64 (64%)` porque la disposición deriva el total. Ambas tarjetas miden 480px de ancho por construcción: la tarjeta de Vue pasa `height={240}` y deja que el gráfico mida su propio ancho; a la tarjeta de Rust se le dice `width: 480.0` explícitamente, que es el delta de medición de abajo.

## Disposición, leyenda y la escalera

El gráfico dibuja una lista plana de celdas en un único espacio de coordenadas: un grupo aporta una **placa** de color (el relleno del grupo, `aria-hidden`), una **banda de cabecera** (limitada a 22px, que lleva la etiqueta del grupo más su valor y proporción) y después sus hijos, que cabalgan sobre la placa en orden de pintado. El orden de profundidad es el orden de pintado, así que las celdas anidadas no necesitan contabilidad de z-index.

`showLegend` (predeterminado `true`) pinta una tira de leyenda categórica sobre el gráfico: un elemento por **hoja visible**, con la muestra, la etiqueta, el valor y el porcentaje. `emptyText` (predeterminado «No data») es el estado vacío. `valueFormatter` es un `(value: number) => string`; sin él, el valor predeterminado es `String(value)`: el espejo lo escribe `Option<Callback<f64, String>>` y `None` es exactamente el mismo valor predeterminado.

La escalera se calcula por celda a partir de su ancho y alto pintados contra unos suelos fijos (24px de ancho mínimo para una etiqueta, 56×40 para el valor y la proporción). Una caja más grande revela por lo tanto más, y la línea meta lee siempre `value · percent`.

```hikari tsx
import { HkTreemap, type HkTreemapNode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };
const nodes: HkTreemapNode[] = [
  {
    id: "attributed",
    label: "attributed",
    value: 0,
    color: "#0ea5e9",
    children: [
      { id: "a-1", label: "desk", value: 52 },
      { id: "a-2", label: "mobile", value: 30 },
    ],
  },
  { id: "unknown", label: "unattributed", labelItalic: true, value: 18, color: "#f59e0b" },
];

export default () => (
  <div style={frame}>
    <HkTreemap
      nodes={nodes}
      height={220}
      valueFormatter={(value: number) => `${value} req/s`}
    />
  </div>
);
```

```hikari rust
let nodes = vec![
    TreemapNode {
        id: "attributed".to_string(),
        label: "attributed".to_string(),
        value: 0.0,
        color: Some("#0ea5e9".to_string()),
        children: Some(vec![
            TreemapNode { id: "a-1".to_string(), label: "desk".to_string(), value: 52.0, ..Default::default() },
            TreemapNode { id: "a-2".to_string(), label: "mobile".to_string(), value: 30.0, ..Default::default() },
        ]),
        ..Default::default()
    },
    TreemapNode { id: "unknown".to_string(), label: "unattributed".to_string(), label_italic: true, value: 18.0, color: Some("#f59e0b".to_string()), ..Default::default() },
];
rsx! {
    Treemap {
        nodes,
        width: 520.0,
        height: 220.0,
        value_formatter: Some(Callback::new(|value: f64| format!("{value} req/s"))),
    }
}
```

El cubo en cursiva es el punto de este par: `unattributed` se renderiza con `hk-treemap__label--unknown` tanto en la celda como en la leyenda, así que un cubo explícito de «no sabemos quién es esto» nunca se lee como una categoría normal llamada «unattributed». El formateador es donde los dos lados se separan en el código: una prop de función en Vue, un `Callback<f64, String>` en Rust: la misma salida, distinto cableado.

## Medición, informaciones sobre herramientas y texto numérico

Tres deltas importan al comparar las dos formas, y los tres son estructurales y no cosméticos.

- **Sin API de medición en Rust.** Vue mide el elemento del gráfico (`ResizeObserver` → `clientWidth` / `clientHeight`) y dispone en la caja medida, así que el gráfico es responsivo y llena su padre. El espejo no tiene tal API: toma la caja del lienzo como props `width` / `height` (320 cada una por defecto) y escribe `height` en `.hk-treemap__body`. Un host debe pasar el ancho con el que renderiza de verdad, o las celdas se dispondrán en el rectángulo equivocado.
- **Sin información sobre herramientas por celda en Rust.** Vue envuelve cada celda en `HkTooltip`, cuyo envoltorio *es* el marco absoluto de la celda, así que pasar por encima de una caja muestra una descripción flotante. El `Tooltip` espejado no acepta prop `style` y tiene un envoltorio `position:relative`, así que no puede servir como ese marco; el espejo pone el mismo texto de pista en el `title` nativo de cada celda. La información es la misma; la presentación es la de la plataforma.
- **`summary_id` pasa a ser asunto del host.** Vue asigna el id del párrafo de resumen visualmente oculto con `useId()`, único por instancia y seguro para SSR. El espejo vale por defecto el literal `hk-treemap-summary`, así que **dos mapas de árbol en una página comparten id** salvo que el host pase valores `summary_id` distintos, y los ids duplicados hacen que el `aria-describedby` de ambos gráficos apunte al primer párrafo. Pase uno por gráfico.

El texto numérico también difiere en los bordes: `toFixed(1)` redondea medio alejándose de cero, el `{:.1}` de Rust redondea medio al par, y `1e21` se imprime distinto. Para los valores corrientes que lleva un gráfico los dos coinciden; un porcentaje exactamente en el punto medio puede no hacerlo.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `nodes` | `Array as PropType<HkTreemapNode[]>` | `() => []` | — |
| `height` | `[String, Number]` | `"320px"` | — |
| `showLegend` | `Boolean` | `true` | — |
| `valueFormatter` | `Function as PropType<HkTreemapValueFormatter>` | `undefined` | — |
| `emptyText` | `String` | `"No data"` | — |
| `ariaLabel` | `String` | `"Treemap"` | — |

### Rust

**Propiedades** — `Treemap`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `nodes` | `Vec<TreemapNode>` | `[]` | Caller-supplied tree (Vue: `nodes`, default `[]`). |
| `width` | `f64` | `320.0` | Plot canvas WIDTH in px. |
| `height` | `f64` | `320.0` | Plot canvas HEIGHT in px — written onto `.hk-treemap__body`, exactly the box Vue measures. |
| `show_legend` | `bool` | `true` | Render the categorical legend strip above the chart. |
| `empty_text` | `String` | `"No data".to_string()` | Text of the empty state (Vue: `emptyText`). |
| `aria_label` | `String` | `"Treemap".to_string()` | Accessible name of the chart region (Vue: `ariaLabel`). |
| `value_formatter` | `Option<Callback<f64, String>>` | `None` | Value formatter (Vue: `valueFormatter`); `None` is Vue's default. |
| `summary_id` | `String` | `"hk-treemap-summary".to_string()` | Unique id of the visually-hidden summary paragraph. |

<!-- api:end -->

## Accesibilidad

- La región del gráfico es un único `role="img"` nombrado por `ariaLabel` (predeterminado «Treemap»), y su `aria-describedby` apunta al párrafo de resumen oculto siempre que haya datos. Los usuarios de lector de pantalla obtienen por lo tanto el nombre del gráfico y una descripción textual completa de cada hoja visible —`api / edge-proxy: 40 (40%); api / billing: 24 (24%); web: 36 (36%)`— en lugar de tener que recorrer docenas de cajas sin etiquetar.
- Cada celda pintada lleva además su propio `role="img"` y `aria-label` (`label: value · percent`) más un `title` que coincide. Como la región padre ya es una imagen con descripción, estos nombres anidados son redundantes en su mayor parte para un lector de pantalla y útiles para el hover de puntero; son inofensivos, no determinantes.
- La placa de color del grupo es `aria-hidden="true"`: es el relleno detrás de los hijos, no contenido.
- La marca `labelItalic` es **solo visual**: nada en el marcado ni en el nombre accesible dice «unknown». Si la distinción importa, póngala en el texto de la etiqueta («unattributed»), como hace el ejemplo de arriba.
- La leyenda visible es un `<ul>` corriente de elementos `<li>` con la etiqueta como texto; es legible y su muestra es `aria-hidden`. Duplica la información del resumen, así que un lector de pantalla se encuentra las mismas cifras dos veces: acéptelo, o defina `showLegend={false}` cuando el resumen sea la única descripción que quiera.
- Los colores los aporta el host, y la tinta se deriva de la propia luminancia de cada placa sólida (contraste WCAG), recurriendo al negro puro cuando ni el blanco ni el casi-negro de la familia alcanzan AA. Un color **translúcido** no se mide (recurre al token de texto del tema), así que un relleno de alfa bajo puede seguir produciendo etiquetas de bajo contraste; pase colores opacos.
- Nada del gráfico estático es enfocable: ninguna celda es un botón, no se añade ninguna parada al orden de tabulación, y no hay forma de teclado de llegar a la información sobre herramientas de una celda concreta. Para eso existe [TreemapStage](./treemap-stage.md): sus celdas son botones reales.

## Componentes relacionados

- [TreemapStage](./treemap-stage.md) — el hermano interactivo: el mismo núcleo de disposición, con profundización, desplazamiento y zoom, y teclado.
