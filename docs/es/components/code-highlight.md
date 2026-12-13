---
title: Resaltado de código
icon: code
component:
  layer: layer3
  group: docs-code
  order: 530
  rust: CodeHighlight
---

# CodeHighlight

`CodeHighlight` es una **tarjeta** de código: una cabecera con una etiqueta de lenguaje y un control de copiar, un margen de números de línea opcional, y el código fuente en un `pre > code` con una clase `language-<lang>` para que un resaltador externo pueda decorarlo. Es el renderizado del lado de Rust de un bloque de código, nacido en la familia de documentación y editor antes de que existieran las páginas de componentes.

También es una **pareja mantenida**, no una retirada. La decisión del usuario (2026-12-13, reconfirmada el 2026-12-14) es que los dos renderizadores mantengan un solo contrato: *两边要对等*. La mitad de Vue, `HkCodeHighlight`, es aquello a lo que la tarjeta de código del asistente de inscripción de chest cambiará en cuanto esa mitad llegue (la UI embebida de evernight vendrá después), y esta mitad de Rust existe para que ambas sigan siendo un solo componente cuando llegue la gemela de Vue. `lagrange` —el generador del sitio de documentación que solía renderizar cada tarjeta de código con este componente— lleva su **propia** copia de la tarjeta desde lagrange #262 y ya no depende de este crate; esta restauración no depende de esa migración. **Esta página documenta la mitad Rust.** La gemela de Vue llega en un cambio aparte, y entonces esta página crecerá su valla TSX. Nada de lo que sigue describe un componente de Vue que todavía no existe.

- Un **diff** no es este componente: [DiffViewer](./diff-viewer.md) analiza y pliega cambios.
- Una sesión **interactiva** es [Terminal](./terminal.md); esta tarjeta es texto estático.
- El código **entre vallas dentro de un documento renderizado** es cosa de [MarkdownRenderer](./markdown-renderer.md); esta tarjeta es el bloque independiente que un host coloca por sí mismo.

## Importación

```rust
use hikari_components::*;          // CodeHighlight, CodePalette
use hikari_components::prelude::*; // CodeHighlightProps, rsx!, VNode
```

`CodeHighlight` es una función normal en la raíz del crate, `CodeHighlight(CodeHighlightProps { … })`, y `CodeHighlightProps` está en el preludio. `CodePalette` es un nombre de la raíz del crate que **no** está en el preludio: importalo desde `hikari_components::*` si lo nombras. Esta página no tiene importación TSX porque la mitad de Vue es un cambio aparte; cuando llegue, su valla se sentará junto a esta.

## La cabecera y sus dos clústeres

La cabecera es opcional (`show_header`, predeterminado `true`). Cuando se renderiza, el clúster **izquierdo** lleva la etiqueta y las marcas extra que el host acopló tras ella, y el clúster **derecho** lleva primero las `actions` del host y luego el control de copiar de la tarjeta — el orden de acciones de cabecera de la familia, con el control propio de la tarjeta lo más cerca de la esquina.

La etiqueta es `label` si está puesto y, si no, el token `language` en crudo. `language` hace doble trabajo: es el token visible **y** la clase `language-{lang}` del elemento `code`, que es el punto de integración para un resaltador externo (Prism, highlight.js) — el componente no incluye ningún tokenizador. `label_extra` es el espacio tras la etiqueta (insignias, una pista `<kbd>`, un chip con el nombre de archivo).

`show_header: false` cierra la cabecera **entera** — `actions` y el control de copiar pertenecen a la cabecera y desaparecen con ella — así que un host que la apague debe renderizar cada acción que aún necesite.

```hikari rust
rsx! {
    div { style: "width:520px",
        CodeHighlight { language: "rust".to_string(), code: "fn main() {\n    println!(\"hi\");\n}".to_string() }
    }
}
```

Esta tarjeta de una sola valla es toda la forma predeterminada del componente. La tarjeta renderizada lleva `data-framed="true"`, `data-palette="tokyonight"`, un `.hk-code-highlight-header` con la etiqueta `rust` y un botón `Copy`, un margen de tres líneas y un `pre.hk-code-highlight-code > code.language-rust` que sostiene el código fuente.

## Fuente, números de línea y modo enmarcado

`code` es el texto fuente; el margen lo numera de 1 a `line_count`, un `div.hk-code-highlight-line-number` por línea, y el margen se omite del todo con `line_numbers: false`. `framed` (predeterminado `true`) conserva el borde, el radio y la sombra propios de la tarjeta; un panel embebido pasa `false` para que la tarjeta exterior posea el único marco. `max_height` pone `max-height` más `overflow-y: auto` en la caja de contenido, que es como un archivo largo se queda dentro de un diálogo.

