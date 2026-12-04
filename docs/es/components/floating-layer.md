---
title: FloatingLayer Capa flotante
icon: picture-in-picture
component:
  layer: layer2
  group: popovers
  order: 140
  vue: HkFloatingLayer
  rust: FloatingLayer
---

# FloatingLayer Capa flotante

`HkFloatingLayer` es cromo fijo a la ventana que sobrevive a la pila de ventanas: una esquina de la pantalla (un panel de acción rápida, un dial de fecha desprendido) que sigue siendo alcanzable cuando un modal o un cajón se abren sobre la página. No posee interacción propia —es una banda posicionada y transparente al puntero— y todo lo que hay dentro es el slot del host.

- Recurra a él para **cromo que pertenece a la página, no a una ventana**: el panel de acción rápida del shell, el dial desprendido de un modal, cualquier cosa que deba sobrevivir a «alguien abrió un diálogo». Las acciones de pie propias de un diálogo pertenecen al diálogo; un botón de icono en una barra de herramientas es [IconButton](./icon-button.md).
- Es el fondo de la pila de esta ola: [Popover](./popover.md) y [Tooltip](./tooltip.md) son superficies ancladas que necesitan un disparador, mientras esta capa no necesita más que una esquina. Ninguna de las dos se construye encima de él: el vocabulario compartido es la idea de *banda* (véase la sección de abajo), no la herencia.
- En el lado de Vue [Fab](./fab.md) lo consume directamente: `layer="top"` envuelve el botón en un `HkFloatingLayer` y le pasa las props de esquina y desplazamiento. El `Fab` de Rust aún no tiene tal variante.

## Importación

```tsx
import { HkFloatingLayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FloatingLayer, FloatingCorner, FloatingLayerEdges,
                                   // floating_layer_geometry, floating_layer_visible, floating_layer_style
use hikari_components::prelude::*; // FloatingLayerProps, VNode, Element, rsx!
```

La forma en Rust es `FloatingLayer(FloatingLayerProps { … })`. Su contenido es el campo `children: Element`, el espejo del slot predeterminado. Dentro de `rsx!` toda prop puede omitirse: `open` vale **`true`** por defecto (esta superficie es cromo, mostrado salvo que el host lo oculte), `corner` inferior derecho, los dos desplazamientos y `z_index` «no escritos», y `aria_label` `""`.

## Geometría: la hoja posee la aritmética de esquina

La esquina es un atributo `data-corner` en `div.hk-floating-layer`, más las propiedades personalizadas opcionales `--hk-float-offset-x` / `--hk-float-offset-y`. Los sangrados mismos (`max(var(--space-14), env(safe-area-inset-*))` más el desplazamiento del host) viven en la hoja de estilos: ambos tiempos de ejecución compilan el **mismo** `HkFloatingLayer.scss` incluido, así que una esquina resuelve igual. El ayudante de Rust `floating_layer_geometry(corner)` declara ese contrato sin volver a derivarlo: a qué borde de la ventana fija cada eje, y contra qué variable de área segura se maximiza su sangrado.

La capa misma es transparente a los gestos (`pointer-events: none` en la hoja); los widgets de dentro capturan sus propios punteros. La regla `> .hk-fab { position: static }` de la hoja significa que un fab flotado entrega su anclaje a la ventana a esta capa, que es exactamente de lo que se fía `HkFab layer="top"`.

```hikari tsx
import { HkFloatingLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  height: "220px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};

export default () => (
  <div style={stage}>
    <HkFloatingLayer ariaLabel="Page tools" offsetX="12px" offsetY="12px">
      <button type="button">Edit</button>
    </HkFloatingLayer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "border:1px dashed #a1a1aa;border-radius:8px;height:220px",
        FloatingLayer {
            aria_label: "Page tools".to_string(),
            offset_x: Some("12px".to_string()),
            offset_y: Some("12px".to_string()),
            children: rsx! {
                button { "type": "button", "Edit" }
            },
        }
    }
}
```

