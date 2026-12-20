---
title: Flujo de uso
icon: chart-network
component:
  layer: layer3
  group: canvas-visualization
  order: 310
  vue: HkUsageFlow
---

# UsageFlow Flujo de uso

`HkUsageFlow` es un Sankey de tres etapas —llamante → pasarela → modelo— dibujado sobre una ventana de uso, con una tabla de leyenda de todos los modelos registrados debajo. Responde a «¿a dónde fue el tráfico»: qué clave condujo qué backend hacia qué modelo, y qué modelos están registrados pero inactivos. El componente es **tonto por diseño**: el host agrega las filas, elige la métrica (tokens, peticiones, coste) y aporta las cadenas de localización; este componente dispone los números ya resueltos.

- Recurra a él en una superficie de administración o consola que deba mostrar una distribución entre tres dimensiones conocidas a la vez. La disposición no conoce la métrica: las mismas filas se renderizan para cualquier magnitud.
- Las cintas se rellenan con el color del nodo **destino**, así que un flujo siempre se lee como «hacia esa barra».
- Un desglose de dos niveles es un [DonutChart](./donut-chart.md) más una leyenda; un valor en el tiempo es [TrendChart](./trend-chart.md). Este componente posee la tercera dimensión.

## Importación

```tsx
import {
  HkUsageFlow,
  type HkUsageFlowRow,
  type HkUsageFlowRosterEntry,
} from "@celestia-island/hikari";
```

`HkUsageFlow` **no tiene contrapartida en Rust** en esta versión: el crate no incluye ningún `UsageFlow`, así que una página de Rust o renderiza los números como tabla o aloja la isla de Vue. Todo lo de abajo es el contrato de Vue, y las tres secciones son fences TSX por esa razón.

## Filas, la plantilla y el marco de disposición

`rows` es una entrada por cada tripleta `{ source, middle, target }` distinta con la métrica como `value`. El componente no agrega: si le pasa dos veces la misma tripleta, ambas filas se dibujan. Una fila cuyo valor no es un número positivo no aporta nada, y un conjunto **sin** filas positivas renderiza la cara vacía en lugar de un eje sin barras.

`models` es la plantilla registrada *completa*. El orden de la plantilla fija el hueco de color de cada modelo, así que un modelo sin tráfico conserva su muestra y aparece como una fila de leyenda `--idle` en gris en lugar de desaparecer. Los modelos que sirvieron tráfico sin entrada en la plantilla se añaden tras la plantilla: el gráfico muestra lo que ocurrió, la leyenda muestra lo que existe.

`width` / `height` son el `viewBox` del SVG, en unidades de disposición, no en píxeles CSS: el gráfico escala a su contenedor con `preserveAspectRatio="xMidYMid meet"`, y el texto de las etiquetas se dimensiona en esas mismas unidades, así que un host elige un ancho que case con su columna en lugar de perseguir puntos de ruptura.

```hikari tsx
import { HkUsageFlow, type HkUsageFlowRow, type HkUsageFlowRosterEntry } from "@celestia-island/hikari";

const rows: HkUsageFlowRow[] = [
  { source: "key:ada", middle: "edge-eu", target: "sonnet", value: 420_000 },
  { source: "key:ada", middle: "edge-eu", target: "opus", value: 120_000 },
  { source: "key:grace", middle: "edge-us", target: "sonnet", value: 310_000 },
  { source: "key:grace", middle: "edge-us", target: "haiku", value: 260_000 },
  { source: "key:linus", middle: "edge-us", target: "haiku", value: 180_000 },
];

const models: HkUsageFlowRosterEntry[] = [
  { label: "opus" },
  { label: "sonnet" },
  { label: "haiku" },
  { label: "embed" },
];

export default () => (
  <div style={{ width: "720px" }}>
    <HkUsageFlow rows={rows} models={models} width={720} height={340} ariaLabel="Token usage by key, edge and model" />
  </div>
);
```

La etiqueta dentro de una barra se descarta cuando la barra es demasiado corta para llevar texto legible (`labelVisible`), así que las cadenas nunca se apilan unas sobre otras en una cola densa; la carga `data-hint` y la fila de leyenda siguen nombrando ese nodo.

## Plegar una cola larga

`maxNodes` limita los nodos por columna y pliega la cola en un solo cubo etiquetado con `othersLabel`: pase una cadena localizada («Others», «Otros»). El tope se fija a al menos `2` y a lo que el marco pueda apilar de verdad, así que un host no puede pedir una disposición que no cabe. El cubo conserva la forma de nodo ordinaria, así que lleva pista de hover y fila de leyenda como cualquier otro.

`labelMaxChars` es el presupuesto de recorte de una etiqueta de nodo en unidades de carácter, con el CJK contando dos: un id de clave con guiones múltiples no obtiene el doble de sitio que uno latino. El hover sigue dando la cadena completa por `data-hint`.

