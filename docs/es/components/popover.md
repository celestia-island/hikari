---
title: Popover
icon: speech
component:
  layer: layer2
  group: popovers
  order: 110
  vue: HkPopover
  rust: Popover
---

# Popover Popover

`HkPopover` es la superficie anclada general de la biblioteca: un panel fijado a un disparador, teletransportado fuera del flujo del DOM, en cualquiera de las doce posiciones, con un velo de página detrás en escritorio y una forma de hoja inferior en teléfonos. Posee la superficie y nada más —el contenido es el slot del host—, así que es lo que toda interacción de «abrir algo junto a este control» usa como base.

- Recurra a él cuando el contenido pertenezca a un disparador y deba poder descartarse: un panel de filtros desde un botón de cabecera, una tarjeta de detalles desde una fila, un formulario compacto desde un verbo de barra de herramientas. Para una pista de hover use [Tooltip](./tooltip.md), una burbuja que no puede contener controles; para una lista de opciones use [SelectPanel](./select-panel.md) o [PopupSelect](./popup-select.md).
- **Este es la bisagra del grupo.** [PopupSelect](./popup-select.md) lo monta para su capa de lista (el espejo de Rust renderiza literalmente un `Popover` anidado); [Tooltip](./tooltip.md) es su hermano ligero en las mismas bandas del gestor de popups; [ContextMenuProvider](./context-menu-provider.md) y [SelectPanel](./select-panel.md) toman prestada la gramática de *superficie* de la familia (el lienzo `.hk-select-popout*` y la geometría en línea de `position: fixed`) en lugar de este componente. [FloatingLayer](./floating-layer.md) y [AmbientLayer](./ambient-layer.md) son las dos bandas siempre encendidas, no superficies ancladas.
- El disparador es del host: este componente nunca renderiza un botón, nunca se alterna solo y nunca decide cuándo abrirse. `modelValue` / `open` es controlado en ambos lados.

## Importación

```tsx
import { HkPopover } from "@celestia-island/hikari";
import type { PopupPlacement } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Popover, PopoverPlacement, PopoverSide, PopoverAlign,
                                   // PopoverAnchorRect, popover_position_style,
                                   // anchor_rect_from_element_id, popover_shields
use hikari_components::prelude::*; // PopoverProps, rsx!, VNode, EventHandler
```

La forma de Rust es `Popover(PopoverProps { … })`; el contenido es el campo `children: Element`. Dentro de `rsx!` el contenido del panel puede escribirse **directamente** como hijos del componente (ese es el espejo del slot predeterminado), y toda prop puede omitirse, salvo `open`, que vale `false` por defecto, así que un popover cerrado no renderiza nada en absoluto. En los valores predeterminados de Rust `backdrop` es `true` y `placement` es `bottom`.

> **El valor predeterminado de `open` en Rust es `false`; en Vue es una prop obligatoria.** Vue hace que `modelValue` sea `required: true`, así que allí no hay «estado predeterminado» sobre el que discrepar: la divergencia solo afecta a un host de Rust que olvide `open: true`. También significa que **todos los ejemplos de Rust de esta página pasan `open: true` explícitamente**: un panel anclado es invisible a una instantánea de otro modo, e incluso abierto el panel se pinta desde geometría en línea, no desde un tiempo de ejecución interactivo.

## Posicionamiento, geometría y la rama de hoja

La instancia también expone `reposition()`, que vuelve a medir el ancla y el panel en el siguiente fotograma de animación. Llámela tras un movimiento de layout que los observadores no ven: un cambio de transform de un ancestro, como un zoom de visor, mueve el ancla sin redimensionarla.

Las doce posiciones son `side` × `start | center | end`; los lados simples (`top`, `bottom`, `left`, `right`) significan *center*. Vue mide el elemento ancla cada vez que el panel se abre o la ventana se mueve, y después voltea y ciñe dentro del margen de la ventana. La forma de Rust toma un **rectángulo** —`PopoverAnchorRect { x, y, width, height }`, medido por el host con `platform::get_bounding_client_rect` o `anchor_rect_from_element_id("<id>")`— y la función pura `popover_position_style(placement, anchor, offset)` escribe `left` / `top` (o `bottom` / `right` para los lados `Top*` / `Left*`) más la alineación.

