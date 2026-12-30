---
title: Acople de entrada remota
icon: gamepad-2
component:
  layer: layer3
  group: window-desktop
  order: 140
  vue: HkRemoteInputDock
---

# RemoteInputDock Acople de entrada remota

`HkRemoteInputDock` es el dial de mando remoto: un botón flotante fijado a una esquina sobre una superficie de sesión remota que se expande en la tarjeta de control de entrada remota: un conmutador de modo de puntero (toque directo o ratón virtual), un pad de botones de mantener izquierdo / central / derecho, toques de rueda arriba y rueda abajo, y un hueco para los controles de vista del host.

Es la respuesta para teléfono y escritorio a una interacción: mantener un botón del pad con un pulgar mientras el otro trabaja el lienzo. El acople no posee estado de puntero ni transporte: informa de bits de botón y muescas de rueda en un objeto `actions` que aporta el host, y el host decide qué significan.

- Recurra a él siempre que la superficie bajo el acople sea una pantalla remota impulsada por una sesión: un escritorio remoto, una consola de nodo, un panel multimedia con un puntero.
- El acople es una superficie de control, no una sesión: nada de aquí abre una conexión ni renderiza un fotograma.
- Este componente es **solo de Vue**: el crate de Rust no tiene superficie de entrada remota.
- El mismo componente lleva una SEGUNDA forma, la barra del dock: pasa `items` y el dial flotante se convierte en una fila de asientos de icono abajo, cada uno abriendo un popover anclado cuyo contenido es un slot nombrado. Pasa `collapsed` y cualquiera de las dos formas se pliega en un asa fina en el borde inferior del host — el estado de una sesión remota retomada.

## Importación

```tsx
import {
  HkRemoteInputDock,
  MASK_LEFT,
  MASK_MIDDLE,
  MASK_RIGHT,
  type RemoteButtonActions,
} from "@celestia-island/hikari";
```

`HkRemoteInputDock` toma ocho props y tres v-models:

- `mode` (`"direct"` o `"virtual"`, `"direct"` por defecto) es `v-model:mode`: el componente emite `update:mode` y nunca lo cambia él mismo;
- `actions` (`RemoteButtonActions | null`, `null` por defecto) es el cierre de transporte del host. Cuando falta, el pad se renderiza **deshabilitado**;
- `hidden` (`false` por defecto) oculta el dial entero, por ejemplo cuando no hay sesión viva.
- `items` (`HkRemoteDockItem[]`, `[]` por defecto) es la lista de asientos de la barra del dock. Una lista vacía conserva la forma de dial, así que un consumidor existente no se toca;
- `collapsed` (`false` por defecto) es `v-model:collapsed` — el estado plegado. Desplegarse desde el asa emite `false`; Escape o un pointerdown exterior emite `true`;
- `sheetOnMobile` (`false` por defecto) se reenvía al `HkPopover` de cada asiento: en anchos móviles (<768px), el panel abierto del asiento se acopla como hoja inferior — velo clicable, panel `aria-modal`, banda de título con cierre — en lugar del popover anclado. Los anchos de escritorio y la tarjeta del dial v1 no cambian.
- `open` (`undefined` por defecto) es `v-model:open` — la clave del asiento abierto propiedad del host. Si se omite, el dock conserva su estado interno de un solo asiento abierto; si se pasa (incluido `null`), el dock sigue la prop y las acciones del usuario emiten `update:open` en lugar de mutar, de modo que el host puede abrir automáticamente un asiento como el teclado al conectar;
- `popPadding` (`undefined` por defecto) reenvía un escalón de relleno de contenedor compartido al `HkPopover` (`padding`) de cada asiento. Sin definir, conserva exactamente el inset propio del popover; cualquier escalón `HkPad` (`"none"`, `"xs"`, `"sm"`, `"md"`, `"lg"`) da al cuerpo del panel ese marco de contenido estándar sin sobrescritura CSS del host.

