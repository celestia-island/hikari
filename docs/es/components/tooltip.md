---
title: Información sobre herramientas
icon: message-square-text
component:
  layer: layer2
  group: popovers
  order: 120
  vue: HkTooltip
  rust: Tooltip
---

# Tooltip Información sobre herramientas

`HkTooltip` es la pista ligera: una burbuja de texto anclada a un disparador, mostrada tras un breve retardo al pasar por encima o al recibir el foco, y retirada cuando el puntero o el foco se van. En el lado de Vue el mismo componente también lleva un segundo modo —`trigger="click"`— que convierte la burbuja en una pequeña superficie de confirmación con sus propias acciones.

- Recurra a él para una anotación que *describe* un control: el significado de un glifo, un valor truncado, un atajo de teclado. Es texto más, en modo clic, una decisión: nunca un menú de opciones; para una lista use [PopupSelect](./popup-select.md), para un panel con contenido use [Popover](./popover.md).
- La burbuja no puede contener nada que el usuario deba pulsar en modo hover, y nunca bloquea el puntero: la hoja activa `pointer-events: none` para que una pista no pueda comerse el clic que la invocó. El modo clic restaura los eventos de puntero solo mientras la burbuja está visible.
- Se sitúa junto a [Popover](./popover.md) en lugar de encima: ambas son superficies del gestor de popups (la banda de informaciones sobre herramientas), y ninguna se construye con [FloatingLayer](./floating-layer.md). [SelectPanel](./select-panel.md) y [PopupSelect](./popup-select.md) no lo renderizan; una información sobre herramientas sobre una fila de un select es decisión del propio host.

## Importación

```tsx
import { HkTooltip } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Tooltip, TooltipPlacement, TooltipTouchHintRequest, TOOLTIP_GAP_PX,
                                   // TOOLTIP_DEFAULT_DELAY_MS, TOOLTIP_TOUCH_SUPPRESS_MS,
                                   // tooltip_position_style, tooltip_position_declarations,
                                   // tooltip_pixel_snap_delta, next_tooltip_id
use hikari_components::prelude::*; // TooltipProps, rsx!, VNode, EventHandler
```

La forma en Rust es `Tooltip(TooltipProps { … })`; el disparador es el campo `children: Element` y puede escribirse directamente como hijos del componente dentro de `rsx!`. Toda prop puede omitirse: `text` vale `""` por defecto (Vue también la hace opcional, `String` con `default: ""`), `placement` arriba, `delay` 300 ms.

## Hover, foco, retardo y los cuatro lados

Una información sobre herramientas se activa con `mouseenter` y con `focusin` (los eventos de foco burbujean, y por eso el envoltorio usa el par `in`/`out` en lugar de `focus`/`blur`). Tras `delay` la burbuja aparece; salir la oculta y cancela una aparición pendiente. En el runtime de Vue, la mitad de foco sigue la heurística `:focus-visible` de la plataforma: un cursor que un script coloca tras un gesto de **puntero** —una ventana que pone el foco en su primer control al abrirse con el ratón, un script del anfitrión que mueve el foco— no es visible-teclado y no abre burbuja — **salvo en un control que acepta entrada de teclado** (`input`, `textarea`: la plataforma los marca siempre como focus-visible, así que un campo de texto con title en una ventana abierta con el ratón sigue mostrando su burbuja); una ventana abierta con el **teclado** conserva la burbuja del control que enfoca, que es la pista del lector de teclado; un motor sin la pseudoclase mantiene el comportamiento anterior y se activa con cualquier foco. Una burbuja nacida de un foco se retira con el siguiente `pointerover` fuera del disparador (es la ENTRADA en un elemento ajeno lo que retira la burbuja, no el movimiento dentro de él) — el espejo de Rust no tiene ninguna de las dos reglas; véase la nota `[D]` bajo Accesibilidad. Un `text` vacío no muestra nada en absoluto: una burbuja vacía es peor que ninguna, y ambos tiempos de ejecución lo comprueban.

