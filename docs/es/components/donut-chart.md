---
title: Gráfico de anillo
icon: chart-pie
component:
  layer: layer3
  group: canvas-visualization
  order: 270
  vue: HkDonutChart
  rust: DonutChart
---

# DonutChart Gráfico de anillo

`HkDonutChart` dibuja un anillo más una leyenda de DOM troceada: segmentos de camino sobre un viewBox cuadrado (radio interior 40%, exterior 68%, empezando a las 12 en punto y avanzando en sentido horario en el orden de entrada), filas de leyenda que se apilan en columnas de altura fija con cada proporción en línea, y un foco de hover emparejado que eleva una porción y su fila de leyenda mientras atenúa el resto.

- Recurra a él cuando la pregunta sea «qué parte del total»: un conjunto de recuentos que suman y deberían compararse como fracciones.
- Una serie que deba compararse como magnitudes en lugar de proporciones es [BarChart](./bar-chart.md); un anillo normaliza, un gráfico de barras no.
- La geometría vive en un módulo puro (`donutSlices` en Vue, `donut_slices` en Rust), fijado por sus propias pruebas, así que ambas formas calculan arcos idénticos a partir de entradas idénticas.

## Importación

```tsx
import { HkDonutChart, donutSlices, chunkLegendItems, focusState } from "@celestia-island/hikari";
import type { HkDonutEntry, HkDonutSlice } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DonutChart, DonutEntry, DonutSlice, donut_slices, DONUT_SIZE
use hikari_components::prelude::*; // DonutChartProps, rsx!, VNode, Callback
```

`HkDonutEntry` y `HkDonutSlice` se exportan del barrel por nombre. En Rust el espejo es una función simple, `DonutChart(DonutChartProps { … })`; una entrada es `DonutEntry { key, label, value, color, icon }`.

## Entradas, proporciones y la escalera de relleno predeterminada

`entries` es obligatorio. Cada entrada es `{ key, label, value, color?, icon? }`: `key` es la identidad estable usada para el foco de hover y la carga de selección, `label` es el nombre localizado, y `value` es la magnitud en crudo. Las proporciones se calculan contra la **suma mostrada**, así que las entradas no positivas se descartan y todo lo demás se renormaliza. Una entrada única al 100% se parte en dos mitades de 180°, porque un arco solitario de 360° degenera.

Los colores están pre-resueltos: gana el `color` propio de la entrada, y una entrada sin él monta una escalera de diez pasos de `color-mix(in srgb, var(--color-primary) N%, var(--hi-color-muted))` descendiendo desde el 100%: puro de token, así que un cambio de tema repinta el anillo sin ningún JavaScript. Pase los recuentos en orden descendente para el aspecto previsto.

```hikari tsx
import { HkDonutChart } from "@celestia-island/hikari";
import type { HkDonutEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "420px" };
const entries: HkDonutEntry[] = [
  { key: "battleship", label: "Battleship", value: 42 },
  { key: "cruiser", label: "Cruiser", value: 28 },
  { key: "destroyer", label: "Destroyer", value: 19 },
  { key: "submarine", label: "Submarine", value: 11 },
];

export default () => (
  <div style={frame}>
    <HkDonutChart entries={entries} ariaLabel="Fleet composition" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "max-width:420px",
        DonutChart {
            entries: vec![
                DonutEntry { key: "battleship".to_string(), label: "Battleship".to_string(), value: 42.0, ..Default::default() },
                DonutEntry { key: "cruiser".to_string(), label: "Cruiser".to_string(), value: 28.0, ..Default::default() },
                DonutEntry { key: "destroyer".to_string(), label: "Destroyer".to_string(), value: 19.0, ..Default::default() },
                DonutEntry { key: "submarine".to_string(), label: "Submarine".to_string(), value: 11.0, ..Default::default() },
            ],
            aria_label: Some("Fleet composition".to_string()),
        }
    }
}
```

## La leyenda, sus columnas y el pie central

La leyenda es `div.hk-donut__legend` que contiene columnas `div.hk-donut__legend-col` de `legendRows` filas cada una (5 por defecto). Cada fila es un punto de color, una etiqueta y la proporción como porcentaje entero con un `%`. `showLegend` (predeterminado `true`) quita toda la leyenda al desactivarse; el anillo conserva su nombre accesible en cualquier caso.

El porcentaje de una fila es el **entero** `Math.round` de la proporción en crudo, y es el mismo número que usa la pista de la porción: volver a redondear el `percent` de 2 decimales podría discrepar de la leyenda, así que la implementación redondea una vez y lo guarda.

