---
title: Card Tarjeta
icon: rectangle-vertical
component:
  layer: layer1
  group: data-display
  order: 30
  vue: HkCard
  rust: Card
---

# Card Tarjeta

`HkCard` es la superficie canónica: un panel con borde y fondo desenfocado que agrupa contenido relacionado bajo una cabecera opcional y un pie opcional. Posee el token de relleno de contenedor de la biblioteca, y con `scrollable` su cuerpo pasa a ser la única región de desplazamiento de la tarjeta, así que un host nunca anida su propia capa de desplazamiento.

- Una línea de estado corta o un recuento que etiqueta una fila es un [Badge](./badge.md), no una tarjeta.
- Una superficie vacía que invita al primer elemento —un «añadir uno más» discontinuo— es un mosaico, no una tarjeta.
- La tarjeta es solo presentación; un manejador de clic en toda la superficie es del host, véase la nota de interacción de esta página.

## Importación

```tsx
import { HkCard } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Card, HkPad
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, MouseEvent
```

La forma en Rust es una función simple, `Card(CardProps { … })`. Dentro de `rsx!` toda prop puede omitirse, una prop omitida toma su valor predeterminado, y los hijos del componente llenan el slot del cuerpo.

## Cabecera, cuerpo y pie

`title` renderiza un `h3.hk-card-title` dentro de la cabecera; el slot `#header` sustituye todo ese contenido de cabecera y gana sobre `title`. El slot predeterminado es el cuerpo. El slot `#footer` solo se renderiza cuando se da, y se separa con su propio borde superior.

```hikari tsx
import { HkCard } from "@celestia-island/hikari";
import { HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkCard
      title="Deployment"
      v-slots={{
        default: () => <p>The last release went out twelve minutes ago.</p>,
        footer: () => <HkButton size="sm" variant="secondary">View log</HkButton>,
      }}
    />
    <HkCard
      v-slots={{
        header: () => <strong>Custom header</strong>,
        default: () => <p>The header slot replaces the title entirely.</p>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Card {
            title: Some("Deployment".to_string()),
            footer: Some(rsx! { p { "View log" } }),
            p { "The last release went out twelve minutes ago." }
        }
        Card {
            header: Some(rsx! { strong { "Custom header" } }),
            p { "The header slot replaces the title entirely." }
        }
    }
}
```

## Relleno

El sangrado del cuerpo lee el token compartido `--hk-pad`, con el valor histórico de la tarjeta, 16px, como predeterminado. La prop `padding` asigna un escalón con nombre a ese token —`none`, `xs`, `sm`, `md`, `lg`— y `padded={false}` elimina el sangrado por completo (la clase `hk-card-body-unpadded`). Un `padding` explícito se sigue aplicando cuando `padded` es falso, porque la regla sin relleno lee el mismo token con `0` como reserva.

El espejo de Rust toma la misma escala como `Option<HkPad>`; `None` conserva el aspecto histórico, exactamente como la prop sin definir de Vue. `HkPad` vive en el módulo `utils` del crate y no en el prelude, así que el ejemplo lo escribe como `hikari_components::utils::HkPad`.

```hikari tsx
import { HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkCard title="Default inset">
      <p>The body sits on its own padding.</p>
    </HkCard>
    <HkCard title="No inset" padded={false}>
      <p>Content runs edge to edge.</p>
    </HkCard>
    <HkCard title="Wide inset" padding="lg">
      <p>Roomy content.</p>
    </HkCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Card { title: Some("Default inset".to_string()),
            p { "The body sits on its own padding." }
        }
        Card {
            title: Some("No inset".to_string()),
            padded: false,
            p { "Content runs edge to edge." }
        }
        Card {
            title: Some("Wide inset".to_string()),
            padding: Some(hikari_components::utils::HkPad::Lg),
            p { "Roomy content." }
        }
    }
}
```

## Cuerpo desplazable y hover

Con `scrollable` la tarjeta se convierte en una columna: cabecera y pie conservan su altura natural, el cuerpo llena el resto y se desplaza, y el relleno del contenido se traslada dentro de la región de desplazamiento para que la barra de desplazamiento abrace el borde de la tarjeta. La tarjeta necesita una altura de su contexto —un estirado de cuadrícula, un max-height o un padre flex—, de lo contrario no hay nada que desplazar. En el espejo de Rust esa caja tiene que ser el envoltorio: `CardProps` no declara ningún campo `style`, así que la tarjeta no renderiza altura propia y el ejemplo da la altura al `div` circundante.

`hoverable` añade el cursor de puntero y el énfasis del borde: el borde se ilumina y se aclara otra vez al pulsar, y la tarjeta recibe un anillo de foco visible cuando es enfocable. No hay transformación implicada, así que un hover nunca desplaza a sus vecinas.

