---
title: PhoneInput Campo de teléfono
icon: phone
component:
  layer: layer1
  group: text-inputs
  order: 50
  vue: HkPhoneInput
  rust: PhoneInput
---

# PhoneInput Campo de teléfono

`HkPhoneInput` es el campo de número de teléfono con un chip de prefijo telefónico de país en su borde izquierdo. El chip abre una lista de países consultable, el número mismo es solo la parte nacional, y el campo sanea lo que acepta: los dígitos, espacios y guiones sobreviven, todo lo demás (un `+86` pegado, paréntesis, letras sueltas) se descarta. Al perder el foco el campo emite la forma E.164 compuesta.

- Para una dirección, un identificador o cualquier otro texto libre, use [HkInput](./input.md).
- Para un código de verificación de seis dígitos enviado a un teléfono, use [HkOtpInput](./otp-input.md).
- Si el país lo fija el despliegue, un `HkInput` con prefijo `+86` basta.

## Importación

```tsx
import { HkPhoneInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PhoneInput, DialCodeEntry, DIAL_CODES
use hikari_components::prelude::*; // rsx!, VNode
```

La forma en Rust es una función simple, `PhoneInput(PhoneInputProps { … })`. Su catálogo de países es `DIAL_CODES` salvo que `countries` lo reemplace, y la etiqueta de su chip es `dial_code`.

## Filas de formulario

`modelValue` es solo el número nacional, nunca el prefijo telefónico, así que un valor guardado sigue siendo válido cuando cambia el país. `dialCode` acepta cualquier forma (`"+86"`, `"86"`, `"0086"`) y solo se canoniza para la comparación, así que un ida y vuelta con `v-model` conserva la grafía de quien llama. `label`, `hint` y `error` vienen directamente de [HkInput](./input.md), cuya cáscara anida este campo.

```hikari tsx
import { HkPhoneInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const national = ref("");

export default () => (
  <div style={column}>
    <HkPhoneInput
      modelValue={national.value}
      onUpdate:modelValue={(value) => (national.value = value)}
      dialCode="+86"
      placeholder="138 1234 5678"
      label="Mobile number"
      hint="A code arrives by SMS."
      required
    />
    <HkPhoneInput
      modelValue=""
      dialCode="+852"
      label="Mobile number"
      error="That number is not reachable."
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        PhoneInput {
            model_value: String::new(),
            dial_code: "+86".to_string(),
            placeholder: Some("138 1234 5678".to_string()),
            label: Some("Mobile number".to_string()),
            hint: Some("A code arrives by SMS.".to_string()),
            required: true,
        }
        PhoneInput {
            model_value: String::new(),
            dial_code: "+852".to_string(),
            label: Some("Mobile number".to_string()),
            error: Some("That number is not reachable.".to_string()),
        }
    }
}
```

## Tamaños, solo lectura y deshabilitado

`size` viaja en el campo anidado: `sm` / `md` / `lg`. `disabled` y `readonly` alcanzan tanto al campo como al chip: un receptor de solo lectura muestra un número que debe copiarse tal cual, y su país tampoco puede cambiarse.

```hikari tsx
import { HkPhoneInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkPhoneInput modelValue="" dialCode="+1" size="sm" placeholder="Small" />
    <HkPhoneInput modelValue="138 1234 5678" dialCode="+86" readonly label="Read-only" hint="Copied from the order." />
    <HkPhoneInput modelValue="138 1234 5678" dialCode="+86" disabled label="Disabled" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        PhoneInput {
            dial_code: "+1".to_string(),
            size: InputSize::Small,
            placeholder: Some("Small".to_string()),
        }
        PhoneInput {
            model_value: "138 1234 5678".to_string(),
            dial_code: "+86".to_string(),
            readonly: true,
            label: Some("Read-only".to_string()),
            hint: Some("Copied from the order.".to_string()),
        }
        PhoneInput {
            model_value: "138 1234 5678".to_string(),
            dial_code: "+86".to_string(),
            disabled: true,
            label: Some("Disabled".to_string()),
        }
    }
}
```

## El catálogo de países

`countries` acota la lista: un despliegue solo para China continental pasa una única fila, y el catálogo incluido (`DIAL_CODES`, China primero) es el predeterminado. El chip muestra el código canónico `+…` del país resuelto más un caret; elegir una fila emite el prefijo telefónico, emite el cambio compuesto y, en Vue, vuelve a enfocar el campo de número para que elegir y escribir no necesite un segundo toque. El espejo de Rust no puede mover el foco, así que informa de la petición mediante el par controlado `open` / `on_open_change` en su lugar.