```hikari tsx
import { HkUsageFlow, type HkUsageFlowRow, type HkUsageFlowRosterEntry } from "@celestia-island/hikari";

const models: HkUsageFlowRosterEntry[] = [
  { label: "opus" },
  { label: "sonnet" },
  { label: "haiku" },
  { label: "embed" },
];

const rows: HkUsageFlowRow[] = [
  { source: "key:ada", middle: "edge-eu", target: "sonnet", value: 420_000 },
  { source: "key:ada", middle: "edge-eu", target: "opus", value: 120_000 },
  { source: "key:grace", middle: "edge-us", target: "sonnet", value: 310_000 },
  { source: "key:grace", middle: "edge-us", target: "haiku", value: 260_000 },
  { source: "key:linus", middle: "edge-us", target: "embed", value: 90_000 },
  { source: "key:ops-nightly", middle: "edge-apac", target: "haiku", value: 60_000 },
];

export default () => (
  <div style={{ width: "720px" }}>
    <HkUsageFlow
      rows={rows}
      models={models}
      maxNodes={2}
      othersLabel="Others"
      labelMaxChars={14}
      width={720}
      height={340}
    />
  </div>
);
```

Con `maxNodes={2}` la columna de pasarela conserva sus dos barras mayores y pliega `edge-apac` en «Others»; la columna de modelo hace lo mismo, y la leyenda sigue listando los cuatro modelos registrados con el tráfico que cada uno llevó de verdad.

## Números, colores y la cara vacía

`formatValue` formatea todo número de la leyenda y toda pista; omítalo y se usa el `toLocaleString()` del locale en tiempo de ejecución, y por eso un host que fije un locale pasa su propio formateador. La columna de porcentaje de la leyenda viene de `formatFlowPercent` sobre la proporción **sin redondear**, así que las filas pueden volver a sumarse sin desviación.

`colors` anula la escalera semántica incorporada (expresiones de tokens de tema). La muestra de la leyenda, el relleno de la barra y el de la cinta leen todos del mismo color resuelto, así que anularlo una vez basta. `showLegend={false}` descarta la tabla pero conserva el nombre accesible del gráfico, que entonces recurre a la propia cadena de resumen de proporciones de la leyenda.

```hikari tsx
import { HkUsageFlow, type HkUsageFlowRow, type HkUsageFlowRosterEntry } from "@celestia-island/hikari";

const models: HkUsageFlowRosterEntry[] = [{ label: "sonnet" }, { label: "embed" }];

// "embed" is registered but carried no traffic in this window: it renders
// an idle legend row at 0 while the chart draws only what happened.
const rows: HkUsageFlowRow[] = [
  { source: "key:ada", middle: "edge-eu", target: "sonnet", value: 12_480 },
  { source: "key:grace", middle: "edge-us", target: "sonnet", value: 8_120 },
];

const money = (value: number): string => `$${(value / 1_000).toFixed(2)}`;

export default () => (
  <div style={{ width: "640px" }}>
    <HkUsageFlow rows={rows} models={models} width={640} height={300} formatValue={money} emptyText="No usage in this window" />
  </div>
);
```

Si le pasa `rows={[]}`, el componente cambia a `hk-usage-flow--empty`: la línea `emptyText`, más la tabla de plantilla cuando se aportó, para que «todos los modelos registrados» siga teniendo respuesta. Esa rama lee cada fila como `0%` y `--idle`, que es el estado honesto, no un error. La cara vacía reserva la `height` del marco como altura mínima (una tarjeta vacía conserva el espacio del gráfico) y la leyenda del registro se ajusta dentro del marco.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `rows` | `asPropType<readonly HkUsageFlowRow[]>(Array)` | — | ✓ |
| `models` | <code>asPropType&lt;readonly HkUsageFlowRosterEntry[] &#124; null&gt;(Array)</code> | `null` | — |
| `formatValue` | `Function as PropType<(value: number) => string>` | `null` | — |
| `width` | `Number` | `960` | — |
| `height` | `Number` | `420` | — |
| `maxNodes` | `Number` | `10` | — |
| `othersLabel` | `String` | `"Others"` | — |
| `labelMaxChars` | `Number` | `28` | — |
| `colors` | <code>asPropType&lt;readonly string[] &#124; null&gt;(Array)</code> | `null` | — |
| `showLegend` | `Boolean` | `true` | — |
| `emptyText` | `String` | `"No data"` | — |
| `ariaLabel` | `String` | `null` | — |

<!-- api:end -->

## Accesibilidad

- Cuando hay datos, el `<svg>` de estilo circular es `role="img"` y posee el nombre accesible: `ariaLabel` cuando se da, y si no un resumen de proporciones construido a partir de la leyenda («sonnet 71%, embed 0%»). Los `aria-label` por barra faltan deliberadamente: un subárbol con rol `img` es presentacional, así que serían marcado muerto.
- La tabla de leyenda bajo el gráfico es texto real (filas `ul` / `li` con una etiqueta, un valor y un porcentaje) y **es** el desglose accesible. Mantenga `showLegend` activo salvo que el host renderice los mismos números en otro sitio.
- En la cara vacía la raíz es un `role="group"` con `ariaLabel` (o sin nombre alguno) y el `emptyText` dentro; las filas de leyenda siguen listando cada modelo a `0`.
- Las pistas de hover van por `data-hint`, la convención de la familia: no hay burbuja de `title` nativa ni biblioteca de gráficos, así que nada se abre solo y nada atrapa el foco.
- Nada es enfocable: ni una barra ni una fila de leyenda toma el foco, así que un usuario de teclado lee la tabla, no el gráfico.

## Componentes relacionados

- [DonutChart](./donut-chart.md) — el desglose de proporciones de dos niveles, cuando una tercera dimensión sería más gráfico del que la página puede leer.
