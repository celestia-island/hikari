---
title: Shell de cara
icon: panels-top-left
component:
  layer: layer3
  group: page-scaffold
  order: 701
  parent: admin-shell
  vue: HkFaceShell
  rust: FaceShell
---

# FaceShell Shell de cara

`HkFaceShell` es el único marco en el que toda cara de aplicación cuelga su cromo: una banda de cabecera, una fila de cuerpo con una barra lateral opcional (o un cajón móvil), una región de contenido que o bien se desplaza dentro de una ventana con relleno (**modo document**) o bien recibe toda el área para gestionarla él mismo (**modo stage**), una banda de pie fija, y un slot de superposiciones renderizado al final. `HkAdminShell` es este shell fijado a modo document; una consola que posea su propia barra de acciones o un lienzo que posea su propio ciclo de vida de contenido consume directamente este componente.

- Consúmalo directamente cuando la cara sea un escenario (un tablero 2D, una escena 3D) o cuando la cara traiga su propia barra de acciones y no deba heredar el canal del envoltorio de administración.
- Consuma [AdminShell](./admin-shell.md) cuando la página sea una consola documentada ordinaria: el mismo marco, más el cableado de la barra de acciones y la ausencia deliberada de un modo escenario.
- El marco **no incluye hoja de estilos propia** en ningún lenguaje: renderiza las clases de utilidad de administración del host y unos pocos ganchos de disposición `hk-`, así que un host que no incluya esa hoja de cromo obtiene la estructura y nada del vestido.

## Importación

```tsx
import { HkFaceShell, type HkFaceShellSlots, type HkFaceShellHeaderSlot } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FaceShell, FaceShellProps, FaceShellContentMode, FaceShellRailStyle
use hikari_components::prelude::*; // rsx!, VNode, VElement, PointerEvent, KeyboardEvent
```

`HkFaceShell` y sus tipos de carga de slot (`HkFaceShellSlots`, `HkFaceShellHeaderSlot`, `HkFaceShellSidebarSlot`, `HkFaceShellUserPanelSlot`, `HkFaceShellFooterSlot`) están en el barrel de Vue, así que un envoltorio de host puede tipar su propio objeto `slots` contra ellos y obtener comprobación de parámetros por slot. En el lado de Rust `FaceShell` es un componente de **raíz de crate** y sus props están en el prelude; el enum de modo es `FaceShellContentMode` y el enum de estilo de raíl es `FaceShellRailStyle`, ambos también en la raíz del crate.

## Modo document y modo stage

`content_mode` selecciona el host *alrededor* del contenido, no el contenido: en modo document el escenario de contenido va envuelto en una ventana desplazable (`overflow: auto`) dentro de un envoltorio de relleno, así que la cara desplaza la página por usted; en modo stage el escenario se renderiza desnudo y la cara posee el desplazamiento, los lienzos y las capas flotantes. El escenario mismo es el mismo en ambos modos: con un `content_key` pasa por el crossfade de la familia para que un cambio de página se disuelva, y sin él el slot se renderiza directamente.

`content_padding` es solo de modo document y se aplica dentro de la ventana para que las sombras de tarjeta nunca se recorten en el borde. `content_bleed_on_mobile` es el opt-in de lienzo por página: por debajo del punto de ruptura se elimina la mitad horizontal del relleno mientras sobrevive el margen vertical; un valor de relleno que el escáner no pueda reescribir con seguridad recurre al valor tal cual.

```hikari tsx
import { HkFaceShell } from "@celestia-island/hikari";

export default () => (
  <HkFaceShell
    contentMode="document"
    contentPadding="1.5rem"
    contentKey="overview"
    v-slots={{
      header: () => <h1>Overview</h1>,
      sidebar: ({ collapsed }: { collapsed: boolean }) => <nav>{collapsed ? "rail" : "Nine providers"}</nav>,
      content: () => <p>Two providers are degraded.</p>,
      footer: () => <p>Build 0.12.3</p>,
    }}
  />
);
```

```hikari rust
fn document_face() -> VNode {
    let body = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Two providers are degraded.")));
    let frame = FaceShell(FaceShellProps {
        content_mode: FaceShellContentMode::Document,
        content_padding: Some("1.5rem".to_string()),
        content_key: Some("overview".to_string()),
        content: VNode::Element(Box::new(body)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {document_face()} } }
```

