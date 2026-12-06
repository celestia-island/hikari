---
title: Anillo de medidor
icon: circle-gauge
component:
  layer: layer3
  group: canvas-visualization
  order: 300
  vue: HkGaugeRing
  rust: GaugeRing
---

# GaugeRing Anillo de medidor

`HkGaugeRing` apila anillos de porcentaje concéntricos —el más externo primero— alrededor de una lectura centrada opcional. Cada anillo es `{ pct, color, trackColor }` y se dibuja como un arco de su circunferencia, así que un anillo al 72% es una pista con un barrido del 72% encima. Es la superficie de «cuán lleno está este dato»: uso de cuota, presupuesto gastado, tasa de aciertos de caché, progreso de una tarea.

- Recurra a él cuando un puñado de proporciones relacionadas deban ir juntas y un número solo no muestre lo cerca que está del techo. Esas proporciones deberían compartir un eje: normalmente una unidad en la que 100% significa «agotado».
- Un único importe lineal es una barra de progreso; un desglose de un total en partes es [DonutChart](./donut-chart.md); un valor a lo largo del tiempo es [TrendChart](./trend-chart.md).
- La forma de Rust es el mismo componente con una comodidad extra (`pct` / `color` / `trackColor` cuando `rings` es `None`) y sin animación de montaje.

## Importación

```tsx
import { HkGaugeRing } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // GaugeRing, GaugeRingData
use hikari_components::prelude::*; // GaugeRingProps, rsx!, VNode
```

La forma de Vue es `HkGaugeRing`; `rings` es obligatoria allí. La función de Rust es `GaugeRing(GaugeRingProps { … })` y `rings` es `Option<Vec<GaugeRingData>>`: `None` toma la comodidad de un solo anillo, `Some(vec![])` reproduce el «ningún anillo» de Vue. Dentro de `rsx!` toda otra prop puede omitirse y toma el valor predeterminado de Vue.

## Anillos, radios y el tope de anillos

Los anillos se disponen de fuera hacia dentro. El primer radio es `(size - strokeWidth) / 2`; cada anillo siguiente entra `strokeWidth + gap`, y el bucle **se detiene** en cuanto el siguiente radio fuera menor que medio trazo: un medidor pequeño dibuja en silencio menos anillos de los que pasó en lugar de solaparlos. `size` es el diámetro exterior y la raíz es exactamente `size × size` en ambos lados.

`pct` se fija solo por arriba (`Math.min(pct, 100)`), así que `120` dibuja un anillo completo y `-20` dibuja un desplazamiento negativo: el arco desaparece tras la pista en lugar de lanzar una excepción. Ese es el comportamiento incluido en ambos lados, mantenido en lugar de «arreglado».

```hikari tsx
import { HkGaugeRing } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "flex", gap: "24px", alignItems: "center" };
const rings = [
  { pct: 72, color: "rgb(var(--color-primary))", trackColor: "rgb(var(--color-text) / 8%)" },
  { pct: 58, color: "rgb(var(--color-success))", trackColor: "rgb(var(--color-text) / 8%)" },
  { pct: 41, color: "rgb(var(--color-warning))", trackColor: "rgb(var(--color-text) / 8%)" },
];

export default () => (
  <div style={frame}>
    <HkGaugeRing rings={rings} size={180} centerValue="72%" centerLabel="Tokens used" />
    <HkGaugeRing rings={[{ pct: 92, color: "rgb(var(--color-error))", trackColor: "rgb(var(--color-text) / 8%)" }]} size={120} centerValue="92%" />
    <HkGaugeRing rings={[]} centerValue="—" />
  </div>
);
```

```hikari rust
let rings = vec![
    GaugeRingData { pct: 72.0, color: "rgb(var(--color-primary))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() },
    GaugeRingData { pct: 58.0, color: "rgb(var(--color-success))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() },
    GaugeRingData { pct: 41.0, color: "rgb(var(--color-warning))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() },
];
rsx! {
    div { style: "display:flex;gap:24px;align-items:center",
        GaugeRing { rings: Some(rings), size: 180.0, center_value: Some("72%".to_string()), center_label: "Tokens used".to_string() }
        GaugeRing { pct: 92.0, color: "rgb(var(--color-error))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string(), size: 120.0, center_value: Some("92%".to_string()) }
        GaugeRing { rings: Some(vec![]), center_value: Some("—".to_string()) }
    }
}
```

