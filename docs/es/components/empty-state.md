---
title: Estado vacío
icon: inbox
component:
  layer: layer1
  group: feedback
  order: 80
  vue: HkEmptyState
  rust: EmptyState
---

# EmptyState Estado vacío

`HkEmptyState` es el panel de «aquí aún no hay nada»: un glifo, un título opcional, una línea de texto de apoyo y un slot de acción, dispuesto como una tarjeta de página delimitada o como una región que se estira para llenar su host. El mismo componente renderiza también la variante de carga de ese panel.

- Una lista que añade su siguiente elemento desde dentro del contenido quiere un [HkAddTile](./add-tile.md): un mosaico discontinuo que muestra dónde va lo nuevo, en lugar de todo un panel que explica la ausencia.
- Una región cuya forma ya se conoce se llena mejor con un [HkSkeleton](./skeleton.md) mientras carga; el estado vacío es para cuando la carga volvió sin nada.
- Una espera que posee toda la superficie es un [HkLoadingVeil](./loading-veil.md), no un estado vacío puesto a `loading`.

## Importación

```tsx
import { HkEmptyState } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // EmptyState, EmptyStateFit
use hikari_components::prelude::*; // rsx!, VNode
```

## Título, descripción y acción

`title` y `description` son las dos líneas de texto; ambas son opcionales y una cadena vacía no renderiza nada, así que un host puede pasar un valor que no haya calculado. El slot de acción se sitúa siempre bajo ellas en su propia caja: un [Button](./button.md), un enlace, un par de botones. En el espejo de Rust el slot es la prop de elemento `action`, y la caja se renderiza incluso cuando el slot está vacío, exactamente como en Vue. Un salto de línea escrito en `description` se conserva como salto (la norma de redacción de los paneles escribe las uniones con guion como saltos de línea), así que un host puede pasar un texto de apoyo de varias líneas sin que se desplome en una sola.

```hikari tsx
import { HkEmptyState, HkButton } from "@celestia-island/hikari";

export default () => (
  <HkEmptyState
    title="No invoices yet"
    description="Invoices you issue will be listed here."
    v-slots={{ action: () => <HkButton variant="primary">Create the first invoice</HkButton> }}
  />
);
```

```hikari rust
rsx! {
    EmptyState {
        title: Some("No invoices yet".to_string()),
        description: Some("Invoices you issue will be listed here.".to_string()),
        action: Some(rsx! {
            Button { variant: ButtonVariant::Primary, "Create the first invoice" }
        }),
    }
}
```

## Ajuste y superficie

`fit` elige el marco: `page` (el predeterminado) es una tarjeta delimitada y centrada para la superficie de lectura de escritorio, mientras `fill` se estira al contenedor del host, que es lo que quiere un cuerpo de tabla o un panel de pestañas. `overlay` es el tercer marco: posicionado absolutamente con `inset: 0` sobre el ancestro posicionado más cercano, centra el estado contra una raíz de página sin que la página prepare su propio envoltorio — la shell garantiza que el estado vacío de cada subpágina queda centrado así. La capa es transparente al puntero — el contenido debajo conserva el hit-testing — mientras que el subárbol de la tarjeta vuelve a `pointer-events: auto` para que un botón del slot de acción siga recibiendo clics; el margen en línea sigue la métrica de la familia (suelo de 24 px, techo de columna de 56 rem, 12 px en teléfono). `boxed` dibuja la superficie propia del componente —fondo, borde, desenfoque— y está desactivado por defecto porque la mayoría de hosts ya traen una; un estado vacío en caja dentro de una tarjeta se lee como una segunda capa anidada de marcador de posición. El overlay se centra respecto al ancestro posicionado más cercano (una raíz de página con `position: absolute; inset: 0`, o `relative` con una caja definida) y sigue la regla de ancho de la variante page (todo el ancho menos el margen de 12px en el teléfono, el mismo tope en escritorio), así que `boxed` + `overlay` pinta una tarjeta centrada; sin ancestro posicionado abarca el viewport: un anfitrión que olvide posicionar su raíz centra el estado sobre su propio marco.

