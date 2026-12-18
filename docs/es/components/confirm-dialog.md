---
title: Diálogo de confirmación
icon: circle-question-mark
component:
  layer: layer2
  group: dialogs
  order: 30
  vue: HkConfirmDialog
  rust: ConfirmDialog
---

# ConfirmDialog Diálogo de confirmación

`HkConfirmDialog` es la confirmación corta: un mensaje, un verbo principal y un verbo de descartar, en el marco compacto de 24rem en lugar de un modal medio vacío. Es una composición fina sobre [HkModal](./modal.md) —el marco, el telón atenuado, la trampa de foco, y las vías de Escape y de superposición pertenecen todos al modal— y su contrato propio trata de qué significa una *decisión*: qué vía toma el cromo, y cuál de los dos emits recibe quien llama.

- Recurra a él cuando la respuesta sea binaria y la frase corta: «¿Delete these 3 rules?» —un verbo y un descartar.
- Recurra a [Modal](./modal.md) cuando la superficie tenga un formulario, varios campos, o un cuerpo que el usuario deba leer antes de actuar; para una decisión más larga con una casilla o una confirmación tecleada, el modal también es el host correcto.
- Para una confirmación levantada de forma imperativa desde un sitio de llamada que no renderiza componentes, use [MessageBox](./message-box.md), el hermano de estilo comando que aloja el mismo par de botones.

## Importación

```tsx
import { HkConfirmDialog } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ConfirmDialog, ConfirmVariant
use hikari_components::prelude::*; // ConfirmDialogProps, rsx!, VNode, EventHandler, MouseEvent
```

La forma en Rust es una función simple, `ConfirmDialog(ConfirmDialogProps { … })`. Dentro de `rsx!` toda prop puede omitirse, y cerrado no renderiza nada. Note el nombre de la marca de abierto en el lado de Vue: este componente usa `open` / `update:open`, **no** `modelValue`.

## Una decisión, dos botones y una vía de descarte

El par vive en la banda de pie del modal: la **acción principal primero**, el descartar después: el orden de message-box compartido con el resto de la familia. La fila es una fila puramente visual, así que se refleja bajo `dir="rtl"` sin ninguna lógica de reordenación. El mensaje se sitúa arriba, en el cuerpo, centrado verticalmente contra un suelo de 4rem para que una confirmación de una línea no parezca apretada.

`confirmVariant` elige la tinta de confirmar: `danger` (el predeterminado: una confirmación suele tratar de algo que no puede deshacerse) o `primary`. El botón de descartar es siempre `secondary`. Ambas etiquetas recurren al `hikari::confirmDialog.confirm` («Confirm») y `hikari::confirmDialog.cancel` («Cancel») localizados.

`loading` bloquea la decisión: la ✕ desaparece (el modal se renderiza con `closable: false`), el botón de descartar queda `disabled`, y el botón de confirmar muestra su estado de ocupado. Esa es la forma que quiere quien llama mientras espera la acción tras la confirmación: nada puede responderse dos veces.

```hikari tsx
import { HkConfirmDialog } from "@celestia-island/hikari";

export default () => (
  <HkConfirmDialog
    open
    title="Delete rules"
    message="Three rules will stop running immediately. This cannot be undone."
    confirmLabel="Delete"
    cancelLabel="Keep"
    onConfirm={() => {}}
    onCancel={() => {}}
    onUpdate:open={() => {}}
  />
);
```

```hikari rust
rsx! {
    ConfirmDialog {
        open: true,
        title: "Delete rules".to_string(),
        message: "Three rules will stop running immediately. This cannot be undone.".to_string(),
        confirm_label: "Delete".to_string(),
        cancel_label: "Keep".to_string(),
    }
}
```

Ambas tarjetas pintan el mismo marco de 24rem con su barra de título y el par del pie. En una instantánea ningún botón hace nada; cablee los tres emits en el lado de Vue y los dos manejadores `on_*` en el lado de Rust.

## Qué hace el cromo, y por qué nunca es un no-op

`open` lo **posee quien llama** en ambas formas, así que un descarte es solo una petición: el componente dice a quien llama que cierre, y sigue renderizando hasta que quien llama vuelve a escribir la marca. La parte importante es *por qué* canal viaja un descarte.

**[D]** Vue y Rust discrepan sobre qué significa el cromo de la ventana, y el comportamiento de Vue es el que el producto necesita:

