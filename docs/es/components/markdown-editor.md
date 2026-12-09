---
title: Editor de Markdown
icon: file-pen
component:
  layer: layer3
  group: docs-code
  order: 640
  vue: HkMarkdownEditor
  rust: MarkdownEditor
---

# MarkdownEditor Editor de Markdown

`HkMarkdownEditor` es el editor markdown estándar de dos paneles de la familia. A la izquierda hay un área de texto; sobre ella una barra de herramientas cuyas acciones son todas transformaciones puras de cadena sobre la selección actual; a la derecha el renderizado en vivo de esa fuente mediante [MarkdownRenderer](./markdown-renderer.md). Un control segmentado en el extremo derecho de la barra elige qué paneles se muestran: solo la fuente, ambos, o solo el renderizado.

El editor deliberadamente no posee modelo de documento, ni persistencia, ni vía de subida. Las imágenes soltadas y pegadas se *informan* (un evento `imageDrop` por archivo) y nunca se incrustan ni se suben: el host posee la subida e inserta su propio marcador.

Este es un **compuesto**. Cada uno de sus cuatro hijos tiene una página:

- [MarkdownRenderer](./markdown-renderer.md) — el renderizador que pinta el panel de vista previa.
- [MermaidDiagram](./mermaid-diagram.md) — la superficie de diagrama en que se convierte un fence ` ```mermaid ` cuando el host registró un motor.
- [MarkdownEditor (Rust)](./markdown-editor-rust.md) — el editor más antiguo solo de Rust con el mismo nombre y sin código compartido.
- [RichTextEditor](./rich-text-editor.md) — el shell de barra de herramientas solo de Rust, un componente distinto sin lado de Vue.

### Cuándo usarlo

- Recurra a él cuando el usuario escriba markdown y quiera ver el resultado sin abandonar el campo: un editor de plantillas, un compositor de mensajes, un cuerpo de informe.
- Un renderizado de solo lectura es [MarkdownRenderer](./markdown-renderer.md) solo: este componente es la mitad de edición.
- El comportamiento de tres paneles no es un modo que el usuario elija en el modelo de datos: `view` es una prop y el control emite `update:view`, así que el host decide si la elección se recuerda.

## Importación

```tsx
import { HkMarkdownEditor, applyLinePrefix, applyWrap, type HkMarkdownEditorView, type MarkdownTextEdit } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MarkdownEditor, MarkdownEditorMode, MarkdownEditorSize
use hikari_components::prelude::*; // MarkdownEditorProps, rsx!, VNode
```

Ambos lados pasan props simples. `[D]` Los dos nombres describen **componentes distintos**, no dos grafías de uno: la exportación de Vue es `HkMarkdownEditor` (y es la página principal del compuesto), mientras el `MarkdownEditor` de la raíz del crate es el editor más antiguo nativo del crate de Rust (el original anterior al espejo) documentado como [MarkdownEditor (Rust)](./markdown-editor-rust.md). No hay espejo de Rust de `HkMarkdownEditor`; el bus de Rust de los ejemplos de esta página es ese original, y cada diferencia está marcada abajo.

Los dos ayudantes puros que exporta este módulo —`applyWrap` y `applyLinePrefix`— son utilizables por sí solos por un host que quiera la misma semántica de selección en su propia barra de herramientas.

## Los dos paneles y las tres vistas

`view` es uno de `"text"`, `"both"` (el predeterminado) o `"preview"`. El panel de fuente se queda **montado** y simplemente se oculta en la vista de vista previa, porque desmontar el área de texto tiraría su historial de deshacer, el cursor y la posición de desplazamiento en cada ida y vuelta; el panel de vista previa no tiene estado y solo se monta mientras se muestra.

La geometría es un contrato aquí: la raíz es `overflow: hidden` y todo envoltorio de panel es un elemento flex con `min-height: 0`. Un host que acote la raíz —una cadena `flex: 1` + `min-height: 0`, o una altura explícita— obtiene dos paneles que se desplazan dentro de sí mismos bajo el raíl de superposición de la casa, así que un renderizado largo nunca hace crecer el editor más allá de su host. Un host que deje la raíz dimensionada por el contenido obtiene un suelo de 12rem y el editor puede crecer con el renderizado.

```hikari tsx
import { HkMarkdownEditor } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px", height: "260px" };
const text = ref("# Plan\n\nShip the two-pane editor.\n\n- source\n- preview");

