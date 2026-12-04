---
title: ModalBreadcrumb Migaja de ventana
icon: layers-2
component:
  layer: layer2
  group: navigation
  order: 70
  vue: HkModalBreadcrumb
  rust: ModalBreadcrumb
---

# ModalBreadcrumb Migaja de ventana

`HkModalBreadcrumb` es la migaja de **ventanas** abiertas en lugar de páginas: una tira centrada sobre la cabecera de la aplicación que lista la pila de capas —todo modal y cajón, más cualquier superficie de tipo desplegable que esté bloqueando la página como lo haría una ventana— y deja al usuario salir de ella paso a paso. No renderiza nada en absoluto hasta que la pila tiene dos capas, porque una sola ventana no tiene entre qué navegar.

- Las capas de la tira son la pila de capas de popups, no el enrutador: para un rastro por rutas use una migaja de enlaces simple, y para las superficies que se apilan véanse `HkModal`, `HkDrawer` y `HkPopover`.
- Cada migaja muestra el nombre de una capa (recortado a un presupuesto de etiqueta); la pila completa, la más alta primero y con nombres enteros, vive en el menú «…»: la tira es una ayuda de navegación, no un inventario completo.
- La tira es cromo, no un diálogo: no abre ninguna ventana propia, y pedir cerrar capas por encima de una elección es una petición: una capa cuyo dueño no registró canal de cierre simplemente se queda.

## Importación

```tsx
import { HkModalBreadcrumb } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ModalBreadcrumb, ModalBreadcrumbProps, ModalBreadcrumbLayer
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, PopoverAnchorRect
```

La forma en Rust es una función simple, `ModalBreadcrumb(ModalBreadcrumbProps { … })`. Toda prop puede omitirse dentro de `rsx!`; un `layers` omitido es una pila vacía, que no renderiza nada: lo mismo que la puerta `visible` de Vue.

## La pila y sus migajas

La tira ordena las capas que recibe por `z_index` —el orden de pintado de la pila, así que la ventana más alta es la última migaja— y conserva los tipos de ventana (`modal`, `drawer`) incondicionalmente, más cualquier otro tipo solo mientras esté `blocking`. Una marca de bloqueo es lo que lleva una superficie de tipo desplegable mientras está acoplada como hoja inferior; un menú anclado de escritorio es un accesorio no bloqueante y nunca aparece aquí. Cada capa superviviente pasa a ser una migaja, y la actual (la más alta) toma la clase de acento para que la vista aterrice en donde está realmente el usuario; las migajas se separan con un cheurón.

Una capa que no lleva nombre no se queda sin nombre: recurre a un último recurso localizado: «Window» para un tipo de ventana, «Menu» para una superficie de tipo desplegable—, así que una ventana sin nombre sigue leyéndose como ventana en lugar de como un «Layer 3» desnudo. Un título *vacío* toma la misma reserva también, porque el `title || fallback` de Vue es una prueba de veracidad y no una comprobación de nulo.

`max_label_units` es lo más largo que puede renderizarse una etiqueta, en unidades de glifo de ancho completo (un ideograma CJK es 1, un glifo latino 0.5), y el recorte cuenta dentro de ese presupuesto. Una etiqueta que cabe se renderiza byte a byte; una que no se recorta y pasa a ser una migaja pulsable que revela el nombre entero (véase la última sección).

```hikari tsx
import { HkModalBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "120px", background: "#eef2f7", borderRadius: "12px" };

export default () => (
  <div style={stage}>
    <HkModalBreadcrumb />
  </div>
);
```

```hikari rust
let layers = vec![
    ModalBreadcrumbLayer::new("settings", "modal", 1000, "Settings"),
    ModalBreadcrumbLayer::new("account", "drawer", 1002, "Account details"),
    ModalBreadcrumbLayer::new("rename", "modal", 1004, "Rename workspace"),
];
rsx! {
    div { style: "position:relative;height:120px;background:#eef2f7;border-radius:12px",
        ModalBreadcrumb { layers: layers, strip_top_px: Some(24.0) }
    }
}
```

Las dos mitades de este par no son simétricas, y la razón es el origen de la pila. Vue no tiene prop `layers` en absoluto: lee el registro de popups de la aplicación, así que la única manera de dar a la tira algo que mostrar es abrir ventanas reales, que una página de documentación no debe dejar detrás. La mitad TSX renderiza por lo tanto el componente sin pila, que es *también* la descripción honesta de su estado predeterminado: nada en absoluto. La mitad de Rust toma la pila como prop y es una tira completa y autónoma de tres capas.

