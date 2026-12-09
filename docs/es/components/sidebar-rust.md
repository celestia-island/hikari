---
title: Barra lateral (Rust)
icon: panel-left-dashed
component:
  layer: layer2
  group: navigation
  order: 130
  rust: Sidebar
  rust_parts: [SidebarSection, SidebarItem, SidebarLeaf]
---

# Sidebar (Rust)

`Sidebar` es un componente nativo del crate de Rust (el original anterior al espejo): el árbol de navegación multinivel del crate de Rust —un `<nav aria-label="Sidebar navigation">` cuyos hijos son `SidebarSection`s, `SidebarItem`s y `SidebarLeaf`s, cada nivel plegando sus propios hijos—. Mantiene compilando las páginas de Rust existentes; el código nuevo debería preferir el panel de Vue, [HkSidebar](./sidebar.md).

Los tres componentes de fila no tienen páginas propias, así que esta página los documenta con el contenedor que les aporta su contexto de selección.

- Los dos **no** son espejos el uno del otro, a pesar del nombre compartido. `HkSidebar` es un panel solo de Vue: un `<aside>` con slots `header` / `footer`, un raíl de iconos plegable con un vistazo al hover, y no renderiza ninguna fila: un host pone un menú dentro. Este `Sidebar` es un `<nav>` de Rust que trae su propio árbol de secciones, elementos y hojas. El mismo nombre en los dos lenguajes significa dos componentes distintos.
- Recurra a él mientras migra una página de Rust que ya renderiza esta forma; en una superficie nueva use [HkSidebar](./sidebar.md), que posee el marco y deja la navegación al menú que envuelve.
- Un rastro de ruta en lugar de un árbol es [Breadcrumb (Rust)](./breadcrumb-rust.md); un raíl dentro de la página sobre el mismo documento es `Anchor`.

## Importación

```rust
use hikari_components::*;          // Sidebar, SidebarItem, SidebarLeaf, SidebarSection
use hikari_components::prelude::*; // SidebarProps, SidebarSectionProps, SidebarItemProps, SidebarLeafProps, rsx!, VNode
```

Cada uno es una función simple que toma su estructura de props: `Sidebar(SidebarProps { … })`, `SidebarSection(SidebarSectionProps { … })`, y así para los otros dos. Las cuatro estructuras de props están en el prelude, y todo campo de las cuatro tiene un valor predeterminado: una fila sin `id` y sin título es legal y se renderiza vacía. Lo único que hay que escribir deliberadamente es un slot anidado: en `SidebarSection` y `SidebarLeaf` el campo `children` se escribe desnudo (`children: rsx! { … }`), mientras en `SidebarItem` es el slot `items: Option<Element>` escrito como `Some(rsx! { … })`; el slot `content` de `SidebarItem` es igualmente `Some(…)`.

## El contenedor y el contexto de selección

`Sidebar` renderiza un `<nav class="hk-sidebar">` con `role="navigation"` y el `aria-label="Sidebar navigation"` codificado, añade `class`, y —la parte que hace funcionar las filas— aporta un `SidebarContext` a todo lo que hay debajo: el `active_id` actual y una devolución de llamada `on_select`. Un `SidebarLeaf` lee ese contexto, compara su propio `id` con `active_id`, se marca `data-active="true"` cuando coinciden, y en un clic llama a `on_select` con su `id`.

Así que la forma es `Sidebar { active_id, on_select, … filas … }` y el host posee el estado: pulsar una hoja informa del id, y el host devuelve el nuevo `active_id`. Al no ser un elemento de contexto, un `SidebarItem` nunca informa de una pulsación.

La hoja da al panel `width: 100%` y `height: 100%`, así que llena cualquier caja que le dé el host; sin un padre dimensionado colapsa a su contenido en un flujo de documento.

