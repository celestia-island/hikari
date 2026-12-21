---
title: Gráfico de tendencia
icon: chart-line
component:
  layer: layer3
  group: canvas-visualization
  order: 280
  vue: HkTrendChart
  rust: TrendChart
---

# TrendChart Gráfico de tendencia

`HkTrendChart` dibuja series temporales etiquetadas —el componente las llama *plumas*— sobre una ventana de tiempo móvil, con guías de umbral de alarma opcionales. Cada pluma es `{ label, data: [{ time, value }], thresholds? }` y cada grupo de umbral es `hh` / `h` / `l` / `ll`, dibujado como guías horizontales discontinuas y punteadas con los colores de alarma.

- Recurra a él cuando la pregunta sea «qué está haciendo esta métrica ahora mismo»: CPU, latencia, profundidad de cola, tasa de peticiones. La ventana es el último `timeWindowMs` (cinco minutos por defecto), no todo el historial.
- Es **sin dependencias**: no hay ECharts, ni canvas, ni API de medición, ni animación. El componente es un subárbol SVG declarativo dibujado a mano, así que el primer renderizado *es* el fotograma terminado: una instantánea y un gráfico vivo son el mismo marcado.
- Un desglose categórico sobre una ventana es [DonutChart](./donut-chart.md); una comparación de barras entre categorías es `HkBarChart`. Ninguno de los dos lleva eje temporal.

## Importación

```tsx
import { HkTrendChart, type TrendPen, type AlarmThresholds } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TrendChart, TrendPen, TrendPoint, AlarmThresholds
use hikari_components::prelude::*; // TrendChartProps, rsx!, VNode
```

La forma en Rust es una función simple, `TrendChart(TrendChartProps { … })`. Dentro de `rsx!` toda prop puede omitirse; un gráfico sin `pens` renderiza un marco vacío. Toda la proyección vive en funciones puras en ambos lados —`trend_geometry` en `data::trend_chart`, `trendGeometry` en `trendGeometry.ts`— y la capa de renderizado solo concatena cadenas.

## Plumas, muestras y la ventana móvil

Una muestra es `{ time: epochMs, value }`, y se asume que las muestras de una pluma están en orden temporal ascendente; el componente no ordena nada. La ventana está cerrada por ambos extremos, `now - timeWindowMs … now`, y todo lo más antiguo o más nuevo se descarta antes de proyectar. Las muestras que caen en la misma x siguen dibujando un segmento real, así que una serie densa es una polilínea y una serie de una sola muestra no dibuja nada (una polilínea necesita dos puntos).

`now` es una **prop en ambos lados**, y es el único reloj del componente. Omítala y la ventana se congela en la muestra más nueva de todas las plumas, que es lo que hace reproducible un renderizado indistinguible; pase una marca de tiempo y la ventana termina ahí. Un `timeWindowMs` no positivo colapsa la ventana a un instante en lugar de dividir por cero.

```hikari tsx
import { HkTrendChart, type TrendPen } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const BASE = 1_000_000;
const frame: CSSProperties = { width: "560px" };
const PEN_COLORS = ["rgb(var(--color-primary))", "rgb(var(--color-success))"];

const pens: TrendPen[] = [
  {
    label: "cpu",
    data: [
      { time: BASE, value: 22 },
      { time: BASE + 20_000, value: 31 },
      { time: BASE + 40_000, value: 28 },
      { time: BASE + 60_000, value: 42 },
      { time: BASE + 80_000, value: 57 },
      { time: BASE + 100_000, value: 51 },
      { time: BASE + 120_000, value: 68 },
    ],
  },
  {
    label: "memory",
    data: [
      { time: BASE, value: 31 },
      { time: BASE + 30_000, value: 34 },
      { time: BASE + 60_000, value: 39 },
      { time: BASE + 90_000, value: 44 },
      { time: BASE + 120_000, value: 52 },
    ],
  },
];

export default () => (
  <div style={frame}>
    <HkTrendChart pens={pens} now={BASE + 120_000} timeWindowMs={120_000} />
    <ul style={{ listStyle: "none", padding: 0, margin: "8px 0 0", display: "flex", gap: "16px" }}>
      {pens.map((pen, index) => (
        <li key={pen.label} style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px" }}>
          <span
            aria-hidden="true"
            style={{ width: "12px", height: "2px", background: PEN_COLORS[index % PEN_COLORS.length] }}
          />
          <span>{pen.label}</span>
        </li>
      ))}
    </ul>
  </div>
);
```

