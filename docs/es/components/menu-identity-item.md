---
title: Elemento de identidad de menú
icon: id-card
component:
  layer: layer2
  group: menus-tabs
  order: 70
  vue: HkMenuIdentityItem
  rust: MenuIdentityItem
---

# MenuIdentityItem Elemento de identidad de menú

`HkMenuIdentityItem` es la fila de identidad en la parte superior de un menú de usuario: un avatar redondo junto a un nombre y un subtítulo opcional, con una tirada opcional de insignias bajo ellos. El avatar es una imagen cuando se le da una URL y un chip de letra cuando no, y una URL que falla al cargar recurre al mismo chip en lugar del glifo de imagen rota del navegador.

- Es una fila de *presentación*, no un control: no tiene manejador de clic, ni objetivo de foco, ni estado de hover en ninguno de los dos lados, así que las acciones de cuenta que la acompañan se construyen con filas aparte como [MenuActionItem](./menu-action-item.md).
- Su relleno es el relleno de fila propio del panel de menú con un borde transparente reservado, así que se alinea con las filas de acción y las filas de navegación de encima en la misma lista.
- Un grupo de filas bajo una leyenda es [MenuSection](./menu-section.md); una fila de navegación con sus propios estados es [NavItem](./nav-item.md).

## Importación

```tsx
import { HkMenuIdentityItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MenuIdentityItem
use hikari_components::prelude::*; // MenuIdentityItemProps, rsx!, VNode
```

La forma en Rust es una función simple, `MenuIdentityItem(MenuIdentityItemProps { … })`, y la estructura está en el prelude. Dentro de `rsx!` toda prop puede omitirse (los cinco campos tienen valor predeterminado), así que un bloque vacío renderiza el chip «?» con una columna de texto vacía. El slot `#badges` de Vue es el campo `badges`, y es un `Option<Element>`: escriba `badges: Some(rsx! { … })`.

El espejo es un port línea a línea del renderizado de Vue: los dos producen los mismos nombres de clase desde la misma hoja de estilos (incluida en el crate con `no_hash`, así que `.hk-menu-identity-item*` es literal en ambos lados). Dos deltas de comportamiento se documentan abajo en lugar de dejarse al descubrimiento.

## Avatar, reserva de letra y el texto alternativo

La celda del avatar mide 36px de ancho con `aria-hidden="true"`: el avatar es decoración, y el nombre a su lado es la identidad. Lo que llena la celda depende de `avatarUrl`:

- una URL verdadera renderiza `<img>` con `object-fit: cover`; el texto alternativo es `avatarAlt`, o `name` cuando `avatarAlt` está vacío (Vue renderiza `avatarAlt || name`; el `menu_identity_img_alt` de Rust es la misma función);
- una URL vacía, o una URL que el navegador no pudo cargar, renderiza el chip de letra: el primer carácter de `name`, en mayúscula, o `?` cuando no hay nombre. El pestillo de fallo de carga se comparte con `HkAvatar` y `HkAvatarButton` (`useAvatarImage`) y es por URL, así que un `avatarUrl` nuevo recibe un intento nuevo en lugar de quedarse roto durante toda la vida de la fila.

`name` y `subtitle` se renderizan cada uno solo cuando no están vacíos, así que una cadena vacía significa «ninguna línea» en lugar de una línea vacía. Un nombre más largo que la columna se recorta con puntos suspensivos; ambas líneas son `white-space: nowrap` con `text-overflow: ellipsis`.

