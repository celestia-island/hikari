---
title: Badge Insignia
icon: badge
component:
  layer: layer1
  group: data-display
  order: 20
  vue: HkBadge
  rust: Badge
---

# Badge Insignia

`HkBadge` es la etiqueta pequeña codificada por tono: una píldora (o un cuadrado, o un punto simple) que marca un contenido con un estado —un recuento, una versión, un «beta», un indicador en vivo— sin recibir un clic. Su modelo de color está guiado por variables: un `variant` fija de forma coherente los canales de texto, fondo y borde, y `color` / `bgColor` / `borderColor` anulan cualquier canal individual.

- Un chip removible cuya × ejecuta la eliminación —un token, un filtro, una selección— es un [Tag](./tag.md).
- Un recuento o un punto anclado a la esquina de otro elemento es [HkCornerBadge](./corner-badge.md).
- Un chip de identidad que lleva la foto o la inicial de una persona es [HkAvatar](./avatar.md).

## Importación

```tsx
import { HkBadge } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Badge, BadgeVariant, BadgeSize
use hikari_components::prelude::*; // rsx!, VNode
```

La forma en Rust es una función simple, `Badge(BadgeProps { … })`. Dentro de `rsx!` toda prop puede omitirse y los hijos del componente son el texto de la insignia: `Badge { "Beta" }` renderiza el mismo marcado que `<HkBadge>Beta</HkBadge>`.

## Variantes

Siete tonos: `default` (la píldora neutra simple), `primary`, `success`, `error`, `warning`, `info` y `muted`. Cada uno fija los tres canales de color a la vez, y cada uno va sobre la paleta del tema, así que un host tematizado los recolorea juntos.

```hikari tsx
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkBadge>Default</HkBadge>
    <HkBadge variant="primary">Primary</HkBadge>
    <HkBadge variant="success">Success</HkBadge>
    <HkBadge variant="warning">Warning</HkBadge>
    <HkBadge variant="error">Error</HkBadge>
    <HkBadge variant="info">Info</HkBadge>
    <HkBadge variant="muted">Muted</HkBadge>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Badge { "Default" }
        Badge { variant: BadgeVariant::Primary, "Primary" }
        Badge { variant: BadgeVariant::Success, "Success" }
        Badge { variant: BadgeVariant::Warning, "Warning" }
        Badge { variant: BadgeVariant::Error, "Error" }
        Badge { variant: BadgeVariant::Info, "Info" }
        Badge { variant: BadgeVariant::Muted, "Muted" }
    }
}
```

## Tamaño, forma y tipografía

`size` tiene dos escalones, `sm` y `md` (el predeterminado), transportados por `data-size`. `pill` vale verdadero por defecto; `pill={false}` da el chip de esquinas cuadradas. `mono` cambia la etiqueta a la familia monoespaciada y `uppercase` la pasa a mayúsculas con un poco de espaciado extra: útil para una etiqueta de versión o un código.

```hikari tsx
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkBadge size="sm">Small</HkBadge>
    <HkBadge>Medium</HkBadge>
    <HkBadge pill={false}>Square</HkBadge>
    <HkBadge mono>v0.55.530</HkBadge>
    <HkBadge uppercase variant="info">Beta</HkBadge>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Badge { size: BadgeSize::Sm, "Small" }
        Badge { "Medium" }
        Badge { pill: false, "Square" }
        Badge { mono: true, "v0.55.530" }
        Badge { uppercase: true, variant: BadgeVariant::Info, "Beta" }
    }
}
```

## Punto y anulaciones de color

`dot` pone un pequeño marcador redondo antes del texto, y sin ningún contenido la insignia colapsa al punto solo: la insignia descarta su relleno, borde y fondo para que lo que queda sea el indicador, no un punto dentro de una píldora vacía. En la forma de Vue `pulse` anima ese punto (un estado en vivo o en curso); solo surte efecto junto con `dot`, y un host con `prefers-reduced-motion` recibe el punto quieto.

Las tres props de color escriben las propiedades personalizadas `--hk-badge-text` / `--hk-badge-bg` / `--hk-badge-border`, así que anulan exactamente un canal de la variante y dejan los otros dos intactos.

```hikari tsx
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkBadge variant="success" dot>Online</HkBadge>
    <HkBadge variant="error" dot pulse>Live</HkBadge>
    <HkBadge variant="success" dot />
    <HkBadge color="#7c3aed" bgColor="#f3e8ff" borderColor="#d8b4fe">Custom ink</HkBadge>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Badge { variant: BadgeVariant::Success, dot: true, "Online" }
        Badge { variant: BadgeVariant::Error, dot: true, "Live" }
        Badge { variant: BadgeVariant::Success, dot: true }
        Badge {
            color: Some("#7c3aed".to_string()),
            bg_color: Some("#f3e8ff".to_string()),
            border_color: Some("#d8b4fe".to_string()),
            "Custom ink"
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
| `variant` | `String as PropType<BadgeVariant>` | `"default"` | — |
| `dot` | `Boolean` | `false` | — |
| `pulse` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |
| `mono` | `Boolean` | `false` | — |
| `uppercase` | `Boolean` | `false` | — |
| `pill` | `Boolean` | `true` | — |
| `color` | `String` | `undefined` | — |
| `bgColor` | `String` | `undefined` | — |
| `borderColor` | `String` | `undefined` | — |

### Rust

**Propiedades** — `Badge`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `variant` | `BadgeVariant` | `BadgeVariant::Default` | — |
| `dot` | `bool` | `false` | Render the leading dot marker. |
| `size` | `BadgeSize` | `BadgeSize::Md` | — |
| `mono` | `bool` | `false` | Monospace ink (`data-mono`). |
| `uppercase` | `bool` | `false` | Uppercase ink (`data-uppercase`). |
| `pill` | `bool` | `true` | Pill radius (Vue default true; `false` emits `data-pill="false"`). |
| `color` | `Option<String>` | `None` | `--hk-badge-text` override. |
| `bg_color` | `Option<String>` | `None` | `--hk-badge-bg` override. |
| `border_color` | `Option<String>` | `None` | `--hk-badge-border` override. |
| `children` | `Element` | `(empty)` | The badge content (Vue: the default slot). |

<!-- api:end -->

## Accesibilidad

- La insignia es un `<span>`: no lleva rol, no es enfocable y no recibe clics, así que nunca entra en el orden de tabulación.
- El texto es el contenido accesible: un color de variante nunca lo es. Una insignia que solo dice «Success» mediante su relleno verde se anuncia como la palabra «Success» y nada más, así que mantenga el significado en el texto.
- Un punto sin texto renderiza un marcador vacío, que es decorativo; no anuncia nada, y eso es deliberado. Si el punto es el único portador del estado, ponga el estado en el texto circundante.
- `uppercase` es solo una transformación visual: el nodo de texto conserva su caja original para la tecnología de asistencia y para copiar y pegar.

## Componentes relacionados

- [Tag](./tag.md) — el chip removible, con un botón de cerrar opcional.
- [HkCornerBadge](./corner-badge.md) — un punto o un recuento anclado a la esquina de otro elemento.
- [HkAvatar](./avatar.md) — el chip de identidad redondo.
