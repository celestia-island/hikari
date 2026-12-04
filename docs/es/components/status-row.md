---
title: StatusRow Fila de estado
icon: badge-check
component:
  layer: layer1
  group: data-display
  order: 100
  vue: HkStatusRow
  rust: StatusRow
---

# StatusRow Fila de estado

`HkStatusRow` es la fila estándar de la familia «una cosa y su estado»: un riel de estado de 3px en el borde izquierdo, un chip de icono, un título con una línea de estado opcional apilada debajo, y una acción final opcional. Una sola anatomía sirve a cualquier listado de miembros, servicios o entradas de una lista de comprobación de instalación, así que la lista de miembros de un asistente de registro y un panel de servicios de escritorio se leen de la misma manera.

- `tone` es el único eje de estado de la fila —`neutral`, `info`, `success`, `warning`, `error`—. El host asigna sus estados de dominio a un tono; la fila nunca adivina uno.
- `absent` es la variante discreta: un borde discontinuo y una opacidad reducida para una entrada que se espera pero no está presente.
- Cuando solo se necesita la liveness de un servicio, eso es [HkStatusPill](./status-pill.md); la fila es para el caso que también necesita un nombre, prosa y quizás un botón.

## Importación

```tsx
import { HkStatusRow } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StatusRow, StatusRowTone
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## Tonos

Cinco tonos, `neutral` por defecto. El riel, el borde y el lavado del chip están todos guiados por selector a partir de la clase de tono, así que los tres canales nunca discrepan. El `HkStatusRow` de Vue valida el tono contra exactamente estas cinco cadenas; el enum de Rust rechaza cualquier otra en lugar de convertirla.

```hikari tsx
import { HkStatusRow } from "@celestia-island/hikari";
import { HkIconChip } from "@celestia-island/hikari";
import { Server, CircleCheck, TriangleAlert, CircleAlert, CircleHelp } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px" };

