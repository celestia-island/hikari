---
title: Avatar Avatar
icon: circle-user-round
component:
  layer: layer1
  group: data-display
  order: 10
  vue: HkAvatar
  rust: Avatar
---

# Avatar Avatar

`HkAvatar` es el chip de identidad: una superficie redonda de tamaño fijo que muestra una imagen o recurre a la primera letra de un nombre. Es la única gramática de avatar de la biblioteca: la huella redonda, el chip de letra y el pestillo de imagen fallida viven todos aquí, así que cada plantilla, fila de lista y superficie de cuenta renderiza a una persona de la misma forma. Recurra a él allí donde una persona u organización se represente sin una acción asociada.

- Cuando el propio avatar es un disparador que abre un menú, use [HkAvatarButton](./avatar-button.md): compone este mismo avatar y añade la semántica de botón.
- Un recuento o un punto de color anclado a una esquina de un avatar es [HkCornerBadge](./corner-badge.md), no una variante de este componente.
- Un trozo corto de metadatos que etiqueta una fila —un tipo, un estado— es un [Badge](./badge.md) o un chip [Tag](./tag.md), no un avatar.

## Importación

```tsx
import { HkAvatar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Avatar, AvatarSize
use hikari_components::prelude::*; // rsx!, VNode
```

La forma en Rust es una función simple, `Avatar(AvatarProps { … })`. Dentro de `rsx!` toda prop puede omitirse, una prop omitida toma su valor predeterminado, y los hijos del componente no se renderizan en absoluto: el contenido del avatar se deriva solo de `src` y `name`.

## Tamaños

Tres escalones —`sm`, `md` (el predeterminado) y `lg`— transportados por `hk-avatar-{size}`: 32px, 40px y 48px de lado, con un tamaño de fuente correspondiente para el chip de letra.

```hikari tsx
import { HkAvatar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkAvatar size="sm" name="Ada Lovelace" />
    <HkAvatar name="Grace Hopper" />
    <HkAvatar size="lg" name="Alan Turing" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        Avatar { size: AvatarSize::Sm, name: Some("Ada Lovelace".to_string()) }
        Avatar { name: Some("Grace Hopper".to_string()) }
        Avatar { size: AvatarSize::Lg, name: Some("Alan Turing".to_string()) }
    }
}
```

## Imagen y letra de reserva

Con `src` el componente renderiza un `<img>` cuyo `alt` es `name`; sin él —o una vez que esa imagen ha fallado al cargar— renderiza el primer carácter del nombre, en mayúscula, en un chip `span.hk-avatar-fallback`. La letra de reserva es el primer carácter de `name` tal como JavaScript cuenta caracteres, y un `name` ausente recurre al marcador de posición localizado `?`.

El pestillo de imagen fallida es por URL: un 404 cambia la imagen rota por el mismísimo chip de letra que dibuja la rama sin `src`, y apuntar `src` a una URL nueva le da a la imagen un intento nuevo. Eso es lo que evita que una plantilla muestre el glifo de imagen rota del navegador. El espejo de Rust renderiza el `src` que se le dé: no lleva estado de carga, así que la instantánea muestra la imagen.

```hikari tsx
import { HkAvatar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkAvatar
      src="data:image/svg+xml;utf8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22%3E%3Crect width=%2240%22 height=%2240%22 fill=%22%237c9cff%22/%3E%3C/svg%3E"
      name="Ada Lovelace"
    />
    <HkAvatar name="格蕾丝·霍珀" />
    <HkAvatar />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        Avatar { src: Some("data:image/svg+xml;utf8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22%3E%3Crect width=%2240%22 height=%2240%22 fill=%22%237c9cff%22/%3E%3C/svg%3E".to_string()), name: Some("Ada Lovelace".to_string()) }
        Avatar { name: Some("格蕾丝·霍珀".to_string()) }
        Avatar {}
    }
}
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `src` | `String` | — | — |
| `name` | `String` | — | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

### Rust

**Propiedades** — `Avatar`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `src` | `Option<String>` | `None` | Image source; when absent the initial fallback renders. |
| `name` | `Option<String>` | `None` | User name (also the image `alt`). |
| `size` | `AvatarSize` | `AvatarSize::Md` | — |

<!-- api:end -->

## Accesibilidad

- Con imagen el avatar es decorativo a neutro: el `<img alt>` es `name`, así que el nombre de una persona se anuncia una vez y el chip no necesita etiqueta extra.
- Sin imagen el chip de reserva es texto plano: el nombre accesible pasa a ser la inicial sola. Cuando la inicial es lo único que distingue a dos personas de una fila, ponga el nombre completo en el texto propio de la fila para que la inicial no sea todo lo que se anuncia.
- El avatar no es enfocable y no tiene semántica interactiva; convertirlo en disparador es tarea de [HkAvatarButton](./avatar-button.md), y esa página lleva la historia del teclado.

## Componentes relacionados

- [HkAvatarButton](./avatar-button.md) — el mismo avatar redondo como disparador de menú.
- [HkCornerBadge](./corner-badge.md) — un punto, un recuento o una etiqueta anclados a la esquina de un avatar.
- [HkBadge](./badge.md) — una etiqueta pequeña codificada por tono, para metadatos más que para identidad.