export default () => (
  <div style={frame}>
    <HkMarkdownEditor modelValue={text.value} onUpdate:modelValue={(value: string) => { text.value = value; }} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:480px;height:260px",
        MarkdownEditor {
            value: "# Plan\n\nShip the two-pane editor.".to_string(),
            mode: MarkdownEditorMode::Split,
        }
    }
}
```

## La barra de herramientas y las transformaciones puras de selección

Toda acción de formato es una función pura de `(source, selectionStart, selectionEnd)` que devuelve la fuente reescrita más la selección que restaurar: `applyWrap` para negrita `**`, cursiva `*`, tachado `~~` y código en línea, y `applyLinePrefix` para líneas de viñeta, numeradas, de encabezado y de cita. Una lista numerada numera sus líneas desde 1 hacia arriba. La acción de **enlace** es el único envoltorio que saca el cursor del texto envuelto: la selección pasa a ser el texto del enlace y el cursor se aparca siempre en el hueco vacío de URL.

La acción se deshabilita mientras el panel de fuente está oculto, ya que una acción de formato sin selección visible se leería como un no-op. Tras una acción, el área de texto toma el foco y la selección restaurada, un parche después, así que la siguiente pulsación aterriza donde el usuario espera.

`[D]` La barra de herramientas del lado de Rust (la del original anterior al espejo) es otro animal: sus acciones envuelven **todo el valor actual** en lugar de la selección —pulsar negrita sobre `abc` produce `**abc**`, no un par de marcadores alrededor de una tirada resaltada— y no tiene regla de cursor de enlace/URL. La semántica de selección de la barra de Vue es el estándar de la familia; la del original se conserva tal cual.

```hikari tsx
import { HkMarkdownEditor } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px", height: "260px" };
const text = ref("A line worth emphasising.");
const view = ref<"text" | "both" | "preview">("both");

export default () => (
  <div style={frame}>
    <HkMarkdownEditor
      modelValue={text.value}
      view={view.value}
      onUpdate:modelValue={(value: string) => { text.value = value; }}
      onUpdate:view={(next: "text" | "both" | "preview") => { view.value = next; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:480px",
        MarkdownEditor {
            value: "A line worth emphasising.".to_string(),
            mode: MarkdownEditorMode::Edit,
            toolbar: true,
            size: MarkdownEditorSize::Small,
        }
    }
}
```

## Control de vista, imágenes y el estado deshabilitado

El control de vista es la tira de píldoras de elección única de la familia: el selector muestra una de tres píldoras y una pulsación reemplaza la selección, emitiendo `update:view`. Enviar un valor obsoleto (el retirado `view="split"`) falla el validador de props en desarrollo en lugar de renderizar silenciosamente ninguna píldora activa.

`imageDrop` (activo por defecto) informa de los archivos de imagen soltados y pegados mediante un evento `imageDrop` por archivo. El componente nunca incrusta ni sube: solo reclama cargas de imagen, deja que todo lo demás caiga al comportamiento predeterminado del navegador, y marca el panel de fuente mientras un arrastre está encima. El host escucha, sube e inserta su propio marcador.

`disabled` se propaga al área de texto, a las acciones de formato y a las píldoras de vista a la vez, así que el editor entero se lee como inerte en lugar de como un campo con una barra de herramientas viva. `placeholder` va al área de texto, y el área de texto lleva su propio nombre accesible en lugar de fiarse del marcador de posición.

```hikari tsx
import { HkMarkdownEditor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "480px" };

export default () => (
  <div style={frame}>
    <HkMarkdownEditor modelValue="" placeholder="Write a summary…" />
    <HkMarkdownEditor modelValue="# Read-only source" view="preview" disabled />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        MarkdownEditor {
            value: "".to_string(),
            placeholder: "Write a summary…".to_string(),
            mode: MarkdownEditorMode::Edit,
            height: Some("200px".to_string()),
        }
        MarkdownEditor {
            value: "# Read-only source".to_string(),
            mode: MarkdownEditorMode::Preview,
            toolbar: false,
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `view` | `String as () => HkMarkdownEditorView` | `"both"` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `Boolean` | `false` | — |
| `toolbar` | `Boolean` | `true` | — |
| `imageDrop` | `Boolean` | `true` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `string` |
| `update:view` | `HkMarkdownEditorView` |
| `imageDrop` | `File` |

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

- El área de texto lleva un nombre accesible explícito («Message body»), un nombrado sin `<label>` real que sigue funcionando para un lector de pantalla, y `placeholder` es solo indicativo.
- El panel de vista previa es un `role="region"` llamado «Preview», así que un usuario de lector de pantalla puede saltar al resultado renderizado en lugar de tabular por él como texto suelto.
- Las acciones de formato son botones de icono con nombres accesibles («Bold», «Italic», «Strikethrough», «Inline code», «Link», «Heading», «Bullet list», «Ordered list», «Quote»); su icono es `aria-hidden`, así que el nombre es el único anuncio.
- Las píldoras de vista son píldoras `role="group"` con `aria-pressed`; la píldora activa es la única pulsada, así que la vista actual se dice en lugar de implicarse por la posición.
- El deshabilitado es colectivo: el área de texto está `disabled` de forma nativa y los botones y píldoras llevan el atributo disabled, así que nada de la barra de herramientas sigue siendo alcanzable mientras el campo está inerte.
- El resaltado de soltar es un atributo, no una señal solo de color, y una imagen soltada produce un evento a nivel de host sin cambio en el DOM propio del editor, así que no hay cambio de estado silencioso que un vidente vería y un usuario de lector de pantalla se perdería.
- `[D]` El editor nativo de Rust renderiza `<button>`s sin etiqueta cuyo `title` es el único nombre («Bold», «Italic», …), y sus botones de modo («Edit», «Preview», «Split») no tienen `aria-pressed`; su área de texto tiene un marcador de posición pero ningún nombre accesible. Un host solo de Rust tiene que aportar los nombres él mismo.

## Componentes relacionados

- [MarkdownRenderer](./markdown-renderer.md) — el renderizador de vista previa que monta este editor, y el componente que usar cuando el contenido es de solo lectura.
