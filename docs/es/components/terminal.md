---
title: Terminal
icon: terminal
component:
  layer: layer3
  group: docs-code
  order: 510
  vue: HkTerminal
  rust: Terminal
---

# Terminal Terminal

`HkTerminal` es la superficie de renderizado de terminal de la biblioteca: posee todo el ciclo de vida de xterm.js —creación, ajuste, decodificación de protocolos de imagen, tematizado desde los canales de tema de hikari y liberación— y te entrega los **datos** a ti. Alimentas bytes por el asa `write` expuesta (el paso directo de `Uint8Array` mantiene intactos los UTF-8 partidos y las cargas APC / SIXEL / kitty) y escuchas `data` / `resize` para impulsar tu transporte. Es un componente rico de la clase de `HkMarkdownRenderer`, no un envoltorio fino.

La forma de Rust, `Terminal`, no es un emulador: wasm32-wasip2 no tiene xterm.js, ni canvas, ni `ResizeObserver`, así que el espejo renderiza la **pantalla** como una superficie orientada a líneas que pinta las líneas comprometidas y aplica el mismo conducto de búfer que aplicaría una pantalla real. Trate las dos como una API con dos modelos de renderizado: la página declara exactamente dónde se separan.

- Un visor de solo lectura de líneas de registro recogidas, con pestañas y controles de pausa/copia/limpieza, es [LogWindow](./log-window.md).
- Una muestra de código que no es una sesión interactiva es [MarkdownRenderer](./markdown-renderer.md); un documento markdown con bloques en fences es `MarkdownRenderer`.
- Este componente posee la superficie (borde, radio, lienzo oscuro). No lo envuelva en una segunda caja con marco: el marco doble fue un defecto reportado.

## Importación

```tsx
import { HkTerminal } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Terminal, TERMINAL_DEFAULT_* constants
use hikari_components::prelude::*; // TerminalProps, rsx!, VNode
```

`HkTerminal` es la exportación por defecto del barrel para el módulo (alias `HTerminal`). `Terminal` es una función simple en la raíz del crate, `Terminal(TerminalProps { … })`, y `TerminalProps` está en el prelude. El lado de Vue depende además de la hoja de estilos propia de xterm (`@xterm/xterm/css/xterm.css`), que el módulo importa él mismo: el host no la carga.

## Props, el asa expuesta y los eventos

Vue: `cols` (80) y `rows` (24) son la rejilla inicial, `autoFit` (verdadero) mantiene la rejilla ajustada a la caja del host mediante `ResizeObserver`, `enableImages` (verdadero) decodifica gráficos kitty / SIXEL / IETF2 IIP en banda, `fontSize` (13) y `fontFamily` (la pila monoespaciada de hikari) fijan la tipografía, `scrollback` (2000) dimensiona el búfer y `cursorBlink` (verdadero) el cursor. `autoFit` y `enableImages` son **solo de montaje**: cambiarlos después de montar no surte efecto, así que defínalos antes de renderizar.

El setup expone un asa imperativa: `write(data: string | Uint8Array)`, `writeln(data)`, `clear()`, `reset()`, `fit()`, `focus()`, `hasSelection()`, `getSelection()`, `getSelectionPosition()`, `clearSelection()`, `paste(data)` y un getter `dimensions` (`{ cols, rows } | null`, nulo antes de montar). Los métodos de selección leen el estado vivo de xterm (`hasSelection()` / `getSelection()` / `getSelectionPosition()` devuelven `false` / `""` / `undefined` si no hay selección), `clearSelection()` la borra y `paste(data)` recorre la ruta de pegado propia de xterm, que devuelve el texto por `data(text)`; el componente nunca toca el portapapeles del navegador. Vuelven dos eventos: `data(text)` para pulsaciones y pegados (UTF-8 tal como emite xterm) y `resize({ cols, rows })` cuando cambia la rejilla, por `autoFit` o por un cambio de opción. Emitir `resize` una segunda vez desde el componente cuando `term.resize()` ya dispara el evento propio de xterm se evita deliberadamente: recibes uno por cambio.

```hikari tsx
import { HkTerminal } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "200px" };

export default () => (
  <div style={frame}>
    <HkTerminal rows={6} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:200px",
        Terminal { lines: vec!["$ cargo test".to_string(), "test result: ok".to_string()], rows: 6, aria_label: Some("Terminal".to_string()) }
    }
}
```

