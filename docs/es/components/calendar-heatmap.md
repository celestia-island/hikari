---
title: Mapa de calor de calendario
icon: calendar-range
component:
  layer: layer3
  group: canvas-visualization
  order: 290
  vue: HkCalendarHeatmap
  rust: CalendarHeatmap
---

# CalendarHeatmap Mapa de calor de calendario

`HkCalendarHeatmap` es un mapa de calor de calendario al estilo de GitHub: un cuadrado por día, un raíl de días de la semana con el lunes primero, marcas de mes y dos tipos de celda en gris que nunca fingen ser datos. La intensidad se deriva del valor, no la elige quien llama: el nivel de un día es `ceil(value / max * 4)`, fijado a `1…4`, y un día cero o negativo es nivel `0`: el lavado vacío, que es de un color distinto al de la escalera del token primario a propósito.

- Recurra a él cuando la pregunta sea «¿cómo se veía esto día a día durante semanas o meses?»: uso, gasto, incidentes, registros. A la serie se le pide que sea densa (de más antiguo a más nuevo, rellenada con ceros, incluido hoy); quien llama posee la búsqueda, este componente posee la rejilla.
- Dibuja **solo tramos, sin `<svg>` y sin canvas**, así que cada celda es un elemento real que un host puede consultar o estilizar.
- Un único número como parte de un total es [GaugeRing](./gauge-ring.md); una serie sobre una ventana móvil de minutos es [TrendChart](./trend-chart.md).

## Importación

```tsx
import { HkCalendarHeatmap, type HkCalendarHeatmapDay } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CalendarHeatmap, HeatmapDay
use hikari_components::prelude::*; // CalendarHeatmapProps, rsx!, VNode
```

Ambas formas son datos planos de entrada y DOM de salida: un día es `{ date, value }` en cualquiera de los dos lados, con `date` una cadena ISO `YYYY-MM-DD`. Dentro de `rsx!` toda prop puede omitirse (ninguna es obligatoria): un `days` vacío renderiza la rejilla vacía en lugar de lanzar.

## La serie densa, los huecos y la escala de intensidad

`days` es la serie, `first` es la fecha de la primera actividad de la cuenta (o `null` si nunca), y *hoy* cierra la ventana: la aporta implícitamente la forma de Vue y la prop `today` en la forma de Rust. La rejilla se rellena hacia atrás hasta su primer lunes y hacia delante hasta un domingo, así que una ventana que empieza a mitad de mes sigue aterrizando en una rejilla de calendario completa. Las celdas caen en tres tipos:

- **day**: un valor real, pintado en la escalera de niveles.
- **gap before**: una fecha anterior a `first`: la cuenta no existía aún.
- **gap after**: una fecha posterior a `today`: la ventana no ha llegado a ella.

### Cómo se dibujan los tres tipos

Un hueco es una celda atenuada con `data-gap` y `aria-hidden="true"`; en el lado de Vue es también un objetivo de hover cuando existe el slot `tooltip`, porque «no hay datos para esta fecha» es una respuesta. Una fecha que el servidor sí entregó **nunca** se atenúa, ni siquiera más allá de `today`: una serie que corre sobre un reloj desviado conserva sus datos.

`max` fija la escala de intensidad entre ventanas. Déjelo fuera y el máximo se deriva de `days`, lo que significa que un mes tranquilo y un mes ajetreado se pintan en escalas distintas; un host que cambie de rango pasa el pico para que los colores sigan siendo comparables.

```hikari tsx
import { HkCalendarHeatmap, type HkCalendarHeatmapDay } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const START = Date.UTC(2026, 0, 5); // Mon 2026-01-05
const frame: CSSProperties = { width: "780px" };

const days: HkCalendarHeatmapDay[] = [];
for (let i = 0; i < 12 * 7; i += 1) {
  const date = new Date(START + i * 86_400_000).toISOString().slice(0, 10);
  const weekday = new Date(START + i * 86_400_000).getUTCDay();
  const value = weekday === 0 || weekday === 6 ? 0 : ((i * 37) % 11) * 12;
  days.push({ date, value });
}

export default () => (
  <div style={frame}>
    <HkCalendarHeatmap days={days} first="2026-01-05" max={480} unit="calls" />
  </div>
);
```

```hikari rust
// Mon 2026-01-05 forward, one dense row per day (weekends zero-filled).
// Seven rows per Monday, weekends zero-filled. `heatmap_week` is the one
// helper both Rust examples share; it is plain date arithmetic on the ISO
// string, so a sample never needs a clock.
fn heatmap_week(monday: &str, week: usize) -> Vec<HeatmapDay> {
    let day_of_month = monday[8..10].parse::<usize>().unwrap_or(1);
    (0..7)
        .map(|offset| {
            let value = match offset {
                5 | 6 => 0.0,
                _ => (((week * 7 + offset) * 37) % 11) as f64 * 12.0,
            };
            HeatmapDay {
                date: format!("{}{:02}", &monday[..8], day_of_month + offset),
                value,
            }
        })
        .collect()
}

let starts = [
    "2026-01-05", "2026-01-12", "2026-01-19", "2026-01-26", "2026-02-02", "2026-02-09",
    "2026-02-16", "2026-02-23", "2026-03-02", "2026-03-09", "2026-03-16", "2026-03-23",
];
let days: Vec<HeatmapDay> = starts
    .iter()
    .enumerate()
    .flat_map(|(week, monday)| heatmap_week(monday, week))
    .collect();
rsx! {
    div { style: "width:780px",
        CalendarHeatmap {
            days,
            first: Some("2026-01-05".to_string()),
            max: Some(480.0),
            today: Some("2026-03-29".to_string()),
            unit: "calls".to_string(),
        }
    }
}
```

