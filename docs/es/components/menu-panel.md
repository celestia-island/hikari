---
title: MenuPanel Panel de menú
icon: panel-right-open
component:
  layer: layer2
  group: menus-tabs
  order: 50
  vue: HkMenuPanel
  rust: MenuPanel
---

# MenuPanel Panel de menú

`HkMenuPanel` es el contenedor de menú desmontable: un `div` que dispone sus filas en columna y posee la única restricción de disposición que una lista de menú no deja de equivocar. Un cajón de administración anida tres rellenos (cuerpo del cajón, panel lateral, fila de navegación), así que un menú de pie hecho a mano solía necesitar CSS por aplicación para alinear su borde izquierdo con los elementos de navegación de arriba. El panel posee eso en su lugar: rellena con el mismo sangrado en línea que las filas de navegación y sus filas llevan el relleno propio de la fila de navegación, así que las filas de menú caen en el borde del texto de navegación allí donde se coloque el panel.

- La forma de Vue es una cáscara pura: sin dependencia de cajón o popover, sin estado, sin emits. Colóquela en el pie de un cajón, en el cuerpo de un popup, en un desplegable, o en cualquier otro host como la lista vertical de filas.
- Las filas son otros componentes: [MenuActionItem](./menu-action-item.md) para una acción, [MenuIdentityItem](./menu-identity-item.md) para una cabecera de persona o espacio de trabajo, [MenuSection](./menu-section.md) para una tirada con leyenda.
- Para un menú que se abre desde un disparador y cascada, use [HkMenu](./menu.md): dibuja sus propias filas y no usa este panel. El menú en línea más antiguo del crate de Rust es [Menu (legacy)](./menu-legacy.md).

## Importación

```tsx
import { HkMenuPanel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MenuPanel
use hikari_components::prelude::*; // MenuPanelProps, rsx!, VNode
```

La forma en Rust es una función simple, `MenuPanel(MenuPanelProps { … })`. Dentro de `rsx!` toda prop puede omitirse: `label` vale `None` por defecto (ningún atributo `aria-label` en absoluto, igual que el `undefined` de Vue) y `children` el vnode vacío. Ambas formas incluyen la misma hoja de estilos, así que los nombres de clase son literales e idénticos: `.hk-menu-list` en ambos lados.

## La cáscara, y lo que posee la hoja de estilos

Ambas formas renderizan las mismas tres cosas y nada más: un `div` con la clase `hk-menu-list`, `role="menu"` y el `aria-label` —escrito solo cuando `label` no es nulo— alrededor de las filas que pase el host.

Todo lo visible viene de la hoja:

- el panel es una columna flex con un hueco de 4px, así que las filas se apilan apretadas sin que el host añada espaciado;
- su relleno en línea es `--hk-menu-panel-inset` (12px por defecto, 8px en vertical), que es el sangrado propio del cuerpo de la barra lateral de navegación: sobrescriba el token para reanclar el panel contra otro contenedor;
- el panel republica `--hk-menu-section-gap` con su propio ritmo de fila de 4px, así que un [MenuSection](./menu-section.md) movido al panel coincide con las filas de alrededor en lugar de usar el valor predeterminado más pequeño de la gramática de secciones.

Un `label` vacío **se conserva**, no se descarta: Vue escribe `aria-label=""` para `""`, y la forma de Rust hace lo mismo para `Some("")`; solo `None` omite el atributo.

```hikari tsx
import { HkMenuActionItem, HkMenuIdentityItem, HkMenuPanel, HkMenuSection } from "@celestia-island/hikari";
import { HelpCircle, LogOut, Settings, Shield } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "272px", background: "#ffffff" };

export default () => (
  <div style={frame}>
    <HkMenuPanel label="Account menu">
      <HkMenuIdentityItem name="Ada Lovelace" subtitle="ada@example.com" />
      <HkMenuSection label="Workspace">
        <HkMenuActionItem label="Settings" icon={<Settings size={14} />} />
        <HkMenuActionItem label="Permissions" icon={<Shield size={14} />} />
      </HkMenuSection>
      <HkMenuSection label="Support">
        <HkMenuActionItem label="Help" icon={<HelpCircle size={14} />} />
        <HkMenuActionItem label="Log out" icon={<LogOut size={14} />} danger />
      </HkMenuSection>
    </HkMenuPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:272px;background:#ffffff",
        MenuPanel {
            label: Some("Account menu".to_string()),
            MenuIdentityItem {
                name: "Ada Lovelace".to_string(),
                subtitle: "ada@example.com".to_string(),
            }
            MenuSection {
                label: "Workspace".to_string(),
                children: rsx! {
                    button { class: "hk-menu-action-item", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Settings" }
                    }
                    button { class: "hk-menu-action-item", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Permissions" }
                    }
                },
            }
            MenuSection {
                label: "Support".to_string(),
                children: rsx! {
                    button { class: "hk-menu-action-item", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Help" }
                    }
                    button { class: "hk-menu-action-item hk-menu-action-item--danger", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Log out" }
                    }
                },
            }
        }
    }
}
```