```hikari rust
let base = 1_000_000.0_f64;
let cpu: Vec<TrendPoint> = [0.0_f64, 20_000.0, 40_000.0, 60_000.0, 80_000.0, 100_000.0, 120_000.0]
    .into_iter()
    .zip([22.0, 31.0, 28.0, 42.0, 57.0, 51.0, 68.0])
    .map(|(offset, value)| TrendPoint { time: base + offset, value })
    .collect();
let memory: Vec<TrendPoint> = [0.0_f64, 30_000.0, 60_000.0, 90_000.0, 120_000.0]
    .into_iter()
    .zip([31.0, 34.0, 39.0, 44.0, 52.0])
    .map(|(offset, value)| TrendPoint { time: base + offset, value })
    .collect();
let pens = vec![
    TrendPen { label: "cpu".to_string(), data: cpu, thresholds: None },
    TrendPen { label: "memory".to_string(), data: memory, thresholds: None },
];
rsx! {
    div { style: "width:560px",
        TrendChart {
            pens,
            now: Some(base + 120_000.0),
            time_window_ms: 120_000.0,
        }
    }
}
```

Ningún lado dibuja leyenda: las *etiquetas* de las plumas viajan en los datos pero nunca se pintan, así que el host escribe la clave él mismo (la tarjeta TSX lo hace con una pequeña lista bajo el marco). Es deliberado en ambos lados y no un hueco de estilización.

## Guías de umbral

El objeto `thresholds` de una pluma admite hasta cuatro valores: `hh` y `ll` son los extremos discontinuos, `h` y `l` los límites suaves punteados. Cada valor presente pasa a ser una línea horizontal en su y proyectada, dibujada **antes** que las plumas para que una pluma siga siendo legible encima. Los colores son fijos, no de tema: `hh` y `ll` son `#FF1744`, `h` es `#FF6D00`, `l` es `#FFD600`: la escalera de alarma que el componente heredó de la compilación de ECharts a la que sustituye.

`showThresholds` (predeterminado `true`) es el interruptor que las desactiva todas. Un umbral fuera del rango de valores mostrado se recorta, no se fija al borde, así que una guía que no se puede cruzar simplemente no se muestra.

```hikari tsx
import { HkTrendChart, type TrendPen } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const BASE = 1_000_000;
const frame: CSSProperties = { width: "400px" };

const pens: TrendPen[] = [
  {
    label: "load1",
    data: [
      { time: BASE, value: 2.1 },
      { time: BASE + 15_000, value: 3.4 },
      { time: BASE + 30_000, value: 5.8 },
      { time: BASE + 45_000, value: 7.2 },
      { time: BASE + 60_000, value: 9.1 },
    ],
    thresholds: { hh: 9, h: 7, l: 3 },
  },
];

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "400px" }}>
    <HkTrendChart pens={pens} now={BASE + 60_000} timeWindowMs={60_000} height="160px" />
    <HkTrendChart
      pens={pens}
      now={BASE + 60_000}
      timeWindowMs={60_000}
      height="160px"
      showThresholds={false}
    />
    <p style={{ margin: 0, fontSize: "12px", ...frame }}>Above: guides on. Below: `showThresholds` off.</p>
  </div>
);
```

```hikari rust
let base = 1_000_000.0_f64;
let load: Vec<TrendPoint> = [0.0_f64, 15_000.0, 30_000.0, 45_000.0, 60_000.0]
    .into_iter()
    .zip([2.1, 3.4, 5.8, 7.2, 9.1])
    .map(|(offset, value)| TrendPoint { time: base + offset, value })
    .collect();
let limits = AlarmThresholds { hh: Some(9.0), h: Some(7.0), l: Some(3.0), ll: None };
let upper_limits = limits.clone();
rsx! {
    div { style: "display:grid;gap:12px;width:400px",
        TrendChart {
            pens: vec![TrendPen { label: "load1".to_string(), data: load.clone(), thresholds: Some(limits) }],
            now: Some(base + 60_000.0),
            time_window_ms: 60_000.0,
            height: "160px".to_string(),
        }
        TrendChart {
            pens: vec![TrendPen { label: "load1".to_string(), data: load, thresholds: Some(upper_limits) }],
            now: Some(base + 60_000.0),
            time_window_ms: 60_000.0,
            height: "160px".to_string(),
            show_thresholds: false,
        }
    }
}
```

