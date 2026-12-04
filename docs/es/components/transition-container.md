---
title: TransitionContainer Contenedor de transición
icon: replace
component:
  layer: layer2
  group: motion
  order: 160
  vue: HkTransitionContainer
  rust: TransitionContainer
---

# TransitionContainer Contenedor de transición

`HkTransitionContainer` es el contenedor de **morfismo** por clave: cuando la clave enlazada cambia, el contenido antiguo se desvanece, el ancho y/o alto propios del contenedor animan hasta el tamaño natural del contenido entrante, y el contenido nuevo se desvanece. La disolución de dentro es [Crossfade](./crossfade.md): este componente envuelve esa escena y añade el cambio de tamaño medido y la secuencia a su alrededor.

- Recurra a él cuando el intercambio cambie la **caja** además del contenido: pestañas cuyos paneles difieren en altura, un editor que cambia de modo, una tarjeta cuyo estado alterna entre una y tres líneas. Para un intercambio que mantenga la misma caja basta la disolución simple, y cuesta menos.
- `swapKey` es la identidad de lo que está en escena, el mismo contrato que posee [Crossfade](./crossfade.md): el mismo valor no intercambia nada.
- Nunca toca un desplazador él mismo. Cada intercambio asentado emite `swap` con `{ key, previous, durationMs }`, y el host lo reenvía al `scrollTo` propio de su contenedor de desplazamiento para que la barra se adapte y un cursor o un ancla se deslicen en lugar de teletransportarse.

## Importación

```tsx
import { HkTransitionContainer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TransitionContainer, MorphAxis, CrossfadePhase
use hikari_components::prelude::*; // TransitionContainerProps, rsx!, VNode
```

`TransitionContainer` es una función simple, `TransitionContainer(TransitionContainerProps { … })`; dentro de `rsx!` toda prop puede omitirse, y el slot predeterminado de la forma de Vue es el campo obligatorio `children`. `swap_key` está marcada `required` en el lado de Vue y vale la cadena vacía por defecto en Rust: una clave vacía es allí un estado legítimo de «nada en escena», así que el espejo no la fuerza. `MorphAxis` y `CrossfadePhase` viven en `hikari_components` (no en el prelude), pero un valor de enum escrito...

## El morfismo y su secuencia

Un ResizeObserver sobre la escena interior alimenta el ancho y alto en línea del contenedor; la transición de CSS sobre esas propiedades hace el morfismo real: fuera del hilo y cancelable. Cuando el observador no está disponible (webview antiguo, SSR, un DOM de pruebas) el contenedor se degrada a un dimensionado automático simple: una disolución sin el morfismo, nunca una disposición rota.

La secuencia es una sola decisión: el lado de **entrada** se retiene un pulso de disolución siempre que el contenido entrante necesite una caja distinta de la saliente, con un épsilon de un píxel para que el ruido subpíxel no compre ningún pulso. Al crecer, la caja crece mientras el contenido antiguo se desvanece y el nuevo se desvanece una vez que la caja ha llegado; al encoger, el contenido antiguo se desvanece a la altura antigua completa primero y la caja colapsa después; con la misma caja, la disolución simultánea simple se mantiene. Una medición nula (sin disposición: todo lee cero) se lee como «la misma caja», así que la coreografía se degrada a la disolución en lugar de a una rota. Las reglas implementadas son `resolveEnterDelay` en Vue y `transition_container_resolve_enter_delay` en Rust.

`axis` elige qué ejes morfan —`height` (el predeterminado), `width` para morfismos horizontales, `both` para tarjetas flotantes—, y `tag` el elemento host.

```hikari tsx
import { HkTransitionContainer } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "380px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const section = ref("identity");

export default () => (
  <div style={frame}>
    <div style={buttons}>
      <button type="button" onClick={() => { section.value = "identity"; }}>Identity</button>
      <button type="button" onClick={() => { section.value = "billing"; }}>Billing</button>
    </div>
    <HkTransitionContainer swapKey={section.value}>
      {section.value === "identity"
        ? <p>Identity: a name and a handle.</p>
        : (
          <div>
            <p>Billing address</p>
            <p>Payment method</p>
            <p>Tax identifier</p>
          </div>
        )}
    </HkTransitionContainer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:380px",
        TransitionContainer {
            swap_key: "billing".to_string(),
            axis: MorphAxis::Height,
            pinned_height: Some(180.0),
            children: rsx! {
                div {
                    p { "Billing address" }
                    p { "Payment method" }
                    p { "Tax identifier" }
                }
            },
        }
    }
}
```

