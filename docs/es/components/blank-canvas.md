---
title: Lienzo en blanco
icon: eraser
component:
  layer: layer3
  group: canvas-visualization
  order: 210
  vue: HkBlankCanvas
  rust: BlankCanvas
---

# BlankCanvas Lienzo en blanco

`HkBlankCanvas` es la vista base para un montaje a sangre: una caja del host al 100% × 100%, una barrera de preparado por tamaño, señales de redimensionado y de desmontaje, y una capa de superposición dibujada por encima del montaje. El componente **no dibuja nada** propio —ni fondo, ni cuadrícula, ni estado vacío, ni llamada a la acción—, y eso es exactamente lo que lo convierte en base de lienzo en lugar de panel.

- Recurra a él cuando una vista *sea* un lienzo y nada más: un gemelo 3D entrega toda la superficie a un renderizador de three.js, un editor incrustado la entrega a lo que el host incruste. La forma de esas vistas no es una disposición que esta biblioteca deba modelar.
- La barrera de tamaño existe por un fallo concreto: inicializar un contexto WebGL (o un editor) contra un elemento de 0 × 0 es la causa del parpadeo de «el primer fotograma está mal, luego se asienta». Esperar un fotograma a que se asiente la disposición es más barato que reconstruir la superficie.
- Una cámara sobre contenido de nodos es [NodeCanvas](./node-canvas.md); un grafo de cajas cableadas es [Board](./board.md). Ambas son superficies ricas: esta es la caja vacía que hay debajo.

## Importación

```tsx
import { HkBlankCanvas } from "@celestia-island/hikari";
import type { BlankCanvasSize } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // BlankCanvas, BlankCanvasSize, BlankCanvasEvent
use hikari_components::prelude::*; // BlankCanvasProps, rsx!, VNode
```

`BlankCanvasSize` es `{ width, height }` en píxeles CSS enteros y se exporta desde ambos lados. En Rust el espejo es una función simple, `BlankCanvas(BlankCanvasProps { … })`.

## Las tres capas

El renderizado son exactamente tres elementos:

```text
div.hk-blank-canvas [aria-label] [data-ready]
  div.hk-blank-canvas-mount        ← the full-bleed target your renderer measures
    {default slot}
  div.hk-blank-canvas-overlay      ← chrome ABOVE the mount
    {overlay slot}
```

El montaje es `position: absolute; inset: 0` dentro de una raíz `position: relative`, así que el renderizador del host puede dimensionarse a partir de la caja del elemento sin que el componente aporte ninguna disposición propia. La superposición es `inset: 0` con `pointer-events: none` en la capa y `pointer-events: auto` reactivado en cada hijo directo: tarjetas de dispositivo, líneas guía y paneles de HUD se sitúan sobre el lienzo mientras el lienzo sigue recibiendo gestos entre ellos.

```hikari tsx
import { HkBlankCanvas } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "200px" };
const surface: CSSProperties = { background: "#101418", color: "#8b949e", display: "grid", placeItems: "center" };
const badge: CSSProperties = {
  position: "absolute",
  top: "12px",
  left: "12px",
  padding: "4px 8px",
  background: "#1d232c",
  color: "#c9d1d9",
  borderRadius: "6px",
  fontSize: "12px",
};

export default () => (
  <div style={frame}>
    <HkBlankCanvas
      ariaLabel="Scene preview"
      v-slots={{
        default: () => <div style={surface}>Renderer mounts here</div>,
        overlay: () => <span style={badge}>HUD</span>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:200px",
        BlankCanvas {
            aria_label: Some("Scene preview".to_string()),
            ready: true,
            children: rsx! {
                div { style: "background:#101418;color:#8b949e;display:grid;place-items:center",
                    "Renderer mounts here"
                }
            },
            overlay: Some(rsx! {
                span { style: "position:absolute;top:12px;left:12px;padding:4px 8px;background:#1d232c;color:#c9d1d9;border-radius:6px;font-size:12px",
                    "HUD"
                }
            }),
        }
    }
}
```

La forma de `children` es la regla de slot rsx de este componente: `BlankCanvasProps::children` es el único campo sin valor predeterminado, así que es `Option<Element>` en el cable y toma un bloque `rsx!` desnudo. El `overlay` toma `Some(…)`, porque se declara `Option<Element>`. Las dos tarjetas *no* son el mismo diagrama: la de Vue muestra un marcador de posición renderizado por el slot dentro del montaje más una insignia de superposición, y el espejo de Rust solo reaparece en la sección siguiente, porque el contenido de un slot allí es marcado del host en lugar de una función del componente.

## La barrera de preparado y la contabilidad del tamaño

Vue guarda un ref `ready` y lo cambia en la primera medición distinta de cero. Su tabla de decisión `publish()` es corta y el espejo la exporta como funciones puras para que un host que corra su propio observador alcance decisiones idénticas byte a byte:

| Situación | Qué ocurre |
| --- | --- | --- |
| no preparado, medido 0 en cualquiera de los ejes | nada; reintentar en la siguiente lectura |
| no preparado, medido distinto de cero | fijar `ready`, llamar a `onMount(el, size)` **una vez** |
| preparado, tamaño sin cambios | nada |
| preparado, tamaño cambiado | guardarlo, llamar a `onResize(size)` |

`blank_canvas_measure(width, height)` redondea con la semántica de `Math.round` (medio hacia +∞), así que una caja de 10.5px se lee 11 en ambos lados en lugar del 10 por defecto de Rust, medio alejado de cero. `blank_canvas_publish(ready, previous, next)` es la tabla de arriba sin los efectos secundarios, `blank_canvas_size_after` es la mitad de «solo guardar una caja cambiada», y `blank_canvas_has_size` es la prueba de distinto de cero.

