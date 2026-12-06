---
title: Gráfico de barras
icon: chart-bar
component:
  layer: layer3
  group: canvas-visualization
  order: 260
  vue: HkBarChart
  rust: BarChart
---

# BarChart Gráfico de barras

`HkBarChart` dibuja una barra por cubo sobre un SVG declarativo hecho a mano, sin biblioteca de gráficos, con líneas de guía en cero, la mitad y un máximo redondeado, una etiqueta x bajo cada barra, y pistas de hover que viajan por el canal de información sobre herramientas del propio consumidor. Es tonto por diseño: quien llama agrega y pasa cubos ya resueltos.

- Recurra a él cuando una serie de magnitudes etiquetadas deba compararse de un vistazo: tiempo de juego por día, recuentos por nivel, peticiones por hora.
- Un desglose de parte sobre el total de las mismas cifras es [DonutChart](./donut-chart.md); un gráfico de barras responde «qué grande es cada una», un anillo responde «qué fracción del total».
- Toda la geometría vive en un módulo de disposición puro (`barLayout` en Vue, `bar_layout` en Rust), ambos fijados por sus propias pruebas, así que las dos formas dibujan caminos idénticos a partir de valores idénticos.

## Importación

```tsx
import { HkBarChart, barLayout, niceMax, BAR_FRAME } from "@celestia-island/hikari";
import type { BarLayout, BarSlot } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // BarChart, BarDatum, bar_layout, nice_max, BAR_CHART_WIDTH
use hikari_components::prelude::*; // BarChartProps, rsx!, VNode, Callback
```

El tipo de bucket de Vue (`HkBarChartBar`) **no** se reexporta desde el barrel; declare su propio array `{ label: string; value: number; hint?: string }` y deje que se infiera, o importe el tipo desde el módulo propio del componente. En Rust el espejo es una función simple, `BarChart(BarChartProps { … })`; un cubo es `BarDatum { label, value, hint }`.

## Cubos, el marco y la escalera del eje

`bars` es obligatorio: cubos en orden de eje (del más antiguo al más nuevo para una tendencia). `width` y `height` son el viewBox del SVG, 640×220 por defecto; CSS escala el dibujo, así que el marco es una proporción, no un presupuesto de píxeles.

La escala vertical no es el máximo en crudo: `nice_max` redondea el pico por una escalera 1-2-5, así que un pico de 3 dibuja un eje hasta 5 y un pico de 3.7 dibuja hasta 4: un eje que lee «4» en lugar de «3.7». La entrada cero, negativa y `NaN` recurre a `1`, así que un gráfico siempre tiene un eje sensato. Las tres guías se dibujan en 0, la mitad y el máximo redondeado, cada una con su valor como etiqueta de eje.

Las barras son huecos iguales: un hueco mide `(width − 2 × 44) / n`, la barra de dentro es el 62% del hueco con un tope de 36px, y solo se redondean las esquinas superiores (fijadas para que una barra baja nunca las invierta).

```hikari tsx
import { HkBarChart } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

type Bar = { label: string; value: number };

const frame: CSSProperties = { maxWidth: "520px" };
const playtime: Bar[] = [
  { label: "Mon", value: 3 },
  { label: "Tue", value: 7 },
  { label: "Wed", value: 5 },
  { label: "Thu", value: 9 },
  { label: "Fri", value: 4 },
];

export default () => (
  <div style={frame}>
    <HkBarChart bars={playtime} ariaLabel="Playtime per weekday, hours" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "max-width:520px",
        BarChart {
            bars: vec![
                BarDatum { label: "Mon".to_string(), value: 3.0, hint: None },
                BarDatum { label: "Tue".to_string(), value: 7.0, hint: None },
                BarDatum { label: "Wed".to_string(), value: 5.0, hint: None },
                BarDatum { label: "Thu".to_string(), value: 9.0, hint: None },
                BarDatum { label: "Fri".to_string(), value: 4.0, hint: None },
            ],
            aria_label: Some("Playtime per weekday, hours".to_string()),
        }
    }
}
```

## Valores, pistas y el estado vacío

`formatValue` convierte en texto cada número que el gráfico escribe —las guías del eje, las etiquetas opcionales sobre la barra y el nombre accesible derivado—; el valor predeterminado es `String(Math.round(v))` en Vue y el mismo redondeo entero en el espejo. Pase un formateador cuando las magnitudes no sean recuentos simples (una duración, un porcentaje, una moneda).

