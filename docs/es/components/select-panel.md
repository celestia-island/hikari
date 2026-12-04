---
title: SelectPanel Panel de selección
icon: panel-bottom-open
component:
  layer: layer2
  group: popovers
  order: 160
  vue: HkSelectPanel
  rust: SelectPanel
---

# SelectPanel Panel de selección

`HkSelectPanel` es la **superficie** desplegable que abre un select, desprendida del disparador del select: dele un ancla y contenido de filas y se comporta exactamente como el panel que `HkSelect` habría abierto: ventana emergente en escritorio a un lado del disparador, hoja inferior en teléfonos, telón, agarradera, encabezado y las filas.

- Recurra a él cuando quiera el *aspecto y el comportamiento* de un desplegable sin ser un `<select>`: popovers de filtro anclados a botones de icono, popovers de listas de casillas, un selector con marcado de fila propio. Para un control con forma de campo que ya posee su disparador, use [PopupSelect](./popup-select.md); para un menú de verbos, [ContextMenuProvider](./context-menu-provider.md) toma prestado este lienzo; para contenido de panel de forma libre sin modelo de opciones, [Popover](./popover.md).
- Es el extremo de **estructura** de la cadena: [PopupSelect](./popup-select.md) es el componente que pone un disparador delante de una lista de tipo select, y en el lado de Vue ese compone `HkPopover`, no este panel. Lo que comparten es la gramática de DOM intercambiable (`hk-select-popout*`, `hk-select-sheet*`, `.hk-select-option`) y el ayudante de geometría, y por eso un menú contextual, un desplegable de select y un popover de panel aterrizan todos igual contra su ancla.
- Dos bandas de contenido, y importan: el slot predeterminado **se desplaza**, la cabecera fijada no. Ponga un campo de búsqueda de filtro vivo en `pinnedHeader` y se queda quieto mientras el catálogo se desplaza bajo él.

## Importación

```tsx
import { HkSelectPanel } from "@celestia-island/hikari";
import type { PanelAnchor, SelectPanelPlacement } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SelectPanel, SelectPanelBranch, SelectPanelPlacement,
                                   // select_panel_branch, select_panel_popout_style, select_panel_cap_style,
                                   // select_panel_rows, select_panel_commit_row, select_panel_key_action,
                                   // select_panel_outside_click_closes, SelectOption, SelectAnchorRect,
                                   // select_popout_style, step_highlight
use hikari_components::prelude::*; // SelectPanelProps, rsx!, VNode, Element, EventHandler
```

La forma en Rust es `SelectPanel(SelectPanelProps { … })`. Dos nombres de prop difieren de los de Vue: el ancla es un **rectángulo** (`SelectAnchorRect`, la misma forma que `PopoverAnchorRect`), y el *slot* `pinnedHeader` de Vue es `pinned_header: Option<Element>`. Las filas son un modelo tipado (`Vec<SelectOption>`) en lugar de marcado arbitrario.

## Colocación, paridad de ancho y el tope

`placement` es `bottom-start` (ambos por defecto), `bottom-center`, `bottom-end`, `top-start`, `top-center`, `top-end`. `offset` es el hueco al ancla (4px en ambos lados) y `matchAnchorWidth` ata el ancho mínimo de la ventana emergente al disparador, que es la paridad de select que necesita todo desplegable.

`maxHeight` limita la **ventana emergente de escritorio** y nada más: se publica como `--hk-select-panel-max-height` en `.hk-select-popout`, y la hoja móvil lo ignora deliberadamente (una hoja abraza su contenido hasta el techo de la familia del 80% de la ventana). Un valor mal formado no se sanea: se vuelve inválido en tiempo de valor calculado y resuelve a `max-height: none`, es decir sin tope.

