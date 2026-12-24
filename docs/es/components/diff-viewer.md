---
title: Visor de diferencias
icon: file-diff
component:
  layer: layer3
  group: docs-code
  order: 520
  vue: HkDiffViewer
  rust: DiffViewer
---

# DiffViewer Visor de diferencias

`HkDiffViewer` renderiza un diff unificado como **grupos de hunks plegables**. Analiza el diff en hunks, dibuja cada hunk como una tarjeta plegable, y escamotea las regiones sin cambios entre hunks en filas expandidoras, así que un cambio siempre se ve en su vecindario en lugar de como un `<pre>` plano de líneas teñidas.

El contenido sin cambios no forma parte de un diff, así que la expansión es asíncrona en el lado de Vue: pase `loadContext(start, count)` (base 1, numeración del lado nuevo) y el componente pide las líneas ocultas a demanda por el transporte que monte el host. Sin él, las filas expandidoras se renderizan como divisores estáticos. Los fallos se renderizan en línea y el siguiente clic reintenta.

- Una muestra de código es [MarkdownRenderer](./markdown-renderer.md); un diff es un cambio, y este componente es el único que analiza uno.
- Una vista lado a lado no es una función de Vue: el espejo incluye `diff_split_rows` como extensión del lado de Rust que empareja cada tirada de borrados con la tirada de adiciones que la sustituye.
- Ambas formas comparten la misma semántica de analizador (`parse_unified_diff` / `compute_gaps` son portes directos de `diffParse.ts`), así que un diff que se analiza en una se analiza en la otra.

## Importación

```tsx
import { HkDiffViewer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DiffViewer, DiffLineKind, DiffContextLine
use hikari_components::prelude::*; // DiffViewerProps, rsx!, VNode
```

`HkDiffViewer` es la exportación por defecto del barrel para el módulo. `DiffViewer` es una función simple en la raíz del crate, `DiffViewer(DiffViewerProps { … })`; `DiffViewerProps` está en el prelude mientras las formas de fila/línea (`DiffLineKind`, `DiffContextLine`) son nombres de la raíz del crate.

## Hunks, huecos y la reserva en crudo

El texto del diff pasa por `parseUnifiedDiff`: las cabeceras de fichero se saltan, las cabeceras de hunk (`@@ -a,b +c,d @@` con una sección opcional) se analizan, y cada línea de cuerpo se clasifica como contexto, adición (`+`) o borrado (`-`). Los números de línea antiguo y nuevo se rastrean por separado y son base 1; un ancla de hunk de recuento cero sigue la regla habitual del diff unificado; el CRLF se tolera; un hunk que se topa con una línea desconocida termina ahí en lugar de hacer fallar el documento entero.

De los hunks analizados, `computeGaps` deriva las **regiones sin cambios** entre ellos, y `totalLines` (el recuento actual de líneas del lado nuevo) es lo que deja existir al último hueco: sin él no hay región final. Cada hueco conoce el hunk al que precede, si ancla al principio o al final de ese vecindario, y cuántas líneas contiene.

Si la entrada **no produce ningún hunk**, el componente no renderiza nada: degrada a un `pre.hk-diff-viewer__raw` que guarda el diff tal cual, así que un pegado inanalizable sigue siendo texto legible en lugar de una caja vacía.

```hikari tsx
import { HkDiffViewer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };
const diff = [
  "--- a/src/lib.rs",
  "+++ b/src/lib.rs",
  "@@ -1,3 +1,4 @@",
  " fn main() {",
  '-    println!("old");',
  '+    println!("new");',
  "+    let x = 1;",
  " }",
].join("\n");

export default () => (
  <div style={frame}>
    <HkDiffViewer diff={diff} totalLines={9} />
  </div>
);
```

```hikari rust
let diff = concat!(
    "diff --git a/src/lib.rs b/src/lib.rs\n",
    "--- a/src/lib.rs\n",
    "+++ b/src/lib.rs\n",
    "@@ -1,3 +1,4 @@\n",
    " fn main() {\n",
    "-    println!(\"old\");\n",
    "+    println!(\"new\");\n",
    "+    let x = 1;\n",
    " }\n",
);
rsx! {
    div { style: "width:520px",
        DiffViewer { diff: diff.to_string(), total_lines: Some(9) }
    }
}
```

