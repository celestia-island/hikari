---
title: Modal de captcha
icon: shield-check
component:
  layer: layer3
  group: auth-identity
  order: 60
  vue: HkCaptchaModal
  rust: CaptchaModal
---

# CaptchaModal Modal de captcha

`HkCaptchaModal` es el host modal para [CaptchaWidget](./captcha-widget.md): un marco de [Modal](./modal.md) que se abre a demanda (normalmente al enviar), renderiza el widget del proveedor con una línea de instrucción, reenvía el token de verificación, y se cierra solo cuando el proveedor informa de un error, para que quien llama pueda mostrar su propio mensaje.

`CaptchaModal` es el espejo de Rust: el mismo marco y la misma instrucción, con el reto aportado por el host.

- Use el modal cuando la comprobación deba interrumpir un flujo en un solo momento (un envío, un «continuar» en un formulario ya rellenado) en lugar de ocupar sitio en el formulario.
- Use el widget en línea cuando el captcha forme parte de la disposición propia del formulario y el visitante deba verlo pronto.
- El ancho predeterminado es `30rem`, un paso más estrecho que el `32rem` predeterminado del marco, para que el reto se siente en una tarjeta más ajustada.

## Importación

```tsx
import { HkCaptchaModal } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CaptchaModal, CaptchaChallenge, CaptchaProvider, CaptchaState
use hikari_components::prelude::*; // CaptchaModalProps, rsx!, VNode
```

`CaptchaModal` es una función simple, `CaptchaModal(CaptchaModalProps { … })`; dentro de `rsx!` la forma de elemento es `CaptchaModal { … }`. El marco que dibuja es el `feedback::Modal` ya espejado, así que su marcado y el marcado del marco de Vue comparten las clases `hk-modal*`.

## Apertura, cierre y la instrucción

`modelValue` (Vue) / `open` (Rust) es el único estado, y es controlado: el modal nunca se abre solo. Vue renderiza el widget interno solo mientras `modelValue` es verdadero; el marco de Rust devuelve un vnode vacío del todo cuando `open` es falso. Un cierre se pide de una manera —la ✕, una pulsación en la superposición o Escape— y el componente se detiene ahí.

Vue reemite esa petición como `update:modelValue(false)` y **se cierra él mismo** cuando el widget informa de un error, así que un reto fallido no deja un modal con un widget muerto en pantalla. `[D]` La forma de Rust informa de toda petición de cierre por `on_open_change(false)` y nunca se cierra sola: sin proveedor dentro del widget no hay canal de error al que reaccionar, así que el host decide cuándo falló un intento y cierra el marco él mismo.

La línea de instrucción es texto fijo —«Complete the verification below to continue»— y no es una prop. El título es una prop, pero un título sin definir no es la cadena vacía: recurre a «Security check», y la búsqueda de Vue es de nulidad, así que un título explícitamente vacío se queda vacío.

```hikari tsx
import { HkCaptchaModal } from "@celestia-island/hikari";

export default () => (
  <HkCaptchaModal
    modelValue
    siteKey=""
    title="Security check"
    onUpdate:modelValue={() => {}}
  />
);
```

```hikari rust
rsx! {
    CaptchaModal {
        open: true,
        site_key: String::new(),
    }
}
```

Con una clave de sitio vacía ambas tarjetas pintan el aviso de marcador de posición del widget dentro del marco: el modal es el marco, el widget es lo que el marco aloja, y el modo de sin configuración propio del widget se muestra tal cual. La instantánea corta y de aspecto equivocado en la tarjeta de Rust es un **defecto del espejo, no el contrato**: un `connect(props, (…).map(…))` dentro del bloque `Modal` descarta la función de reenvío de las props y la sustituye por su valor de retorno, así que el slot del hijo llega como un `Option<Void>` y se renderiza como el texto `undefined` donde debería estar el contenido del marco.

## Qué reenvía el marco

Vue reenvía cuatro props al widget —`siteKey`, `provider`, `scriptUrl` y `attempt`— y reemite su evento `verify` tal cual. No hay reenvío de `disabled`: el modal no tiene forma de deshabilitar el widget, así que un despliegue sin clave pasa por el modo de marcador de posición.

La forma de Rust reenvía en cambio el vocabulario de reto del lado del host: `challenges`, `attempt`, `state` y `challenge_content` llegan todos al widget, y `site_key` / `provider` viajan como datos. `[D]` `scriptUrl` no forma parte de la superficie de Rust, y `verify` / `error` no son eventos aquí: la vía de respuesta es del host.

`[D]` La forma de Rust añade un **slot de hijos** que Vue no tiene: contenido renderizado dentro de `.s-captcha-modal` tras la instrucción y el widget. Es donde van el campo de respuesta y el botón de enviar, porque la interfaz de respuesta de Vue vive dentro del iframe del proveedor y no necesita canal. El marco además publica el estado visual del widget como `data-state` en `.s-captcha-modal`, cosa que Vue no hace.

```hikari tsx
import { HkCaptchaModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const attempt = ref(0);
const last = ref("no token yet");

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button type="button" onClick={() => { attempt.value += 1; last.value = `attempt ${attempt.value}`; }}>
      Force a fresh challenge
    </button>
    <span>{last.value}</span>
    <HkCaptchaModal
      modelValue={open.value}
      siteKey=""
      attempt={attempt.value}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onVerify={(token: string) => { last.value = `token ${token}`; }}
      onError={(message: string) => { last.value = `error ${message}`; }}
    />
  </div>
);
```

```hikari rust
let close = use_signal(|| true);
rsx! {
    CaptchaModal {
        open: true,
        site_key: "host-issued".to_string(),
        challenges: vec![CaptchaChallenge::new("H7Q2", 21)],
        attempt: 0,
        state: CaptchaState::Idle,
        width: "30rem".to_string(),
        on_open_change: Some(event_handler(move |_value: bool| close.set(false))),
    }
}
```