```hikari tsx
import { HkSelectPanel } from "@celestia-island/hikari";
import type { PanelAnchor } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "300px", paddingTop: "8px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} type="button" onClick={() => { open.value = !open.value; }}>Mailbox</button>
    <HkSelectPanel
      open={open.value}
      anchorRef={anchor.value as unknown as PanelAnchor | null}
      placement="bottom-start"
      title="Mailbox"
      maxHeight="min(18rem, 45dvh)"
      onUpdate:open={(next: boolean) => { open.value = next; }}
    >
      <div class="hk-select-option">Inbox</div>
      <div class="hk-select-option">Archive</div>
    </HkSelectPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:300px;padding-top:8px",
        SelectPanel {
            open: true,
            options: vec![
                SelectOption { value: "inbox".to_string(), label: "Inbox".to_string(), disabled: false },
                SelectOption { value: "archive".to_string(), label: "Archive".to_string(), disabled: false },
            ],
            model_value: "inbox".to_string(),
            highlighted_index: 0,
            title: "Mailbox".to_string(),
            max_height: Some("min(18rem, 45dvh)".to_string()),
            anchor: Some(SelectAnchorRect { x: 0.0, y: 8.0, width: 180.0, height: 32.0 }),
            active_branch: Some(SelectPanelBranch::Popout),
        }
    }
}
```

Ambas tarjetas muestran la ventana emergente abierta bajo un disparador: `div.hk-select-popout-host[data-side="bottom"][data-align="start"]` envolviendo `div.hk-select-popout[aria-label="Mailbox"]`, con el tope en el panel interior. Las filas de Vue son lo que renderice el slot; las filas de Rust se generan a partir de `options` con las cuatro marcas `data-*`. La tarjeta TSX es un panel que funciona: pulse el disparador, haga clic en una zona de fila, pulse Escape o haga clic fuera; la tarjeta de Rust pinta el fotograma dado, con `active_branch` fijado en `Popout` para que un renderizado de servidor (que informa de un ancho de escritorio) nunca pueda desviarse al brazo de hoja.

> **Lo que una instantánea no puede mostrar (Rust).** La ventana emergente se renderiza con geometría en línea `position: fixed` a partir de `SelectAnchorRect`, y el espejo no la teletransporta; se pinta por lo tanto dentro de cualquier caja que haya escrito su host. Por eso todos los ejemplos de esta página pasan un `anchor` explícito y mantienen el panel dentro de un envoltorio acotado. El atributo de escudo `data-hk-outside` está **ausente** en un renderizado estático —`outside_click::arm` informa de «no hay página donde escuchar» fuera de un navegador— y su ausencia aquí no es un hueco de comportamiento.

## Las dos formas, y la banda fijada

`sheetOnMobile` (predeterminado `true` en ambos lados) acopla el panel como hoja inferior por debajo de 768px: telón (el clic cierra), panel `role="dialog"` + `aria-modal="true"`, agarradera, una fila de encabezado con una ✕, y después la lista. Por encima del punto de ruptura es la ventana emergente anclada. Vue decide una vez, en el borde de apertura, y recuerda la forma en que nació (`activeBranch`) para que un cruce de ventana a mitad de vuelo cierre con la forma con la que nació; el espejo de Rust toma eso como la prop controlada `active_branch`, o vuelve a decidir desde la ventana viva en cada renderizado.

`pinned_header` / el slot `pinnedHeader` es una decisión estructural, no de estilo: con él, la ventana emergente crece un modificador `is-pinned-header`, una cabeza `.hk-select-popout-pinned` y una región de desplazamiento `.hk-select-popout-body-host` → `.hk-select-popout-body` (la hoja recibe `.hk-select-sheet-pinned` entre la fila de título y el cuerpo). Sin él, la ventana emergente conserva el DOM previo al slot byte a byte y se desplaza como una sola caja.