La colocación es uno de cuatro lados —`top` (el predeterminado), `bottom`, `left`, `right`— con un hueco de 8px (`TOOLTIP_GAP_PX` en el lado de Rust, el mismo `TOOLTIP_GAP_PX` en `runtime/tooltipPosition.ts` de Vue). La geometría es una **función pura** en ambos lados: `tooltip_position_declarations(rect, placement, max_width)` devuelve las cinco declaraciones en el orden de Vue —`width: max-content`, `max-width` opcional, `top`, `left`, `transform`— y `tooltip_position_style` las une en una sola cadena en línea.

```hikari tsx
import { HkTooltip } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "flex", gap: "12px", paddingTop: "48px" };

export default () => (
  <div style={frame}>
    <HkTooltip text="Save changes" placement="top">
      <button type="button">Save</button>
    </HkTooltip>
    <HkTooltip text="Discard this draft" placement="bottom" delay={0}>
      <button type="button">Discard</button>
    </HkTooltip>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;padding-top:48px",
        Tooltip {
            text: "Save changes".to_string(),
            placement: TooltipPlacement::Top,
            button { "type": "button", "Save" }
        }
        Tooltip {
            text: "Discard this draft".to_string(),
            placement: TooltipPlacement::Bottom,
            delay: 0,
            button { "type": "button", "Discard" }
        }
    }
}
```

Ambas tarjetas renderizan el mismo contrato de DOM: `span.hk-tooltip-wrapper[data-position]` → `span.hk-tooltip-trigger` (el botón) y `div.hk-tooltip-popup.hk-tooltip-{placement}[role="tooltip"]` → `div.hk-tooltip-content`. La diferencia es *cómo* se hace visible la burbuja, y en las tarjetas de esta página, que ninguna burbuja es visible: una vista previa estática no puede pasar por encima de un disparador (véase la nota de abajo).

> **La instantánea muestra el estado oculto (Rust, deliberadamente).** Vue monta el popup de forma perezosa en el primer enganche y alterna `.hk-tooltip-visible`; el espejo de Rust renderiza el popup desde el primer pintado y el propio `opacity: 0` de la hoja lo mantiene invisible: el comentario de documentación de la regla `HkTooltip.scss` lo dice. Nada de ninguno de los dos ejemplos abre una burbuja, y una vista previa estática no puede pasar por encima de un disparador. La burbuja visible por lo tanto **no** forma parte de los ejemplos de esta página; en la tarjeta TSX los mismos dos botones la muestran de verdad al pasar por encima o al enfocar, tras el retardo.

`[D]` **El portador de la visibilidad difiere por diseño.** Vue alterna una clase; el espejo de Rust escribe el `opacity` en línea del popup (0 ↔ 1), la declaración exacta que lleva la regla `.hk-tooltip-visible`, porque los ganchos del cuerpo de componente tienen alcance de renderizado en tairitsu 0.5.22 y una marca `visible` que viva un solo renderizado la reiniciaría cualquier re-renderizado del padre. La clase se queda en la hoja para la forma de Vue y para los hosts que la definan ellos mismos.

`[D]` **El anillo visible solo se enciende tras la colocación (2026-12-16).** La clase `hk-tooltip-visible` de Vue depende de `visible && placed`: una burbuja recién montada lleva `hk-tooltip-unplaced` (el `visibility: hidden` de la hoja) hasta que el pase de posicionamiento escribe sus coordenadas, así que una burbuja de posición fija jamás se pinta en su posición estática — el final de `body` — antes de llegar a su disparador. El espejo Rust no se ve afectado: no tiene teletransporte (el popup se dibuja en el sitio, en el ancla), su primer fotograma ya está sobre el ancla y `reveal()` sigue escribiendo `opacity` directamente.

`[D]` **El montaje perezoso no se reproduce.** El popup de Vue existe solo tras el primer enganche (una lista densa de etiquetas con informaciones sobre herramientas nunca pasadas por encima no cuesta ningún nodo teletransportado, ni registro de banda, ni cableado de puntero). El espejo de Rust renderiza el popup desde el primer pintado y nunca se registra con un gestor de popups.