El slot predeterminado son los controles de vista del host (ajustar/rellenar, un bloqueo de horizontal), renderizados como una fila dentro de la tarjeta bajo el pad — y, en la forma de barra del dock, como el asiento de cabeza de la barra.

## El contrato de transporte

`RemoteButtonActions` tiene exactamente dos métodos, y ambos son deliberadamente simples:

- `setButtons(padHeldMask)` recibe los **bits mantenidos por el propio pad** —la máscara absoluta de lo que el pad mantiene ahora mismo— en cada transición. *No* es el conjunto global de pulsados. Un host debe unirlo con todo otro mantenedor (el estado mantenido propio de un puntero virtual, la retención de otra superficie) antes de enviar un fotograma por el cable; reenviarlo tal cual suelta el bit de un mantenedor coexistente.
- `wheel(units)` recibe muescas verticales en la posición actual del puntero del host; positivo desplaza hacia arriba, alejándose del operador.

La convención de máscara es la máscara de UI que el lienzo de la consola de nodo ya habla: bit 0 izquierdo, bit 1 **central**, bit 2 derecho, exportada como `MASK_LEFT` / `MASK_MIDDLE` / `MASK_RIGHT`. Deliberadamente *no* es la máscara VNC (donde el bit 1 es derecho); un host que monte un transporte con forma VNC remapea en su propio límite.

```hikari tsx
import { HkRemoteInputDock, MASK_LEFT, MASK_MIDDLE, MASK_RIGHT, type RemoteButtonActions } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const wire = ref("idle");
const actions: RemoteButtonActions = {
  setButtons: (mask: number) => {
    const held = [MASK_LEFT, MASK_MIDDLE, MASK_RIGHT].filter((bit) => (mask & bit) !== 0).length;
    wire.value = `${held} button(s) held (mask ${mask})`;
  },
  wheel: (units: number) => { wire.value = `wheel ${units > 0 ? "up" : "down"}`; },
};

const surface: CSSProperties = { position: "relative", height: "280px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };

export default () => (
  <div style={surface}>
    <p style={{ color: "#e6edf3", margin: "12px" }}>{wire.value}</p>
    <HkRemoteInputDock actions={actions} />
  </div>
);
```

El ejemplo pinta una «superficie de sesión» oscura y deliberadamente sin dimensiones porque el acople se posiciona `absolute` contra su bloque contenedor: la caja con `position: relative` es a la que se ancla, y sin una se iría al ancestro posicionado más cercano.

## Semántica de mantener: el pad, la rueda y el descarte

Los tres botones del pad son solo de puntero: `pointerdown` pulsa, y `pointerup`, `pointerleave` y `pointercancel` sueltan todos. Cada transición envía la máscara mantenida actual del pad a través de `setButtons`, así que arrastrar fuera del botón lo suelta: el remoto nunca deja un botón enganchado porque el puntero salió del elemento.

Mantener un botón del pad mantiene la tarjeta abierta: el descarte por `pointerdown` exterior **se aparta** mientras haya un bit del pad mantenido. Ese es el flujo emblemático del teléfono —un pulgar mantiene, el otro trabaja el lienzo— y es la razón por la que el descarte no es un manejador simple de clic exterior.

Toda vía de desmontaje suelta a la fuerza: Escape, que `hidden` pase a verdadero mientras está abierto, y desmontar ponen a cero los bits mantenidos y envían `setButtons(0)`. Un botón eliminado no puede por lo tanto dejar nunca el remoto enganchado. El objeto `actions` que desaparece a mitad de gesto (una sesión caída) también suelta, porque el pad deshabilitado se tragaría de otro modo el `pointerup` que termina la retención.

Los botones de rueda son clics normales: `↑` envía `wheel(1)` y `↓` envía `wheel(-1)`.

