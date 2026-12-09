---
title: Cabecera de página
icon: heading-1
component:
  layer: layer3
  group: page-scaffold
  order: 410
  vue: HkPageHeader
  rust: PageHeader
---

# PageHeader Cabecera de página

`HkPageHeader` es la cabecera de shell dentro de página compartida para páginas de administración y de backend: un `h1` grande con icono opcional, subtítulo, elemento inicial y extra de título a la izquierda, y una fila de herramientas alineada a la derecha en el slot `actions`. **Las páginas poseen sus acciones**: la barra de aplicación superior solo lleva identidad y navegación, y esta banda lleva las herramientas propias de la página.

- Recurra a ella en la parte superior de cada subpágina de administración para que la anatomía siga siendo la misma en toda la consola: un encabezado, un subtítulo opcional, un conjunto de herramientas.
- La variante `dense` es la forma compacta para páginas que ya tienen mucho cromo sobre el contenido.
- Una página de listado que ya compone una cabecera es [AdminTablePage](./admin-table-page.md); la barra de título de un diálogo es del propio diálogo.

## Importación

```tsx
import { HkPageHeader } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PageHeader
use hikari_components::prelude::*; // PageHeaderProps, rsx!, VNode
```

La forma en Rust es una función simple, `PageHeader(PageHeaderProps { … })`. `title` es una prop obligatoria en Vue y una `String` simple (valor por defecto `""`) en Rust, porque la macro de props hace total todo campo; dentro de `rsx!` toda otra prop puede omitirse.

## Título, icono, subtítulo y la variante `dense`

El encabezado es un `h1.hk-page-header-title` real que lleva el texto del título en `span.hk-page-header-title-text`, con dos decoraciones opcionales alrededor: `icon` (un componente en Vue, un nodo ya construido en Rust) va a parar a `span.hk-page-header-icon`, una caja desnuda de 1.75rem (deliberadamente sin placa de tono: el color primario del glifo es todo el acento) dentro del que se sienta el glifo, y un slot `lead` viaja **antes** del icono (típicamente un recurso de volver) sin salir del encabezado, para que la semántica de encabezado sobreviva.

`subtitle` es un `p` bajo el encabezado, renderizado solo cuando no está vacío. `dense` añade `hk-page-header-dense` —un título más pequeño con espaciado más apretado— y es la única variante.

```hikari tsx
import { HkPageHeader } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "24px", width: "640px" }}>
    <HkPageHeader title="Members" subtitle="Everyone with access to this workspace" />
    <HkPageHeader title="Members" subtitle="Everyone with access to this workspace" dense />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:640px",
        PageHeader {
            title: "Members".to_string(),
            subtitle: Some("Everyone with access to this workspace".to_string()),
            icon: None,
            dense: false,
            class: String::new(),
            lead: None,
            title_extra: None,
            actions: None,
        }
        PageHeader {
            title: "Members".to_string(),
            subtitle: Some("Everyone with access to this workspace".to_string()),
            icon: None,
            dense: true,
            class: String::new(),
            lead: None,
            title_extra: None,
            actions: None,
        }
    }
}
```

### El único delta de DOM

**[D]** El span del título de Rust lleva `title="{title}"`, así que un título que la hoja recorta (`text-overflow: ellipsis; white-space: nowrap`) sigue siendo alcanzable al pasar por encima. Vue incluye el mismo recorte con **ninguna** información sobre herramientas. Esa información es el único delta de DOM del componente, y es deliberado: la cabecera del espejo lo registra como `[D]`.

## La fila de acciones, el elemento inicial y el extra de título

`actions` es el conjunto de herramientas alineado a la derecha: botones, un disparador de desbordamiento, la lectura de recuento propia de la página. Se renderiza solo cuando el slot lleva contenido, así que un conjunto desactivado con `v-if` no deja ninguna banda vacía. En Vue la comprobación es `slots.actions` (el envoltorio aparece para un slot aportado pero vacío); en Rust un nodo vacío —el `Element` predeterminado, un fragmento vacío o texto en blanco— cuenta como **ausente**, porque un vnode no puede distinguir «slot aportado pero vacío» de «ningún slot».

`titleExtra` se sienta después del texto del título dentro del `h1`: chips en línea, una insignia de estado, un id monoespaciado. `lead` es el control inicial descrito arriba. Ambos son `Option<Element>` en el lado de Rust por la misma razón que `actions`.

