---
title: Crossfade Fundido cruzado
icon: blend
component:
  layer: layer2
  group: motion
  order: 140
  vue: HkCrossfade
  rust: Crossfade
---

# Crossfade Fundido cruzado

`HkCrossfade` es la disolución en la misma posición: el contenido antiguo se funde mientras el nuevo aparece, en el sitio. Renderiza una cuadrícula de una celda en la que toda generación ocupa esa misma celda, así que las dos se apilan con la misma geometría durante el intercambio: sin compás en blanco entre ellas, sin reflujo lado a lado, y un host dimensionado a su contenido sigue teniendo la altura del más alto de los dos hasta que la salida termina.

- Recurra a él siempre que una clave nombre «qué está en escena» y el cambio deba leerse como una disolución: un cambio de vista o de modo, una tarjeta de autenticación que pasa de una pantalla a otra, un panel de ajustes. Cambie `swapKey` y el intercambio corre; renderice el mismo valor y no pasa nada.
- El intercambio es **opacidad pura, nunca una transformación**. Ese es el contrato del que dependen sus consumidores, y por eso también [DirectionalSwap](./directional-swap.md) existe como componente aparte en lugar de una prop aquí, y por eso un intercambio que cambia de altura necesita [TransitionContainer](./transition-container.md), que envuelve este componente y secuencia el morfismo de la caja a su alrededor.
- Si un panel debe quedarse **montado** mientras otro está en pantalla (un almacén de borradores, un canvas, un socket), la disolución es la herramienta equivocada: use [PaneHolder](./pane-holder.md).

## Importación

```tsx
import { HkCrossfade } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Crossfade, CrossfadePhase
use hikari_components::prelude::*; // CrossfadeProps, rsx!, VNode
```

`Crossfade` es una función simple, `Crossfade(CrossfadeProps { … })`; dentro de `rsx!` la forma de elemento es `Crossfade { … }` y toda prop puede omitirse. El slot predeterminado de la forma de Vue es el campo obligatorio `children` en Rust, y hay un campo que el espejo necesita y Vue no tiene —`previous`, la generación saliente congelada— porque una instantánea no puede capturar un subárbol como el `<Transition>` de Vue puede retener a su propio hijo.

## La disolución, y lo que una instantánea puede mostrar de ella

Un intercambio es una identidad de elemento (`swapKey`) reemplazada por otra dentro de un `<Transition>` en modo predeterminado y **sin `mode`**: esa omisión es todo el componente: `out-in` devolvería un blanco de salida entre las generaciones, e `in-out` apilaría dos copias a opacidad completa. El envoltorio del elemento es un `div.hk-crossfade-item` simple que lleva `data-crossfade-key`, ambos lados corren `--duration-normal` con curva ease-out, y la copia saliente además descarta los eventos de puntero y se marca `inert` / `aria-hidden` para el intercambio.

`appear` disuelve el elemento presente al montar; está desactivado por defecto, porque un primer pintado —un shell, una vista restaurada— nunca debería animar. `tag` elige el elemento host (`div` por defecto) y se aplica tal cual en Vue; el espejo convierte una cadena vacía en `div` para que un nombre de elemento roto nunca pueda renderizarse.

```hikari tsx
import { HkCrossfade } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "360px" };
const view = ref("summary");

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { view.value = view.value === "summary" ? "details" : "summary"; }}>
      Swap view
    </button>
    <HkCrossfade swapKey={view.value}>
      {view.value === "summary"
        ? <p>Summary: three open tasks.</p>
        : <p>Details: the tasks, their owners and their due dates.</p>}
    </HkCrossfade>
    <HkCrossfade swapKey="settings" disabled>
      <p>A synchronous swap: same DOM, no dissolve.</p>
    </HkCrossfade>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:360px",
        button { "data-action": "swap-view", "Swap view" }
        Crossfade {
            swap_key: "summary".to_string(),
            phase: CrossfadePhase::Entering,
            previous_key: Some("details".to_string()),
            previous: Some(rsx! { p { "Details: the tasks, their owners and their due dates." } }),
            children: rsx! { p { "Summary: three open tasks." } },
        }
        Crossfade {
            swap_key: "settings".to_string(),
            disabled: true,
            children: rsx! { p { "A synchronous swap: same DOM, no dissolve." } },
        }
    }
}
```

**La instantánea es un fotograma fijo, y la disolución misma no está en ella.** El fence de Rust de arriba dibuja un momento del intercambio —las dos generaciones en la celda, la congelada bajo la entrante— y la animación que llevaría esos dos fotogramas de opacidad 1 a 0 y de 0 a 1 la impulsa el tiempo de ejecución del host, nunca la instantánea: la instantánea renderiza marcado, no ejecuta transiciones. Lo mismo vale para la disolución de montaje de `appear` y para la secuenciación de entrada descrita abajo; lo que la columna de Rust puede fijar es exactamente lo observable en el DOM en una fase. En la tarjeta de arriba, la segunda generación del primer fundido está preparada en `enter-from` (opacidad 0) mientras la retenida está en `leave-from`, y el segundo fundido es la vía `disabled`: un elemento desnudo, sin fantasma.

