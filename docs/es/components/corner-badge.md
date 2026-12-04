---
title: CornerBadge Insignia de esquina
icon: badge-plus
component:
  layer: layer1
  group: data-display
  order: 60
  vue: HkCornerBadge
  rust: CornerBadge
---

# CornerBadge Insignia de esquina

`HkCornerBadge` es la marca anclada: un punto, un recuento de notificaciones con tope `N+`, o una etiqueta corta propia colocada en una esquina de —o junto a— lo que haya en el slot predeterminado. Es el componente en el que convergió cada «insignia sobre un disparador» hecha a mano, y es decorativo por defecto: visualiza un estado que el ancla ya expone, y solo su prop `label` hace que anuncie algo.

- El slot es el **ancla**, nunca el texto de la etiqueta. Sobrecargarlo hacía que el texto propio de cada hijo anclado se filtrara en la insignia, que es el fallo que este componente retira.
- Para una píldora de estado autónoma que forma parte del flujo de contenido, use [Badge](./badge.md); para un chip de entidad descartable, use [Tag](./tag.md).

## Importación

```tsx
import { HkCornerBadge } from "@celestia-island/hikari";
```

```rust
use hikari_components::theme::CornerBadge;  // not in the crate root, see the note below
use hikari_components::prelude::*;          // rsx!, VNode
```

El espejo de Rust vive bajo `hikari_components::theme`: el componente de esta página está en el módulo de tema del crate, no en su raíz, así que `use hikari_components::*;` no trae `CornerBadge` al alcance y el nombre tiene que importarse de su módulo. Los enums `CornerBadgeVariant` y `CornerBadgePlacement` viajan con él desde el mismo módulo, y cada ejemplo de abajo repite esa importación porque un ejemplo se compila por su cuenta.

Un bloque de componente `rsx!` solo acepta un identificador, no una ruta: `theme::CornerBadge { … }` no se analiza. La importación tiene que ser un `use` de alcance de bloque antes del `rsx!`, la misma forma que usan los ejemplos.

La forma en Rust es una función simple, `CornerBadge(CornerBadgeProps { … })`. Dentro de `rsx!` toda prop puede omitirse, y los hijos del componente son el ancla.

## Recuentos, topes y texto propio

`count` renderiza el número. `0` oculta la marca salvo que `showZero` esté activo (semántica de notificaciones), y un recuento por encima de `max` renderiza `{max}+`; un recuento igual a `max` renderiza el número simple. Sin recuento, `text` es la etiqueta; una cadena vacía oculta la marca. La forma de recuento gana sobre `text`.

La marca misma es `aria-hidden` salvo que se dé `label`, y por eso el recuento es aquí una afirmación visual: no anuncia nada hasta que el host la nombre.

```hikari tsx
import { HkCornerBadge } from "@celestia-island/hikari";
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "32px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkCornerBadge count={3}>
      <HkBadge variant="primary">Inbox</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge count={128} max={99} label="128 unread messages">
      <HkBadge variant="primary">Unread</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge text="beta" variant="info">
      <HkBadge>Release</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge count={0}>
      <HkBadge>Zero</HkBadge>
    </HkCornerBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::{CornerBadge, CornerBadgePlacement, CornerBadgeVariant, CornerBadgeProps};
rsx! {
    div { style: "display:flex;gap:32px;align-items:center",
        CornerBadge { count: Some(3),
            Badge { variant: BadgeVariant::Primary, "Inbox" }
        }
        CornerBadge { count: Some(128), max: Some(99),
            Badge { variant: BadgeVariant::Primary, "Unread" }
        }
        CornerBadge { text: Some("beta".to_string()), variant: CornerBadgeVariant::Info,
            Badge { "Release" }
        }
        CornerBadge { count: Some(0),
            Badge { "Zero" }
        }
    }
}
```

## Puntos

`dot` renderiza la forma de punto desnudo —el marcador de semáforo— sin texto alguno. Se muestra siempre que `dot` está definido, incluso cuando la resolución del texto ocultaba un recuento, y la marca conserva entonces la geometría propia del punto.

```hikari tsx
import { HkCornerBadge } from "@celestia-island/hikari";
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "32px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkCornerBadge dot variant="success">
      <HkBadge>Online</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge dot variant="error" label="Degraded">
      <HkBadge>Degraded</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge dot>
      <HkBadge>Idle</HkBadge>
    </HkCornerBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::{CornerBadge, CornerBadgePlacement, CornerBadgeVariant, CornerBadgeProps};
rsx! {
    div { style: "display:flex;gap:32px;align-items:center",
        CornerBadge { dot: true, variant: CornerBadgeVariant::Success,
            Badge { "Online" }
        }
        CornerBadge { dot: true, variant: CornerBadgeVariant::Error, label: Some("Degraded".to_string()),
            Badge { "Degraded" }
        }
        CornerBadge { dot: true,
            Badge { "Idle" }
        }
    }
}
```

