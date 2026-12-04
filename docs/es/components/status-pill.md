---
title: StatusPill Píldora de estado
icon: activity
component:
  layer: layer1
  group: data-display
  order: 90
  vue: HkStatusPill
  rust: StatusPill
---

# StatusPill Píldora de estado

`HkStatusPill` es el indicador de salud compacto para cualquier cosa con latencia viva: una conexión de hub, un nodo periférico, una estación. Una píldora lleva un punto de color, una palabra opcional al lado, una latencia de ida y vuelta opcional y una versión opcional, y nada más, así que puede situarse en línea en una cabecera, una celda de tabla o una lista de nodos.

- La píldora responde «¿está activo, y a qué distancia?»; cuando la salud necesita un título, una línea de estado y una acción final, esa fila es [HkStatusRow](./status-row.md).
- Un estado que deba anunciarse con cortesía pertenece al `role="status"` de la píldora; un estado que es en realidad un recuento o una insignia pertenece a una etiqueta, no aquí.
- El punto solo no dice nada a un lector de pantalla: dé a la píldora una `label` siempre que el estado importe.

## Importación

```tsx
import { HkStatusPill } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StatusPill, StatusPillState
use hikari_components::prelude::*; // rsx!, VNode
```

## Estados

Cuatro estados, `unknown` por defecto: `ok` (el punto vivo pulsa), `warn`, `error` y `unknown`. El estado es un modificador de CSS puro en la raíz —la píldora no guarda estado propio—, así que el color del punto, el pulso y su renuncia por movimiento reducido se siguen todos de la clase.

```hikari tsx
import { HkStatusPill } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkStatusPill state="ok" label="hub" />
    <HkStatusPill state="warn" label="edge-2" />
    <HkStatusPill state="error" label="edge-3" />
    <HkStatusPill state="unknown" label="station-7" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-wrap:wrap;gap:12px;align-items:center",
        StatusPill { state: StatusPillState::Ok, label: "hub".to_string() }
        StatusPill { state: StatusPillState::Warn, label: "edge-2".to_string() }
        StatusPill { state: StatusPillState::Error, label: "edge-3".to_string() }
        StatusPill { state: StatusPillState::Unknown, label: "station-7".to_string() }
    }
}
```

## Lecturas de latencia y versión

`latencyMs` añade la cifra de ida y vuelta con la unidad `ms`; `version` añade la versión del servicio. Ambos están condicionados a estar presentes: una latencia de `0` es una lectura real y se renderiza, mientras una latencia ausente no renderiza nada. Una `label` o `version` vacía tampoco renderiza ningún span.

La unidad viene de la tabla de i18n (clave de Vue `hikari::statusPill.ms`, clave de Rust `components.hk.statusPill.ms`), ambas con un espacio inicial predeterminado para que el número y la unidad compartan un solo span.

```hikari tsx
import { HkStatusPill } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkStatusPill state="ok" label="online" latencyMs={34} version="0.2.0" />
    <HkStatusPill state="warn" label="degraded" latencyMs={180} />
    <HkStatusPill state="error" label="offline" />
    <HkStatusPill state="unknown" latencyMs={0} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-wrap:wrap;gap:12px;align-items:center",
        StatusPill {
            state: StatusPillState::Ok,
            label: "online".to_string(),
            latency_ms: Some(34.0),
            version: "0.2.0".to_string(),
        }
        StatusPill {
            state: StatusPillState::Warn,
            label: "degraded".to_string(),
            latency_ms: Some(180.0),
        }
        StatusPill { state: StatusPillState::Error, label: "offline".to_string() }
        StatusPill { latency_ms: Some(0.0) }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `state` | `String as PropType<PillState>` | `"unknown"` | — |
| `label` | `String` | `""` | — |
| `latencyMs` | `Number` | `undefined` | — |
| `version` | `String` | `undefined` | — |

### Rust

**Propiedades** — `StatusPill`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `state` | `StatusPillState` | `StatusPillState::Unknown` | The health state (Vue default `unknown`). |
| `label` | `String` | `""` | Text beside the dot (Vue default `""`; empty renders no label span). |
| `latency_ms` | `Option<f64>` | `None` | Round-trip latency in milliseconds; `None` = unknown (Vue: `undefined`). |
| `version` | `String` | `""` | Service version string; empty = unknown (Vue: `undefined`). |

<!-- api:end -->

## Accesibilidad

- La raíz es un `span` con `role="status"`, así que un cambio de estado se anuncia como actualización de región viva en lugar de como decoración.
- El punto es `aria-hidden="true"`; el contenido accesible es la etiqueta, la latencia y el texto de la versión, en ese orden.
- Una píldora sin etiqueta solo anuncia algo a través de esas lecturas. Cuando el estado en sí importe a un usuario de lector de pantalla, pase `label`: el color del punto no está disponible para él.
- El pulso de `ok` es solo animación: la consulta de medios de movimiento reducido lo detiene, y el estado sigue siendo legible como punto y etiqueta estáticos.

## Componentes relacionados

- [HkStatusRow](./status-row.md) — la fila completa de tarjeta de estado: riel, chip, título con línea de estado y una acción opcional.
- [HkIconChip](./icon-chip.md) — el glifo inicial decorativo usado dentro de filas y tarjetas.
- [HkTagDotRow](./tag-dot-row.md) — la misma idea compacta en línea, pero como control de alternancia en lugar de lectura.
