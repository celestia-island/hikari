---
title: Barra lateral de navegación
icon: panel-left
component:
  layer: layer2
  group: navigation
  order: 30
  vue: HkNavSidebar
  rust: NavSidebar
---

# NavSidebar Barra lateral de navegación

`HkNavSidebar` es la banda de navegación ya hecha: dele una entrada por ruta de la aplicación y renderiza una fila por cada una, marca la fila cuya ruta es igual a la actual, e informa de una pulsación como evento de navegación con la ruta de destino. Es el camino más corto de un array de rutas a una barra lateral operativa: las filas son [NavItem](./nav-item.md)s, así que la banda hereda la gramática de esa fila, y el panel que la rodea es [Sidebar](./sidebar.md).

- Cuando la navegación sea suya —grupos, cabeceras, un pie, un riel de iconos que colapsa— construya las filas directamente con [NavItem](./nav-item.md) dentro de [Sidebar](./sidebar.md); este componente renderiza siempre una lista plana.
- Las rutas de la banda se comparan como cadenas simples, así que encaja con un host que posee su enrutamiento. Una ruta de ancestros por encima de la página es tarea de [Breadcrumb](./breadcrumb.md).
- Dos de sus props no hacen lo que sus nombres sugieren: `collapsed` no cambia nada en Vue, y la forma de Rust renderiza la banda sin el panel. Ambas se documentan abajo en lugar de dejarlas para que las descubra usted.

## Importación

