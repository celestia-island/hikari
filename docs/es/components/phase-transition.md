---
title: PhaseTransition Transición de fases
icon: iteration-ccw
component:
  layer: layer2
  group: motion
  order: 180
  vue: HkPhaseTransition
  rust: PhaseTransition
---

# PhaseTransition Transición de fases

`HkPhaseTransition` es el intercambio de máquina de estados: dele un objeto `state` con un `type`, y renderiza el slot con ese nombre dentro de una transición `mode="out-in"`, con clave en el tipo más el resto del estado. Es la primitiva pequeña y más antigua para «esta superficie tiene fases con nombre y cada fase tiene su propio marcado»: cargando, vacío, error, hecho.

- Recurra a ella cuando las fases ya sean un conjunto cerrado de slots y el marcado de cada fase se escriba por separado. El cambio es un breve fundido con un deslizamiento (`out-in`: la fase antigua se va antes de que llegue la nueva), una fase a la vez.
- **No** es la misma herramienta que [Crossfade](./crossfade.md). Esa mantiene las dos generaciones en una celda y se disuelve con opacidad pura; esta pone clave a los slots y ejecuta un fundido más `translateY` con un compás de salida entre los dos. Si no hay que recortar nada y no quiere ningún compás en blanco, Crossfade es la elección moderna.
- No tiene coreografía de tamaño propia: la caja sigue al contenido propio de la fase. Un intercambio cuya caja deba transformarse es [TransitionContainer](./transition-container.md).

## Importación

```tsx
import { HkPhaseTransition, type PhaseState } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PhaseTransition, phase_transition_key
use hikari_components::prelude::*; // PhaseTransitionProps, rsx!, VNode
```

`PhaseTransition` es una función simple, `PhaseTransition(PhaseTransitionProps { … })`; dentro de `rsx!` toda prop puede omitirse: el nombre de fase y el digest valen por defecto la cadena vacía, y `content` también, que renderiza entonces el envoltorio alrededor de nada. `phase_transition_key` es el ayudante público que construye la clave de transición, así que un host puede fijar la misma derivación de clave fuera del componente.

## Fases, slots y la clave

`state` es `{ type, ... }`. El componente busca el slot llamado `state.type` y lo renderiza con el estado entero como argumento; si el slot no existe renderiza `null`: sin envoltorio, sin error. El contenido renderizado va envuelto en `div.hk-phase-content`, y la clave del envoltorio es `state.type` más un digest JSON de los demás campos, así que un cambio de fase pone nueva clave al nodo y un cambio de campo no relacionado dentro de la misma fase también se la pone.

Como el árbol es `<Transition name="hk-phase" mode="out-in" appear>`, la primera fase se funde al montar (`appear` es incondicional aquí), un cambio ejecuta la salida de la fase saliente antes de la entrada de la fase entrante, y las curvas de la hoja son asimétricas a propósito: rápidas (0.15s) en ambas direcciones, `hk-phase-enter-from` en `translateY(8px)`, `hk-phase-leave-to` en `translateY(-8px)`.

```hikari tsx
import { HkPhaseTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "380px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const phase = ref("loading");

export default () => (
  <div style={frame}>
    <div style={buttons}>
      <button type="button" onClick={() => { phase.value = "loading"; }}>Loading</button>
      <button type="button" onClick={() => { phase.value = "ready"; }}>Ready</button>
      <button type="button" onClick={() => { phase.value = "empty"; }}>Empty</button>
    </div>
    <HkPhaseTransition state={{ type: phase.value, id: "inbox" }}>
      {{
        loading: () => <p>Loading the inbox…</p>,
        ready: () => <p>Twelve messages, two unread.</p>,
        empty: () => <p>Nothing here yet.</p>,
      }}
    </HkPhaseTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:380px",
        button { "data-phase": "loading", "Loading" }
        button { "data-phase": "ready", "Ready" }
        PhaseTransition {
            phase: "ready".to_string(),
            detail: "id:inbox".to_string(),
            content: rsx! { p { "Twelve messages, two unread." } },
        }
    }
}
```

**La instantánea es un fotograma fijo: el fundido y el deslizamiento no están en ella.** La tarjeta de Rust dibuja la fase entrante como se ve entre los dos compases: el envoltorio `hk-phase-content` existe, contiene la `key` y lleva el contenido propio de la fase; las clases `hk-phase-*` y el `translateY` entre ellas pertenecen a un tiempo de ejecución que está ejecutando una transición, que una instantánea no hace. La fila de botones es decoración inerte en la instantánea por la misma razón: una instantánea nunca ejecuta un clic.

## Lo que el espejo de Rust lleva y lo que no

El espejo es una **adaptación**, y su cabecera de archivo lo dice. Tres cosas son distintas por construcción:

