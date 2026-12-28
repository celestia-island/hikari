---
title: Diálogo
icon: app-window
component:
  layer: layer2
  group: dialogs
  order: 10
  vue: HkModal
  rust: Modal
---

# Modal Modal

`HkModal` es el marco de ventana de la biblioteca: un diálogo centrado sobre un telón atenuado y desenfocado, con una barra de título, un cuerpo desplazable, una banda de pie opcional, y toda la pila de capas de ventana detrás: trampa de foco, descarte por Escape y por superposición, una entrada de historial que consume el gesto de volver, bandas de z frente a otras superficies, y un morfismo de altura guiado por el contenido. Todo diálogo de la biblioteca que no sea un toast se construye sobre este marco.

- Recurra a él siempre que una tarea deba terminar para que la página vuelva a tener sentido: un formulario, un panel de ajustes, una elección destructiva. Todo lo que pueda leerse mientras la página sigue usable pertenece a un popover, no aquí.
- En teléfonos el mismo marco se acopla como hoja inferior (por debajo de 768px), así que un solo componente cubre ambos factores de forma; [Drawer](./drawer.md) es el panel lateral deliberado, y [AdaptiveDialog](./adaptive-dialog.md) es el envoltorio que elige entre este marco y un cajón según el ancho de ventana.
- El `Modal` de Rust es el contrato de dos capas —máscara más marco— renderizado **en su sitio** en lugar de teletransportado, y sin la maquinaria de pila, foco ni movimiento. La tercera sección enumera exactamente lo que deja al host.

## Importación

```tsx
import { HkModal, type ModalAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Modal, ModalAction, ModalActionVariant
use hikari_components::prelude::*; // ModalProps, rsx!, VNode, Element, EventHandler, KeyboardEvent, MouseEvent
use hikari_components::utils::HkPad; // the named padding step the `padding` prop takes
```

La forma en Rust es una función simple, `Modal(ModalProps { … })`. Dentro de `rsx!` toda prop puede omitirse, y el valor predeterminado cerrado no renderiza nada en absoluto. `HkPad` es el único tipo de prop que vive fuera del glob del crate: está en `hikari_components::utils`, no en el prelude, así que un host que defina `padding: Some(HkPad::Lg)` necesita esa tercera línea de importación.

## Abierto controlado, y qué significa descartar

`modelValue` es el único estado. El componente nunca se cierra solo: la ✕ (oculta cuando `closable` es false), una pulsación en la superposición y la tecla Escape emiten todas `update:modelValue` con `false`, y el diálogo sigue en pantalla hasta que quien llama vuelve a escribir la prop. Sea cual sea la superficie que lo pidió, el único canal es `update:modelValue`: no hay un evento `close` aparte.

Una pulsación dentro del marco nunca llega a la superposición (el marco detiene la propagación), así que hacer clic en un campo de formulario no descarta. Escape se lee en la raíz, y un control anidado que ya consumió la tecla (`event.defaultPrevented`) la conserva: un selector dentro del diálogo puede poseer Escape sin que la ventana se cierre debajo.

`surfaceTitle` es el nombre accesible del diálogo (`aria-label`) y gana sobre `title`; una ventana sin cabecera —un lightbox, un gráfico— lo pasa para que la superficie siga teniendo nombre. `title` también llena el `h2` visible. `[D]` Los dos nombres no son idénticos en efecto: en Vue `surfaceTitle` nombra además la capa del gestor de popups que lista la migaja de la pila de modales; la forma de Rust no tiene pila, así que allí solo llega a `aria-label`.

```hikari tsx
import { HkModal } from "@celestia-island/hikari";

export default () => (
  <HkModal modelValue title="Rename project" surfaceTitle="Rename project" onUpdate:modelValue={() => {}}>
    <p>The name is shown in every list, mention and export.</p>
  </HkModal>
);
```

```hikari rust
rsx! {
    Modal {
        open: true,
        title: Some("Rename project".to_string()),
        surface_title: Some("Rename project".to_string()),
        "The name is shown in every list, mention and export."
    }
}
```

Ambas tarjetas muestran el marco abierto de forma estática: una instantánea nunca ejecuta las vías de descarte, así que la ✕ solo se pinta ahí. En la tarjeta TSX nada responde a la pulsación mientras se renderiza la instantánea; cablee `onUpdate:modelValue` a un `ref` (véase el ejemplo de interacción de abajo) y la ✕, la máscara y Escape lo cierran todas.