El anillo central es el único lugar donde las dos formas se escriben distinto: Vue no tiene atajo de un solo anillo y siempre pasa un array, mientras que los `pct` / `color` / `track_color` de Rust solo se leen cuando `rings` es `None`. El tercer medidor pasa un array vacío a propósito: `Some(vec![])` es el `rings={[]}` de Vue, un marco vacío con lectura y sin anillo.

## La lectura central, tamaños y huecos

`centerValue` es el titular (`.hk-gauge-ring-value`) y `centerLabel` la leyenda bajo él (`.hk-gauge-ring-label`); ambos faltan cuando están vacíos, y todo el bloque central desaparece cuando faltan los dos. No hay ningún otro slot: un medidor con un gráfico dentro son dos componentes apilados por el host.

`strokeWidth` (predeterminado 8) y `gap` (predeterminado 6) van en px y no se escalan con `size`, así que un medidor de 44px con tres anillos se queda sin sitio según el tope de anillos de arriba. Los tamaños de los ejemplos de arriba se eligen frente a eso: un marco de 120px lleva felizmente un anillo, no tres.

```hikari tsx
import { HkGaugeRing } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "flex", gap: "20px", alignItems: "center" };
const share = (pct: number, color: string) => ({ pct, color, trackColor: "rgb(var(--color-text) / 8%)" });

export default () => (
  <div style={frame}>
    <HkGaugeRing rings={[share(64, "rgb(var(--color-primary))")]} size={96} strokeWidth={12} gap={0} centerLabel="cpu" />
    <HkGaugeRing
      rings={[share(64, "rgb(var(--color-primary))"), share(38, "rgb(var(--color-success))")]}
      size={96}
      strokeWidth={6}
      gap={2}
      centerLabel="cpu"
    />
    <HkGaugeRing
      rings={[share(64, "rgb(var(--color-primary))"), share(38, "rgb(var(--color-success))")]}
      size={96}
      strokeWidth={6}
      gap={8}
      centerLabel="cpu"
    />
  </div>
);
```

```hikari rust
let wide = vec![GaugeRingData { pct: 64.0, color: "rgb(var(--color-primary))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() }];
let pair = vec![
    GaugeRingData { pct: 64.0, color: "rgb(var(--color-primary))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() },
    GaugeRingData { pct: 38.0, color: "rgb(var(--color-success))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() },
];
rsx! {
    div { style: "display:flex;gap:20px;align-items:center",
        GaugeRing { rings: Some(wide), size: 96.0, stroke_width: 12.0, gap: 0.0, center_label: "cpu".to_string() }
        GaugeRing { rings: Some(pair.clone()), size: 96.0, stroke_width: 6.0, gap: 2.0, center_label: "cpu".to_string() }
        GaugeRing { rings: Some(pair), size: 96.0, stroke_width: 6.0, gap: 8.0, center_label: "cpu".to_string() }
    }
}
```

## La animación, y lo que el espejo no lleva

`animate` (verdadero por defecto) es el barrido: Vue renderiza los arcos con progreso `0`, pasa a `1` en el siguiente fotograma a través del bus de animaciones, y mantiene una transición `stroke-dashoffset` de `0.8s` en el arco. Que `rings` cambie vuelve a lanzar la rampa, así que un valor nuevo barre desde cero en lugar de saltar.

**[D]** El espejo de Rust no tiene rampa: siempre pasa el `1.0` asentado, porque una pasada de renderizado allí puede no sostener estado reactivo. La transición de `0.8s` se sigue emitiendo en el arco, así que un re-renderizado que entregue un `pct` nuevo anima desde su desplazamiento anterior; solo falta el barrido de montaje desde cero. `prefers-reduced-motion` lo maneja la hoja de estilos, en ambos lados.