`centerValue` pinta un pie opcional dentro del anillo, anclado al centro de la caja. Es texto libre: no se calcula nada dentro, así que un total, un recuento o una etiqueta es elección del host. `size` (150 por defecto) es el ancho y alto intrínsecos del anillo cuadrado y su viewBox, así que un anillo más grande es un dibujo más grande, no uno escalado.

```hikari tsx
import { HkDonutChart } from "@celestia-island/hikari";
import type { HkDonutEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };
const entries: HkDonutEntry[] = [
  { key: "idle", label: "Idle", value: 60 },
  { key: "busy", label: "Busy", value: 30 },
  { key: "fault", label: "Fault", value: 10 },
];

export default () => (
  <div style={frame}>
    <HkDonutChart entries={entries} size={180} centerValue="100" ariaLabel="Node states" />
    <HkDonutChart entries={entries} size={120} legendRows={2} showLegend={false} ariaLabel="Node states, no legend" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        DonutChart {
            entries: vec![
                DonutEntry { key: "idle".to_string(), label: "Idle".to_string(), value: 60.0, ..Default::default() },
                DonutEntry { key: "busy".to_string(), label: "Busy".to_string(), value: 30.0, ..Default::default() },
                DonutEntry { key: "fault".to_string(), label: "Fault".to_string(), value: 10.0, ..Default::default() },
            ],
            size: 180.0,
            center_value: Some("100".to_string()),
            aria_label: Some("Node states".to_string()),
        }
        DonutChart {
            entries: vec![
                DonutEntry { key: "idle".to_string(), label: "Idle".to_string(), value: 60.0, ..Default::default() },
                DonutEntry { key: "busy".to_string(), label: "Busy".to_string(), value: 30.0, ..Default::default() },
                DonutEntry { key: "fault".to_string(), label: "Fault".to_string(), value: 10.0, ..Default::default() },
            ],
            size: 120.0,
            legend_rows: 2,
            show_legend: false,
            aria_label: Some("Node states, no legend".to_string()),
        }
    }
}
```

## Estado vacío, pistas y el foco de hover

Cuando todas las entradas son cero o la lista está vacía, el componente renderiza `div.hk-donut.hk-donut--empty` con `emptyText` («No data») y nada más: ni anillo, ni leyenda.

`hintOf` construye el texto de hover de cada porción; el valor predeterminado es `"{label} · {value} · {percentInt}%"`. La cadena recae en el `aria-label` y el `data-hint` de la porción y en el `data-hint` de su fila de leyenda: hikari no dibuja ninguna burbuja de título nativa, así que la información sobre herramientas del host lee el atributo.

Pasar por encima de una porción o de su fila de leyenda eleva el par (`is-hot`) y atenúa a los hermanos del bloque (`is-dim`) sin reescalar ninguna forma. El estado de hover espejado se limpia cada vez que cambian las `entries`, porque un elemento bajo el hover puede desmontarse bajo un puntero detenido sin disparar `mouseleave`: una clave muerta atenuaría el gráfico entero hasta que el puntero volviera a entrar deliberadamente.

Los deltas documentados entre las dos formas:

- **El foco de hover no está espejado.** El par elevado necesita un valor `hovered` reactivo por instancia, que la forma de Rust prohíbe; las clases se quedan en la hoja espejada pero el espejo nunca las emite.
- **`select` está cableado solo en las filas de leyenda.** Vue también emite desde cada `<path>` de porción; esas viven dentro de un bloque opaco `dangerous_inner_html` donde no se puede enganchar ninguna escucha de Rust. Con `showLegend: false` el espejo no tiene por lo tanto **ningún canal de clic**.
- **El slot con alcance `legendIcon` pasa a ser `DonutEntry::icon`**, un nodo opcional renderizado en lugar de la etiqueta de texto de la fila: el punto de color y la pista de la fila se quedan, exactamente como el slot de Vue.
- **`hintOf` es un `Callback<DonutSlice, String>`** en Rust; `None` reproduce el valor predeterminado de Vue. La caída de atributos (`class` / `style`) no está espejada.

