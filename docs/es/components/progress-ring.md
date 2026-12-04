---
title: ProgressRing Anillo de progreso
icon: circle-dot-dashed
component:
  layer: layer1
  group: feedback
  order: 30
  vue: HkProgressRing
  rust: ProgressRing
---

# ProgressRing Anillo de progreso

`HkProgressRing` es el arco de progreso circular: un anillo trazado alrededor de un centro opcional, dimensionado en píxeles, con una tinta `success` / `exception`, una pista de fondo opcional, un porcentaje centrado y un slot para lo que quien llama quiera en el medio.

- Una ratio que se lee como una longitud —un trabajo con pasos reales, una transferencia de archivos, un reparto de almacenamiento— es una [HkProgressBar](./progress-bar.md), donde el ojo juzga la pista restante de un vistazo.
- Un trabajo sin fracción medible no tiene arco que dibujar: use un [HkSpinner](./spinner.md) en lugar de un anillo congelado en cero.

## Importación

```tsx
import { HkProgressRing } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ProgressRing, ProgressRingVariant, ProgressRingSegment
use hikari_components::prelude::*; // rsx!, VNode
```

## Valor, tamaño y variante

`value` es un porcentaje de 0 a 100; `pct` lo anula cuando quien llama ya tiene una cifra redondeada. `size` es el diámetro exterior en píxeles y `strokeWidth` el grosor de la banda: la geometría se calcula a partir de esos dos, así que cualquier par dibuja un anillo limpio. `variant` recolorea el arco: `normal` (el predeterminado), `success` o `exception`. `showTrack` dibuja el círculo de fondo; desactívelo cuando el anillo esté sobre su propio dial.

```hikari tsx
import { HkProgressRing } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkProgressRing value={25} />
    <HkProgressRing value={60} variant="success" />
    <HkProgressRing value={80} variant="exception" size={80} strokeWidth={6} />
    <HkProgressRing value={45} showTrack={false} size={64} strokeWidth={10} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:center",
        ProgressRing { value: 25.0 }
        ProgressRing { value: 60.0, variant: ProgressRingVariant::Success }
        ProgressRing { value: 80.0, variant: ProgressRingVariant::Exception, size: 80.0, stroke_width: 6.0 }
        ProgressRing { value: 45.0, show_track: false, size: 64.0, stroke_width: 10.0 }
    }
}
```

## El centro

`showLabel` imprime el porcentaje redondeado a un quinto del diámetro del anillo. El slot predeterminado lo sustituye por su propio contenido —un glifo de marca cuando la transferencia terminó, un recuento, una leyenda—, que es la forma a la que recurrir cuando el número solo no dice qué está midiendo el anillo. En el espejo de Rust ese slot es la prop de elemento `overlay`, y un overlay presente suprime la etiqueta incorporada exactamente como en Vue.

```hikari tsx
import { HkProgressRing, HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkProgressRing value={72} showLabel />
    <HkProgressRing value={100} variant="success">
      <HkIcon name="Check" size={24} />
    </HkProgressRing>
    <HkProgressRing value={38} size={96} strokeWidth={10}>
      <span>38/100</span>
    </HkProgressRing>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:center",
        ProgressRing { value: 72.0, show_label: true }
        ProgressRing {
            value: 100.0,
            variant: ProgressRingVariant::Success,
            overlay: Some(rsx! { Icon { icon: MdiIcon::Check, size: 24 } }),
        }
        ProgressRing { value: 38.0, size: 96.0, stroke_width: 10.0, overlay: Some(rsx! { span { "38/100" } }) }
    }
}
```

## Segmentos

`segments` dibuja un arco por entrada en lugar de un solo relleno: cada valor es un porcentaje del anillo entero, los arcos se disponen cabeza con cola, y se talla un hueco del uno por ciento entre arcos vecinos para que nunca se toquen. Los valores se fijan a lo que queda hasta el 100%, y los arcos que colapsan a nada se omiten. `value`, `pct` y `variant` se ignoran en este modo, y el total accesible pasa a ser la suma de los segmentos. El color viaja en un `stroke` en línea, así que `rgb(var(--x) / a)` resuelve.