Los colores viajan **tanto en declaraciones `style` en línea como** en el atributo de presentación `stroke`, en ambas formas. Eso es deliberado y está documentado en ambas fuentes: una referencia `var()` dentro de un atributo de presentación no se sustituye en todos los motores, y de lo contrario Firefox descartaría la declaración y pintaría `stroke: none`: un anillo invisible.

```hikari tsx
import { HkGaugeRing } from "@celestia-island/hikari";
import { ref } from "vue";

const levels = [12, 47, 88];
const index = ref(0);

export default () => (
  <div style={{ display: "grid", gap: "12px", justifyItems: "start" }}>
    <HkGaugeRing
      rings={[{ pct: levels[index.value] ?? 0, color: "rgb(var(--color-primary))", trackColor: "rgb(var(--color-text) / 8%)" }]}
      size={140}
      centerValue={`${levels[index.value] ?? 0}%`}
      centerLabel="quota"
    />
    <button
      type="button"
      onClick={() => { index.value = ((index.value ?? 0) + 1) % levels.length; }}
    >
      Next value
    </button>
  </div>
);
```

La tarjeta de Rust para esto sería el marco declarativo de arriba con un `pct` fijo; una instantánea no tiene manejador que ejecutar, así que los ejemplos emparejados se quedan en las dos primeras secciones.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `rings` | `Array as () => RingData[]` | — | ✓ |
| `size` | `Number` | `140` | — |
| `strokeWidth` | `Number` | `8` | — |
| `gap` | `Number` | `6` | — |
| `centerLabel` | `String` | `""` | — |
| `centerValue` | `String` | `""` | — |
| `animate` | `Boolean` | `true` | — |

### Rust

**Propiedades** — `GaugeRing`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `rings` | `Option<Vec<GaugeRingData>>` | `None` | The rings, outermost first (Vue: `rings`, required there). |
| `size` | `f64` | `GAUGE_RING_SIZE (140.0)` | Outer diameter in px (Vue default 140). |
| `stroke_width` | `f64` | `GAUGE_RING_STROKE_WIDTH (8.0)` | Stroke width in px (Vue default 8). |
| `gap` | `f64` | `GAUGE_RING_GAP (6.0)` | Radial gap between rings in px (Vue default 6). |
| `center_label` | `String` | `""` | The read-out's caption (Vue: `centerLabel`, default empty). |
| `center_value` | `Option<String>` | `None` | The read-out's headline (Vue: `centerValue`, default empty). |
| `animate` | `bool` | `true` | Vue default true — see the header for the missing mount ramp. |
| `pct` | `f64` | `0.0` | Single-ring convenience: the drawn share when `rings` is `None`. |
| `color` | `String` | `""` | Single-ring convenience: the progress ink when `rings` is `None`. |
| `track_color` | `String` | `""` | Single-ring convenience: the track ink when `rings` is `None`. |

<!-- api:end -->

## Accesibilidad

- En el marcado no hay ningún rol ni ningún nombre accesible: el SVG es un dibujo decorativo, y la lectura son dos `div`s simples. El porcentaje solo es alcanzable como texto cuando el host lo pasa en `centerValue`: un medidor cuyo valor vive solo en el arco está en silencio.
- `centerLabel` se sitúa *después* del valor en orden de DOM, así que un lector de pantalla lee «72 %» y luego «Tokens used». Ponga el sustantivo primero en la etiqueta («used: 72» con `centerValue="used"`) si el orden de lectura importa.
- Nada es enfocable y no se puede enfocar dentro: sin ruta de teclado, sin información sobre herramientas, sin estado de hover. Un control de cuota interactivo necesita un control real a su lado.
- El color de la pista es lo único que separa «el resto del anillo» de la página, así que pase el mismo `trackColor` que usan los ejemplos (`rgb(var(--color-text) / 8%)`) a un host que tematice la superficie.

## Componentes relacionados

- [DonutChart](./donut-chart.md) — un total partido en partes, cuando importan las partes y no solo lo lleno que esté el anillo.