## Anchos, relleno y la banda de pie

`width` acepta un preajuste con nombre —`xs` 20rem, `sm` 32rem (el predeterminado), `md` 40rem, `lg` 56rem, `xl` 72rem— o cualquier valor de `max-width` CSS (`"560px"`, `"50%"`). Ambas formas resuelven primero el preajuste y después limitan el resultado a `min(<value>, calc(100% - 2 * var(--viewport-gutter, 16px)))`, así que el marco nunca llega de borde a borde; la regla de hoja de ≤767px anula el límite a todo el ancho, que es la disposición intencionada del teléfono. Un valor que no sea ni preajuste ni longitud (un `"wide"` suelto) se pasa tal cual: el navegador lo descarta y el marco ocupa la ventana; Vue advierte de ello una vez en compilaciones de desarrollo, la forma de Rust se queda en silencio.

`padding` reajusta solo el **cuerpo**: escribe el token compartido `--hk-pad` (`none` / `xs` / `sm` / `md` / `lg`), que supera al relleno de cuerpo de 1.5rem de la hoja. En el lado de Rust la prop es `Some(HkPad::Sm)` y el tipo se importa por separado (véase arriba); el ejemplo de abajo lo omite para que el fence se quede dentro del prelude. La barra de título y el pie conservan sus propios tokens de tema, así que un host no puede colapsar la cabecera por accidente al apretar el cuerpo.

`bodyFill` cambia lo que significa la altura del cuerpo. Apagado (el predeterminado), el cuerpo se dimensiona según su contenido y se desplaza una vez supera `max-height: 70vh`. Encendido, la altura del cuerpo es un **presupuesto que el contenido se reparte**: el contenedor de desplazamiento y el interior pasan a ser columnas flex, de modo que un hijo con `flex: 1 1 auto; min-height: <floor>` toma todo el espacio que tenga el cuerpo y lo devuelve cuando la ventana se acorta — el cuerpo solo se desplaza cuando todos los hijos han llegado a su mínimo. Es para una ventana cuyo contenido es una superficie del tamaño del viewport (un visor de imágenes, un editor) que no debe desplazarse mientras la superficie aún pueda encoger; cualquier otra ventana conserva el cuerpo dimensionado al contenido. `windowed` se compone con él — los envoltorios de fila conservan su propia altura y el cuerpo se desplaza. Un cuerpo que rellena es una columna flex, donde los márgenes nunca colapsan: el ritmo de pila simple (la regla de margen `> * + *`) sigue aplicándose, y un consumidor que fija sus propios márgenes entre hermanos los ve sumarse a él (el cuerpo que rellena habitual es una sola superficie).

El pie es una de cuatro cosas, por orden de precedencia: el slot `footer` se renderiza tal cual; si no, `footerActions` se renderiza como botones pequeños en el orden dado; un slot `footerLead` se sitúa en el borde inicial de esa misma fila, con las acciones fijadas al borde final; con ninguno de ellos no hay ninguna banda de pie (no una franja vacía con borde). La `variant` de una acción de pie vale `secondary` por defecto y acepta `primary` / `danger` / `ghost` / `outline`, más su propio `loading` y `disabled`.

```hikari tsx
import { HkModal, type ModalAction } from "@celestia-island/hikari";

const actions: ModalAction[] = [
  { label: "Cancel", variant: "ghost" },
  { label: "Delete", variant: "danger" },
  { label: "Move", variant: "primary" },
];

export default () => (
  <HkModal
    modelValue
    title="Move 3 files"
    width="md"
    footerActions={actions}
    v-slots={{ footerLead: () => <span>3 of 40 selected</span> }}
    onUpdate:modelValue={() => {}}
  >
    <p>The destination keeps the current folder structure.</p>
  </HkModal>
);
```

```hikari rust
let actions = vec![
    ModalAction { label: "Cancel".to_string(), variant: ModalActionVariant::Ghost, ..Default::default() },
    ModalAction { label: "Delete".to_string(), variant: ModalActionVariant::Danger, ..Default::default() },
    ModalAction { label: "Move".to_string(), variant: ModalActionVariant::Primary, ..Default::default() },
];
rsx! {
    Modal {
        open: true,
        title: Some("Move 3 files".to_string()),
        width: "md".to_string(),
        footer_actions: Some(actions),
        footer_lead: Some(rsx! { span { "3 of 40 selected" } }),
        "The destination keeps the current folder structure."
    }
}
```

