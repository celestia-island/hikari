---
title: MessageBox Cuadro de mensaje
icon: message-square-warning
component:
  layer: layer2
  group: dialogs
  order: 60
  vue: HkMessageBox
  rust: MessageBox
---

# MessageBox Cuadro de mensaje

`HkMessageBox` es un cuadro de mensaje al estilo Windows: un modal pequeño de 26rem que muestra un aviso, pregunta sí/no, o recoge **un** valor. En el lado de Vue no es un componente: es un objeto de servicio con tres métodos de comando, cada uno de los cuales monta su propio host efímero y devuelve una promesa con la decisión del usuario.

- Recurra a él desde código que no tenga árbol de renderizado propio donde alojar un diálogo: un manejador de clic, un manejador de atajo de teclado, una confirmación de borrado dentro de la devolución de llamada de una fila de tabla. El sitio de llamada espera la promesa y actúa sobre ella.
- El cuadro es deliberadamente mínimo: como mucho un input, sin slots para contenido arbitrario. En cuanto necesite dos campos, una casilla o una lista, construya un [Modal](./modal.md) real con un formulario dentro y móntelo como componente.
- El lado de Rust es la forma inversa: `MessageBox` es un `#[component]` ordinario que renderiza el mismo cuadro cuando `open`, e informa mediante `on_resolve`: un espejo de componente, no un servicio. La última sección de abajo es esa diferencia.
- Para una decisión que la página *sí* renderiza, [ConfirmDialog](./confirm-dialog.md) es el gemelo declarativo con el mismo orden de botones.

## Importación

```tsx
import { HkMessageBox, type HkMessageBoxOptions, type HkMessageBoxPrompt } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MessageBox, MessageBoxKind, MessageBoxTone, MessageBoxOutcome,
                                   // MessageBoxPromptSpec
use hikari_components::prelude::*; // MessageBoxProps, rsx!, VNode, EventHandler
```

`HkMessageBox` es un objeto literal, no un componente: `HkMessageBox.alert(options)` / `HkMessageBox.confirm(options)` / `HkMessageBox.prompt(options)`, nada más hay en él. La forma en Rust es una función simple, `MessageBox(MessageBoxProps { … })`; dentro de `rsx!` toda prop puede omitirse salvo `message`, y el estado abierto vive en el registro propio del componente en lugar de en una prop.

## Tres comandos, tres tipos de promesa

`alert` resuelve `void` al descartarse. `confirm` resuelve `true` con el verbo de confirmar y `false` con cancelar, Escape o una pulsación en el telón. `prompt` resuelve la cadena del campo al confirmar y `null` en cualquier descarte. En todos los casos los canales de descarte liquidan la promesa una vez: una carrera de cancelar con confirmar no puede resolverla dos veces, porque cada llamada resuelve su promesa tras una marca de un solo disparo.

El cuadro se abre en una macrotarea (`setTimeout(…, 0)`), nunca de forma sincrónica dentro del despacho del clic de quien llama: un cuadro montado a mitad del despacho vería ese mismo clic llegar a sus escuchas de documento recién registradas y se descartaría de inmediato. El host se recupera cuando termina la transición de salida, o tras 360ms como mucho, con una red de seguridad de cinco minutos para un cuadro que nunca se responde: un `afterLeave` perdido (un cambio de ruta barriendo el DOM) no debe filtrar una aplicación.

`tone` hace dos trabajos a la vez: elige la tinta del icono y la voz del botón de confirmar (`danger` → peligro, todo lo demás → primario). El botón de cancelar se oculta para `alert` —un aviso no tiene cancelar por definición— y para cualquier cuadro con `hideCancel`.

```hikari tsx
import { HkMessageBox } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
    <button type="button" onClick={() => { void HkMessageBox.alert({ message: "The report was queued." }); }}>
      Alert
    </button>
    <button type="button" onClick={() => { void HkMessageBox.confirm({
      title: "Delete rule",
      message: "The rule stops running immediately.",
      tone: "danger",
      confirmText: "Delete",
      cancelText: "Keep",
    }); }}>
      Confirm
    </button>
    <button type="button" onClick={() => { void HkMessageBox.prompt({
      title: "Rename space",
      message: "Names are shown in every list and export.",
      prompt: { label: "Name", placeholder: "Workspace name", value: "" },
    }); }}>
      Prompt
    </button>
  </div>
);
```