```hikari tsx
import { HkDonutChart } from "@celestia-island/hikari";
import type { HkDonutEntry } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "420px" };
const entries: HkDonutEntry[] = [
  { key: "alpha", label: "Alpha", value: 34 },
  { key: "beta", label: "Beta", value: 26 },
  { key: "gamma", label: "Gamma", value: 40 },
];

export default () => {
  const picked = ref<string | null>(null);
  return (
    <div style={frame}>
      <HkDonutChart
        entries={entries}
        ariaLabel="Segments"
        onSelect={(key: string) => { picked.value = key; }}
      />
      <p>{picked.value === null ? "Click a slice or a legend row." : `Selected: ${picked.value}`}</p>
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "max-width:420px",
        DonutChart {
            entries: vec![
                DonutEntry { key: "alpha".to_string(), label: "Alpha".to_string(), value: 34.0, ..Default::default() },
                DonutEntry { key: "beta".to_string(), label: "Beta".to_string(), value: 26.0, ..Default::default() },
                DonutEntry { key: "gamma".to_string(), label: "Gamma".to_string(), value: 40.0, ..Default::default() },
            ],
            hint_of: Some(Callback::new(|slice: DonutSlice| format!("{} — {} units", slice.label, slice.value))),
            aria_label: Some("Segments".to_string()),
        }
    }
}
```

La tarjeta de Vue es la interactiva: un clic en una porción o en una fila de leyenda emite la `key` de la entrada. La tarjeta de Rust es el mismo gráfico con un formateador de pista propio; una instantánea nunca ejecuta un puntero, así que pinta sin elevación de hover ni selección.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `entries` | `Array as PropType<HkDonutEntry[]>` | — | ✓ |
| `size` | `Number` | `150` | — |
| `legendRows` | `Number` | `LEGEND_ROWS_PER_COLUMN` | — |
| `showLegend` | `Boolean` | `true` | — |
| `centerValue` | `String` | `null` | — |
| `hintOf` | `Function as PropType<(slice: HkDonutSlice) => string>` | `null` | — |
| `ariaLabel` | `String` | `null` | — |
| `emptyText` | `String` | `"No data"` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `select` | `string` |

### Rust

**Propiedades** — `DonutChart`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `entries` | `Vec<DonutEntry>` | `[]` | The slices' source rows; pass count-desc for the wowsp look (Vue: `entries`, required). |
| `size` | `f64` | `DONUT_SIZE (150.0)` | Square ring size (px, Vue default 150) — the SVG's intrinsic width/height and the viewBox. |
| `legend_rows` | `usize` | `DONUT_LEGEND_ROWS_PER_COLUMN (5)` | Legend rows per column (Vue default 5). |
| `show_legend` | `bool` | `true` | Render the DOM legend (Vue default true). |
| `center_value` | `Option<String>` | `None` | Optional center caption inside the ring (Vue default null). |
| `hint_of` | `Option<Callback<DonutSlice, String>>` | `None` | Per-slice hover hint (Vue: `hintOf`). |
| `aria_label` | `Option<String>` | `None` | Accessible name; `None` derives the legend summary. |
| `empty_text` | `String` | `"No data".to_string()` | Rendered when there is nothing to show (Vue default `"No data"`). |
| `on_select` | `Option<EventHandler<String>>` | `None` | Fired with the slice key when a legend row is clicked (Vue's `select` — see the header for the slice-side gap). |

<!-- api:end -->

## Accesibilidad

- La raíz es un div con `role="img"` y un `aria-label`. Sin un `ariaLabel` explícito el nombre es el resumen de la leyenda —cada porción como `"{label} {percentInt}%"`, unidas por comas—, que es legible para un puñado de porciones e inservible para una docena; pase un nombre de verdad.
- El anillo se anuncia como **una sola imagen**. Las filas de leyenda, los puntos de color y los porcentajes del mismo subárbol no son alcanzables por separado: un usuario de lector de pantalla obtiene el resumen, no la tabla. Un host que necesite un desglose por porción debe renderizar su propia lista junto al gráfico.
- Cada camino de porción tiene `tabindex="0"` y su pista como `aria-label`, así que las porciones son paradas de tabulación aunque estén dentro de un contenedor `role="img"`. Es una contradicción que conviene conocer: el foco entra en las porciones pero la estructura circundante no se expone.
- El foco del par es solo color y opacidad (`is-hot` / `is-dim`), sin contrapartida accesible: un lector de pantalla no oye ningún cambio cuando el puntero recorre el anillo.
- Las filas de leyenda son divs con un atributo `data-hint` y un manejador de clic, no botones: no son enfocables y no tienen rol, así que la vía propia de `select` de la leyenda es solo de puntero.
- La escalera de relleno predeterminada es una mezcla de diez pasos del token primario, que es una escala ordenada de tonos, no una paleta categórica: las porciones adyacentes en mitad de la escalera están cerca en luminosidad. Pase `color`s explícitos cuando las porciones deban distinguirse sin la leyenda.

## Componentes relacionados

- [BarChart](./bar-chart.md) — el mismo agregado dibujado como magnitudes comparables en lugar de proporciones.
