---
title: Enlace
icon: link
component:
  layer: layer1
  group: typography
  order: 90
  rust: Link
---

# Link Enlace

`Link` es el átomo de anclaje exclusivo de Rust: un `<a>` con la clase `hk-link`, el `href` del host, un `target` opcional y los hijos como texto —la gramática de estados incluida añade un subrayado y un desplazamiento al pasar por encima, un anillo de foco, un estado pulsado y una tinta de visitado—. Es el único lugar donde el crate nombra un enlace, así que un host de Rust que quiera el anclaje de la casa recurre a él en lugar de escribir un `<a>` a mano.

Esta página documenta una **superficie de migración heredada**. `Link` es uno de los componentes que se asentaron en el crate de Rust antes de que existieran las páginas de componentes, y el sistema de diseño no tiene una réplica en Vue para él: `packages/vue/src` no incluye ningún `HkLink`, así que nada en el barrel de Vue exporta uno y el espejo de hoja de estilos compartida que describen las demás páginas no tiene contraparte aquí. El componente está documentado para que un host de Rust pueda seguir usándolo y para que el reemplazo definitivo tenga un contrato explícito del que migrar; trate su forma como congelada, no como el patrón de la casa para nuevos enlaces.

- El reemplazo más cercano es un elemento `<a>` nativo: `a { href: "https://example.com", class: "hk-link", "Read the handbook" }` obtiene el aspecto de este componente con las semánticas del elemento estándar, y un `Icon` junto al texto sustituye a una marca inicial.
- Solo `href` y `target` se establecen desde props; todo lo demás que un enlace suele necesitar —`rel`, `hreflang`, `download`, `aria-*`— el componente no lo expone, así que esos enlaces son `<a>` propios del host.
- Las clases de tamaño de la hoja (`hk-link-xs`…`hk-link-lg`), de color (`hk-link-secondary`, `-danger`), `-underlined`, `-ghost` y `-external` no tienen ninguna prop detrás: solo son accesibles pasando la cadena de clase a través de `class`.

## Importación

```rust
use hikari_components::*;          // Link, LinkProps
use hikari_components::prelude::*; // rsx!, VNode
```

`Link` es una función simple, `Link(LinkProps { … })`; dentro de `rsx!` la forma de elemento es `Link { … }` y toda prop puede omitirse —un `href` omitido renderiza `href="#"`—, es decir, la página actual. El DSL de props solo lee la forma entre paréntesis `#[default(expr)]`; la escritura con signo igual `#[default = "#"]` se analiza como par nombre/valor y se descarta en silencio, y así este enlace estuvo mostrando `""` mientras su código decía `"#"`; ahora el código declara el valor por defecto en la forma que lee la macro. Pase el `String` que quiere decir, y pase hijos: esos son el texto, y la hoja no dibuja ningún marcador de posición.

<!-- MUT:P1 — si el DSL de props acepta `#[default = expr]`, esta frase y el valor por defecto que declara se vuelven falsos a la vez: el `href` renderizado vuelve a `""` y `props_default_form_tests.rs::the_link_renders_its_documented_default_href` se pone en rojo. MUT:P2 — cuando la macro de origen convierta el signo igual en error, la premisa de MUT:P1 caduca: reescriba esta frase, no borre el ancla. -->

## Href y target

`href` se escribe en el anclaje tal cual; el componente no lo normaliza ni lo valida, así que una cadena vacía es un enlace a la página actual. `target` se omite cuando está vacío: un `target` vacío equivale a no tener `target`, no a `target="_blank"`.

```hikari rust
rsx! {
    div { style: "display:grid;gap:6px",
        Link { href: "https://example.com/handbook".to_string(), "Read the handbook" }
        Link { href: "https://example.com/changelog".to_string(), target: "_blank".to_string(), "Open the changelog" }
    }
}
```

## Ganchos de clase

`class` se añade después de `hk-link`, y `style` se escribe en el anclaje. La hoja incluye las clases modificadoras que el componente nunca establece por sí mismo, así que un host que quiera un enlace subrayado, uno discreto o uno destructivo pasa el nombre de la clase en lugar de una prop.

```hikari rust
rsx! {
    div { style: "display:grid;gap:6px",
        Link { href: "https://example.com/a".to_string(), class: "hk-link-underlined".to_string(), "Always underlined" }
        Link { href: "https://example.com/b".to_string(), class: "hk-link-ghost".to_string(), "Underlines on hover" }
        Link { href: "https://example.com/c".to_string(), class: "hk-link-danger".to_string(), "Destructive action" }
    }
}
```

## Posición en línea

El anclaje es `display: inline-flex`, así que se comporta como una caja en línea dentro de la prosa —y, como caja inline-flex, conserva su propia línea base y alineación, que una frase introductoria puede empujar una línea de más arriba—. Mantenga un `Link` en su propia línea o dentro de una fila flex corta cuando el diseño circundante esté apretado.

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:8px",
        span { "Documentation" }
        Link { href: "https://example.com/docs".to_string(), "Open" }
        span { "Changelog" }
        Link { href: "https://example.com/changelog".to_string(), "Open" }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propiedades** — `Link`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `href` | `String` | `"#".to_string()` | — |
| `target` | `String` | `""` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## Accesibilidad

- El nombre procede de los hijos y no hay `aria-label`; un enlace cuyo texto se repite como «Open» a lo largo de una fila se lee como varios enlaces idénticos, así que haga que el texto diga adónde lleva.
- `target="_blank"` se aplica sin un `rel`: la nueva pestaña no recibe `noopener`. El componente no expone `rel`, así que un enlace externo que lo necesite es `<a>` propio del host.
- La hoja dibuja un contorno `focus-visible` (`2px`, desplazamiento `2px`), así que el anclaje es alcanzable y visible desde el teclado; el estado pulsado también escala el anclaje, cosa que el bloque de movimiento reducido de la hoja desactiva.
- El estado de visitado tiene su propia tinta (`--hi-secondary`): útil en prosa, engañoso para un enlace con forma de botón. Nada anuncia el estado de visitado a un lector de pantalla; el color es la única pista.
- `hk-link-underlined` existe porque el enlace predeterminado no se subraya hasta el hover: un enlace que cumpla una función en un bloque de texto debería pasarlo en lugar de confiar solo en el color.

## Componentes relacionados

- [Typography](./typography.md) — el átomo de texto, para la prosa en la que se inserta un enlace.
- [Arrow](./arrow.md) — el indicador de dirección, cuando un enlace necesita una marca después de su texto.
- [HkQuote](./quote.md) — el bloque de prosa citada, cuando el enlace es la salida de un mensaje enunciado.
