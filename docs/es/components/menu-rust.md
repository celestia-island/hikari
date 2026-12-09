---
title: Menú (Rust)
icon: square-menu
component:
  layer: layer2
  group: menus-tabs
  order: 40
  rust: Menu
  rust_parts: [MenuItem, SubMenu]
---

# Menu (Rust)

`Menu` es el contenedor de menú más antiguo del crate de Rust: un `<ul role="menu">` cuya lista de clases viene de la paleta (`hk-menu`, más los marcadores inline / mode / compact / popover) y cuyos hijos son filas. `MenuItem` es una fila y `SubMenu` es un grupo de filas plegable. Esta página documenta un **componente nativo del crate de Rust (el original anterior al espejo)**: mantiene compilando las páginas de Rust existentes; las superficies nuevas deberían usar el menú de Vue, [HkMenu](./menu.md).

`MenuItem` y `SubMenu` no tienen páginas propias; se documentan aquí con el contenedor que les da contexto.

- El nombre compartido es la trampa. [HkMenu](./menu.md) es un menú en cascada solo de Vue construido sobre la superficie desplegable; este `Menu` es una lista en línea de Rust con sus propios componentes de fila, y **nada de Vue lo espeja**.
- Recurra a él mientras migra una página de Rust que ya renderiza esta forma: una lista estática, siempre visible, de acciones o enlaces. Para un menú que se abre desde un disparador, use el [HkMenu](./menu.md) de Vue; para un contenedor de menú sin filas propias, el [MenuPanel](./menu-panel.md) actual.
- El subestado que necesita un menú vivo —qué fila está activa, qué grupo está abierto— está cerrado sobre sí dentro de estos componentes; el host no puede ver nada de ello. Lea la tercera sección antes de depender de la selección.

## Importación

```rust
use hikari_components::*;          // Menu, MenuItem, SubMenu, MenuMode, MenuItemHeight
use hikari_components::prelude::*; // MenuProps, MenuItemProps, SubMenuProps, rsx!, VNode, Icon, MdiIcon
```

Cada uno es una función simple que toma su estructura de props: `Menu(MenuProps { … })`, `MenuItem(MenuItemProps { … })`, `SubMenu(SubMenuProps { … })`. Las tres estructuras de props están en el prelude; `MenuMode` y `MenuItemHeight` no. Todo campo tiene un valor predeterminado salvo `MenuItem::height` y `SubMenu::height`: esos dos no declaran `#[default]`, así que un bloque `rsx!` para una fila tiene que nombrar una altura (`MenuItemHeight::Default` o una de las dos variantes de densidad).

`Menu` y `SubMenu` toman ambos un elemento `children`. Escríbalo **desnudo** (`children: rsx! { … }`) en `Menu` y en `SubMenu`; `Some(…)` alrededor de cualquiera de los dos es un error de tipo.

## El contenedor, modos y densidad

`Menu` construye una lista de clases en su `<ul>`: `hk-menu`, `hk-menu-inline` cuando `inline`, la clase de modo (`hk-menu-vertical` por defecto, `hk-menu-horizontal` con `MenuMode::Horizontal`), `hk-menu-compact` cuando `compact`, `hk-menu-popover` cuando `in_popover`, y después `class`. El `<ul>` lleva `role="menu"` y renderiza `children` tal cual: el contenedor no añade filas, ni divisores, ni encabezados propios.