La rama de hoja se activa con `sheet_on_mobile` más el ancho de ventana en vivo (`< 768px`) en Rust y con `useBreakpoint().isMobile` en Vue. En la rama de hoja el panel lleva `role="dialog"`, `aria-modal="true"`, `tabindex="-1"`, una agarradera, una banda de título y un botón de cerrar; la rama anclada tiene `role="dialog"` y nada más modal.

```hikari tsx
import { HkPopover } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "220px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} type="button" onClick={() => { open.value = !open.value; }}>
      Details
    </button>
    <HkPopover
      modelValue={open.value}
      anchorRef={anchor.value}
      placement="bottom-start"
      title="Details"
      onUpdate:modelValue={(next: boolean) => { open.value = next; }}
    >
      <div>Opened from the toolbar.</div>
    </HkPopover>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:220px;padding-top:40px",
        // The trigger a host renders itself; the popover only needs its rect.
        div { style: "position:absolute;left:0;top:40px;right:0;height:0",
            Popover {
                open: true,
                placement: PopoverPlacement::BottomStart,
                offset: 4.0,
                backdrop: false,
                title: "Details".to_string(),
                anchor: Some(PopoverAnchorRect { x: 0.0, y: 40.0, width: 120.0, height: 32.0 }),
                on_open_change: Some(event_handler(move |_open: bool| {})),
                div { "Opened from the toolbar." }
            }
        }
    }
}
```

`padding` toma el enum de sangrado compartido del crate: la misma escala `HkPad` que lee todo contenedor. Vive en `hikari_components::utils`, **no** en el prelude ni en la raíz del crate, así que el segundo fence de Rust de arriba lleva su propia línea `use hikari_components::utils::HkPad;`: el envoltorio de fence del motor solo importa el glob de la raíz y el prelude. Omita `padding` y nunca necesitará esa línea.

Ambas tarjetas pintan el mismo panel abierto con los mismos modificadores: `div.hk-popover-panel.hk-popover-bottom-start.hii-dropdown-content` con `role="dialog"` y `aria-label="Details"`. La tarjeta TSX se comporta como un popover real: pulse el disparador, haga clic en cualquier otro sitio, pulse Escape; la tarjeta de Rust es una declaración estática del marco abierto, con `backdrop: false` porque está en un escenario con borde y de otro modo atenuaría toda la tarjeta.

> **Nota de instantánea.** Un popover de Vue solo se monta tras su borde de apertura (`machine.mounted`), así que aparece en una instantánea estática solo porque allí `open` empieza en `true`. El espejo de Rust renderiza desde el primer pintado siempre que `open: true`: no hay máquina de animación que esperar, y por eso también la tarjeta de Rust no puede mostrar una transición de salida.

`[D]` **Sin volteo automático y sin ceñido en Rust.** El espejo usa el lado y la alineación colocados tal cual: es la vía `autoFlip: false` de Vue, porque el volteo y el ceñido necesitan la caja *medida* del panel, y el crate no tiene emparejamiento de ref más medición. En la práctica: un panel de Rust cerca del borde de la ventana puede desbordarse; el host elige una posición que quepa.

## Descarte: el escudo, el host y lo que no está

Vue instala un escucha de clic en `document` en fase de captura mientras el panel está abierto; `closeOnBackdrop` lo condiciona, y se aplica tanto si el telón atenúa la página como si no. También perdona al ancla (`anchorRef.contains(target)`) y, algo crucial, perdona a una capa de popup *superior*, para que elegir una opción dentro de un emergente anidado no cierre de golpe el panel del padre.

El espejo de Rust mantiene la misma regla y reutiliza el escudo de clic exterior de todo el crate (`overlay::outside_click`): mientras la rama anclada está abierta, un clic fuera del host de la capa y fuera de `anchor_selector` pide al host cerrar mediante `on_open_change(false)`. **Pase el selector del disparador en `anchor_selector`**: de lo contrario un clic en el disparador cierra el panel antes de que corra su propia alternancia, y la alternancia lo vuelve a abrir.