**La instantánea es un fotograma fijo: el morfismo no está en ella.** El fence de Rust fija el contenedor a mitad de morfismo —`transition-property:height`, `transition-duration:300ms` y una altura fijada en línea—, y esa caja fijada es exactamente lo que un ResizeObserver habría escrito en el camino del tamaño antiguo al nuevo. Nada de la instantánea anima; la interpolación ocurre cuando un tiempo de ejecución del host aplica el cambio de estilo contra una disposición viva.

## El tramo medido pertenece al host (Rust)

Vue mide y programa por sí mismo: fija el tamaño saliente en `watch(swapKey)`, mide la generación entrante tras el vaciado, arma un temporizador de asentado y libera la fijación. tairitsu no tiene ganchos de ciclo de vida del DOM, así que el espejo toma la medición como **props** y las decisiones como **funciones puras** que el host puede llamar:

- `pinned_width` / `pinned_height`: la caja que fijar, aplicada solo en los ejes que `axis` está morfando (el otro eje se queda en automático), y liberada cuando el morfismo se asienta.
- `enter_delay`: la retención **resuelta** para este intercambio, es decir lo que devolvió `transition_container_resolve_enter_delay`; se escribe como `--hk-crossfade-enter-delay` y se reenvía a la escena interior.
- `reduced_motion` / `animations_off`: las realidades del host. El morfismo corre sobre una `transition-duration` en línea, que ninguna consulta de medios de la hoja de estilos puede anular, así que la puerta tiene que vivir en el componente: cualquiera de las dos realidades pone la duración a cero. Vue lee esas mismas dos realidades él mismo, en cada intercambio.
- `phase`: el estado controlado del crossfade interior, para que las clases de disolución sigan el reloj del host exactamente como las documenta [Crossfade](./crossfade.md).
- `previous` / `previous_key`: la generación saliente congelada, por la misma razón que en la disolución.

La aritmética del asentado también está fijada: `transition_container_settle_delay_ms` es el `max(choreoEndsAt - now, 0) + 40` de Vue (los 40 ms de holgura), `transition_container_choreo_ms` es el morfismo más la entrada diferida, y `transition_container_swap_payload` construye el `TransitionContainerSwap` que lleva el evento `swap` de Vue. El espejo no emite nada: sin temporizadores no hay evento; el asentado propio del host es el disparador y construye la carga él mismo.

```hikari tsx
import { HkTransitionContainer } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "420px" };
const mode = ref("compact");
const notices = ref<string[]>([]);

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { mode.value = mode.value === "compact" ? "full" : "compact"; }}>
      Switch mode
    </button>
    <HkTransitionContainer
      swapKey={mode.value}
      axis="both"
      duration={300}
      onSwap={(payload: { key: string | number; previous: string | number; durationMs: number }) => {
        notices.value = [...notices.value, `${payload.previous} to ${payload.key} in ${payload.durationMs}ms`];
      }}
    >
      <div>
        <p>Mode: {mode.value}</p>
        <p>Width and height both morph when the content asks for a different box.</p>
      </div>
    </HkTransitionContainer>
    <p>{notices.value.at(-1) ?? "No swap has settled yet."}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:420px",
        TransitionContainer {
            swap_key: "full".to_string(),
            axis: MorphAxis::Both,
            duration: 300.0,
            enter_delay: 300.0,
            pinned_width: Some(420.0),
            pinned_height: Some(120.0),
            phase: CrossfadePhase::Entering,
            previous_key: Some("compact".to_string()),
            previous: Some(rsx! {
                div {
                    p { "Mode: compact" }
                    p { "Two lines leave; the box grows to three." }
                }
            }),
            children: rsx! {
                div {
                    p { "Mode: full" }
                    p { "Width and height both morph when the content asks for a different box." }
                }
            },
        }
    }
}
```

`axis: MorphAxis::Both` escribe `transition-property:width, height`, y `enter_delay: 300.0` es la retención resuelta que un host habría obtenido de la función de decisión para una caja cambiada: el fotograma fijo es aquel en que la caja está fijada, las dos generaciones están en la celda de la escena y la entrante se retiene en opacidad 0 durante un pulso. `phase: CrossfadePhase::Entering` es lo que pone las clases de disolución dentro de la caja fijada, así que el mismo fotograma fijo muestra también en qué dirección se está llevando cada generación. `durationMs` en el evento de Vue es la coreografía **entera**, entrada diferida incluida, que es lo que debería abarcar un deslizamiento de desplazamiento.

## Movimiento reducido, y lo que el espejo deja a la hoja

