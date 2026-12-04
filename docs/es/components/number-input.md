---
title: NumberInput Campo numérico
icon: hash
component:
  layer: layer1
  group: text-inputs
  order: 40
  vue: HkNumberInput
  rust: NumberInput
---

# NumberInput Campo numérico

`HkNumberInput` es el campo numérico en caja: un elemento nativo `type="number"` con afijos de prefijo y sufijo dentro del campo, acotado por `min` / `max` y protegido por la columna compartida `HkNumberSteppers` a la derecha. Los valores se fijan a los límites declarados y nunca se ajustan a la cuadrícula del paso. Recurra a él para cantidades, recuentos, precios en unidades enteras: cualquier cosa que un usuario mueva de uno en uno.

- Para una entrada de texto libre que casualmente parezca numérica, use [HkInput](./input.md).
- Para un selector tipo deslizador con un rango visible, use la familia de deslizadores en su lugar.
- Para un campo monetario con máscara de moneda, envuelva [HkInput](./input.md) con un sufijo y su propio analizador.

## Importación

```tsx
import { HkNumberInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // NumberInput, NumberInputSize, NumberStepperDirection
use hikari_components::prelude::*; // rsx!, VNode
```

La forma en Rust es una función simple, `NumberInput(NumberInputProps { … })`. Una diferencia de nombres: Vue llama al valor `modelValue` (una prop obligatoria), el espejo de Rust lo llama `value: f64` y lo deja por defecto en `0.0` para que la estructura de props siga siendo construible con `Default`.

## Límites y paso

`min` y `max` fijan todas las vías —la escritura, la columna ± y las teclas de flecha nativas— y cada uno condiciona además su extremo de la columna: en `max` el botón de subir se atenúa, en `min` el de bajar lo hace. `step` es tanto la cantidad que mueve cada pulsación como el atributo nativo `step`.

```hikari tsx
import { HkNumberInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "280px" };
const seats = ref(25);

export default () => (
  <div style={column}>
    <HkNumberInput
      modelValue={seats.value}
      onUpdate:modelValue={(value) => (seats.value = value)}
      min={0}
      max={100}
      step={1}
      label="Seats"
    />
    <span>Seats booked: {seats.value}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:280px",
        NumberInput {
            value: 25.0,
            min: Some(0.0),
            max: Some(100.0),
            step: 1.0,
            label: Some("Seats".to_string()),
            id: Some("seats".to_string()),
        }
    }
}
```

## Afijos y tamaños

`prefix` y `suffix` renderizan texto dentro del campo, centrado con flex a cada lado del input; en Vue los slots `#prefix` / `#suffix` ganan sobre las props de texto. `size` —`sm` / `md` / `lg`— se comparte con la columna de pasos para que el campo y sus botones sigan siendo un solo bloque.

El espejo de Rust toma los mismos dos afijos como props de texto más las props de slot `prefix_slot` / `suffix_slot`, que ganan en el mismo orden.

```hikari tsx
import { HkNumberInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "280px" };

export default () => (
  <div style={column}>
    <HkNumberInput modelValue={12} min={0} label="Quantity" suffix="pcs" />
    <HkNumberInput modelValue={128} min={0} max={999} step={10} label="Weight" suffix="kg" size="sm" />
    <HkNumberInput modelValue={480} min={0} step={4} label="Price" prefix="¥" size="lg" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:280px",
        NumberInput {
            value: 12.0,
            min: Some(0.0),
            label: Some("Quantity".to_string()),
            suffix: Some("pcs".to_string()),
        }
        NumberInput {
            value: 128.0,
            min: Some(0.0),
            max: Some(999.0),
            step: 10.0,
            label: Some("Weight".to_string()),
            suffix: Some("kg".to_string()),
            size: NumberInputSize::Small,
        }
        NumberInput {
            value: 480.0,
            min: Some(0.0),
            step: 4.0,
            label: Some("Price".to_string()),
            prefix: Some("¥".to_string()),
            size: NumberInputSize::Large,
        }
    }
}
```

## Estados y límites

Un campo deshabilitado atenúa de una vez la caja, los afijos y toda la columna de pasos, así que nada de él se lee como pulsable. Un campo retenido en un límite muestra solo una mitad viva de la columna.

