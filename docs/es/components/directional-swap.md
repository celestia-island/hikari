---
title: DirectionalSwap Intercambio direccional
icon: arrow-right-left
component:
  layer: layer2
  group: motion
  order: 150
  vue: HkDirectionalSwap
---

# DirectionalSwap Intercambio direccional

`HkDirectionalSwap` es el intercambio de contenido consciente de la dirección: los paneles entran deslizando desde un borde mientras se funden saliendo hacia el otro, así que el movimiento dice que el lector fue **hacia delante** o **hacia atrás**. Es el vocabulario de un flujo de pasos, un asistente, un carrusel de onboarding y un conmutador origen/vista previa.

- Recurra a él cuando el intercambio tenga una *dirección*. Si el cambio de contenido no tiene dirección, [Crossfade](./crossfade.md) es la primitiva correcta, y deliberadamente: su contrato es «opacidad pura, nunca una transformación», del que depende todo consumidor existente, así que el desplazamiento vive en este segundo componente en lugar de en una prop de aquel.
- Como la disolución, apila las dos generaciones en una celda de rejilla, así que la celda conserva la altura de la generación **más alta** durante todo el intercambio y la superficie nunca puede colapsar a mitad de animación. Un intercambio entre paneles de alturas distintas sigue saltando en el fotograma en que el intercambio empieza y termina; el opt-in `animateHeight` es la respuesta, descrito abajo.
- El componente es **solo de Vue**: `packages/components/src` no incluye ningún `DirectionalSwap`, así que un host de Rust no tiene espejo suyo. Las opciones de Rust más cercanas son la disolución de [Crossfade](./crossfade.md) y el morfismo medido de [TransitionContainer](./transition-container.md).

## Importación

```tsx
import { HkDirectionalSwap, resolveSwapDirection, type SwapDirection } from "@celestia-island/hikari";
```

`HkDirectionalSwap` es un componente; `resolveSwapDirection` y `SwapDirection` son exportaciones con nombre a su lado. `resolveSwapDirection(order, previous, next)` convierte la secuencia propia del host en `"forward"` / `"back"`: compara las posiciones de las dos claves en `order` y solo va atrás cuando la siguiente se sienta antes. Las posiciones desconocidas en cualquiera de los dos lados resuelven **hacia delante**, así que un intercambio que no es un paso (una pestaña, un conmutador de modo) obtiene igualmente una dirección coherente y repetible en lugar de parpadear entre dos.

## Dirección, eje y recorrido

`direction` es dato, no una clase que el host deba recordar: delante entra por el borde final y sale por el borde inicial, atrás lo espeja, y la elección llega al DOM como `data-direction` en la raíz del host. `axis` (`horizontal` por defecto, o `vertical` para superficies apiladas) se pone como `data-axis`, y la hoja de estilos —no el componente— posee la geometría: un juego de reglas por eje, así que horizontal y vertical comparten un único par de propiedades personalizadas.

RTL vuelve a espejar el vocabulario horizontal: bajo `[dir="rtl"]` delante viaja al otro lado en pantalla, que es lo que «el lector avanzó» significa en una disposición de derecha a izquierda.

```hikari tsx
import { HkDirectionalSwap } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "360px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const step = ref(1);

export default () => (
  <div style={frame}>
    <div style={buttons}>
      <button type="button" onClick={() => { step.value = 1; }}>Back</button>
      <button type="button" onClick={() => { step.value = 2; }}>Next</button>
    </div>
    <HkDirectionalSwap swapKey={step.value} direction={step.value === 2 ? "forward" : "back"}>
      {step.value === 2
        ? <p>Step two: pick a region.</p>
        : <p>Step one: name the workspace.</p>}
    </HkDirectionalSwap>
    <HkDirectionalSwap swapKey="detail" direction="back" axis="vertical" travel={12}>
      <p>Vertical, back, a shorter travel.</p>
    </HkDirectionalSwap>
  </div>
);
```