```hikari tsx
import { HkEmptyState } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const region: CSSProperties = {
  height: "220px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};
const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkEmptyState fit="fill" title="Nothing selected" description="Pick a row to see its details." />
    <div style={region}>
      <HkEmptyState fit="fill" title="No results" />
    </div>
    <HkEmptyState boxed title="No projects" description="Projects you create appear on this page." />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        EmptyState {
            fit: EmptyStateFit::Fill,
            title: Some("Nothing selected".to_string()),
            description: Some("Pick a row to see its details.".to_string()),
        }
        div { style: "height:220px;border:1px dashed #a1a1aa;border-radius:8px",
            EmptyState { fit: EmptyStateFit::Fill, title: Some("No results".to_string()) }
        }
        EmptyState {
            boxed: true,
            title: Some("No projects".to_string()),
            description: Some("Projects you create appear on this page.".to_string()),
        }
    }
}
```

## Icono y variante de carga

El slot de icono sustituye el glifo de paquete de 48px predeterminado; en Vue es un componente de icono o cualquier nodo renderizable pasado por el slot, en Rust es la prop de elemento `icon`. Con `loading` el panel descarta el glifo, el texto y la acción por completo y muestra solo un indicador centrado, convertido en una región `status` que está ocupada: la forma que un host usa mientras vuelve a obtener la misma lista.

```hikari tsx
import { HkEmptyState, HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkEmptyState
      title="No connections"
      description="Connect a workspace to start syncing."
      v-slots={{ icon: () => <HkIcon name="Upload" size={48} /> }}
    />
    <HkEmptyState loading />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        EmptyState {
            title: Some("No connections".to_string()),
            description: Some("Connect a workspace to start syncing.".to_string()),
            icon: Some(rsx! { Icon { icon: MdiIcon::Upload, size: 48 } }),
        }
        EmptyState { loading: true }
    }
}
```

## Accesibilidad

- La variante de carga es una región `status` con `aria-busy="true"` y una línea de texto solo para lectores de pantalla («Loading»), porque una región viva sin texto no anuncia nada cuando aparece el indicador.
- Toda otra variante es contenido simple: el título es un párrafo, no un título, así que dé al panel un título propio en la página circundante si debe aparecer en el esquema de esa página.
- El slot de acción es contenido enfocable corriente; mantenga ahí exactamente una acción primaria para que el panel se lea como un único paso siguiente.
- El glifo predeterminado es decorativo y no lleva etiqueta: cuando la ausencia necesite explicarse, dígalo en `title` / `description` y no en el icono.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |
| `description` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `fit` | `String as PropType<HkEmptyStateFit>` | `"page"` | — |
| `boxed` | `Boolean` | `false` | — |

### Rust

**Propiedades** — `EmptyState`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | Heading text; absent (or empty) omits `p.hk-empty-title` — Vue's default is `undefined` and its template tests truthiness. |
| `description` | `Option<String>` | `None` | Supporting copy; same truthiness rule as `title`. |
| `icon` | `Option<Element>` | `None` | Icon slot content (wins over nothing else — see the header delta: Vue's `props.icon` component and its `icon` slot collapse into this one field). |
| `loading` | `bool` | `false` | Loading variant: only the centered spinner plus the screen-reader text. |
| `fit` | `EmptyStateFit` | `EmptyStateFit::Page` | `page` (default) or `fill`. |
| `boxed` | `bool` | `false` | Draw the component's own surface (Vue default false — most hosts bring their own surface). |
| `action` | `Option<Element>` | `None` | Action slot content, rendered inside `div.hk-empty-action` (non-loading only, even when empty). |

<!-- api:end -->

## Componentes relacionados

- [HkSkeleton](./skeleton.md) — formas de marcador de posición para una región que aún carga.
- [HkSpinner](./spinner.md) — el indicador de ocupado sobre el que se construye la variante de carga.
- [HkAddTile](./add-tile.md) — un recurso de «añadir» dentro del contenido para listas.
- [HkLoadingVeil](./loading-veil.md) — la superposición de bloqueo para una espera de toda la superficie.
- [Button](./button.md) — el ocupante habitual del slot de acción.
- [HkAlert](./alert.md) — la franja de mensaje para una condición en lugar de una ausencia.
