---
title: Diálogo adaptable
icon: panel-top-close
component:
  layer: layer2
  group: dialogs
  order: 20
  vue: HkAdaptiveDialog
  rust: AdaptiveDialog
---

# AdaptiveDialog Diálogo adaptable

`HkAdaptiveDialog` es un contrato de diálogo con dos envoltorios: por encima de 768px renderiza [HkModal](./modal.md) —el marco centrado— y por debajo renderiza [HkDrawer](./drawer.md) acoplado al borde inferior, la hoja del teléfono. Quien llama pasa un `modelValue`, un título, un pie y un cuerpo, y la superficie se adapta sola; la superposición, la banda de z, el bloqueo de desplazamiento del cuerpo, la gestión de foco y Escape vienen todos del componente interior que esté montado, nunca reimplementados en el envoltorio.

- Recurra a él cuando el mismo formulario o resumen deba ser usable en un portátil y en un teléfono, y la respuesta del teléfono sea de verdad una hoja en lugar de una página completa.
- El envoltorio es un **selector de envoltorio más cuatro costuras**, no un tercer diálogo: la cadena de preajustes de ancho del modal, el asa de arrastre, el cuerpo de seguimiento automático y la pila de ventanas siguen siendo asunto de los componentes interiores.
- Si el diseño pide un panel lateral, use [Drawer](./drawer.md) directamente; si la superficie es siempre el marco centrado, use [HkModal](./modal.md): el punto de ruptura extra solo merece la pena pagarlo cuando la disposición del teléfono difiere.

## Importación

```tsx
import { HkAdaptiveDialog, type ModalAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AdaptiveDialog, adaptive_dialog_mode, adaptive_dialog_shell_class,
                                   // AdaptiveDialogMode, ADAPTIVE_DIALOG_BREAKPOINT
use hikari_components::prelude::*; // AdaptiveDialogProps, ModalAction, ModalActionVariant, rsx!, VNode
```

La forma en Rust es una función simple, `AdaptiveDialog(AdaptiveDialogProps { … })`. Dentro de `rsx!` toda prop puede omitirse y un diálogo cerrado no renderiza nada. La única prop que Vue no tiene es `viewport_width`: el sustituto del espejo para la lectura viva del punto de ruptura de Vue (véase la tercera sección).

## Un contrato, dos envoltorios

La división es `useBreakpoint().isMobile`, que es `width < 768`: exactamente 768px ya es el modal de escritorio. Las cuatro cosas que el envoltorio normaliza son:

- **el cuerpo**: el slot predeterminado alimenta el cuerpo del modal o el del cajón;
- **la cabecera**: en el modal es la banda de subcabecera bajo la barra de título; en el cajón el envoltorio compone él mismo `title + slot`, porque el slot de cabecera de HkDrawer *reemplaza* su span de título;
- **el pie**: el slot `footer` gana sobre `footerActions` en ambos envoltorios, la misma precedencia que aplica HkModal por su cuenta; HkDrawer no tiene prop `footerActions`, así que el envoltorio renderiza la fila equivalente de botones pequeños dentro de la banda de pie del cajón;
- **el descarte**: `update:modelValue` y `afterLeave` se reenvían desde el envoltorio que esté montado.

`mobileSize` es la longitud del eje acoplado del cajón, `70vh` por defecto, que es también el tope de HkDrawer para un panel inferior, así que una hoja más alta necesita un `panelClass` con su propio `max-height`. `panelClass` se aplica solo al panel móvil; el modal de escritorio no tiene un gancho equivalente (los atributos tampoco llegan a un panel teletransportado).

```hikari tsx
import { HkAdaptiveDialog, type ModalAction } from "@celestia-island/hikari";

const actions: ModalAction[] = [
  { label: "Cancel", variant: "secondary" },
  { label: "Save", variant: "primary" },
];

export default () => (
  <HkAdaptiveDialog
    modelValue
    title="Notification settings"
    width="md"
    mobileSize="70vh"
    footerActions={actions}
    onUpdate:modelValue={() => {}}
    v-slots={{
      header: () => <span>Changes apply to this device only</span>,
      default: () => <p>Choose which events raise a banner while the app is in the background.</p>,
    }}
  />
);
```

```hikari rust
let actions = vec![
    ModalAction { label: "Cancel".to_string(), variant: ModalActionVariant::Secondary, ..Default::default() },
    ModalAction { label: "Save".to_string(), variant: ModalActionVariant::Primary, ..Default::default() },
];
rsx! {
    AdaptiveDialog {
        open: true,
        title: Some("Notification settings".to_string()),
        width: "md".to_string(),
        mobile_size: "70vh".to_string(),
        footer_actions: Some(actions),
        header: Some(rsx! { span { "Changes apply to this device only" } }),
        "Choose which events raise a banner while the app is in the background."
    }
}
```