```hikari rust
rsx! {
    MessageBox {
        kind: MessageBoxKind::Confirm,
        tone: MessageBoxTone::Danger,
        title: Some("Delete rule".to_string()),
        message: "The rule stops running immediately.".to_string(),
        confirm_text: Some("Delete".to_string()),
        cancel_text: Some("Keep".to_string()),
        request_id: Some("delete-rule-1".to_string()),
    }
}
```

La tarjeta TSX es toda la API: tres botones, cada uno disparando un comando. Pulse uno y el cuadro aparece sobre la página. La tarjeta de Rust es la forma de confirmación —un componente con su tono, sus dos verbos y una identidad de petición— porque una instantánea nunca ejecuta un comando; las variantes `alert` y `prompt` tienen cada una su propia tarjeta de Rust más abajo en esta página.

Note el orden de los dos verbos: el botón de confirmar va primero y el de cancelar segundo: la convención de escritorio OK a la izquierda / cancelar a la derecha que comparte con [ConfirmDialog](./confirm-dialog.md). Ese orden no es un volteo dependiente de RTL; la fila se dispone en la dirección en línea.

## El campo de entrada, y qué lo valida

`prompt` es como mucho un campo, descrito por `HkMessageBoxPrompt`: un `value` inicial, una `label`, un `placeholder`, un `type` de `"text" | "password" | "number"`, funciones de renderizado `prefix` / `suffix` para afijos (un chip de prefijo telefónico, una unidad), y un gancho `validate(value)` en el momento de confirmar. En el lado de Rust la misma forma es `MessageBoxPromptSpec` (`value` / `label` / `placeholder` / `input_type` / `prefix` / `suffix` / `validate`); sus afijos son slots `Option<Element>` en lugar de funciones de renderizado, así que un host pasa `Some(rsx! { … })`. `validate` devuelve una cadena de error para **bloquear** la confirmación; la cadena se muestra bajo el campo y el cuadro sigue abierto. Una pulsación nueva limpia una validación fallida, así que el usuario nunca queda atrapado por un mensaje obsoleto. Enter confirma (Vue comprueba `isComposing`, así que una lista de candidatos de IME no envía).

Vacío no es un fallo de validación por defecto: `validate` es la única regla, así que un cuadro sin validador acepta una cadena vacía. Escriba `validate: (value) => (value.trim() ? undefined : "Enter a name")` cuando el valor sea obligatorio.

**[D]** El espejo de Rust renderiza el `Input` del crate hasta que llegue el espejo de `HkInput`, y sus filas de etiqueta y validación usan `.hk-message-box-prompt-label` / `.hk-message-box-prompt-error`, clases que la hoja de Vue no estiliza, así que se pintan como filas simples después del campo, donde Vue pone el error dentro del hueco de error propio del input. Enter confirma en ambos lados. El validador mismo es un `Rc<dyn Fn(String) -> Option<String>>` (`MessageBoxPromptSpec::validate`); la tarjeta de abajo lo deja `None` porque una instantánea no puede escribir en el campo para mostrar un caso fallido.

```hikari tsx
import { HkMessageBox } from "@celestia-island/hikari";

export default () => (
  <button type="button" onClick={() => { void HkMessageBox.prompt({
    title: "New API key",
    message: "Give the key a recognisable name.",
    tone: "info",
    confirmText: "Create",
    prompt: {
      label: "Key name",
      placeholder: "ci-runner",
      type: "text",
      validate: (value: string) => (value.trim().length >= 3 ? undefined : "Use at least 3 characters"),
    },
  }); }}>
    Create a key
  </button>
);
```

```hikari rust
rsx! {
    MessageBox {
        kind: MessageBoxKind::Prompt,
        title: Some("New API key".to_string()),
        message: "Give the key a recognisable name.".to_string(),
        confirm_text: Some("Create".to_string()),
        request_id: Some("new-key-1".to_string()),
        prompt: Some(MessageBoxPromptSpec {
            value: "ci-runner".to_string(),
            label: Some("Key name".to_string()),
            placeholder: Some("ci-runner".to_string()),
            ..Default::default()
        }),
    }
}
```