## Ancho, título y el marco de debajo

`width` toma los preajustes propios del marco (`xs` 20rem, `sm` 32rem, `md` 40rem, `lg` 56rem, `xl` 72rem) o cualquier valor de `max-width` CSS; el predeterminado es `30rem`, y por eso una tarjeta de captcha es un poco más estrecha que un modal ordinario. El marco limita el valor a `min(<valor>, calc(100% - 2 * var(--viewport-gutter, 16px)))`, y en teléfonos se acopla como hoja inferior.

`[D]` Todo lo que el marco deja al host en Rust lo hereda el modal: sin `<Teleport>`, así que la superficie se renderiza en su sitio con `position: fixed` y no debe estar dentro de un ancestro transformado o con `contain`; sin banda de z más allá del contexto de apilamiento del host; sin trampa de foco; sin transición de salida, así que no hay `afterLeave`.

```hikari tsx
import { HkCaptchaModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(false);
const trail: string[] = [];

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button type="button" onClick={() => { open.value = true; }}>Verify to continue</button>
    <HkCaptchaModal
      modelValue={open.value}
      siteKey=""
      title="One more check"
      width="sm"
      onUpdate:modelValue={(value: boolean) => { open.value = value; trail.push(String(value)); }}
      onError={(message: string) => { trail.push(message); }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        CaptchaModal {
            open: true,
            title: Some("One more check".to_string()),
            site_key: String::new(),
            width: "sm".to_string(),
        }
        CaptchaModal { open: false, site_key: String::new() }
    }
}
```

La segunda instancia de Rust está cerrada y por lo tanto no pinta nada en absoluto: ese es el brazo de vnode vacío del marco, no un hueco estilizado. Nada de la tarjeta de arriba es cerrable en una instantánea: una instantánea nunca ejecuta un manejador, así que la ✕ y la superposición pintan la vía de petición que un host vivo responde.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `siteKey` | `String` | — | ✓ |
| `provider` | `String as PropType<HkCaptchaProvider>` | `"turnstile"` | — |
| `scriptUrl` | `String` | `undefined` | — |
| `attempt` | `Number` | `0` | — |
| `title` | `String` | `undefined` | — |
| `width` | `String as PropType<ModalWidth>` | `"30rem"` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `boolean` |
| `verify` | `string` |
| `error` | `string` |

### Rust

**Propiedades** — `CaptchaModal`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `title` | `Option<String>` | `None` | Header title; unset falls back to the catalog's "Security check" (Vue: `title ?? t(...)`). |
| `width` | `String` | `"30rem".to_string()` | Named preset (`xs`…`xl`) or any CSS max-width (Vue's `HkCaptchaModal` default is `30rem`). |
| `site_key` | `String` | `""` | Forwarded to the widget (Vue: `siteKey`). |
| `provider` | `CaptchaProvider` | `CaptchaProvider::Turnstile` | Forwarded to the widget (Vue: `provider`). |
| `attempt` | `u32` | `0` | Forwarded to the widget: bumping it rotates the challenge (&#91;D3&#93; of the widget mirror). |
| `challenges` | `Vec<CaptchaChallenge>` | `[]` | Forwarded to the widget: the host's challenge list. |
| `state` | `CaptchaState` | `CaptchaState::Idle` | Forwarded to the widget: the controlled visual state. |
| `challenge_content` | `Option<Element>` | `None` | Forwarded to the widget: a host-painted challenge that wins over `challenges`. |
| `children` | `Element` | `(empty)` | Host content rendered inside `.s-captcha-modal` after the widget (&#91;D4&#93;): the answer field / submit button the provider iframe used to own. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the requested open state (Vue: `update:modelValue`); the modal only ever requests `false` (✕, overlay click or Esc), and the host owns `open`. |

<!-- api:end -->

## Accesibilidad

- El marco es `role="dialog"` con `aria-modal="true"` y toma su nombre accesible del título. Un modal de captcha con un título vacío y sin reserva quedaría sin nombre; la reserva de nulidad a «Security check» es lo que evita que eso ocurra por accidente.
- Vue corre la trampa de foco del modal: Tab se queda dentro del marco, el foco entra al abrir y vuelve al abridor al cerrar. El marco de Rust incluye los atributos ARIA y `tabindex="-1"` pero ni trampa ni gestión de foco, así que un host de Rust coloca y restaura el foco él mismo.
- Escape llega al marco solo mientras `closable` (el valor predeterminado) es verdadero. En Vue la tecla se lee en la raíz y cede a un control anidado que ya haya llamado a `preventDefault`; en Rust, sin trampa, solo se ve mientras el foco está dentro del diálogo.
- Como los proveedores renderizan dentro de su propio iframe, la vía de teclado interna del reto pertenece a Cloudflare o a Google. Ni el modal ni el widget añaden un referente o una etiqueta alrededor.
- El autocierre por error es silencioso: nada anuncia que el modal se fue. Un host que necesite un mensaje de fallo audible renderiza su propia región viva tras el cierre.
- El slot de hijos de Rust es donde vive el campo de respuesta, y ese campo es la única entrada de captcha alcanzable con teclado en la forma de Rust: dele una `<label>` real, no un marcador de posición.

## Componentes relacionados

- [CaptchaWidget](./captcha-widget.md) — el widget que este modal aloja, y la alternativa en línea.
- [Modal](./modal.md) — el marco de debajo, con su propio ancho, relleno y contrato de descarte.
- [AuthSubmitButton](./auth-submit-button.md) — el control de envío que abre este modal al enviar.