`popover_shields(close_on_backdrop, sheet_branch)` es la declaración pura de la puerta: solo la rama anclada, y solo cuando `closeOnBackdrop` lo permite. La rama de hoja se descarta a través de su velo.

```hikari tsx
import { HkPopover } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "240px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} id="details-trigger" type="button" onClick={() => { open.value = !open.value; }}>
      Details
    </button>
    <HkPopover
      modelValue={open.value}
      anchorRef={anchor.value}
      placement="bottom-start"
      backdrop={false}
      closeOnBackdrop={false}
      glass={false}
      padding="md"
      onUpdate:modelValue={(next: boolean) => { open.value = next; }}
    >
      <div>Closes only on Escape.</div>
    </HkPopover>
  </div>
);
```

```hikari rust
use hikari_components::utils::HkPad;

rsx! {
    div { style: "position:relative;height:240px;padding-top:40px",
        div { style: "position:absolute;left:0;top:40px;right:0;height:0",
            Popover {
                open: true,
                placement: PopoverPlacement::BottomStart,
                backdrop: false,
                close_on_backdrop: false,
                glass: false,
                padding: Some(HkPad::Md),
                anchor: Some(PopoverAnchorRect { x: 0.0, y: 40.0, width: 120.0, height: 32.0 }),
                anchor_selector: Some("#details-trigger".to_string()),
                on_open_change: Some(event_handler(move |_open: bool| {})),
                div { "Closes only on Escape." }
            }
        }
    }
}
```

Las dos tarjetas muestran la forma de «el host posee el descarte»: en el lado TSX mediante `backdrop={false}` (sin velo de página), y después haga clic fuera del panel abierto y véalo cerrarse, porque un popover sin telón sigue descartándose con un clic exterior salvo que `closeOnBackdrop` diga otra cosa. La tarjeta de Rust desactiva esa vía directamente y además pasa `anchor_selector`, la *única* forma de decirle qué elemento es el disparador. La tarjeta de Rust nunca renderiza `#details-trigger`: una instantánea no tiene disparador que dibujar, y el selector es inerte sin una página donde escuchar (véase la nota siguiente).

> **Lo que una instantánea no puede mostrar (Rust).** `outside_click::arm` devuelve `false` en la plataforma de servidor o nativa —no hay documento donde escuchar—, así que el host de capa simplemente no lleva **ningún** atributo `data-hk-outside` en una instantánea renderizada. El comportamiento existe en la compilación del navegador; el marcado mostrado aquí es el fotograma estático honesto. No lea el atributo ausente como «el escudo no funciona».

> **Defecto del código fuente (Rust).** El manejo de Escape de `Popover` no tiene guarda `defaultPrevented`, a diferencia del `onPanelKeydown` de Vue; Vue cede deliberadamente la tecla a un control del slot que ya la consumió (la regla de precedencia de `HkModal` / `HkDrawer`), y el espejo de Rust cierra incondicionalmente. Un panel que aloje su propio manejo de Escape (un select anidado, un typeahead) cerrará el popover *y* ejecutará el manejador interno en la misma pulsación. Hasta que se arregle, evite anidar controles que posean Escape un nivel dentro de un `Popover` de Rust.

> **Defecto del código fuente (Rust).** En modo hoja el espejo emite `aria-modal="true"` exactamente como lo emite Vue, pero nada en el espejo de Rust atrapa el foco ni lo mueve a la hoja (se imprime `tabindex="-1"`, nunca se coloca el foco). Una superficie marcada como diálogo cuyo foco se queda en el disparador es una contradicción que un usuario de tecnología de asistencia notará. La forma de Vue enfoca el panel al abrir; el host de Rust debe hacerlo.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom"` | — |
| `offset` | `Number` | `4` | — |
| `autoFlip` | `Boolean` | `true` | — |
| `backdrop` | `Boolean` | `true` | — |
| `closeOnBackdrop` | `Boolean` | `true` | — |
| `closeOnEscape` | `Boolean` | `true` | — |
| `glass` | `Boolean` | `true` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `anchorRef` | <code>Object as PropType&lt;HTMLElement &#124; null&gt;</code> | `null` | — |
| `sheetOnMobile` | `Boolean` | `false` | — |
| `title` | `String` | `""` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `boolean` |
| `registered` | `PopupHandle` |
| `closed` | — |
| `mouseenter` | `MouseEvent` |
| `mouseleave` | `MouseEvent` |