## Lo que el espejo de Rust no hace

El espejo deja estas piezas de Vue al host, porque dependen de cosas que un renderizado sin estado no puede sostener:

- la división de `ancestorZoom(document.body)` (`runtime/cssZoom.ts`): el factor es 1.0 en toda raíz que no lleve zoom de CSS;
- la pasada de medir y fijar de `applyTooltipPosition` (volteo, tope, encogimiento, fijado al margen de la ventana): una burbuja que se saldría del margen **no** se voltea ni se encoge, conserva la colocación de su ancla;
- el borde `afterLeave` y cualquier driver de transición de salida, así que no hay ningún evento de «terminó de salir» que informar.

`max_width` sigue anulando el tope propio de 280px de la hoja, y se escribe en la misma posición en que lo escribe Vue (`width` primero, después `max-width`).

```hikari tsx
import { HkTooltip } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { paddingTop: "48px" };

export default () => (
  <div style={frame}>
    <HkTooltip text="Region: eu-west-1, zone: b, replica lag: 42 ms" maxWidth="120px" placement="right">
      <button type="button">eu-west-1 · b</button>
    </HkTooltip>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "padding-top:48px",
        Tooltip {
            text: "Region: eu-west-1, zone: b, replica lag: 42 ms".to_string(),
            placement: TooltipPlacement::Right,
            max_width: Some("120px".to_string()),
            delay: 0,
            button { "type": "button", "eu-west-1 · b" }
        }
    }
}
```

El tope es el punto de estas dos tarjetas: el mismo texto largo ajustado con `max-width: 120px` en lugar de los 280px de la hoja. En el lado de Rust el estilo en línea del popup es `width:max-content;max-width:120px` desde el primer pintado; en el lado TSX se escribe cuando se engancha la burbuja. Ninguna de las dos tarjetas puede mostrar la caja ajustada de forma estática: pase por encima del disparador TSX, o ejecute el ejemplo de Rust en una compilación wasm.

El modelo de teclado, para el host que tenga que espejarlo: `ArrowDown` / `ArrowUp` y `Enter` pertenecen al disparador en el uso normal; la información sobre herramientas misma no posee ninguna tecla, y Escape no hace nada en modo hover. En modo clic la forma de Vue cierra con Escape y con una pulsación de puntero fuera del disparador y de la burbuja, y devuelve el foco al disparador.

> **Lo que el espejo de Rust no puede ejecutar: táctil.** Vue entrega una pulsación táctil o de lápiz a `runtime/touchHint.ts` (`armTouchHint(wrapper, text, { pointerId, origin })`): una pulsación larga muestra una barra de pista acoplada arriba, un toque rápido no muestra nada, y los eventos de ratón sintéticos de la pulsación se suprimen durante 600 ms (`TOOLTIP_TOUCH_SUPPRESS_MS`). El espejo no puede correr ese reconocedor: necesita escuchas de captura a nivel de documento, y `tairitsu_vdom::DomOps` tiene alcance de elemento.

> **Defecto del código fuente (Rust).** El id del popup se asigna por **renderizado** (`next_tooltip_id()` dentro del cuerpo del componente), no una vez por instancia como hace Vue (`popupSeq` en setup). El comentario de documentación lo reconoce («reasignado por renderizado en lugar de una vez por instancia») y mantiene el gancho de medición (`data-hk-tooltip-anchor`) sincronizado para que un manejador nunca apunte a un elemento obsoleto, pero cada re-renderizado de un tooltip de Rust reescribe el id en el envoltorio.

> **Defecto del código fuente (Rust).** `aria-describedby` se renderiza **estáticamente** en el envoltorio, así que cada información sobre herramientas de la página —incluidas las miles de una lista densa que nunca se muestran— es un enlace de descripción permanente. Vue lo enlaza solo mientras existe su popup montado de forma perezosa (`visible`), y por eso un lector de pantalla en Vue anuncia la pista solo cuando de verdad está arriba. En el lado de Rust la descripción está siempre asociada; ese es un compromiso deliberado (el envoltorio no puede saber cuándo aparece la burbuja).

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `text` | `String` | `""` | — |
| `placement` | `String as PropType<TooltipPlacement>` | `"top"` | — |
| `delay` | `Number` | `300` | — |
| `maxWidth` | `String` | `undefined` | — |
| `trigger` | `String as PropType<TooltipTrigger>` | `"hover"` | — |
| `allowBandOverlap` | `Boolean` | `false` | — |