```hikari tsx
import { HkPageHeader } from "@celestia-island/hikari";

export default () => (
  <div style={{ width: "720px" }}>
    <HkPageHeader
      title="edge-proxy"
      subtitle="Deployment · edge-eu"
      v-slots={{
        lead: () => <button type="button" aria-label="Back to services">{"<"}</button>,
        titleExtra: () => <span style={{ fontSize: "12px" }}>running</span>,
        actions: () => (
          <div style={{ display: "flex", gap: "8px" }}>
            <button type="button">Logs</button>
            <button type="button">Restart</button>
          </div>
        ),
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:720px",
        PageHeader {
            title: "edge-proxy".to_string(),
            subtitle: Some("Deployment · edge-eu".to_string()),
            icon: None,
            dense: false,
            class: String::new(),
            lead: Some(rsx! { IconButton { icon: Some(MdiIcon::ChevronLeft), aria_label: Some("Back to services".to_string()) } }),
            title_extra: Some(rsx! { span { style: "font-size:12px", "running" } }),
            actions: Some(rsx! {
                div { style: "display:flex;gap:8px",
                    Button { "Logs" }
                    Button { "Restart" }
                }
            }),
        }
    }
}
```

## El nodo de icono y la clase de caída

`icon` es la única prop cuyo tipo difiere de verdad: Vue toma un `Component` y llama a `h()` sobre él, mientras Rust toma un `Element` ya construido y lo suelta en la misma caja `span.hk-page-header-icon`. La caja —su azulejo de 1.75rem, deliberadamente sin placa de tono— pertenece a la hoja, no al glifo, así que las dos formas se ven igual mientras el glifo esté dimensionado razonablemente.

Los dos sistemas de iconos también son distintos: las páginas de Vue usan componentes lucide, las de Rust usan `Icon { icon: MdiIcon::… }`. Elija un glifo con el mismo significado en ambos lados (los pares de esta página usan los equivalentes SVG propios / lucide) en lugar de espejar un nombre que no existe.

`class` en el lado de Rust se añade **al final**, tras la clase base y el modificador dense: Vue fusiona la clase de caída él mismo. Esa es la vía de escape para espaciar una cabecera distinto sin bifurcar la hoja.

```hikari tsx
import { HkPageHeader } from "@celestia-island/hikari";
import { Users } from "lucide-vue-next";

export default () => (
  <div style={{ width: "640px" }}>
    <HkPageHeader
      title="Members"
      subtitle="18 active"
      icon={Users}
      v-slots={{
        actions: () => <button type="button">Invite</button>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:640px",
        PageHeader {
            title: "Members".to_string(),
            subtitle: Some("18 active".to_string()),
            icon: Some(rsx! { Icon { icon: MdiIcon::AccountGroup, size: 16 } }),
            dense: false,
            class: String::new(),
            lead: None,
            title_extra: None,
            actions: Some(rsx! { Button { variant: ButtonVariant::Primary, "Invite" } }),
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
| `title` | `String` | — | ✓ |
| `subtitle` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `dense` | `Boolean` | `false` | — |

### Rust

**Propiedades** — `PageHeader`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `title` | `String` | `""` | The page title (`h1.hk-page-header-title`; Vue: required). |
| `subtitle` | `Option<String>` | `None` | Secondary line under the title (`p.hk-page-header-subtitle`). |
| `icon` | `Option<Element>` | `None` | Leading glyph node rendered inside `span.hk-page-header-icon` (Vue: the `icon` Component prop). |
| `dense` | `bool` | `false` | Compact variant for dense pages (smaller title, tighter spacing). |
| `class` | `String` | `""` | Extra class appended to the root. |
| `lead` | `Option<Element>` | `None` | A back affordance (or any leading control) riding BEFORE the icon inside the `h1` box, keeping the heading semantics intact (Vue: the `lead` slot). |
| `title_extra` | `Option<Element>` | `None` | Inline chips (status badges, mono ids) after the title text (Vue: the `titleExtra` slot). |
| `actions` | `Option<Element>` | `None` | The right-aligned tool row (Vue: the `actions` slot). |

<!-- api:end -->

## Accesibilidad

- El título es un `h1` real, así que toda página que monte esta cabecera tiene exactamente un título de nivel superior: esa es la principal contribución de accesibilidad del componente, y es por lo que `title` es obligatoria en Vue.
- `lead` y `titleExtra` se sientan **dentro** del `h1`, así que un botón de volver colocado en `lead` pasa a formar parte del contenido textual del encabezado. Dé a ese control un `aria-label` (como hace el ejemplo) y mantenga su texto visible fuera del flujo del encabezado.
- El azulejo del icono es decoración: el glifo se renderiza tal cual sin `aria-hidden`, así que un componente de icono que renderice un `svg` sin nombre no añade nada; un componente que renderice texto se anunciaría dentro del encabezado.
- El envoltorio de `actions` solo se renderiza cuando el slot tiene contenido, así que una fila de herramientas vacía nunca crea una región sin etiqueta ni una parada de tabulación perdida.
- `subtitle` es un `p`, no un segundo encabezado: una página que necesite un `h2` bajo el título lo escribe en el cuerpo.

## Componentes relacionados

- [AdminTablePage](./admin-table-page.md) — la página de listado que compone esta cabecera, su lectura de recuento y los tres estados de cuerpo en una sola unidad.