```hikari tsx
import { HkRemoteInputDock, type RemoteButtonActions } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const live = ref(true);
const log = ref<string[]>([]);
const actions = ref<RemoteButtonActions | null>({
  setButtons: (mask: number) => { log.value = [...log.value, `buttons ${mask}`]; },
  wheel: (units: number) => { log.value = [...log.value, `wheel ${units}`]; },
});

const surface: CSSProperties = { position: "relative", height: "300px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };

export default () => (
  <div style={surface}>
    <button type="button" style={{ margin: "12px" }} onClick={() => { live.value = !live.value; actions.value = live.value ? actions.value : null; }}>
      {live.value ? "drop the session" : "restore the session"}
    </button>
    <p style={{ color: "#e6edf3", margin: "12px" }}>{log.value.join(" · ") || "nothing wired yet"}</p>
    <HkRemoteInputDock actions={actions.value} />
  </div>
);
```

Al soltar la sesión, `actions` pasa a nulo; el pad se deshabilita y cualquier retención se suelta con un último `buttons 0` en el registro. Ese es el camino de fallo de sesión viva, hecho visible.

## Modos, el dial oculto y el slot del host

El conmutador de modo es un `radiogroup` real: dos botones con `role="radio"`, `aria-checked`, un tabindex móvil (solo el activo es una parada de Tab) y manejo de teclas de flecha; Izquierda y Derecha alternan entre los dos modos y llaman a `update:mode`. El componente nunca almacena la elección, así que el `v-model` del host es la verdad.

`hidden` no renderiza nada en absoluto (el componente devuelve `null`), y cambiarlo a verdadero mientras la tarjeta está abierta cierra primero la tarjeta: suelta todos los bits mantenidos y aparta los escuchas de documento, así que un acople invisible no puede seguir tragándose Escape de toda la aplicación.

Los escuchas de `Escape` y de `pointerdown` exterior están en `document` en la fase de **captura**, que es lo que permite al acople cerrarse antes de que reaccione un modal ancestro; Escape llama a `preventDefault` y `stopPropagation` mientras el acople está abierto y no oculto.

El slot predeterminado se renderiza dentro de la fila propia de la tarjeta, bajo el pad: el sitio para ajustar/llenar, un bloqueo de horizontal o cualquier otro control de vista que añada la superficie dueña.

```hikari tsx
import { HkRemoteInputDock, type RemoteButtonActions } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const mode = ref<"direct" | "virtual">("direct");
const actions: RemoteButtonActions = { setButtons: () => {}, wheel: () => {} };
const surface: CSSProperties = { position: "relative", height: "300px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };

export default () => (
  <div style={surface}>
    <p style={{ color: "#e6edf3", margin: "12px" }}>mode: {mode.value}</p>
    <HkRemoteInputDock
      actions={actions}
      mode={mode.value}
      onUpdate:mode={(next: "direct" | "virtual") => { mode.value = next; }}
    >
      <button type="button" style={{ fontSize: "12px" }}>Fit</button>
    </HkRemoteInputDock>
  </div>
);
```

## La barra del dock (`items`) y el asa plegada (`collapsed`)

Los asientos de la barra del dock son vocabulario del host: el dock sabe CÓMO ser un dock y nada de lo que hace un asiento:

- `key` — la identidad estable del asiento;
- `icon` — un componente (lucide-vue-next trae el juego);
- `label` — el nombre accesible del asiento y el título de su popover (lo localiza el host);
- `disabled` — opcional; el asiento no puede abrir su popover;
- `popover` — el NOMBRE DEL SLOT que el dock renderiza dentro del popover de ese asiento.
- `active` — opcional; resaltado seleccionado persistente (el asiento abierto también cuenta como activo);
- `badge` — insignia de recuento en esquina opcional `{ count, max?, label? }` renderizada con `HkCornerBadge`; decorativa salvo que el host aporte `label`.