```hikari tsx
import { HkMenuIdentityItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { display: "grid", gap: "12px", width: "260px" };

export default {
  setup() {
    return () => (
      <div style={panel}>
        <HkMenuIdentityItem
          avatarUrl="https://example.com/ada.png"
          name="Ada Lovelace"
          subtitle="ada@celestia.world"
          avatarAlt="Portrait"
        />
        <HkMenuIdentityItem
          avatarUrl="https://example.com/missing.png"
          name="Grace Hopper"
          subtitle="grace@celestia.world"
        />
        <HkMenuIdentityItem name="ada lovelace" subtitle="Fallback letter, unnamed alt" />
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:260px",
        MenuIdentityItem {
            avatar_url: "https://example.com/ada.png".to_string(),
            name: "Ada Lovelace".to_string(),
            subtitle: "ada@celestia.world".to_string(),
            avatar_alt: "Portrait".to_string(),
        }
        // A 404 in the browser flips Vue's row to the letter chip; the
        // snapshot has no such event, so the mirror renders the image branch.
        MenuIdentityItem {
            avatar_url: "https://example.com/missing.png".to_string(),
            name: "Grace Hopper".to_string(),
            subtitle: "grace@celestia.world".to_string(),
        }
        MenuIdentityItem {
            name: "ada lovelace".to_string(),
            subtitle: "Fallback letter, unnamed alt".to_string(),
        }
    }
}
```

El pestillo de fallo de carga es solo de Vue, porque es estado que sobrevive entre renderizados: el espejo de Rust no tiene estado por instancia y renderiza la rama `img` siempre que `avatar_url` no esté vacío, así que una URL obsoleta en una forma de Rust conserva el glifo de imagen rota del navegador hasta que el host pase una URL distinta.

## Insignias, y la banda de slot vacío

El slot `#badges` se renderiza dentro de `div.hk-menu-identity-item__badges`, una fila flex envolvente a 2px bajo el subtítulo. Los chips que se pongan ahí conservan su propio tamaño y tinta; la fila solo los alinea y los envuelve.

El envoltorio existe siempre que el slot se haya *proporcionado*, aunque no contenga nada, exactamente como un slot de Vue proporcionado pero vacío, que mantiene una banda con relleno. En Vue el slot se comprueba por presencia (`slots.badges && …`), así que pasar una función vacía sigue renderizando el envoltorio; en Rust un `badges: Some(…)` proporcionado también lo renderiza, incluido `Some(empty_vnode())`. Omita el slot, o pase `None`, para no tener ningún envoltorio.

```hikari tsx
import { HkMenuIdentityItem, HkTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { display: "grid", gap: "12px", width: "260px" };
const chips: CSSProperties = { display: "flex", gap: "4px", flexWrap: "wrap" };

export default {
  setup() {
    return () => (
      <div style={panel}>
        <HkMenuIdentityItem
          name="Ada Lovelace"
          subtitle="Owner"
          v-slots={{
            badges: () => (
              <div style={chips}>
                <HkTag variant="primary">PRO</HkTag>
                <HkTag>2FA</HkTag>
              </div>
            ),
          }}
        />
        <HkMenuIdentityItem name="Ada Lovelace" subtitle="No badges slot at all" />
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:260px",
        MenuIdentityItem {
            name: "Ada Lovelace".to_string(),
            subtitle: "Owner".to_string(),
            badges: Some(rsx! {
                div { style: "display:flex;gap:4px;flex-wrap:wrap",
                    span { class: "hk-badge", "PRO" }
                    span { class: "hk-badge", "2FA" }
                }
            }),
        }
        MenuIdentityItem {
            name: "Ada Lovelace".to_string(),
            subtitle: "No badges slot at all".to_string(),
        }
    }
}
```

Los chips del ejemplo de Vue son chips [Tag](./tag.md). El crate de Rust no tiene espejo de ese componente (su `Tag` es un componente nativo del crate de Rust, el original anterior al espejo), así que el ejemplo de Rust conserva el aspecto de chip con un `span.hk-badge`, la clase que ya usan las insignias de la biblioteca.

## La letra de reserva, byte a byte

Vue lee `(name || "?").charAt(0).toUpperCase()`; el `menu_identity_fallback_initial` de Rust lee el primer `char` del nombre y lo pasa a mayúsculas. Para ASCII y para letras del BMP los dos coinciden, incluidos los casos de expansión que ambos motores comparten (`"ß".toUpperCase()` es `"SS"` en ambos lados).

