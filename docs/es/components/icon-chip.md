---
title: IconChip Chip de icono
icon: square-round-corner
component:
  layer: layer1
  group: data-display
  order: 70
  vue: HkIconChip
  rust: IconChip
---

# IconChip Chip de icono

`HkIconChip` es el chip de icono inicial estándar: un pequeño cuadrado redondeado pintado con un tinte del 12% de un color de tono, con ese mismo tono como tinta del glifo. Es la anatomía que antes se copiaba y pegaba como estilos en línea por filas de plantillas, cabeceras de tarjetas y tiras de estadísticas: ahora un componente, una paleta. El chip es puramente decorativo por contrato: su raíz es `aria-hidden="true"`, así que el significado del glifo debe transportarlo el texto que tiene al lado.

- La paleta de tonos es la que posee la tarjeta de estadísticas (`primary` / `info` / `success` / `warning` / `error` / `muted`), así que un chip dentro de una tarjeta de estadísticas siempre coincide con el color de salud propio de esa tarjeta.
- Cuando el glifo *es* la acción, el control es un [HkIconButton](./icon-button.md); un chip nunca toma el foco y nunca dispara un evento.
- Un glifo que necesite su propio nombre accesible pertenece a un control etiquetado, no al chip: la tecnología de asistencia salta el chip a propósito.

## Importación

```tsx
import { HkIconChip } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // IconChip, IconChipTone, IconChipSize
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## Tonos

Seis tonos, `primary` por defecto. El tono gobierna ambos canales a la vez: el fondo es un lavado del 12% del color del tono y el glifo se pinta en ese color, así que un chip nunca se lee como una caja gris con una marca coloreada. La prop `icon` de Vue toma un componente (una exportación de lucide); la prop de Rust es un `MdiIcon` tipado.

```hikari tsx
import { HkIconChip } from "@celestia-island/hikari";
import { Coins, Cpu, ShieldAlert, TriangleAlert, CircleCheck, CircleHelp } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkIconChip icon={Coins} />
    <HkIconChip icon={Cpu} tone="info" />
    <HkIconChip icon={CircleCheck} tone="success" />
    <HkIconChip icon={TriangleAlert} tone="warning" />
    <HkIconChip icon={ShieldAlert} tone="error" />
    <HkIconChip icon={CircleHelp} tone="muted" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        IconChip { icon: MdiIcon::Package }
        IconChip { icon: MdiIcon::Cog, tone: IconChipTone::Info }
        IconChip { icon: MdiIcon::Check, tone: IconChipTone::Success }
        IconChip { icon: MdiIcon::AlertTriangle, tone: IconChipTone::Warning }
        IconChip { icon: MdiIcon::Alert, tone: IconChipTone::Error }
        IconChip { icon: MdiIcon::Help, tone: IconChipTone::Muted }
    }
}
```

## Tamaños

Dos escalones de caja: `md` (el predeterminado) es un cuadrado de 28px con un glifo de 15px, y `sm` es un cuadrado de 24px con un glifo de 13px, el escalón que encaja dentro de una fila de tabla densa. El glifo lo escala el componente, no quien llama, así que los dos escalones mantienen la proporción.

```hikari tsx
import { HkIconChip } from "@celestia-island/hikari";
import { Coins, Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkIconChip icon={Coins} size="md" />
    <HkIconChip icon={Coins} size="sm" />
    <HkIconChip icon={Server} size="sm" tone="info" />
    <span>Small chips sit on the same baseline as a dense row's text.</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        IconChip { icon: MdiIcon::Package, size: IconChipSize::Md }
        IconChip { icon: MdiIcon::Package, size: IconChipSize::Sm }
        IconChip { icon: MdiIcon::Table, size: IconChipSize::Sm, tone: IconChipTone::Info }
        span { "Small chips sit on the same baseline as a dense row's text." }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `icon` | `[Object, Function] as PropType<Component>` | — | ✓ |
| `tone` | `String as PropType<StatTone>` | `"primary"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |

### Rust

**Propiedades** — `IconChip`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `icon` | `MdiIcon` | `MdiIcon::Help` | The glyph (Rust: a typed MDI icon — Vue passes a component). |
| `tone` | `IconChipTone` | `IconChipTone::Primary` | — |
| `size` | `IconChipSize` | `IconChipSize::Md` | — |

<!-- api:end -->

## Accesibilidad

- La raíz del chip lleva `aria-hidden="true"`, así que el glifo nunca llega al árbol de accesibilidad como imagen sin nombre. El texto que tiene al lado —el título de la fila, la etiqueta de la tarjeta— es lo que nombra la cosa.
- Nada dentro del chip es enfocable y el chip no emite eventos, así que no añade parada al orden de tabulación y nunca le roba un clic a su fila.
- Un tono es solo un canal de color: no codifica ningún texto para la tecnología de asistencia. Cuando haya que anunciar un estado, ponga las palabras en el texto adyacente, no en la tinta del chip.

## Componentes relacionados

- [HkIconButton](./icon-button.md) — la contrapartida clicable cuando el glifo mismo es la acción.
- [HkStatusRow](./status-row.md) — la fila que monta un chip en su slot inicial y lo sombrea con el tono propio de la fila.
- [HkStatusPill](./status-pill.md) — la lectura compacta de salud, cuando el estado necesita un punto y palabras en lugar de un icono.
