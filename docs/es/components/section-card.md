---
title: Tarjeta de sección
icon: square
component:
  layer: layer2
  group: scroll-layout
  order: 60
  vue: HkSectionCard
  rust: SectionCard
---

# SectionCard Tarjeta de sección

`HkSectionCard` es la sección con título estándar: un título con una línea de pista opcional, encima de una tarjeta que lleva el cuerpo, más una línea de nota al pie opcional bajo la tarjeta. Existe para que una página hecha de varias listas —categorías de ajustes, paneles de pestañas, paneles de control— reciba su ritmo de título a cuerpo y la tipografía de pistas de una sola definición en lugar de que cada quien haga a mano sus propios márgenes.

- Para una superficie desnuda sin título, use [HkCard](./card.md); si la tarjeta es todo el panel y la leyenda es un `title` simple, la tarjeta sola basta.
- Para una regla entre dos bloques que no necesitan título, use [HkDivider](./divider.md).
- Donde el andamiaje de nivel de página mantiene las filas pobladas en pantalla a través de un refresco, esta sección reemplaza su cuerpo siempre que `loading` es verdadero: véase la nota de estados abajo.

## Importación

```tsx
import { HkSectionCard } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SectionCard, SectionCardProps, SectionHeadingLevel
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

La forma en Rust es una función simple, `SectionCard(SectionCardProps { … })`. Dentro de `rsx!` toda prop puede omitirse; `title` es el único campo sin `#[default]`, y su propio valor predeterminado es la cadena vacía, así que un título omitido renderiza un elemento de título vacío en lugar de nada.

## Título, pista y recuento

`title` es obligatorio. `hint` es la línea explicativa bajo el título: el texto de «para qué es esta lista» que cada sección se escribía ella misma. `level` elige solo el elemento de título (`h2`, `h3` por defecto, o `div` cuando la leyenda no deba unirse al esquema del documento); el tamaño visual lo fijan los estilos de la cabecera. `count` se renderiza como una insignia final junto al título. `dense` aprieta el espaciado de la cabecera para paneles densos.

La sección posee solo el ritmo intra-sección (bloque de título, después tarjeta). El hueco *entre* secciones pertenece a la página: varios hermanos necesitan el `gap` propio del padre, porque este componente no añade margen externo por diseño; de ahí la columna flex de los ejemplos.

```hikari tsx
import { HkSectionCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const page: CSSProperties = { display: "flex", flexDirection: "column", gap: "24px" };

export default () => (
  <div style={page}>
    <HkSectionCard title="Deployments" hint="One row per release, newest first." count="3">
      <p>The last release went out twelve minutes ago.</p>
    </HkSectionCard>
    <HkSectionCard title="Constraints" level="h2" dense>
      <p>Dense headers suit panels that already sit inside a card.</p>
    </HkSectionCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px",
        SectionCard {
            title: "Deployments".to_string(),
            hint: Some("One row per release, newest first.".to_string()),
            count: Some("3".to_string()),
            p { "The last release went out twelve minutes ago." }
        }
        SectionCard {
            title: "Constraints".to_string(),
            level: SectionHeadingLevel::H2,
            dense: true,
            p { "Dense headers suit panels that already sit inside a card." }
        }
    }
}
```

## Slots: icono, acciones, descripción y pie

`icon` es un glifo inicial y `actions` es un grupo alineado a la derecha junto al título: en Vue ambos pasan por los slots de la cabecera, así que `v-slots` es la forma que tipifica. El slot `description` es la reserva de la cabecera para una pista no textual y solo se renderiza cuando la prop `hint` está sin definir, exactamente como la regla prop-primero dentro de la cabecera. El slot `footer` añade notas finales bajo la tarjeta con el mismo ritmo, así que esas notas dejan de ser un margen por consumidor.

En el espejo de Rust los mismos cuatro son slots de `Element`; el tamaño del icono de la cabecera es el propio del host, así que construya el glifo al tamaño que usa la cabecera (15 unidades) en lugar de esperar que se inyecte.