Discrepan en caracteres astrales. El `charAt(0)` de JavaScript direcciona una unidad de código UTF-16, así que un nombre que empieza por un emoji produce media pareja sustituta, y `toUpperCase` la deja igual; un `char` de Rust es un único escalar Unicode, así que el espejo muestra el emoji mismo. Los nombres que empiezan por una marca combinante o un selector de variación se comportan igual: Vue toma una unidad de código, Rust un escalar. Mantenga el primer carácter como una letra simple cuando el chip de reserva importe.

```hikari tsx
import { HkMenuIdentityItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { display: "grid", gap: "12px", width: "260px" };

export default {
  setup() {
    return () => (
      <div style={panel}>
        <HkMenuIdentityItem name="ada lovelace" />
        <HkMenuIdentityItem name="ß-traße" />
        <HkMenuIdentityItem name="🦦 otter" subtitle="astral first character" />
        <HkMenuIdentityItem />
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:260px",
        MenuIdentityItem { name: "ada lovelace".to_string() }
        // Both engines expand the sharp s: "ß".to_uppercase() is "SS".
        MenuIdentityItem { name: "ß-traße".to_string() }
        // Vue takes one UTF-16 code unit here (half the pair); Rust takes
        // the whole scalar, so the glyph below is the emoji.
        MenuIdentityItem {
            name: "🦦 otter".to_string(),
            subtitle: "astral first character".to_string(),
        }
        MenuIdentityItem {}
    }
}
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `avatarUrl` | `String` | `""` | — |
| `name` | `String` | `""` | — |
| `subtitle` | `String` | `""` | — |
| `avatarAlt` | `String` | `""` | — |

### Rust

**Propiedades** — `MenuIdentityItem`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `avatar_url` | `String` | `""` | Avatar image URL; empty renders the letter fallback (Vue: `avatarUrl`). |
| `name` | `String` | `""` | Primary line (Vue: `name`, default `""`). |
| `subtitle` | `String` | `""` | Secondary line under the name — login email, department… (Vue: `subtitle`, default `""`). |
| `avatar_alt` | `String` | `""` | Accessible label for the avatar image; empty falls back to `name` (Vue: `avatarAlt`, default `""`). |
| `badges` | `Option<Element>` | `None` | The badges run (Vue: the `#badges` slot). |

<!-- api:end -->

## Accesibilidad

- La fila misma es `role="presentation"` y no vincula ningún manejador, así que nada de ella es enfocable y ningún estado se anuncia. Un menú que necesite «abrir ajustes de cuenta» pone un control real a su lado en lugar de hacer clicable esta fila.
- La celda del avatar es `aria-hidden="true"`, lo que significa que el `alt` del `<img>` nunca se anuncia: la línea del nombre es lo que lee un lector de pantalla. `avatarAlt` sigue mereciendo definirse para el caso de que se llegue a la imagen fuera de esa celda oculta (una URL copiada y pegada, un «abrir imagen» del menú contextual), y recurre a `name` cuando está vacío.
- El chip de letra es un `span` dentro de la celda oculta, así que tampoco se anuncia: un avatar de reserva nunca se lee como una letra suelta tras el nombre.
- El nombre y el subtítulo son `span`s simples en una columna, así que se leen en orden («Ada Lovelace, Owner») sin más separador que la disposición; mantenga el subtítulo como una frase aclaratoria en lugar de un segundo nombre.
- Las insignias se renderizan dentro de la columna de texto y *no* se ocultan, así que su texto (los chips del ejemplo, o una cadena escrita a mano) se anuncia tras el subtítulo. Dos chips cortos se leen bien; una cadena larga no.

## Componentes relacionados

- [MenuActionItem](./menu-action-item.md) — las filas interactivas bajo este bloque de identidad.
- [MenuSection](./menu-section.md) — la tirada con leyenda que agrupa esas filas bajo el bloque de identidad.
- [NavItem](./nav-item.md) — la fila de navegación, cuando la fila en cuestión es un destino en lugar de una identidad.
- [NavSidebar](./nav-sidebar.md) — la banda de navegación ya hecha cuyas filas comparten el borde inicial de esta fila.
