---
title: OtpInput Campo OTP
icon: asterisk
component:
  layer: layer1
  group: text-inputs
  order: 60
  vue: HkOtpInput
  rust: OtpInput
---

# OtpInput Campo OTP

`HkOtpInput` es el campo de código de una celda por carácter: TOTP, códigos de verificación por SMS y correo, códigos de invitación y códigos de recuperación. Las celdas son una proyección de una única cadena `modelValue`, así que el campo sigue controlado: escribir una tirada la reparte hacia delante entre las celdas, un pegado vierte todo el portapapeles a través de ellas, Retroceso retrocede una celda, y `complete` se dispara una vez en el borde de corto a completo. Recurra a él siempre que un código sea corto, contiguo y se escriba desde otro dispositivo.

- Para una cantidad numérica dentro de un formulario, use [HkNumberInput](./number-input.md).
- Para una cadena arbitraria que el usuario componga, use [HkInput](./input.md).
- Para el número de teléfono que recibe el código, use [HkPhoneInput](./phone-input.md).

## Importación

```tsx
import { HkOtpInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // OtpInput, OtpSize
use hikari_components::prelude::*; // rsx!, VNode
```

La forma en Rust es una función simple, `OtpInput(OtpInputProps { … })`. `length` se fija a `1..=12` en el espejo, exactamente como el `cellCount` de Vue.

## Longitud y agrupación

`length` fija el número de celdas: 6 es el ancho universal de TOTP y SMS, 4 un PIN. `separated` parte una fila par en dos grupos (la forma `123 456`) y se ignora cuando el recuento es impar. `size` —`sm` / `md` / `lg`— es solo clase: la hoja de estilos posee la caja de la celda, el hueco y el techo tipográfico de cada rampa.

```hikari tsx
import { HkOtpInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", justifyItems: "start" };
const code = ref("");

export default () => (
  <div style={column}>
    <HkOtpInput modelValue={code.value} onUpdate:modelValue={(value) => (code.value = value)} length={6} label="Verification code" />
    <HkOtpInput modelValue="123456" length={6} separated label="Grouped" />
    <HkOtpInput modelValue="12" length={4} label="A four-digit PIN" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;justify-items:start",
        OtpInput {
            length: 6,
            label: Some("Verification code".to_string()),
            id: Some("otp-main".to_string()),
        }
        OtpInput {
            model_value: "123456".to_string(),
            length: 6,
            separated: true,
            label: Some("Grouped".to_string()),
        }
        OtpInput {
            model_value: "12".to_string(),
            length: 4,
            label: Some("A four-digit PIN".to_string()),
        }
    }
}
```

## Alfabeto

Solo dígitos por defecto; `alphanumeric` amplía el conjunto aceptado a `[0-9A-Za-z]` para códigos de invitación y recuperación. El alfabeto se aplica dos veces —filtrando a la entrada y con un teclado numérico en dispositivos táctiles mediante `inputmode`—, así que un pegado solo de letras en una fila solo de dígitos se descarta en lugar de pintarse en una celda.

```hikari tsx
import { HkOtpInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkOtpInput modelValue="482913" length={6} label="SMS code" hint="Six digits." />
    <HkOtpInput modelValue="K7QF2M" length={6} alphanumeric label="Invite code" hint="Letters and digits." />
    <HkOtpInput modelValue="" length={8} alphanumeric label="Recovery code" size="lg" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;justify-items:start",
        OtpInput {
            model_value: "482913".to_string(),
            length: 6,
            label: Some("SMS code".to_string()),
            hint: Some("Six digits.".to_string()),
        }
        OtpInput {
            model_value: "K7QF2M".to_string(),
            length: 6,
            alphanumeric: true,
            label: Some("Invite code".to_string()),
            hint: Some("Letters and digits.".to_string()),
        }
        OtpInput {
            model_value: String::new(),
            length: 8,
            alphanumeric: true,
            label: Some("Recovery code".to_string()),
            size: OtpSize::Lg,
        }
    }
}
```

## Estados y mensajes

`error` pinta la fila y las celdas en el canal de error e imprime la línea de mensaje; `hint` es la línea discreta que se muestra mientras no hay error. `disabled` y `readonly` alcanzan a todas las celdas, y las celdas deshabilitadas publican además `aria-disabled`. El borde de corto a completo es donde un host envía o verifica: `complete` se dispara ahí una vez, y `autoSubmit` lo convierte en una señal de envío.