Ambas tarjetas declaran la misma capa; dónde *aterriza* difiere por construcción. La tarjeta TSX la teletransporta a `<body>` y la fija a la ventana viva, así que escapa por completo del escenario punteado. La tarjeta de Rust mantiene el contrato de DOM exacto —`div.hk-floating-layer[data-corner="bottom-right"]` con `role="group"` y `aria-label="Page tools"`, con `--hk-float-offset-x:12px;--hk-float-offset-y:12px` en línea— pero renderiza **en su sitio**, así que la caja propia del escenario punteado es la que lo recorta en la instantánea.

> **Hueco de Rust: sin Teleport.** Vue teletransporta a `document.body`, así que ningún ancestro transformado o con `contain` puede reanclar ni recortar la capa fija. La forma de Rust no tiene costura de Teleport: renderiza donde está escrito y deja que el `position: fixed` de la hoja haga el levantamiento. Manténgala fuera de ancestros transformados (el mismo delta que documentan los espejos de `Modal` y `Drawer`).

## La banda: z, cesión y las cuatro esquinas

En Vue el `z-index` de la capa viene del gestor de popups vivo: se registra como tipo `"tooltip"` —no bloqueante, sin título, sin bloqueo de desplazamiento, sin canal de descarte exterior—, así que la banda se deriva del registro en lugar de una constante mágica, y dos capas en una misma esquina se apilan por orden de apertura. Dentro de esa banda, una información sobre herramientas registrada después se pinta sobre este cromo; la biblioteca no «arregla» eso con un z mágico, y el código lo dice.

La forma de Rust no tiene gestor. Tres consecuencias, cada una una diferencia intencionada:

- `z_index` es la anulación de banda. Sin definir conserva la reserva de la hoja `var(--hk-overlay-z-popup, 200)`; definido, se escribe como `--hk-float-z`.
- `yield_to_windows` lee una marca **del host**: Vue pregunta al gestor `hasLiveWindow`, el espejo toma `windows_open` del host y filtra por la función pura `floating_layer_visible(open, yield_to_windows, windows_open)`: `open && !(yield && windows_open)`.
- Una capa oculta o cedida renderiza **nada en absoluto** (`empty_vnode()`), exactamente el `return null` de Vue.

```hikari tsx
import { HkFloatingLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "200px" };

export default () => (
  <div style={stage}>
    <HkFloatingLayer ariaLabel="Top-left tools" corner="top-left">
      <button type="button">Align</button>
    </HkFloatingLayer>
    <HkFloatingLayer ariaLabel="Bottom-left tools" corner="bottom-left" yieldToWindows>
      <button type="button">Zoom</button>
    </HkFloatingLayer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        div { style: "border:1px dashed #a1a1aa;width:180px;height:160px",
            FloatingLayer {
                aria_label: "Top-left tools".to_string(),
                corner: FloatingCorner::TopLeft,
                children: rsx! {
                    button { "type": "button", "Align" }
                },
            }
        }
        div { style: "border:1px dashed #a1a1aa;width:180px;height:160px",
            FloatingLayer {
                aria_label: "Bottom-left tools".to_string(),
                corner: FloatingCorner::BottomLeft,
                z_index: Some(1200),
                children: rsx! {
                    button { "type": "button", "Zoom" }
                },
            }
        }
    }
}
```

Las dos tarjetas son las mismas dos esquinas. La tarjeta de Rust pasa `z_index: Some(1200)` porque un host sin gestor de popups es el que decide la banda; la tarjeta TSX lo deja al registro. Solo el tiempo de ejecución de Vue sabe si hay una ventana abierta, así que `yieldToWindows` no puede mostrarse en ninguna de las dos tarjetas estáticas: la tarjeta TSX empieza visible y cede en cuanto se abre un modal; la tarjeta de Rust pasaría `yield_to_windows: true, windows_open: true` para pintar *nada*: un estado que una instantánea no puede hacer significativo, y por eso no es uno de los ejemplos.

`[D]` Vue registra la capa con el gestor de popups bajo el **tipo `"tooltip"`**, es decir la misma banda que toma una burbuja de hover. También pone la capa en `readHkRuntime("popupManager")`. El espejo de Rust no se registra en ningún sitio: el host posee la banda (`z_index`) y cualquier lista de depuración debe enumerar la capa él misma.

