---
title: MenuSection Sección de menú
icon: list-collapse
component:
  layer: layer2
  group: menus-tabs
  order: 80
  vue: HkMenuSection
  rust: MenuSection
---

# MenuSection Sección de menú

`HkMenuSection` es una tirada de filas de menú con leyenda: una pequeña leyenda sobre sus filas, envuelta en una caja `role="group"` nombrada por `label`. La leyenda es una banda de la gramática unificada del elemento de menú de la biblioteca (ritmo cargado abajo, para que la leyenda se lea como la cabeza de las filas de abajo en lugar de como una de ellas), y este componente es el marcado único para ella: la misma leyenda solía hacerse a mano en cada sitio de llamada con sus propios sangrados.

- Las filas de dentro son lo que el host escriba: filas [MenuActionItem](./menu-action-item.md), filas de navegación, botones hechos a mano. La sección solo las agrupa y les pone leyenda.
- La leyenda es el nombre accesible del grupo, así que sigue las reglas estándar de agrupación: el grupo anuncia el nombre y la banda visible se oculta a la tecnología de asistencia, dejando un anuncio por grupo en lugar de dos.
- La fila de identidad sobre un menú de usuario es [MenuIdentityItem](./menu-identity-item.md); una fila de navegación interactiva es [NavItem](./nav-item.md).

## Importación

```tsx
import { HkMenuSection } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MenuSection, menu_section_caption_visible
use hikari_components::prelude::*; // MenuSectionProps, rsx!, VNode
```

La forma en Rust es una función simple, `MenuSection(MenuSectionProps { … })`, y `MenuSectionProps` está en el prelude. El `label` de Vue es `label` allí también, el slot `#label` es `caption: Option<Element>` (`Some(rsx! { … })`), y el slot predeterminado es `children`.

`label` es obligatorio en Vue; la estructura de Rust es construible con `Default`, así que el requisito se documenta en el campo en lugar de imponerse: un `label` omitido renderiza una leyenda vacía y un `aria-label` vacío, que es exactamente el grupo sin nombre que el componente existe para evitar.

El envoltorio no lleva cromo propio: la leyenda posee la banda. Este componente tampoco incluye hoja de estilos propia: `HkMenuSection.tsx` no importa ningún scss, y los dos nombres de clase (`.hk-menu-section`, `.hk-menu-section-label`) están vinculados a la gramática del elemento de menú por las reglas globales de tokens de administración de la biblioteca, así que un host que renderice las mismas clases a mano y este componente comparten una única declaración. El espejo de Rust sigue la misma regla y no registra ninguna hoja propia (una segunda copia emitiría las reglas dos veces).

## La leyenda, y el slot que la anula

`label` hace dos trabajos a la vez: es el nombre accesible del grupo (`aria-label` en el envoltorio `role="group"`) y el texto visible predeterminado de la leyenda. El slot `#label` (`caption` en Rust) sustituye solo el texto *visible* —un recuento, una insignia, marcado más rico— mientras `aria-label` conserva la cadena simple de la prop.

El slot solo se respeta cuando lleva algo visible. El texto en blanco, las cadenas de solo espacios, un fragmento vacío o un fragmento hecho solo de comentarios recurren todos al texto de la prop, así que una leyenda condicional nunca deja una banda `aria-hidden` con relleno y vacía. Vue toma esa decisión con `hasVisibleContent` dentro de la función de renderizado (no con un computed cacheado, cuyos vnodes se quedarían obsoletos en un re-renderizado del padre); Rust porta el mismo recorrido como `menu_section_caption_visible`, sin el caso de los nodos de comentario: el vdom de Rust no tiene nodos de comentario, así que esa rama no puede ocurrir allí.

```hikari tsx
import { HkMenuActionItem, HkMenuSection, iconByName } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };

export default {
  setup() {
    return () => (
      <div style={list}>
        <HkMenuSection label="Temp spaces">
          <HkMenuActionItem label="Scratch" icon={iconByName("FolderOpen")} />
          <HkMenuActionItem label="Sandbox" icon={iconByName("Box")} />
        </HkMenuSection>
        <HkMenuSection label="Long-term">
          <HkMenuActionItem label="Production" icon={iconByName("Layers")} />
        </HkMenuSection>
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:4px;width:240px",
        MenuSection {
            label: "Temp spaces".to_string(),
            div { class: "hk-menu-action-item", "Scratch" }
            div { class: "hk-menu-action-item", "Sandbox" }
        }
        MenuSection {
            label: "Long-term".to_string(),
            div { class: "hk-menu-action-item", "Production" }
        }
    }
}
```

El crate de Rust no tiene espejo de [MenuActionItem](./menu-action-item.md), así que el ejemplo de Rust escribe a mano las filas que llevan la clase de la gramática, que es exactamente el caso para el que la gramática está pensada: un host que renderice estas clases él mismo y el componente comparten entonces una única declaración. La propia hoja de estilos del componente está deliberadamente vacía por la misma razón; una segunda copia de las mismas reglas las duplicaría.

