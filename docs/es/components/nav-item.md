---
title: NavItem Elemento de navegación
icon: square-chevron-right
component:
  layer: layer2
  group: navigation
  order: 20
  vue: HkNavItem
  rust: NavItem
---

# NavItem Elemento de navegación

`HkNavItem` es una fila de una lista de navegación, y elige su elemento según lo que la fila *es*: un `<button>` para una acción dentro de la página, un `<a>` para un destino, o un grupo de acordeón cuyos hijos son enlaces de fragmento. Las tres ramas comparten una sola gramática de fila (tokens de métrica de la hoja de elementos de menú de la biblioteca), así que una barra lateral hecha con estas filas mantiene una altura, una celda de icono y un lavado de hover únicos, sea lo que sea a lo que enlace cada fila.

- Una fila es un destino o un grupo. La banda que apila filas en una barra lateral de aplicación, fija la ruta activa por usted y emite un evento de navegación es [NavSidebar](./nav-sidebar.md).
- El panel desplazable en el que vive una pila de filas es [Sidebar](./sidebar.md); esta página cubre solo la fila.
- El cheurón final es el cheurón derecho del conjunto de iconos de la biblioteca y rota un cuarto de vuelta cuando se abre un grupo; el control del grupo es la fila misma, no un botón de despliegue aparte.

## Importación

```tsx
import { HkNavItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // NavItem, NavItemChild, NavItemKind
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon, EventHandler, MouseEvent
```

La forma en Rust es una función simple, `NavItem(NavItemProps { … })`. Dentro de `rsx!` toda prop puede omitirse. El espejo renombra la prop de array `children` de Vue a `sub_items` (`children` conserva su significado de slot, el slot predeterminado de Vue) y traslada dos piezas de estado interno de Vue a props, que es el tema de la tercera sección de abajo.

## Qué elemento renderiza una fila

La rama se decide en un orden fijo: una lista de filas hijas no vacía gana sobre `to`, `to` gana sobre `href`, y una fila sin ninguno de ellos es un botón simple. La rama importa más allá del marcado:

- la rama `to` lleva `aria-current="page"` mientras está `active`, la rama `href` no;
- ambas ramas de ancla emiten `click`, y un ancla deshabilitada conserva su forma `href` pero se atenúa y se traga la pulsación (`aria-disabled` más la puerta de la hoja), mientras un botón deshabilitado lleva el atributo nativo `disabled` y por lo tanto el orden de tabulación lo salta;
- la rama de grupo renderiza un `div` envoltorio alrededor de su botón, y los hijos solo existen mientras el grupo está abierto.

Todo `to` / `href` pasa por la lista de permitidos de URL de la biblioteca (`http:`, `https:`, `mailto:`, `tel:`, rutas con raíz `/`, fragmentos `#` y `./` / `../` pasan; cualquier otra cosa pasa a ser el `"#"` inerte). Las filas hijas son la excepción: siempre enlazan a `#<child.id>` en el mismo documento, porque un fragmento no puede llevar esquema.

```hikari tsx
import { HkNavItem } from "@celestia-island/hikari";
import { Cable, LayoutDashboard } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", maxWidth: "240px" };

export default () => (
  <div style={list}>
    <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }}>
      Overview
    </HkNavItem>
    <HkNavItem href="https://example.com/docs">Docs</HkNavItem>
    <HkNavItem disabled v-slots={{ icon: () => <Cable size={16} /> }}>
      Connections
    </HkNavItem>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:4px;max-width:240px",
        NavItem {
            active: true,
            to: Some("/dashboard".to_string()),
            icon_slot: Some(rsx! { Icon { icon: MdiIcon::ViewDashboard, size: 16 } }),
            "Overview"
        }
        NavItem {
            href: Some("https://example.com/docs".to_string()),
            "Docs"
        }
        NavItem {
            disabled: true,
            icon_slot: Some(rsx! { Icon { icon: MdiIcon::SwapHorizontal, size: 16 } }),
            "Connections"
        }
    }
}
```

## Los slots de icono y etiqueta

