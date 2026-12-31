---
title: Panel táctil virtual
icon: mouse
component:
  layer: layer3
  group: window-desktop
  order: 170
  vue: HkVirtualMousePad
---

# VirtualMousePad

`HkVirtualMousePad` es la superficie táctil del ratón virtual: arrastrar sobre ella mueve el puntero que el host ya posee, y los tres botones del ratón viajan junto al puntero o se sientan en el dock del host. Nunca crea estado de puntero propio: el host pasa la única instancia de `useVirtualPointer` que ya maneja, y el pad convierte los gestos en transiciones de ese estado.

- Úsalo cuando la pantalla remota la maneja un puntero que SE MUEVE con el dedo en lugar de SER el dedo (el modelo de ratón virtual, no el toque directo).
- Es una superficie de gestos y un asiento de botones, nada más: sin sesión, sin transporte, sin trama.
- Este componente es **solo Vue** — la crate de Rust no tiene superficie de entrada remota.

## Importación

```tsx
import { HkVirtualMousePad, useVirtualPadGestures, useVirtualPointer, type VirtualPadGestureOptions } from "@celestia-island/hikari";
```

`HkVirtualMousePad` toma cinco props y un evento:

- `mode` (`"follow"` o `"planar"`, requerido) elige el modelo de interacción;
- `pointer` (un `UseVirtualPointer`, requerido) es la ÚNICA máquina de estado de puntero del host;
- `viewport` (un `RemoteViewport`, requerido) es el espacio en píxeles remotos donde vive el puntero;
- `buttonsTarget` (un `HTMLElement`, opcional) es donde se renderiza el asiento de tres botones de un pad planar — típicamente un asiento de la barra del dock.
- `gestures` ("move" o "full", por defecto "move") elige la gramática de gestos: "move" es la superficie solo de movimiento descrita arriba, "full" añade toque, pulsación larga, arrastre tras pulsación y arrastre de ratón;
- `activity` se emite en cada pointerdown dentro de la raíz del pad (en ambos modos), incluidos los lóbulos en línea; un asiento teletransportado por `buttonsTarget` queda fuera de la raíz y nunca lo emite.

## Los dos modelos

**follow** compone `HkVirtualCursor` y activa su lóbulo central opcional: los tres botones viajan justo al lado del puntero, donde el pulgar ya está.

**planar** es solo movimiento en todas partes: toda la superficie arrastra el puntero y los botones se exponen por el slot **con ámbito** `buttons`. El slot entrega al host `press(mask, down, pointerId?)`, `held` (la máscara viva) y `pressed` (los bits que este pad pulsó); `press` pasa por el camino «un titular por bit» del pad y acepta solo `MASK_LEFT` / `MASK_MIDDLE` / `MASK_RIGHT`: cualquier otro bit se ignora. Pasa `buttonsTarget` — el elemento del asiento que el host mantiene en su barra del dock — y el asiento se teletransporta allí; sin destino los botones se renderizan en línea y una demo autónoma sigue siendo usable. Volver a `follow`, vaciar el destino o que el elemento destino deje el documento suelta los bits que el pad aún mantiene: un asiento desaparecido no puede dejar un botón remoto pulsado. Con el `pointerId` de origen, el pointerup/cancel de ventana del pad también suelta un botón del host que se retire a mitad de pulsación; sin él, esa liberación es del host.

```tsx
import { MASK_LEFT, type HkVirtualMousePadButtonsSlot } from "@celestia-island/hikari";

// A host button styled through the seat slot:
const seatSlot = (slot: HkVirtualMousePadButtonsSlot) => (
  <button
    type="button"
    aria-pressed={(slot.pressed & MASK_LEFT) !== 0}
    onPointerdown={(event) => slot.press(MASK_LEFT, true, event.pointerId)}
    onPointerup={() => slot.press(MASK_LEFT, false)}
  >
    left
  </button>
);
```

```hikari tsx
import { HkVirtualMousePad, useVirtualPointer } from "@celestia-island/hikari";
import { defineComponent, ref } from "vue";
import type { CSSProperties } from "vue";

export default defineComponent({
  name: "VirtualMousePadDemo",
  setup() {
    const viewport = ref({ width: 1280, height: 720 });
    const readout = ref("no frames yet");
    const pointer = useVirtualPointer(viewport, {
      pointer: (x: number, y: number, buttons: number) => {
        readout.value = `${x}, ${y} · buttons ${buttons}`;
      },
      wheel: () => {},
    });
    const surface: CSSProperties = { position: "relative", height: "280px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };
    return () => (
      <div>
        <div style={surface}>
          <HkVirtualMousePad mode="follow" pointer={pointer} viewport={viewport.value} />
        </div>
        <p>{readout.value}</p>
      </div>
    );
  },
});
```

El ejemplo pinta una «superficie de sesión» sin dimensiones con `position: relative` porque el pad es una capa absoluta: cubre su bloque contenedor, y esa caja es la que escala cada arrastre.

## Gestos del puntero

`gestures="full"` añade la gramática completa de puntero que comparten los pads de escritorio remoto; el pad la implementa con el composable exportado `useVirtualPadGestures`, que maneja el mismo estado `useVirtualPointer`:

- un TOQUE táctil — soltado dentro de `TAP_MAX_MS` y con menos de `TAP_MAX_TRAVEL_PX` de desplazamiento — envía un par transitorio de clic IZQUIERDO mediante `pointer.click`;
- un MOVIMIENTO táctil que cruza el umbral de desplazamiento antes de que venza la pulsación larga es el movimiento de touchpad: mueve el puntero sin bit de botón;
- una pulsación larga inmóvil de `LONG_PRESS_MIN_MS` y luego soltada envía un par transitorio de clic DERECHO;
- una pulsación que se mueve tras `LONG_PRESS_MIN_MS` se convierte en arrastre con el botón IZQUIERDO: el pad pulsa IZQUIERDO una vez, mueve con el bit pulsado y lo suelta en pointerup o pointercancel;
- la pulsación primaria de un ratón físico inicia un arrastre con el botón IZQUIERDO de inmediato, y soltar un botón secundario no lo termina.