La tarjeta document es una página de consola ordinaria: con relleno, desplazable y con clave para que un cambio de ruta haga crossfade. El slot en Vue es una función que recibe la carga de densidad; en el espejo un slot es un elemento, así que el host lee la densidad de sus propias props.

## El slot de superposiciones, y por qué existe el modo stage

El modo stage es la diferencia para la que existe este componente. Un tablero, un lienzo o una escena 3D deben llenar la región bajo el cromo sin envoltorio de relleno y sin ventana desplazable propia del marco: la escena gestiona ambas, porque una rueda sobre una superficie de dibujo debería hacer zoom, no desplazar una página. Pasar `contentMode: FaceShellContentMode::Stage` (Vue: `contentMode="stage"`) descarta ambos envoltorios y renderiza el escenario de contenido directamente dentro del elemento principal.

`overlays` se renderiza tras la banda de pie, dentro de la raíz del shell, así que las capas flotantes que posea una cara (una paleta de herramientas, un minimapa, una pila de toasts) se sientan sobre las bandas propias del marco sin teletransportarse a ninguna parte.

```hikari tsx
import { HkFaceShell } from "@celestia-island/hikari";

export default () => (
  <HkFaceShell
    contentMode="stage"
    v-slots={{
      header: () => <h1>Board</h1>,
      content: () => <p>The canvas owns zoom and pan.</p>,
      overlays: () => <p>Floating palette</p>,
    }}
  />
);
```

```hikari rust
fn stage_face() -> VNode {
    let canvas = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("The canvas owns zoom and pan.")));
    let palette = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Floating palette")));
    let frame = FaceShell(FaceShellProps {
        content_mode: FaceShellContentMode::Stage,
        content: VNode::Element(Box::new(canvas)),
        overlays: Some(VNode::Element(Box::new(palette))),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {stage_face()} } }
```

Dos nombres que vigilar en ese fence: `content_mode` es la grafía del espejo para el `contentMode` de Vue, y la variante del enum es `FaceShellContentMode::Stage`. El slot de superposiciones es `Option<Element>`, así que necesita `Some(…)`.

## La barra lateral, el cajón y el raíl

La barra lateral es opcional y tiene dos vidas. En escritorio se renderiza como un `<aside>` con `sidebar_width` (`224px` por defecto) y se oculta del todo cuando `sidebar_collapsed` está definido; en móvil (por debajo de `mobile_breakpoint`, 1024 por defecto) pasa a un `Drawer` que el host abre con `mobile_open` y oye de vuelta por `on_mobile_open_change`. `nav_title` etiqueta el cajón, `drawer_panel_class` añade un gancho de alcance a su panel, y `user_panel` es el pie del cajón.

`sidebar_collapsible` opta a la capacidad de raíl de iconos: un `aside.hk-sidebar-rail-host` que lleva el panel de raíl, las generaciones del crossfade y el conmutador, con `sidebar_collapsed_width` (`56px` por defecto) como ancho del raíl. Vue impulsa esa geometría con `useSidebarRail` (permanencia de hover, gracia, Escape, fijado); el espejo espeja la geometría y expone las entradas de la máquina como props y devoluciones de llamada: `rail_style`, `peeking`, `pinning`, y los bordes de puntero y de tecla.

```hikari tsx
import { HkFaceShell } from "@celestia-island/hikari";
import { ref } from "vue";

const width = ref(1280);

export default () => (
  <HkFaceShell
    sidebarCollapsible
    sidebarWidth="224px"
    sidebarCollapsedWidth="56px"
    mobileBreakpoint={1024}
    footerHeight="var(--s-footer-height)"
    v-slots={{
      header: ({ showHamburger, onHamburger }: { showHamburger: boolean; onHamburger: () => void }) =>
        showHamburger ? <button type="button" onClick={onHamburger}>Menu</button> : <h1>{width.value}px</h1>,
      sidebar: ({ collapsed, peeking }: { collapsed: boolean; onNavigate: () => void; peeking?: boolean }) =>
        <nav>{peeking ? "peek" : collapsed ? "rail" : "Providers"}</nav>,
      userPanel: () => <p>ada</p>,
      content: () => <p>Nine providers.</p>,
      footer: () => <p>Build 0.12.3</p>,
    }}
  />
);
```