El contenido de la fila son dos slots, cada uno envuelto en su propio span solo cuando contiene algo: `icon` para el glifo inicial y `default` para la etiqueta. La hoja de estilos posee la celda de icono (16px) y recorta la etiqueta con puntos suspensivos, así que un nombre largo se trunca en lugar de ensanchar la fila.

Una fila hija tiene su propia tercera celda: `badge`, una pequeña píldora empujada al borde en línea. La insignia existe solo en filas hijas (el `NavItemChild` de Vue es el único sitio donde se lee), así que una fila de nivel superior que necesite un recuento lo pone en el slot de etiqueta.

En el espejo de Rust el icono es un `MdiIcon` tipado en lugar de un componente, y `icon_slot: Some(empty_vnode())` mantiene deliberadamente una celda de icono vacía, que es cómo se comporta la prueba de presencia de slot de Vue cuando la función del slot no devuelve nada.

```hikari tsx
import { HkNavItem } from "@celestia-island/hikari";
import { FolderOpen, Layers } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", maxWidth: "240px" };

export default () => (
  <div style={list}>
    <HkNavItem
      children={[
        { id: "alpha", label: "Alpha", active: true, badge: "3" },
        { id: "beta", label: "Beta" },
      ]}
    >
      Environments
    </HkNavItem>
    <HkNavItem v-slots={{ icon: () => <FolderOpen size={16} /> }}>Exports</HkNavItem>
    <HkNavItem v-slots={{ icon: () => <Layers size={16} /> }}>A label long enough to be truncated by the row</HkNavItem>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:4px;max-width:240px",
        NavItem {
            sub_items: vec![
                NavItemChild { id: "alpha".to_string(), label: "Alpha".to_string(), active: true, badge: Some("3".to_string()), ..Default::default() },
                NavItemChild { id: "beta".to_string(), label: "Beta".to_string(), ..Default::default() },
            ],
            "Environments"
        }
        NavItem {
            icon_slot: Some(rsx! { Icon { icon: MdiIcon::BookOpen, size: 16 } }),
            "Exports"
        }
        NavItem {
            icon_slot: Some(rsx! { Icon { icon: MdiIcon::Layers, size: 16 } }),
            "A label long enough to be truncated by the row"
        }
    }
}
```

## El grupo de acordeón, y las dos formas de gobernarlo

En Vue el estado abierto de un grupo de acordeón es privado: el componente guarda un ref `expanded` que empieza cerrado, el botón del grupo lo alterna, y las filas hijas aparecen dentro del grupo. Nada de fuera puede leer el estado, y ningún evento informa de la alternancia: la pulsación del botón nunca llega al emit `click` (corre el manejador propio del grupo en lugar del de la fila). Un host que deba saber si un grupo está abierto no puede por lo tanto obtenerlo de este componente en Vue; vuelve a renderizar el grupo con sus propias claves como fuente de verdad.

El espejo de Rust no puede guardar ese estado dentro del componente (los ganchos del cuerpo de componente del framework tienen alcance de renderizado), así que expone la marca como prop controlada: `expanded` dice si el grupo se renderiza abierto, y una pulsación llama a `on_toggle` con el valor que *tomaría* (`!expanded`). El host guarda la marca y la devuelve. Del mismo límite se siguen dos deltas más del espejo: Vue comprueba la presencia del array de hijos, así que un `[]` vacío sigue renderizando el envoltorio del acordeón, mientras el espejo trata una lista vacía como «sin grupo».

Como el espejo no posee estado, un `NavItem` con `sub_items` y `expanded: false` renderiza la cáscara colapsada y ningún hijo en la instantánea de abajo: el cheurón es la única diferencia visible entre las dos filas hasta que un host cambie la marca.

```hikari tsx
import { HkNavItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", maxWidth: "240px" };

export default () => (
  <div style={list}>
    <HkNavItem
      children={[
        { id: "alpha", label: "Alpha", active: true, badge: "3" },
        { id: "beta", label: "Beta" },
      ]}
    >
      Environments
    </HkNavItem>
    <HkNavItem children={[]}>An empty group still renders the shell</HkNavItem>
  </div>
);
```