El dock renderiza un `HkPopover` por asiento, anclado sobre el botón (`placement="top"`), y mantiene exactamente uno abierto. El componente no incluye ningún panel: selector de modo, historial del portapapeles, explorador de archivos — cada panel es contenido del host, y el patrón de la casa para un selector de modo dentro de estos popovers es `HkTabs variant="segmented"` (un radiogroup segmentado), nunca un control nuevo.
Cada asiento es un `HkIconButton` envuelto en el `HkTooltip` estándar cuyo texto es el `label` del asiento, y el dial v1 lleva el mismo tooltip como nombre accesible. El contenido del panel abierto queda acotado dentro del popover (`max-height: min(60dvh, 32rem)`, `overflow-y: auto`, `overscroll-behavior: contain`), de modo que un panel alto —el teclado virtual con sus zonas extra, un historial largo— se desplaza internamente en lugar de desbordar la pantalla; el panel de `HkPopover` en sí queda intacto para otros consumidores.

`collapsed` pliega cualquiera de las dos formas en una franja de ~6px en el borde inferior del host, de ancho completo, etiquetada « Show remote tools ». Pulsar esa franja (ratón, lápiz o toque por igual) despliega el dock y emite `update:collapsed(false)`; pasar el puntero por encima solo aclara la barra (la barra de tareas de la máquina remota comparte ese borde, así que un despliegue al pasar el puntero taparía la imagen); Escape o un pointerdown exterior pliega la captura y emite `update:collapsed(true)`. Un dock plegado nunca se despliega por una interacción ajena: el asa es lo que lo abre; el foco de teclado en el asa es la segunda apertura documentada y mueve el foco al primer control. El dock solo se traga Escape cuando la tecla apunta al dock o a su panel de asiento abierto; una tecla pulsada en otro sitio sigue su camino, así que una captura nunca le roba Escape al remoto enfocado.

El ejemplo de abajo es la nueva forma de extremo a extremo: dos asientos con su panel en slot, y un asa plegada que el lector puede desplegar.

