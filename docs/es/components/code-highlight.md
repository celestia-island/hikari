---
title: Resaltado de código
icon: code
component:
  layer: layer3
  group: docs-code
  order: 530
  rust: CodeHighlight
  vue: HkCodeHighlight
---

# CodeHighlight

`CodeHighlight` es una **tarjeta** de código: una cabecera con una etiqueta de lenguaje y un control de copia, una regleta de números de línea opcional, y la fuente en un `pre > code` con una clase `language-<lang>` para que un resaltador externo pueda decorarla. Existe en ambas mitades de la biblioteca — `CodeHighlight` en Rust y `HkCodeHighlight` en Vue — como un solo contrato visual y de comportamiento.

También es una **pareja mantenida**, no una retirada: la misma tarjeta en ambas mitades, sujeta a un solo contrato. La decisión del usuario (2026-12-13, reconfirmada el 2026-12-14) es que los dos renderizadores sigan a la par — *两边要对等* — y ambas mitades ya existen. `CodeHighlight` en Rust y `HkCodeHighlight` en Vue se pintan desde **una sola** hoja de estilos (`HkCodeHighlight.scss`, canónica en el paquete Vue; la crate compila su espejo vendored), con los mismos nombres de clase, los mismos dos clústeres de cabecera, la misma regleta y el mismo cuerpo `pre > code`, el mismo control de copia y los mismos seis conjuntos de tokens de paleta. La tarjeta de código del asistente de inscripción de chest es el primer consumidor Vue: pinta comandos de instalación de una línea (PowerShell / CMD / Bash) y depende del control de copia de la propia tarjeta, arriba a la derecha. `lagrange` — el generador del sitio de documentación que antes pintaba cada tarjeta de código mediante este componente Rust — llevaba su **propia** copia de la tarjeta en lagrange #262 y ya no depende de esta crate; esa migración es independiente de esta pareja. Ambas mitades quedan documentadas aquí, y la sección de API presenta cada prop frente a su homólogo.

- Un **diff** no es este componente: [DiffViewer](./diff-viewer.md) analiza y pliega cambios.
- Una sesión **interactiva** es [Terminal](./terminal.md); esta tarjeta es texto estático.
- El código **entre vallas dentro de un documento renderizado** es cosa de [MarkdownRenderer](./markdown-renderer.md); esta tarjeta es el bloque independiente que un host coloca por sí mismo.

## Importación

```tsx
import { HkCodeHighlight } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CodeHighlight, CodePalette
use hikari_components::prelude::*; // CodeHighlightProps, rsx!, VNode
```

`CodeHighlight` es una función normal en la raíz del crate, `CodeHighlight(CodeHighlightProps { … })`, y `CodeHighlightProps` está en el preludio. `CodePalette` es un nombre de la raíz del crate que **no** está en el preludio — impórtalo desde `hikari_components::*` si lo nombras. La forma Vue es un componente exportado por el barrel del paquete, y acepta los mismos campos con la ortografía de Vue: `codeHtml` por `code_html`, `lineNumbers` por `line_numbers`, `showHeader` / `copyAsIcon` / `copyIconSize` / `maxHeight` por sus equivalentes en snake_case, `labelExtra` / `actions` como slots con nombre — con los mismos valores predeterminados en ambos lados.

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

```hikari tsx
import { HkCodeHighlight } from "@celestia-island/hikari";

const code = "fn main() {\n    println!(\"hi\");\n}";

export default () => (
  <div style={{ width: "520px" }}>
    <HkCodeHighlight language="rust" code={code} />
  </div>
);
```

Esta tarjeta Rust y su mitad Vue juntas son toda la forma predeterminada del componente. La tarjeta renderizada lleva `data-framed="true"`, `data-palette="tokyonight"`, un `.hk-code-highlight-header` con la etiqueta `rust` y un botón `Copy`, un margen de tres líneas y un `pre.hk-code-highlight-code > code.language-rust` que sostiene el código fuente.

La misma tarjeta con `wrap` activado — un ejemplo vivo por mitad:

```hikari tsx
import { HkCodeHighlight } from "@celestia-island/hikari";

const install = "iwr -useb https://example.com/install.ps1 | iex";

export default () => (
  <div style={{ width: "520px" }}>
    <HkCodeHighlight language="powershell" label="PowerShell" code={install} wrap />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:520px",
        CodeHighlight {
            language: "powershell".to_string(),
            label: Some("PowerShell".to_string()),
            code: "iwr -useb https://example.com/install.ps1 | iex".to_string(),
            wrap: true,
        }
    }
}
```

## Fuente, números de línea y modo enmarcado

`code` es el texto fuente; el margen lo numera de 1 a `line_count`, un `div.hk-code-highlight-line-number` por línea, y el margen se omite del todo con `line_numbers: false`. `framed` (predeterminado `true`) conserva el borde, el radio y la sombra propios de la tarjeta; un panel embebido pasa `false` para que la tarjeta exterior posea el único marco. `max_height` pone `max-height` más `overflow-y: auto` en la caja de contenido, que es como un archivo largo se queda dentro de un diálogo. `wrap` (por defecto `false`) pasa a ajuste suave: la regla `.hk-code-highlight-wrap` de la hoja da al código `white-space: pre-wrap` y `overflow-wrap: anywhere`, así que un comando de instalación de una línea y cientos de caracteres sigue siendo legible en vez de perderse más allá del borde derecho de la columna de código — justo la forma de los comandos del asistente de chest.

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