## Colocación y desplazamiento

Las seis colocaciones caen en dos familias. `top-right`, `top-left`, `bottom-right` (la predeterminada) y `bottom-left` **superponen** el ancla: la marca se centra en la esquina, con la mitad a horcajadas del borde. `right` y `left` ponen la marca en el flujo del envoltorio junto al ancla, centrada verticalmente, así que la caja y el texto propios del ancla nunca quedan cubiertos: el valor predeterminado del grupo de botones y del disparador de pestañas.

`offset` es un número de píxeles de holgura extra. En una esquina empuja la marca fuera de la esquina; en un lado se suma al hueco compartido. `0`, el predeterminado, significa «situarse en la esquina», y no escribe ninguna propiedad personalizada.

```hikari tsx
import { HkCornerBadge } from "@celestia-island/hikari";
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "32px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkCornerBadge count={2} placement="top-right">
      <HkBadge>Sessions</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge count={2} placement="bottom-left" offset={4}>
      <HkBadge>Sessions</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge count={2} placement="right">
      <HkBadge>Filters</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge text="5h" placement="left">
      <HkBadge>Range</HkBadge>
    </HkCornerBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::{CornerBadge, CornerBadgePlacement, CornerBadgeVariant, CornerBadgeProps};
rsx! {
    div { style: "display:flex;gap:32px;align-items:center",
        CornerBadge { count: Some(2), placement: CornerBadgePlacement::TopRight,
            Badge { "Sessions" }
        }
        CornerBadge { count: Some(2), placement: CornerBadgePlacement::BottomLeft, offset: 4,
            Badge { "Sessions" }
        }
        CornerBadge { count: Some(2), placement: CornerBadgePlacement::Right,
            Badge { "Filters" }
        }
        CornerBadge { text: Some("5h".to_string()), placement: CornerBadgePlacement::Left,
            Badge { "Range" }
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
| `variant` | `String as PropType<CornerBadgeVariant>` | `"primary"` | — |
| `dot` | `Boolean` | `false` | — |
| `count` | `Number` | `undefined` | — |
| `max` | `Number` | `undefined` | — |
| `showZero` | `Boolean` | `false` | — |
| `text` | `String` | `undefined` | — |
| `placement` | `String as PropType<CornerBadgePlacement>` | `"bottom-right"` | — |
| `offset` | `Number` | `0` | — |
| `label` | `String` | `undefined` | — |

### Rust

**Propiedades** — `CornerBadge`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `variant` | `CornerBadgeVariant` | `CornerBadgeVariant::Primary` | — |
| `dot` | `bool` | `false` | Bare dot form (the green/red/traffic light) — renders no text. |
| `count` | `Option<i64>` | `None` | Count form: the number, or `{max}+` past `max`, hidden at `0` unless `show_zero`. |
| `max` | `Option<i64>` | `None` | — |
| `show_zero` | `bool` | `false` | — |
| `text` | `Option<String>` | `None` | Custom label text (the pill form). |
| `placement` | `CornerBadgePlacement` | `CornerBadgePlacement::BottomRight` | Where the mark hangs (Vue: `placement`; the three corner families overlay, `Right`/`Left` sit beside the anchor). |
| `offset` | `i64` | `0` | Extra clearance in px. |
| `label` | `Option<String>` | `None` | Accessible name; without it the mark is decorative (`aria-hidden`). |
| `children` | `Element` | `(empty)` | The anchored child (Vue: the default slot). |

<!-- api:end -->

## Accesibilidad

- Sin `label` la marca es decoración `aria-hidden="true"`: se omite por completo, lo cual es correcto cuando el ancla ya dice lo mismo. Pase `label` cuando el recuento no se anuncie en ningún otro sitio: la marca pasa entonces a `role="img"` con ese `aria-label`, la única vía que tiene un recuento hacia un lector de pantalla.
- La marca fija `pointer-events: none` y no es enfocable, así que nunca le roba un clic ni una parada de tabulación al ancla.
- Una colocación lateral (`right` / `left`) se lee en orden de documento después del ancla; la hoja de estilos la adelanta al ancla en `left` sin cambiar el DOM, así que mantenga la etiqueta significativa por sí misma.
- La etiqueta debería leerse como una frase completa: «128 unread messages» en lugar de «128», que se anuncia como un número desnudo sin sujeto.

## Componentes relacionados

- [Badge](./badge.md) — la etiqueta autónoma codificada por tono, para el flujo de contenido en lugar de la esquina de un ancla.
- [Tag](./tag.md) — el chip de entidad descartable.
- [HkAvatar](./avatar.md) — el chip de identidad redondo que suele llevar esta marca.