```hikari rust
fn rail_face() -> VNode {
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Nine providers.")));
    let frame = FaceShell(FaceShellProps {
        sidebar_collapsible: true,
        rail_style: FaceShellRailStyle::Rail,
        sidebar_width: "224px".to_string(),
        sidebar_collapsed_width: "56px".to_string(),
        mobile_breakpoint: 1024.0,
        viewport_width: 1280.0,
        footer_height: Some("var(--s-footer-height)".to_string()),
        content: VNode::Element(Box::new(content)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {rail_face()} } }
```

La tarjeta de Vue lee su densidad de las cargas de slot (`collapsed`, `peeking`, `inDrawer`); la tarjeta de Rust tiene los mismos valores en su propio lado (`rail_style`, `peeking`, y el ancho que alimentó), porque los slots del espejo son elementos y no pueden llevar parámetros.

## Estado, ventana y los deltas documentados

`viewport_width` es la respuesta del espejo a la medición viva de Vue: `0.0` significa «aún no medido» y se lee como escritorio, así que el primer pintado nunca destella el cajón móvil, y el host alimenta el ancho medido después. Vue mide en cambio la ventana viva, limita el primer pintado a escritorio para que SSR y cliente coincidan, y marca la ventana previa al montaje con `data-shell-booting` para que el CSS pueda mantener la barra lateral apretada fuera de la pantalla de un teléfono.

**[D]** El resto de los deltas, tal como los declara la cabecera del fichero del espejo: la máquina de raíl es del host (permanencia, gracia, Escape y fijado son props controladas más devoluciones de llamada); el intercambio de raíl y el conmutador se componen desde sus espejos hermanos y el intercambio toma la generación como un `Element` simple, así que el parámetro `{ rail }` con alcance desaparece; los slots con alcance pasan a estado controlado (`sidebar` / `user_panel` son elementos, la densidad viene de las props); `contentKey` acepta un número en Vue pero un `String` aquí (el host lo formatea, el valor es solo una identidad); no hay teletransporte para el cajón móvil.

```hikari rust
fn mobile_face() -> VNode {
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Members.")));
    let frame = FaceShell(FaceShellProps {
        viewport_width: 390.0,
        mobile_open: true,
        nav_title: Some("Navigation".to_string()),
        content: VNode::Element(Box::new(content)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![frame])
}
rsx! { div { {mobile_face()} } }
```

Una ventana de 390px con `mobile_open` definido es la forma de teléfono: la barra lateral de escritorio desaparece y el cajón (titulado «Navigation») lleva la navegación. La marca es controlada, así que una pulsación dentro del cajón que quiera cerrarlo vuelve como `on_mobile_open_change(false)`.

## El canal de contenido responsive

Un shell que no pasa `contentPadding` renderiza su propia geometría responsive: `1.5rem` de holgura vertical y un canal de contenido a cada lado que sigue al viewport — `clamp(16px, 4vw, 128px)`, desde el mínimo de 16px de un teléfono hasta los 128px de una pantalla de pared. Cada borde del contenido lleva entonces un raíl de arrastre: arrastrar cualquiera de los raíles fija UNA sola anchura manual para ESTE dispositivo — ambos canales se mueven juntos y permanecen iguales —, acotada en vivo a `[16px, min(128px, 10vw)]` (un valor guardado en una pantalla grande se encoge cuando el viewport se estrecha), persistida como ese único valor en el almacenamiento del tema y devuelta a la fórmula con una doble pulsación sobre cualquier raíl, o enfocando un raíl y pulsando Delete o Backspace. El raíl es un separator de verdad: las flechas lo mueven (Shift amplía el paso) y la anchura compartida actual es el valor del separator. Los raíles se nombran por lado para las tecnologías de asistencia, el valor del separator lleva su unidad en px, y Delete/Backspace sobre un raíl enfocado reinicia el canal compartido.