```hikari tsx
import { HkProgressRing } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const parts = [
  { value: 45 },
  { value: 25, color: "rgb(34 197 94)" },
  { value: 15, color: "rgb(59 130 246)" },
];
const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkProgressRing segments={parts} showLabel size={120} />
    <HkProgressRing segments={parts} showTrack={false} size={72} strokeWidth={8} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:center",
        ProgressRing {
            show_label: true,
            size: 120.0,
            segments: Some(vec![
                ProgressRingSegment { value: 45.0, ..Default::default() },
                ProgressRingSegment {
                    value: 25.0,
                    color: Some("rgb(34 197 94)".to_string()),
                    ..Default::default()
                },
                ProgressRingSegment {
                    value: 15.0,
                    color: Some("rgb(59 130 246)".to_string()),
                    ..Default::default()
                },
            ]),
        }
        ProgressRing {
            show_track: false,
            size: 72.0,
            stroke_width: 8.0,
            segments: Some(vec![
                ProgressRingSegment { value: 45.0, ..Default::default() },
                ProgressRingSegment {
                    value: 25.0,
                    color: Some("rgb(34 197 94)".to_string()),
                    ..Default::default()
                },
                ProgressRingSegment {
                    value: 15.0,
                    color: Some("rgb(59 130 246)".to_string()),
                    ..Default::default()
                },
            ]),
        }
    }
}
```

## Accesibilidad

- La raíz es un `progressbar`: publica `aria-valuenow` (el porcentaje, o la suma de segmentos), un mínimo de 0 y un máximo de 100, así que el anillo no necesita ninguna leyenda aparte para ser legible.
- El arco se recorta de un círculo completo con un desplazamiento de guion, lo que significa que el valor sobrevive al zoom y a la impresión a cualquier tamaño de píxel: nada del anillo depende solo del color para comunicar el número.
- En modo segmentos el total se redondea a un decimal y se fija a 100; los arcos mismos no se anuncian individualmente.
- El anillo no es interactivo; no acepta foco ni entrada de teclado.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `value` | `Number` | `0` | — |
| `pct` | `Number` | `undefined` | — |
| `size` | `Number` | `120` | — |
| `strokeWidth` | `Number` | `8` | — |
| `variant` | <code>String as PropType&lt;"normal" &#124; "success" &#124; "exception"&gt;</code> | `"normal"` | — |
| `showLabel` | `Boolean` | `false` | — |
| `showTrack` | `Boolean` | `true` | — |
| `segments` | `Array as PropType<HProgressRingSegment[]>` | `undefined` | — |

### Rust

**Propiedades** — `ProgressRing`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | Ring value 0-100 (Vue default 0). |
| `pct` | `Option<f64>` | `None` | Explicit percentage override (Vue: `pct` wins over `value`). |
| `size` | `f64` | `120.0` | Outer ring diameter in px (default 120). |
| `stroke_width` | `f64` | `8.0` | Stroke width in px (default 8). |
| `variant` | `ProgressRingVariant` | `ProgressRingVariant::Normal` | Fill ink flavor. |
| `show_label` | `bool` | `false` | Render the centered percentage label (suppressed when `overlay` is present, like Vue's default-slot check). |
| `show_track` | `bool` | `true` | Render the background track circle (false for overlay-only use). |
| `segments` | `Option<Vec<ProgressRingSegment>>` | `None` | Segmented mode: when `Some` (an empty vec included) each segment is its own arc; `value`/`pct`/`variant` are ignored. |
| `overlay` | `Option<Element>` | `None` | Centered overlay content (Vue: the default slot). |

<!-- api:end -->

## Componentes relacionados

- [HkProgressBar](./progress-bar.md) — la misma ratio como pista, con segmentos y una línea de leyenda.
- [HkSpinner](./spinner.md) — un indicador de ocupado indefinido donde un anillo se leería como atascado.
- [HkSkeleton](./skeleton.md) — la forma de marcador de posición de lo que sea que el anillo esté midiendo.
- [HkEmptyState](./empty-state.md) — el panel que mostrar cuando la espera termina sin nada.
- [HkIconButton](./icon-button.md) — un disparador solo de icono, cuando el anillo deba situarse dentro de un botón.