## Plegado, disparador y menú

Cuando la pila es más ancha que la tira, las capas **iniciales** se pliegan tras un disparador «…»; la cola se sigue renderizando con normalidad, y el disparador se queda montado siempre que su menú esté abierto. Qué prefijo se pliega se decide a partir de anchos medidos en Vue y de la matemática pura en Rust, pero la respuesta es la misma en ambos: gana la cola visible más larga, y la última capa nunca se pliega: si incluso la capa actual sola desborda, conserva la tira y su propio recorte.

`hidden_count` es cuántas capas iniciales se sientan tras el disparador, y está fijado para que la cola siempre conserve al menos la capa actual. El disparador es un `<button>` real con `aria-haspopup="dialog"` y `aria-expanded` que sigue al menú; el menú que abre lista cada capa, la más alta primero, con nombres enteros que el recorte de la tira nunca alcanza. Elegir una fila pide al host cerrar todo lo apilado por encima de esa capa.

```hikari tsx
import { HkModalBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "120px", background: "#eef2f7", borderRadius: "12px" };

export default () => (
  <div style={stage}>
    <HkModalBreadcrumb />
  </div>
);
```

```hikari rust
let layers = vec![
    ModalBreadcrumbLayer::new("settings", "modal", 1000, "Root window"),
    ModalBreadcrumbLayer::new("account", "drawer", 1002, "Mid"),
    ModalBreadcrumbLayer::new("rename", "modal", 1004, "Top"),
];
rsx! {
    div { style: "position:relative;height:120px;background:#eef2f7;border-radius:12px",
        ModalBreadcrumb {
            layers: layers,
            hidden_count: 1,
            strip_top_px: Some(24.0),
            max_width_px: Some(240.0)
        }
    }
}
```

La tira plegada de arriba es solo la forma de Rust; la contrapartida TSX es el mismo `<HkModalBreadcrumb />` vacío que en el par anterior, que no renderiza nada sin una pila de registro.

## En qué difieren las dos formas

Vue mide el DOM vivo: un clon fuera de pantalla de cada migaja es la regla de la tira, la cabecera de la aplicación le da su línea central, un `ResizeObserver` vuelve a decidir el plegado cuando un cambio de fuente web mueve una caja, y un tic lento vuelve a derivar la parte superior. La tira además se teletransporta a la raíz de superposición, publica su banda superior en `<body>` para la familia de hojas, y posee Escape para sus dos popovers.

**[D]** El espejo de Rust **no tiene API de medición**: `hidden_count`, `strip_top_px` y `max_width_px` los aporta el host, `None` pinta sobre la geometría de reserva (un hueco arriba más la mitad de la altura de 43px de la tira), y el clon sigue renderizándose para que un host que lo mida obtenga la misma regla. La matemática que convierte medidas en esos valores se exporta como funciones simples: `modal_breadcrumb_fold_count`, `modal_breadcrumb_content_budget`, `modal_breadcrumb_strip_top`, `modal_breadcrumb_sheet_band`.

**[D]** No hay teleport, ni raíz de superposición, ni registro de popups: la tira renderiza donde se coloca, la lista de capas llega como la prop `layers`, y el menú no puede por lo tanto soltar su propia hoja registrada como hace el menú de Vue: un host cuyo popover de menú se registre como capa bloqueante debe dejar ese id fuera de `layers` él mismo. **[D]** Escape lo posee el `Popover` espejado para su propio panel; un host que necesite la tira dentro de una cadena de Escape más amplia la monta ahí. Las filas de todas las capas son ganchos de DOM de `HkMenuPanel` / `HkMenuActionItem` (`hk-menu-list`, `hk-menu-action-item`) renderizados por este componente, no instancias de esos componentes.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `appRootId` | `String` | `"app"` | — |
| `headerSelector` | `String` | `".hk-glass-header"` | — |
| `headerFallbackHeight` | `Number` | `48` | — |
| `maxLabelUnits` | `Number` | `10` | — |
| `topGap` | `Number` | `12` | — |

### Rust

