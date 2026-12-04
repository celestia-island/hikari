---
title: Skeleton Esqueleto
icon: bone
component:
  layer: layer1
  group: feedback
  order: 60
  vue: HkSkeleton
  rust: Skeleton
---

# Skeleton Esqueleto

`HkSkeleton` es el bloque de marcador de posición con brillo: una barra redondeada del tamaño correcto donde irá el contenido, para que una disposición conserve su forma en lugar de saltar cuando lleguen los datos.

- Una pila entera de filas con un único escalón de espaciado entre ellas es un [HkSkeletonList](./skeleton-list.md), que es solo de Vue y compone este átomo.
- Una espera sin nombre —un guardado, un inicio de sesión, una navegación— es un [HkSpinner](./spinner.md); un esqueleto solo tiene sentido cuando la forma de la respuesta ya se conoce.
- Una vez que la carga termina sin nada dentro, el marcador de posición se sustituye por un [HkEmptyState](./empty-state.md), no por una región en blanco.

## Importación

```tsx
import { HkSkeleton, type SkeletonTone } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Skeleton, SkeletonTone
use hikari_components::prelude::*; // rsx!, VNode
```

## Ancho, alto y radio

`width` y `height` son longitudes CSS, así que una línea de texto en una tarjeta mide `100%` de ancho y `16px` de alto, mientras un avatar típico es un cuadrado con radio circular. `radius` fija el tratamiento de las esquinas: pase `"50%"` para un círculo, o cualquier token que conozca la hoja. `animated` (activo por defecto) ejecuta el barrido de brillo; desactivarlo da un bloque quieto, que es la elección más calmada para una región que se recarga a menudo.

```hikari tsx
import { HkSkeleton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkSkeleton height="20px" />
    <HkSkeleton width="60%" height="16px" />
    <HkSkeleton width="40px" height="40px" radius="50%" />
    <HkSkeleton height="16px" animated={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        Skeleton { height: "20px".to_string() }
        Skeleton { width: "60%".to_string(), height: "16px".to_string() }
        Skeleton { width: "40px".to_string(), height: "40px".to_string(), radius: "50%".to_string() }
        Skeleton { height: "16px".to_string(), animated: false }
    }
}
```

## Tono

`tone` elige la tinta del bloque: `primary` (el predeterminado) o `muted`, el gris más discreto que se usa cuando el marcador de posición está sobre una superficie ya tintada. Ambos tonos tienen brillo; solo cambia el color en reposo.

```hikari tsx
import { HkSkeleton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const card: CSSProperties = {
  display: "grid",
  gap: "12px",
  padding: "16px",
  border: "1px solid #e4e4e7",
  borderRadius: "8px",
  background: "#fafafa",
};

export default () => (
  <div style={card}>
    <HkSkeleton height="16px" tone="muted" />
    <HkSkeleton height="16px" tone="muted" width="80%" />
    <HkSkeleton height="16px" width="50%" />
  </div>
);
```

```hikari rust
rsx! {
    div {
        style: "display:grid;gap:12px;padding:16px;border:1px solid #e4e4e7;border-radius:8px;background:#fafafa",
        Skeleton { height: "16px".to_string(), tone: SkeletonTone::Muted }
        Skeleton { height: "16px".to_string(), tone: SkeletonTone::Muted, width: "80%".to_string() }
        Skeleton { height: "16px".to_string(), width: "50%".to_string() }
    }
}
```

## Filas en el espejo de Rust

El espejo de Rust conserva una comodidad extra que Vue no tiene: `rows` renderiza N líneas apiladas dentro del propio contenedor de lista de la hoja, cada fila a todo el ancho salvo la última, que toma el 60% para que el bloque se lea como texto y no como una barra sólida. `rows` de uno (o ninguno) es exactamente el átomo de Vue: véase la nota de la API abajo, y prefiera [HkSkeletonList](./skeleton-list.md) en el lado de Vue.

```hikari tsx
import { HkSkeleton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkSkeleton height="16px" />
    <HkSkeleton height="16px" />
    <HkSkeleton width="60%" height="16px" />
  </div>
);
```

```hikari rust
rsx! {
    Skeleton { rows: Some(3), height: "16px".to_string() }
}
```

## Accesibilidad

- Todo bloque es `aria-hidden`: el marcador de posición es decoración, y un lector de pantalla no debe anunciar una pila de divs vacíos.
- Anuncie la espera en el contenedor en su lugar: `aria-busy="true"` en la región que está cargando, retirado cuando llegan los datos.
- El brillo es una animación de hoja de estilos; no hay prop para detenerla por instancia más allá de `animated={false}`. Ofrezca esa variante quieta donde el movimiento distraiga.
- Dimensione los bloques con las métricas del contenido real; un marcador de posición que cambia la disposición al cargar es peor que ningún marcador.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `width` | `String` | `"100%"` | — |
| `height` | `String` | `"16px"` | — |
| `radius` | `String` | `"var(--hk-radius-sm, 4px)"` | — |
| `animated` | `Boolean` | `true` | — |
| `tone` | `String as PropType<SkeletonTone>` | `"primary"` | — |

### Rust

**Propiedades** — `Skeleton`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `width` | `String` | `"100%".to_string()` | Vue default `"100%"`. |
| `height` | `String` | `"16px".to_string()` | Vue default `"16px"`. |
| `radius` | `String` | `"var(--hk-radius-sm, 4px)".to_string()` | Vue default `"var(--hk-radius-sm, 4px)"`. |
| `animated` | `bool` | `true` | Shimmer sweep (`data-animated`; Vue default true, `false` omits the attribute entirely). |
| `tone` | `SkeletonTone` | `SkeletonTone::Primary` | Vue default `"primary"`. |
| `rows` | `Option<u32>` | `None` | Mirror-only rows convenience — `None` is the Vue atom (see the header delta). |

<!-- api:end -->

## Componentes relacionados

- [HkSkeletonList](./skeleton-list.md) — una pila de estos bloques con un hueco y un tono.
- [HkSpinner](./spinner.md) — un indicador de ocupado para una espera sin forma conocida.
- [HkEmptyState](./empty-state.md) — el panel para una carga terminada sin nada dentro.
- [HkProgressBar](./progress-bar.md) — una espera medible mostrada como pista.