`duration` es la longitud del intercambio en ms (300 por defecto en la familia) y `travel` la distancia en px (24 por defecto, deliberadamente pequeña: un cambio de posición, no una diapositiva de página). Ambas se escriben en el host como propiedades personalizadas en línea (`--hk-swap-duration`, `--hk-swap-travel`), que es como las reglas de la hoja y la interpolación de altura leen un mismo reloj. El segundo intercambio de arriba muestra `axis="vertical"` con `travel={12}`, un intercambio `back` en otro eje y un recorrido más corto; la dirección y el eje son lo que la vista previa muestra como datos, y el recorrido mismo es una animación que la vista previa no puede congelar.

## Alturas, la interpolación de altura opcional y el evento de intercambio

La rejilla garantiza una cosa, y tiene un coste: la celda conserva la generación **más alta** durante todo el intercambio, así que un intercambio entre paneles de alturas distintas salta: más alta en el momento en que el intercambio empieza, más baja en el fotograma en que termina. `animateHeight` (opt-in, desactivado por defecto) suaviza exactamente eso: el envoltorio se congela en la altura que tenía antes de que se insertara la copia entrante, interpola a la altura **propia** de la generación entrante con la misma duración y curva que el recorrido, y vuelve a `auto` una vez que la entrada se ha asentado y no queda ninguna copia saliente.

Dos contratos que la interpolación asume de su host: el host no fija `height` / `min-height` en `.hk-dswap-item` (la lectura estira el elemento, y un fijado lo anula: dimensione el panel, el hijo del elemento, en su lugar), y el host es border-box sin relleno ni borde propios (las lecturas son cifras de `getBoundingClientRect`, escritas en `height`). El mecanismo es un sándwich de disposición forzada alrededor de las dos escrituras, con **ningún fotograma de animación en ningún sitio**: una escritura de objetivo condicionada a fotograma se muere de hambre en pestañas de fondo.

`swap` se dispara una vez que el intercambio se asienta, con `{ key, previous, direction }`, para que un host pueda dar a sus desplazadores y a su gestión de foco el mismo vocabulario.

```hikari tsx
import { HkDirectionalSwap, resolveSwapDirection, type SwapDirection } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const order = ["name", "region", "review"];
const current = ref("name");
const last = ref<string | null>(null);
const previous = ref("name");

const go = (next: string) => {
  previous.value = current.value;
  current.value = next;
};

export default () => (
  <div style={frame}>
    <div style={buttons}>
      <button type="button" onClick={() => { go("region"); }}>Region</button>
      <button type="button" onClick={() => { go("review"); }}>Review</button>
    </div>
    <HkDirectionalSwap
      swapKey={current.value}
      animateHeight
      direction={resolveSwapDirection(order, previous.value, current.value)}
      onSwap={(payload: { key: string | number; previous: string | number; direction: SwapDirection }) => {
        last.value = `Settled on ${payload.key} from ${payload.previous} (${payload.direction})`;
      }}
    >
      <p>Pane: {current.value}</p>
    </HkDirectionalSwap>
    <p>{last.value ?? "No swap has settled yet."}</p>
  </div>
);
```

El ejemplo mantiene la dirección en el lado del host a propósito —ese es el contrato— recordando la clave anterior junto a la actual y dando ambas a `resolveSwapDirection`; la línea asentada muestra lo que lleva la carga de `swap`. **Ningún ejemplo de esta página tiene un fence de Rust**, y ninguno puede: `packages/components/src` no incluye ningún `DirectionalSwap`, así que no hay forma de Rust que renderizar ni fotograma fijo que dibujar: las únicas respuestas que la columna de Rust tiene para este componente son la disolución de [Crossfade](./crossfade.md) y el morfismo de [TransitionContainer](./transition-container.md).

## La copia saliente es contenido muerto, y el movimiento reducido conserva el fundido

La copia saliente se marca `inert` + `aria-hidden` durante el intercambio (y se restaura si la salida se cancela), así que un duplicado congelado de un panel nunca queda alcanzable por Tab ni por el cursor virtual de un lector de pantalla, y la hoja la hace `pointer-events: none` para el ratón. La hoja conserva también lo único que la rejilla no puede expresar (`overflow: clip`), así que un panel más alto que la caja que encoge se desliza fuera a través de ella en lugar de desbordarse.