- **Vue**: `onModalUpdate` inspecciona la petición del modal. `true` se retransmite como `update:open`; `false` pasa por `onCancel()`, que emite `cancel` **y** `update:open(false)`. Así la ✕, una pulsación en la superposición y Escape son todos un **cancelar**: quien llama y espera la respuesta la resuelve, y la ventana baja. Eso es deliberado: el comportamiento anterior retransmitía el cierre como `update:open` solo, lo que dejaba el diálogo en pantalla y la promesa de quien llama pendiente hasta el desmontaje (incidente del 2026-09-11).
- **Rust**: el descarte del cromo se encamina **internamente al `on_close` del modal, que el espejo cablea al mismo manejador que `on_cancel`**. Así que `on_cancel` se dispara, y `on_open_change` *no* recibe `false`. `ConfirmDialogProps` no expone un `on_close` propio; un host que solo escuche `on_open_change` ve una ✕ que parece un no-op hasta que también maneje `on_cancel`.

`loading` se espeja honestamente en ambos lados: `closable: false` en el modal, un botón de descartar deshabilitado, un botón de confirmar ocupado. En Vue la ✕ desaparece en ese estado, así que la vía del cromo queda cerrada del todo.

```hikari tsx
import { HkConfirmDialog } from "@celestia-island/hikari";

export default () => (
  <HkConfirmDialog
    open
    title="Archive project"
    message="The project is removed from every dashboard. History is kept."
    confirmVariant="primary"
    confirmLabel="Archive"
    cancelLabel="Not now"
    loading
    onConfirm={() => {}}
    onCancel={() => {}}
    onUpdate:open={() => {}}
  />
);
```

```hikari rust
rsx! {
    ConfirmDialog {
        open: true,
        title: "Archive project".to_string(),
        message: "The project is removed from every dashboard. History is kept.".to_string(),
        confirm_variant: ConfirmVariant::Primary,
        confirm_label: "Archive".to_string(),
        cancel_label: "Not now".to_string(),
        loading: true,
    }
}
```

El marco ocupado: sin ✕ en la barra de título (el modal se renderiza no cerrable), un botón de descartar atenuado y un confirmar girando. Ambas tarjetas son el mismo estado, y ninguna lo muta: `loading` es una prop, no algo en lo que el componente acabe por su cuenta.

## Más ancho de lo que parece: lo que no se reenvía

El envoltorio renderiza un subconjunto fijo de la superficie del modal, y el subconjunto es todo el contrato: `title`, `closable` y el preajuste de ancho `24rem`, más el mensaje y el par. Todo lo demás de HkModal queda fuera de alcance, y las dos implementaciones además dejan de coincidir sobre *dónde* va el par:

- **[D] dónde se renderiza el par.** Vue aloja el par de confirmación en el slot `footer` de HkModal (un movimiento del 2026-11-05, el mismo slot que usa [MessageBox](./message-box.md)), así que los botones están en la banda de pie con borde. El espejo de Rust pasa el mensaje *y* la fila `hk-confirm-dialog-actions` como hijo del cuerpo del `Modal`, así que el par se renderiza **dentro del cuerpo**, por encima del relleno inferior del marco y sin franja separadora. Las clases son idénticas (`hk-confirm-dialog`, `hk-confirm-dialog-message`, `hk-confirm-dialog-actions`, `hk-confirm-dialog-btn`) y la hoja compartida dimensiona la fila en cualquier caso; lo que difiere es la banda.
- **Renderizador de botones.** Vue usa `HButton` (`size="md"`); el espejo de Rust usa el `Button` propio del crate en `ButtonSize::Md`. Ambos emiten el mismo contrato de clases (`.hk-btn` + `.hk-btn-<variant>` + `.hk-btn-md`), así que la fila se ve igual; trátelo como el mismo botón, no como una segunda función.
- Ninguna de las dos formas expone `width`, `padding`, `surfaceTitle` ni ninguna prop en tiempo de ejecución del modal: esas decisiones están cerradas. Si la confirmación necesita una de ellas, ya no es una confirmación: constrúyala con [HkModal](./modal.md).
- `title` es opcional, y omitirlo tiene un coste. La banda de cabecera del modal se renderiza cuando hay un título, un slot de cabecera **o** `closable`, así que la cabecera siempre existe aquí: una confirmación sin título renderiza una barra con un **`h2` vacío** y la ✕, y su nombre accesible también está vacío. Pase un título para todo lo que un lector de pantalla vaya a encontrar.

```hikari tsx
import { HkConfirmDialog } from "@celestia-island/hikari";

export default () => (
  <HkConfirmDialog
    open
    message="Discard the unsaved draft?"
    onConfirm={() => {}}
    onCancel={() => {}}
    onUpdate:open={() => {}}
  />
);
```

```hikari rust
rsx! {
    ConfirmDialog {
        open: true,
        message: "Discard the unsaved draft?".to_string(),
    }
}
```