```hikari tsx
import { HkNumberInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "280px" };

export default () => (
  <div style={column}>
    <HkNumberInput modelValue={4} disabled label="Disabled" />
    <HkNumberInput modelValue={10} min={0} max={10} label="At the maximum" />
    <HkNumberInput modelValue={0} min={0} max={10} label="At the minimum" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:280px",
        NumberInput { value: 4.0, disabled: true, label: Some("Disabled".to_string()) }
        NumberInput {
            value: 10.0,
            min: Some(0.0),
            max: Some(10.0),
            label: Some("At the maximum".to_string()),
        }
        NumberInput {
            value: 0.0,
            min: Some(0.0),
            max: Some(10.0),
            label: Some("At the minimum".to_string()),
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
| `modelValue` | `Number` | `0` | — |
| `min` | `Number` | `undefined` | — |
| `max` | `Number` | `undefined` | — |
| `step` | `Number` | `1` | — |
| `disabled` | `Boolean` | `false` | — |
| `placeholder` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `id` | `String` | `undefined` | — |
| `prefix` | `String` | `undefined` | — |
| `suffix` | `String` | `undefined` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `number` |

### Rust

**Propiedades** — `NumberInput`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | Controlled value (Vue: `modelValue`, default 0). |
| `min` | `Option<f64>` | `None` | Lower bound; also the decrement dead end (Vue default `undefined`). |
| `max` | `Option<f64>` | `None` | Upper bound; also the increment dead end (Vue default `undefined`). |
| `step` | `f64` | `1.0` | Step size used by the ± column and the native `step` attribute. |
| `disabled` | `bool` | `false` | — |
| `placeholder` | `Option<String>` | `None` | Native placeholder; `None` renders no attribute. |
| `label` | `Option<String>` | `None` | Caption above the box (Vue: `label`); empty means "no caption". |
| `prefix` | `Option<String>` | `None` | In-field affix text before the input (Vue: `prefix`). |
| `suffix` | `Option<String>` | `None` | In-field affix text after the input (Vue: `suffix`). |
| `prefix_slot` | `Option<Element>` | `None` | Vue: the `#prefix` slot — wins over `NumberInputProps::prefix`. |
| `suffix_slot` | `Option<Element>` | `None` | Vue: the `#suffix` slot — wins over `NumberInputProps::suffix`. |
| `size` | `NumberInputSize` | `NumberInputSize::Medium` | Size step (`hk-number-input-{size}`), shared with the step column. |
| `id` | `Option<String>` | `None` | Element id; when present, the caption's `for` points at the field and the field carries the id (delta &#91;D&#93; — Vue leaves the caption unbound). |
| `class` | `String` | `""` | Host class appended last (Vue attribute fallthrough). |
| `style` | `String` | `""` | Host style attribute (Vue attribute fallthrough). |
| `oninput` | `Option<EventHandler<f64>>` | `None` | Vue's `update:modelValue` — live, per keystroke and per step. |
| `onchange` | `Option<EventHandler<f64>>` | `None` | Commit channel (delta &#91;D&#93;): the field's native `change` (blur / Enter) and every step click, with the same clamped value as `oninput`. |

<!-- api:end -->

## Accesibilidad

- El campo es un `<input type="number">` nativo: la tecnología de asistencia lo anuncia como botón de incremento, las teclas de flecha lo mueven de forma nativa y la hoja de estilos oculta los botones de incremento nativos. Una carga vacía se lee como `0`, igual que el `Number("")` de JavaScript.
- La leyenda está vinculada: Vue genera el id del campo con `useId()` cuando se omite `id`, y el espejo de Rust emite `for={id}` y el `id` propio del campo cuando el host pasa uno. Pase `label` en lugar de un texto hermano suelto para mantener el nombre asociado.
- Los dos botones de paso son botones reales que posee `HkNumberSteppers`, y se renderizan atenuados en un tope en lugar de desaparecer: un límite es visible antes de alcanzarse.
- En Rust el espejo divide el emit único de Vue: `oninput` se dispara por cada valor aceptado, `onchange` solo en una confirmación (desenfoque, Enter o una pulsación de paso), ambos transportando el mismo valor fijado.

## Componentes relacionados

- [HkInput](./input.md) — el campo de texto general, con una variante numérica que descarta la columna de pasos.
- [HkSearchInput](./search-input.md) — el campo de búsqueda desnudo.
- [HkPhoneInput](./phone-input.md) — el campo de teléfono con un chip de prefijo.
- [HkOtpInput](./otp-input.md) — el campo de código de un solo uso.