```hikari rust
rsx! {
    div { style: "width:220px;text-align:left",
        Sidebar {
            active_id: "overview".to_string(),
            children: rsx! {
                SidebarLeaf { id: "overview".to_string(), children: rsx! { span { "Overview" } } }
                SidebarLeaf { id: "members".to_string(), children: rsx! { span { "Members" } } }
            },
        }
    }
}
```

## Secciones, elementos y hojas

`SidebarSection` es el grupo de nivel superior: una cabecera pulsable (`div.hk-sidebar-section-header`, que lleva el título, un `secondary_title` opcional y un cheurón) que alterna un atributo `data-expanded` en el contenedor de hijos, cuyo `aria-hidden` sigue al mismo estado. `default_expanded` es el valor inicial y también el valor que muestra una instantánea; `class` se añade tras la propia de la sección y es el único gancho de estilización de la sección.

`SidebarItem` es el nivel intermedio: una cabecera siempre visible, un elemento `content` opcional (un `a` del host, una insignia, cualquier cosa que la fila deba mostrar en lugar de la etiqueta) y un elemento `items` opcional: las filas anidadas. Solo un elemento que tiene `items` obtiene un cheurón, y solo entonces la cabecera alterna: un elemento sin hijos es pulsable pero inerte.

`SidebarLeaf` es la fila terminal: un `div` con `role="button"`, `tabindex="0"`, `data-id`, `data-active` y sus hijos (más un `secondary_label` opcional). Es la fila que informa de la selección.

El anidamiento es arbitrario: cada nivel adicional `.hk-sidebar-item-children` añade 0.5rem de sangría al relleno de la cabecera, hasta la regla del cuarto nivel.

```hikari rust
rsx! {
    div { style: "width:220px;text-align:left",
        Sidebar {
            active_id: "members".to_string(),
            children: rsx! {
                SidebarSection {
                    id: "workspace".to_string(),
                    title: "Workspace".to_string(),
                    secondary_title: Some("3".to_string()),
                    default_expanded: true,
                    children: rsx! {
                        SidebarItem {
                            id: "people".to_string(),
                            label: "People".to_string(),
                            default_expanded: true,
                            items: Some(rsx! {
                                SidebarLeaf { id: "members".to_string(), children: rsx! { span { "Members" } } }
                                SidebarLeaf { id: "invites".to_string(), children: rsx! { span { "Invites" } } }
                            }),
                        }
                        SidebarLeaf {
                            id: "settings".to_string(),
                            secondary_label: Some("admin".to_string()),
                            children: rsx! { span { "Settings" } },
                        }
                    },
                }
            },
        }
    }
}
```

## Contenido del host dentro de una fila, y clases del host

El slot `content` de `SidebarItem` sustituye del todo el marcado de la etiqueta; la hoja hace que un `a` descendiente llene toda la fila de cabecera posicionándolo contra el relleno de la fila, así que un enlace del host obtiene un área de impacto a todo el ancho. `SidebarLeaf` no tiene slot de contenido (sus hijos son el cuerpo de la fila), así que un enlace allí es el `<a>` propio del host dentro de los hijos, y es el ancla, no el `div`, donde aterriza el puntero.

Los cuatro componentes toman `class`; en una fila se añade tras las clases propias de la fila, que es el único gancho de estilización que tiene la familia: no hay ninguna prop `style` en ella.

`on_select` es un `Callback<String>`: el ejemplo le da uno que escribe el id en una señal del host, que es el cableado que usa una página viva. Una instantánea nunca lo ejecuta: las marcas del ejemplo vienen solo de `active_id`.