## La cabecera: un título que se encoge, sus metadatos y las acciones

El título nunca empuja nada fuera de la cabecera: es un elemento flex con `min-width: 0`, así que un nombre largo se encoge y termina en puntos suspensivos mientras las acciones y la ✕ siguen fijadas al borde final. `headerMeta` aparca justo después del título los chips que lo cualifican —el tipo y el tamaño de un archivo—, como borde final del grupo del título, de modo que el grupo se lee como una sola unidad (`title [image/png] [4.7 MiB] …… [actions] [✕]`). `headerActions` (botones de icono, píldoras de estado) se queda en el borde final justo antes del botón de cerrar, y `headerLead` se sitúa antes del título. La cabecera solo se renderiza cuando algo la llena: un `title`, `closable` o cualquiera de los slots de cabecera salvo `headerActions` (que decora una cabecera que ya se muestra).

```hikari tsx
import { HkModal, HkTag } from "@celestia-island/hikari";

export default () => (
  <HkModal
    modelValue
    title="橘子洲头.png"
    v-slots={{
      headerMeta: () => (
        <>
          <HkTag variant="default" size="sm">image/png</HkTag>
          <HkTag variant="default" size="sm">4.7 MiB</HkTag>
        </>
      ),
    }}
    onUpdate:modelValue={() => {}}
  >
    <p>A window whose body sizes to this sentence.</p>
  </HkModal>
);
```

```hikari rust
rsx! {
    Modal {
        open: true,
        title: Some("橘子洲头.png".to_string()),
        header_meta: Some(rsx! {
            Tag { "image/png" }
            Tag { "4.7 MiB" }
        }),
        body_fill: true,
        div { style: "flex: 1 1 auto; min-height: 18rem", "A surface that fills the body" }
    }
}
```

## El tiempo de ejecución que lleva el marco, y el subconjunto de Rust

Más allá del marcado, el marco de Vue ejecuta la maquinaria de capas de ventana: una banda de z del gestor de popups (superposición debajo, marco encima, ambas renumeradas a medida que se apilan superficies), una trampa de foco en Tab con el primer elemento enfocable enfocado al abrir y el foco restaurado al abridor al cerrar, una entrada de historial `backGuard` para que el gesto de volver del navegador cierre la ventana en lugar de abandonar la página, una retención del contenido sobre la transición de salida, un morfismo de tamaño que crece y encoge el marco con el contenido en lugar de saltar, y `afterLeave` una vez terminada la animación de salida. `backGuard` vale verdadero por defecto y solo tiene sentido junto con la trampa de foco.

Dos opciones de contenido son solo de Vue. `draggable` convierte la cabecera en un asa de agarre que mueve el marco de escritorio (la hoja del teléfono nunca arrastra); `windowed` + `overscanScreens` renderizan solo los hijos cercanos a la ventana dentro del cuerpo desplazable, y `autoFollow` mantiene un cuerpo en streaming fijado al fondo, mostrando una etiqueta localizada «Auto» mientras sigue y un FAB de volver al fondo cuando el usuario se desplaza fuera.

**[D]** El `Modal` de Rust espeja el contrato del marco (las mismas clases `.hk-modal-*`, la misma hoja compilada desde `HkModal.scss`) y no tiene nada de ese tiempo de ejecución. Renderiza en su sitio con `position: fixed` y sin `<Teleport>`, así que un host debe mantenerlo fuera de ancestros transformados o con `contain`; no lleva banda de z, así que el orden del DOM y el contexto de apilamiento del host deciden qué se pinta encima. Escape se vincula en `.hk-modal-root` exactamente como en Vue, pero sin trampa de foco el diálogo solo recibe la tecla mientras algo de dentro tenga el foco, así que un host de Rust o enfoca el marco (`tabindex="-1"`) o cablea Escape él mismo.

`footerActions` en el lado de Rust son datos con un `on_click` opcional: el manejador se cablea al `Button` espejado, pero la instantánea no lo ejecuta. `on_close` se comparte entre la ✕, la pulsación en la superposición y Escape.