La tarjeta TSX monta un terminal **vacío**: el lienzo de xterm se crea al montar y se queda en blanco hasta que el host escribe en él, que es el fotograma veraz de «aquí hay un terminal». A la tarjeta de Rust se le dan dos líneas comprometidas y las pinta, un `div.hk-terminal-line` cada una, con el cursor en la última. No son la misma imagen porque no son la misma máquina: una es un emulador vivo sin entrada aún, la otra es una instantánea de lo que mostraría una pantalla.

## Tematizado, y de dónde vienen los colores del lienzo

El lienzo es un terminal y se queda **oscuro en todo tema de aplicación**. El fondo y el primer plano valen por defecto una paleta de terminal fija (`#14161a` / `#d6dde6`), la selección `#3b4356` con un sufijo alfa `88`, y el acento del cursor deriva del canal `--color-primary` de hikari. Un terminal claro se trata como panel web, no como terminal. Los hosts reajustan los tres canales de superficie con `--color-terminal-bg` / `--color-terminal-fg` / `--color-terminal-selection`; los canales pueden escribirse como tripletas `r g b` o como colores completos, y el componente vuelve a derivar la paleta cuando cambia la clase o el estilo del elemento documento (el mecanismo que usan las aplicaciones para alternar claro/oscuro).

El espejo no puede leer estilos computados, así que los mismos cuatro canales llegan como props —`background`, `foreground`, `cursor`, `selection`— resueltos mediante `terminal_channel_to_hex` (el `channelToHex` de Vue): una tripleta `r g b` pasa a `#rrggbb`, un color ya completo pasa tal cual, cualquier otra cosa recurre. Salen como propiedades personalizadas de `.hk-terminal`, y solo el cursor se pinta a partir de ellas, porque el lienzo de xterm ya no existe.

```hikari tsx
import { HkTerminal } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "180px", width: "480px" };

export default () => (
  <div style={frame}>
    <HkTerminal rows={8} cols={60} fontSize={12} scrollback={5000} cursorBlink={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:180px;width:480px",
        Terminal {
            lines: vec![
                "$ cargo build --release".to_string(),
                "   Compiling hikari v0.1.0".to_string(),
                "    Finished `release` in 12.4s".to_string(),
            ],
            cols: 60,
            rows: 8,
            scrollback: 5000,
            font_size: 12.0,
            cursor_blink: false,
            foreground: Some("214 221 230".to_string()),
            aria_label: Some("Build log".to_string()),
        }
    }
}
```

La tarjeta de Rust es donde se ve el conducto de búfer: las `lines` pasan por el despojo de ANSI, después por el tope de `scrollback`, después por un ajuste duro a `cols`, y finalmente se pinta la ventana de seguimiento de `rows` líneas. Con `scrollback: 5000` y tres líneas, nada se recorta; con `rows: 8` toda línea está dentro de la ventana. La tripleta `foreground: "214 221 230"` resuelve a `#d6dde6`, el mismo valor que produce la reserva `#d6dde6` de Vue.

## El modelo del espejo: líneas en lugar de un VT

El `Terminal` de Rust es una **pantalla a la que le entregas líneas**, y su lista de deltas es la descripción honesta de la diferencia:

- **`lines` sustituye al `write` imperativo.** Quien llama alimenta líneas comprometidas y el espejo las pinta; `terminal_split_chunk` es el equivalente puro de `write` para un host que tenga trozos crudos de PTY (sobrescritura con CR, retroceso, tabulador, salto de línea, despojo de ANSI), `terminal_trim_scrollback` es la opción `scrollback`, `terminal_wrap_line` el ajuste automático a `cols`, y `terminal_tail_window` la ventana de `autoFit` más seguimiento. Las cuatro son funciones puras.
- **`autoFit` y `enableImages` no son props.** Son comportamientos de DOM solo de montaje sin equivalente en el espejo, y una prop que no cambia nada es peor que una ausente. El pin de seguimiento es `follow: bool` (verdadero por defecto) en su lugar; `autoFit` pasa a ser «pasa la caja en la que renderiza el host».
- **Sin eventos `data` ni `resize`.** No hay teclado: el espejo pinta texto y nunca recoge pulsaciones, así que un host de Rust que necesite entrada posee el campo de entrada y añade las líneas resultantes. `data-cols` / `data-rows` / `data-follow` / `data-cursor-blink` se exponen como atributos para el CSS del host en su lugar.
- **La selección y el pegado son solo de Vue.** `hasSelection()`, `getSelection()`, `getSelectionPosition()`, `clearSelection()` y `paste(data)` solo existen en el asa de Vue: el espejo Rust orientado a líneas no mantiene estado de selección ni recoge entrada, así que no tiene contrapartida.
- **`aria_label` es una adición del lado del espejo.** Vue no tiene tal prop (la pantalla de xterm no es una región con nombre), así que el `role="log"` más `aria_label` del espejo da a un host de Rust un nombre que el lado de Vue nunca tuvo (véase la sección de Accesibilidad).
- **Iconos y glifos:** el cursor es un `span.hk-terminal-cursor` pintado desde el tema resuelto; nada más se dibuja.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `cols` | `Number` | `80` | — |
| `rows` | `Number` | `24` | — |
| `autoFit` | `Boolean` | `true` | — |
| `enableImages` | `Boolean` | `true` | — |
| `fontSize` | `Number` | `13` | — |
| `fontFamily` | `String` | `FAMILY_FALLBACK` | — |
| `scrollback` | `Number` | `2000` | — |
| `cursorBlink` | `Boolean` | `true` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `data` | `string` |
| `resize` | `{ cols: number; rows: number }` |