## Filas: quién ofrece un espejo y quién no

La superficie propia del panel es idéntica en los dos lados; las filas no.

- `MenuIdentityItem` y `MenuSection` tienen espejos de Rust en este crate, que comparten estas hojas, así que el ejemplo de Rust de arriba los usa directamente y las dos vistas previas dibujan la misma fila de cabecera y las mismas bandas con leyenda.
- `MenuActionItem` **no** tiene espejo de Rust. En un panel de Rust una fila de acción es marcado del host: un `button` que lleva las clases de la fila de acción, que es lo que escribe el fence de arriba. No es un hueco que el panel pueda cerrar: el panel solo dispone filas, nunca las dibuja.
- La fila de Vue emite su `click` y maneja su propio `disabled`; la fila de Rust es el elemento que el host haya puesto allí, así que una fila de acción deshabilitada allí significa un atributo `disabled` (o un manejador omitido) en el botón propio del host.

```hikari tsx
import { HkMenuActionItem, HkMenuPanel } from "@celestia-island/hikari";
import { Archive, Copy, Star, Trash2 } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "240px", background: "#ffffff" };

export default () => (
  <div style={frame}>
    <HkMenuPanel label="Row actions">
      <HkMenuActionItem label="Star" icon={<Star size={14} />} />
      <HkMenuActionItem label="Duplicate" icon={<Copy size={14} />} />
      <HkMenuActionItem label="Archive" icon={<Archive size={14} />} active />
      <HkMenuActionItem label="Delete" icon={<Trash2 size={14} />} danger />
      <HkMenuActionItem label="Restore" icon={<Archive size={14} />} disabled />
    </HkMenuPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:240px;background:#ffffff",
        MenuPanel {
            label: Some("Row actions".to_string()),
            button { class: "hk-menu-action-item", role: "menuitem",
                span { class: "hk-menu-action-item__label", "Star" }
            }
            button { class: "hk-menu-action-item", role: "menuitem",
                span { class: "hk-menu-action-item__label", "Duplicate" }
            }
            button { class: "hk-menu-action-item", role: "menuitem", "data-active": "true",
                span { class: "hk-menu-action-item__label", "Archive" }
            }
            button { class: "hk-menu-action-item hk-menu-action-item--danger", role: "menuitem", "data-danger": "true",
                span { class: "hk-menu-action-item__label", "Delete" }
            }
            button { class: "hk-menu-action-item", role: "menuitem", disabled: true,
                span { class: "hk-menu-action-item__label", "Restore" }
            }
        }
    }
}
```

Las caras `active` / `danger` / `disabled` son los atributos `[data-active]` / `[data-danger]` / `disabled` nativos de la gramática compartida del elemento de menú: en Rust los estampa el host, y por eso el fence los escribe a mano.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `label` | `String` | `undefined` | — |

### Rust

**Propiedades** — `MenuPanel`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `label` | `Option<String>` | `None` | Accessible label for the menu list (Vue: `label`, default undefined). |
| `children` | `Element` | `(empty)` | The menu rows (Vue: the default slot — `HkMenuActionItem`, `HkMenuIdentityItem`, `HkMenuSection`…, in host order). |

<!-- api:end -->

## Accesibilidad

- El panel es la superficie del menú: `role="menu"`, nombrado por `label` cuando se da uno. Un panel sin nombre es un menú sin nombre: pase una etiqueta («Account menu», «Row actions») para que un lector de pantalla pueda distinguir varias listas en una página.
- El rol viene con un contrato de teclado que la cáscara no implementa: sin navegación con teclas de flecha, sin gestión de `tabindex`, sin `aria-activedescendant`. Las filas del host aportan el comportamiento de teclado que exista, y por eso una fila de acción debería ser un `button` real y no un `div`.
- Un `label` vacío sigue escribiendo `aria-label=""`, que nombra el menú con la cadena vacía en lugar de dejarlo sin nombre: omita la prop en lugar de pasar `""` cuando no haya nada que decir.
- En el lado de Rust la cáscara renderiza exactamente los mismos atributos, así que se aplican los mismos tres puntos; las filas allí son marcado del host y llevan sus propios roles.

## Componentes relacionados

- [MenuActionItem](./menu-action-item.md) — la fila de acción con la que el panel se suele rellenar.
- [MenuIdentityItem](./menu-identity-item.md) — la fila de cabecera de identidad, espejada en Rust.
- [MenuSection](./menu-section.md) — la tirada de filas con leyenda, que recoge el `--hk-menu-section-gap` del panel.
- [HkMenu](./menu.md) — el menú en cascada guiado por disparador; no está construido sobre este panel.