Ambas tarjetas renderizan la misma cabecera de hunk (`@@ -1,3 +1,4 @@` con las estadísticas `+2` / `−1`), las mismas cinco líneas con sus dos canales y sus signos `+` / `−` / en blanco, y el mismo separador final `5 unchanged lines`, porque `total_lines` / `totalLines` vale `9` y el hunk cubre cuatro de ellas. El separador final es aquí un `div` **estático** (no se pasó ningún manejador de expansión), que es el valor predeterminado honesto.

## Plegado, expansión y el mapa de desplazamiento

`contextChunk` (40 por defecto) es cuántas líneas revela un clic de expansión. La máquina de estados de un hueco en el lado de Vue es `idle` → `loading` → o más filas reveladas (o `failed`, que se renderiza en línea y hace que el siguiente clic reintente). Las cabeceras de hunk son botones: pulsar una pliega o despliega el cuerpo de ese hunk, y la cabecera es el único cromo de un hunk: no lleva extensión de documento.

`scroll-map` se emite en el lado de Vue precisamente para que un diff pueda impulsar un contenedor de desplazamiento con honestidad: las unidades de documento del mapa son **líneas del fichero del lado nuevo** (las filas borradas no llevan ninguna: no existen en el fichero actual), sus unidades de DOM son píxeles medidos de las filas que se renderizan, y el total es **invariante al plegado**, así que expandir una región mueve su extensión del peldaño del separador a filas reales sin cambiar el documento. Enlácelo a los `mapSegments` de un contenedor de desplazamiento y la barra de desplazamiento sigue siendo un mapa de todo el fichero, plegado lo que esté plegado.

```hikari tsx
import { HkDiffViewer } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "560px" };
const diff = [
  "@@ -1,2 +1,2 @@",
  "-const mode = \"demo\";",
  "+const mode = \"live\";",
  " export default mode;",
  "@@ -40,2 +40,2 @@",
  "-// legacy note",
  "+// current note",
  " export const done = true;",
].join("\n");

export default () => (
  <div style={frame}>
    <HkDiffViewer
      diff={diff}
      totalLines={80}
      contextChunk={20}
      loadContext={(start: number, count: number) => {
        void start;
        return Array.from({ length: count }, () => "");
      }}
    />
  </div>
);
```

```hikari rust
let diff = concat!(
    "@@ -1,2 +1,2 @@\n",
    "-const mode = \"demo\";\n",
    "+const mode = \"live\";\n",
    " export default mode;\n",
    "@@ -40,2 +40,2 @@\n",
    "-// legacy note\n",
    "+// current note\n",
    " export const done = true;\n",
);
rsx! {
    div { style: "width:560px",
        DiffViewer {
            diff: diff.to_string(),
            total_lines: Some(80),
            collapsed: Some(vec![1]),
            on_toggle_hunk: Some(event_handler(|_index: usize| {})),
            on_expand_gap: Some(event_handler(|_start: usize| {})),
        }
    }
}
```

La tarjeta de Rust renderizada lleva dos hunks y dos separadores de hueco interactivos (`37 unchanged lines` entre ellos, `39 unchanged lines` después del segundo, que `total_lines: 80` hace existir), y las dos tarjetas muestran las dos mitades de la interacción. La tarjeta de Rust pasa `collapsed: Some(vec![1])`, así que su **segundo hunk está plegado**: solo se pinta la cabecera, con `aria-expanded="false"`, y el primer hunk conserva su cuerpo con `aria-expanded="true"`. También cablea `on_toggle_hunk` y `on_expand_gap`, que es lo que hace que sus separadores de hueco sean `button`s reales con `data-state="idle"` en lugar de divs estáticos. La tarjeta TSX muestra la mitad asíncrona: con `loadContext` presente los mismos separadores son pulsables y el componente recupera las líneas ocultas.

**[D] el estado de plegado es una prop en Rust y un `Set` en Vue, y la búsqueda pasa a ser una lista.** Vue guarda `collapsedHunks` en un `ref<Set<number>>` y posee el ciclo de vida de la búsqueda (los estados `loading` / `failed` pertenecen al viaje de ida y vuelta). El espejo no tiene estado de señal, así que `collapsed: Option<Vec<usize>>` es el estado de plegado (`None` = todos los hunks abiertos), `on_toggle_hunk` informa del índice que hay que voltear, y el buscador asíncrono más `contextChunk` se sustituyen por una **lista `revealed` controlada**: el host busca y devuelve las líneas como `DiffContextLine { new_no, text }`, y el espejo decide dónde renderizarlas por su número de línea del lado nuevo dentro de cada hueco. El separador de hueco tiene por lo tanto solo dos estados: `idle` y revelado; no hay `loading` ni `failed` porque el espejo no hace ninguna petición.