## La fase controlada (Rust) frente a los ganchos de Transition (Vue)

Vue impulsa este componente desde su motor `<Transition>` con puerta de rAF: `beforeEnter` / `beforeLeave` arman la ventana de transición informada y el vigilante de bloqueo del intercambio, `afterLeave` los asienta, y la copia saliente se marca inerte al salir. tairitsu no tiene ganchos de transición, así que el espejo convierte ese ciclo de vida en una **prop `phase` controlada** y deja que el host sea el reloj:

- `enter`: un intercambio recién armado: ambas generaciones preparadas en su estado `*-from`.
- `entering`: la disolución concurrente está corriendo: la entrante en `*-enter-to`, la saliente retenida en `*-leave-to`.
- `leaving`: cola del intercambio: solo la generación saliente sigue animando.
- `idle`: nada en vuelo; ninguna clase de transición.

La tabla de clases del espejo para esos estados es el mismo conjunto de clases `hk-crossfade-*` que escribe el Transition de Vue, así que la hoja no necesita un segundo dialecto. Dos props más reproducen vías que Vue toma por su cuenta: `suppressed` es el veredicto del vigilante del host (el `suppress` interno de Vue), y `disabled` / `suppressed` renderizan ambos la generación entrante **desnuda** —sin clases de transición, sin fantasma—, que es exactamente la vía de renderizado degradada de Vue.

**El host impulsa `previous`, y ese es el mayor delta del componente.** El `<Transition>` de Vue mantiene montado el subárbol antiguo hasta `afterLeave`; el espejo no puede fotografiar un subárbol, así que el host pasa la generación congelada como `previous` más `previous_key` y limpia ambos cuando la salida se asienta. Un fantasma existe solo mientras la fase no es `idle` y las dos claves difieren (un regreso a la misma clave, o una clave anterior vacía o ausente, no deja nada) y, como un elemento `previous` ausente sigue renderizando una **caja vacía**, la geometría de la disolución sobrevive a un host que solo conservó la clave.

```hikari tsx
import { HkCrossfade } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkCrossfade swapKey="billing" appear enter-delay={0}>
      <p>Billing address</p>
    </HkCrossfade>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        Crossfade {
            swap_key: "billing".to_string(),
            phase: CrossfadePhase::Idle,
            children: rsx! { p { "Billing address" } },
        }
        Crossfade {
            swap_key: "billing".to_string(),
            previous_key: Some("shipping".to_string()),
            previous: Some(rsx! { p { "Shipping address" } }),
            phase: CrossfadePhase::Enter,
            children: rsx! { p { "Billing address" } },
        }
    }
}
```

Ambas tarjetas son fotos fijas del mismo componente con un estado de diferencia: la primera es una generación asentada, la segunda es el prefotograma de un intercambio. `appear` en el lado de Vue y `phase: Idle` al montar en el lado de Rust son la misma afirmación: «el contenido que está aquí ahora no llegó animándose hacia dentro». El espejo no tiene `appear` en absoluto: un host controlado expresa una disolución de montaje empezando en `Enter` en lugar de `Idle`, y por eso la prop está ausente de su tabla en lugar de ignorada.

## Secuenciación de entrada y el vigilante de bloqueo

`enterDelay` (ms, predeterminado `0`) mantiene el lado de **entrada** a opacidad 0 durante un compás antes de que empiece su fundido, para que un intercambio que cambia de altura pueda fundir primero el contenido antiguo y fundir el nuevo solo cuando la caja esté lista. El retardo aplicado no es un estilo en tiempo de ejecución: viaja como la propiedad personalizada `--hk-crossfade-enter-delay` en el host, que la regla de entrada de la hoja lee después de su `transition` abreviado. La prop misma solo **ensancha los presupuestos propios del componente** —el vigilante y la ventana de transición informada— para cubrir el mantenimiento del peor caso. [TransitionContainer](./transition-container.md) es el componente que de verdad lo impulsa.

La otra mitad de la historia de seguridad es el vigilante de bloqueo del intercambio: el presupuesto es `450ms` (`CROSSFADE_WATCHDOG_MS`) más el `enterDelay` no negativo, que queda por encima de cualquier finalización sana de la disolución. Si el motor se atasca (rAF congelado, así que el elemento saliente nunca puede desmontarse), el barrido retira las clases congeladas, elimina el elemento obsoleto y pasa a renderizado síncrono hasta que el siguiente `swapKey` rearme la transición.

Dos asimetrías que conviene conocer antes de portar un host:

- **La propiedad del retardo se define distinto.** Vue define `--hk-crossfade-enter-delay` en un **ancestro** desde fuera y tiene que reiniciarla a `0ms` tras cada intercambio, o un fundido anidado dentro del slot hereda un compás obsoleto entero. El espejo declara la propiedad en su **propia raíz, a partir de `enter_delay`**: un fundido anidado delimita entonces su propio mantenimiento, y solo el valor exterior del host le llega por herencia.
- **El vigilante es datos, no un temporizador.** En Rust, `crossfade_watchdog_budget_ms`, `crossfade_watchdog_should_remove` (clase de salida congelada **y** una clave de elemento que ya no es la activa) y `crossfade_retains_previous` son el presupuesto, el predicado del barrido y la regla de retención; el host posee el reloj que los ejecuta.

