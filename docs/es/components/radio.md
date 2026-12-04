---
title: Radio Opción exclusiva
icon: circle-dot
component:
  layer: layer1
  group: choice-controls
  order: 20
  vue: HkRadio
  rust: RadioGroup
---

# Radio Opción exclusiva

`HkRadio` es el grupo de elección única: toma un array `options`, dibuja una fila por opción e informa del valor elegido mediante `update:modelValue`. Solo una fila puede estar seleccionada, y `null` significa que aún no hay ninguna: la forma que un formulario necesita antes de que el usuario haya respondido. El grupo posee las filas, así que no hay una opción suelta que colocar uno mismo.

- Para una elección que no excluye a sus hermanos —cualquier número puede estar activo— use [HkCheckbox](./checkbox.md).
- Para un ajuste que surte efecto de inmediato, sin envío de formulario, use [HkSwitch](./switch.md).
- Para una lista larga de valores mutuamente excluyentes, un select o un autocompletado es más amable que un muro de filas de opciones; véase las páginas de entrada de texto empezando por [HkInput](./input.md).

## Importación

```tsx
import { HkRadio } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // RadioGroup, RadioOption, RadioDirection, RadioSize
use hikari_components::prelude::*; // rsx!, VNode
```

La forma en Rust es una función simple, y su nombre no coincide con el de Vue: `RadioGroup(RadioGroupProps { … })`. Vue llama a la selección `modelValue` (`null` cuando no hay nada elegido); el espejo de Rust la llama `value: Option<String>`, así que `None` es ese mismo estado de «nada elegido».

## Opciones y el valor seleccionado

`options` es obligatoria y ordenada: cada entrada lleva un `value`, un `label` y un `disabled` propio opcional. `modelValue` nombra la opción seleccionada por valor, y una fila ya seleccionada no emite nada al hacer clic: la opción nativa solo dispara un cambio cuando pasa a estar marcada. La instantánea de abajo muestra dos grupos, uno con una elección y otro aún sin responder.

El ejemplo de Vue está en vivo: haga clic en una fila para mover la selección.

```hikari tsx
import { HkRadio } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "360px" };
const transit = ref<string | number | null>(null);

export default () => (
  <div style={column}>
    <HkRadio
      modelValue={transit.value}
      onUpdate:modelValue={(value) => (transit.value = value)}
      options={[
        { value: "rail", label: "Rail" },
        { value: "coach", label: "Coach" },
        { value: "flight", label: "Flight" },
      ]}
      aria-label="How do you get there?"
    />
    <span>Chosen: {transit.value ?? "nothing yet"}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;max-width:360px",
        RadioGroup {
            value: Some("coach".to_string()),
            options: vec![
                RadioOption::new("rail", "Rail"),
                RadioOption::new("coach", "Coach"),
                RadioOption::new("flight", "Flight"),
            ],
        }
    }
}
```

## Dirección y tamaño

`direction` es `horizontal` (el predeterminado) o `vertical`; solo fija la dirección flex del grupo y su ajuste, así que una lista ancha de opciones ajusta en lugar de desbordarse. `size` —`sm` / `md` (el predeterminado) / `lg`— escala el hueco, la caja y la leyenda desde el mismo escalón.

```hikari tsx
import { HkRadio } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkRadio modelValue="daily" direction="vertical" options={[
      { value: "hourly", label: "Hourly" },
      { value: "daily", label: "Daily" },
    ]} />
    <HkRadio modelValue="daily" size="sm" options={[{ value: "hourly", label: "Hourly" }, { value: "daily", label: "Daily" }]} />
    <HkRadio modelValue="daily" size="lg" options={[{ value: "hourly", label: "Hourly" }, { value: "daily", label: "Daily" }]} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;max-width:320px",
        RadioGroup {
            value: Some("daily".to_string()),
            direction: RadioDirection::Vertical,
            options: vec![
                RadioOption::new("hourly", "Hourly"),
                RadioOption::new("daily", "Daily"),
            ],
        }
        RadioGroup {
            value: Some("daily".to_string()),
            size: RadioSize::Sm,
            options: vec![
                RadioOption::new("hourly", "Hourly"),
                RadioOption::new("daily", "Daily"),
            ],
        }
        RadioGroup {
            value: Some("daily".to_string()),
            size: RadioSize::Lg,
            options: vec![
                RadioOption::new("hourly", "Hourly"),
                RadioOption::new("daily", "Daily"),
            ],
        }
    }
}
```