```hikari rust
// A controlled Rust window is a Signal<bool> the host owns: both closure
// channels get their own clone, and `open: opened.read()` is what the
// component renders from. Nothing inside Modal flips that flag.
let opened = use_signal(|| true);
let dismiss_sink = opened.clone();
let reopen_sink = opened.clone();
rsx! {
    Modal {
        open: opened.read(),
        title: Some("Release notes".to_string()),
        width: "lg".to_string(),
        on_close: Some(event_handler(move |_event: MouseEvent| dismiss_sink.set(false))),
        Button {
            onclick: Some(event_handler(move |_event: MouseEvent| reopen_sink.set(true))),
            "Reopen"
        }
    }
}
```

La pulsación pone la señal en `false`; el marco reabierto renderiza el vnode vacío hasta que un host vuelva a escribir `true`, que es el mismo contrato de propiedad de quien llama que la prop de Vue. En una instantánea estática no corre nada, así que la tarjeta pinta el marco abierto alrededor de su botón «Reopen».

## Interacción

El ejemplo interactivo guarda `modelValue` en un `ref`: la ✕, la máscara y Escape emiten todos `false`, el host lo vuelve a escribir, y el marco se desmonta tras su salida. El lado de Rust de esta tarjeta es la forma declarativa de arriba; una instantánea no tiene manejador que ejecutar.