```hikari tsx
import { HkCrossfade } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkCrossfade swapKey={1}>
      <p>A one-line answer, taller box arriving next.</p>
    </HkCrossfade>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        Crossfade {
            swap_key: "detail".to_string(),
            previous_key: Some("summary".to_string()),
            previous: Some(rsx! { p { "The summary that is on its way out." } }),
            phase: CrossfadePhase::Enter,
            enter_delay: 300.0,
            children: rsx! { p { "A longer detail pane, held at opacity 0 until the box has grown." } },
        }
    }
}
```

`enter_delay: 300.0` escribe `--hk-crossfade-enter-delay:300ms` en la raíz propia del espejo y ensancha sus presupuestos a `750ms`: el fotograma fijo es el **prefotograma**: el contenido entrante está en la celda, pintado transparente por `-enter-from`, esperando a que expire el mantenimiento. El ceñido de los no finitos es deliberado: `NaN` / infinitos se leen como sin mantenimiento, así que un número roto nunca puede aparcar el contenido fuera de pantalla.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `swapKey` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | — | ✓ |
| `tag` | `String` | `"div"` | — |
| `appear` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `enterDelay` | `Number` | `0` | — |

### Rust

**Propiedades** — `Crossfade`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `swap_key` | `String` | `""` | Identity of the content on stage (Vue: `swapKey`, <code>String &#124; number</code>; the mirror keeps the string form and stamps it as `data-crossfade-key`). |
| `previous_key` | `Option<String>` | `None` | Key of the generation the host is still holding for the dissolve. |
| `previous` | `Option<Element>` | `None` | The frozen outgoing generation (Vue: the leaving vnode it manages). |
| `phase` | `CrossfadePhase` | `CrossfadePhase::Idle` | The controlled swap phase (see the header delta). |
| `enter_delay` | `f64` | `0.0` | Enter-side hold in ms (`--hk-crossfade-enter-delay`). |
| `disabled` | `bool` | `false` | No dissolve at all: the swap applies synchronously (Vue `disabled`). |
| `suppressed` | `bool` | `false` | The host's watchdog verdict (Vue's internal `suppress`): render the active generation bare until the next swap re-arms. |
| `tag` | `String` | `"div".to_string()` | Host element tag (Vue `tag`, default `div`). |
| `class` | `String` | `""` | Extra class appended after `hk-crossfade`. |
| `children` | `Element` | `(empty)` | The incoming generation's content (Vue: the default slot). |

<!-- api:end -->

## Accesibilidad

- La generación saliente es contenido muerto y se saca de **ambos**, del orden de tabulación y del árbol de accesibilidad: `inert` más `aria-hidden="true"` mientras se disuelve. Sin eso, un lector de pantalla recorre un duplicado obsoleto del panel durante todo el intercambio, y una pulsación de Tab puede aterrizar dentro de una copia que está a punto de desaparecer.
- **El compromiso es el foco.** Un control enfocado dentro del elemento saliente lo desenfoca el navegador en el momento en que aterriza `inert`, un `--duration` antes de lo que habría hecho el desmontaje. Un host que cambia una región en la que el usuario está trabajando debería mover el foco **primero** y luego cambiar `swapKey`.
- **El movimiento reducido conserva la disolución pero la acorta**: bajo `prefers-reduced-motion: reduce` ambas reglas de transición recurren a `--duration-fast` (0,15 s). Un fundido no lleva movimiento, y por eso el intercambio se conserva en lugar de retirarse. Los hosts que gobiernan el conmutador global `html[data-css-animations="0"]` fijan todas las transiciones en su hoja de tema; este componente no añade ninguna variante para ello.
- El elemento host es un `<div>` simple por defecto y no lleva rol, ni nombre, ni semántica viva: anuncie «la vista ha cambiado» usted mismo si el lector depende de oírlo. Nada del componente es enfocable: las paradas de tabulación pertenecen enteramente al contenido del slot.
- `disabled` y la vía `suppressed` del vigilante renderizan un elemento desnudo sin clases de transición, así que no hay ningún estado en el que el contenido sea invisible esperando una animación.

## Componentes relacionados

- [DirectionalSwap](./directional-swap.md) — la misma geometría de una celda más un desplazamiento consciente de la dirección; solo de Vue.
- [TransitionContainer](./transition-container.md) — esta disolución envuelta en un morfismo medido de ancho y alto, para cambios que redimensionan.
- [ListTransition](./list-transition.md) — el hermano de lista con clave: filas que entran, salen y cierran el hueco.
- [PhaseTransition](./phase-transition.md) — el intercambio más antiguo de slot por estado, con un compás `out-in` y un fundido fijo.
- [PaneHolder](./pane-holder.md) — la alternativa cuando los paneles deben quedarse montados en lugar de intercambiarse.
- [Glow](./glow.md) y [Background](./background.md) — los efectos ambientales solo de Rust: movimiento que vive fuera de un componente.