`default_active` siembra una señal que ninguna fila lee, `mode` y `compact` son los dos interruptores de presentación, y `glow` / `in_popover` solo viajan por un contexto que `MenuItem` lee (véase abajo). `on_select` se declara y nunca se llama: ninguna fila le informa de una selección.

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        Menu {
            default_active: "inbox".to_string(),
            inline: true,
            children: rsx! {
                MenuItem {
                    item_key: "inbox".to_string(),
                    icon: Some(rsx! { Icon { icon: MdiIcon::Mail, size: 16 } }),
                    children: rsx! { span { "Inbox" } },
                }
                MenuItem {
                    item_key: "starred".to_string(),
                    icon: Some(rsx! { Icon { icon: MdiIcon::Star, size: 16 } }),
                    children: rsx! { span { "Starred" } },
                }
                MenuItem {
                    item_key: "snoozed".to_string(),
                    disabled: true,
                    children: rsx! { span { "Snoozed" } },
                }
            },
            glow: true,
        }
        Menu {
            mode: MenuMode::Horizontal,
            compact: true,
            children: rsx! {
                MenuItem { item_key: "file".to_string(), children: rsx! { span { "File" } } }
                MenuItem { item_key: "edit".to_string(), children: rsx! { span { "Edit" } } }
            },
            in_popover: true,
        }
    }
}
```

## Filas: `MenuItem` y `SubMenu`

`MenuItem` renderiza `li.hk-menu-item[role="menuitem"]` con `data-key` = `item_key`, la marca de deshabilitado como el atributo (no estándar) `aria_disabled` = `"true"` / `"false"`, un manejador de clic, y dentro un `div.hk-menu-item-inner` que contiene un `span.hk-menu-item-icon` opcional alrededor de `icon` y un `span.hk-menu-item-content` alrededor de `children`. `class` se añade a las clases propias de la fila y `height` añade una de `hk-menu-height-default` / `-compact` / `-extra-compact`.

El clic de una fila corre solo cuando no está deshabilitada: llama a `onclick` con el evento de ratón, y después —si la fila está dentro de un `Menu` con `request_close`— llama a esa devolución de llamada de cierre. Esa es la única pieza de comportamiento a nivel de menú en la que participa una fila, y existe para el caso de popover: una fila pulsada dentro de un popup cierra el popup.

`SubMenu` renderiza `li.hk-menu-submenu[role="none"]` con `data-key`, una banda de título y un `<ul role="menu">` anidado. La banda de título es un `div` (no un botón) que lleva la clase de altura, el mismo atributo `aria_disabled`, el icono opcional, un `span` con `title` y un glifo `Arrow` que apunta hacia abajo cuando está abierto y a la derecha cuando está cerrado. Una pulsación en el título alterna una señal sembrada desde `default_expanded` salvo que el grupo esté deshabilitado. La visibilidad de la lista anidada se escribe en línea: `display: block` / `none`, `opacity` 1 / 0, `translateX(0)` / `translateX(-8px)`, más un `padding-left: 1em` fijo; y su `aria-hidden` sigue al estado abierto.

`item_key` y `level` se llevan pero no se leen para la disposición: el anidamiento son los `children` del host, no `level`.

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:280px",
        Menu {
            children: rsx! {
                MenuItem {
                    item_key: "profile".to_string(),
                    height: MenuItemHeight::Default,
                    children: rsx! { span { "Profile" } },
                }
                MenuItem {
                    item_key: "api".to_string(),
                    height: MenuItemHeight::Compact,
                    children: rsx! { span { "API keys" } },
                }
                SubMenu {
                    item_key: "more".to_string(),
                    title: "More".to_string(),
                    children: rsx! {
                        MenuItem { item_key: "archive".to_string(), children: rsx! { span { "Archive" } } }
                        MenuItem { item_key: "trash".to_string(), children: rsx! { span { "Trash" } } }
                    },
                }
            },
        }
        Menu {
            compact: true,
            children: rsx! {
                MenuItem {
                    item_key: "dense".to_string(),
                    height: MenuItemHeight::ExtraCompact,
                    children: rsx! { span { "Extra compact row" } },
                }
            },
        }
    }
}
```

`default_expanded` vale `false` por defecto, así que los dos grupos de arriba renderizan sus listas anidadas cerradas; defínalo en `true` (como hace el primer grupo del siguiente ejemplo) para ver las filas. Volver a cerrar es la pulsación del usuario, que una instantánea nunca realiza.

## Estado que el host no puede alcanzar

Tres piezas de estado viven dentro de estos componentes y no se exponen:

- **los grupos abiertos.** `SubMenu` posee su propia señal; una pulsación la alterna y nada informa del nuevo valor. Un host no puede leer si un grupo está abierto, no puede abrirlo desde fuera, ni puede persistir la elección.
- **la selección.** `Menu::default_active` siembra una señal que ninguna fila lee, y `MenuItem` no tiene prop `active` ni clase activa: ninguna fila puede parecer seleccionada. `on_select` nunca se llama, así que el host tiene que poseer su propia noción de «fila actual» y pintarla en `class` o en los `children` de la fila.
- **el brillo.** `MenuItem::glow` y `Menu::glow` / `Menu::in_popover` deciden si la fila va envuelta en un cromo `Glow`: `should_glow` es la marca propia de la fila O (el menú está en un popover Y el brillo del menú está activado). El título de `SubMenu` pasa siempre por el envoltorio de brillo, y su envoltorio además suelta la marca `block` que fija el de `MenuItem`, así que los dos envoltorios no son del todo la misma forma.