**[D] sin resaltado de sintaxis en Rust.** `language` es una prop solo de Vue; el espejo no tiene motor de gramática y no lo modela, así que el texto de línea es un nodo de texto simple (escapado por tairitsu, nunca `innerHTML`). Vue resalta de forma perezosa mediante la infraestructura compartida `useHighlight` y recolorea las filas una vez que la gramática llega, con una memo claveada por `(language, text)` que se descarta cuando llega el módulo wasm.

**[D] sin `scroll-map` en Rust.** La emisión es un mapa de *píxeles medidos* para un contenedor de desplazamiento; sin motor de disposición no hay nada que medir. Un host de Rust que necesite una barra de desplazamiento proporcional la construye a partir de `total_lines` y los rangos de hunk.

**[D] sin `annotations` en Rust.** La insignia del margen es una affordance interactiva para un consumidor que posee un modelo de discusión (qué líneas llevan hilos, cuántos y cuáles requieren atención); el espejo renderiza un diff y no tiene tal modelo que consultar. Un host de Rust que la necesite compone la insignia fuera del espejo.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `diff` | `String` | — | ✓ |
| `language` | `String` | `""` | — |
| `totalLines` | `Number` | `null` | — |
| `contextChunk` | `Number` | `40` | — |
| `loadContext` | `Function` | `null` | — |
| `annotations` | <code>Object as PropType&lt;Record&lt;string, DiffAnnotation&gt; &#124; null&gt;</code> | `null` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `scroll-map` | <code>OverlayScrollMapSegment[] &#124; null</code> |
| `line-click` | `DiffLineClick` |

### Rust

**Propiedades** — `DiffViewer`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `diff` | `String` | `""` | Unified-diff text (file headers allowed; they are skipped). |
| `total_lines` | `Option<usize>` | `None` | Current (new-side) line count; enables the trailing collapsed region. |
| `collapsed` | `Option<Vec<usize>>` | `None` | Controlled collapsed hunk indexes (`None` = every hunk open). |
| `revealed` | `Vec<DiffContextLine>` | `[]` | Context lines the host has already revealed, grouped into a gap by their new-side line number. |
| `on_toggle_hunk` | `Option<EventHandler<usize>>` | `None` | A hunk head was clicked (its index). |
| `on_expand_gap` | `Option<EventHandler<usize>>` | `None` | A gap divider was clicked (the gap's new-side start). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accesibilidad

- La cabecera de un hunk es un `<button>` con `aria-expanded` —`"true"` mientras el cuerpo está abierto, `"false"` mientras está plegado— y su contenido es el texto del rango más las estadísticas `+n` / `−n`, así que el nombre anunciado se lee como `@@ -1,3 +1,4 @@ +2 −1`. El estado de plegado se declara por lo tanto, no solo se pinta.
- El cheurón sigue al estado (abajo cuando está abierto, a la derecha cuando plegado) y es decoración; nada depende de verlo.
- Los números de línea son `<span>`s simples, uno para el lado antiguo y uno para el nuevo, con un span vacío donde un lado no tiene número (un borrado no tiene línea nueva). Se leen como texto en orden de documento, así que un lector de pantalla oye `2`, *(vacío)*, `−`, `println!("old");` para un borrado: el canal de signo es lo que lleva el significado.
- Los separadores de hueco son `<button>`s cuando son interactivos y `<div>`s cuando son estáticos. La etiqueta es el único texto (`5 unchanged lines`), así que un separador accionable anuncia su recuento y nada sobre qué hace pulsarlo; mantenga el contexto circundante («load more context») en el host si esa distinción importa. El icono de dentro es decorativo.
- La reserva de entrada inanalizable es un `<pre>` con el diff en crudo: sin roles, sin elementos interactivos, plenamente legible como texto plano.
- Las cabeceras de hunk, los separadores de hueco interactivos y cada insignia de anotación son enfocables; las filas mismas no son paradas, así que un fichero largo es un número razonable de paradas en vez de una por línea. Un lector de pantalla oye la etiqueta de la insignia entre el número de línea y el signo.
- El mapa de desplazamiento (Vue) es un canal de datos, no una función de accesibilidad: mejora la honestidad de la barra de desplazamiento para usuarios videntes y no añade nada al árbol de accesibilidad.

## Componentes relacionados

