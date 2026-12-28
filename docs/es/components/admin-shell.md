---
title: Shell de administración
icon: layout-panel-left
component:
  layer: layer3
  group: page-scaffold
  order: 700
  vue: HkAdminShell
  rust: AdminShell
---

# AdminShell Shell de administración

`HkAdminShell` es la cara de administración del shell generalizado de la biblioteca: un marco a altura completa con una banda de cabecera, una barra lateral de escritorio opcional (o un cajón móvil), una región de contenido desplazable con su propio relleno, y una banda de pie fija para la tira de estado. Es un envoltorio fino sobre `HkFaceShell` en modo **document** —todo lo estructural vive en el shell interno, y este componente añade exactamente una cosa: el canal de barra de acciones que lee su slot de cabecera.

- Recurra a él cuando una página de consola necesite el marco documentado entero: cromo arriba, navegación al lado, un área de contenido desplazable, una banda de estado al fondo.
- Una cara que posea su propia barra de acciones, o un lienzo / escenario 3D que gestione su propio ciclo de vida de contenido, consume `FaceShell` directamente en su lugar: por eso el modo escenario no es una prop aquí.
- Las bandas dentro del marco son componentes ordinarios: un slot `header` suele llevar `AdminHeader`, un slot `footer` suele llevar `StatusBar`, y la barra lateral lleva la navegación que use la consola.

## Importación

```tsx
import { HkAdminShell, HkAdminHeader, HkStatusBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AdminShell, AdminShellProps, FaceShellRailStyle, ContentMode enum
use hikari_components::prelude::*; // rsx!, VNode, VElement, event_handler
```

`HkAdminShell` y `HkFaceShell` están ambos en el barrel de Vue, junto con los tipos de carga de slot (`HkFaceShellSlots`, `HkFaceShellHeaderSlot`, …) contra los que un envoltorio de host puede tiparse. En el lado de Rust `AdminShell` es un componente de **raíz de crate** y sus props están en el prelude, así que la grafía de bloque `rsx!` funciona. Su módulo reexporta además el shell interno (`FaceShell`, `FaceShellProps`, `FaceShellContentMode`, `FaceShellRailStyle`) y los ayudantes de escaneo de relleno, reflejando lo que exporta el módulo de Vue desde el mismo sitio.

## Marcos, slots y lo único que añade el envoltorio

El marco es del shell interno: una banda de cabecera, una fila de cuerpo que contiene la barra lateral y la región principal desplazable, y una banda de pie fija que rellena el host. Sus slots son `header`, `sidebar`, `user_panel` (el pie del cajón), `content`, `footer` y `overlays`. En Vue cada slot es una función con alcance: `header` recibe `isDesktop`, `showHamburger`, `compact`, `onHamburger`, `onOpenDrawer` y (a través de este envoltorio) `actions`; `sidebar` recibe `collapsed` / `onNavigate` y, en la copia del cajón, `inDrawer`. En el espejo un slot es un `Element`, así que el host lee la densidad de sus propias props y cierra el cajón con `on_mobile_open_change(false)` en lugar de con un `onNavigate` inyectado.

Lo que añade el envoltorio de Vue es la barra de acciones: llama a `provideActionBar()` y entrega las acciones registradas al slot de cabecera como una lista plana de vnodes, en el orden de los slots. **[D]** Ese canal no puede espejarse —un almacén provide/inject es un gancho con alcance de renderizado en esta versión de tairitsu—, así que el slot `header` espejado no recibe ningún parámetro `actions`, y un host de Rust pasa su conjunto de acciones a su propio elemento de cabecera directamente. La zona central es la misma historia desde el otro lado: el shell de Vue lee la barra proporcionada por encima y retransmite `center`, mientras el espejo simplemente toma `center` en `AdminHeader`.

```hikari tsx
import { HkAdminShell, HkAdminHeader, HkStatusBar } from "@celestia-island/hikari";

export default () => (
  <HkAdminShell
    sidebarWidth="224px"
    contentPadding="1.5rem"
    contentKey="overview"
    v-slots={{
      header: () => <HkAdminHeader title="Overview" username="ada" userEmail="ada@example.com" />,
      sidebar: ({ collapsed }: { collapsed: boolean; onNavigate: () => void }) => (
        <nav>{collapsed ? <ul><li><a href="#overview">O</a></li></ul> : <ul><li><a href="#overview">Overview</a></li></ul>}</nav>
      ),
      content: () => <p>Nine providers, two degraded.</p>,
      footer: () => <HkStatusBar version="0.12.3" connectionStatus="connected" />,
    }}
  />
);
```