**Propiedades** — `ModalBreadcrumb`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `layers` | `Vec<ModalBreadcrumbLayer>` | `[]` | The popup stack, straight from the host's registry (Vue reads the popup manager's); only the window-like layers join — see `modal_breadcrumb_stack`. |
| `max_label_units` | `f64` | `MODAL_BREADCRUMB_DEFAULT_MAX_LABEL_UNITS (10.0)` | Longest a layer label may render, in full-width glyph units (Vue: `maxLabelUnits`, default 10). |
| `top_gap` | `f64` | `MODAL_BREADCRUMB_DEFAULT_TOP_GAP_PX (12.0)` | Least daylight between the app's top edge and the strip's (Vue: `topGap`, default 12; non-finite falls back to it). |
| `hidden_count` | `usize` | `0` | How many LEADING layers sit behind the "…" trigger (Vue's `hiddenCount` ref — controlled here; the pure `modal_breadcrumb_fold_count` computes it from measurements). |
| `menu_open` | `bool` | `false` | The all-layers menu's visibility (Vue's `menuOpen` ref). |
| `revealed_id` | `Option<String>` | `None` | The truncated label whose whole name is revealed (Vue's `revealed` ref, by crumb id); the surface renders only while the id names a TRUNCATED crumb still on the stack (Vue's watcher contract). |
| `strip_top_px` | `Option<f64>` | `None` | The strip's inline `top` (Vue's `topPx` ref). |
| `max_width_px` | `Option<f64>` | `None` | The viewport fence as local px (Vue's `maxWidthPx` ref — the sheet keeps its own `100vw` fence when `None`). |
| `menu_anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect the menu popover anchors against (Vue wires the trigger's own ref; the mirrored Popover takes geometry). |
| `reveal_anchor` | `Option<PopoverAnchorRect>` | `None` | The crumb rect the reveal popover anchors against. |
| `on_open_menu` | `Option<EventHandler<()>>` | `None` | The "…" trigger was pressed (Vue's `openMenu` — which also closes any open reveal; the host owns that mutual exclusion). |
| `on_close_menu` | `Option<EventHandler<()>>` | `None` | The all-layers menu asked to close (its popover's `update:modelValue(false)` — backdrop, grabber, Escape). |
| `on_toggle_reveal` | `Option<EventHandler<String>>` | `None` | A truncated, visible crumb was pressed (Vue's `toggleReveal` — the host toggles `revealed_id`, closing the menu when it opens one). |
| `on_reveal_close` | `Option<EventHandler<()>>` | `None` | The reveal surface asked to close. |
| `on_navigate` | `Option<EventHandler<String>>` | `None` | A layer was chosen from the all-layers menu (Vue's `selectLayer` → `manager.closeAbove(id)`): everything stacked ABOVE that layer is asked to close, top-down — the host owns the close channels. |

<!-- api:end -->

## Accesibilidad

- La tira es un `<nav>` etiquetado «Window layers» con `aria-live="polite"`: una capa que se une o se va se anuncia como actualización de región en lugar de cambiar en silencio bajo el usuario. Mantenga la pila poco profunda: una pila profunda convierte cada apertura en una ráfaga de reanuncios.
- La etiqueta es `hikari::modal.stackLabel` en el lado de Vue y `components.hk.modalBreadcrumb.stackLabel` en el lado de Rust (el mismo literal inglés bajo dos espacios de nombres de clave), así que una traducción añadida a un solo diccionario deja las dos formas hablando idiomas distintos.
- El clon de medición es `aria-hidden="true"`, así que un usuario de lector de pantalla oye cada capa una vez, no dos: la regla es una copia completa de cada migaja a su ancho natural, y sin el atributo duplicaría la tira en el árbol de accesibilidad.
- Una etiqueta recortada es un `<button>` cuyo nombre accesible es el nombre **completo** de la capa, no la cadena recortada; una etiqueta sin recortar es texto plano sin parada de foco. Una migaja recortada es por lo tanto alcanzable por teclado, y activarla abre la superficie de revelación.
- El disparador «…» es un `<button>` con `aria-label` «All layers», `aria-haspopup="dialog"` y `aria-expanded`, así que su estado se anuncia antes de que aparezca el menú; el menú mismo es una lista `role="menu"` de filas `role="menuitem"` con la capa actual marcada como seleccionada.
- Escapar del menú, de la revelación o de la hoja es tarea del `Popover` espejado en el lado de Rust; en el lado de Vue la tira escucha Escape mientras cualquiera de las dos superficies está abierta.

## Componentes relacionados

- [DockBar](./dock-bar.md) — la otra pieza de cromo que flota sobre un borde de página; esta abarca la parte superior.
- `HkModal` — la capa de ventana cuyo nombre lleva una migaja.
- `HkDrawer` — la capa lateral que se une a la pila exactamente como un modal.
- `HkPopover` — posee la forma anclada o de hoja que usan tanto el menú como la revelación.
