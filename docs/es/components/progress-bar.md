---
title: Barra de progreso
icon: arrow-right-to-line
component:
  layer: layer1
  group: feedback
  order: 20
  vue: HkProgressBar
  rust: ProgressBar
---

# ProgressBar Barra de progreso

`HkProgressBar` es la pista de progreso horizontal: un relleno dentro de un riel redondeado, con tres tintas de estado, tres alturas de pista, una línea de leyenda opcional y un modo segmentado para las barras que muestran cómo se divide un todo en lugar de cuánto ha avanzado un único trabajo.

- Una única ratio dentro de un mosaico redondo —una puntuación, una insignia de cuota, un anillo de subida en una barra de herramientas— es un [HkProgressRing](./progress-ring.md), que se lee a tamaños en los que una pista sería una astilla.
- Una operación de duración desconocida la anuncia un [HkSpinner](./spinner.md) o el cuerpo de un [HkLoadingVeil](./loading-veil.md); una barra sin `value` ya dibuja el barrido indeterminado, pero no dice nada sobre qué está ocurriendo.

## Importación

```tsx
import { HkProgressBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ProgressBar, ProgressBarStatus, ProgressBarSize, ProgressBarSegment
use hikari_components::prelude::*; // rsx!, VNode
```

## Valor, secundario y estado

`value` se lee contra `max` (predeterminado `100`) y se fija a 0–100%, así que quien llama puede pasar bytes, filas o minutos y dejar que la barra haga la aritmética. `secondary` dibuja un relleno en búfer detrás del primario: la forma de una subida, donde el relleno claro es lo que el servidor ha confirmado. `status` elige la tinta: `loading` (el predeterminado), `done` o `error`. La última etapa muestra además `size="md"`, una de las tres alturas de pista (`xs`, `sm` —el predeterminado— y `md`), detalladas bajo Tamaños abajo.

```hikari tsx
import { HkProgressBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkProgressBar value={40} />
    <HkProgressBar value={60} secondary={80} />
    <HkProgressBar value={100} status="done" />
    <HkProgressBar value={30} status="error" size="md" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        ProgressBar { value: Some(40.0) }
        ProgressBar { value: Some(60.0), secondary: Some(80.0) }
        ProgressBar { value: Some(100.0), status: ProgressBarStatus::Done }
        ProgressBar { value: Some(30.0), status: ProgressBarStatus::Error, size: ProgressBarSize::Md }
    }
}
```

## Tamaños y la línea de etiqueta

`size` fija la altura del riel: `xs`, `sm` (el predeterminado) y `md`. Con `showLabel` una línea de leyenda se sitúa sobre la pista: el porcentaje redondeado por defecto, o lo que diga `label`, que es como entra el nombre de un trabajo o «12 of 20 files». Deje `value` sin definir y la pista ejecuta el barrido indeterminado en su lugar (la última etapa de abajo).

```hikari tsx
import { HkProgressBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkProgressBar value={12} max={40} size="xs" />
    <HkProgressBar value={12} max={40} size="sm" showLabel label="Uploading photos" />
    <HkProgressBar value={12} max={40} size="md" showLabel />
    <HkProgressBar />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        ProgressBar { value: Some(12.0), max: 40.0, size: ProgressBarSize::Xs }
        ProgressBar {
            value: Some(12.0),
            max: 40.0,
            size: ProgressBarSize::Sm,
            show_label: true,
            label: Some("Uploading photos".to_string()),
        }
        ProgressBar { value: Some(12.0), max: 40.0, size: ProgressBarSize::Md, show_label: true }
        ProgressBar {}
    }
}
```

## Segmentos

`segments` cambia la pista a bloques: cada entrada es un porcentaje del todo, dispuesta de izquierda a derecha en el orden dado, con cualquier color CSS —incluida la sintaxis de espacio `rgb(var(--x) / a)` para que resuelvan las variables CSS—. Las entradas no deben sumar más de 100. El modo segmentado ignora `status` y no tiene un valor único que imprimir, así que solo se muestra un `label` explícito. En Rust un vector vacío sigue seleccionando el modo, exactamente como el array vacío de Vue.