```hikari rust
let on_select_sink = use_signal(String::new);
rsx! {
    div { style: "width:220px;text-align:left",
        Sidebar {
            active_id: "reports".to_string(),
            on_select: Some(Callback::new(move |id: String| {
                on_select_sink.set(id);
            })),
            children: rsx! {
                SidebarSection {
                    id: "library".to_string(),
                    title: "Library".to_string(),
                    class: "host-section".to_string(),
                    default_expanded: true,
                    children: rsx! {
                        SidebarItem {
                            id: "files".to_string(),
                            label: "Files".to_string(),
                            content: Some(rsx! { a { href: "/files", "Files" } }),
                        }
                        SidebarLeaf { id: "reports".to_string(), class: "host-leaf".to_string(), children: rsx! { span { "Reports" } } }
                        SidebarLeaf { id: "archive".to_string(), children: rsx! { span { "Archive" } } }
                    },
                }
            },
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propiedades** — `Sidebar`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `active_id` | `String` | `"".to_string()` | — |
| `on_select` | `Option<Callback<String>>` | `None` | Called with the clicked leaf's `id`. |
| `class` | `String` | `"".to_string()` | — |
| `children` | `Element` | `VNode::empty()` | — |


**Propiedades** — `SidebarSection`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `id` | `String` | `"".to_string()` | — |
| `title` | `String` | `"".to_string()` | — |
| `secondary_title` | `Option<String>` | `None` | — |
| `default_expanded` | `bool` | `false` | — |
| `class` | `String` | `"".to_string()` | — |
| `children` | `Element` | `VNode::empty()` | — |


**Propiedades** — `SidebarItem`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `id` | `String` | `"".to_string()` | — |
| `label` | `String` | `"".to_string()` | — |
| `secondary_label` | `Option<String>` | `None` | — |
| `default_expanded` | `bool` | `false` | — |
| `class` | `String` | `"".to_string()` | — |
| `content` | `Option<Element>` | `None` | — |
| `items` | `Option<Element>` | `None` | — |


**Propiedades** — `SidebarLeaf`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `id` | `String` | `"".to_string()` | — |
| `secondary_label` | `Option<String>` | `None` | — |
| `class` | `String` | `"".to_string()` | — |
| `children` | `Element` | `VNode::empty()` | — |

<!-- api:end -->

## Accesibilidad

- El contenedor es un `<nav>` real con un `aria-label`, y el resumen que anuncia la región es el «Sidebar navigation» codificado: toda instancia de una página tiene el mismo nombre, y un host no puede renombrarla.
- Solo una hoja está en el orden de tabulación (`role="button"`, `tabindex="0"`); las secciones y los elementos son `div`s simples con un `onclick`, así que el plegado es solo de puntero. Tampoco hay manejo de teclas en una hoja: Enter y Espacio no hacen nada, porque nada convierte la pulsación de tecla en un clic.
- Una hoja se anuncia como botón con el texto de la fila como nombre, pero nada dice qué fila es la actual: `data-active` es un atributo que la hoja lee para el tinte, y no se escribe ningún `aria-current` ni `aria-pressed`.
- Los hijos de una sección colapsada son `display: none` más `aria-hidden="true"`, así que salen de la lectura y del orden de tabulación a la vez: coherente, pero la cabecera misma sigue sin exponer ningún estado expandido a un lector de pantalla (`aria-expanded` se define en el `div` de cabecera, que no tiene rol de botón que lo transporte).
- Los cheurones son SVG decorativos del conjunto de iconos sin `aria-hidden`; no añaden ningún nombre a ninguna fila.
- El panel de Vue [HkSidebar](./sidebar.md) resuelve el marco (un `<aside>` con slots de cabecera y pie, un raíl, un cajón móvil); sus filas de navegación vienen del menú que el host monta dentro.

## Componentes relacionados

- [HkSidebar](./sidebar.md) — el panel de Vue del mismo nombre; el marco para superficies nuevas, y no un espejo de este componente.
- [Breadcrumb (Rust)](./breadcrumb-rust.md) — el rastro de ruta de Rust, cuando la ubicación es una ruta en lugar de un árbol.
- `Anchor` — el raíl dentro de la página sobre un documento.
- [Layout](./layout.md) — el marco de página heredado cuyo `Aside` es la columna en la que suele ir este panel.