> **Nota del código fuente (Rust).** `FloatingLayerProps::children` es un campo obligatorio sin valor predeterminado, así que todo sitio de llamada de Rust debe escribir `children:` (los dos ejemplos de arriba lo hacen). Nada queda oculto por ello: `Popover` y `Tooltip` declaran los suyos igual.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `open` | `Boolean` | `true` | — |
| `corner` | `String as PropType<FloatCorner>` | `"bottom-right"` | — |
| `offsetX` | `String` | `undefined` | — |
| `offsetY` | `String` | `undefined` | — |
| `ariaLabel` | `String` | `""` | — |
| `yieldToWindows` | `Boolean` | `false` | — |

### Rust

**Propiedades** — `FloatingLayer`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `open` | `bool` | `true` | Controlled open state (Vue: `open`, default TRUE — this surface is chrome that is shown unless the host hides it). |
| `corner` | `FloatingCorner` | `FloatingCorner::BottomRight` | — |
| `offset_x` | `Option<String>` | `None` | `--hk-float-offset-x` (Vue: `offsetX`, any CSS length; unset = 0). |
| `offset_y` | `Option<String>` | `None` | `--hk-float-offset-y` (Vue: `offsetY`, any CSS length; unset = 0). |
| `aria_label` | `String` | `""` | Accessible group name for the chrome (Vue: `ariaLabel`); empty drops both `role` and `aria-label`, like Vue's `undefined`. |
| `yield_to_windows` | `bool` | `false` | Yield the screen while any window is open (Vue: `yieldToWindows`). |
| `windows_open` | `bool` | `false` | HOST-OWNED "a window / dialog is open" flag (Vue: the popup manager's live window registry, which this release does not have). |
| `z_index` | `Option<i32>` | `None` | `--hk-float-z` band override (Vue: the manager's tooltip band; unset keeps the sheet fallback `var(--hk-overlay-z-popup, 200)`). |
| `children` | `Element` | `(empty)` | The chrome widgets (Vue: the default slot). |

<!-- api:end -->

## Accesibilidad

- `ariaLabel` es toda la identidad accesible de la capa: un valor no vacío emite `role="group"` **y** `aria-label` en el div envolvente; un valor vacío (el predeterminado) no emite ninguno. Nombre siempre una capa que contenga más de un control; una capa puramente decorativa debe quedarse sin nombre.
- El envoltorio es `pointer-events: none`, así que nunca intercepta un clic dirigido a la página detrás. Eso también significa que un widget de dentro solo es alcanzable por su propia zona de impacto: no confíe en el pasillo de alrededor.
- **Mientras un modal está abierto, este cromo sigue siendo alcanzable con puntero pero no con teclado** (Vue): la trampa de foco del modal posee Tab. Ese es el compromiso constante del cromo flotante, y un relevo de foco está explícitamente fuera de alcance en el código de Vue. Si la página necesita que el dial sea operable bajo un modal, el modal —no la capa— tiene que exponerlo. La capa de Rust no tiene gestión de foco alguna, así que su host posee el orden de tabulación en cualquier caso.
- Con `yieldToWindows` activo, una capa que desaparece mientras hay una ventana abierta se lleva sus controles fuera del orden de tabulación. Cualquier acción que quede inalcanzable así debe ser también alcanzable desde dentro de la ventana: dígalo en la interfaz propia de la ventana, no en la capa.
- `[D]` Vue registra la capa con el gestor de popups como una entrada de *banda de información sobre herramientas*, lo que también la pone en `readHkRuntime("popupManager")`. El espejo de Rust no se registra en ningún sitio; un host que liste superficies abiertas para depurar debe listar esta él mismo.
- `[D]` La capa de Vue **conserva** su hueco de banda mientras está cedida y solo lo libera con `open: false`; `hasLiveWindow` se consulta al renderizar. El espejo de Rust no tiene hueco que conservar: `floating_layer_visible(open, yield_to_windows, windows_open)` es un predicado puro que el host puede llamar en cualquier sitio, incluido fuera del componente, para preguntar lo mismo.

## Componentes relacionados

- [Fab](./fab.md) — el botón que consume esta capa con `layer="top"` en el lado de Vue.
- [Modal](./modal.md) — la ventana a la que esta capa está diseñada para sobrevivir.
- [Drawer](./drawer.md) — el mismo problema en un borde lateral; no flota sobre la pila.
- [Popover](./popover.md) — una superficie anclada, para contenido que pertenece a un disparador en lugar de a la página.