- **Sin slots con nombre.** el rsx de tairitsu no tiene registro de slots, así que quien llama pasa el contenido de la fase activa como `content` (un elemento), no como uno de varios slots. El nombre propio de la fase recibe igualmente una prop `phase`, porque forma parte de la clave.
- **El digest de la clave es de quien llama.** Vue calcula `type + JSON.stringify(entries)` internamente. El espejo no tiene reflexión JSON en tiempo de ejecución, así que el host pasa `detail` —su propio digest de los mismos campos que no son `type`— y el espejo indexa por `phase + ":" + detail`, o solo por `phase` cuando `detail` está vacío. Eso es lo que hace `phase_transition_key`, y es por lo que las dos formas **no son idénticas byte a byte** en sus claves aunque sean idénticas en su DOM.
- **Sin driver de transición.** `tairitsu` no tiene maquinaria `<Transition>`, así que las clases `.hk-phase-enter-active` / `-leave-active` de la hoja no tienen driver automático en Rust: en un cambio de clave el envoltorio simplemente **se remonta**, y un host que quiera el fundido debe aplicar esas clases él mismo. El CSS sigue compilado e incluido en ambas formas, así que las hojas coinciden aunque el comportamiento no.

El componente tampoco bloquea nunca su contenido en ninguna de las dos formas: las fases son exclusivas por construcción, así que no hay apilamiento ni copia muerta. Ese es el único punto donde esta primitiva más antigua es *más simple* que la familia de disolución, a costa del compás de salida.

```hikari tsx
import { HkPhaseTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "380px" };
const failures = ref(0);

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { failures.value += 1; }}>Fail once more</button>
    <HkPhaseTransition state={{ type: failures.value === 0 ? "ready" : "error", attempt: failures.value }}>
      {{
        ready: () => <p>Synced.</p>,
        error: () => <p>Could not reach the server. Attempt {failures.value}.</p>,
      }}
    </HkPhaseTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:380px",
        PhaseTransition {
            phase: "error".to_string(),
            detail: "attempt:2".to_string(),
            content: rsx! { p { "Could not reach the server. Attempt 2." } },
        }
        PhaseTransition {
            phase: "error".to_string(),
            detail: "attempt:3".to_string(),
            content: rsx! { p { "Could not reach the server. Attempt 3." } },
        }
    }
}
```

Las dos tarjetas de arriba son el propósito del digest de la clave: mismo `type`, campos distintos, por lo tanto **dos claves distintas** y dos intercambios separados en lugar de una fase editada en silencio. El ejemplo de Vue muestra lo mismo desde el otro lado: el campo `attempt` forma parte del estado, así que cada fallo vuelve a entrar en la fase de error y reproduce su fundido. En un fotograma fijo las dos tarjetas de Rust son indistinguibles; la diferencia la llevan las claves dentro de `div.hk-phase-content`, no los píxeles.

## Movimiento reducido y la hoja

La hoja conserva el fundido cruzado de opacidad bajo `prefers-reduced-motion: reduce` y descarta el deslizamiento `translateY` en ambos lados, acortando ambas pistas a `--duration-fast`. El conmutador global `html[data-css-animations="0"]` del host lo maneja la hoja de tema propia del host, que fija estas transiciones como cualquier otra; el bloque de medios existe para hosts que nunca cablearon el conmutador. En la forma de Rust nada de esto corre salvo que el host aplique las clases, así que un host de Rust con movimiento reducido simplemente remonta sin movimiento.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `state` | `Object as PropType<PhaseState>` | — | ✓ |

### Rust

**Propiedades** — `PhaseTransition`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `phase` | `String` | `""` | Vue `state.type` — also the key prefix. |
| `detail` | `String` | `""` | Digest of the state's remaining fields (Vue: JSON of the `k:v` pairs that are not `type`). |
| `content` | `Element` | `(empty)` | The active phase's rendered content (Vue: the slot named `phase`). |

<!-- api:end -->

## Accesibilidad

- Las fases son exclusivas y el intercambio es `out-in`, así que en ningún momento hay dos fases en el árbol y alcanzables: no hay copia obsoleta que leer, ni trampa de foco dentro de un fantasma. El coste es el compás entre la salida y la entrada, durante el cual la región está brevemente vacía.
- Nada se anuncia. `div.hk-phase-content` no tiene rol ni comportamiento de región viva, así que un cambio de fase de `loading` a `error` es invisible para un lector de pantalla salvo que el marcado propio de la fase de error lleve el mensaje y el host ponga una región viva al lado.
- El foco no se gestiona: un control enfocado dentro de la fase saliente se desmonta con ella, y el foco cae en `body`. Mueva el foco a la fase entrante primero si el lector estaba trabajando dentro de la antigua.
- **Un slot ausente no renderiza nada**: sin envoltorio, sin reserva. En Vue eso es una región vacía silenciosa, así que mantenga un slot para cada `type` que su máquina de estados pueda producir, o asegúrese de que una fase desconocida sea un blanco deliberado. En Rust no hay slots que perder: `content` es lo que el host haya pasado, y uno omitido es el mismo blanco.
- Bajo movimiento reducido el intercambio es un fundido acortado sin traslación; el contenido sigue cambiando de estado, y la forma de Rust, que solo remonta, cambia al instante.

## Componentes relacionados

- [Crossfade](./crossfade.md) — la disolución de opacidad pura en la misma posición y sin compás de salida; el reemplazo moderno para la mayoría de usos de este componente.
- [TransitionContainer](./transition-container.md) — un intercambio de contenido cuya caja se mide y se transforma.
- [ListTransition](./list-transition.md) — filas con clave, cuando las «fases» son en realidad una lista cuyos miembros cambian.
- [PaneHolder](./pane-holder.md) — cuando las fases deben quedarse montadas en lugar de intercambiarse.