export default () => (
  <div style={column}>
    <HkStatusRow tone="neutral" title="gateway" status="Not classified yet" v-slots={{ icon: () => <HkIconChip icon={CircleHelp} tone="muted" /> }} />
    <HkStatusRow tone="info" title="hub" status="Running 0.2.0" v-slots={{ icon: () => <HkIconChip icon={Server} tone="info" /> }} />
    <HkStatusRow tone="success" title="edge-1" status="Online" v-slots={{ icon: () => <HkIconChip icon={CircleCheck} tone="success" /> }} />
    <HkStatusRow tone="warning" title="edge-2" status="High round-trip latency" v-slots={{ icon: () => <HkIconChip icon={TriangleAlert} tone="warning" /> }} />
    <HkStatusRow tone="error" title="edge-3" status="Unreachable" v-slots={{ icon: () => <HkIconChip icon={CircleAlert} tone="error" /> }} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px",
        StatusRow {
            tone: StatusRowTone::Neutral,
            title: "gateway".to_string(),
            status: "Not classified yet".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::Help, tone: IconChipTone::Muted } }),
        }
        StatusRow {
            tone: StatusRowTone::Info,
            title: "hub".to_string(),
            status: "Running 0.2.0".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::Cog, tone: IconChipTone::Info } }),
        }
        StatusRow {
            tone: StatusRowTone::Success,
            title: "edge-1".to_string(),
            status: "Online".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::Check, tone: IconChipTone::Success } }),
        }
        StatusRow {
            tone: StatusRowTone::Warning,
            title: "edge-2".to_string(),
            status: "High round-trip latency".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::AlertTriangle, tone: IconChipTone::Warning } }),
        }
        StatusRow {
            tone: StatusRowTone::Error,
            title: "edge-3".to_string(),
            status: "Unreachable".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::Alert, tone: IconChipTone::Error } }),
        }
    }
}
```

## El cuerpo, el slot extra y la acción

`title` es la línea de título y se renderiza siempre; `status` es la línea de prosa debajo y solo se renderiza cuando no está vacía (una cadena de solo espacios sigue contando como contenido, exactamente como la comprobación de veracidad de Vue). El slot `extra` recae dentro del cuerpo después de la línea de estado, y el slot `action` recibe su propia caja final, que solo aparece cuando de verdad se le pasa algo.

El espejo de Rust toma los tres slots como props `Option<Element>`: Vue condiciona el envoltorio de la acción a que el slot `action` produzca un nodo, el espejo lo condiciona a que la prop esté presente: la misma pregunta hecha al host.

```hikari tsx
import { HkStatusRow, HkIconChip, HkIconButton } from "@celestia-island/hikari";
import { Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px" };

export default () => (
  <div style={column}>
    <HkStatusRow
      tone="info"
      title="hub"
      status="Running 0.2.0 · 34 ms"
      v-slots={{
        icon: () => <HkIconChip icon={Server} tone="info" />,
        extra: () => <span>4 peers connected</span>,
        action: () => <HkIconButton icon="Copy" size={28} aria-label="Copy the hub address" />,
      }}
    />
    <HkStatusRow tone="neutral" title="edge-4" absent status="Never registered" />
    <HkStatusRow tone="success" title="station-7" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px",
        StatusRow {
            tone: StatusRowTone::Info,
            title: "hub".to_string(),
            status: "Running 0.2.0 · 34 ms".to_string(),
            icon: Some(rsx! { IconChip { icon: MdiIcon::Cog, tone: IconChipTone::Info } }),
            extra: Some(rsx! { span { "4 peers connected" } }),
            action: Some(rsx! {
                IconButton { icon: Some(MdiIcon::ContentCopy), size: IconButtonSize::S28, aria_label: Some("Copy the hub address".to_string()) }
            }),
        }
        StatusRow {
            tone: StatusRowTone::Neutral,
            title: "edge-4".to_string(),
            status: "Never registered".to_string(),
            absent: true,
        }
        StatusRow {
            tone: StatusRowTone::Success,
            title: "station-7".to_string(),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `tone` | `String as PropType<HkStatusRowTone>` | `"neutral"` | — |
| `title` | `String` | — | ✓ |
| `status` | `String` | `""` | — |
| `absent` | `Boolean` | `false` | — |

### Rust

**Propiedades** — `StatusRow`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `tone` | `StatusRowTone` | `StatusRowTone::Neutral` | The state axis (Vue default `neutral`). |
| `title` | `String` | `""` | Heading line — the member / service name (Vue: required `title`). |
| `status` | `String` | `""` | Status line under the title (Vue default `""`). |
| `absent` | `bool` | `false` | Quiet variant: dashed edge + reduced opacity for absent rows. |
| `icon` | `Option<Element>` | `None` | The icon slot (the chip's content). |
| `extra` | `Option<Element>` | `None` | The extra slot, rendered inside the body after the status line. |
| `action` | `Option<Element>` | `None` | The action slot; its wrapper only renders when this is `Some`. |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |

<!-- api:end -->

## Accesibilidad

- La fila es un `div` sin rol de grupo: es una tarjeta visual, y el orden de lectura es el del DOM: icono, título, estado, extra, acción. Nada de ella se anuncia como título, así que un host que liste muchas filas debería poner un título real encima de la lista.
- El chip de icono es decorativo (`aria-hidden`), así que el título es lo que nombra la entrada. El slot `action` es la única parte enfocable de la fila por defecto: pase un control con su propio nombre accesible.
- Un tono es solo color: las palabras de `status` son lo que lee un usuario de lector de pantalla para aprender el estado. Nunca deje que el tono sea el único portador de «fallido» o «advertencia».
- `absent` es una atenuación visual (borde discontinuo, opacidad reducida). No oculta la fila a la tecnología de asistencia, así que mantenga la línea `status` honesta sobre por qué falta la entrada.

## Componentes relacionados

- [HkStatusPill](./status-pill.md) — la lectura de salud de una línea para un único servicio.
- [HkIconChip](./icon-chip.md) — el chip montado en el slot inicial de esta fila.
- [HkIconButton](./icon-button.md) — el contenido habitual del slot `action` final.