### Rust

**Propiedades** — `Tooltip`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `text` | `String` | `""` | The hint text (`hk-tooltip-content`). |
| `placement` | `TooltipPlacement` | `TooltipPlacement::Top` | Which side of the trigger the bubble is anchored to. |
| `delay` | `u32` | `TOOLTIP_DEFAULT_DELAY_MS (300)` | Milliseconds between the engage and the bubble (Vue default 300). |
| `max_width` | `Option<String>` | `None` | Inline `max-width` override (Vue: `maxWidth`, default `undefined` — the sheet's own `max-width: 280px` then applies). |
| `children` | `Element` | `(empty)` | The trigger (Vue: the default slot), rendered inside `span.hk-tooltip-trigger`. |
| `class` | `String` | `""` | Extra class appended to the wrapper (Vue: attribute fallthrough). |
| `on_touch_hint` | `Option<EventHandler<TooltipTouchHintRequest>>` | `None` | The touch/pen handover (see the file header's touch delta). |

<!-- api:end -->

## Accesibilidad

- La burbuja es `role="tooltip"`; el envoltorio es el ancla que la describe. En Vue el envoltorio lleva `aria-describedby` **mientras la burbuja está visible**; el espejo de Rust lo lleva permanentemente: véase el defecto del código fuente de arriba antes de confiar en cuándo se anuncia una descripción.
- Una pista es un suplemento, nunca el único nombre. Ponga el significado real en el texto propio del disparador o en su `aria-label`; si la información sobre herramientas desaparece al desenfocar, un usuario de teclado que nunca pasa por encima no obtiene nada.
- El modo hover no acepta eventos de puntero, así que la burbuja nunca puede cubrir su disparador ni puede pasársele por encima. No ponga enlaces en informaciones sobre herramientas de hover: son inalcanzables por diseño.
- `trigger="click"` (Vue) es un contrato distinto: la burbuja pasa a `role="dialog"` con `aria-haspopup="dialog"` y un `aria-expanded` vivo en el envoltorio, toma el foco al abrir (`tabindex="-1"`), se cierra con Escape (devolviendo el foco al disparador) y con una pulsación de puntero exterior, y marca el popup cerrado `inert` para que sus acciones no sean ni paradas de tabulación ni anunciadas. Úselo para formas de «¿estás seguro?», y pase la pregunta en `text`: pasa a ser el nombre de la superficie.
- Táctil: una burbuja anclada bajo el dedo oculta el propio elemento que se está inspeccionando, y por eso la bola se entrega a la barra de pista acoplada arriba en ambos lados. En un toque rápido no se muestra nada.
- `[D]` El espejo de Rust no tiene modo clic, ni `inert`, ni cableado de descarte, ni devolución del foco. Una superficie de confirmación en el lado de Rust es un [Popover](./popover.md) con su propio `on_open_change`, no un `Tooltip`.
- `[D]` El espejo de Rust no tiene ni compuerta de modalidad de foco ni cesión al puntero: se muestra en cada `focusin`, programático o no, y solo se retira con focusout o mouseleave. Una ventana que coloca el cursor por script sigue mostrando un tooltip de Rust.

## Componentes relacionados

- [Popover](./popover.md) — el hermano interactivo: el mismo anclaje, un panel real, descarte y foco.
- [IconButton](./icon-button.md) — el disparador habitual de una pista de glifo.
- [PopupSelect](./popup-select.md) — cuando lo que hay junto a un control es una elección, no una descripción.
- [FloatingLayer](./floating-layer.md) — el otro lado de la misma banda: cromo que debe sobrevivir a las ventanas.