```hikari tsx
import { HkSelectPanel } from "@celestia-island/hikari";
import type { PanelAnchor } from "@celestia-island/hikari";
import { h, ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "320px", paddingTop: "8px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} type="button" onClick={() => { open.value = !open.value; }}>Channel</button>
    <HkSelectPanel
      open={open.value}
      anchorRef={anchor.value as unknown as PanelAnchor | null}
      title="Channel"
      maxHeight="min(16rem, 45dvh)"
      onUpdate:open={(next: boolean) => { open.value = next; }}
      v-slots={{
        pinnedHeader: () => h("input", { "aria-label": "Filter channels", placeholder: "Filter" }),
      }}
    >
      <div class="hk-select-option">General</div>
      <div class="hk-select-option">Random</div>
    </HkSelectPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:320px;padding-top:8px",
        SelectPanel {
            open: true,
            options: vec![
                SelectOption { value: "general".to_string(), label: "General".to_string(), disabled: false },
                SelectOption { value: "random".to_string(), label: "Random".to_string(), disabled: false },
            ],
            highlighted_index: -1,
            title: "Channel".to_string(),
            max_height: Some("min(16rem, 45dvh)".to_string()),
            anchor: Some(SelectAnchorRect { x: 0.0, y: 8.0, width: 180.0, height: 32.0 }),
            active_branch: Some(SelectPanelBranch::Popout),
            pinned_header: Some(rsx! {
                input { "aria-label": "Filter channels", placeholder: "Filter" }
            }),
        }
    }
}
```

Ambas tarjetas llevan la banda: la tarjeta TSX mediante el slot `pinnedHeader` (la *presencia* de un slot es lo que lee `hasPinnedHeader()` en cada renderizado), la tarjeta de Rust mediante `pinned_header: Some(...)`. La columna resultante es la misma —cabeza fijada, host del cuerpo, cuerpo, filas— y las filas son las mismas marcas `.hk-select-option`. `max_height` sigue recayendo en el panel, porque con una cabecera fijada el panel es la columna flex cerrada que acota el cuerpo.

> **Hueco de Rust: sin transición, sin morfismo de tamaño, sin barra de desplazamiento de superposición.** El crate no incluye transiciones de entrada/salida (`hk-select-popout-*` / `hk-select-sheet-*` son nombres de `<Transition>` de Vue), ni máquina de superficies, ni guarda de volver, ni `scrollIntoView`, ni barra de desplazamiento de superposición. Renderiza las mismas cajas y deja la barra nativa a la hoja, que la oculta en el cuerpo exactamente como hace en el panel. La banda fijada cambia dónde *iría* una barra de desplazamiento, no que la haya.

## Teclas, el clic exterior y el reparto del estado

Vue guarda el escritor de `open` en el padre y `highlightedIndex` / `activeBranch` en refs locales; el panel reenvía `keydown` desde su superficie para que un propietario con un modelo de opciones (como `HkSelect`) pueda correr su propia navegación de flechas y Enter. El espejo de Rust no almacena nada: `open`, `highlighted_index` y `active_branch` son todos props con escritores `on_open_change` / `on_highlight_change` / `on_value_change`, y la gramática de teclas es la función pura `select_panel_key_action(key)`: las flechas avanzan el cursor dando la vuelta, Enter compromete la fila resaltada salvo que esté deshabilitada, y Escape cierra **y consume la tecla exactamente una vez** para que un diálogo que aloje el panel no se cierre con la misma pulsación.

El clic exterior es el escudo de página del crate solo en la rama de ventana emergente (la hoja se descarta por su telón). Necesita el selector del disparador en `anchor_selector`: de lo contrario un clic en el disparador cierra el panel antes de que corra su propia alternancia. `select_panel_outside_click_closes(open, sheet_branch, in_anchor, in_panel_host)` es el predicado exportado que un host puede consultar directamente.

```hikari tsx
import { HkSelectPanel } from "@celestia-island/hikari";
import type { PanelAnchor } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "300px", paddingTop: "8px" };
const anchor = ref<HTMLElement | null>(null);
const open = ref(true);

export default () => (
  <div style={frame}>
    <button ref={anchor} type="button" onClick={() => { open.value = !open.value; }}>Channel</button>
    <HkSelectPanel
      open={open.value}
      anchorRef={anchor.value as unknown as PanelAnchor | null}
      title="Channel"
      placement="top-start"
      sheetOnMobile={false}
      onUpdate:open={(next: boolean) => { open.value = next; }}
    >
      <div class="hk-select-option">General</div>
      <div class="hk-select-option">Random</div>
    </HkSelectPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:300px;padding-top:120px",
        SelectPanel {
            open: true,
            options: vec![
                SelectOption { value: "general".to_string(), label: "General".to_string(), disabled: false },
                SelectOption { value: "random".to_string(), label: "Random".to_string(), disabled: false },
            ],
            highlighted_index: 1,
            title: "Channel".to_string(),
            placement: SelectPanelPlacement::TopStart,
            anchor: Some(SelectAnchorRect { x: 0.0, y: 120.0, width: 180.0, height: 32.0 }),
            anchor_selector: Some("#channel-trigger".to_string()),
            active_branch: Some(SelectPanelBranch::Popout),
            sheet_on_mobile: false,
        }
    }
}
```