```hikari tsx
import { HkPhoneInput, type DialCodeEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const mainland: DialCodeEntry[] = [
  { iso: "cn", dial: "86", en: "China", zh: "中华人民共和国" },
  { iso: "hk", dial: "852", en: "Hong Kong (China)", zh: "中国香港" },
];

export default () => (
  <div style={column}>
    <HkPhoneInput modelValue="" dialCode="+86" countries={mainland} label="Scoped catalog" />
    <HkPhoneInput modelValue="" dialCode="+86" label="The full catalog" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        PhoneInput {
            dial_code: "+86".to_string(),
            countries: Some(vec![
                DialCodeEntry::new("cn", "86", "China", "中华人民共和国"),
                DialCodeEntry::new("hk", "852", "Hong Kong (China)", "中国香港"),
            ]),
            label: Some("Scoped catalog".to_string()),
        }
        PhoneInput {
            dial_code: "+86".to_string(),
            label: Some("The full catalog".to_string()),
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
| `dialCode` | `String` | `"+86"` | — |
| `countries` | `Array as PropType<readonly DialCodeEntry[]>` | `() => DIAL_CODES` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `Boolean` | `false` | — |
| `readonly` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `label` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `required` | `Boolean` | `false` | — |
| `name` | `String` | `undefined` | — |
| `submitOnEnter` | `Function as PropType<() => void>` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `string` |
| `update:dialCode` | `string` |
| `dialchange` | `string` |
| `change` | `string` |
| `focus` | `FocusEvent` |
| `blur` | `FocusEvent` |

### Rust

**Propiedades** — `PhoneInput`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | The national number only — never the dial code (Vue: `modelValue`). |
| `dial_code` | `String` | `"+86".to_string()` | Dial code in any shape; kept as given, canonicalized only for matching (Vue: `dialCode`, default `"+86"`). |
| `countries` | `Option<Vec<DialCodeEntry>>` | `None` | Country catalog; `None` uses the bundled `DIAL_CODES` (Vue: `countries`, defaulting to the same table). |
| `placeholder` | `Option<String>` | `None` | Native placeholder for the number field. |
| `disabled` | `bool` | `false` | — |
| `readonly` | `bool` | `false` | — |
| `size` | `InputSize` | `InputSize::Medium` | Field size step, carried into the nested `HkInput`. |
| `label` | `Option<String>` | `None` | Caption above the box. |
| `error` | `Option<String>` | `None` | Error ink + message line. |
| `hint` | `Option<String>` | `None` | Secondary message line, shown only when there is no error. |
| `required` | `bool` | `false` | — |
| `name` | `Option<String>` | `None` | Native `name` for the number field. |
| `submit_on_enter` | `Option<EventHandler<()>>` | `None` | Submit intent for Enter inside the number field. |
| `open` | `bool` | `false` | The picker's disclosure state (Vue owns this internally; the mirror is controlled — see the header delta). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the requested disclosure state when the chip is pressed. |
| `on_input` | `Option<EventHandler<String>>` | `None` | Vue's `update:modelValue`: the sanitized national number. |
| `on_dial_change` | `Option<EventHandler<String>>` | `None` | Vue's `update:dialCode` + `dialchange` (same payload, collapsed): the canonical `"+86"` shape. |
| `on_change` | `Option<EventHandler<String>>` | `None` | Vue's `change`: the composed E.164 on blur (`""` when the number is empty) — validate or submit without recomputing `phone_format_e164`. |
| `on_focus` | `Option<EventHandler<FocusEvent>>` | `None` | Vue's `focus` emit. |
| `on_blur` | `Option<EventHandler<FocusEvent>>` | `None` | Vue's `blur` emit. |
| `class` | `String` | `""` | Host classes, appended to the root wrapper. |
| `style` | `String` | `""` | Host style, applied to the root wrapper. |

<!-- api:end -->

## Accesibilidad

- El chip es un `<button type="button">` real que publica `aria-haspopup="listbox"` y `aria-expanded`, y se nombra con el país y el «Choose country code» localizado: el texto visible es solo el código. En el espejo de Rust el panel es un listbox en línea (`role="listbox"` con un `role="option"` por fila, cada uno con `aria-selected`); la forma de Vue abre en su lugar el selector de afijo compartido.
- El campo de número es el [HkInput](./input.md) anidado, así que conserva el vínculo de leyenda, la línea `error` / `hint` y el manejo de Enter de ese campo. En Vue el campo lleva además `inputmode="tel"` (que eleva el teclado de marcación en dispositivos táctiles) y `maxlength="18"`; el espejo de Rust deja ambos al host.
- `readonly` deshabilita el chip además del campo: un número que no puede editarse no debe volver a prefijarse desde otro país.
- La forma E.164 compuesta llega en `change` al perder el foco: valide o envíe a partir de esa carga en lugar de volver a derivarla, y guarde el valor nacional para su almacenamiento.
- Acotar demasiado agresivamente tiene un coste: un campo limitado a China continental rechaza en silencio un número `+1` que un usuario pegue. Mantenga todos los caminos de envío capaces de teléfono.

## Componentes relacionados

- [HkInput](./input.md) — la cáscara de campo que anida este control.
- [HkSearchInput](./search-input.md) — el campo de búsqueda desnudo con un botón de limpiar.
- [HkNumberInput](./number-input.md) — el campo numérico con una columna de pasos.
- [HkOtpInput](./otp-input.md) — el código de un solo uso que entrega el SMS.