La propiedad y la identidad siguen la regla «un titular por bit»: el reconocedor pulsa un bit solo cuando ninguna otra superficie lo tiene ya, suelta solo los bits que pulsó y asocia el gesto a su `pointerId`, de modo que un segundo dedo nunca se une ni termina el primer arrastre. El blur de ventana, un documento oculto, `lostpointercapture`, `pointercancel` y un cambio de modo de gesto sueltan solo los bits del reconocedor y descartan el gesto; una pulsación sobre un botón se deja a ese botón. El evento `activity` se dispara en cada pointerdown dentro de la raíz del pad en ambos modos — lóbulos en línea incluidos, asiento teletransportado por `buttonsTarget` excluido — para que el host devuelva el foco del teclado a su lienzo.

La firma del composable es `useVirtualPadGestures(host, pointer, enabled, opts?)`: `host` es la ref del elemento del pad, `pointer` es el `UseVirtualPointer` del host o un getter que lo devuelve (resuelto al inicio de cada gesto, así que una prop pointer sustituida se sigue), `enabled` controla la gramática y los umbrales opcionales `{ longPressMs, tapMaxMs, travelPx }` usan por defecto las constantes compartidas `LONG_PRESS_MIN_MS`, `TAP_MAX_MS` y `TAP_MAX_TRAVEL_PX`. Devuelve `{ reset() }`, que descarta un gesto en curso y suelta sus bits.

## Un solo estado de puntero, un solo titular por bit

El pad produce tres tipos de transición, todas por el puntero que el host pasa: se lee `state` (posición y bits pulsados), se llama `nudge` desde un arrastre y `press` desde un lóbulo. Así los sinks del host ven cada fotograma — una segunda máquina de estado parcial dividiría la verdad, y por eso el pad recibe `pointer` como prop en lugar de llamar él mismo al composable.

El pad nunca toma un bit que otra superficie ya mantiene: una pulsación solo se emite mientras el conjunto `pressedHere` del pad está vacío para ese bit (otra superficie lo mantiene), y una liberación solo se emite para un bit que este pad realmente pulsó. El contrato `RemoteButtonActions` del host une todos los titulares antes de enviar una trama — un titular por bit.


El slot `buttons` es **con ámbito**: `press` pasa por el camino «un titular por bit» del pad y alimenta el mismo estado de puntero. El tercer argumento, el `pointerId` de origen, permite que el pointerup/cancel de ventana del pad suelte también un botón que el host retire a mitad de pulsación; sin él, esa liberación es del host. Un cambio de modo/destino o el desmontaje suelta los bits del pad. `press` acepta solo `MASK_LEFT` / `MASK_MIDDLE` / `MASK_RIGHT` (los demás bits se ignoran); el tipo de la carga del slot es `HkVirtualMousePadButtonsSlot`, exportado.

```hikari tsx
import { HkVirtualMousePad, useVirtualPointer } from "@celestia-island/hikari";
import { defineComponent, ref } from "vue";
import type { CSSProperties } from "vue";

export default defineComponent({
  name: "PlanarPadDemo",
  setup() {
    const seat = ref<HTMLElement | null>(null);
    const viewport = ref({ width: 1280, height: 720 });
    const readout = ref("no frames yet");
    const pointer = useVirtualPointer(viewport, {
      pointer: (x: number, y: number, buttons: number) => {
        readout.value = `${x}, ${y} · buttons ${buttons}`;
      },
      wheel: () => {},
    });
    const surface: CSSProperties = { position: "relative", height: "260px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };
    const bar: CSSProperties = { display: "flex", gap: "6px", marginTop: "8px" };
    return () => (
      <div>
        <div style={surface}>
          <HkVirtualMousePad
            mode="planar"
            pointer={pointer}
            viewport={viewport.value}
            buttonsTarget={seat.value}
          />
        </div>
        <div style={bar} ref={seat} />
        <p>{readout.value}</p>
      </div>
    );
  },
});
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `mode` | <code>String as PropType&lt;"follow" &#124; "planar"&gt;</code> | — | ✓ |
| `pointer` | `Object as PropType<UseVirtualPointer>` | — | ✓ |
| `viewport` | `Object as PropType<RemoteViewport>` | — | ✓ |
| `buttonsTarget` | <code>Object as PropType&lt;HTMLElement &#124; null&gt;</code> | `null` | — |
| `gestures` | <code>String as PropType&lt;"move" &#124; "full"&gt;</code> | `"move"` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `activity` | — |

<!-- api:end -->

## Accesibilidad

- La raíz del pad es un `group` etiquetado ("Virtual mouse pad").
- Un arrastre es solo para puntero, y eso es honesto: los usuarios de teclado mueven el puntero remoto con los controles enfocables del host, no con una superficie táctil.
- Los tres botones del asiento son botones reales con nombres accesibles localizados, y un botón mantenido expone `data-held`, así que el estado pulsado no depende solo del color.
- En modo `planar` los botones son el asiento del dock del host, así que su orden de foco sigue al del dock, no al del pad.

## Componentes relacionados

- [VirtualCursor](./virtual-cursor.md) — el puntero renderizado que compone el modo follow.
- [RemoteInputDock](./remote-input-dock.md) — la barra del dock cuyo asiento alberga los botones planares.
- [VirtualKeyboard](./virtual-keyboard.md) — la mitad de teclas de la misma superficie de control remoto.