Pasar el puntero, enfocar con el teclado (focus-visible) o arrastrar CUALQUIERA de los raíles enciende el par espejado a la vez: las manijas de ambos raíles y los dos pintores [EdgeGlow](./edge-glow.md) compartidos se iluminan juntos como un brillo interior tenue a lo largo de ambos bordes del contenido (un lado nunca se ilumina solo), y arrastrar mueve los dos bordes del contenido al unísono. Los raíles y el brillo existen solo en la disposición document de escritorio: un teléfono conserva el mínimo de 16px de la fórmula sin ningún chrome, una cara stage posee enteramente su propia geometría y un shell que pasa un `contentPadding` explícito lo mantiene verbatim y nunca renderiza raíles — un padding explícito es el veredicto del host. `contentPaddingAdjustable` (activado por defecto) es la salida para los hosts que quieren el padding responsive sin el chrome de arrastre. Delta [D]: el espejo Rust renderiza la misma fórmula de padding responsive, pero los raíles, la anchura manual y el brillo son chrome del runtime Vue que no reproduce.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `sidebarCollapsed` | `Boolean` | `false` | — |
| `sidebarWidth` | `String` | `"224px"` | — |
| `sidebarCollapsible` | `Boolean` | `false` | — |
| `sidebarCollapsedWidth` | `String` | `"56px"` | — |
| `sidebarRailStyle` | <code>String as PropType&lt;"expanded" &#124; "rail"&gt;</code> | `"expanded"` | — |
| `sidebarPeekDelay` | `Number` | `400` | — |
| `sidebarPeekGrace` | `Number` | `150` | — |
| `mobileBreakpoint` | `Number` | `1024` | — |
| `footerHeight` | `String` | `undefined` | — |
| `navTitle` | `String` | `undefined` | — |
| `drawerPanelClass` | `String` | `undefined` | — |
| `contentMode` | <code>String as PropType&lt;"document" &#124; "stage"&gt;</code> | `"document"` | — |
| `scrollProgress` | `Boolean` | `true` | — |
| `contentPadding` | `String` | `undefined` | — |
| `contentPaddingAdjustable` | `Boolean` | `true` | — |
| `contentKey` | <code>[String, Number] as PropType&lt;string &#124; number &#124; null&gt;</code> | `null` | — |
| `contentBleedOnMobile` | `Boolean` | `false` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:sidebarRailStyle` | `string` |

### Rust

**Propiedades** — `FaceShell`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `sidebar_collapsed` | `bool` | `false` | Hide the desktop sidebar entirely (Vue: `sidebarCollapsed`). |
| `sidebar_width` | `String` | `"224px".to_string()` | Full sidebar width (Vue default `"224px"`). |
| `sidebar_collapsible` | `bool` | `false` | Opt into the desktop icon-rail capability. |
| `sidebar_collapsed_width` | `String` | `"56px".to_string()` | Layout width of the icon rail (Vue default `"56px"`). |
| `rail_style` | `FaceShellRailStyle` | `FaceShellRailStyle::Expanded` | CONTROLLED rail state (Vue: semi-controlled `v-model:sidebar-rail-style`; delta 1 in the header — the machine that flips it is the host's). |
| `on_rail_style_change` | `Option<EventHandler<FaceShellRailStyle>>` | `None` | Fires with the style the rail toggle asks for (Vue: `update:sidebarRailStyle`, emitted by `rail.toggle`). |
| `peeking` | `bool` | `false` | CONTROLLED peek state (`data-peeking`): the slide-out drawer is open over the content while the LAYOUT keeps the rail width. |
| `pinning` | `bool` | `false` | CONTROLLED pin window (`data-pinning`): a rail → expanded flip snaps the panel to its final width while only the host width animates. |
| `mobile_breakpoint` | `f64` | `1024.0` | Viewport width at which the desktop layout takes over (Vue default 1024, the shared `lg` breakpoint). |
| `viewport_width` | `f64` | `0.0` | Live viewport width, fed by the host (`0.0` = not measured yet → the desktop frame; see `face_shell_is_desktop`). |
| `footer_height` | `Option<String>` | `None` | Height reserved under the scroll body for a fixed status-bar band. |
| `nav_title` | `Option<String>` | `None` | Accessible name for the mobile nav drawer — NOT a visible title; `None` falls back to the i18n default label. |
| `drawer_panel_class` | `Option<String>` | `None` | Extra class for the mobile nav drawer's panel. |
| `content_mode` | `FaceShellContentMode` | `FaceShellContentMode::Document` | Content host mode (document &#124;&#124; stage). |
| `content_padding` | `Option<String>` | `None` | Content-area padding, applied INSIDE the scroll viewport. |
| `content_padding_adjustable` | `bool` | `true` | The responsive gutter is drag-adjustable in the Vue runtime (the drag rails, the manual shared width and the inner glow are runtime chrome the mirror does not render — delta &#91;D&#93; in the component doc). |
| `content_key` | `Option<String>` | `None` | Identity of the content page on stage: `Some(key)` swaps pages through the family crossfade, `None` renders the slot bare. |
| `content_bleed_on_mobile` | `bool` | `false` | Whether the content on screen is a CANVAS that must span the full phone width (opt-in, per page — never a shell-wide rule). |
| `scroll_scope` | `bool` | `true` | Whether to render the composed view's scroll-scope MARKERS: `data-hk-scroll-scope="true"` on the shell root (`div.s-admin-shell`) and `data-hk-scroll-role="primary"` on the content viewport (`div.s-admin-shell-scroll`). |
| `mobile_open` | `bool` | `false` | CONTROLLED mobile drawer state (Vue: `sidebarOpen`). |
| `header` | `Option<Element>` | `None` | Header region (Vue: the scoped `header` slot — see the header delta for the params it loses). |
| `sidebar` | `Option<Element>` | `None` | Nav content: the desktop sidebar and the mobile drawer body. |
| `user_panel` | `Option<Element>` | `None` | Drawer footer content (Vue: `userPanel`, identity + account actions). |
| `content` | `Element` | `(empty)` | The content slot. |
| `footer` | `Option<Element>` | `None` | Fixed status-bar band (Vue: `footer`, the shell's own `.s-status-bar`). |
| `overlays` | `Option<Element>` | `None` | Floating layers rendered last, inside the shell root. |
| `on_mobile_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired mobile drawer state (Vue: the drawer's `update:modelValue`, plus the `onNavigate` / `onOpenDrawer` channels the scoped slots used to carry). |
| `on_rail_pointer_enter` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer entered the rail host (Vue: `onPointerenter` → `useSidebarRail`). |
| `on_rail_pointer_leave` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer left the rail host (Vue: `onPointerleave` → grace timer). |
| `on_rail_pointer_move` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer moved over the rail host (Vue: toggle-containment test). |
| `on_rail_keydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Key pressed on the rail host (Vue: Escape closes the peek). |

<!-- api:end -->

## Accesibilidad

- El marco renderiza elementos `header`, `main` y `footer` reales, así que las bandas pasan a ser referentes `banner` / `main` / `contentinfo` cuando el marco es la disposición de nivel superior de la página; anidarlo dentro de un artículo o sección les da alcance.
- La barra lateral es un `<aside>` —un referente `complementary` solo cuando tiene nombre—, así que la navegación de dentro debería llevar un encabezado o la nav debería estar etiquetada. El host del raíl conserva el mismo elemento `aside`.
- El cajón móvil es el `Drawer` espejado: posee el comportamiento modal del panel, mientras este marco solo posee cuándo montarlo. Como `mobile_open` es controlado, olvidar devolver la marca deja el cajón abierto sobre el contenido.
- La hamburguesa no la dibuja el marco; el slot `header` recibe `showHamburger` / `onHamburger` y el control que el host renderice ahí posee su nombre accesible (Vue: el conmutador de `Header` tiene su propia etiqueta).
- La banda de pie está fija en el z-index de la barra de herramientas. Reservar su altura —un slot `footer` relleno, o un `footer_height` explícito— es lo que mantiene alcanzables por encima las últimas filas de contenido.
- El marco no lleva gestión de foco propia: el orden de foco sigue al DOM (cabecera, barra lateral/cajón, contenido, pie), y la trampa propia del cajón es el único comportamiento modal presente.

## Componentes relacionados

- [AdminShell](./admin-shell.md) — este marco fijado a modo document, con el canal de barra de acciones de administración y sin modo stage.