```hikari rust
fn console_shell() -> VNode {
    let header = tairitsu_vdom::VElement::new("h1").child(VNode::Text(VText::new("Overview")));
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Nine providers, two degraded.")));
    let shell = AdminShell(AdminShellProps {
        header: Some(VNode::Element(Box::new(header))),
        content: VNode::Element(Box::new(content)),
        content_key: Some("overview".to_string()),
        sidebar_width: "224px".to_string(),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![shell])
}
rsx! { div { {console_shell()} } }
```

Ambas tarjetas describen el mismo marco. La tarjeta de Vue entrega la cabecera a `HkAdminHeader` y el pie a `HkStatusBar` porque esos son los componentes para los que son las dos bandas; la tarjeta de Rust conserva los mismos límites de slot con marcado simple, ya que cada slot del espejo es solo un elemento.

## El contrato de estado controlado

El shell de Vue guarda su marca de cajón móvil y su maquinaria de raíl (permanencia del vistazo, gracia, fijado) dentro del componente. El espejo no puede —las señales por instancia se reasignan por renderizado en esta versión de tairitsu—, así que todo lo que el shell interno solía almacenar es aquí una **prop controlada**: `mobile_open` con `on_mobile_open_change`, `sidebar_rail_style` con `on_sidebar_rail_style_change`, `peeking`, `pinning`, y `viewport_width` alimentado por el host. Los bordes de puntero y de tecla del raíl salen como `on_rail_pointer_enter` / `_leave` / `_move` y `on_rail_keydown`, así que un host que quiera el comportamiento de vistazo al hover implementa la máquina en lugar de bifurcar el marco.

Dos props de dimensionado importan a todo host: `viewport_width` (`0.0` por defecto, que significa «aún no medido», lo que se lee como escritorio para que el primer pintado nunca destelle un cajón) y `mobile_breakpoint` (1024 por defecto). El shell interno decide escritorio frente a cajón a partir de ese par, y el lado de Vue mide en cambio la ventana viva y limita el primer pintado a escritorio para que SSR e hidratación coincidan.

```hikari tsx
import { HkAdminShell } from "@celestia-island/hikari";
import { ref } from "vue";

const drawerOpen = ref(false);
const rail = ref<"expanded" | "rail">("expanded");

export default () => (
  <HkAdminShell
    sidebarCollapsible
    sidebarCollapsedWidth="56px"
    sidebarRailStyle={rail.value}
    mobileBreakpoint={768}
    v-slots={{
      header: ({ showHamburger, onHamburger }: { showHamburger: boolean; onHamburger: () => void }) =>
        showHamburger ? <button type="button" onClick={onHamburger}>Menu</button> : <h1>Members</h1>,
      sidebar: ({ collapsed }: { collapsed: boolean }) => <nav>{collapsed ? "rail" : "Members"}</nav>,
      userPanel: () => <p>ada</p>,
      content: () => <p>1,204 members.</p>,
    }}
  />
);
```

```hikari rust
fn collapsible_shell() -> VNode {
    let content = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("1,204 members.")));
    let shell = AdminShell(AdminShellProps {
        sidebar_collapsible: true,
        sidebar_collapsed_width: "56px".to_string(),
        sidebar_rail_style: FaceShellRailStyle::Expanded,
        mobile_breakpoint: 768.0,
        viewport_width: 1280.0,
        content: VNode::Element(Box::new(content)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![shell])
}
rsx! { div { {collapsible_shell()} } }
```

El estilo del raíl y la marca del cajón son lo que un host devuelve; nada del marco los persiste, así que una consola que recuerde el colapso entre recargas guarda el valor ella misma. La tarjeta de Vue enlaza `sidebarRailStyle` como prop de una sola dirección. El canal lo declara y lo emite el shell interno, no este envoltorio, así que un escucha escrito sobre `HkAdminShell` no pasa la comprobación de tipos (vue-tsc rechaza `onUpdate:sidebarRailStyle` allí con «does not exist on type …»). Un host que necesite oír el volteo recurre al shell interno y a su canal, o conserva el envoltorio y trata la prop como estado que él mismo define; el espejo escribe la misma división como una prop más `on_sidebar_rail_style_change`.