```tsx
import { HkNavSidebar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // NavSidebar, NavSidebarItem
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

La forma en Rust es una función simple, `NavSidebar(NavSidebarProps { … })`; la prop `navItems` de Vue es `items` allí. Dentro de `rsx!` toda prop puede omitirse, y una lista omitida renderiza una banda vacía.

## Elementos, la ruta activa y las insignias

Cada entrada es `{ key, icon, label, route, disabled?, badge? }`. `icon` es un *nombre*, una de las veinte claves de la tabla de iconos propia del componente (`chart`, `plug`, `bot`, `cpu`, `zap`, `folder`, `radio`, `monitor`, `box`, `link`, `key`, `shield`, `bar`, `gauge`, `mic`, `settings`, `panels`, `bell`, `share`, `manifest`), no el nombre de un componente de glifo; una clave fuera de la tabla no dibuja icono pero mantiene la celda de icono vacía, así que las etiquetas siguen alineadas.

`currentRoute` se compara con la `route` de cada entrada con igualdad exacta de cadenas: sin coincidencia por prefijo, sin normalización de barra final, así que `/dashboard/` y `/dashboard` son rutas distintas. Una pulsación emite `navigate` con la ruta de la entrada pulsada: la banda nunca cambia ella misma la fila activa, así que el host decide si la ruta surte efecto.

`badge` renderiza una pequeña píldora tras la etiqueta, con el nombre accesible «‹badge› pending» («3 pending»). Se omite cuando la cadena de insignia está vacía. En Vue ese texto de etiqueta está codificado en inglés; la forma de Rust renderiza el mismo texto a través del bundle de traducciones (`components.hk.navSidebar.badgePending`, `"{badge} pending"`), así que allí un host puede traducirlo.

```hikari tsx
import { HkNavSidebar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const items = [
  { key: "overview", icon: "chart", label: "Overview", route: "/dashboard", badge: "3" },
  { key: "connections", icon: "plug", label: "Connections", route: "/connections" },
  { key: "keys", icon: "key", label: "API keys", route: "/keys" },
  { key: "billing", icon: "gauge", label: "Billing", route: "/billing", disabled: true },
  { key: "mystery", icon: "nope", label: "Unknown icon key", route: "/mystery" },
];
const frame: CSSProperties = { width: "224px" };

export default () => (
  <div style={frame}>
    <HkNavSidebar navItems={items} currentRoute="/dashboard" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:224px",
        NavSidebar {
            items: vec![
                NavSidebarItem { key: "overview".to_string(), icon: "chart".to_string(), label: "Overview".to_string(), route: "/dashboard".to_string(), badge: Some("3".to_string()), ..Default::default() },
                NavSidebarItem { key: "connections".to_string(), icon: "plug".to_string(), label: "Connections".to_string(), route: "/connections".to_string(), ..Default::default() },
                NavSidebarItem { key: "keys".to_string(), icon: "key".to_string(), label: "API keys".to_string(), route: "/keys".to_string(), ..Default::default() },
                NavSidebarItem { key: "billing".to_string(), icon: "gauge".to_string(), label: "Billing".to_string(), route: "/billing".to_string(), disabled: true, ..Default::default() },
                NavSidebarItem { key: "mystery".to_string(), icon: "nope".to_string(), label: "Unknown icon key".to_string(), route: "/mystery".to_string(), ..Default::default() },
            ],
            current_route: "/dashboard".to_string(),
        }
    }
}
```

## El panel, y por qué `collapsed` no hace nada

En Vue la banda se monta dentro de `<HSidebar width="224px">`: el cromo del panel, el cuerpo desplazable y el borde son de [Sidebar](./sidebar.md), y este componente solo aporta el `<nav>` y sus filas. Ese ancho es un literal del componente, así que la banda siempre mide 224px de ancho dentro de la columna que el host le dé.

`collapsed` se declara en este componente y luego nunca se pasa al panel: el renderizado de Vue pasa `width` y nada más. La banda se queda por lo tanto a todo el ancho con sus etiquetas visibles diga lo que diga la marca, y la forma de Rust conserva la prop por paridad de superficie y reproduce el mismo renderizado en lugar de inventar una disposición colapsada que la forma de Vue no puede mostrar. Para obtener un riel de iconos, use el propio riel de [Sidebar](./sidebar.md) (sus props `collapsible` / `collapsed`), o construya las filas usted mismo.

La forma de Rust **no** renderiza el panel: el `Sidebar` del crate es un componente nativo del crate de Rust (el original anterior al espejo), así que aún no hay un espejo de `HkSidebar` para componer. `NavSidebar` renderiza exactamente la banda `<nav>` que Vue anida en el panel y deja el panel al host, exportando el ancho que debe usar como `nav_sidebar_panel_width()` (`"224px"`).

```hikari tsx
import { HkNavSidebar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const items = [
  { key: "overview", icon: "chart", label: "Overview", route: "/dashboard" },
  { key: "settings", icon: "settings", label: "Settings", route: "/settings" },
];
const frame: CSSProperties = { display: "grid", gap: "16px", width: "224px" };

export default () => (
  <div style={frame}>
    <HkNavSidebar navItems={items} currentRoute="/dashboard" />
    <HkNavSidebar navItems={items} currentRoute="/dashboard" collapsed />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:224px",
        NavSidebar {
            items: vec![
                NavSidebarItem { key: "overview".to_string(), icon: "chart".to_string(), label: "Overview".to_string(), route: "/dashboard".to_string(), ..Default::default() },
                NavSidebarItem { key: "settings".to_string(), icon: "settings".to_string(), label: "Settings".to_string(), route: "/settings".to_string(), ..Default::default() },
            ],
            current_route: "/dashboard".to_string(),
        }
        NavSidebar {
            items: vec![
                NavSidebarItem { key: "overview".to_string(), icon: "chart".to_string(), label: "Overview".to_string(), route: "/dashboard".to_string(), ..Default::default() },
                NavSidebarItem { key: "settings".to_string(), icon: "settings".to_string(), label: "Settings".to_string(), route: "/settings".to_string(), ..Default::default() },
            ],
            current_route: "/dashboard".to_string(),
            collapsed: true,
        }
    }
}
```

Las dos filas de arriba son idénticas a propósito: `collapsed` es inerte en ambos lados.

## Iconos, y los dos vocabularios

Vue resuelve la clave de icono de cada entrada a un componente lucide, así que la banda pinta lo que lleve ese conjunto. El espejo de Rust resuelve las mismas veinte claves sobre el enum `MdiIcon` deliberadamente pequeño del crate: nueve son contrapartidas exactas (`zap`, `mic`, `settings`, `panels`, `bell`, `box`, `chart`, `bar`, `manifest`) y las otras once son el glifo más cercano que tiene el conjunto mínimo: `plug` es una flecha de dos direcciones, `folder` un libro abierto, `radio` una flecha a la derecha, `monitor` una columna partida, `link` una rama, `key` una etiqueta, `shield` un círculo de verificación, `share` una expansión horizontal, y `cpu` / `bot` un cubo y una burbuja de chat. Una clave desconocida falla en ambos lados y deja vacía la celda de icono. `nav_sidebar_icon(key)` es la asignación pura si un host necesita colocar el mismo glifo en otro sitio.

```hikari tsx
import { HkNavSidebar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const items = [
  { key: "chart", icon: "chart", label: "Overview", route: "/" },
  { key: "plug", icon: "plug", label: "Connections", route: "/connections" },
  { key: "folder", icon: "folder", label: "Exports", route: "/exports" },
  { key: "bell", icon: "bell", label: "Notifications", route: "/notifications" },
];
const frame: CSSProperties = { width: "224px" };

export default () => (
  <div style={frame}>
    <HkNavSidebar navItems={items} currentRoute="/connections" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:224px",
        NavSidebar {
            items: vec![
                NavSidebarItem { key: "chart".to_string(), icon: "chart".to_string(), label: "Overview".to_string(), route: "/".to_string(), ..Default::default() },
                NavSidebarItem { key: "plug".to_string(), icon: "plug".to_string(), label: "Connections".to_string(), route: "/connections".to_string(), ..Default::default() },
                NavSidebarItem { key: "folder".to_string(), icon: "folder".to_string(), label: "Exports".to_string(), route: "/exports".to_string(), ..Default::default() },
                NavSidebarItem { key: "bell".to_string(), icon: "bell".to_string(), label: "Notifications".to_string(), route: "/notifications".to_string(), ..Default::default() },
            ],
            current_route: "/connections".to_string(),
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
| `navItems` | `Array as PropType<NavItem[]>` | — | ✓ |
| `currentRoute` | `String` | — | ✓ |
| `collapsed` | `Boolean` | `false` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `navigate` | — |

### Rust

**Propiedades** — `NavSidebar`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `items` | `Vec<NavSidebarItem>` | `[]` | Vue: `navItems` (required upstream; an empty list renders an empty band). |
| `current_route` | `String` | `""` | Vue: `currentRoute` (required upstream) — the row whose `route` equals it is the active one. |
| `collapsed` | `bool` | `false` | Vue: `collapsed` — see the header delta: declared upstream and never threaded into the panel, so it changes nothing in the render. |
| `on_navigate` | `Option<EventHandler<String>>` | `None` | The `navigate` emit (Vue: `emits: ["navigate"]`, payload `route`). |
| `class` | `String` | `""` | Host class for the band (Vue: attribute fallthrough on `<nav>`). |

<!-- api:end -->

## Accesibilidad

- La banda es un referente `<nav>`. No lleva nombre accesible propio en ninguno de los dos lados, y sus filas son botones en lugar de enlaces, así que «navegar» es una pulsación en un botón que después cambia la página: la tecnología de asistencia no lo anuncia como navegación entre páginas.
- La fila activa se marca visualmente y con `data-active`, pero no con `aria-current`: ese atributo pertenece a la rama `to` de [NavItem](./nav-item.md), que esta banda no usa. La ruta actual es por lo tanto solo un cambio de color y de peso.
- Una entrada `disabled` renderiza un botón deshabilitado de forma nativa, así que el orden de tabulación la salta y se anuncia como deshabilitada. (En las ramas de ancla de [NavItem](./nav-item.md) la misma marca mantiene la fila enfocable.)
- La píldora de insignia no lleva `aria-hidden`; su nombre accesible («3 pending») viene de `aria-label` en la píldora, así que el recuento se lee después de la etiqueta en lugar de como parte de ella.
- La forma de Rust solo aporta el `<nav>` y sus filas: el referente que el host envuelva alrededor, y el desplazamiento y el comportamiento de foco propios del panel, son responsabilidad del host.

## Componentes relacionados

- [NavItem](./nav-item.md) — la fila única con la que se construye esta banda, con su grupo de acordeón y sus formas de ancla.
- [Sidebar](./sidebar.md) — el panel y el riel de iconos en los que se monta la banda de Vue.
- [SidebarRailToggle](./sidebar-rail-toggle.md) — el control circular que colapsa un panel a su riel de iconos.
- [Breadcrumb](./breadcrumb.md) — la ruta sobre la página, para jerarquía en lugar de navegación de aplicación.
- [ModalBreadcrumb](./modal-breadcrumb.md) — la tira de cadena de ventanas, cuando la navegación en cuestión es la pila de superposiciones abiertas.