```hikari tsx
import { HkSectionCard } from "@celestia-island/hikari";
import { HkButton } from "@celestia-island/hikari";
import { HkIcon } from "@celestia-island/hikari";
import type { Component, CSSProperties } from "vue";

const page: CSSProperties = { display: "flex", flexDirection: "column", gap: "24px" };
const exportIcon: Component = () => <HkIcon name="Layers" size={16} />;

export default () => (
  <div style={page}>
    <HkSectionCard
      title="Exports"
      hint="Runs nightly at 02:00 UTC."
      icon={exportIcon}
      v-slots={{
        actions: () => <HkButton size="sm" variant="secondary">Run now</HkButton>,
        footer: () => <p>Every file lands in the shared bucket under the tenant prefix.</p>,
      }}
    >
      <p>Two exports are queued.</p>
    </HkSectionCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px",
        SectionCard {
            title: "Exports".to_string(),
            hint: Some("Runs nightly at 02:00 UTC.".to_string()),
            icon: Some(rsx! { Icon { icon: MdiIcon::Layers, size: 16 } }),
            actions: Some(rsx! { button { "Run now" } }),
            footer: Some(rsx! { p { "Every file lands in the shared bucket under the tenant prefix." } }),
            p { "Two exports are queued." }
        }
    }
}
```

## Estados y relleno del cuerpo

El cuerpo tiene tres estados: `error` lo sustituye por una alerta, `loading` lo sustituye por un indicador centrado, y en caso contrario se renderiza el slot predeterminado. `error` gana cuando ambos están definidos, y una cadena vacía cuenta como sin error: el estado sigue la veracidad de JavaScript. Ambos estados permanentes van en una tarjeta *con relleno* (un estado es contenido, no una tabla), mientras el cuerpo normal respeta `padded`, que vale `false` por defecto porque las tablas llevan su propio relleno de celda y deben quedar a ras en la tarjeta.

`loading` sustituye el cuerpo siempre que es verdadero. Es una diferencia deliberada frente al andamiaje de nivel de página, que solo sustituye un cuerpo vacío y mantiene las filas pobladas en pantalla a través de un refresco: pase `loading` para la primera carga de una sección, no para cada nueva petición, o el refresco deja en blanco una lista que el usuario está leyendo.

```hikari tsx
import { HkSectionCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const page: CSSProperties = { display: "flex", flexDirection: "column", gap: "24px" };

export default () => (
  <div style={page}>
    <HkSectionCard title="Failed to load" error="The export service did not answer.">
      <p>This paragraph is replaced by the alert above.</p>
    </HkSectionCard>
    <HkSectionCard title="Loading" loading>
      <p>This paragraph is replaced while the section is in flight.</p>
    </HkSectionCard>
    <HkSectionCard title="Padded body" padded>
      <p>Prose needs its own inset; a table would sit flush instead.</p>
    </HkSectionCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px",
        SectionCard {
            title: "Failed to load".to_string(),
            error: Some("The export service did not answer.".to_string()),
            p { "This paragraph is replaced by the alert above." }
        }
        SectionCard {
            title: "Loading".to_string(),
            loading: true,
            p { "This paragraph is replaced while the section is in flight." }
        }
        SectionCard {
            title: "Padded body".to_string(),
            padded: true,
            p { "Prose needs its own inset; a table would sit flush instead." }
        }
    }
}
```

## El verbo de añadir

`add` reenvía el verbo de añadir local estándar del encabezado: un botón más fantasma de 24 px al frente del grupo de acciones del encabezado. Su nombre accesible toma por defecto el `title` de la sección, `addLabel` lo sustituye, `addDisabled` lo desactiva, y un clic emite `add` con el evento de ratón — así una sección ya no construye a mano ese botón en su slot `actions`. En el espejo Rust el mismo verbo es `add`, `add_disabled`, `add_label` y `on_add`.