```hikari tsx
import { HkOtpInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", justifyItems: "start" };
const state = ref("Waiting for the code");

export default () => (
  <div style={column}>
    <HkOtpInput modelValue="" length={6} label="Verification code" hint="Six digits, sent by SMS." />
    <HkOtpInput modelValue="000000" length={6} label="Verification code" error="That code has expired." />
    <HkOtpInput modelValue="123456" length={6} label="Read-only" readonly disabled />
    <span>{state.value}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;justify-items:start",
        OtpInput {
            length: 6,
            label: Some("Verification code".to_string()),
            hint: Some("Six digits, sent by SMS.".to_string()),
        }
        OtpInput {
            model_value: "000000".to_string(),
            length: 6,
            label: Some("Verification code".to_string()),
            error: Some("That code has expired.".to_string()),
        }
        OtpInput {
            model_value: "123456".to_string(),
            length: 6,
            label: Some("Read-only".to_string()),
            readonly: true,
            disabled: true,
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `length` | `Number` | `6` | — |
| `error` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `size` | <code>String as () =&gt; "sm" &#124; "md" &#124; "lg"</code> | `"md"` | — |
| `disabled` | `Boolean` | `false` | — |
| `readonly` | `Boolean` | `false` | — |
| `alphanumeric` | `Boolean` | `false` | — |
| `separated` | `Boolean` | `false` | — |
| `autofocus` | `Boolean` | `false` | — |
| `id` | `String` | `undefined` | — |
| `submitOnEnter` | `Function as PropType<() => void>` | `undefined` | — |
| `autoSubmit` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `cellAriaLabel` | `Function as PropType<(index: number) => string>` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `string` |
| `complete` | `string` |
| `focus` | `FocusEvent` |
| `blur` | `FocusEvent` |
| `keydown` | `KeyboardEvent` |

### Rust

**Propiedades** — `OtpInput`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | The composed code, at most `length` characters (Vue: `modelValue`). |
| `length` | `i32` | `6` | Cell count; clamped to `1..=12` like Vue's `cellCount`. |
| `error` | `Option<String>` | `None` | Error ink + message line; also marks every cell `aria-invalid`. |
| `hint` | `Option<String>` | `None` | Quiet message under the row, shown only while `error` is unset. |
| `label` | `Option<String>` | `None` | Visible caption above the row. |
| `size` | `OtpSize` | `OtpSize::Md` | — |
| `disabled` | `bool` | `false` | — |
| `readonly` | `bool` | `false` | — |
| `alphanumeric` | `bool` | `false` | Accept `[0-9A-Za-z]` instead of digits only (invite / recovery codes). |
| `separated` | `bool` | `false` | Split an even row into two groups (the "123 456" SMS shape). |
| `id` | `Option<String>` | `None` | First cell's id (Vue: `id`); cell &#42;n&#42; gets `{id}-{n}`. |
| `submit_on_enter` | `Option<EventHandler<()>>` | `None` | Submit intent: Enter in any cell, and `auto_submit` on the fill edge. |
| `auto_submit` | `bool` | `false` | Fire `submit_on_enter` the moment the row fills (Vue: `autoSubmit`). |
| `aria_label` | `Option<String>` | `None` | Accessible name for the row (Vue: `ariaLabel`, falls back to `label`). |
| `cell_aria_label` | `Option<Callback<usize, String>>` | `None` | Per-cell accessible name (Vue: `cellAriaLabel`, called with the 1-based position). |
| `on_cursor_change` | `Option<EventHandler<usize>>` | `None` | The caret index Vue would have moved to (see the header delta) — auto-advance after a keystroke/paste, the step-back target after Backspace, the landing cell after ←/→/Home/End. |
| `on_input` | `Option<EventHandler<String>>` | `None` | Vue: `update:modelValue`, emitted with the sanitized code. |
| `on_complete` | `Option<EventHandler<String>>` | `None` | Vue: `complete`, fired on the short → full edge only. |
| `on_focus` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `focus` emit (per cell). |
| `on_blur` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `blur` emit (per cell). |
| `on_keydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Vue: the `keydown` emit, forwarded after the field's own handling. |
| `class` | `String` | `""` | Host classes, appended to the row (Vue merges `$attrs.class` there). |
| `style` | `String` | `""` | Host style, applied to the row (Vue merges `$attrs.style` there). |

<!-- api:end -->

## Accesibilidad

- La fila es un `role="group"` nombrado por `aria-label`, recurriendo a `label`; su descripción opcional apunta al id de la línea de pista (`{id}-hint`). La leyenda visible es un `<label>` cuyo `for` apunta al id de la primera celda, y cada celda posterior recibe `{id}-{index}`.
- Cada celda lleva su propio nombre, `Digit {n}` por defecto o lo que devuelva `cellAriaLabel` para la posición basada en 1, así que un lector de pantalla oye «Digit 2 of 6» en lugar de ocho inputs anónimos. Pase `ariaLabel` cuando la fila necesite un nombre que la leyenda no pueda dar.
- `error` fija `aria-invalid` en cada celda y renderiza el mensaje en un párrafo `role="alert"`, así que un fallo de verificación se anuncia sin volver a enfocar a mano.
- Teclado: los caracteres escritos avanzan el caret, Retroceso limpia la celda actual o retrocede a la anterior, Suprimir limpia solo la celda actual, y las teclas de flecha, Inicio y Fin recorren la fila (Inicio/Fin saltan a los extremos). Cada celda es su propia parada de tabulación.
- En el navegador la fila opta por el autorrelleno de código de un solo uso —la primera celda lleva `autocomplete="one-time-code"`— y desactiva autocapitalizado, autocorrección y corrección ortográfica para que un código nunca se «corrija».
- El espejo de Rust no puede mover el foco, así que informa del índice que Vue habría enfocado mediante `on_cursor_change`; el host realiza el movimiento. Enter envía donde lo haría el `submitOnEnter` de Vue, y `autoSubmit` lo dispara en el borde de corto a completo.

## Componentes relacionados

- [HkPhoneInput](./phone-input.md) — el número al que se envía el código.
- [HkInput](./input.md) — cualquier entrada de texto libre o secreta.
- [HkNumberInput](./number-input.md) — una cantidad numérica con pasos.
- [HkSearchInput](./search-input.md) — el campo de búsqueda desnudo.
