---
title: Tarjeta de verificación MFA
icon: shield-user
component:
  layer: layer3
  group: auth-identity
  order: 602
  vue: HkMfaVerifyCard
  rust: MfaVerifyCard
  parent: login-flow
---

# MfaVerifyCard Tarjeta de verificación MFA

- Móntela sola cuando la superficie posea su propio marco, o pase `bare` cuando ya exista un marco del host; [LoginFlow](./login-flow.md) usa la forma desnuda para que la tarjeta que la rodea nunca se disuelva.
- La tarjeta impulsa los segundos factores que anuncia un backend; el primero es asunto de [SignInCard](./sign-in-card.md), y una lista de destinos de inicio de sesión alternativos es [AuthChannelList](./auth-channel-list.md).
- Distinta de la tarjeta de cuenta: prueba un factor, nunca un nombre y una contraseña, y no guarda ningún conocimiento propio del backend.

## Importación

```tsx
import { HkMfaVerifyCard, type HkMfaFactor } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MfaVerifyCard, MfaProof, MfaStep
use hikari_components::prelude::*; // MfaVerifyCardProps, rsx!, VNode
```

La forma en Rust es una función simple, `MfaVerifyCard(MfaVerifyCardProps { … })`. `factors` es una lista de tipos anunciados; `HkMfaFactor` es la unión `"passkey" | "totp" | "sms" | "password"`, y en el lado de Rust esos mismos huecos son `MfaStep::{Otp, Recovery}`.

## El selector de factor y el campo de prueba

`factors` es la escalera anunciada. Los tipos desconocidos se filtran, y la tarjeta elige su factor inicial en orden de escalera —passkey, después TOTP, después SMS, después contraseña—, así que un factor resistente al phishing siempre va primero cuando existe. Una lista vacía renderiza una tarjeta sin selector en lugar de una tarjeta muerta, y `showFactorPicker={false}` es la decisión correcta cuando el despliegue anuncia exactamente un factor: un selector de una sola opción sobre el campo es decoración.

`passkey` prueba con una cadena vacía (la ceremonia WebAuthn es del host, y se queda del lado del consumidor); `totp` y `sms` son filas de código de seis celdas, y `sms` recibe además la forma separada 3+3 y la acción de reenvío; `password` es un campo de texto, deliberadamente el último: la elección de reserva, nunca el predeterminado resaltado cuando existe algo más fuerte. El envío se bloquea hasta que la prueba recortada alcanza seis caracteres, y la guarda también bloquea mientras `loading` o `disabled`.

```hikari tsx
import { HkMfaVerifyCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "380px" };

export default () => (
  <div style={frame}>
    <HkMfaVerifyCard factors={["passkey", "totp", "sms", "password"]} accountName="ada" />
    <HkMfaVerifyCard factors={["sms"]} accountName="ada" showFactorPicker={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:380px",
        MfaVerifyCard {
            step: MfaStep::Otp,
            account_name: "ada".to_string(),
        }
        MfaVerifyCard {
            step: MfaStep::Otp,
            sms: true,
            account_name: "ada".to_string(),
            code: "123456".to_string(),
        }
    }
}
```

El selector del espejo ofrece sus dos pasos con sus propias etiquetas localizadas (`Verification code` / `Recovery code`), con los glifos `ClockOutline` y `FileEdit` haciendo de `KeyRound` y `FilePenLine` de Vue; el `sms` de la tarjeta de Rust lleva el separador y la fila de reenvío exactamente como el brazo `sms` de Vue. El esqueleto de abajo muestra cómo la tarjeta de Vue deriva su propio copy de cabecera, y por qué el texto del selector de factor forma parte del contrato.

```hikari tsx
import { HkMfaVerifyCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "380px" };

export default () => (
  <div style={frame}>
    <HkMfaVerifyCard
      factors={["totp"]}
      accountName="ada"
      title="One more step"
      subtitle="Open your authenticator app and enter the code"
    />
  </div>
);
```

```hikari rust
rsx! {
    MfaVerifyCard {
        step: MfaStep::Otp,
        account_name: "ada".to_string(),
        title: Some("One more step".to_string()),
        subtitle: Some("Open your authenticator app and enter the code".to_string()),
    }
}
```

Las anulaciones `title` / `subtitle` ganan literalmente al copy derivado, y en el lado de Rust una anulación presente se usa tal cual aunque sea una cadena vacía. La fila de cabecera del espejo es la de `AuthCard`, la misma que renderiza [SignInCard](./sign-in-card.md).

## Errores, reenvío y el flujo de dos pruebas

La tarjeta **no tiene prop de error propia**: en el lado de Vue la única superficie de aviso es `passkeyRetryHint`, una alerta de advertencia bajo la acción de passkey (una ceremonia con alcance fallida que empuja hacia las otras entradas del selector). Un código rechazado lo renderiza el host: escriba el mensaje sobre la tarjeta o en el propio banner del host, y después llame al `clearProof()` que expone la tarjeta para que el siguiente intento empiece con el campo vacío. `resending` cambia la etiqueta de reenvío (solo brazo SMS) por el verbo de ocupado.