La tarjeta TSX ejecuta el validador de verdad: pulse «Create a key», escriba un carácter, pulse Enter y vea cómo el error bloquea la confirmación hasta la siguiente pulsación. La tarjeta de Rust declara la misma entrada prerrellenada con `ci-runner`; una instantánea no tiene teclado, así que pinta el campo y los verbos y nada más.

## El espejo de Rust: un componente, no un servicio

Esta es la única cosa que hay que entender bien antes de comparar los dos lados. El `HkMessageBox` de Vue *es* un servicio: `HkMessageBox.confirm({…})` crea la aplicación, la promesa y el desmontaje, y lo único que quien llama sostiene nunca es la promesa. Rust no tiene promesas, así que `MessageBox` es un componente con un ciclo de vida de tipo `open` incrustado en un pequeño registro de módulo:

- El cuadro se renderiza solo mientras su entrada de registro está abierta. La entrada tiene como clave `instance_key` (`"message-box"` por defecto; dos cuadros en una página deben pasar claves distintas) y se marca con `request_id`. **Un host que vuelva a mostrar un cuadro ya liquidado debe pasar un `request_id` nuevo**: el registro guarda la marca de liquidado, y la misma petición tras una liquidación no renderizaría nada. Vue no necesita esto porque cada `show()` monta un host nuevo.
- El resultado llega en `on_resolve` como un `MessageBoxOutcome`: `AlertDismissed`, `Confirmed`, `Cancelled`, `PromptValue(String)` o `PromptCancelled`. Es la carga de la promesa aplanada en un enum, y la puerta de un solo disparo vive en el registro, así que un confirmar y un descartar en carrera en el mismo tick resuelven igualmente una vez.
- La vía de restauración no es un `.then()` del sitio de llamada sino una bandera del host: el host guarda «qué cuadro está abierto» (un `Signal<String>` de ids de petición, o un `Signal<Option<Request>>`) y lo vuelve a escribir a `false`/`None` desde `on_resolve`. Ese es el mismo contrato de propiedad de quien llama que cualquier otro diálogo de la biblioteca.
- `hide_cancel` espeja el `hideCancel` de Vue, y `kind` decide qué verbos existen: `Alert` no tiene cancelar, y `Confirm` y `Prompt` muestran uno salvo que `hide_cancel` esté definido.
- La vía de error del campo de entrada está viva en el espejo, y también el borde de Enter para confirmar sobre el `Input` del crate. Ese input no tiene variante de contraseña en esta versión (recurre a un campo `type="password"` simple en lugar de la superficie de puntos de lienzo de Vue), así que un `prompt` de `"password"` queda oculto pero no en matriz de puntos. La vía de error misma: `MessageBoxPromptSpec::validate` es un `Rc<dyn Fn(String) -> Option<String>>`, que corre antes de que la confirmación se liquide, y cualquier cadena devuelta se guarda en el registro y se pinta bajo el campo; una pulsación la limpia. Enter confirma en ambos lados, pero Vue además omite una tecla que llega a mitad de composición (`isComposing`) mientras el `KeyboardEvent` de esta pila no lleva tal marca (la misma nota acompaña a la propia guarda de Enter de `Input`), así que un Enter que confirma una lista de candidatos de IME también enviaría el cuadro.

`on_resolve` se dispara exactamente una vez por petición: Vue resuelve su promesa en la liquidación, y el espejo llama al manejador en el mismo punto, una vez por `request_id`. Una segunda liquidación para el mismo id es un no-op.

```hikari rust
rsx! {
    MessageBox {
        kind: MessageBoxKind::Alert,
        tone: MessageBoxTone::Success,
        title: Some("Invitation sent".to_string()),
        message: "Ana will receive the invite in a moment.".to_string(),
        confirm_text: Some("OK".to_string()),
        request_id: Some("invite-sent".to_string()),
    }
}
```

El cuadro de aviso: un verbo, sin cancelar, el glifo de verificación del tono de éxito. Nada más en pantalla: un aviso no tiene nada que decidir, y por eso su botón de cancelar no existe en lugar de estar oculto con CSS.

## Interacción

`HkMessageBox` se llama desde un manejador y se espera; no hay estado de tiempo de renderizado que gestionar. El ejemplo de abajo es el sitio de llamada realista: una acción destructiva que pregunta primero y solo después hace su trabajo, y, en una segunda llamada, una entrada que vuelve a preguntar mientras el validador se queja. El lado de Rust de esta tarjeta es la forma declarativa de arriba; una instantánea no tiene manejador que ejecutar.

