---
title: Diagrama Mermaid
icon: chart-spline
component:
  layer: layer3
  group: docs-code
  order: 642
  parent: markdown-editor
  vue: HkMermaidDiagram
---

# MermaidDiagram Diagrama Mermaid

`HkMermaidDiagram` renderiza una cadena fuente de mermaid como un diagrama real: el análisis produce un modelo de nodos y aristas ya dispuesto, y el modelo se pinta sobre la superficie de tablero de la biblioteca: una cámara de mundo con desplazamiento y zoom, minimapa y controles de zoom opcionales. Pertenece al compuesto del editor de markdown porque [MarkdownRenderer](./markdown-renderer.md) lo monta para los fences ` ```mermaid `.

El componente nunca incluye el analizador. Un host que quiera diagramas instala un motor en `globalThis.hkMermaidParser`, exactamente la misma convención que da resaltado de sintaxis a través de `globalThis.hljs`, y hay un motor de primera parte disponible tras la subruta `@celestia-island/hikari/mermaid`. Sin motor, con un fallo de análisis o con un tipo de diagrama no soportado, la fuente recurre a un bloque de código simple: nunca a una superficie rota.

Esta página es **solo de Vue**: `packages/components/src` no declara ningún `#[component] pub fn MermaidDiagram`, así que no hay instantánea de Rust para él. Todo ejemplo de abajo es un fence TSX.

### Cuándo usarlo

- Recurra a él directamente cuando un host tenga fuente de mermaid que renderice por su cuenta —un documento de diseño, una vista de arquitectura— y no dentro de un cuerpo de markdown.
- Dentro de markdown lo obtiene gratis mediante el renderizador; solo necesita estar al tanto de lo que el host debe registrar.
- La cámara, la escalera de zoom y el minimapa son el contrato del tablero, así que el vocabulario de interacción es el mismo que el de [Board](./board.md); esta página cubre solo las partes específicas del diagrama.

## Importación

```tsx
import { HkMermaidDiagram } from "@celestia-island/hikari";
```

```rust
// No Rust counterpart: `packages/components/src` declares no
// `#[component] pub fn MermaidDiagram`.
```

`source` es el texto mermaid en crudo y es la única entrada obligatoria; el componente lo analiza en cada cambio. El registro de motores no es reactivo: registre al arrancar, antes de que se renderice el primer cuerpo, como un host cablea `hljs`, así que un diagrama montado antes de que exista el motor se queda en su estado de carga hasta que se asienta el módulo del motor y entonces se analiza por sí solo.

## Fuente, motores y la escalera de reserva

El análisis pasa por `getMermaidEngine()`, que lee el global. El resultado es o un documento analizado (nodos, aristas, clases, notas, subgrafos), un `null` de un análisis fallido, o un `null` porque el motor aún no estaba, y esos dos últimos se tratan de forma distinta a propósito. Mientras el módulo del motor sigue cargando, el componente muestra un indicador en lugar de la fuente en crudo; mostrar texto en crudo sería una vista previa deshonesta de un diagrama que está a punto de aparecer. Solo un fallo **asentado** recurre al bloque de código.

Cuando la reserva sí se dispara, se renderiza como una nota enmarcada (o al ras) que contiene la fuente tal cual, así que el contenido nunca se pierde: el lector ve la fuente en lugar de una caja vacía.

El motor carga de forma asíncrona, así que una época reactiva vuelve a ejecutar el análisis cuando se asienta; sin eso, el primer análisis cachearía el fallo para siempre.

```hikari tsx
import { HkMermaidDiagram } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px" };
const source = "graph TD\n  A[Client] --> B[Gateway]\n  B --> C[Registry]\n  B --> D[Logs]";

export default () => (
  <div style={stage}>
    <HkMermaidDiagram source={source} />
  </div>
);
```

## El tablero sobre el que pinta

El modelo dispuesto se convierte en nodos y aristas del tablero: las formas llevan sus propios pintores de contorno —cajas redondeadas, rombos, píldoras, subrutinas, cilindros, hexágonos, paralelogramos, trapecios, banderas y círculos dobles— y las aristas llevan su estilo, anclajes, guiones, puntas de flecha y etiquetas, incluidas las multiplicidades de clase. La tinta de las aristas se fija al 62% del color primario en lugar del valor atenuado predeterminado del tablero, porque las aristas de un diagrama *son* su contenido y tienen que situarse en la misma banda de legibilidad que los bordes de los nodos.

`height: "auto"` (el valor predeterminado) usa la altura sugerida por la disposición, limitada por `maxHeight` (predeterminado `40vh`; `"none"` lo desactiva). Un número o una longitud CSS explícita reemplaza ambos. Los valores predeterminados son deliberadamente legibles: un grafo alto se desplaza con un suelo del 50% en lugar de autoajustarse a una miniatura ilegible, y `fitCap: 1` impide que un diagrama pequeño se amplíe más allá de su tamaño natural.

`framed` (verdadero por defecto) da a un diagrama autónomo su propio borde; una tarjeta incrustada pasa `false` para que la tarjeta externa sea dueña del único marco. `grid` está desactivado por defecto: un diagrama no es un mapa.

```hikari tsx
import { HkMermaidDiagram } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { display: "grid", gap: "12px", width: "480px" };
const source = "sequenceDiagram\n  Alice->>Bob: Hello\n  Bob-->>Alice: Hi";