```hikari tsx
import { HkRemoteInputDock, type HkRemoteDockItem } from "@celestia-island/hikari";
import { Keyboard, Mouse } from "lucide-vue-next";
import { h, ref } from "vue";
import type { CSSProperties } from "vue";

const items: HkRemoteDockItem[] = [
  { key: "keyboard", icon: Keyboard, label: "Keyboard", popover: "keyboard-panel" },
  { key: "pointer", icon: Mouse, label: "Pointer", popover: "pointer-panel" },
];
const collapsed = ref(true);
const panel: CSSProperties = { display: "grid", gap: "6px", fontSize: "12px" };
const surface: CSSProperties = { position: "relative", height: "260px", border: "1px solid #ccc", borderRadius: "8px", background: "#0d1117" };

export default () => (
  <div style={surface}>
    {h(
      HkRemoteInputDock,
      {
        items,
        collapsed: collapsed.value,
        "onUpdate:collapsed": (next: boolean) => { collapsed.value = next; },
      },
      {
        "keyboard-panel": () => h("div", { style: panel }, "keyboard panel"),
        "pointer-panel": () => h("div", { style: panel }, "pointer panel"),
      },
    )}
  </div>
);
```
<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `mode` | <code>String as PropType&lt;"direct" &#124; "virtual"&gt;</code> | `"direct"` | — |
| `actions` | <code>Object as PropType&lt;RemoteButtonActions &#124; null&gt;</code> | `null` | — |
| `hidden` | `Boolean` | `false` | — |
| `items` | `Array as PropType<HkRemoteDockItem[]>` | `() => []` | — |
| `collapsed` | `Boolean` | `false` | — |
| `sheetOnMobile` | `Boolean` | `false` | — |
| `open` | <code>String as PropType&lt;string &#124; null&gt;</code> | `undefined` | — |
| `popPadding` | `String as PropType<HkPad>` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:mode` | <code>"direct" &#124; "virtual"</code> |
| `update:collapsed` | `boolean` |
| `update:open` | <code>string &#124; null</code> |

<!-- api:end -->

## El estado del asiento: active, badge y el open controlado

`active` marca un asiento como seleccionado de forma persistente, y la variante primaria del asiento sigue ese indicador o un popover abierto: un asiento cuenta como activo mientras su panel está abierto y conserva el resaltado tras cerrarse cuando el host fija `active`. Un asiento activo renderiza `data-active="true"` y `aria-current="true"`, porque el asiento abre un panel y la semántica de destino actual encaja.

`badge` renderiza una marca de recuento en esquina estándar mediante la primitiva `HkCornerBadge`: la marca se limita a `max` («9+») y se oculta en cero. Permanece decorativa (aria-hidden) salvo que el host aporte `label`, que nombra el recuento para las tecnologías de asistencia.

`open` es `v-model:open`: si se omite, el dock conserva su estado interno de un solo asiento abierto, mientras que un `open` enlazado sigue la prop y las pulsaciones de asiento, Escape y el cierre exterior emiten `update:open` (un cierre emite `null`). `popPadding` reenvía un escalón de relleno de contenedor compartido (`none`, `xs`, `sm`, `md`, `lg`) a cada popover de asiento, y en anchos de teléfono (<768px) la barra se mantiene en una sola fila con asientos compactos de 32px, desplazamiento horizontal y barra de desplazamiento oculta.

## Accesibilidad

- El dial es un `<button>` con `aria-expanded` y el nombre accesible «Remote input». Los botones de modo solo llevan `aria-checked` (el contrato `role="radio"`), así que el nombre del modo elegido llega a la tecnología de asistencia por el radiogroup («Pointer mode»), no por una línea de estado aparte.
- El radiogroup de modo anuncia comportamiento de flechas Izquierda / Derecha pero no implementa Inicio / Fin ni manejo de tecla de envoltura más allá del intercambio; ambas teclas simplemente cambian el modo actual.
- Los botones del pad son **solo de puntero**: responden a `pointerdown` / `pointerup`, no a `click` ni a una pulsación de teclado. Un usuario de teclado puede enfocarlos (son botones reales) pero la activación no hace nada, que es una limitación honesta de un gesto de mantener y no un descuido. Los botones de rueda, en cambio, son manejadores `onClick` ordinarios y sí funcionan desde el teclado.
- El pad y el grupo de modo son dos `group`s etiquetados dentro de la tarjeta, así que la tarjeta anuncia «Remote input controls» y sus dos conjuntos con sus propios nombres.
- Cuando falta `actions`, los botones del pad están `disabled`, lo que los retira del orden de Tab y los anuncia como no disponibles: el acople no solo parece inerte.
- Cada asiento de solo icono y el dial van envueltos en el `HkTooltip` estándar (el patrón de `HkIconButtonGroup`), así que el `label` accesible del asiento es también su pista al pasar el puntero; el `aria-label` propio del asiento sigue siendo el nombre accesible.
- Escape cierra la tarjeta y llama a `preventDefault` + `stopPropagation` mientras el escucha del telón está armado; un acople oculto no se traga nada. La vía de foco es la predeterminada del navegador: nada se atrapa y nada se restaura.
- El acople es `position: absolute` con un z-index de 3, por encima de la superficie de sesión y por encima del cursor virtual: es cromo sobre la superficie, así que toma eventos de puntero que de otro modo conducirían la sesión bajo su propia área.

## Componentes relacionados

- [DockBar](./dock-bar.md) — la barra de herramientas flotante general para una superficie de sesión, cuando los controles no son un pad de entrada remota.
- [VirtualKeyboard](./virtual-keyboard.md) — el teclado en pantalla que un asiento del dock abre normalmente en su popover.
- [VirtualMousePad](./virtual-mouse-pad.md) — la superficie de puntero cuyos botones planares se sientan en esta barra.
- [Fab](./fab.md) — la gramática de botón de acción flotante que sigue el dial de este acople.
