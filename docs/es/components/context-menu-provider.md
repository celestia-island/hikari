---
title: ContextMenuProvider Proveedor de menú contextual
icon: square-dashed-mouse-pointer
component:
  layer: layer2
  group: popovers
  order: 130
  vue: HkContextMenuProvider
  rust: ContextMenuProvider
---

# ContextMenuProvider Proveedor de menú contextual

`HkContextMenuProvider` es el host de montaje único del menú contextual de la aplicación. Envuelva la aplicación en él y cada clic derecho (o pulsación larga) que nadie haya reclamado pasa a ser un menú en el puntero; el proveedor renderiza el subárbol de la aplicación más exactamente **una** superficie de menú, y nada más.

- Recurra a él una vez, cerca de la raíz de la aplicación. Los menús por fila no son su trabajo: un elemento que deba tener su propio menú lo enlaza localmente (`useContextMenuTrigger()` de Vue), y el proveedor sigue siendo la única superficie en la que aterrizan todas esas peticiones.
- Es un **host, no un menú**: las filas, los niveles, los submenús en cascada y la hoja inferior móvil pertenecen al menú que aloja. En el lado de Vue ese menú es `HkMenu` (variante popup); en el lado de Rust la gramática de menú es el slot de contenido del host, porque `HkMenu` no tiene espejo en Rust. La contribución propia del proveedor son tres cosas: el estado, la geometría del puntero y las dos vías de cierre.
- Compare con [Popover](./popover.md) (un panel colgado de un disparador) y [SelectPanel](./select-panel.md) (el desplegable de un campo de selección): esta superficie **no tiene disparador propio**: se abre donde estaba el puntero, así que *todo* lo que queda fuera de ella es «exterior».

## Importación

```tsx
import { HkContextMenuProvider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ContextMenuProvider, ContextMenuViewport, ContextMenuPlacement,
                                   // context_menu_placement, context_menu_position_style,
                                   // context_menu_surface_shown, CONTEXT_MENU_HOST_CLASS,
                                   // CONTEXT_MENU_PANEL_CLASS, CONTEXT_MENU_OFFSET_PX
use hikari_components::prelude::*; // ContextMenuProviderProps, rsx!, VNode, Element, EventHandler
```

La forma de Rust es `ContextMenuProvider(ContextMenuProviderProps { … })`; el subárbol de la aplicación es `children: Element` (el slot predeterminado) y el menú es `menu: Option<Element>`. Dentro de `rsx!` el subárbol de la aplicación puede escribirse directamente como los hijos del componente. Cerrado, o abierto sin `menu`, el proveedor renderiza el subárbol de la aplicación y nada más.

## El cuadrante decide hacia dónde crece

El menú se abre **alejándose de los bordes más cercanos del puntero**: `bottom-start` en la mitad superior-izquierda, `bottom-end` arriba-derecha, `top-start` abajo-izquierda, `top-end` abajo-derecha. Las mitades dividen la *ventana del popup*, la ventana menos la banda de cromo de la aplicación que reservó el host (`popupViewportRect()` en Vue), así que un menú abierto sobre la tira reservada de un shell de escritorio crece hacia el espacio utilizable en lugar de hacia debajo de ella. Sin ninguna ventana (sin DOM en Vue; sin prop `viewport` en Rust) la respuesta es `bottom-start`.

La geometría del panel es la geometría compartida de select-panel aplicada a un **ancla de tamaño cero en el puntero** (`pointAnchor` en Vue, un rectángulo `width: 0, height: 0` en Rust), con el desplazamiento de ancla predeterminado de 6px de `HkMenu` de Vue. Por eso un menú contextual se sienta exactamente donde se sentaría cualquier otro popup de la familia, en lugar de en una coordenada a medida.

```hikari tsx
import { HkContextMenuProvider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "220px", border: "1px solid #e4e4e7", borderRadius: "8px" };

export default () => (
  <div style={frame}>
    <HkContextMenuProvider>
      <div>Right-click anywhere in this card.</div>
    </HkContextMenuProvider>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:220px;border:1px solid #e4e4e7;border-radius:8px",
        ContextMenuProvider {
            open: true,
            x: 120.0,
            y: 96.0,
            viewport: Some(ContextMenuViewport { x: 0.0, y: 0.0, width: 720.0, height: 420.0 }),
            title: "Row actions".to_string(),
            menu: Some(rsx! {
                div { class: "hk-menu-level", "role": "menu",
                    button { class: "hk-menu-row", "type": "button",
                        Icon {
                            icon: MdiIcon::ContentCopy,
                            size: 14,
                        }
                        span { "Copy" }
                    }
                    button { class: "hk-menu-row", "type": "button",
                        Icon {
                            icon: MdiIcon::Pencil,
                            size: 14,
                        }
                        span { "Rename" }
                    }
                }
            }),
            on_close: Some(event_handler(move |()| {})),
            main { "Right-click anywhere in this card." }
        }
    }
}
```