export default () => (
  <div style={stage}>
    <HkMermaidDiagram source={source} height={240} />
    <HkMermaidDiagram source={source} framed={false} interactive={false} minimap={false} />
  </div>
);
```

## Cromo, interacción y los dos hosts que tiene

`interactive` condiciona los gestos del canvas —arrastrar y hacer zoom con la rueda— mientras que las pulsaciones sobre nodos siguen funcionando en ambos casos. `minimap` activa la visión general completa del tablero (mapa de nodos, rectángulo de ventana en vivo, gesto de desplazamiento y los controles de zoom); `minimapCollapsible` permite que ese mapa se pliegue a su botón de icono estándar, y `minimapFitReserve` impide que la cámara predeterminada aparque nodos debajo de la vista general.

El gobierno del zoom es una escalera de porcentajes en lugar de una escala abstracta: `minZoomPercent` (50), `maxZoomPercent` (200) y `zoomStepPercent` (5) son los escalones, y `fitCap` (1) es el techo del ajuste automático.

Hay dos formas de entrar, y difieren. **Autónomo**, el host monta este componente y posee toda prop. **Dentro de markdown**, [MarkdownRenderer](./markdown-renderer.md) lo monta para cada fence ` ```mermaid ` con `minimap: false` e `interactive: true` —un contexto de informe es un panel de lectura estrecho donde la vista general es ruido— y *reutiliza* un diagrama ya montado cuando un reanálisis encuentra un fence idéntico byte a byte, así que transmitir un cuerpo en streaming no vuelve a disponer todos los diagramas que hay por encima del párrafo que crece.

```hikari tsx
import { HkMermaidDiagram } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px" };
const source = "stateDiagram-v2\n  [*] --> Idle\n  Idle --> Running\n  Running --> [*]";

export default () => (
  <div style={stage}>
    <HkMermaidDiagram
      source={source}
      minimap
      minimapCollapsible
      minZoomPercent={75}
      maxZoomPercent={150}
      zoomStepPercent={25}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `source` | `String` | — | ✓ |
| `minimap` | `Boolean` | `true` | — |
| `minimapCollapsible` | `Boolean` | `true` | — |
| `minimapFitReserve` | `Number` | `MERMAID_DEFAULT_MINIMAP_FIT_RESERVE` | — |
| `interactive` | `Boolean` | `true` | — |
| `grid` | `Boolean` | `false` | — |
| `height` | <code>[Number, String] as PropType&lt;number &#124; "auto"&gt;</code> | `"auto"` | — |
| `maxHeight` | <code>[Number, String] as PropType&lt;number &#124; string&gt;</code> | `MERMAID_DEFAULT_MAX_HEIGHT` | — |
| `minZoomPercent` | `Number` | `MERMAID_DEFAULT_MIN_ZOOM_PERCENT` | — |
| `maxZoomPercent` | `Number` | `MERMAID_DEFAULT_MAX_ZOOM_PERCENT` | — |
| `zoomStepPercent` | `Number` | `MERMAID_DEFAULT_ZOOM_STEP_PERCENT` | — |
| `fitCap` | `Number` | `1` | — |
| `framed` | `Boolean` | `true` | — |

<!-- api:end -->

## Accesibilidad

- Un diagrama renderizado es `role="img"` con un nombre accesible construido a partir del tipo de diagrama y su primera línea de fuente no comentada (`mermaid graph diagram: graph TD`), así que un usuario de lector de pantalla obtiene una identidad para la imagen y el bloque de código no se anuncia como una pila de etiquetas.
- El estado de carga es `role="status"` con nombre «Loading mermaid diagram» y contiene un indicador, así que la espera se anuncia en lugar de aparecer como una caja vacía.
- La reserva es `role="note"` que contiene la fuente en un `<pre><code>`, que se anuncia como código y sigue siendo plenamente legible: un fallo de análisis se degrada a texto en lugar de a nada.
- El canvas es un instrumento de puntero: desplazar y hacer zoom son gestos de arrastre y rueda sin equivalente de teclado, y los controles de zoom que ofrece el minimapa son botones reales con nombre («Zoom in», «Zoom out», «Reset view»). Un lector que no puede usar un puntero puede seguir alcanzando las etiquetas de los nodos como texto a través de la capa de etiquetas del DOM del tablero.
- En un cuerpo de markdown el diagrama se monta como su propia subaplicación dentro del HTML renderizado, así que sus etiquetas participan en el árbol de accesibilidad de la página como cualquier otro contenido; los enlaces propios del renderizador y los nodos del diagrama son vías de activación separadas.

## Componentes relacionados

- [MarkdownRenderer](./markdown-renderer.md) — el renderizador que monta este componente para los fences mermaid, y la página que documenta el registro del motor que un host realiza una vez.