La colocación hacia arriba es el punto: un control cerca del fondo de una página abre su panel **encima** del disparador, y ambas tarjetas lo dicen con `top-start` (la geometría de Rust escribe `bottom` en lugar de `top`, así que no necesita altura de panel). La tarjeta de Rust añade `anchor_selector` porque un rectángulo no puede responder «¿aterrizó la pulsación en el disparador?», y `sheet_on_mobile: false` fija la ventana emergente en el lado de Rust, que es lo que la tarjeta TSX obtiene gratis por no salir nunca del punto de ruptura de escritorio en una vista previa.

`[D]` **Sin volteo automático, sin fijado.** Ambas funciones necesitan la caja del panel *medida* (`offsetWidth` / `offsetHeight`, la ventana de popup, el fijado al margen) y el crate no tiene emparejamiento de ref más medición. El espejo de Rust usa el lado y la alineación colocados tal cual (exactamente la vía `autoFlip: false` de Vue), así que `data-side` / `data-align` llevan la orientación **colocada** donde Vue escribe la **resuelta**.

`[D]` **Sin cierre automático por punto de ruptura.** Vue cierra un panel abierto cuando la ventana cruza 768px. La rama de Rust se vuelve a decidir por renderizado (o se fija con `active_branch`); el host reevalúa al redimensionar mediante la exportada `select_panel_branch(sheet_on_mobile, viewport_width)`.

> **Defecto del código fuente (Rust).** `SelectPanelProps::open` se documenta como «Vue: `open`, required — CONTROLLED (the parent owns the flag)» pero **no lleva `#[default]`**: la tabla de API generada de arriba muestra un `false` en la columna Default solo porque la herramienta recurre al valor predeterminado del propio tipo. Un sitio de llamada de Rust *sí* tiene que escribir por lo tanto `open:`, y `..Default::default()` produce silenciosamente `open: false`. Nada se rompe; el riesgo es un host que construye props con `..Default::default()` y renderiza nada sin avisar, porque un panel cerrado produce por diseño un vnode vacío («un panel cerrado no monta ninguna superficie»). Pase `open: true` (o la marca real del host) explícitamente.