### Rust

**Propiedades** — `Terminal`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `lines` | `Vec<String>` | `[]` | Committed screen lines (the counterpart of Vue's `write`; feed raw chunks through `terminal_split_chunk` first when needed). |
| `cols` | `usize` | `TERMINAL_DEFAULT_COLS (80)` | Grid columns; hard-wraps the painted lines (Vue default 80). |
| `rows` | `usize` | `TERMINAL_DEFAULT_ROWS (24)` | Grid rows; sizes the follow window (Vue default 24). |
| `scrollback` | `usize` | `TERMINAL_DEFAULT_SCROLLBACK (2000)` | Scrollback cap in lines; `0` lifts the cap (Vue default 2000). |
| `follow` | `bool` | `true` | Pin the viewport to the newest lines (Vue: the fitted grid). |
| `cursor_blink` | `bool` | `true` | Blinking caret (Vue default true). |
| `font_size` | `f64` | `TERMINAL_DEFAULT_FONT_SIZE (13.0)` | Terminal font size in px (Vue default 13). |
| `font_family` | `Option<String>` | `None` | Terminal font family (defaults to the hikari mono stack). |
| `background` | `Option<String>` | `None` | `--color-background` channel (`r g b` triplet or a full color). |
| `foreground` | `Option<String>` | `None` | `--color-text` channel. |
| `cursor` | `Option<String>` | `None` | `--color-primary` channel. |
| `selection` | `Option<String>` | `None` | `--color-selected-bg` channel. |
| `aria_label` | `Option<String>` | `None` | Accessible name for the log region (Vue has no prop; xterm's screen is a labelled region). |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accesibilidad

- **Vue:** xterm renderiza su propio DOM, incluido un `<textarea>` auxiliar oculto que recibe el foco y las teclas: así es como el terminal se opera con teclado. El contenido de pantalla lo expone la propia capa de accesibilidad de xterm, que el componente no anula; tampoco añade etiqueta propia, así que en el lado de Vue el terminal está **sin nombre** salvo que el marcado circundante lo nombre.
- **Rust:** la raíz es `role="log"` («una región viva donde se añade información nueva en un orden significativo») y toma `aria_label` como nombre. Una región `log` se anuncia al actualizarse, lo que es correcto para un registro de compilación y equivocado para una pantalla que un usuario lee línea a línea; considere `aria_label` más un envoltorio no vivo si el contenido no se añade.
- El cursor `span.hk-terminal-cursor` está vacío y no oculto: no aporta texto, así que ni nombra ni contamina nada, pero es un elemento del árbol de accesibilidad sin rol. Es decoración y puede ser `aria-hidden` en el CSS del host.
- En el lado de Rust la ventana pintada es **solo la cola**: con `follow: true` y más líneas que `rows`, las líneas anteriores no están en el DOM en absoluto. Un lector de pantalla no puede por lo tanto alcanzar un historial al que un usuario vidente sí podría desplazarse en la ventana de xterm de Vue. Si el historial completo debe estar disponible, renderícelo fuera del componente o defina `rows` para cubrirlo.
- Las secuencias ANSI se despojan en lugar de interpretarse, así que una gravedad codificada por color en un flujo de PTY llega a un usuario de Rust como texto plano: no se pierde información, pero tampoco sobrevive énfasis alguno.
- Foco: el terminal de Vue es un objetivo de foco real (el textarea auxiliar de xterm) y `focus()` pone ahí el cursor; el espejo de Rust **no tiene ningún elemento enfocable**, así que nunca aparece en el orden de Tab ni intercepta teclas.

## Componentes relacionados

- [LogWindow](./log-window.md) — el visor de registros con pestañas para líneas recogidas, cuando una superficie solo necesita leerse en lugar de escribirse.