## Deshabilitar filas y todo el grupo

`disabled` saca de juego a todo el grupo; el `disabled` propio de una opción deshabilita solo esa fila, y los dos se combinan con OR, así que un indicador de nivel de grupo gana sobre una fila que de otro modo sería seleccionable. Una fila deshabilitada se atenúa, el teclado la salta y no emite nada.

```hikari tsx
import { HkRadio } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkRadio modelValue="team" options={[
      { value: "solo", label: "Solo" },
      { value: "team", label: "Team" },
      { value: "enterprise", label: "Enterprise, on request", disabled: true },
    ]} />
    <HkRadio modelValue="team" disabled options={[{ value: "solo", label: "Solo" }, { value: "team", label: "Team" }]} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;max-width:320px",
        RadioGroup {
            value: Some("team".to_string()),
            options: vec![
                RadioOption::new("solo", "Solo"),
                RadioOption::new("team", "Team"),
                RadioOption {
                    value: "enterprise".to_string(),
                    label: "Enterprise, on request".to_string(),
                    disabled: true,
                },
            ],
        }
        RadioGroup {
            value: Some("team".to_string()),
            disabled: true,
            options: vec![
                RadioOption::new("solo", "Solo"),
                RadioOption::new("team", "Team"),
            ],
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
| `modelValue` | <code>[String, Number] as PropType&lt;string &#124; number &#124; null&gt;</code> | `null` | — |
| `options` | `Array as PropType<HkRadioOption[]>` | — | ✓ |
| `disabled` | `Boolean` | `false` | — |
| `direction` | <code>String as PropType&lt;"horizontal" &#124; "vertical"&gt;</code> | `"horizontal"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | <code>string &#124; number</code> |

### Rust

**Propiedades** — `RadioGroup`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `value` | `Option<String>` | `None` | The selected option's value (Vue: `modelValue`, default `null`). |
| `options` | `Vec<RadioOption>` | `[]` | The rows, in render order (Vue: `options`, required). |
| `disabled` | `bool` | `false` | Group-wide disable; a row's own `disabled` is OR-ed with it. |
| `direction` | `RadioDirection` | `RadioDirection::Horizontal` | — |
| `size` | `RadioSize` | `RadioSize::Md` | — |
| `on_change` | `Option<EventHandler<String>>` | `None` | Emitted with the chosen option's value (never for the current one). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |
| `style` | `String` | `""` | — |

<!-- api:end -->

## Accesibilidad

- Cada opción es un `<label>` que envuelve su `<input type="radio">` nativo, así que el texto de la leyenda nombra la fila y un clic en cualquier parte de la fila la selecciona.
- Las filas no comparten atributo `name`, así que el navegador no las agrupa de forma nativa; el propio `modelValue` del componente es lo que hace exclusivo el conjunto. Mantenga el valor en su máquina de estados en lugar de confiar en la agrupación nativa del formulario.
- El input nativo posee el rol y el estado marcado, y el componente no añade ningún `aria-*` propio.
- `options` no tiene nombre de grupo; dé al grupo circundante un nombre accesible desde su propio marcado (un `fieldset` con un `legend`, o un contenedor con etiqueta) cuando la elección importe.
- Una fila deshabilitada usa el atributo nativo, así que sale del orden de teclado y se anuncia como no disponible.

## Componentes relacionados

- [HkCheckbox](./checkbox.md) — la elección independiente de activado/desactivado que puede seleccionarse junto a sus hermanas.
- [HkSwitch](./switch.md) — el ajuste inmediato de activado/desactivado.
- [HkSlider](./slider.md) — una elección a lo largo de un rango numérico.
- [HkFormField](./form-field.md) — la cáscara de leyenda y mensaje para un grupo que necesita una línea de etiqueta.