> **Defecto del código fuente (Rust).** El glifo ✕ del brazo de hoja se dibuja con `IconButtonSize::glyph_px` (20px con tamaño 32) en lugar del 16 literal de Vue, una divergencia a nivel de fila que el espejo de `IconButton` documenta para quienes llaman. Es cosmético, pero significa que el botón de cerrar de la hoja se ve más grande en el lado de Rust que en el de Vue.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `open` | `Boolean` | — | ✓ |
| `anchorRef` | <code>Object as PropType&lt;PanelAnchor &#124; null&gt;</code> | `null` | — |
| `title` | `String` | `""` | — |
| `placement` | `String as PropType<SelectPanelPlacement>` | `"bottom-start"` | — |
| `autoFlip` | `Boolean` | `true` | — |
| `offset` | `Number` | `4` | — |
| `matchAnchorWidth` | `Boolean` | `true` | — |
| `maxHeight` | `String` | `undefined` | — |
| `sheetOnMobile` | `Boolean` | `true` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:open` | `boolean` |
| `keydown` | `KeyboardEvent` |

### Rust

**Propiedades** — `SelectPanel`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Vue: `open`, required — CONTROLLED (the parent owns the flag). |
| `options` | `Vec<SelectOption>` | `[]` | The rows the surface carries. |
| `model_value` | `String` | `""` | The row that reads as selected (`data-checked`). |
| `highlighted_index` | `i32` | `-1` | Keyboard/pointer highlight; `-1` means "none" (Vue: the local `highlightedIndex` ref). |
| `title` | `String` | `""` | Sheet heading and the popout's `aria-label` (Vue: `title`, published as <code>title &#124;&#124; undefined</code>). |
| `placement` | `SelectPanelPlacement` | `SelectPanelPlacement::BottomStart` | Desktop-popout placement (Vue default `"bottom-start"`). |
| `offset` | `f64` | `4.0` | Gap between the trigger and the popout, in px (Vue default 4). |
| `match_anchor_width` | `bool` | `true` | Tie the popout's minimum width to the trigger (Vue default true). |
| `max_height` | `Option<String>` | `None` | Cap for the DESKTOP POPOUT, as any CSS length (Vue: `maxHeight`). |
| `pinned_header` | `Option<Element>` | `None` | Vue's `pinnedHeader` SLOT: chrome that must stay reachable while the content scrolls — a live-filter search field above a long catalog, first of all. |
| `sheet_on_mobile` | `bool` | `true` | Dock as a bottom sheet on phone-width viewports (Vue default true). |
| `active_branch` | `Option<SelectPanelBranch>` | `None` | The form factor the surface opened in (Vue's local `activeBranch` ref, promoted like the other refs). |
| `anchor` | `Option<SelectAnchorRect>` | `None` | The trigger rect to anchor against (`feedback::popover:: anchor_rect_from_element_id` measures one by id). |
| `anchor_selector` | `Option<String>` | `None` | A CSS selector for the trigger the host anchors against (Vue: `anchorRef`). |
| `class` | `String` | `""` | Extra class on the surface root (the popout host / the sheet panel). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:open`). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Fires with the chosen row's value. |
| `on_highlight_change` | `Option<EventHandler<i32>>` | `None` | Fires with the desired highlight index. |

<!-- api:end -->

## Accesibilidad

- Nombre la superficie con `title`: pasa a ser el `aria-label` de la ventana emergente, y en la hoja es a la vez el encabezado y el nombre accesible. Un panel sin título es una capa sin nombre.
- El brazo de hoja es un diálogo real: `role="dialog"`, `aria-modal="true"`, `tabindex="-1"`, una agarradera y una ✕ etiquetada con el «Close» localizado. El brazo de ventana emergente no tiene `role` propio: se espera que las filas lleven la semántica. Vue reenvía `keydown` al propietario para que su modelo de opciones aporte `aria-selected` / roles de listbox; el espejo de Rust renderiza marcas `div.hk-select-option` y deja los roles al envoltorio propio del host.
- Escape cierra una capa y consume la tecla (`select_panel_key_action` → `CloseAndConsume`), para que un diálogo que aloje el panel conserve su propio Escape. Las flechas dan la vuelta; Enter solo compromete una fila comprometible; toda otra tecla se reenvía.
- El panel debe tener el foco para que sus teclas lleguen, y la hoja de Vue se enfoca a sí misma al abrir. El espejo de Rust no: el host mueve el foco dentro y lo devuelve al cerrar.
- Las filas marcan el estado con atributos de **solo presencia**: `data-highlighted`, `data-checked`, `data-disabled` están presentes (`="true"`) o ausentes, nunca `="false"`, porque un `"false"` serializado seguiría coincidiendo con un selector `[data-*]`. Léalos como booleanos, no como cadenas.
- Ponga el campo de búsqueda en `pinnedHeader`, no en el contenido desplazable: de lo contrario el primer deslizamiento desplazaría el filtro (y su anillo de foco) fuera de la hoja.
- `[D]` Vue ejecuta un filtro de títulos duplicados en la hoja móvil (`.hk-sheet-dup-title` oculta contenido que abre repitiendo el título del panel). El espejo de Rust solo renderiza filas y nunca escanea; la clase sigue siendo un gancho para hosts que alojan su propio marcado.

## Componentes relacionados

- [PopupSelect](./popup-select.md) — el control de disparador más lista construido junto a este panel.
- [Popover](./popover.md) — la superficie anclada genérica, cuando el contenido no tiene modelo de opciones.
- [ContextMenuProvider](./context-menu-provider.md) — el menú anclado al puntero sobre este lienzo.
- [Select](./select.md) — el campo canónico del que se extrajo esta superficie.