## Modo de contenido, relleno y los deltas de la cara

El envoltorio declara una prop `contentMode` aunque la cara de administración sea modo document por definición: la declaración existe para que un atributo perdido `content-mode="stage"` no pueda caer al shell interno (donde *sí* es prop) y voltear el marco en silencio. En el espejo no hay tal prop: la proyección fija `content_mode` a document, que es la misma garantía por una vía más fuerte.

`contentPadding` se aplica a un envoltorio interno, no al contenedor de desplazamiento, así que las sombras de tarjeta nunca se recortan en los bordes de la ventana. `contentBleedOnMobile` es el opt-in por página para páginas de lienzo: por debajo del punto de ruptura se elimina la mitad horizontal del relleno mientras sobrevive el margen vertical, y una cadena de relleno que el escáner no pueda reescribir con seguridad (una palabra clave CSS suelta, un comentario, un escape de barra invertida, un `!important`, funciones o comillas desbalanceadas) recurre al valor tal cual en lugar de arriesgar una declaración que el navegador descartaría entera. `contentKey` pasa el contenido por el crossfade de la familia para que un cambio de página se disuelva en lugar de cortar en duro.

**[D]** Los deltas documentados, breve: `sidebarPeekDelay` y `sidebarPeekGrace` se retiran con la máquina de vistazo (un valor de milisegundos reenviado no configuraría nada, porque los temporizadores de permanencia viven en `useSidebarRail`, que no está espejado); el canal de barra de acciones desaparece como se describe arriba; `onSidebarRailStyleChange` conserva su significado a través del envoltorio; y `contentMode` no es prop porque esta cara *es* el modo document. El marco lleva también los ganchos `data-*` propios del shell: `data-shell-booting` existe en Vue para la puerta de punto de ruptura previa al montaje y no tiene significado en el espejo, donde el ancho es prop desde el primer pintado.

```hikari rust
fn document_shell() -> VNode {
    let body = tairitsu_vdom::VElement::new("p").child(VNode::Text(VText::new("Members list.")));
    let shell = AdminShell(AdminShellProps {
        content_padding: Some("2rem".to_string()),
        content_bleed_on_mobile: true,
        footer_height: Some("var(--s-footer-height)".to_string()),
        content: VNode::Element(Box::new(body)),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![shell])
}
rsx! { div { {document_shell()} } }
```

La tarjeta opta a una página tipo lienzo en el sangrado de teléfono y reserva explícitamente la altura de la banda de pie, que es el caso de «el host fija su propia barra fija fuera del marco» para el que existe la prop. Sin slot de pie y sin la prop, no se reserva nada.

Un `contentPadding` NO proporcionado entrega la geometría al canal de contenido responsive del shell interno — márgenes laterales que siguen al viewport y un raíl de arrastre en cada borde; véase [FaceShell](./face-shell.md). Un `contentPadding` explícito sigue siendo el veredicto verbatim del host y no monta ningún chrome; los párrafos anteriores describen la forma explícita.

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
| `contentPadding` | `String` | `undefined` | — |
| `contentPaddingAdjustable` | `Boolean` | `true` | — |
| `contentKey` | <code>[String, Number] as PropType&lt;string &#124; number &#124; null&gt;</code> | `null` | — |
| `contentBleedOnMobile` | `Boolean` | `false` | — |
| `contentMode` | <code>String as PropType&lt;"document" &#124; "stage"&gt;</code> | `"document"` | — |

### Rust