## Los extras que lleva la forma de Vue

`HkTrendChart` acepta props opcionales más allá del marco del espejo de Rust: `guides` con nombre a nivel de gráfico (líneas de nivel discontinuas con etiquetas en el borde izquierdo), tinta por muestra (`TrendPoint.fill` / `.hint`), números de rejilla del eje y (`yAxisFormat` más la regla de colisión `yAxisClearancePx`), marcas x de línea base (`xTickCount` + `xTickFormat` + `xTickDomain`), una `grid` de fondo tenue, un marco `plotPadding` redimensionable, una extensión y escalonada (`yDomain` con `padToMultiple` / `minSpan` / `floorAtZero`) y una anulación de `preserveAspectRatio`. **Con todas ellas ausentes el marcado es idéntico byte a byte al del espejo de Rust**, y por eso los ejemplos emparejados de arriba se ven igual en ambos lados.

`grid` (falso por defecto) dibuja la tinta tenue SOLO en las posiciones de marca que definen los extras de eje: las líneas horizontales exigen `yAxisFormat` (tres: inferior, media, superior) y las verticales exigen `xTickCount` con `xTickFormat`. Sin marcas no hay rejilla.

`plotPadding` es un mapa parcial de márgenes, `{ top?, right?, bottom?, left? }`, en px de viewBox: un lado omitido conserva el margen del marco de tamaño completo (30 arriba / 20 derecha / 40 abajo / 50 izquierda), así que una tarjeta compacta puede gastar su altura en el trazado en lugar de heredar los canales de un gráfico de tamaño completo — `HkMetricCard` pasa `{ top: 4, right: 8, bottom: 20, left: 32 }`.

`xTickDomain` (`"data"` por defecto) elige qué abarcan las marcas x. `"data"` mantiene la regla heredada: las marcas se reparten sobre las muestras mostradas y su número se recorta al de muestras existentes, así que una página con una sola muestra aplana el eje. `"window"` etiqueta en cambio toda la ventana móvil `timeWindowMs`, de modo que las marcas se quedan quietas mientras las muestras llegan una a una; cada etiqueta sigue formateándose con `xTickFormat`.

El mismo marcado está también disponible como cadena pura sin montar Vue: `renderTrendChartSvg(pens, options)` se exporta desde la raíz del paquete, así que un host puede incorporar una exportación estática o fijarla como URL `data:`. `trendGeometry`, `trendPenColor`, `trendWindowEnd` y las constantes `TREND_CHART_*` se exportan junto a ella.

**[D]** El espejo de Rust se detiene en ese marco compartido: registra `grid`, `plotPadding` y `xTickDomain` en sus props sin implementarlos, y no tiene `guides`, ni puntos, ni texto de ejes, ni `yDomain`, ni `preserveAspectRatio`, y siempre renderiza el relleno de área bajo cada línea: el marco predeterminado de Vue también lo hace, así que las imágenes base coinciden, pero los extras solo existen en el lado de Vue. La caída de atributos del host (`class` / `style` en `<HkTrendChart>`) también es solo de Vue; envuelva el gráfico de Rust en un `div` cuando necesite colocación.

```hikari tsx
import { HkTrendChart, type TrendPen } from "@celestia-island/hikari";

const BASE = 1_000_000;

const pens: TrendPen[] = [
  {
    label: "cost",
    data: [
      { time: BASE, value: 1.2 },
      { time: BASE + 30_000, value: 1.8 },
      { time: BASE + 60_000, value: 2.9 },
      { time: BASE + 90_000, value: 6.4 },
    ],
    thresholds: { hh: 5 },
  },
];

export default () => (
  <div style={{ width: "480px" }}>
    <HkTrendChart
      pens={pens}
      now={BASE + 90_000}
      timeWindowMs={90_000}
      height="180px"
      guides={[{ value: 3, label: "warning tier" }]}
      yAxisFormat={(value: number) => value.toFixed(1)}
      yDomain={{ padToMultiple: 2, floorAtZero: true }}
      xTickCount={3}
      xTickFormat={(timeMs: number) => `${Math.round((timeMs - BASE) / 1000)}s`}
    />
  </div>
);
```