Las cuentas de dos pruebas pasan `proven`: el tipo probado lleva la marca de éxito, no puede volver a seleccionarse, y el título y subtítulo derivados de la tarjeta cambian a la redacción de «una verificación más».

```hikari tsx
import { HkMfaVerifyCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "380px" };

export default () => (
  <div style={frame}>
    <HkMfaVerifyCard factors={["totp", "sms"]} accountName="ada" passkeyRetryHint="Your authenticator did not respond — try another method" />
    <HkMfaVerifyCard factors={["totp", "sms"]} proven="totp" accountName="ada" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:380px",
        MfaVerifyCard {
            step: MfaStep::Otp,
            account_name: "ada".to_string(),
            error_code: Some("invalid_code".to_string()),
        }
        MfaVerifyCard {
            step: MfaStep::Otp,
            account_name: "ada".to_string(),
            resending: true,
            resend_remaining: Some(30),
        }
    }
}
```

`[D]` Las dos formas difieren en dónde se renderiza un rechazo. El espejo posee una banda de error: texto del host mediante `error` (que gana) o un código de servidor mediante `error_code`, mapeado con indulgencia —`invalid_code`, `invalid-code` y `INVALID_CODE` nombran todos el mismo fallo— a código inválido, caducado, limitado por tasa, bloqueado, red y un cajón de sastre, así que un rechazo nunca es silencioso. Vue no tiene tal banda; su única alerta es el aviso de passkey de arriba.

`[D]` También difieren en lo que puede decir la segunda tarjeta. Vue fija el factor ya probado con `proven`; el espejo modela la misma idea como una máquina de dos pasos —el código de recuperación *es* la prueba de reserva— así que no tiene prop `proven`, ni redacción de segundo paso, ni marca de éxito. La espera de reenvío la impulsa el host en el lado de Rust: no hay temporizador en un componente sin estado, así que la tarjeta toma `resend_remaining` como número controlado y solo lo formatea (`Resend in 30s`), y el host lo decrementa.

La tarjeta **no guarda** ningún estado interno en el lado de Rust, que es la otra mitad del trato. Vue posee el factor seleccionado y los dos campos de prueba y expone `clearProof()` / `focusPassword()` / `selectedFactor()` por el ref del componente; el espejo toma `step`, `code` y `recovery_code` como props e informa de cada cambio (`on_step_change`, `on_code_change`, `on_recovery_change`), así que limpiar una prueba rechazada es una escritura de prop en lugar de una llamada a ref, y `autofocus` se descarta por falta de operación de foco.

## Un cuerpo desnudo dentro de un marco del host

`bare` renderiza solo el cuerpo de paso superior —selector, banda de error, campo de prueba, envío y volver— sin marco de tarjeta y sin cabecera. [LoginFlow](./login-flow.md) es el consumidor que lo necesita: su movimiento de cuenta → verificación es un intercambio dentro de una tarjeta, así que el copy de cabecera viene del host y el marco se queda quieto. El cuerpo se renderiza como fragmento para que el bloque `.s-auth-form` del host siga poseyendo el ritmo de columnas, y `bare` se lee una vez en el setup: alternarlo remontando.

```hikari tsx
import { HkMfaVerifyCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const shell: CSSProperties = {
  width: "380px",
  padding: "24px",
  borderRadius: "16px",
  border: "1px solid rgba(127,127,127,0.25)",
  display: "grid",
  gap: "16px",
};

export default () => (
  <div style={shell}>
    <h2 style={{ margin: 0, fontSize: "18px" }}>Verify account</h2>
    <HkMfaVerifyCard bare factors={["totp", "password"]} accountName="ada" autofocus />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:380px;padding:24px;border-radius:16px;border:1px solid rgba(127,127,127,0.25);display:grid;gap:16px",
        h2 { style: "margin:0;font-size:18px", "Verify account" }
        MfaVerifyCard {
            step: MfaStep::Otp,
            account_name: "ada".to_string(),
            code: "123456".to_string(),
            on_back: Some(event_handler(move |_unit: ()| {})),
        }
    }
}
```

`[D]` No hay interruptor `bare` en el espejo: siempre compone `AuthCard`, así que la tarjeta de Rust de este par trae su propia cabecera dentro de la caja del host mientras el cuerpo de Vue no. La devolución de llamada de Rust de arriba está adjunta para mostrar la forma del cableado —`on_back` recibe un evento unitario— y la instantánea que produce nunca la ejecuta.