`today` es una prop en el lado de Rust (para que un host y sus pruebas puedan fijar el reloj) y **no es prop en absoluto en Vue**, que lee la fecha UTC en cada recálculo: la cabecera del espejo lo registra como el delta documentado. Por eso las tarjetas TSX de arriba no pasan nada y la tarjeta de Rust fija un día explícito. `unit` solo decora el título de la celda («March 4, 2026 · 120 calls»); no se pinta en ningún otro sitio.

## Leyenda, barra de herramientas y desplazamiento

La fila de cabecera es una leyenda —«Less», las cinco muestras y «More»— más lo que el host ponga en el slot `toolbar` a su derecha. Ese slot es donde van las pestañas de rango: el componente mismo no tiene concepto de rango, dibuja exactamente la serie densa que se le dio.

La tira se desplaza horizontalmente por la barra de superposición propia de la biblioteca, nunca por una nativa, y **se abre en el día más nuevo** por defecto (`anchor="end"` es el valor predeterminado de Vue que este espejo fija), porque una rejilla de un año de ancho empieza de otro modo en el borde más antiguo y desvaído. La forma de Vue expone `anchor` para volver a `start`, y se vuelve a aparcar al final siempre que cambian `days`.

```hikari tsx
import { HkCalendarHeatmap, type HkCalendarHeatmapDay } from "@celestia-island/hikari";
import { ref } from "vue";

const START = Date.UTC(2026, 1, 2); // Mon 2026-02-02

function build(weeks: number): HkCalendarHeatmapDay[] {
  const out: HkCalendarHeatmapDay[] = [];
  for (let i = 0; i < weeks * 7; i += 1) {
    const date = new Date(START + i * 86_400_000).toISOString().slice(0, 10);
    out.push({ date, value: ((i * 13) % 9) * 4 });
  }
  return out;
}

const weeks = ref(26);
const series = build(26);

const tabs = [
  { label: "26 weeks", weeks: 26 },
  { label: "52 weeks", weeks: 52 },
];

export default () => (
  <div style={{ width: "700px" }}>
    <HkCalendarHeatmap
      days={series}
      first="2026-02-02"
      unit="requests"
      v-slots={{
        toolbar: () => (
          <div style={{ display: "flex", gap: "6px" }}>
            {tabs.map((tab) => (
              <button
                key={tab.label}
                type="button"
                onClick={() => { weeks.value = tab.weeks; }}
                aria-pressed={weeks.value === tab.weeks}
              >
                {tab.label}
              </button>
            ))}
          </div>
        ),
      }}
    />
  </div>
);
```

```hikari rust
fn heatmap_week(monday: &str, week: usize) -> Vec<HeatmapDay> {
    let day_of_month = monday[8..10].parse::<usize>().unwrap_or(1);
    (0..7)
        .map(|offset| HeatmapDay {
            date: format!("{}{:02}", &monday[..8], day_of_month + offset),
            value: (((week * 7 + offset) * 13) % 9) as f64 * 4.0,
        })
        .collect()
}

let days: Vec<HeatmapDay> = ["2026-02-02", "2026-02-09", "2026-02-16", "2026-02-23"]
    .iter()
    .enumerate()
    .flat_map(|(week, monday)| heatmap_week(monday, week))
    .collect();
rsx! {
    div { style: "width:700px",
        CalendarHeatmap {
            days,
            first: Some("2026-02-02".to_string()),
            today: Some("2026-08-01".to_string()),
            unit: "requests".to_string(),
            toolbar: Some(rsx! {
                div { style: "display:flex;gap:6px",
                    Button { size: ButtonSize::Sm, "26 weeks" }
                    Button { size: ButtonSize::Sm, "52 weeks" }
                }
            }),
        }
    }
}
```

La barra de herramientas es un slot simple en ambos lados: Rust toma un único `Element` preconstruido, Vue toma una función de renderizado. Ninguna forma da estado al slot: un conmutador de rango es un `ref` del propio host.

## Informaciones de hover, y lo que el espejo deja fuera

El slot `tooltip` de Vue decide el contenido de **un único popup de hover compartido y teletransportado** para toda la rejilla (carga `{ cell }`, el mismo `CalendarCell` que renderiza la rejilla). Eso importa a ancho de año: un popover ingenuo por celda monta ~370 instancias, así que el componente posee uno solo y lo reancla por fotograma mientras está visible. Sin el slot vale el comportamiento anterior: las celdas de día conservan su `title` nativo, y las celdas de hueco no dicen nada.