La barrera se publica como `data-ready`: Vue escribe `data-ready=""` una vez preparado y omite el atributo antes, y el espejo hace lo mismo mediante `blank_canvas_data_ready`.

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;height:160px",
        BlankCanvas {
            ready: false,
            aria_label: Some("Mount before measurement".to_string()),
            children: rsx! {
                div { style: "background:#161b22", "0 x 0: gated" }
            },
        }
        BlankCanvas {
            ready: true,
            aria_label: Some("Mount after measurement".to_string()),
            children: rsx! {
                div { style: "background:#161b22", "measured: ready" }
            },
        }
    }
}
```

Las dos cajas son idénticas salvo por `data-ready`, que es en lo que se basa el CSS de un host para ocultar una superficie hasta que tenga un tamaño real. Vue nunca deja definir `ready`: se deriva; el espejo lo expone como prop precisamente porque no tiene observador propio.

## Qué está espejado y qué es del host

El componente de Vue posee el ciclo de vida: `onMounted` programa un `requestAnimationFrame` y un `ResizeObserver`, `publish()` dispara las devoluciones de llamada `onMount` / `onResize`, y `onBeforeUnmount` desconecta el observador y dispara `onUnmount` **solo si** la barrera se había abierto (una superficie que nunca se inicializó no tiene nada que desechar).

El espejo no puede guardar ese estado ni alcanzar un observador, así que la división es:

- **Sin props `onMount` / `onResize` / `onUnmount`.** El host posee el observador que las dispararía; una prop que nunca puede dispararse sería un canal muerto. Lo que el espejo *sí* incluye es la tabla de decisiones de arriba, para que el observador del host y el de Vue coincidan.
- **`expose({ size, ready, measure })` no tiene equivalente en Rust.** En Vue se lee la caja mediante un ref de plantilla; en Rust se guarda el `BlankCanvasSize` que produjo la propia medición y se pasa `ready` hacia abajo desde él.
- **Las props son `aria_label` / `children` / `overlay` / `ready`**: el `ariaLabel` de Vue, su slot predeterminado, su slot `overlay` y su ref `ready` interno.

Los valores `BlankCanvasSize` de Vue se redondean antes de llegar a una devolución de llamada, así que un host que guarde el ancho en crudo de `getBoundingClientRect()` recibe un número fraccionario en un lado y un entero en el otro. Redondee primero; `blank_canvas_measure` es la función que lo hace.

Dos hosts llegan al mismo veredicto a través de la tabla exportada: medir una caja de 640×360 en una superficie aún no preparada da `blank_canvas_publish(false, size(0,0), size(640,360))` → el evento de montaje, y una lectura posterior de 640×361 da el evento de redimensionado; un 0 en cualquiera de los ejes no da nada en absoluto. Un host que corra su propio observador reproduce por lo tanto el comportamiento de Vue sin copiar sus cierres.

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;height:180px",
        BlankCanvas {
            ready: true,
            aria_label: Some("Editor surface".to_string()),
            children: rsx! {
                div { style: "background:#0d1117;color:#58a6ff;display:grid;place-items:center", "Editor" }
            },
            overlay: Some(rsx! {
                div { style: "position:absolute;bottom:8px;right:8px;color:#8b949e;font-size:12px", "100%" }
            }),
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
| `onMount` | <code>Function as PropType&lt;((el: HTMLElement, size: BlankCanvasSize) =&gt; void) &#124; undefined&gt;</code> | `undefined` | — |
| `onResize` | <code>Function as PropType&lt;((size: BlankCanvasSize) =&gt; void) &#124; undefined&gt;</code> | `undefined` | — |
| `onUnmount` | <code>Function as PropType&lt;(() =&gt; void) &#124; undefined&gt;</code> | `undefined` | — |
| `ariaLabel` | `String` | `undefined` | — |

### Rust

**Propiedades** — `BlankCanvas`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `ready` | `bool` | `false` | The gate state (Vue's `ready` ref): true once the mount element has been measured at a non-zero size. |
| `aria_label` | `Option<String>` | `None` | Accessible name for the mount region (Vue `ariaLabel`; omitted when unset). |
| `children` | `Element` | `(empty)` | The mount content (Vue: the default slot) — what the host renders on the surface, or the element its renderer takes over. |
| `overlay` | `Option<Element>` | `None` | The overlay content (Vue: the `overlay` slot): DOM drawn ABOVE the mount. |

<!-- api:end -->

## Accesibilidad

- La raíz es un div simple. `ariaLabel` pasa a ser su `aria-label`, pero un div sin rol **no** es una región con nombre: la tecnología de asistencia ignorará en su mayor parte la etiqueta. Si la superficie debe ser un referente, envuélvala en un referente `<main>` / `<section>` o dé un rol al envoltorio; la etiqueta sola no basta.
- El componente no aporta ningún elemento enfocable ni parada de tabulación. Cualquier recurso de teclado es del host.
- La capa de superposición es `pointer-events: none` con reactivación por hijo, que es una regla de prueba de impacto y no una regla de accesibilidad: los hijos de la superposición siguen en el orden de tabulación, así que un HUD construido aquí debe gestionar su propio foco y no debe tragarse los gestos de teclado del lienzo.
- El montaje no tiene `role="application"`, así que los lectores de pantalla se quedan en modo de navegación sobre él. Un renderizador que implemente su propio modelo de teclado debería anunciarse como tal por el host, no por esta caja.
- Nada anuncia la transición a preparado. Un host que reaccione a `onMount` iniciando una carga debería anunciar el resultado él mismo; `data-ready` es un gancho de estilización, no una región viva.

## Componentes relacionados

- [NodeCanvas](./node-canvas.md) — la superficie de cámara sobre contenido; el siguiente paso desde un montaje en blanco.