Bajo `prefers-reduced-motion: reduce` el fundido se conserva y el recorrido se elimina: el componente pone a cero `--hk-swap-travel` para el intercambio y la consulta de medios pone ambas reglas de `transform` a `none`, y la interpolación de altura se salta del todo (una duración cero es la preferencia de «salto», no una interpolación rota). Las lecturas ocurren **por intercambio**, así que un ajuste del sistema operativo cambiado a mitad de sesión se respeta en el siguiente intercambio. El conmutador global `html[data-css-animations="0"]` del host se comporta igual.

El `<Transition>` condicionado a rAF de Vue puede atascarse igual que lo hace alrededor de [Crossfade](./crossfade.md), así que este componente lleva la misma forma de vigilante de bloqueo: cuando la ventana expira con un elemento saliente congelado, el elemento se barre, la altura explícita (si había una interpolación armada) se libera y el envoltorio se suelta, así que las claves se aplican de forma síncrona desde entonces. `disabled` es la versión manual de esa vía de escape. Un intercambio de seguimiento más rápido interrumpe una interpolación en curso en lugar de reiniciarla: la interpolación sigue armada en su estado intermedio y el siguiente intercambio se vuelve a congelar desde ahí, así que no se ve ningún salto.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `swapKey` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | — | ✓ |
| `direction` | `String as PropType<SwapDirection>` | `"forward"` | — |
| `axis` | <code>String as PropType&lt;"horizontal" &#124; "vertical"&gt;</code> | `"horizontal"` | — |
| `duration` | `Number` | `300` | — |
| `travel` | `Number` | `DEFAULT_TRAVEL_PX` | — |
| `disabled` | `Boolean` | `false` | — |
| `animateHeight` | `Boolean` | `false` | — |
| `tag` | `String` | `"div"` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `swap` | <code>{ key: string &#124; number; previous: string &#124; number; direction: SwapDirection }</code> |

<!-- api:end -->

## Accesibilidad

- El intercambio no lo anuncia nada: el contenido del panel entrante es lo que alcanza un lector, pero no se dispara ninguna región viva ni cambia ningún nombre. Si el lector debe saber «pasó al paso tres», dígalo en el encabezado propio del panel o en la línea de estado del host.
- El foco **no** se mueve por usted, y la copia saliente es inerte, así que un control enfocado dentro del panel que sale pierde el foco en el momento en que aterriza el atributo. Mueva el foco al panel entrante antes de cambiar `swapKey`; el evento `swap` es el momento en que el intercambio se ha asentado, no el momento en que debe moverse el foco.
- El movimiento reducido elimina la traslación pero conserva el fundido, porque la traslación es la parte de la animación de la que los lectores sensibles al movimiento piden que se les exima, y el fundido sigue llevando el cambio de estado. La interpolación de altura se salta bajo la misma preferencia: el salto **es** el contrato de movimiento reducido ahí.
- El elemento host lleva `data-direction` / `data-axis` como datos. Nada depende de ellos para el significado; son un gancho de estilización, no una descripción accesible.
- `disabled` renderiza un elemento desnudo sin clases de transición, así que el intercambio es síncrono y ningún contenido se queda aparcado en opacidad 0 esperando una animación que no va a correr.

## Componentes relacionados

- [Crossfade](./crossfade.md) — la disolución en el mismo sitio sin recorrido, y la contrapartida espejada en Rust de la geometría de este componente.
- [TransitionContainer](./transition-container.md) — el morfismo de caja medido, cuando el intercambio cambia el tamaño del contenedor y no solo su contenido.
- [ListTransition](./list-transition.md) — el hermano de lista con claves, para filas en lugar de un único panel.
- [PaneHolder](./pane-holder.md) — para paneles que deben quedarse montados mientras otro está en pantalla, algo que este intercambio con claves no puede hacer.