Las dos tarjetas **no** son la misma imagen, y esa es la comparación honesta. La tarjeta TSX es lo real: un proveedor en el lado de Vue no renderiza ninguna superficie hasta que llega una petición, así que su estado estático es el subárbol de la aplicación desnudo: haga clic derecho en la tarjeta y el menú aparece en el puntero. La tarjeta de Rust no tiene canal de petición (no hay `provide`/`inject`, ni `useContextMenu`), así que su estado *son* las props: `open` + `x`/`y` + `viewport` + `menu` pintan la superficie abierta de forma estática, aquí un menú `bottom-start` 6px por debajo del puntero en (120, 96) —`left:120px;top:102px`— con filas que escribió el host (un glifo mediante el `Icon` del crate, después una etiqueta).

> **Nota de instantánea.** La superficie de Rust es `div.hk-select-popout-host[data-side][data-align]` (el lienzo de HkSelectPanel, compilado por el espejo de `Select`; este componente no posee ninguna hoja de estilos) envolviendo `div.hk-select-popout[aria-label]`, y después el `menu` del host. Vue renderiza la misma gramática mediante `HkMenu` + `HkSelectPanel`. En el lado de Rust no hay nada teletransportado, así que la superficie pinta donde está escrito.

## La petición controlada y las dos vías de cierre

Vue guarda `open`, `request` y un `menuEpoch` en refs y expone `open(request)` / `close()` mediante `provide(CONTEXT_MENU_KEY)`. Cada apertura sube la época, lo que **remonta** la instancia de `HkMenu`: un menú de reemplazo empieza con niveles de cascada limpios, una guarda de retroceso limpia y ningún submenú con hover, sin competir con un volteo de cerrar-y-reabrir a través del planificador.

El espejo de Rust no tiene estado de componente por instancia ni canal provide/inject, así que está plenamente **controlado**: el host posee `open`, el disparador aporta `x`/`y` (más el `viewport` opcional), el `title` y el contenido `menu`, y oye una petición de cierre por `on_close`. Nada se guarda. Las dos vías de cierre son Escape en el panel y un clic fuera de la superficie; ambas llaman al mismo escritor, exactamente una vez por apertura.

```hikari tsx
import { HkContextMenuProvider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "200px", border: "1px solid #e4e4e7", borderRadius: "8px" };

export default () => (
  <div style={frame}>
    <HkContextMenuProvider defaults>
      <div>Right-click: the built-in clipboard menu claims editable targets.</div>
    </HkContextMenuProvider>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:200px;border:1px solid #e4e4e7;border-radius:8px",
        ContextMenuProvider {
            open: true,
            x: 400.0,
            y: 320.0,
            viewport: Some(ContextMenuViewport { x: 0.0, y: 0.0, width: 720.0, height: 420.0 }),
            title: "Cell actions".to_string(),
            menu: Some(rsx! {
                div { class: "hk-menu-level", "role": "menu",
                    button { class: "hk-menu-row", "type": "button", "Copy cell" }
                }
            }),
            on_close: Some(event_handler(move |()| {})),
            main { "Right-click a cell." }
        }
    }
}
```

La mitad inferior de la misma ventana de 720×420 son los otros dos cuadrantes. El puntero de la tarjeta de Rust en (400, 320) cae por debajo del punto medio vertical, así que el menú crece **hacia arriba** —`data-side="top" data-align="start"`—, que es lo único que el primer ejemplo no puede mostrar. La tarjeta TSX toma la otra vía: `defaults` instala el régimen de toda la aplicación (un escucha `contextmenu` a nivel de ventana que cede a los enlaces de nivel de elemento, consulta los contribuyentes registrados —el menú de portapapeles incorporado reclama los destinos editables— y suprime el menú de la plataforma en todo lo demás).

> **Hueco de Rust: sin régimen predeterminado.** No hay prop `defaults` en el lado de Rust ni equivalente de `registerContextMenuDefault(...)`: el espejo renderiza lo que le da el host y nunca escucha en la ventana. Una aplicación de Rust que quiera «el clic derecho siempre es nuestro» cablea su propio escucha `contextmenu` y pasa la petición.

`[D]` **Sin época, sin estado de instancia.** El remontaje por `menuEpoch` de Vue existe para que un menú nuevo empiece limpio; el espejo de Rust no renderiza ningún estado de instancia de menú (el nivel y las filas son contenido del host), así que no hay nada que reiniciar, y nada que *reiniciaría* un menú en cascada del host entre dos aperturas. Un host de Rust que implemente cascadas tiene que limpiarlas él mismo al reabrir.

`[D]` Una petición abierta **sin contenido** no pinta nada en Rust (`context_menu_surface_shown(open, has_menu)` es la puerta, exportada para hosts que quieran preguntar). El `HkMenu` cerrado de Vue tampoco monta superficie, pero la petición *abierta* de Vue con un array `items` vacío sigue pintando la caja de un nivel vacío. Si los dos lados deben verse idénticos ante una petición degenerada, el host filtra la petición antes de pasarla.