La puerta de movimiento reducido vive en el componente y no en la hoja, porque la duración en línea ganaría a una consulta de medios. Bajo `prefers-reduced-motion: reduce` o el interruptor `html[data-css-animations="0"]` del host la duración del morfismo es cero (la caja cambia al instante), mientras que el lado de la disolución lo sigue manejando la consulta de medios propia de [Crossfade](./crossfade.md). `duration` vale 300 ms por defecto, como el token `--duration-normal` de la familia.

Una asimetría que conviene tener en cuenta al portar un host: **dónde vive la propiedad de retención**. Vue define `--hk-crossfade-enter-delay` en su host y debe volver a ponerla en `0ms` tras cada intercambio, o un crossfade anidado dentro del slot heredaría un pulso obsoleto. El espejo pone la propiedad también en su host, pero pasa el **mismo valor resuelto** al `enter_delay` del crossfade interior, que lo vuelve a declarar en la raíz interior: así la propiedad heredada y la prop nunca pueden discrepar.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `swapKey` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | — | ✓ |
| `axis` | <code>String as PropType&lt;"height" &#124; "width" &#124; "both"&gt;</code> | `"height"` | — |
| `duration` | `Number` | `DEFAULT_ANIMATION_DURATION_MS` | — |
| `tag` | `String` | `"div"` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `swap` | <code>{ key: string &#124; number; previous: string &#124; number; durationMs: number }</code> |

### Rust

**Propiedades** — `TransitionContainer`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `swap_key` | `String` | `""` | Identity of the content on stage; changing it starts the morph. |
| `previous_key` | `Option<String>` | `None` | The generation still dissolving out (forwarded to the stage). |
| `previous` | `Option<Element>` | `None` | The frozen outgoing content (forwarded to the stage). |
| `phase` | `CrossfadePhase` | `CrossfadePhase::Idle` | The controlled swap phase of the inner crossfade. |
| `axis` | `MorphAxis` | `MorphAxis::Height` | Which axes morph (Vue `axis`). |
| `duration` | `f64` | `300.0` | Morph + dissolve duration, ms (Vue `duration`). |
| `enter_delay` | `f64` | `0.0` | The RESOLVED enter hold for this swap (the value `transition_container_resolve_enter_delay` returned); it is applied as `--hk-crossfade-enter-delay` and reported in the swap payload. |
| `pinned_width` | `Option<f64>` | `None` | Pinned inline width while a morph is in flight (Vue: the measured `{ w }`). |
| `pinned_height` | `Option<f64>` | `None` | Pinned inline height while a morph is in flight. |
| `reduced_motion` | `bool` | `false` | The OS's `prefers-reduced-motion: reduce` fact (the mirror cannot read it). |
| `animations_off` | `bool` | `false` | The host's global animation switch (`html[data-css-animations="0"]`). |
| `tag` | `String` | `"div".to_string()` | Host element tag (Vue `tag`, default `div`). |
| `class` | `String` | `""` | Extra class appended to `hk-tc`. |
| `children` | `Element` | `(empty)` | The content on stage (Vue: the default slot, rendered through the stage's crossfade). |

<!-- api:end -->

## Accesibilidad

- La generación saliente es inerte (`inert` + `aria-hidden`), exactamente como en la disolución que envuelve: un lector de pantalla nunca recorre una copia obsoleta del panel, y Tab nunca aterriza en una.
- El foco dentro de la copia saliente se pierde cuando llega esa marca. Mueva el foco al contenido entrante **antes** de cambiar `swapKey`, y trate el evento `swap` como «la caja nueva es la caja final», no como «ahora anuncia».
- El contenedor no anuncia nada por sí mismo: ni región viva, ni atributo de estado que un lector pronuncie. El cambio de tamaño es puramente visual.
- Con movimiento reducido, la caja cambia en un fotograma y el crossfade se acorta en lugar de eliminarse: el contenido nunca es invisible mientras espera una animación.
- El elemento host es un `<div>` simple por defecto, sin rol y sin nombre; las paradas de tabulación son los propios controles del slot.

## Componentes relacionados

- [Crossfade](./crossfade.md) — la escena que este contenedor envuelve; la disolución y el vigilante de estancamiento son suyos.
- [DirectionalSwap](./directional-swap.md) — el mismo apilado en una celda con un desplazamiento direccional, cuando el intercambio debe leerse como un movimiento.
- [ListTransition](./list-transition.md) — el hermano de lista por clave: muchas filas entran y salen en lugar de dos generaciones.
- [PaneHolder](./pane-holder.md) — cuando los paneles deben quedarse montados en lugar de intercambiarse y volverse a medir.