```hikari tsx
import { HkModal, type ModalAction } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

const actions: ModalAction[] = [
  { label: "Later", variant: "ghost", onClick: () => { open.value = false; } },
  { label: "Save", variant: "primary", onClick: () => { open.value = false; } },
];

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Open dialog</button>
    <HkModal
      modelValue={open.value}
      title="Publish changes"
      width="sm"
      footerActions={actions}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    >
      <p>Press the ✕, the backdrop or Escape to dismiss; focus returns to the opener.</p>
    </HkModal>
  </div>
);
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
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `width` | `String as PropType<ModalWidth>` | `"32rem"` | — |
| `contentClass` | `String` | `undefined` | — |
| `surfaceTitle` | `String` | `undefined` | — |
| `closeLabel` | `String` | `undefined` | — |
| `footerActions` | `Array as PropType<ModalAction[]>` | `undefined` | — |
| `windowed` | `Boolean` | `false` | — |
| `overscanScreens` | `Number` | `1` | — |
| `autoFollow` | `Boolean` | `false` | — |
| `backGuard` | `Boolean` | `true` | — |
| `draggable` | `Boolean` | `false` | — |
| `bodyFill` | `Boolean` | `false` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `boolean` |
| `afterLeave` | — |

### Rust

**Propiedades** — `Modal`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `title` | `Option<String>` | `None` | Header title (`hk-modal-title`). |
| `closable` | `bool` | `true` | Render the ✕ and allow overlay-click close (Vue default true). |
| `padding` | `Option<HkPad>` | `None` | Body container-padding override (`--hk-pad`); unset keeps the sheet's own body padding. |
| `width` | `String` | `"32rem".to_string()` | Named preset (`xs`…`xl`) or any CSS max-width value (default `"32rem"`). |
| `content_class` | `String` | `""` | Extra class appended to the `.hk-modal-content` frame so hosts can restyle the surface without forking the modal. |
| `surface_title` | `Option<String>` | `None` | Accessible name for header-less surfaces; takes precedence over `title` for `aria-label`. |
| `footer_actions` | `Option<Vec<ModalAction>>` | `None` | Footer buttons rendered when no `footer` slot is provided. |
| `children` | `Element` | `(empty)` | Body content (Vue: the default slot). |
| `header` | `Option<Element>` | `None` | Header slot body rendered inside `hk-modal-subheader`. |
| `header_lead` | `Option<Element>` | `None` | Header lead slot (inline-start of the title bar). |
| `header_actions` | `Option<Element>` | `None` | Header actions slot (inline-end, before the close button). |
| `header_meta` | `Option<Element>` | `None` | Header metadata slot (Vue `headerMeta`): chips that qualify the title (a file's type and size), rendered right after the title as the title cluster's inline-end edge; the header wears `hk-modal-header--meta` while it is present. |
| `body_fill` | `bool` | `false` | Let the body FILL its height instead of sizing to its content (Vue `bodyFill`, default false): the frame is marked `data-body-fill=""` and the mirrored sheet turns the body's scroller and inner into flex columns, so a child with `flex: 1 1 auto; min-height: <floor>` takes the room the body has. |
| `footer` | `Option<Element>` | `None` | Custom footer content (wins over `footer_actions`). |
| `footer_lead` | `Option<Element>` | `None` | Footer lead slot (inline-start of the footer row). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user asks to close (✕ / overlay click / Esc). |
| `close_label` | `Option<String>` | `None` | Accessible name of the header's ✕ button (Vue `closeLabel`). |
| `backdrop` | `Option<Element>` | `None` | Window-level material layer (Vue: the `backdrop` slot). |
| `draggable` | `bool` | `false` | Make the header a grab handle that moves the frame (Vue `draggable`, default false). |
| `instance_key` | `String` | `""` | The per-instance identity the drag latch is keyed by (the `scene/node_canvas.rs` pattern). |
| `shift_x` | `Option<f64>` | `None` | Horizontal drag shift in px (Vue: `dragShift.value.x`), rendered as `--hk-modal-shift-x`. |
| `shift_y` | `Option<f64>` | `None` | Vertical drag shift in px (Vue: `dragShift.value.y`), rendered as `--hk-modal-shift-y`. |
| `on_drag_shift` | `Option<EventHandler<(f64, f64)>>` | `None` | Fired while a drag publishes a new shift: `(x, y)` in px, already resolved against the shift the press started from (Vue: `dragShift.value = { x, y }`). |
| `windowed` | `bool` | `false` | &#91;carrier&#93; Virtualize the scrolling body (Vue `windowed`). |
| `overscan_screens` | `i32` | `1` | &#91;carrier&#93; How many viewports of overscan the windowing above reads (Vue `overscanScreens`, default 1). |
| `auto_follow` | `bool` | `false` | &#91;carrier&#93; Keep a streaming body pinned to the bottom (Vue `autoFollow`). |
| `back_guard` | `bool` | `true` | &#91;carrier&#93; Consume the system back gesture while open (Vue `backGuard`, default true; only meaningful together with `closable`). |

<!-- api:end -->

## Accesibilidad

- El marco es `role="dialog"` con `aria-modal="true"` y toma su `aria-label` de `surfaceTitle` primero y de `title` después. Un diálogo sin ninguno de los dos **no tiene nombre accesible**: pase uno de los dos, incluso para ventanas solo de cromo.
- Vue atrapa Tab dentro del marco, mueve el foco hacia dentro al abrir y lo devuelve a lo que estaba enfocado antes al cerrar; esa restauración ocurre en el borde de finalización, es decir, tras la animación de salida. El marco de Rust incluye los atributos `role` / `aria-modal` / `aria-label` y `tabindex="-1"` pero sin trampa ni gestión de foco: el host tiene que colocar el foco y restaurarlo.
- Escape cierra solo mientras `closable`. Vue lee la tecla en la raíz, se la traga cuando la maneja (para que los escuchas de Escape a nivel de página no vean una segunda acción) y cede a un control anidado que ya llamó a `preventDefault`; el marco de Rust espeja el manejo de la pulsación en la raíz, pero sin trampa solo ve Escape mientras el foco está dentro del diálogo.
- La ✕ es un botón real nombrado por la clave de i18n `hikari::modal.close` («Close»); Vue acepta además un `closeLabel` para una redacción más específica («Dismiss message»). La forma de Rust usa siempre el valor predeterminado localizado.
- La superposición es un `div` simple, no un elemento enfocable: es solo un descarte de puntero, y la vía de teclado al mismo resultado es Escape. Las pulsaciones de superposición están condicionadas a `closable`, así que una ventana no cerrable no puede descartarse con un toque perdido.
- Mientras está abierto, Vue empuja una entrada de historial (`backGuard`) para que el gesto de volver del sistema cierre la ventana superior; se libera al cerrar y se omite para ventanas no cerrables, que no deben tragarse un gesto que no pueden cumplir.

## Componentes relacionados

- [AdaptiveDialog](./adaptive-dialog.md) — el mismo contrato, pero renderiza un cajón en lugar de este marco.
- [ConfirmDialog](./confirm-dialog.md) — una confirmación de 24rem construida sobre este marco, con la vía de descarte del marco.
- [Drawer](./drawer.md) — la ventana acoplada al borde, cuando la superficie debe venir de un lado en lugar del centro.
- [ProgressDialog](./progress-dialog.md) — una ventana de progreso no cerrable impulsada por un servicio singleton.
- [MessageBox](./message-box.md) — la API de confirmación imperativa para sitios de llamada que no renderizan componentes.
- [Popover](./popover.md) — la capa anclada para superficies detrás de las que la página sigue siendo usable.