```hikari rust
let toggles = EventHandler::new(|_expanded: bool| {});

rsx! {
    div { style: "display:grid;gap:4px;max-width:240px",
        NavItem {
            sub_items: vec![
                NavItemChild { id: "alpha".to_string(), label: "Alpha".to_string(), active: true, badge: Some("3".to_string()), ..Default::default() },
                NavItemChild { id: "beta".to_string(), label: "Beta".to_string(), ..Default::default() },
            ],
            expanded: true,
            on_toggle: Some(toggles.clone()),
            "Environments"
        }
        NavItem {
            sub_items: vec![
                NavItemChild { id: "alpha".to_string(), label: "Alpha".to_string(), active: true, badge: Some("3".to_string()), ..Default::default() },
                NavItemChild { id: "beta".to_string(), label: "Beta".to_string(), ..Default::default() },
            ],
            on_toggle: Some(toggles.clone()),
            "Environments (collapsed)"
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
| `active` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `to` | `String` | `undefined` | — |
| `href` | `String` | `undefined` | — |
| `children` | `Array as PropType<NavItemChild[]>` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**Propiedades** — `NavItem`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `active` | `bool` | `false` | Vue: `active` (the row is the current route). |
| `disabled` | `bool` | `false` | Vue: `disabled`. |
| `to` | `Option<String>` | `None` | Vue: `to` — the route target; renders an anchor that also carries `aria-current="page"` while active. |
| `href` | `Option<String>` | `None` | Vue: `href` — a link target without `aria-current`. |
| `sub_items` | `Vec<NavItemChild>` | `[]` | Vue: the `children` ARRAY prop — the child rows of the accordion branch (see the header delta on the rename). |
| `expanded` | `bool` | `false` | The accordion flag (Vue: the local `expanded` ref); controlled here. |
| `icon_slot` | `Option<Element>` | `None` | The icon slot (Vue: `slots.icon`). |
| `children` | `Element` | `(empty)` | The default slot (Vue: `slots.default`, the row label). |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | The `click` emit (Vue: `emits: { click }`). |
| `on_toggle` | `Option<EventHandler<bool>>` | `None` | The accordion toggle; it fires with the NEW value (Vue's group button flips its own ref instead of emitting). |
| `class` | `String` | `""` | Fallthrough host class (Vue: the `class` attr merge on the branch root). |

<!-- api:end -->

## Accesibilidad

- El elemento sigue al trabajo de la fila, así que la semántica nativa viene gratis: un botón se pulsa con Enter o Espacio, un enlace se sigue con Enter, y el estado deshabilitado llega a la tecnología de asistencia mediante `disabled` (botón) o `aria-disabled` (ancla).
- `active` en una fila `to` añade `aria-current="page"`. El mismo `active` en una fila `href` o en un botón simple solo cambia lo visual: esas ramas no tienen semántica de página actual, así que una fila que marque la ubicación actual debería construirse con `to`.
- El botón del grupo es un `<button type="button">` etiquetado por su slot de etiqueta, y el cheurón se rota mediante una clase en lugar de anunciarse; el botón no lleva `aria-expanded` en ninguna de las formas, así que el estado abierto/cerrado de un grupo de acordeón es hoy solo visual.
- El anillo de foco se dibuja dentro de la caja propia de la fila (`outline-offset: -2px`), lo que lo mantiene visible para las filas hijas que están dentro del bloque de hijos sangrado.
- Un ancla deshabilitada sigue en el orden de tabulación aunque no pueda seguirse; un botón deshabilitado no. Elija la rama a propósito cuando una fila esté no disponible en lugar de inalcanzable.

## Componentes relacionados

- [NavSidebar](./nav-sidebar.md) — la banda ya hecha de estas filas, con coincidencia de ruta y un evento de navegación.
- [Sidebar](./sidebar.md) — el panel desplazable que contiene una pila de filas, con un riel de iconos opcional.
- [Breadcrumb](./breadcrumb.md) — la ruta horizontal, para jerarquía por encima de la página en lugar de navegación dentro de ella.
- [SidebarRailToggle](./sidebar-rail-toggle.md) — el control circular que colapsa un panel de filas a su riel de iconos.
