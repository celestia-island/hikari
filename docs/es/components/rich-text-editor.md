---
title: Editor de texto enriquecido
icon: bold
component:
  layer: layer3
  group: docs-code
  order: 643
  parent: markdown-editor
  rust: RichTextEditor
---

# RichTextEditor Editor de texto enriquecido

`RichTextEditor` es un contenedor estilizado exclusivo de Rust que parece un editor de texto enriquecido: un marco con borde, una barra de herramientas opcional de tres botones (B / I / U) y un área de contenido que muestra el texto actual. Pertenece al compuesto del editor de markdown como hermano del editor de Rust, y es el componente más delgado de ese grupo.

La cabecera del propio componente lo dice sin rodeos: es una **implementación básica** que ofrece un contenedor estilizado con interfaz de barra de herramientas, y un host que quiera edición de texto enriquecido de verdad —`contenteditable`, `execCommand`, un modelo de edición— debería integrar ProseMirror, Tiptap o Quill en su lugar. Los botones no llevan ningún manejador.

### Cuándo usarlo

- Recurra a él solo si una página de Rust ya lo monta y todo lo que esa página necesita es el envoltorio visual; aquí nada edita.
- Los editores operativos son [MarkdownEditor](./markdown-editor.md) (Vue, dos paneles) y su homónimo heredado de Rust [MarkdownEditor (legacy)](./markdown-editor-legacy.md).
- No hay lado de Vue: `packages/vue/src/index.ts` no exporta ningún `RichTextEditor`, y no existe ningún `HkRichTextEditor`.

## Importación

```rust
use hikari_components::*;          // RichTextEditor
use hikari_components::prelude::*; // RichTextEditorProps, rsx!, VNode
```

`RichTextEditor(RichTextEditorProps { … })` está en `hikari_components::production` y se reexporta en la raíz del crate. Todo campo tiene un valor predeterminado —`content` y `placeholder` son cadenas vacías, `toolbar` está activo, y `height`, `class` y `style` están vacíos—, así que `RichTextEditorProps::default()` siempre renderiza un componente válido.

## El marco y la barra de herramientas

La raíz es el contenedor `.hk-rich-text-editor`: con borde, redondeado y con un resalte `:focus-within`. Es un bloque simple, no una columna flex, así que la altura natural del contenido fija la caja salvo que se dé `height`.

`toolbar` (activo por defecto) renderiza una fila de tres botones etiquetados `B`, `I` y `U`. Son inertes: ni `onclick`, ni estado, ni efecto sobre el contenido. Existen para que el envoltorio se lea como un editor, y la cabecera del componente es explícita en que esto es un contenedor estilizado y no un editor operativo.

`[D]` Eso es toda la barra de herramientas. Las acciones del editor de Vue son reales (transformaciones puras de la selección) y las del editor heredado de Rust son reales (envolturas del valor completo); estas tres son decoración.

```hikari rust
rsx! {
    div { style: "width:480px",
        RichTextEditor {
            content: "Queue drained at 09:14.".to_string(),
            toolbar: true,
        }
    }
}
```

## Contenido, altura y la vía de escape del estilo

`content` se copia a una señal interna al montar y se imprime como el texto del cuerpo del editor. No hay canal de cambio, ni elemento de entrada, ni superficie de edición: el cuerpo es un `div` cuyo texto es el contenido, y un host que vuelva a renderizar con un `content` distinto no lo mueve, porque la señal se sembró una sola vez.

`height` se antepone al estilo en línea de la raíz como `height: …;` y `style` se añade tal cual después, así que los dos se componen: un host que quiera una caja fija más su propio relleno pasa ambos. `placeholder` se declara en las props pero **ninguna ruta de código lo lee**: la regla CSS que mostraría un marcador de estado vacío mediante `attr(data-placeholder)` necesita un atributo que el componente nunca escribe, así que ponerlo no cambia nada.

Como `style` es una cadena cruda escrita en el atributo style de la raíz, este componente es el único sitio de la familia donde el texto CSS de un host va directo al marcado; trátelo como responsabilidad del propio host.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        RichTextEditor {
            content: "Fixed height, no toolbar.".to_string(),
            toolbar: false,
            height: Some("180px".to_string()),
        }
        RichTextEditor {
            content: "With the host's own padding.".to_string(),
            style: "padding:8px".to_string(),
            class: "host-editor".to_string(),
        }
    }
}
```

## Clase, estilos y lo que falta

`class` se añade después de la clase del contenedor, así que un host puede apuntar al marco sin bifurcarlo. La hoja compilada estiliza el contenedor, la barra de herramientas, los tres botones (incluido un estado de hover que se tiñe con el color primario) y los márgenes de párrafo del cuerpo.

Todo lo que un editor necesita más allá del envoltorio está ausente: sin cursor, sin selección, sin deshacer, sin manejo de pegado, sin estado de formato, sin manejo de imágenes, sin modo de solo lectura y sin ningún evento. Las reglas CSS de párrafos (`.hk-rich-text-editor-editor p`) y el marcador de estado vacío describen un DOM que este componente nunca produce —escribe texto, nunca elementos de párrafo, y nunca el atributo `data-placeholder`—, así que esas reglas quedan oscuras para cualquier consumidor.

`[D]` Para una página de Rust que de verdad necesite edición, el heredado [MarkdownEditor (legacy)](./markdown-editor-legacy.md) es el componente que tiene un textarea y un canal de cambios; este no tiene ninguno de los dos.

```hikari rust
rsx! {
    div { style: "width:480px;height:200px",
        RichTextEditor {
            content: "".to_string(),
            placeholder: "Write something…".to_string(),
            class: "release-note-editor".to_string(),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propiedades** — `RichTextEditor`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `content` | `String` | `"".to_string()` | — |
| `placeholder` | `String` | `"".to_string()` | — |
| `toolbar` | `bool` | `true` | — |
| `height` | `Option<String>` | `None` | — |
| `class` | `String` | `"".to_string()` | — |
| `style` | `String` | `"".to_string()` | — |

<!-- api:end -->

## Accesibilidad

- El contenedor es un `div` simple **sin rol, sin nombre y sin tabindex**: no se anuncia como editor, ni como caja de texto, ni como región, y un usuario de teclado no puede enfocarlo. El texto que muestre se lee como texto suelto en el orden del documento.
- Los tres botones de la barra de herramientas son elementos `<button>` reales pero llevan solo una `B` / `I` / `U` visible como nombre —sin `aria-label`, sin `title` y sin `aria-pressed`—, así que un usuario de lector de pantalla oye «B», «I», «U» sin indicación de que significarían negrita, cursiva y subrayado si hicieran algo.
- También son alcanzables en el orden de tabulación aunque activarlos no haga nada, que es la peor combinación: paradas de foco que prometen una acción y no entregan ninguna.
- No hay región viva, ni campo de edición, ni anuncio de cambios, porque no hay edición: el contenido es texto estático una vez montado.
- Un host que necesite una superficie de edición accesible no debería usar este componente; el editor heredado de Rust al menos tiene un `<textarea>` real, y el editor de Vue nombra su textarea y su región de vista previa.

## Componentes relacionados

- [MarkdownEditor (legacy)](./markdown-editor-legacy.md) — el editor de Rust con un textarea real y un canal de cambios, cuando una página de Rust efectivamente necesita entrada.