```hikari tsx
import { HkProgressBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const parts = [
  { value: 50 },
  { value: 25, color: "rgb(34 197 94)" },
  { value: 15, color: "rgb(59 130 246 / 0.6)" },
];
const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkProgressBar segments={parts} size="md" showLabel label="Storage by account" />
    <HkProgressBar segments={[{ value: 70 }]} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        ProgressBar {
            size: ProgressBarSize::Md,
            show_label: true,
            label: Some("Storage by account".to_string()),
            segments: Some(vec![
                ProgressBarSegment { value: 50.0, ..Default::default() },
                ProgressBarSegment {
                    value: 25.0,
                    color: Some("rgb(34 197 94)".to_string()),
                    ..Default::default()
                },
                ProgressBarSegment {
                    value: 15.0,
                    color: Some("rgb(59 130 246 / 0.6)".to_string()),
                    ..Default::default()
                },
            ]),
        }
        ProgressBar {
            segments: Some(vec![ProgressBarSegment { value: 70.0, ..Default::default() }]),
        }
    }
}
```

## Accesibilidad

- La pista no expone ningún rol ARIA propio: una barra que lleve un número debe decirlo en texto. Use `showLabel` con un `label` propio («12 of 40 files») en lugar de confiar en el ancho del relleno.
- No se apoye solo en la tinta de estado: `done` y `error` deberían decirse también en el texto circundante o en la leyenda, ya que el color del relleno es la única diferencia.
- El barrido indeterminado no dice nada sobre progreso ni duración: emparejelo con una línea corta de texto que diga qué se está ejecutando.
- Los segmentos son porciones decorativas de un todo; dé a la barra una leyenda que nombre el total, porque la tecnología de asistencia no puede sumar anchos de bloque.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `value` | `Number` | `null` | — |
| `secondary` | `Number` | `null` | — |
| `max` | `Number` | `100` | — |
| `status` | `String as PropType<ProgressBarStatus>` | `"loading"` | — |
| `size` | <code>String as PropType&lt;"xs" &#124; "sm" &#124; "md"&gt;</code> | `"sm"` | — |
| `showLabel` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |
| `segments` | `Array as PropType<HProgressBarSegment[]>` | `undefined` | — |
| `overValue` | `Number` | `null` | — |
| `overspendLabel` | `String` | `undefined` | — |
| `overspendTone` | `String as PropType<OverspendTone>` | `"muted"` | — |
| `ghost` | `Boolean` | `false` | — |
| `debounceMs` | `Number` | `0` | — |
| `monotone` | `Boolean` | `false` | — |

### Rust

**Propiedades** — `ProgressBar`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `value` | `Option<f64>` | `None` | Determinate fill percentage input, scaled by `max`. |
| `secondary` | `Option<f64>` | `None` | Secondary (buffered) fill behind the primary one. |
| `max` | `f64` | `100.0` | The `value`/`secondary` scale denominator (default 100). |
| `status` | `ProgressBarStatus` | `ProgressBarStatus::Loading` | Fill ink. |
| `size` | `ProgressBarSize` | `ProgressBarSize::Sm` | Track size (`data-size`). |
| `show_label` | `bool` | `false` | Render the label line above the track. |
| `label` | `Option<String>` | `None` | Explicit label text; when empty the rounded percentage shows (and segments mode shows nothing without it). |
| `segments` | `Option<Vec<ProgressBarSegment>>` | `None` | Segmented mode: when `Some` (an empty vec included) the track renders one block per segment instead of the value/secondary fills. |
| `over_value` | `Option<f64>` | `None` | Overspend amount, in the same unit as `value`/`max`: how far the measured quantity runs past `max`. |
| `overspend_label` | `Option<String>` | `None` | Caption for the overspend stretch ("超支 0.8 度"). |
| `overspend_tone` | `ProgressBarOverspendTone` | `ProgressBarOverspendTone::Muted` | Overspend block tone; see `ProgressBarOverspendTone`. |
| `ghost` | `bool` | `false` | Trailing ghost layer (determinate value mode): a half-strength primary fill under the solid one, whose width rides the trail position prop. |
| `debounce_ms` | `u32` | `0` | Debounce window (ms) for value changes, host-side: the first change of a burst applies immediately, everything landing inside the window coalesces into one trailing apply. |
| `monotone` | `bool` | `false` | Hold the displayed value at its running maximum - progress only ever moves forward while the pass runs; a None value clears the hold. |
| `trail` | `Option<f64>` | `None` | The ghost layer's position in pct units, as animated by the host's clock (exponential approach toward value). |

<!-- api:end -->

## Componentes relacionados

- [HkProgressRing](./progress-ring.md) — la misma ratio como arco circular, para insignias y mosaicos compactos.
- [HkSpinner](./spinner.md) — el indicador de ocupado en línea para trabajo sin ancho medible.
- [HkLoadingVeil](./loading-veil.md) — una superposición de bloqueo cuando toda una página está esperando.
- [HkSkeleton](./skeleton.md) — la forma de marcador de posición del contenido que aún carga.
- [HkEmptyState](./empty-state.md) — lo que una región muestra cuando la carga terminó sin nada dentro.