Las entradas `guides` de arriba están escritas en línea y no mediante una anotación `TrendGuide[]` a propósito: `HkTrendChart.tsx` reexporta `TrendGuide` y `TrendYDomain` desde su propio módulo, pero `packages/vue/src/index.ts` se queda corto en esos dos nombres: hoy `import { type TrendGuide } from "@celestia-island/hikari"` da un `TS2305`, mientras que `TrendPen`, `TrendPoint` y `AlarmThresholds` sí llegan por el barrel.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `pens` | `Array as PropType<TrendPen[]>` | `() => []` | — |
| `height` | `String` | `"240px"` | — |
| `showThresholds` | `Boolean` | `true` | — |
| `timeWindowMs` | `Number` | `300_000` | — |
| `now` | `Number` | `undefined` | — |
| `width` | `Number` | `640` | — |
| `guides` | `Array as PropType<TrendGuide[]>` | `undefined` | — |
| `yAxisFormat` | `Function as PropType<(value: number) => string>` | `undefined` | — |
| `yAxisClearancePx` | `Number` | `0` | — |
| `xTickCount` | `Number` | `undefined` | — |
| `xTickFormat` | `Function as PropType<(timeMs: number) => string>` | `undefined` | — |
| `xTickDomain` | <code>String as PropType&lt;"data" &#124; "window"&gt;</code> | `"data"` | — |
| `grid` | `Boolean` | `false` | — |
| `plotPadding` | `Object as PropType<TrendPlotPadding>` | `undefined` | — |
| `yDomain` | `Object as PropType<TrendYDomain>` | `undefined` | — |
| `preserveAspectRatio` | <code>String as PropType&lt;"none" &#124; "xMidYMid meet"&gt;</code> | `"none"` | — |

### Rust

**Propiedades** — `TrendChart`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `pens` | `Vec<TrendPen>` | `[]` | The labelled series (Vue: `pens`, default `[]`). |
| `height` | `String` | `"240px".to_string()` | Vue's inline height on the root div (default `"240px"`); its px value also sizes the viewBox. |
| `show_thresholds` | `bool` | `true` | Draw the alarm threshold guides (Vue default true). |
| `time_window_ms` | `f64` | `TREND_CHART_TIME_WINDOW_MS (300_000.0)` | Rolling window length in ms (Vue default 300_000 — five minutes). |
| `now` | `Option<f64>` | `None` | The window's "now" in epoch ms. |
| `width` | `f64` | `TREND_CHART_WIDTH (640.0)` | The viewBox width (the mirror's frame; Vue let ECharts measure the container instead). |
| `grid` | `bool` | `false` | Vue-only visual ink: this mirror records the prop without drawing it. |
| `x_tick_domain` | `String` | `"data".to_string()` | Vue-only axis rule: this mirror records the prop without implementing it. |
| `plot_padding` | `TrendPlotPadding` | `Default::default()` | Vue-only plot frame: this mirror records the prop without implementing it. |

<!-- api:end -->

## Accesibilidad

- La raíz es un `div` sin rol y sin nombre accesible en **ambos** lados, y las etiquetas de las plumas nunca se renderizan. Un lector de pantalla no obtiene nada del gráfico, así que el host debe aportar la alternativa textual: un pie, un par `figure` / `figcaption`, o una tabla adyacente con las mismas cifras.
- Toda capa de tinta es decoración: el `<svg>` lleva una invisibilidad equivalente a `aria-hidden` solo porque nada de dentro es texto; las guías de umbral, los rellenos de área y las polilíneas son caminos sin contenido accesible.
- Nada es interactivo. No hay lectura al pasar por encima, ni cruz, ni información sobre herramientas, ni vía de teclado; el componente nunca reclama el foco. Un gráfico que el usuario deba interrogar necesita los números publicados al lado.
- La escalera de colores (primario del tema → éxito → advertencia → error → info, por índice de pluma) y los colores fijos de alarma son el único canal que separa una pluma de otra, así que un host con más de dos plumas en un mismo marco debería distinguirlas también por algo que no sea el tono.

## Componentes relacionados

- [DonutChart](./donut-chart.md) — el mismo enfoque SVG sin dependencias para un desglose de parte sobre el total.
