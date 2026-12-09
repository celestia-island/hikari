---
title: Editor de markdown (Rust)
icon: file-pen-line
component:
  layer: layer3
  group: docs-code
  order: 644
  parent: markdown-editor
  rust: MarkdownEditor
---

# MarkdownEditor (Rust) Editor de markdown (Rust)

`MarkdownEditor` es un componente nativo del crate de Rust (el original anterior al espejo): el editor de markdown más antiguo del crate de Rust —un contenedor con borde, una barra de herramientas opcional, un conmutador de modo (Editar / Vista previa / Dividido) y un renderizador simplificado—. Mantiene compilando las páginas de Rust existentes, y pertenece al compuesto del editor de markdown solo de nombre.

**No** es un espejo de [MarkdownEditor](./markdown-editor.md). El `HkMarkdownEditor` de Vue es un componente distinto con una anatomía distinta: un editor de dos paneles cuyas acciones de barra de herramientas son transformaciones puras de la selección actual, una vista previa en vivo mediante [MarkdownRenderer](./markdown-renderer.md), un control de vista de tres vías y un canal de reporte de sueltas de imagen. Nada de este archivo se comparte con él.

### Cuándo usarlo

- Recurra a él mientras migra una página de Rust que ya renderiza esta forma; para trabajo nuevo use el [MarkdownEditor](./markdown-editor.md) de Vue.
- No hay lado de Vue: `packages/vue/src/index.ts` no exporta ningún `MarkdownEditor`, solo `HkMarkdownEditor`.
- El hermano exclusivo de Rust con un envoltorio similar es [RichTextEditor](./rich-text-editor.md), que tiene aún menos comportamiento.

## Importación

```rust
use hikari_components::*;          // MarkdownEditor, MarkdownEditorMode, MarkdownEditorSize
use hikari_components::prelude::*; // MarkdownEditorProps, rsx!, VNode
```

El componente está en `hikari_components::production` y se reexporta en la raíz del crate, así que las dos líneas habituales bastan: esta es la rara página de la familia de temas sin problema de alcance. Cada uno es una función simple que recibe sus props directamente: `MarkdownEditor(MarkdownEditorProps { … })`. Todo campo tiene un valor predeterminado, así que dentro de `rsx!` toda prop puede omitirse; un host que construya `MarkdownEditorProps` a mano debería importarlo de `hikari_components::production` como hacen las propias pruebas del crate.

`mode` y `size` no tienen atributo `#[default(...)]` en la declaración de props, así que la macro `#[define_props]` los rellena desde el propio `Default` del enum —`Edit` y `Medium`— exactamente igual que los campos que sí llevan atributo. Todo campo de la estructura tiene por lo tanto un valor predeterminado y `MarkdownEditorProps::default()` siempre es válido.

## La barra de herramientas y el renderizador simplificado

Con `toolbar: true` (el valor predeterminado) el componente renderiza una fila de nueve botones de formato más un separador y tres botones de modo. Los botones de formato son Negrita, Cursiva, Título, Bloque de código, Enlace, Imagen, Lista, Lista numerada y Cita; los botones de modo son Editar, Vista previa y Dividido, y el activo lleva una clase extra.

`[D]` Todo botón de formato envuelve el **valor actual completo**, no la selección actual: pulsar Negrita sobre `abc` da `**abc**`, Enlace da `[abc](url)`, y Bloque de código envuelve todo el texto en un bloque con fence. La semántica de selección del editor de Vue no se aplica aquí, y esto es un defecto frente al estándar de la familia más que una elección de diseño: los botones se leen como acciones de selección y se comportan como acciones de documento entero.