`code_html` es la vía de escape para un host que ya resaltó: el **marcado fuente** ya resaltado gana a `code` y se inyecta como HTML. Existe porque un resaltador del lado del servidor (una tubería syntect en un renderizador de documentación) no puede entregar texto plano a esta tarjeta sin descartar sus spans — el trabajo de la tarjeta es el cromo, y el marcado de tokens pertenece a quien pueda producirlo. Solo marcado de confianza: se inyecta sin escapar.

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

La segunda tarjeta muestra todos los espacios de cabecera a la vez: la etiqueta es el nombre de archivo `src/main.rs` (que gana al token `rs`), la nota "readonly" viaja en `label_extra`, el botón "Raw" del host se sienta **antes** del control de copiar en el clúster derecho, el contenido está limitado a `12rem` con su propio scroll, y `palette: CodePalette::GithubLight` cambia el atributo `data-palette` a `github-light`. El `language` sigue llegando al elemento `code` como `language-rs` aunque la etiqueta visible ya no lo muestre — los dos papeles son independientes.

## Paleta, copiar y la respuesta honesta

`palette` elige uno de seis conjuntos de tokens autocontenidos — `TokyoNight` (el predeterminado), `Catppuccin`, `Gruvbox`, `Nord`, `OneDark`, `GithubLight` —, cada uno publicado como un valor `data-palette` y por lo tanto como un conjunto explícito de variables CSS. La raíz de la tarjeta **renderizada** siempre lleva el conjunto predeterminado (el componente emite `data-palette`, y las reglas de tokens se activan con ese atributo), así que no elegir ninguno igual pinta tokens legibles; los seis conjuntos se envían como contenido para que un host de Rust no necesite proveedor de temas. **Todas las reglas de la hoja de la tarjeta están acotadas bajo `.hk-code-highlight`**, incluida la asignación de tokens a variables para los vocabularios de Prism (`.token-*`) y de syntect (`.comment`, `.keyword`, …): la hoja se registra en el bundle del host con `register_all()`, y selectores desnudos como `.label` / `.tag` / `.number` repintarían el documento del propio host. Un host que nunca renderiza una tarjeta no gana reglas ni propiedades personalizadas `:root`. (La ruta independiente de código entre vallas del lado de Vue, [MarkdownRenderer](./markdown-renderer.md), resalta mediante un `hljs` global provisto por el host; ambas no comparten vocabulario de paleta.)

`copyable` (predeterminado `true`) añade el control de copiar; `copy_as_icon` (predeterminado `false`) lo renderiza como el `IconButton` estándar de la familia en lugar de un botón de texto, y `copy_icon_size` elige el peldaño de ese icono. El rótulo del propio control de copiar lee `components.hk.code.copy`, y su resultado `components.hk.code.copyOk` / `components.hk.code.copyFailed` (la ortografía del catálogo de componentes del crate; un host aporta traducciones mediante su propio bundle). La **cara del control es constante** —nunca cambia a «Copied» y no hay temporizador de reposición— y el resultado real de la escritura se empuja al propio almacén de toasts del crate bajo `components.hk.code.copyOk` / `components.hk.code.copyFailed`: un host que renderice el `ToastComponent` de la familia ve «Copied» o «Copy failed», y un host sin él no oye absolutamente nada. El clic es silencioso y el botón nunca miente.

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

- El control de copiar es un `<button>` real con `aria-label` y `title` tomados de la misma clave de i18n (`components.hk.code.copy`), así que la información sobre herramientas y el nombre accesible coinciden, y la palabra visible «Copy» es un hijo del botón en lugar de su único nombre. La variante de icono conserva los mismos dos atributos y oculta su glifo.
- La etiqueta de cabecera es un `<div>` simple, no un título: una tarjeta de código no añade entrada de esquema. Una página que necesite el bloque en su esquema lo envuelve en un `SectionCard` con título.
- Los números de línea son `<div>`s con los dígitos como texto y sin rol; un lector de pantalla lee el margen como números intercalados con el código, y por eso vale la pena poner `line_numbers: false` dentro de un documento renderizado donde los números son ruido.
- `code_html` se inyecta como HTML de confianza y **no** se sanea: lo que pase un host pasa a formar parte del DOM, incluidos todos sus atributos. Pase marcado que haya producido usted, nunca entrada del usuario.
- El resultado de copiar solo se anuncia por el almacén de toasts: un host sin `ToastComponent` no da a un usuario de lector de pantalla ninguna respuesta a una copia correcta o fallida, y la cara constante del botón tampoco da respuesta visual. Empuje su propio anuncio si eso importa.
- No hay trampa de teclado ni gestión de foco: las únicas paradas son las `actions` del host y el control de copiar, en orden de renderizado.

## Componentes relacionados

- [Terminal](./terminal.md) — la superficie viva, en la que se escribe; el destino natural para un bloque de código que deja de ser estático.
- [MarkdownRenderer](./markdown-renderer.md) — la ruta de código entre vallas dentro de documentos renderizados.
