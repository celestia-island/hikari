---
title: Etiqueta de velocidad
icon: activity
component:
  layer: layer1
  group: data-display
  order: 115
  vue: HkRateTag
  rust: RateTag
---

# RateTag

`HkRateTag` es una lectura de velocidad de transferencia: una sola línea horizontal que lleva la cifra clara de `formatBytes` (escala IEC — B / KiB / MiB / GiB, dígitos tabulares) seguida del par de unidad «/s» en tinta atenuada — `1.2 MiB/s`. Es una pieza de negocio genérica, no un campo de formulario: los hosts muestran velocidades compactas por fila en tablas, docks y filas de estado, y la cifra sigue la prop en vivo.

- El valor es el puro resultado de `formatBytes` para la magnitud — el «por segundo» lo llevan los segmentos de unidad atenuados.
- Una entrada no finita o negativa renderiza el valor determinista `0 B`; la línea completa `0 B/s` se renderiza igualmente — el llamador posee el estado vacío.
- La lectura es SIN carcasa: el chip que la envuelve posee el padding, el fondo y el radio — en el dock es un `HkTag size="sm"`.

## Importación

```tsx
import { HkRateTag } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // RateTag
use hikari_components::prelude::*; // rsx!, VNode
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `bytesPerSecond` | `Number as PropType<number>` | — | ✓ |

### Rust

**Propiedades** — `RateTag`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `bytes_per_second` | `f64` | `0.0` | Bytes per second; non-finite / negative renders the deterministic "0 B" value. |

<!-- api:end -->

## Uso — el chip de velocidad del dock

El primer consumidor es el dock de carga del espacio de trabajo: las filas de descarga colocan la lectura en el extremo derecho de la fila, dentro de un chip `HkTag size="sm"`, para que cada fila lea su velocidad en la misma dirección visual.

```hikari tsx
import { HkRateTag, HkTag } from "@celestia-island/hikari";

export default () => (
  <HkTag size="sm" class="s-loading-dock__speed" aria-hidden="true">
    <HkRateTag bytesPerSecond={1258291.2} />
  </HkTag>
);
```