La vista previa TSX muestra el envoltorio que coincide con el viewport de lectura, elegido en vivo. El fence de Rust no pasa `viewport_width`, así que toma el `1280.0` predeterminado de la prop y la tarjeta de arriba pinta el envoltorio **modal** —`div.hk-modal-root`, con la fila de acciones de pie que renderiza el `Modal` interior— sea lo que sea la ventana real del terminal. Ese es todo el propósito de la sección siguiente; el ejemplo siguiente pide la hoja explícitamente.

`footerActions` se renderizan en ambos envoltorios. En Vue son `HButton`s dentro de la banda de pie que esté montada. En Rust son los `Button`s propios del crate, y una pulsación es inerte (véase «Diferencias menores» abajo).

## El punto de ruptura es una prop en el lado de Rust

**[D]** Vue lee el viewport en vivo: el componente se suscribe a `useBreakpoint()` y se vuelve a renderizar en el otro envoltorio en el momento en que la ventana cruza 768px. La forma de Rust toma `viewport_width: f64` en su lugar y lo resuelve mediante la función pura `adaptive_dialog_mode`: `>= 768.0` es el modal, todo lo de debajo (negativos y `NaN` incluidos) es la hoja. No hay escucha de redimensionado: una ventana que cruza el punto de ruptura mientras el diálogo está abierto **no** lo re-envuelve: el host mide, vuelve a renderizar con el ancho nuevo, y el siguiente pintado toma el otro envoltorio. El valor predeterminado es `1280.0`, deliberadamente un ancho de escritorio, para que un host que olvide la prop obtenga el modal.

`adaptive_dialog_shell_class(mode)` devuelve la banda que pinta cada rama (`hk-modal-content` / `hk-drawer-panel`) y `AdaptiveDialogMode::token()` la grafía `"modal"` / `"sheet"`: ambos son ayudantes puros que un host puede usar para ramificar su propia copia sin volver a derivar la regla.

`[D]` En la rama de hoja la fila de Rust asigna las cinco variantes de acción de Vue directamente a `ButtonVariant`, `outline` incluida. El espejo interior de `Modal` pliega `outline` en `secondary` en su propia fila de pie; el envoltorio no lo hace, así que el mismo `ModalAction` puede salir con aspecto distinto según qué envoltorio lo haya dibujado.

```hikari tsx
import { HkAdaptiveDialog } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkAdaptiveDialog modelValue title="Desktop frame" onUpdate:modelValue={() => {}}>
      <p>This is a centred dialog above 768px and a bottom sheet below it.</p>
    </HkAdaptiveDialog>
  </div>
);
```

```hikari rust
let desktop = adaptive_dialog_mode(1280.0);
let phone = adaptive_dialog_mode(390.0);
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        span { {format!("{desktop:?} → {}", adaptive_dialog_shell_class(desktop))} }
        span { {format!("{phone:?} → {}", adaptive_dialog_shell_class(phone))} }
        AdaptiveDialog {
            open: true,
            title: Some("Phone sheet".to_string()),
            viewport_width: 390.0,
            "This is a centred dialog above 768px and a bottom sheet below it."
        }
    }
}
```

La tarjeta de Rust imprime las dos resoluciones junto a un diálogo abierto con un ancho de teléfono, así que pinta la hoja —`div.hk-drawer-panel.hk-drawer-bottom`— mientras la tarjeta TSX pinta el envoltorio al que resuelva su viewport.

## Diferencias menores que conviene conocer

`closable`, `footerActions` y el cuerpo pasan sin tocar. Lo que **no** pasa merece enumerarse, porque un envoltorio que descarta una prop en silencio es el fallo clásico de los diálogos:

- `draggable` llega al modal de escritorio y se ignora en el teléfono (HkDrawer no tiene arrastre); la forma de Rust no lo espeja en absoluto: el espejo de `Modal` no tiene asa de arrastre.
- El `width` de Vue es solo preocupación del modal: el cajón siempre toma `mobileSize` en su eje acoplado con `max-width: 85vw` para un panel lateral y `max-height: 70vh` para uno inferior.
- **`afterLeave` tiene una advertencia de Vue que el envoltorio documenta él mismo**: si el viewport cruza el punto de ruptura mientras una transición de salida está en vuelo, la transición interior se desmonta sin disparar su gancho de post-salida, así que ese cierre no reenvía ni `afterLeave` ni la restauración de foco del modal. En cuanto a recursos está limpio (el handle del popup y el bloqueo de desplazamiento se liberan al desmontar), pero quien llama y entrega el foco en `afterLeave` no debe depender de él durante un cambio de envoltorio en vivo. La forma de Rust no tiene `afterLeave` en absoluto: ninguno de los dos espejos de envoltorio tiene borde de salida.
- `footerActions` llegan como datos en el lado de Rust (`label` / `variant` / `loading` / `disabled`); una pulsación es inerte. Un diálogo de Rust cuyo pie deba actuar pasa el slot `footer`, que gana sobre `footer_actions` en ambos envoltorios exactamente como en Vue.