La `hint` de un cubo recae en el `aria-label` de la barra **y** en su atributo `data-hint`; el valor predeterminado es `"{label}: {formatted value}"`. Hikari no renderiza ninguna burbuja de información sobre herramientas nativa: la información sobre herramientas propia del host lee `data-hint`, y por eso la misma cadena sirve para los dos propósitos.

Cuando todos los cubos son ceroo la lista está vacía, el componente no dibuja nada más que un `div.hk-bar-chart.hk-bar-chart--empty` que lleva `emptyText` («No data»). Un cubo cero dentro de un gráfico no vacío no dibuja ninguna barra: no hay astilla invisible sobre la que pasar por encima, así que no hay nada que pulsar ni enfocar ahí.

```hikari tsx
import { HkBarChart } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

type Bar = { label: string; value: number; hint?: string };

const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "520px" };
const mixed: Bar[] = [
  { label: "T1", value: 12, hint: "Tier 1 · 12 items" },
  { label: "T2", value: 0 },
  { label: "T3", value: 34, hint: "Tier 3 · 34 items" },
];
const idle: Bar[] = [
  { label: "Mon", value: 0 },
  { label: "Tue", value: 0 },
];

export default () => (
  <div style={frame}>
    <HkBarChart
      bars={mixed}
      showValues={true}
      formatValue={(value: number) => `${value}`}
      ariaLabel="Items per tier"
    />
    <HkBarChart bars={idle} emptyText="No activity this week" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:520px",
        BarChart {
            bars: vec![
                BarDatum { label: "T1".to_string(), value: 12.0, hint: Some("Tier 1 · 12 items".to_string()) },
                BarDatum { label: "T2".to_string(), value: 0.0, hint: None },
                BarDatum { label: "T3".to_string(), value: 34.0, hint: Some("Tier 3 · 34 items".to_string()) },
            ],
            aria_label: Some("Items per tier".to_string()),
        }
        BarChart {
            bars: vec![
                BarDatum { label: "Mon".to_string(), value: 0.0, hint: None },
                BarDatum { label: "Tue".to_string(), value: 0.0, hint: None },
            ],
            empty_text: "No activity this week".to_string(),
        }
    }
}
```

## El par atenuado, las marcas de hueco y la superficie de delta

Dos props opcionales cubren las necesidades del histograma por niveles. `showValues` pinta el valor formateado como una etiqueta pequeña sobre cada barra; un cubo cero no obtiene etiqueta, así que un hueco sin jugar nunca muestra un «0» perdido. `activeIndex` es la cabeza de un **par atenuado**: la barra de ese índice conserva su elevación de hover (`data-hot`) y todas las demás se atenúan (`data-dim`, opacidad de unos 0.45). El host lo cablea desde los eventos `hover`; `null` no dibuja ningún par.

El `icon` de un cubo sustituye su etiqueta x visible por una marca —la estrella de supership— posicionada desde la caja de 24 unidades de lucide a una marca de 12 unidades centrada en el centro óptico de la etiqueta. La cadena accesible sigue usando la `label` del cubo.

Los deltas documentados entre las dos formas:

- **`select` no está espejado.** Las barras de Vue son `<path>`s pulsables individualmente y emiten `select(index)`; las marcas del espejo viven dentro de un bloque opaco `dangerous_inner_html` donde no se puede enganchar ninguna escucha de Rust, así que el espejo no expone ningún `on_select` en lugar de uno que nunca podría dispararse. Cada barra conserva el `data-hint` / `aria-label` / `tabindex="0"` de Vue, así que un host puede delegar por índice de cubo él mismo.
- **`formatValue` es un `Callback`.** Vue toma una función simple; el espejo toma `Option<Callback<f64, String>>`, y `None` reproduce el valor predeterminado de Vue.
- **La caída de atributos no está espejada.** La raíz del espejo es un host inerte de `display: contents`, no la raíz `<svg>` de Vue, así que una `class` / `style` pasada a `"<BarChart>"` no tiene dónde recaer.