```hikari tsx
import { HkMessageBox } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const log = ref("Nothing asked yet.");
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

async function removeAll() {
  const ok = await HkMessageBox.confirm({
    title: "Delete every draft",
    message: "Four drafts will be removed. This cannot be undone.",
    tone: "danger",
    confirmText: "Delete all",
    cancelText: "Keep them",
  });
  log.value = ok ? "Deleted four drafts." : "Kept the drafts.";
}

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { void removeAll(); }}>Delete all drafts</button>
    <span>{log.value}</span>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |
| `message` | `String` | — | ✓ |
| `tone` | `String as PropType<NonNullable<HkMessageBoxOptions["tone"]>>` | `"info"` | — |
| `confirmText` | `String` | `undefined` | — |
| `cancelText` | `String` | `undefined` | — |
| `hideCancel` | `Boolean` | `false` | — |
| `prompt` | `Object as PropType<HkMessageBoxPrompt>` | `undefined` | — |
| `resolve` | `Function as PropType<Resolve>` | — | ✓ |
| `kind` | <code>String as PropType&lt;"alert" &#124; "confirm" &#124; "prompt"&gt;</code> | — | ✓ |
| `onSettled` | `Function as PropType<() => void>` | — | ✓ |

### Rust

**Propiedades** — `MessageBox`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | — |
| `message` | `String` | `""` | Body text. |
| `tone` | `MessageBoxTone` | `MessageBoxTone::Info` | — |
| `confirm_text` | `Option<String>` | `None` | — |
| `cancel_text` | `Option<String>` | `None` | — |
| `hide_cancel` | `bool` | `false` | Hide the cancel button (pure notice; vue default false). |
| `prompt` | `Option<MessageBoxPromptSpec>` | `None` | Present for prompt boxes (exactly one field). |
| `kind` | `MessageBoxKind` | `MessageBoxKind::Alert` | — |
| `instance_key` | `String` | `"message-box".to_string()` | Registry key for the box's transient state (two boxes on one page must pass different keys; the default suits the usual singleton). |
| `request_id` | `Option<String>` | `None` | Request identity: when it changes, the box resets (open + field value + error). |
| `on_resolve` | `Option<EventHandler<MessageBoxOutcome>>` | `None` | Fires once when the box settles. |

<!-- api:end -->

## Accesibilidad

- El cuadro es un `role="dialog"` con `aria-modal="true"`, nombrado por su título (`title`, o si no la reserva localizada por tipo: «Notice», «Please confirm», «Input»). Escape, el telón y la ✕ cuentan todos como cancelar, y el cuadro nunca se queda a medio abrir tras un descarte.
- El mensaje es texto plano —nunca se interpreta como HTML— y es el único contenido de cuerpo que el cuadro acepta. Cuando `tone="danger"` el bloque de texto lleva `role="alert"`, así que un lector de pantalla anuncia un mensaje urgente cuando aparece.
- El glifo de tono es `aria-hidden`: la urgencia está en las palabras y en la voz del botón de confirmar, no en un color que un lector de pantalla no puede nombrar.
- El foco aterriza en el primer control dentro del marco (el botón de confirmar) y vuelve al abridor al cerrar: esa es la trampa de [Modal](./modal.md). En el lado de Rust no hay trampa; el host coloca y restaura el foco.
- El error de la entrada se anuncia por el hueco de error propio del input, y el campo conserva su etiqueta; el botón de confirmar del cuadro sigue siendo enfocable para que un usuario de teclado pueda reintentar sin moverse.
- `confirmText` / `cancelText` son cadenas que aporta quien llama, así que un comando que deba describirse con precisión («Delete 3 rules», no «OK») puede decirlo. Manténgalos como verbos, no como sustantivos.

## Componentes relacionados

- [ConfirmDialog](./confirm-dialog.md) — la misma decisión binaria como componente, para páginas que ya renderizan sus diálogos.
- [Modal](./modal.md) — el marco detrás del cuadro, y el host correcto en cuanto un formulario crece más allá de un campo.
- [ProgressDialog](./progress-dialog.md) — el equivalente de larga duración, para trabajo que sobrevive a una sola respuesta.
- [Toast](./toast.md) — el aviso no bloqueante, para todo lo que el usuario no tiene que reconocer.