`autofocus` enfoca el factor **en escena** cuando la tarjeta se monta y siempre que cambia la selección: el campo de prueba para los brazos de código y contraseña, la acción de passkey para un brazo sin campo alguno. Existe porque una tarjeta que solo enfocaba sus campos de texto dejaba el cursor en `<body>` para una cuenta solo de passkey, y un host que intercambiaba esta tarjeta por otro cuerpo no tenía entonces dónde entregar el foco.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `factors` | `Array as PropType<readonly string[]>` | `() => []` | — |
| `proven` | `String` | `undefined` | — |
| `accountName` | `String` | `""` | — |
| `title` | `String` | `undefined` | — |
| `subtitle` | `String` | `undefined` | — |
| `logoSrc` | `String` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `resending` | `Boolean` | `false` | — |
| `passkeyRetryHint` | `String` | `undefined` | — |
| `autofocus` | `Boolean` | `false` | — |
| `showFactorPicker` | `Boolean` | `true` | — |
| `bare` | `Boolean` | `false` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `verify` | `HkMfaFactor, string` |
| `resend` | — |
| `back` | — |

### Rust

**Propiedades** — `MfaVerifyCard`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `step` | `MfaStep` | `MfaStep::Otp` | The proof on stage (Vue: the local `selected` ref, controlled here). |
| `code` | `String` | `""` | The OTP code (Vue: `code`). |
| `recovery_code` | `String` | `""` | The recovery code (Vue owns this in `password` for its non-code arm). |
| `account_name` | `String` | `""` | The account being verified — drives the "verifying {name}" subtitle (Vue: `accountName`). |
| `title` | `Option<String>` | `None` | Title override; unset keeps the bundle's verify wording. |
| `subtitle` | `Option<String>` | `None` | Subtitle override; unset keeps the account-aware derivation. |
| `logo` | `Option<Element>` | `None` | Card header logo (Vue: the `logo` slot — see the `logoSrc` delta). |
| `sms` | `bool` | `false` | The SMS arm of the OTP step: the separated 3+3 cell shape, the SMS hint and the resend row (Vue: `selected === "sms"`). |
| `loading` | `bool` | `false` | External in-flight state; disables the actions and the proof field. |
| `disabled` | `bool` | `false` | Extra guard on top of the in-flight checks. |
| `resending` | `bool` | `false` | In-flight state of the resend action (swaps its label for the busy verb, exactly like Vue). |
| `resend_remaining` | `Option<u32>` | `None` | Seconds left on the resend cooldown (the wave's controlled countdown: `Some(0)` / `None` mean "ready", any `> 0` blocks the press). |
| `error` | `Option<String>` | `None` | Host-localized error text; wins over `MfaVerifyCardProps::error_code`. |
| `error_code` | `Option<String>` | `None` | The server's rejection code, mapped through `mfa_error_from_code`. |
| `on_verify` | `Option<EventHandler<MfaProof>>` | `None` | The user asks to prove the active step (Vue: the `verify` emit). |
| `on_step_change` | `Option<EventHandler<MfaStep>>` | `None` | The picker moved to another step (Vue: `update:modelValue`). |
| `on_code_change` | `Option<EventHandler<String>>` | `None` | The OTP code changed (Vue: `update:modelValue` on the OtpInput). |
| `on_recovery_change` | `Option<EventHandler<String>>` | `None` | The recovery code changed. |
| `on_resend` | `Option<EventHandler<()>>` | `None` | SMS resend requested (only wired on the `sms` arm). |
| `on_back` | `Option<EventHandler<()>>` | `None` | Abandon the step-up (Vue: the `back` emit). |

<!-- api:end -->

## Accesibilidad

- El selector es un grupo de iconos en modo deslizador: `role="radiogroup"` con `aria-label` tomado del título de la tarjeta, y cada entrada es un botón `role="radio"` que lleva `aria-checked`, `data-key` y su `aria-label` localizado: el glifo es decoración `aria-hidden`, así que la etiqueta es todo el nombre.
- La fila de código es un `role="group"` llamado «Verification code» cuyas celdas se etiquetan individualmente «Digit 1» … «Digit 6», y la pista bajo la fila se cablea por `aria-describedby`: un lector de pantalla oye la fila, la posición y la instrucción, en ese orden.
- La banda de error es `role="alert"`, así que una prueba rechazada se anuncia sin mover el foco; el glifo de dentro es decorativo.
- `disabled` y el estado en curso llegan al campo de prueba y al envío; el selector sigue vivo mientras carga, en ambas formas, así que un usuario que eligió el factor equivocado puede seguir cambiando.
- `autofocus` existe para la vía de teclado: tras un cambio de paso el cuerpo entrante reclama el cursor (el campo, o la acción de passkey) en lugar de dejarlo en `<body>`.
- El brazo de passkey renderiza la acción sin campo de texto; su nombre accesible viene de la etiqueta localizada del factor, no del glifo.

## Componentes relacionados

- [LoginFlow](./login-flow.md) — el panel del que esta tarjeta es el cuerpo de paso superior; deriva el copy de cabecera y le pasa la escalera.
