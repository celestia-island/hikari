---
title: Typography Tipografía
icon: case-sensitive
component:
  layer: layer1
  group: typography
  order: 70
  rust: Typography
---

# Typography Tipografía

`Typography` es el átomo de texto exclusivo de Rust: un par de clases (`hk-typography` más un escalón `hi-typography-{variant}`) en torno a sus hijos, con once variantes que cubren títulos, texto de cuerpo, una leyenda, código en línea, texto atenuado y un antetítulo. Es el único lugar donde el crate nombra una escala tipográfica, así que un host que renderiza prosa en Rust recurre a él en lugar de escribir a mano una lista de clases.

Esta página documenta una **superficie de migración heredada**. `Typography` es uno de los componentes que se asentaron en el crate de Rust antes de que existieran las páginas de componentes, y el sistema de diseño no tiene una réplica en Vue para él: `packages/vue/src` no incluye ningún `HkTypography`, así que nada en el barrel de Vue exporta uno y el espejo de hoja de estilos compartida que describen las demás páginas no tiene contraparte aquí. El componente está documentado para que un host de Rust pueda seguir usándolo y para que el reemplazo definitivo tenga un contrato explícito del que migrar; trate su forma como congelada, no como el patrón de la casa para nueva prosa.

- El reemplazo más cercano es la composición tipográfica corriente en la propia prosa del host: fije una vez el tipo base del documento y deje que el marcado real transporte la estructura, en lugar de rociar un envoltorio de texto sobre cada línea.
- Solo la lista de clases y la etiqueta del elemento cambian entre variantes; la escala tipográfica en sí viene de la familia de variables `--hi-*` (una base de `1rem`, escalones de `0.75rem`–`1.25rem` más `1.5rem` para los tamaños de display, y `1.5rem`–`1.875rem` para los dos títulos más grandes), y nada aquí vincula el bloque a un proveedor de temas: en un host que solo cablea la familia `--color-*` el texto conserva su tamaño pero no toma tinta del tema circundante.
- Una tecla no es una variante de texto: eso es [HkKbd](./kbd.md). Un pasaje citado de prosa es [HkQuote](./quote.md).

## Importación

```rust
use hikari_components::*;          // Typography, TextVariant
use hikari_components::prelude::*; // rsx!, VNode
```

`Typography` es una función simple, `Typography(TypographyProps { … })`; dentro de `rsx!` la forma de elemento es `Typography { … }` y `variant`, `class` y `style` pueden omitirse. El slot predeterminado es el campo `children`, que no tiene valor predeterminado propio: un bloque sin hijos renderiza un elemento vacío.

## La escala tipográfica

Cada variante es una clase, y las clases solo difieren en tamaño, grosor y altura de línea. `Body` es el escalón base; `H1`…`H6` descienden por la escala con los tres primeros recibiendo un margen inferior; `Muted` y `Caption` son los escalones discretos; `Overline` añade espaciado entre letras y pasa su texto a mayúsculas; `Code` cambia a la familia monoespaciada y pinta un chip en línea discreto.

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:420px",
        Typography { variant: TextVariant::H1, "Quarterly review" }
        Typography { variant: TextVariant::H4, "Region totals" }
        Typography { variant: TextVariant::Body, "The figures below are drawn from the same export." }
        Typography { variant: TextVariant::Muted, "Updated a moment ago" }
    }
}
```

## Etiquetas y forma de la prosa

La etiqueta sigue a la variante, no a quien la llama: `Code` renderiza un elemento `<code>` y las seis variantes de título renderizan un `<div>`; todo lo demás renderiza un `<span>`. Eso significa que ninguna variante produce un elemento de título: `H1` es el *tamaño* de un título, no su rol. Cuando un bloque deba ser un título real para el esquema de la página, ponga el bloque `Typography` dentro del elemento de título que escriba el host, para que el esquema y la escala tipográfica sigan siendo decisiones separadas.

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:420px",
        Typography { variant: TextVariant::Overline, "Release notes" }
        Typography { variant: TextVariant::H2, "Export finished" }
        Typography { variant: TextVariant::Body, "Run the import again with the same ledger." }
        Typography { variant: TextVariant::Code, "cargo build --offline" }
    }
}
```

## Variantes y la vía de escape

Cada variante se combina con `class` y `style`: `class` se añade después de las dos clases propias del componente, y `style` se escribe en el mismo elemento, así que un host puede ajustar un bloque sin bifurcar la hoja. El par es la forma prevista de alcanzar un tamaño que la escala no ofrece.

```hikari rust
rsx! {
    div { style: "display:grid;gap:6px;max-width:420px",
        Typography { variant: TextVariant::Caption, "Seeded from the nightly job" }
        Typography { class: "host-lede".to_string(), variant: TextVariant::Body, "A paragraph the host wants slightly larger than body copy." }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propiedades** — `Typography`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `variant` | `TextVariant` | `TextVariant::Body` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## Accesibilidad

- El bloque no añade rol ni nombre propios: lo que anuncia un lector de pantalla es lo que dicen la etiqueta y el texto, y la escala es solo visual.
- `H1`…`H6` renderizan un `<div>`, así que no añaden objetivo enfocable ni entrada en el esquema. La semántica de título viene del elemento que el host escribe alrededor del bloque; una página que usara estas variantes *en lugar de* títulos reales se leería como una única tirada de texto indiferenciada.
- `Code` es un elemento `<code>`, así que la tecnología de asistencia ya lo anuncia como código; pase el texto literal como hijo y deje que la hoja dibuje el chip: el componente no añade ningún `aria-label`.
- `caption`, `muted` y `overline` solo se distinguen de `Body` por color y tamaño. Cuando la distinción transporte significado (una línea de advertencia, un escalón requerido), dígalo también en el texto; la tinta de la hoja no es una pista semántica.
- `style` y `class` son las únicas palancas: un host que sobrescriba el tamaño más allá de la escala también debería revisar el contraste del resultado, porque la tinta sigue viniendo del slot de texto del tema.

## Componentes relacionados

- [HkQuote](./quote.md) — el bloque de prosa citada con una barra de acento, para un pasaje que tenga algo que decir.
- [HkKbd](./kbd.md) — el átomo de tecla, para un atajo nombrado en prosa.
- [Comment](./comment.md) — el bloque de comentario, cuyo cuerpo es la prosa que fija este átomo.