### Rust

**Propiedades** — `Popover`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `placement` | `PopoverPlacement` | `PopoverPlacement::Bottom` | — |
| `offset` | `f64` | `4.0` | Side gap in px (Vue default 4). |
| `backdrop` | `bool` | `true` | Dim/detach the page behind the anchored panel (Vue default true). |
| `close_on_backdrop` | `bool` | `true` | Backdrop / scrim click closes (Vue default true). |
| `close_on_escape` | `bool` | `true` | Escape closes (Vue default true). |
| `glass` | `bool` | `true` | Glass chrome (adds `.hii-dropdown-content`; Vue default true). |
| `padding` | `Option<HkPad>` | `None` | Panel content-inset override (`--hk-pad`; see `utils::pad`). |
| `anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect to anchor against (see `anchor_rect_from_element_id`); without it the panel keeps the sheet's fixed default position. |
| `anchor_selector` | `Option<String>` | `None` | A CSS selector for the trigger this popover anchors against (Vue: `anchorRef`). |
| `sheet_on_mobile` | `bool` | `false` | Dock as a bottom sheet on mobile-width viewports (&lt;768px), exactly like Vue's `sheetOnMobile`. |
| `title` | `String` | `""` | i18n-resolved surface name (sheet heading + `aria-label`). |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:modelValue`). |

<!-- api:end -->

## Accesibilidad

- El panel anclado es un `role="dialog"` con el `title` como `aria-label` (Vue pasa `title || undefined`, Rust descarta un título vacío). Es **no modal**: `aria-modal` y `tabindex` solo se añaden en la rama de hoja. Déle un título: un popover sin título no tiene nombre accesible ninguno.
- La rama de hoja añade `aria-modal="true"` y toma el foco (`tabindex="-1"`), una agarradera que lo cierra, y una fila de cabecera con un botón ✕ etiquetado con el «Close» localizado. En móvil el popover *es* una capa de ventana; no ponga un segundo diálogo dentro. En Rust la mitad del foco no ocurre: véase el defecto del código fuente de arriba.
- `closeOnBackdrop` gobierna un *gesto de descarte* accidental, no la cerrabilidad: Vue nunca lo consulta cuando la migaja de la pila de modales descarta la hoja, y la hoja siempre renderiza su propia ✕. No lo reutilice como conmutador de «modal».
- Escape cierra el panel **salvo que un control de dentro haya consumido la tecla primero** (Vue comprueba `defaultPrevented`). Esa precedencia es lo que permite que un select anidado se cierre solo.
- El popover suprime las informaciones sobre herramientas nativas `title` en el ancla y sus descendientes mientras está abierto (Vue), así que una pista de hover no puede dispararse encima de la superficie abierta. Los títulos añadidos al subárbol *después* de abrir no se suprimen: son contenido previsto.
- Rust: no hay gestión de foco. El host debe mover el foco al panel al abrir, devolverlo al disparador al cerrar, y cerrar el panel con Escape cuando aloje la superficie dentro de una ventana mayor.
- `[D]` Los emits `mouseenter` / `mouseleave` de Vue se disparan en todo el panel, así que un host puede implementar el viaje por intención de hover entre disparador y panel sin el bucle abrir → salir → cerrar → entrar. El espejo de Rust no tiene tal par.

## Componentes relacionados

- [PopupSelect](./popup-select.md) — el selector construido sobre esta capa.
- [Tooltip](./tooltip.md) — el hermano solo de hover para pistas de texto.
- [SelectPanel](./select-panel.md) — la superficie desplegable que toma prestado el mismo lienzo y la misma geometría.
- [FilterTrigger](./filter-trigger.md) — un recurso de cabecera que aloja un panel en un popover.
- [FloatingLayer](./floating-layer.md) — cromo de página que sobrevive a la pila de ventanas, en lugar de una superficie anclada a un disparador.