```hikari tsx
import { HkBarChart } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

type Bar = { label: string; value: number; hint?: string };

const frame: CSSProperties = { maxWidth: "520px" };
const tiers: Bar[] = [
  { label: "T1", value: 12 },
  { label: "T2", value: 20 },
  { label: "T3", value: 34 },
  { label: "T4", value: 9 },
];

export default () => {
  const active = ref<number | null>(null);
  return (
    <div style={frame}>
      <HkBarChart
        bars={tiers}
        activeIndex={active.value}
        showValues={true}
        ariaLabel="Tier histogram"
        onHover={(index: number | null) => { active.value = index; }}
        onSelect={(index: number) => { active.value = index; }}
      />
      <p>{active.value === null ? "Hover or focus a bar to isolate it." : `Focused: T${active.value + 1}`}</p>
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "max-width:520px",
        BarChart {
            bars: vec![
                BarDatum { label: "T1".to_string(), value: 12.0, hint: None },
                BarDatum { label: "T2".to_string(), value: 20.0, hint: None },
                BarDatum { label: "T3".to_string(), value: 34.0, hint: None },
                BarDatum { label: "T4".to_string(), value: 9.0, hint: None },
            ],
            format_value: Some(Callback::new(|value: f64| format!("{value:.0} pts"))),
            aria_label: Some("Tier histogram".to_string()),
        }
    }
}
```

La tarjeta de Vue es la interactiva: pasar por encima, enfocar o pulsar una barra escribe `activeIndex` desde el host y el par atenuado le sigue. La tarjeta de Rust es el mismo gráfico con un formateador `Callback`: una instantánea nunca ejecuta un hover, así que pinta sin ningún par.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `bars` | `Array as PropType<HkBarChartBar[]>` | — | ✓ |
| `width` | `Number` | `640` | — |
| `height` | `Number` | `220` | — |
| `formatValue` | `Function as PropType<(v: number) => string>` | `(v: number) => String(Math.round(v))` | — |
| `ariaLabel` | `String` | `null` | — |
| `emptyText` | `String` | `"No data"` | — |
| `showValues` | `Boolean` | `false` | — |
| `activeIndex` | <code>Number as PropType&lt;number &#124; null&gt;</code> | `null` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `select` | `number` |
| `hover` | <code>number &#124; null</code> |

### Rust

**Propiedades** — `BarChart`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `bars` | `Vec<BarDatum>` | `[]` | The buckets, in axis order (Vue: `bars`, required). |
| `width` | `f64` | `BAR_CHART_WIDTH (640.0)` | Frame size — the SVG viewBox; CSS scales it (Vue default 640). |
| `height` | `f64` | `BAR_CHART_HEIGHT (220.0)` | Vue default 220. |
| `format_value` | `Option<Callback<f64, String>>` | `None` | Value formatter for the axis guides and the aria label. |
| `aria_label` | `Option<String>` | `None` | Accessible name; `None` derives the value summary. |
| `empty_text` | `String` | `"No data".to_string()` | Rendered when every bucket is zero / the list is empty (Vue default `"No data"`). |

<!-- api:end -->

## Accesibilidad

- El svg lleva `role="img"` y un `aria-label`. Sin un `ariaLabel` explícito el nombre se deriva uniendo...
- Cada barra es un camino con `tabindex="0"`, así que las barras son alcanzables con teclado y el `aria-label` de cada una es su pista. El contenido accesible del gráfico es por lo tanto la suma de las barras, no una estructura visual, que es el intercambio correcto para una serie plana.
- Como el `aria-label` del camino sustituye el contenido propio del camino, la pista de hover **es** el nombre accesible; la información sobre herramientas visual de un host y su texto hablado deben mantenerse sincronizados, y por eso ambos vienen de la misma cadena.
- El par atenuado es solo color y opacidad: `data-dim` reduce la opacidad de una barra a unos 45% sin contrapartida accesible, así que un lector de pantalla oye las mismas etiquetas haya o no un par activo.
- Los ejes y las etiquetas x son nodos de texto dentro del mismo `<svg role="img">`, lo que significa que un lector de pantalla toma el nombre de la imagen y **no** recorre los nodos de texto individuales. No confíe en que las etiquetas del eje se anuncien.
- Las barras de Vue responden a `select` al pulsarse; nada en ninguna de las dos formas ofrece un equivalente de teclado de «activar esta barra», así que un taladro solo de clic es solo de puntero.

## Componentes relacionados

- [DonutChart](./donut-chart.md) — el anillo de parte sobre el total para el mismo tipo de agregado.