> **Defecto de origen (Rust).** El `title` pasa a ser el `aria-label` del panel (`aria-label={title}`, descartado cuando está vacío) pero el panel **no lleva `role="menu"`**: ese rol, y las filas de dentro, son el elemento `menu` del host. Un host de Rust que olvide el rol entrega un popout sin etiquetar con botones enfocables dentro; el lado de Vue obtiene el rol de `HkMenu`. La línea `role="menu"` del ejemplo de arriba no es decoración opcional.

> **Defecto de origen (Vue).** Se documenta que `close(announce)` dispara `onClose` «exactamente una vez por apertura», y la marca de un solo uso `justSelected` existe para impedir que el `update:open(false)` final de una selección lo dispare una segunda vez. Esa marca es **un único booleano compartido por todo el proveedor**, y `onSelect` la define a la vez que anula `request`; un menú que el manejador de selección abra entretanto hereda la marca obsoleta, y su propio cierre se traga entonces sin ningún gancho. El espejo de Rust tiene exactamente un escritor de cierre (Escape y el clic exterior llaman ambos a `on_close`), así que no puede reproducir la llamada doble ni la ausente: por eso una aplicación de Vue que abra un menú desde `onSelect` o `onClose` debe tratar el cierre como no fiable.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `defaults` | `Boolean` | `false` | — |

### Rust

**Propiedades** — `ContextMenuProvider`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled menu state (Vue: the provider's own `open` ref). |
| `x` | `f64` | `0.0` | Pointer client X of the request (Vue: `request.x`). |
| `y` | `f64` | `0.0` | Pointer client Y of the request (Vue: `request.y`). |
| `viewport` | `Option<ContextMenuViewport>` | `None` | The popup viewport the quadrant halves split (Vue: `popupViewportRect()`); `None` resolves to `bottom-start` like Vue does without a DOM. |
| `title` | `String` | `""` | Accessible name of the menu surface (Vue: `request.title`; empty drops the attribute). |
| `on_close` | `Option<EventHandler<()>>` | `None` | Close request (Escape, a click outside the menu, or the host's own dismissal paths). |
| `menu` | `Option<Element>` | `None` | The menu content — the level/rows (`div.hk-menu-level[role=menu]` …) the host supplies, since `HkMenu` is not mirrored in this wave. |
| `children` | `Element` | `(empty)` | The app subtree the provider wraps (Vue: the default slot). |

<!-- api:end -->

## Accesibilidad

- La superficie se nombra por `title` (`aria-label`), y **el rol de menú es del host**: ponga `role="menu"` en el nivel y `role="menuitem"` en las filas. Nada pasa ese rol hacia abajo desde el proveedor en el lado de Rust; en el lado de Vue viene de `HkMenu`.
- Escape cierra el menú **desde el panel**, así que el panel debe tener el foco para que la tecla le llegue. El `HkSelectPanel` de Vue enfoca al abrir; el espejo de Rust no, así que el host debe mover el foco al menú cuando se abre y devolverlo al elemento que lo abrió.
- Ambos lados descartan con un `click` exterior (el `HkMenu` de Vue instala un escucha `click` en `document` en fase de captura; el escudo de Rust escucha el clic de la página). Una pulsación que empiece dentro del menú y suelte fuera **no** lo descarta por lo tanto en ninguno de los dos lados.
- El clic derecho no está disponible para todos los usuarios. Todo lo que ofrezca un menú contextual debe ser también alcanzable desde un recurso visible (el botón de menú final de una fila, la barra de herramientas). El menú contextual es un acelerador, nunca la única vía.
- Los usuarios de teclado llegan a un menú contextual por Mayús+F10 o la tecla de menú contextual, que dispara `contextmenu` en el elemento enfocado: el régimen predeterminado de Vue (`defaults`) ya lo encamina; un host de Rust debe manejar la tecla él mismo.
- `[D]` El `HkMenu` de Vue abre una hoja inferior a todo el ancho con una guarda de retroceso por debajo de 768px. El proveedor de Rust **no tiene hoja**: el popout se renderiza en todos los anchos. Un host que quiera la gramática de hoja monta una.
- `[D]` El espejo de Rust no tiene volteo automático, ni cascada, ni navegación de filas por teclado: son contratos del tiempo de ejecución de `HkSelectPanel` / `HkMenu` (cajas medidas, paneles por nivel, escuchas de documento). El cuadrante es una *preferencia* en ambos lados: en Vue el panel sigue volteándose después si el lado elegido no puede alojarlo; en Rust nada lo hace.

## Componentes relacionados

- [Popover](./popover.md) — la superficie anclada para contenido que cuelga de un disparador.
- [SelectPanel](./select-panel.md) — el lienzo de desplegable que esta superficie toma prestado (`hk-select-popout*`) y la geometría de panel que fija en el puntero.
- [PopupSelect](./popup-select.md) — un selector con forma de campo, cuando el «menú» elige un valor en lugar de ejecutar un verbo.
- [FloatingLayer](./floating-layer.md) — cromo que debe sobrevivir a las ventanas; nada de esta página flota sobre un modal.