**Propiedades** — `AdminShell`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `sidebar_collapsed` | `bool` | `false` | Hide the desktop sidebar entirely (forwarded). |
| `sidebar_width` | `String` | `"224px".to_string()` | Full sidebar width (Vue default `"224px"`). |
| `sidebar_collapsible` | `bool` | `false` | Opt into the desktop icon-rail capability (forwarded). |
| `sidebar_collapsed_width` | `String` | `"56px".to_string()` | Layout width of the icon rail (Vue default `"56px"`). |
| `sidebar_rail_style` | `FaceShellRailStyle` | `FaceShellRailStyle::Expanded` | CONTROLLED rail state channel (Vue: `v-model:sidebar-rail-style`). |
| `on_sidebar_rail_style_change` | `Option<EventHandler<FaceShellRailStyle>>` | `None` | Fires with the style the rail toggle asks for (Vue: `update:sidebarRailStyle`, forwarded straight through this wrapper). |
| `peeking` | `bool` | `false` | CONTROLLED peek state (forwarded). |
| `pinning` | `bool` | `false` | CONTROLLED pin window (forwarded). |
| `mobile_breakpoint` | `f64` | `1024.0` | Viewport width at which the desktop layout takes over (Vue default 1024). |
| `viewport_width` | `f64` | `0.0` | Live viewport width, fed by the host (`0.0` = not measured yet). |
| `footer_height` | `Option<String>` | `None` | Height reserved under the scroll body for a fixed status-bar band (injection-driven, see `FaceShellProps::footer_height`). |
| `nav_title` | `Option<String>` | `None` | Accessible name for the mobile nav drawer (NOT a visible title — the drawer renders headerless; this feeds `aria-label` and the back-stack breadcrumb, mirroring HkFaceShell's `nav_title`). |
| `drawer_panel_class` | `Option<String>` | `None` | Extra class for the mobile nav drawer's panel. |
| `content_padding` | `Option<String>` | `None` | Content-area padding inside the scroll viewport. |
| `content_padding_adjustable` | `bool` | `true` | The responsive gutter's drag rails (Vue-runtime chrome; declared for prop parity — see `FaceShellProps::content_padding_adjustable`). |
| `content_key` | `Option<String>` | `None` | Identity of the content page on stage (`Some` runs the crossfade). |
| `content_bleed_on_mobile` | `bool` | `false` | Canvas page opt-in: drop the phone side gutters (see FaceShell). |
| `scroll_scope` | `bool` | `true` | Render the composed view's scroll-scope markers (forwarded; see `FaceShellProps::scroll_scope`). |
| `mobile_open` | `bool` | `false` | CONTROLLED mobile drawer state. |
| `header` | `Option<Element>` | `None` | Header region (Vue: the `header` slot — no `actions` param, see the file header). |
| `sidebar` | `Option<Element>` | `None` | Nav content: desktop sidebar + mobile drawer body. |
| `user_panel` | `Option<Element>` | `None` | Drawer footer content (Vue: `userPanel`). |
| `content` | `Element` | `(empty)` | The content slot. |
| `footer` | `Option<Element>` | `None` | Fixed status-bar band. |
| `overlays` | `Option<Element>` | `None` | Floating layers rendered last. |
| `on_mobile_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired mobile drawer state (Vue: the drawer's `update:modelValue` and the slots' `onNavigate` / `onOpenDrawer`). |
| `on_rail_pointer_enter` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer entered the rail host (Vue: the peek machine's enter edge). |
| `on_rail_pointer_leave` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer left the rail host. |
| `on_rail_pointer_move` | `Option<EventHandler<PointerEvent>>` | `None` | Pointer moved over the rail host. |
| `on_rail_keydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Key pressed on the rail host (Vue: Escape closes the peek). |

<!-- api:end -->

## Accesibilidad

- El marco renderiza elementos `header`, `main` y `footer` reales alrededor de las regiones que compone, así que las bandas pasan a ser referentes `banner` / `main` / `contentinfo` cuando el shell es la disposición de nivel superior de la página; anidarlo dentro de un artículo les da alcance.
- La barra lateral es un `<aside>` (o el envoltorio host del raíl alrededor de uno): un referente `complementary` solo cuando tiene nombre, así que la navegación de dentro debería abrir con un encabezado, o la propia nav debería llevar una etiqueta.
- El cajón móvil es un `Drawer` real con su propio comportamiento de foco y descarte; el marco solo decide cuándo montarlo. `mobile_open` lo controla el host, así que un host que olvide devolver la marca deja el cajón abierto tras el telón.
- La hamburguesa que renderiza el slot de cabecera viene del control propio del slot (`showHamburger`): el marco no dibuja ninguna, así que el nombre accesible del conmutador es responsabilidad de la cabecera (`AdminHeader` aporta uno para su propio botón).
- La banda de pie es `position: fixed` con el z-index de la barra de herramientas, así que el contenido desplazado bajo ella queda cubierto visualmente; reservar la altura de la banda (un slot `footer` relleno, o un `footer_height` explícito) es lo que mantiene alcanzables las últimas filas.

## Componentes relacionados

- [AdminHeader](./admin-header.md) — la barra superior de tres zonas que va en el slot `header` de este shell, con la hamburguesa móvil y el desplegable de usuario.