```hikari tsx
import { HkCodeHighlight } from "@celestia-island/hikari";

const code = "fn main() {\n    let x = 1;\n    let y = 2;\n}";

export default () => (
  <div style={{ width: "520px" }}>
    <HkCodeHighlight
      language="rs"
      label="src/main.rs"
      code={code}
      maxHeight="12rem"
      palette="github-light"
      v-slots={{
        labelExtra: () => <span style={{ opacity: 0.6 }}>readonly</span>,
        actions: () => <button type="button">Raw</button>,
      }}
    />
  </div>
);
```

La segunda tarjeta muestra todos los espacios de cabecera a la vez: la etiqueta es el nombre de archivo `src/main.rs` (que gana al token `rs`), la nota "readonly" viaja en `label_extra`, el botón "Raw" del host se sienta **antes** del control de copiar en el clúster derecho, el contenido está limitado a `12rem` con su propio scroll, y `palette: CodePalette::GithubLight` cambia el atributo `data-palette` a `github-light`. El `language` sigue llegando al elemento `code` como `language-rs` aunque la etiqueta visible ya no lo muestre — los dos papeles son independientes.

## Paleta, copiar y la respuesta honesta

`palette` elige uno de seis conjuntos de tokens autocontenidos — `TokyoNight` (el predeterminado), `Catppuccin`, `Gruvbox`, `Nord`, `OneDark`, `GithubLight` —, cada uno publicado como un valor `data-palette` y por lo tanto como un conjunto explícito de variables CSS. La raíz de la tarjeta **renderizada** siempre lleva el conjunto predeterminado (el componente emite `data-palette`, y las reglas de tokens se activan con ese atributo), así que no elegir ninguno igual pinta tokens legibles; los seis conjuntos se envían como contenido para que un host de Rust no necesite proveedor de temas. **Todas las reglas de la hoja de la tarjeta están acotadas bajo `.hk-code-highlight`**, incluida la asignación de tokens a variables para los vocabularios de Prism (`.token-*`) y de syntect (`.comment`, `.keyword`, …): la hoja se registra en el bundle del host con `register_all()`, y selectores desnudos como `.label` / `.tag` / `.number` repintarían el documento del propio host. Un host que nunca renderiza una tarjeta no gana reglas ni propiedades personalizadas `:root`. (La ruta independiente de código entre vallas del lado de Vue, [MarkdownRenderer](./markdown-renderer.md), resalta mediante un `hljs` global provisto por el host; ambas no comparten vocabulario de paleta.)

`copyable` (predeterminado `true`) añade el control de copiar; `copy_as_icon` (predeterminado `false`) lo renderiza como el `IconButton` estándar de la familia en lugar de un botón de texto, y `copy_icon_size` elige el peldaño de ese icono. El rótulo del propio control de copiar lee `components.hk.code.copy`, y su resultado `components.hk.code.copyOk` / `components.hk.code.copyFailed` (la ortografía del catálogo de componentes del crate; un host aporta traducciones mediante su propio bundle). La **cara del control es constante** —nunca cambia a «Copied» y no hay temporizador de reposición— y el resultado real de la escritura se empuja al propio almacén de toasts del crate bajo `components.hk.code.copyOk` / `components.hk.code.copyFailed`: un host que renderice el `ToastComponent` de la familia ve «Copied» o «Copy failed», y un host sin él no oye absolutamente nada. El clic es silencioso y el botón nunca miente.

En la mitad Vue los mismos dos rostros: el botón de texto y — con `copyAsIcon` — el `HkIconButton` ghost de la familia con el glifo de copia, dimensionado por `copyIconSize`. Su nombre accesible y su tooltip vienen de claves existentes del catálogo (`hikari::protocol.copy` en la cara de texto, `hikari::clipboard.clickToCopy` en la de icono), y la escritura pasa por `useClipboardWithToast(useToast())`, así que el resultado es el toast compartido de la familia (`hikari::clipboard.copied` / `hikari::clipboard.copyFailed`) y no una superficie local de la tarjeta. El rostro también es constante ahí: no cambia a «Copied» ni tiene temporizador de reinicio.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `language` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `code` | `String` | `""` | — |
| `codeHtml` | `String` | `undefined` | — |
| `lineNumbers` | `Boolean` | `true` | — |
| `showHeader` | `Boolean` | `true` | — |
| `framed` | `Boolean` | `true` | — |
| `copyable` | `Boolean` | `true` | — |
| `copyAsIcon` | `Boolean` | `false` | — |
| `copyIconSize` | `Number` | `28` | — |
| `palette` | `String` | `"tokyonight"` | — |
| `maxHeight` | `String` | `undefined` | — |
| `wrap` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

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
| `wrap` | `bool` | `false` | Soft-wrap long lines instead of scrolling horizontally. |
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
- En la mitad Vue la cara de icono es un `<button>` real cuyo `aria-label` y `title` vienen de `hikari::clipboard.clickToCopy`; el glifo vive en la caja de icono del botón y no aporta un nombre accesible propio.

## Componentes relacionados

- [Terminal](./terminal.md) — la superficie viva, en la que se escribe; el destino natural para un bloque de código que deja de ser estático.
- [MarkdownRenderer](./markdown-renderer.md) — la ruta de código entre vallas dentro de documentos renderizados.