Una confirmación de solo mensaje con el par de etiquetas predeterminado: «Confirm» y «Cancel» vienen del bundle de i18n en ambos lados, así que el mismo fence renderiza botones localizados en cualquier página. El marcado de Rust renderizado para este fence es `aria-label=""` en el marco, un `<h2 class="hk-modal-title"></h2>` vacío en la cabecera, y el par dentro del cuerpo, que es exactamente por lo que esta forma necesita un `title` antes de publicarse.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `open` | `Boolean` | — | ✓ |
| `title` | `String` | `""` | — |
| `message` | `String` | `""` | — |
| `confirmLabel` | `String` | `""` | — |
| `confirmVariant` | <code>String as () =&gt; "primary" &#124; "danger"</code> | `"danger"` | — |
| `cancelLabel` | `String` | `""` | — |
| `loading` | `Boolean` | `false` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `confirm` | — |
| `cancel` | — |
| `update:open` | `boolean` |

### Rust

**Propiedades** — `ConfirmDialog`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `open`, required). |
| `title` | `String` | `""` | — |
| `message` | `String` | `""` | — |
| `confirm_label` | `String` | `""` | Confirm button label; falls back to the localized default. |
| `confirm_variant` | `ConfirmVariant` | `ConfirmVariant::Danger` | Confirm ink: danger (default) or primary. |
| `cancel_label` | `String` | `""` | Cancel button label; falls back to the localized default. |
| `loading` | `bool` | `false` | Busy state: disables the cancel path and the ✕. |
| `on_confirm` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user confirms (before the close request). |
| `on_cancel` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user cancels — including ✕ / overlay / Esc dismissals, so callers can settle their pending decision. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the desired open state after either path. |

<!-- api:end -->

## Accesibilidad

- La superficie es la del modal: `role="dialog"`, `aria-modal="true"`, un ciclo de Tab atrapado y el foco restaurado al abridor al cerrar. El marco de confirmación mide `24rem` de ancho; a anchos táctiles los dos botones crecen a un objetivo mínimo de 44px, y cada uno se dimensiona por su propia etiqueta — una etiqueta de confirmación larga conserva su relleno en lugar de quedar pegada a los bordes.
- El **nombre** accesible viene del `aria-label` del modal, que es `title`. Una confirmación sin título es un diálogo sin nombre, y el texto del mensaje es *contenido*, no un nombre: pase siempre `title`.
- El verbo principal va primero en el DOM, coincidiendo con la familia message-box. `confirmVariant="danger"` es la única señal que el componente lleva por sí mismo, y es solo color; la redacción («Delete» en lugar de «OK») es tarea de quien llama, y es lo que un lector de pantalla dice de verdad.
- Las etiquetas predeterminadas se localizan mediante `hikari::confirmDialog.confirm` / `hikari::confirmDialog.cancel`, así que una confirmación que no pasa etiquetas sigue anunciándose en el idioma de la página; una etiqueta propia sustituye esa reserva en silencio, así que tradúzcala en su lado.
- **[D]** El marco de Rust escribe `aria-label` incondicionalmente, así que una confirmación sin título renderiza `aria-label=""` en lugar de omitir el atributo como hace Vue. En cualquier caso el diálogo está sin nombre; la diferencia es solo si el atributo está presente.
- Mientras `loading`, el botón de descartar está `disabled` y la ✕ no se renderiza en absoluto, así que el diálogo es un callejón sin salida real hasta que quien llama limpie la marca. Asegúrese de que el trabajo esperado siempre resuelva el estado (`loading: false` también en el fallo, o cierre el diálogo), porque si no el usuario se queda con una tecla Escape que ya no cierra.
- **[D]** El cromo de Rust llega a `on_cancel` para un descarte por teclado o por superposición pero nunca llama a `on_open_change(false)`, así que un host que trate `on_open_change` como el único canal de descarte no lo verá cerrarse. Maneje `on_cancel` para el descarte; un host que necesite además la marca de abierto cambiada no puede obtenerlo de este componente: construya el diálogo desde `Modal` mismo si la marca debe ser autoritativa.

## Componentes relacionados

- [Modal](./modal.md) — el marco sobre el que se construye este componente, y el host para decisiones más largas.
- [MessageBox](./message-box.md) — el hermano imperativo que aloja el mismo par de pie.
- [AdaptiveDialog](./adaptive-dialog.md) — un diálogo que adapta su envoltorio, cuando el flujo difiere en teléfonos.
- [Drawer](./drawer.md) — una superficie acoplada al borde en lugar de una interrupción centrada.
- [ProgressDialog](./progress-dialog.md) — la ventana ocupada no cerrable, cuando la respuesta es «espera» en lugar de «elige».