`request_close` es un `Callback<()>` en el menú que todo `MenuItem` habilitado llama tras su propio manejador; `SubMenu` no lo lee ni lo pasa hacia abajo, así que una fila dentro de un grupo no cierra el menú.

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:280px",
        Menu {
            children: rsx! {
                SubMenu {
                    item_key: "open".to_string(),
                    title: "Open by default".to_string(),
                    default_expanded: true,
                    children: rsx! {
                        MenuItem { item_key: "child".to_string(), children: rsx! { span { "A nested row" } } }
                    },
                }
                SubMenu {
                    item_key: "shut".to_string(),
                    title: "Shut by default".to_string(),
                    default_expanded: false,
                    children: rsx! {
                        MenuItem { item_key: "hidden".to_string(), children: rsx! { span { "Hidden until pressed" } } }
                    },
                }
            },
        }
        Menu {
            in_popover: true,
            glow: true,
            request_close: Some(Callback::new(|_unit: ()| {})),
            children: rsx! {
                MenuItem {
                    item_key: "logout".to_string(),
                    glow: true,
                    children: rsx! { span { "Log out" } },
                }
            },
        }
    }
}
```

Los dos grupos difieren solo en `default_expanded`: el primero renderiza su lista anidada con `display: block`, el segundo con `display: none` y `aria-hidden="true"`. Esa marca es toda la diferencia: no hay animación ni medición.

<!-- api:start -->
## API

### Rust

**Propiedades** — `Menu`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `default_active` | `String` | `""` | — |
| `inline` | `bool` | `false` | — |
| `mode` | `MenuMode` | `MenuMode::Vertical` | — |
| `compact` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |
| `on_select` | `Option<EventHandler<String>>` | `None` | — |
| `in_popover` | `bool` | `false` | — |
| `glow` | `bool` | `false` | — |
| `request_close` | `Option<Callback<()>>` | `None` | — |


**Propiedades** — `MenuItem`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `item_key` | `String` | `"".to_string()` | — |
| `disabled` | `bool` | `false` | — |
| `icon` | `Option<Element>` | `None` | — |
| `children` | `Element` | `VNode::empty()` | — |
| `class` | `String` | `"".to_string()` | — |
| `level` | `u32` | `0` | — |
| `height` | `MenuItemHeight` | `MenuItemHeight::Default` | — |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `glow` | `bool` | `false` | — |


**Propiedades** — `SubMenu`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `item_key` | `String` | `""` | — |
| `title` | `String` | `""` | — |
| `icon` | `Option<Element>` | `None` | — |
| `disabled` | `bool` | `false` | — |
| `default_expanded` | `bool` | `false` | — |
| `level` | `u32` | `0` | — |
| `height` | `MenuItemHeight` | `MenuItemHeight::Default` | — |
| `children` | `Element` | `(empty)` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accesibilidad

- El contenedor es un `ul[role="menu"]` real, cada `MenuItem` es un `li[role="menuitem"]`, y un `SubMenu` es un `li[role="none"]` que envuelve una banda de título y un `ul[role="menu"]` anidado. Los roles están, pero nada implementa el comportamiento que prometen: ni navegación con teclas de flecha, ni `tabindex` móvil, ni `aria-activedescendant`, ni gestión de foco, ni manejo de la tecla Menú. Un usuario de teclado solo alcanza las filas si el host las hace enfocables.
- El título de `SubMenu` es un `div`, no un botón: no tiene rol, ni `tabindex`, ni activación por teclado, así que un grupo solo puede abrirse con el puntero. Su estado abierto tampoco se anuncia: la lista anidada lleva `aria-hidden`, pero el título no lleva `aria-expanded` ni controla un destino `aria-controls`.
- La marca de deshabilitado llega al DOM como el atributo **`aria_disabled`** —con guion bajo, porque así lo escribe el render—, así que la tecnología de asistencia no ve `aria-disabled` en absoluto; el manejador de clic de la fila sí comprueba la marca, pero el elemento sigue siendo enfocable y nada del DOM dice el estado a un lector de pantalla, así que una fila deshabilitada queda atenuada visualmente y por lo demás en silencio.
- El glifo de flecha dentro de un título de `SubMenu` es un SVG en línea sin `aria-hidden`, así que un lector de pantalla puede pararse en él y no anunciar nada.
- El envoltorio de brillo inserta un `div` entre el `li` y su contenido cuando una fila brilla; eso es solo presentación, pero es un elemento más a tener en cuenta cuando el host estiliza filas con selectores de tipo `:first-child`.

## Componentes relacionados

- [HkMenu](./menu.md) — el menú actual, del lado de Vue: un popup en cascada o una variante de barra lateral en línea, y no un espejo de este componente.
- [MenuPanel](./menu-panel.md) — el contenedor de menú de hoy en ambos lenguajes, cuando la lista es un panel simple de filas siempre abierto.
- [MenuActionItem](./menu-action-item.md) — la gramática de fila actual para una acción de menú, con la celda de icono y los estados que esta superficie echa en falta.
- [NavItem](./nav-item.md) — una fila de navegación que elige su elemento según lo que la fila es, si la lista son rutas en lugar de acciones.