El espejo de Rust **no tiene slot de información sobre herramientas ni tiempo de ejecución de popup**: sus celdas de día llevan el mismo `title` accesible (construido con la misma plantilla, con los nombres CLDR que aporta la capa de fecha del crate) y sus celdas de hueco se quedan en silencio. Tampoco tiene prop `anchor`: la tira siempre se abre en el día más nuevo.

Otras dos diferencias que conviene saber antes de portar:

- **Locale.** Vue formatea por `Intl.DateTimeFormat` con zona UTC explícita; Rust formatea por el `DateLocale` de `hikari_i18n`, respaldado por CLDR, elegido por la prop `language` (`None` = el idioma del contexto de i18n). Vue no tiene prop `language`: sigue su propio contexto.
- **Resumen `aria-label`.** Ambos construyen «Daily usage across N weeks» desde la misma familia de claves de i18n (`components.hk.calendarHeatmap.*` / `hikari::calendarHeatmap.*`), así que las dos rejillas anuncian la misma frase.

```hikari tsx
import { HkCalendarHeatmap, type HkCalendarHeatmapDay } from "@celestia-island/hikari";

const START = Date.UTC(2026, 3, 6); // Mon 2026-04-06

const days: HkCalendarHeatmapDay[] = Array.from({ length: 35 }, (_, i) => ({
  date: new Date(START + i * 86_400_000).toISOString().slice(0, 10),
  value: i % 5 === 0 ? 0 : (i % 7) * 3,
}));

const describe = (cell: { kind: string; date: string; value?: number }): string =>
  cell.kind === "day" ? `${cell.date}: ${cell.value ?? 0} builds` : `${cell.date}: no data`;

export default () => (
  <div style={{ width: "520px" }}>
    <HkCalendarHeatmap
      days={days}
      first="2026-04-06"
      unit="builds"
      v-slots={{
        tooltip: ({ cell }: { cell: { kind: string; date: string; value?: number } }) => (
          <span>{describe(cell)}</span>
        ),
      }}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `days` | `Array as PropType<HkCalendarHeatmapDay[]>` | — | ✓ |
| `first` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `unit` | `String` | `""` | — |
| `max` | <code>Number as PropType&lt;number &#124; null&gt;</code> | `null` | — |
| `cellSize` | `Number` | `14` | — |
| `cellGap` | `Number` | `3` | — |
| `anchor` | <code>String as PropType&lt;"start" &#124; "end"&gt;</code> | `"end"` | — |

### Rust

**Propiedades** — `CalendarHeatmap`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `days` | `Vec<HeatmapDay>` | `[]` | The dense daily series, oldest → newest, inclusive of today. |
| `first` | `Option<String>` | `None` | The account's first activity date (Vue: `first`, null = never). |
| `unit` | `String` | `""` | The unit the legend/tooltip names ("" = unitless values). |
| `max` | `Option<f64>` | `None` | Peak day pinned across windows; `None` derives it from `days`. |
| `cell_size` | `f64` | `14.0` | Square-cell scale (Vue: `cellSize`, default 14). |
| `cell_gap` | `f64` | `3.0` | Gap between cells (Vue: `cellGap`, default 3). |
| `today` | `Option<String>` | `None` | The UTC "today" the window is clamped against (Vue calls `todayIso()`); `None` = the host's UTC today. |
| `language` | `Option<hikari_i18n::Language>` | `None` | The label locale; `None` = the i18n context's active language. |
| `toolbar` | `Option<Element>` | `None` | The `toolbar` slot, right of the legend (range tabs / controls). |

<!-- api:end -->

## Accesibilidad

- La rejilla es `role="img"` con un `aria-label` que nombra el rango («Daily usage across N weeks»), y el raíl de días de la semana es `aria-hidden`. Un usuario de lector de pantalla obtiene por lo tanto una frase de resumen y no 370 celdas: publique los números en otro sitio cuando importen.
- Las celdas de hueco son `aria-hidden="true"` en ambos lados, así que «no hay datos antes de que existiera la cuenta» es una distinción solo visual; el mismo `aria-hidden` las deja fuera del orden de lectura del todo.
- Las celdas de día llevan un `title`, no un `aria-label`: el texto de la información sobre herramientas llega a un lector de pantalla como descripción, no como nombre de la celda, y no hay ningún rol que haga direccionable una celda individual.
- Los títulos localizados de celda de la forma de Rust vienen de la misma plantilla que los de la forma de Vue (`{date} · {n} {unit}` / `{date} · {n}`), así que un título leído en un lado dice lo mismo que en el otro.
- La tira se abre en el día más nuevo; un usuario de teclado aterriza en una región desplazada horizontalmente, así que mantenga el rango interesante alcanzable sin arrastrar.

## Componentes relacionados

- [GaugeRing](./gauge-ring.md) — la misma lectura de «parte de un total» para una sola cifra, cuando una rejilla por día es más historia de la que la página necesita.