Las `actions` personalizadas se renderizan después del botón de añadir, y sin `add` ni `actions` el encabezado no renderiza grupo de acciones alguno.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `title` | `String` | — | ✓ |
| `hint` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `level` | <code>String as PropType&lt;"h2" &#124; "h3" &#124; "div"&gt;</code> | `"h3"` | — |
| `count` | `String` | `undefined` | — |
| `dense` | `Boolean` | `false` | — |
| `error` | `String` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `padded` | `Boolean` | `false` | — |
| `add` | `Boolean` | `false` | — |
| `addDisabled` | `Boolean` | `false` | — |
| `addLabel` | `String` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `add` | `MouseEvent` |

### Rust

**Propiedades** — `SectionCard`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Section heading (Vue: required; the Rust default is the empty title, which still renders the heading element). |
| `hint` | `Option<String>` | `None` | Explanatory line under the heading — the standard place for the "what this list is for" copy. |
| `icon` | `Option<Element>` | `None` | Leading glyph slot (Vue: a component HkSectionHeader mounts at size 15; see the header delta). |
| `level` | `SectionHeadingLevel` | `SectionHeadingLevel::H3` | Heading element: h2 / h3 (default) / div. |
| `count` | `Option<String>` | `None` | Trailing count beside the title (e.g. "3"). |
| `dense` | `bool` | `false` | Tighter header spacing for dense panels. |
| `error` | `Option<String>` | `None` | Hard failure: replaces the body with an alert (empty string = no error, Vue truthiness). |
| `loading` | `bool` | `false` | In-flight: replaces the body with a centred spinner — pass it for the FIRST load, not every refetch, or it blanks a table the user is reading (the documented difference from the scaffold). |
| `padded` | `bool` | `false` | Body padding for non-table content (tables stay flush). |
| `add` | `bool` | `false` | Standard local-add verb (Vue: `add`): render the 24px ghost plus button in the header's action cluster. |
| `add_disabled` | `bool` | `false` | Disable the add verb's button (Vue: `addDisabled`). |
| `add_label` | `Option<String>` | `None` | Accessible name override for the add verb (Vue: `addLabel`); defaults to the section title. |
| `on_add` | `Option<EventHandler<MouseEvent>>` | `None` | Add-verb click handler (Vue: the `add` emit). |
| `actions` | `Option<Element>` | `None` | Right-aligned cluster beside the title (Vue: the header's `actions` slot). |
| `description` | `Option<Element>` | `None` | Description fallback when `hint` is unset (Vue: the header's `description` slot). |
| `footer` | `Option<Element>` | `None` | Trailing notes under the card (placeholder grammars, "what this list feeds" details) with the same rhythm. |
| `children` | `Element` | `(empty)` | The section body (Vue: the default slot). |

<!-- api:end -->

## Accesibilidad

- El título es un elemento `h2` o `h3` real que envuelve el texto del título, así que se une al esquema del documento; `level` es lo que mantiene ese esquema sensato cuando las secciones se anidan dentro de una página que ya tiene sus propios títulos. `level="div"` renderiza un título visual sin entrada en el esquema: úselo solo cuando la estructura circundante ya nombre el grupo.
- El elemento de sección es `<section>`, que es una región genérica salvo que tenga un nombre accesible; nombrarla significa dar al título el nivel correcto para que llegue al esquema, no confiar en el envoltorio.
- La línea de descripción es un `<p>` bajo el título, no parte de su nombre: un usuario de lector de pantalla oye el título y después la pista, en ese orden.
- `count` es un span simple junto al título, así que se lee como parte del texto del título («Deployments 3»); manténgalo corto. Tanto `error` como `loading` sustituyen el cuerpo en lugar de posarse encima, así que nada obsoleto se queda en el árbol de accesibilidad mientras el estado se mantiene.

## Componentes relacionados

- [HkCard](./card.md) — la superficie con borde que esta sección envuelve, con su propio relleno y opciones de desplazamiento.
- [HkDivider](./divider.md) — la regla desnuda, para separaciones que no necesitan título.
- `HkTable` — la lista que normalmente llena el cuerpo a ras y sin relleno.
- [HkAlert](./alert.md) — la alerta que renderiza un estado `error`.
