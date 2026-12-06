---
title: Resaltado de código
icon: code
component:
  layer: layer3
  group: docs-code
  order: 530
  rust: CodeHighlight
---

# CodeHighlight Resaltado de código

`CodeHighlight` es una **tarjeta** de código: una cabecera con una etiqueta de lenguaje y un control de copiar, un margen de números de línea opcional, y el código fuente en un `pre > code` con una clase `language-<lang>` para que un resaltador externo pueda decorarlo. Es el renderizado del lado de Rust de un bloque de código, nacido en la familia de documentación y editor antes de que existieran las páginas de componentes.

Esta página documenta una **superficie de migración heredada**. No hay ningún `HkCodeHighlight` en `packages/vue/src` ni réplica alguna en Vue: el renderizador de código de Vue son los bloques con fence de `HkMarkdownRenderer` (resaltado mediante la infraestructura perezosa `useHighlight`) y `HkToolBlock`, ninguno de los cuales refleja el cromo de esta tarjeta. El componente de Rust está documentado para que un host de Rust pueda seguir usándolo y para que el reemplazo definitivo tenga un contrato explícito del que migrar; **trate su forma como congelada, no como el patrón de la casa para nuevas interfaces de código.**

- Cuando llegó el reemplazo de la barra de pestañas, la dirección es la contraria: [Terminal](./terminal.md) y el renderizador de markdown son dueños de las superficies *vivas*, y un host que hoy necesite una tarjeta de código la construye con `SectionCard` + `MarkdownRenderer` en lugar de llevar este componente a un sitio nuevo.
- Un **diff** no es este componente: [DiffViewer](./diff-viewer.md) analiza y pliega cambios.
- Una sesión **interactiva** es [Terminal](./terminal.md); esta tarjeta es texto estático.

## Importación

```rust
use hikari_components::*;          // CodeHighlight, CodePalette
use hikari_components::prelude::*; // CodeHighlightProps, rsx!, VNode
```

`CodeHighlight` es una función simple en la raíz del crate, `CodeHighlight(CodeHighlightProps { … })`, y `CodeHighlightProps` está en el prelude. `CodePalette` es un nombre de la raíz del crate que **no** está en el prelude: impórtelo desde `hikari_components::*` si lo nombra. No hay importación TSX en esta página porque no hay nada en el lado de Vue que importar.

## La cabecera y sus dos grupos

La cabecera es opcional (`show_header`, predeterminado `true`). Cuando se renderiza, el grupo **izquierdo** contiene la etiqueta y cualquier marca extra que el host acople tras ella, y el grupo **derecho** contiene primero las `actions` del host y después el propio control de copiar de la tarjeta: el orden de acciones de cabecera de la familia, con el control propio de la tarjeta más cerca de la esquina.

La etiqueta es `label` si está definido y el token `language` en crudo en caso contrario. `language` cumple doble función: es el token visible **y** la clase `language-{lang}` en el elemento `code`, que es el punto de integración para un resaltador externo (Prism, highlight.js): el componente en sí no incluye ningún tokenizador. `label_extra` es el slot posterior a la etiqueta (insignias, una pista `<kbd>`, un chip de nombre de archivo).

`show_header: false` cierra la cabecera **entera**: `actions` y el control de copiar tienen alcance de cabecera y desaparecen con ella, así que un host que la desactive debe renderizar toda acción que siga necesitando.

```hikari rust
rsx! {
    div { style: "width:520px",
        CodeHighlight { language: "rust".to_string(), code: "fn main() {\n    println!(\"hi\");\n}".to_string() }
    }
}
```

Esta tarjeta de un solo fence es la forma predeterminada completa del componente, y es un solo fence a propósito: **no hay contrapartida en Vue con la que emparejarla**, y escribir un falso gemelo TSX sería justo lo que una página heredada no debe hacer. La tarjeta renderizada lleva `data-framed="true"`, `data-palette="tokyonight"`, un `.hk-code-highlight-header` con la etiqueta `rust` y un botón `Copy`, un margen de tres líneas y un `pre.hk-code-highlight-code > code.language-rust` que contiene el código.

## Código, números de línea y modo enmarcado

`code` es el texto fuente; el margen lo numera del 1 a `line_count`, un `div.hk-code-highlight-line-number` por línea, y el margen se omite por completo con `line_numbers: false`. `framed` (predeterminado `true`) conserva el borde, el radio y la sombra propios de la tarjeta; un panel incrustado pasa `false` para que la tarjeta externa sea dueña del único marco. `max_height` fija `max-height` más `overflow-y: auto` en la caja de contenido, que es como un archivo largo se queda dentro de un diálogo.

`code_html` es la vía de escape para un host que ya resaltó: el **marcado fuente** ya resaltado gana sobre `code` y se inyecta como HTML. Existe porque un resaltador del lado del servidor (una tubería syntect en un renderizador de documentación) no puede entregar a esta tarjeta texto plano sin descartar sus spans: la tarea de la tarjeta es el cromo, y el marcado de tokens pertenece a quien pueda producirlo. Solo marcado de confianza: se inyecta sin escapar.

```hikari rust
let actions = rsx! {
    button { "Raw" }
};

rsx! {
    div { style: "width:520px",
        CodeHighlight {
            language: "rs".to_string(),
            label: Some("src/main.rs".to_string()),
            label_extra: Some(rsx! { span { style: "opacity:0.6", "readonly" } }),
            actions: Some(actions),
            code: "fn main() {\n    let x = 1;\n    let y = 2;\n}".to_string(),
            max_height: Some("12rem".to_string()),
            palette: CodePalette::GithubLight,
        }
    }
}
```