La vista previa es `render_markdown_simple`, una pasada de sustitución de cadenas, no un analizador de markdown: escapa `<`, `>` y `&`, convierte `\n# ` en títulos, hace `**` / `*` / `` ` `` a `<strong>` / `<em>` / `<code>` con una sustitución a ciegas, y por último convierte cada salto de línea en `<br>`. El escapado se ejecuta primero y las sustituciones después, así que las etiquetas emitidas sobreviven, pero el resultado es marcado desequilibrado para cualquier documento realista: un único `**` produce un `<strong>` huérfano. Trate la vista previa solo como ilustrativa.

```hikari rust
rsx! {
    div { style: "width:480px",
        MarkdownEditor {
            value: "## Rollout\n\nQueue drained at 09:14.".to_string(),
            mode: MarkdownEditorMode::Split,
            size: MarkdownEditorSize::Medium,
            height: Some("260px".to_string()),
        }
    }
}
```

## Modos, dimensionado y la anulación de altura

`mode` es el modo inicial, no un enlace vivo: el componente lo copia a estado interno al montar, y los botones de modo de la barra de herramientas mutan ese estado interno. Un host que vuelva a renderizar con un `mode` distinto no moverá el editor: es el desajuste controlado/no controlado del lado de Rust que conviene conocer antes de cablearlo.

`size` escribe una de tres clases con una altura mínima —`150px`, `250px` o `400px`— y `height` antepone una declaración cruda `height: …;` al estilo en línea de la raíz, que gana sobre el mínimo. `class` se añade después de la clase del contenedor y es la vía de escape para un host que quiera su propio dimensionado.

El contenedor es una columna flex: la barra de herramientas conserva su altura natural y la región de contenido toma `flex: 1`, así que se espera que el host delimite la raíz. Sin límite crece hasta la altura del contenido.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        MarkdownEditor { value: "Small, edit only.".to_string(), size: MarkdownEditorSize::Small, mode: MarkdownEditorMode::Edit }
        MarkdownEditor { value: "Large, no toolbar.".to_string(), size: MarkdownEditorSize::Large, toolbar: false, mode: MarkdownEditorMode::Preview }
    }
}
```

## Contenido, reporte de cambios y lo que no tiene contrapartida

`value` siembra la señal de contenido; `on_change` se dispara con el **valor completo del campo** tras cada entrada de texto, nunca con el fragmento que insertó la pulsación de tecla, así que un host que quiera un diff tiene que guardar él mismo el valor anterior. La edición ocurre en un textarea plano, lo que significa que la pila de deshacer, el caret y el comportamiento de desplazamiento son los del navegador, a diferencia de la restauración de selección guiada por la barra de herramientas del editor de Vue.

`placeholder` va al textarea. No hay `disabled`, ni modo de solo lectura, ni canal de suelta de imagen, ni control de vista separado de los botones de modo, ni enlace al renderizador que usa el resto de la familia. `line_numbers` se declara en las props pero **ninguna ruta de código lo lee**: ponerlo no cambia nada.

`[D]` Toda la superficie es unidireccional: el crate de Rust renderiza marcado e informa mediante `on_change`; no hay ningún mecanismo para que el host mueva el modo interno o el contenido del editor tras el montaje salvo volver a montarlo.

```hikari rust
rsx! {
    div { style: "width:480px",
        MarkdownEditor {
            value: "".to_string(),
            placeholder: "Write the release note…".to_string(),
            mode: MarkdownEditorMode::Edit,
            line_numbers: false,
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propiedades** — `MarkdownEditor`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `value` | `String` | `String::default()` | — |
| `placeholder` | `String` | `String::default()` | — |
| `mode` | `MarkdownEditorMode` | `MarkdownEditorMode::Edit` | — |
| `size` | `MarkdownEditorSize` | `MarkdownEditorSize::Medium` | — |
| `toolbar` | `bool` | `true` | — |
| `line_numbers` | `bool` | `false` | — |
| `height` | `Option<String>` | `None` | — |
| `class` | `String` | `String::default()` | — |
| `on_change` | `Option<EventHandler<String>>` | `None` | — |

<!-- api:end -->

## Accesibilidad

- Los botones de modo son `<button>`s simples con texto visible («Edit», «Preview», «Split»), así que se nombran por su etiqueta; el modo activo se comunica solo con una clase, **sin `aria-pressed`**: un usuario de lector de pantalla no puede saber qué modo está activo.
- Los nueve botones de formato son `<button>`s sin etiqueta cuyo único nombre es un `title` nativo («Bold», «Italic», «Heading», «Code Block», «Link», «Image», «List», «Numbered List», «Quote»); tres de ellos muestran un glifo de texto (`H`, `Link`, `"`) y seis muestran un icono. El `title` es el nombre accesible en la práctica, y también la información sobre herramientas del navegador.
- El textarea lleva un `placeholder` pero **no un nombre accesible**: ni etiqueta, ni `aria-label`; así que un host que necesite uno tiene que envolver el componente o aportar su propio texto.
- La región de vista previa es un `div` simple con `dangerous_inner_html`: sus títulos y énfasis llegan al árbol de accesibilidad como marcado, pero no hay rol de región, ni nombre, ni anuncio en vivo cuando cambia el contenido.
- El foco no se gestiona: los cambios de modo y las pulsaciones de la barra de herramientas vuelven a renderizar el subárbol sin mover el foco, así que un usuario de teclado se queda donde el navegador lo deje en lugar de ser llevado al textarea.

## Componentes relacionados

- [MarkdownEditor](./markdown-editor.md) — el editor de dos paneles de Vue con el que este componente comparte nombre; prefíéralo para trabajo nuevo.