## Una leyenda con más que texto

El propósito entero del slot es una leyenda que la prop no puede expresar: «Spaces» más un recuento, o un nombre más una insignia. Vienen con él dos reglas: el contenido debe ser no interactivo (se renderiza dentro de la banda `aria-hidden`, así que un nodo enfocable ahí es una violación de foco en `aria-hidden`), y su texto visible no debe contradecir la prop, que sigue siendo lo que anuncia la tecnología de asistencia.

```hikari tsx
import { HkMenuActionItem, HkMenuSection } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };
const count: CSSProperties = { marginLeft: "6px", color: "#8a929e" };

export default {
  setup() {
    return () => (
      <div style={list}>
        <HkMenuSection
          label="Spaces"
          v-slots={{ label: () => <span>Spaces<span style={count}>3</span></span> }}
        >
          <HkMenuActionItem label="Personal" active />
          <HkMenuActionItem label="Team" />
          <HkMenuActionItem label="Archive" />
        </HkMenuSection>
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:4px;width:240px",
        MenuSection {
            label: "Spaces".to_string(),
            caption: Some(rsx! {
                span {
                    "Spaces"
                    span { style: "margin-left:6px;color:#8a929e", "3" }
                }
            }),
            div { class: "hk-menu-action-item", "Personal" }
            div { class: "hk-menu-action-item", "Team" }
            div { class: "hk-menu-action-item", "Archive" }
        }
    }
}
```

## De dónde viene el ritmo

El envoltorio es una columna flex cuyo hueco refleja el ritmo de fila propio del menú padre: 2px por defecto, y la clase de panel que usa el menú mismo publica 4px. Dos secciones apiladas toman un margen de pila de 6px para que dos tiradas con leyenda se lean como dos grupos en lugar de como una lista larga. Aquí nada tiene relleno horizontal: el sangrado propio de la superficie es el único sangrado que reciben las filas, y el sangrado en línea de la leyenda es deliberadamente un pelo menor que el de la fila, para que cuelgue justo a la izquierda de la columna de iconos de las filas.

Si su lista separa filas con márgenes en lugar de con un hueco, fije el token de hueco de la sección a `0` y conserve sus márgenes; se siguen aplicando dentro del envoltorio.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |

### Rust

**Propiedades** — `MenuSection`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `label` | `String` | `""` | Accessible group name AND the default visible caption text (Vue: `label`, REQUIRED — a Rust props struct is `Default`-constructible, so the required-ness is documented rather than enforced). |
| `caption` | `Option<Element>` | `None` | Richer visible caption content — a badge, a count (Vue: the `#label` slot). |
| `children` | `Element` | `(empty)` | The captioned rows (Vue: the default slot). |

<!-- api:end -->

## Accesibilidad

- El envoltorio es un `div` con `role="group"` y `aria-label` igual a `label`, así que la tecnología de asistencia anuncia el nombre del grupo antes que sus filas y la agrupación sobrevive aunque la caja no dibuje nada más que una leyenda.
- La banda visible de la leyenda es `aria-hidden="true"`. Eso es deliberado —el grupo ya anuncia el nombre, así que dejar la banda en el árbol de accesibilidad leería la leyenda dos veces— y es por lo que el slot `#label` no debe contener nada enfocable: un nodo enfocable dentro de un subárbol `aria-hidden` es una violación de foco en `aria-hidden`.
- La leyenda no lleva ningún `text-transform`. La caja de las letras es de los traductores, y un slot que renderiza «spaces» donde la prop dice «Spaces» es una discrepancia entre lo que se ve y lo que se anuncia.
- La sección no es una lista: sus filas no son `role="option"` ni `role="menuitem"` por estar dentro de ella, y no se escribe ningún `aria-activedescendant`. La semántica de fila viene de las filas mismas, y el manejo de teclado a nivel de menú viene del contenedor del menú.
- En Rust se emite la misma estructura, pero con un caso menos: el vdom no tiene nodos de comentario, así que una leyenda que en Vue compila a un vnode de comentario (una raíz `v-if` vacía) no puede producirse: las reglas de visibilidad restantes (texto en blanco, fragmentos vacíos o anidados, cualquier elemento) se portan literalmente.

## Componentes relacionados

- [MenuActionItem](./menu-action-item.md) — las filas a las que esta sección pone leyenda.
- [MenuIdentityItem](./menu-identity-item.md) — el bloque de identidad que suele ir encima de la primera sección.
- [NavItem](./nav-item.md) — la fila de navegación, cuando la tirada de filas pertenece a una barra lateral en lugar de a un menú popup.
- [NavSidebar](./nav-sidebar.md) — una banda de navegación entera, cuando la agrupación es la navegación propia de la aplicación en lugar de secciones de menú.