```hikari tsx
import { HkAdaptiveDialog } from "@celestia-island/hikari";

export default () => (
  <HkAdaptiveDialog
    modelValue
    title="Custom footer"
    onUpdate:modelValue={() => {}}
    v-slots={{
      default: () => <p>The footer slot wins over footerActions in either shell.</p>,
      footer: () => <button type="button">Dismiss</button>,
    }}
  />
);
```

```hikari rust
rsx! {
    AdaptiveDialog {
        open: true,
        title: Some("Custom footer".to_string()),
        footer: Some(rsx! { Button { "Dismiss" } }),
        "The footer slot wins over footerActions in either shell."
    }
}
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `closable` | `Boolean` | `true` | — |
| `width` | `String as PropType<ModalWidth>` | `"32rem"` | — |
| `draggable` | `Boolean` | `false` | — |
| `mobileSize` | `String` | `"70vh"` | — |
| `footerActions` | `Array as PropType<ModalAction[]>` | `undefined` | — |
| `panelClass` | `String` | `undefined` | — |
| `backGuard` | `Boolean` | `true` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `boolean` |
| `afterLeave` | — |

### Rust

**Propiedades** — `AdaptiveDialog`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`); closed renders nothing. |
| `title` | `Option<String>` | `None` | Dialog title (both shells' title bar + the accessible name). |
| `closable` | `bool` | `true` | Render the ✕ and allow overlay/Escape dismissal (Vue default true). |
| `width` | `String` | `"32rem".to_string()` | Desktop modal width — a preset or any CSS max-width (Vue: `width`). |
| `mobile_size` | `String` | `"70vh".to_string()` | Mobile drawer height (Vue: `mobileSize`; HkDrawer clamps at 70vh). |
| `panel_class` | `String` | `""` | Extra classes for the mobile drawer panel (Vue: `panelClass`; the desktop modal has no equivalent hook, like Vue). |
| `viewport_width` | `f64` | `1280.0` | HOST-MEASURED viewport width in px — the mirror's stand-in for Vue's live `useBreakpoint()`. |
| `footer_actions` | `Option<Vec<ModalAction>>` | `None` | Footer buttons rendered when no `footer` slot is given (Vue: `footerActions`; see the header delta — the verbs are inert). |
| `children` | `Element` | `(empty)` | Body content (Vue: the default slot). |
| `header` | `Option<Element>` | `None` | Header slot (Vue: the `header` slot — the modal's sub-header, or the content stacked under the drawer title). |
| `footer` | `Option<Element>` | `None` | Footer slot (Vue: the `footer` slot; wins over `footer_actions`). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user asks to close (✕ / overlay click / Esc). |

<!-- api:end -->

## Accesibilidad

- El contrato accesible es el del envoltorio montado. La rama de escritorio es el `role="dialog"` + `aria-modal="true"` + `aria-label` del título del modal; la rama móvil es el panel del cajón, `role="dialog"` con `aria-modal` siguiendo a `overlay` y `aria-label` del título. Como el envoltorio nunca define una prop `overlay`, el cajón se crea siempre con `overlay: true`, así que un diálogo de teléfono siempre se anuncia como modal. Un diálogo sin `title` tiene una superficie **sin nombre** en ambos envoltorios: pase uno.
- Escape, la ✕, la máscara y el ciclo de Tab son lo que haga el componente interior: el modal atrapa Tab y restaura el foco al cerrar, el cajón atrapa Tab dentro de su panel. El envoltorio no añade ningún manejo de teclas propio.
- **[D]** El envoltorio no pasa a ninguno de los dos envoltorios un relleno de cuerpo independiente de `panelClass`, un gancho `padding` o un `surfaceTitle`: el único canal de nombre es `title`, y el etiquetado de pila y `aria-label` del modal es por lo tanto siempre igual al título visible.
- Un cambio de envoltorio a mitad de interacción mueve todo el subárbol; como el envoltorio delega el trabajo de foco en los envoltorios, la advertencia sobre solo la salida es el único punto donde el foco puede saltarse. No construya un flujo de accesibilidad (un traspaso de foco a un campo, un anuncio) sobre `afterLeave` mientras el viewport pueda cambiar debajo.
- En el lado de Rust ninguno de los dos envoltorios incluye trampa de foco, así que un host debe colocar y restaurar el foco él mismo: el envoltorio hereda exactamente ese hueco.

## Componentes relacionados

- [Modal](./modal.md) — el envoltorio de escritorio, y el componente a usar cuando la superficie no necesite adaptarse.
- [Drawer](./drawer.md) — el envoltorio móvil, y el componente a usar cuando el panel deba acoplarse a un lado a propósito.
- [ConfirmDialog](./confirm-dialog.md) — una confirmación corta que se queda en el marco compacto a todos los anchos.
- [ProgressDialog](./progress-dialog.md) — una ventana de progreso no cerrable sobre el mismo marco.
- [Popover](./popover.md) — la capa anclada que ya cambia por su cuenta a una hoja de teléfono.