```hikari tsx
import { HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const body: CSSProperties = { maxHeight: "120px" };

export default () => (
  <div style={column}>
    <HkCard title="Scrollable" scrollable style={body}>
      <p>Line one.</p>
      <p>Line two.</p>
      <p>Line three.</p>
      <p>Line four.</p>
      <p>Line five.</p>
      <p>Line six.</p>
    </HkCard>
    <HkCard title="Hoverable" hoverable>
      <p>Hover or focus it to see the border emphasis.</p>
    </HkCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        div { style: "max-height:120px",
            Card { title: Some("Scrollable".to_string()), scrollable: true,
                p { "Line one." }
                p { "Line two." }
                p { "Line three." }
                p { "Line four." }
                p { "Line five." }
                p { "Line six." }
            }
        }
        Card { title: Some("Hoverable".to_string()), hoverable: true,
            p { "Hover or focus it to see the border emphasis." }
        }
    }
}
```

## Interacción

La tarjeta emite `click` por una pulsación en cualquier parte de la superficie, que es como se hace que una tarjeta con hover se comporte como un objetivo de superficie completa. El manejador no dice nada sobre la enfocabilidad, y el componente no acepta ninguna prop `tabindex`: los atributos caen al `<div>` raíz, pero las tipificaciones JSX de Vue solo aceptan una prop que el componente declare, así que un elemento envoltorio es la forma portable de poner la tarjeta en el orden de tabulación. El estilo `hoverable` es la mitad visual de ese contrato.

El espejo de Rust informa de la misma pulsación mediante `onclick`. Las instantáneas nunca ejecutan un manejador de eventos, así que solo el ejemplo de Vue de abajo es interactivo.

```hikari tsx
import { ref } from "vue";
import { HkCard } from "@celestia-island/hikari";

export default () => {
  const opens = ref(0);
  return (
    <div
      role="button"
      tabindex="0"
      onKeydown={(event: KeyboardEvent) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          opens.value += 1;
        }
      }}
    >
      <HkCard
        title="Open me"
        hoverable
        onClick={() => {
          opens.value += 1;
        }}
      >
        <p>
          Opened {opens.value} {opens.value === 1 ? "time" : "times"}.
        </p>
      </HkCard>
    </div>
  );
};
```

```hikari rust
rsx! {
    Card {
        title: Some("Open me".to_string()),
        hoverable: true,
        onclick: Some(EventHandler::new(|_event: MouseEvent| {})),
        p { "A press on any part of the card reaches this handler." }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |
| `hoverable` | `Boolean` | `false` | — |
| `padded` | `Boolean` | `true` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `scrollable` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**Propiedades** — `Card`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | Header title (`h3.hk-card-title`). |
| `hoverable` | `bool` | `false` | Hover lift (`hk-card-hoverable`). |
| `padded` | `bool` | `true` | Body padding (Vue default true; false emits `hk-card-body-unpadded`). |
| `padding` | `Option<HkPad>` | `None` | Shared container-padding override (`--hk-pad`; see `utils::pad`). |
| `scrollable` | `bool` | `false` | Turn the body into a scroll region (`hk-card-scrollable`). |
| `class` | `String` | `""` | — |
| `header` | `Option<Element>` | `None` | Header slot content (wins over `title`). |
| `footer` | `Option<Element>` | `None` | Footer slot content. |
| `children` | `Element` | `(empty)` | — |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | Fired on a click anywhere on the card. |

<!-- api:end -->

## Accesibilidad

- La tarjeta es un `<div>` simple: no tiene rol de referente ni nombre accesible. `title` es un `h3` real, así que sí se une al esquema de títulos: mantenga los niveles sensatos respecto a los títulos propios de la página, y use el slot `#header` cuando la leyenda de la tarjeta no deba ser un título.
- Una tarjeta `hoverable` parece clicable, así que también debe ser operable con teclado. La tarjeta no declara prop `tabindex`, así que la forma portable es un envoltorio enfocable (`role="button"` y `tabindex="0"` con manejo de Enter / Espacio) alrededor de la tarjeta, o un botón dentro de la tarjeta para la acción real. El componente incluye el anillo de foco en una tarjeta que ya es enfocable, pero ningún manejo de teclas.
- El cuerpo desplazable es el contenedor de desplazamiento; un usuario de teclado solo llega a él cuando es enfocable, así que dele `tabindex="0"` cuando su contenido deba poder desplazarse sin puntero.

## Componentes relacionados

- [Badge](./badge.md) — la etiqueta pequeña codificada por tono que suele estar en la cabecera de una tarjeta.
- [Tag](./tag.md) — un chip removible, para filtros y selecciones dentro de una tarjeta.
- [HkAvatar](./avatar.md) — el chip de identidad para la fila del propietario de una tarjeta.
