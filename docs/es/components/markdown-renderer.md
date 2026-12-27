---
title: Renderizador de Markdown
icon: file-text
component:
  layer: layer3
  group: docs-code
  order: 641
  parent: markdown-editor
  vue: HkMarkdownRenderer
  rust: MarkdownRenderer
---

# MarkdownRenderer Renderizador de Markdown

`HkMarkdownRenderer` convierte una cadena de markdown en prosa pintada: encabezados, párrafos, listas, citas, tablas, código en fences y enlaces, saneados antes de llegar al DOM. Es la mitad de solo lectura de la familia markdown y el panel de vista previa de [MarkdownEditor](./markdown-editor.md); pertenece a ese compuesto.

También es el renderizador en streaming: una respuesta que llega trozo a trozo fusiona sus análisis sintácticos, así que un cuerpo que crece token a token no paga un análisis completo por trozo. Un historial de chat, una traza de agente y un informe en construcción usan todos el mismo componente.

### Cuándo usarlo

- Recurra a él siempre que un host tenga texto markdown y quiera el resultado renderizado: un cuerpo de mensaje, un visor de documentos, un hilo de comentarios.
- La mitad de edición es [MarkdownEditor](./markdown-editor.md); esta página es solo el renderizado.
- Un fence ` ```mermaid ` pasa a ser un diagrama vivo mediante [MermaidDiagram](./mermaid-diagram.md) cuando el host ha registrado un motor; sin uno, se renderiza como un bloque de código normal.

## Importación

```tsx
import { HkMarkdownRenderer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MarkdownRenderer
use hikari_components::prelude::*; // MarkdownRendererProps, rsx!, VNode
```

`content` es obligatoria y es la única entrada que impulsa la salida. `[D]` Los dos lados **no** comparten un analizador. Vue carga `marked` de forma perezosa (GFM activo, `breaks: true`), anula sus renderizadores de código y tabla, y sanea el resultado con DOMPurify más un barrido posterior al saneado de valores `href` / `src` peligrosos. El crate de Rust no puede añadir dependencias, así que el espejo incluye su propio tokenizador y renderizador determinista de un **subconjunto** de GFM: véase la segunda sección para exactamente qué construcciones cubre.

## Qué maneja el renderizador de Vue

Vue renderiza GFM completo: encabezados, párrafos, listas anidadas, tablas, citas, código en fences y énfasis en línea, con `breaks: true`, así que un solo salto de línea pasa a ser un `<br>`. El código en fences recibe el resaltado de sintaxis del host si el consumidor instala `highlight.js` como global —la misma convención que usa el motor de mermaid—, y un bloque `<pre>` escapado en caso contrario.

Dos anulaciones se sientan encima de `marked`. Los enlaces cuyo destino es un esquema peligroso se renderizan como un `<span>` inerte sin `href` alguno, así que no hay nada que interceptar ni nada que abrir; y tras el saneado, un segundo barrido recorre cada `href` de ancla y cada `src` de imagen en el HTML final, porque el HTML en crudo escrito directamente en el markdown nunca pasa por la anulación del token de enlace. Todo lo renderizado en un cuerpo se activa mediante un único coordinador de enlaces, y el webview mismo nunca navega.

`linkContext` es una etiqueta opaca por superficie que viaja en cada activación de enlace: el coordinador del host delimita su resolución con ella. hikari nunca la interpreta.

```hikari tsx
import { HkMarkdownRenderer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const prose: CSSProperties = { width: "480px" };
const body = "## Status\n\nThe **registry** is up.\n\n- two regions\n- one drain pending\n\n> Rolled out at 09:14.";

export default () => (
  <div style={prose}>
    <HkMarkdownRenderer content={body} />
  </div>
);
```

```hikari rust
let body = "## Status\n\nThe **registry** is up.\n\n- two regions\n- one drain pending\n\n> Rolled out at 09:14.";
rsx! {
    div { style: "width:480px",
        MarkdownRenderer { content: body.to_string() }
    }
}
```

`linkContext` es una etiqueta opaca por superficie que viaja en cada activación de enlace — el coordinador del anfitrión acota con ella su resolución. hikari nunca la interpreta.

### Imágenes y enlaces multimedia

Una imagen del texto, o un enlace cuyo destino se lee como archivo multimedia por su extensión (png/jpg/gif/webp/avif/svg/bmp, mp4/webm/mov/m4v/mkv, mp3/wav/ogg/m4a/aac/flac, pdf/docx/doc/pptx/ppt/xlsx/xls), dispara `mediaActivate` con `{ kind, src }` cuando el anfitrión escucha — la entrada multimedia del informe lo abre en un visor, una ventana de adjuntos, o donde el anfitrión decida. Sin receptor no cambia nada: una imagen suelta no tiene comportamiento por defecto, una imagen dentro de un enlace y un enlace multimedia vuelven a la ruta de enlace ordinaria, y un enlace simple pasa siempre por el coordinador. El tipo se juzga solo por la extensión; el renderizador nunca solicita el destino.

```hikari tsx
import { HkMarkdownRenderer } from "@celestia-island/hikari";
import { ref } from "vue";

type Media = { kind: "image" | "video" | "audio" | "document"; src: string };

export default () => {
  const opened = ref<Media | null>(null);
  const content = "![chart](https://picsum.photos/320/180) and [clip](https://example.test/clip.mp4)";
  return (
    <div>
      <HkMarkdownRenderer content={content} onMediaActivate={(m) => (opened.value = m)} />
      <p>{opened.value ? `${opened.value.kind}: ${opened.value.src}` : "Click an image or a media link"}</p>
    </div>
  );
};
```

## El subconjunto de Rust, y qué deja fuera

Los bloques que soporta el espejo son encabezados ATX `#`…`######`, código en fences con cadena de información (` ``` ` o `~~~`), tablas GFM con fila de cabecera y de delimitadores, listas `-` / `*` / `+` y `1.`, citas `>`, las tres formas de regla horizontal y párrafos. En línea soporta `**strong**`, `*em*`, `~~strike~~`, `` `code` ``, `[text](href)`, `![alt](src)` y un salto de línea desnudo como `<br>`.

Lo que deliberadamente no hace: énfasis con guiones bajos (nunca adivinado, así que `snake_case` sigue literal), bloques anidados dentro de elementos de lista (un marcador sangrado empieza un hermano), encabezados setext, enlaces de referencia, notas al pie, listas de tareas, paso de HTML (escapado, nunca analizado) y coloreado de highlight.js (sin motor de gramática: la clase `hljs` se emite igualmente para que el CSS del host pueda colorearlo). Los marcadores de alineación de tabla se analizan pero no se emiten.

La seguridad difiere en mecanismo, no en intención: el espejo no corre ningún saneador porque nunca emite marcado controlado por quien llama —toda cadena de quien llama pasa por `md_escape`, los lenguajes de los fences están en lista blanca con la propia regla de Vue `[a-zA-Z0-9+#._-]{1,32}`, y todo destino de enlace e imagen pasa por `markdown_sanitize_url`, que rechaza esquemas activos (`javascript:`, `vbscript:`, `data:`, `file:`, `blob:`) tras plegar espacios en blanco y mayúsculas—. Un destino rechazado se renderiza como texto literal, nunca como ancla.

Si escribe una instantánea de Rust que dependa de una construcción fuera de ese subconjunto, las dos vistas previas no coincidirán; la tabla de arriba es la lista contra la que comprobar.

```hikari rust
let body = "# Registry\n\n| Region | State |\n| --- | --- |\n| eu | up |\n| ap | drain |\n\n```rust\nlet n = 1;\n```";
rsx! {
    div { style: "width:480px",
        MarkdownRenderer { content: body.to_string() }
    }
}
```

## Streaming, carga y modo plano

Un cuerpo que llega a trozos es el caso de streaming, y es donde el componente de Vue no es un `innerHTML` fino. Cada trozo solía correr todo el conducto —análisis, saneado, el barrido de URLs, un reemplazo de innerHTML, un remontaje completo de mermaid—, que es trabajo O(n·L) para O(L) de texto visible. Los trozos que caen dentro de una ventana de 50 ms ahora colapsan en un único análisis contra las props más recientes: el borde inicial renderiza de inmediato cuando el renderizador está ocioso, un cambio dentro de la ventana se difiere a su final, y el borde final garantiza que el último trozo siempre se renderice. Un análisis más nuevo gana siempre a uno más viejo que termina tarde.

Los diagramas de mermaid sobreviven a un re-análisis siendo **reutilizados**, no reconstruidos: un fence cuyo texto no cambió entrega su diagrama vivo montado al nuevo cuerpo, así que un cuerpo que crece un párrafo posterior no recompone todos los diagramas de arriba.

`loading` echa un velo de indicador sobre el cuerpo. `plain` omite el markdown del todo y escapa la fuente entera en un único `<pre>`: el modo correcto para un registro o una carga en crudo.

```hikari tsx
import { HkMarkdownRenderer } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const prose: CSSProperties = { width: "480px" };
const chunks = ref(["## Deployment\n\n", "Building the image…\n\n", "Done: **v42** is live."]);

export default () => (
  <div style={prose}>
    <HkMarkdownRenderer content={chunks.value.join("")} loading />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:480px",
        MarkdownRenderer { content: "plain log line\nsecond line".to_string(), plain: true }
        MarkdownRenderer { content: "## Deployment\n\nDone: **v42** is live.".to_string() }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `content` | `String` | — | ✓ |
| `loading` | `Boolean` | `false` | — |
| `plain` | `Boolean` | `false` | — |
| `inlineChips` | `Boolean` | `false` | — |
| `linkContext` | `String` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `mediaActivate` | <code>{ kind: "image" &#124; "video" &#124; "audio" &#124; "document"; src: string }</code> |

### Rust

**Propiedades** — `MarkdownRenderer`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `content` | `String` | `""` | The markdown source (Vue: required). |
| `plain` | `bool` | `false` | Plain-text mode: escape the whole source into one `<pre>` (`data-plain`). |
| `loading` | `bool` | `false` | Show the loading veil over the body (`data-loading`). |
| `inline_chips` | `bool` | `false` | Opt-in inline chip pass: `{{ token }}` fill-template tokens and `@level/name` / bare `@name` asset references inside literal text render as `.hk-tpl-chip` spans (refs carry `data-ref`). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accesibilidad

- La salida es prosa corriente en elementos de bloque —los encabezados siguen siendo encabezados, las listas listas, las tablas tablas—, así que un usuario de lector de pantalla navega el cuerpo renderizado por encabezado y por tabla, no por posición.
- El coordinador de enlaces intercepta toda activación de ancla, incluidos los clics modificados; las anclas conservan su `href`, así que la tecnología de asistencia las sigue anunciando como enlaces y ofrece «abrir en nueva pestaña», y el coordinador decide a dónde va de verdad.
- Un destino peligroso no es un ancla en absoluto: es un span que lleva el texto del enlace y un `title` que dice que el enlace se quitó, así que el texto no se pierde y la acción insegura no se ofrece.
- Los bloques de código y los desplazadores de tabla toman las barras de desplazamiento de superposición de la casa, que no roban el orden de tabulación; una tabla ancha se desplaza dentro de su propio marco en lugar de empujar la página de lado.
- `loading` renderiza un velo de indicador sobre el cuerpo mientras el contenido se queda en el DOM, así que el texto no parpadea entre trozos; `[D]` el espejo de Rust renderiza el mismo velo pero su contenido es una única pasada determinista, así que no hay nada que transmitir.
- Un fence de mermaid sin un motor registrado —y todo fence bajo el espejo de Rust— es un `<pre><code>` simple, anunciado como código, que es el respaldo honesto en lugar de un marco vacío.

## Componentes relacionados

- [MarkdownEditor](./markdown-editor.md) — el editor de dos paneles cuyo panel de vista previa monta este renderizador.