La segunda tarjeta muestra todos los slots de cabecera a la vez: la etiqueta es el nombre de archivo `src/main.rs` (que anula el token `rs`), la nota «readonly» viaja en `label_extra`, el botón "Raw" del host queda **antes** del control de copiar en el grupo derecho, el contenido está limitado a `12rem` con su propio desplazamiento, y `palette: CodePalette::GithubLight` cambia el atributo `data-palette` a `github-light`. El `language` sigue llegando al elemento `code` como `language-rs` aunque la etiqueta visible ya no lo muestre: los dos roles son independientes.

## Paleta, copiar y la respuesta honesta

`palette` selecciona uno de seis conjuntos de tokens autocontenidos —`TokyoNight` (el predeterminado), `Catppuccin`, `Gruvbox`, `Nord`, `OneDark`, `GithubLight`—, cada uno publicado como un valor `data-palette` y por lo tanto como un conjunto explícito de variables CSS. No elegir ninguno deja `data-palette` en su valor predeterminado y la tarjeta no se inventa CSS de paleta, lo cual es deliberado: a diferencia del `HkToolBlock` del lado de Vue (que lee la familia `--code-*` del tema del host), esta tarjeta incluye sus paletas como contenido para que un host de Rust tenga un bloque de código legible sin proveedor de temas.

`copyable` (predeterminado `true`) añade el control de copiar; `copy_as_icon` (predeterminado `false`) lo renderiza como el `IconButton` estándar de la familia en lugar de un botón de texto. Ambos leen la misma clave `hikari.code.copy`. La **cara del control es constante** —nunca cambia a «Copied» y no hay temporizador de reposición— y el resultado real de la escritura se empuja al propio almacén de toasts del crate: un host que renderice el `ToastComponent` de la familia ve «Copied» o «Copy failed», y un host sin él no oye absolutamente nada. El clic es silencioso y el botón nunca miente.

<!-- api:start -->
## API

### Rust

**Propiedades** — `CodeHighlight`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `language` | `String` | `"".to_string()` | Language token shown in the header's LEFT slot (also the `language-<lang>` class the highlighter keys off). |
| `label` | `Option<String>` | `None` | Custom header label, replacing the uppercased language token (`CardHeaders`/`SectionCard` precedent: a `title` that wins over the derived value). |
| `label_extra` | `Option<Element>` | `None` | Extra marks rendered AFTER the label in the header's left cluster (badges, `<kbd>` hints, a copy-of filename chip). |
| `actions` | `Option<Element>` | `None` | Host controls rendered in the header's RIGHT cluster, BEFORE the copy button — the family's other header action docks (`PageHeader`, `SectionCard`, `TitleBar` all take an `actions` element this way). |
| `code` | `String` | `"".to_string()` | — |
| `code_html` | `Option<String>` | `None` | ALREADY-HIGHLIGHTED source markup, which wins over `Self::code` — the card never discards a host's token spans. |
| `line_numbers` | `bool` | `true` | — |
| `show_header` | `bool` | `true` | Render the card's own header. |
| `framed` | `bool` | `true` | Standalone cards keep their border/radius/shadow. |
| `copyable` | `bool` | `true` | — |
| `copy_as_icon` | `bool` | `false` | Render the copy control as an `IconButton` (the family's standard icon button) instead of the text button. |
| `copy_icon_size` | `IconButtonSize` | `IconButtonSize::S28` | Icon size for the `Self::copy_as_icon` face. |
| `palette` | `CodePalette` | `CodePalette::TokyoNight` | Syntax highlighting palette. |
| `max_height` | `Option<String>` | `None` | — |
| `class` | `String` | `"".to_string()` | — |
| `style` | `String` | `"".to_string()` | — |

<!-- api:end -->

## Accesibilidad

- El control de copiar es un `<button>` real con `aria-label` y `title` tomados de la misma clave de i18n (`hikari.code.copy`), así que la información sobre herramientas y el nombre accesible coinciden, y la palabra visible «Copy» es un hijo del botón en lugar de su único nombre. La variante de icono conserva los mismos dos atributos y oculta su glifo.
- La etiqueta de cabecera es un `<div>` simple, no un título: una tarjeta de código no añade entrada de esquema. Una página que necesite el bloque en su esquema lo envuelve en un `SectionCard` con título.
- Los números de línea son `<div>`s con los dígitos como texto y sin rol; un lector de pantalla lee el margen como números intercalados con el código, y por eso vale la pena poner `line_numbers: false` dentro de un documento renderizado donde los números son ruido.
- `code_html` se inyecta como HTML de confianza y **no** se sanea: lo que pase un host pasa a formar parte del DOM, incluidos todos sus atributos. Pase marcado que haya producido usted, nunca entrada del usuario.
- El resultado de copiar solo se anuncia por el almacén de toasts: un host sin `ToastComponent` no da a un usuario de lector de pantalla ninguna respuesta a una copia correcta o fallida, y la cara constante del botón tampoco da respuesta visual. Empuje su propio anuncio si eso importa.
- No hay trampa de teclado ni gestión de foco: las únicas paradas son las `actions` del host y el control de copiar, en orden de renderizado.

## Componentes relacionados

- [Terminal](./terminal.md) — la superficie viva en la que se escribe; el destino natural de un bloque de código que deja de ser estático.
