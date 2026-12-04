---
title: Switch Conmutador
icon: toggle-right
component:
  layer: layer1
  group: choice-controls
  order: 30
  vue: HkSwitch
  rust: Switch
---

# Switch Conmutador

`HkSwitch` es el ajuste inmediato de activado/desactivado: una pista con un pulgar que se desliza a la derecha cuando el valor está activo. Está construido sobre un `<input type="checkbox">` nativo oculto dentro de un `<label>`, así que un clic en la leyenda, en la pista o en el pulgar alterna el mismo valor, y el cambio se anuncia como lo haría una casilla. Recurra a él cuando cambiar el valor surta efecto de inmediato —una preferencia, un filtro en vivo— en lugar de quedar recogido para un envío.

- Para un valor recogido en un formulario y confirmado después, use [HkCheckbox](./checkbox.md).
- Para una elección que excluye a sus hermanos, use [HkRadio](./radio.md).
- Para un nivel numérico elegido a lo largo de un rango, use [HkSlider](./slider.md).

## Importación

```tsx
import { HkSwitch } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Switch, SwitchSize, SwitchColor
use hikari_components::prelude::*; // rsx!, VNode
```

La forma en Rust es una función simple, `Switch(SwitchProps { … })`. `modelValue` pasa a ser `checked`, y `update:modelValue` pasa a ser `on_change`, que transporta el valor cambiado en lugar del que el host ya tiene.

## Tamaños y colores

Tres tamaños de pista —`sm`, `md` (el predeterminado), `lg`— y cuatro tintas de marcado: `primary` (la predeterminada), `secondary`, `danger` y `warning`. `color` solo pinta la pista mientras el conmutador está activo; la pista inactiva es el relleno neutro compartido, y por eso un conmutador `danger` apagado se ve como cualquier otro.

```hikari tsx
import { HkSwitch } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkSwitch modelValue={true} size="sm" label="Small" />
    <HkSwitch modelValue={true} label="Primary, the default" />
    <HkSwitch modelValue={true} size="lg" label="Large" />
    <HkSwitch modelValue={true} color="secondary" label="Secondary" />
    <HkSwitch modelValue={true} color="danger" label="Danger" />
    <HkSwitch modelValue={true} color="warning" label="Warning" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Switch {
            checked: true,
            size: SwitchSize::Sm,
            label: Some("Small".to_string()),
        }
        Switch {
            checked: true,
            label: Some("Primary, the default".to_string()),
        }
        Switch {
            checked: true,
            size: SwitchSize::Lg,
            label: Some("Large".to_string()),
        }
        Switch {
            checked: true,
            color: SwitchColor::Secondary,
            label: Some("Secondary".to_string()),
        }
        Switch {
            checked: true,
            color: SwitchColor::Danger,
            label: Some("Danger".to_string()),
        }
        Switch {
            checked: true,
            color: SwitchColor::Warning,
            label: Some("Warning".to_string()),
        }
    }
}
```

## Texto dentro de la pista

`checkedContent` y `uncheckedContent` ponen una palabra corta dentro de la pista, junto al pulgar: solo se renderiza una de ellas, y solo en su lado del estado. Son cadenas simples en lugar de slots, así que una pista puede decir `ON` / `OFF` sin marcado extra.

El ejemplo de Vue está en vivo: pulse un conmutador para ver cambiar la palabra de su pista.

```hikari tsx
import { HkSwitch } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };
const wifi = ref(true);

export default () => (
  <div style={column}>
    <HkSwitch
      modelValue={wifi.value}
      onUpdate:modelValue={(value) => (wifi.value = value)}
      checkedContent="ON"
      uncheckedContent="OFF"
      label="Wi-Fi"
    />
    <span>The radio is {wifi.value ? "on" : "off"}.</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Switch {
            checked: true,
            checked_content: Some("ON".to_string()),
            unchecked_content: Some("OFF".to_string()),
            label: Some("Wi-Fi".to_string()),
        }
        Switch {
            checked: false,
            checked_content: Some("ON".to_string()),
            unchecked_content: Some("OFF".to_string()),
            label: Some("Wi-Fi".to_string()),
        }
    }
}
```

## Deshabilitado, leyenda y nombre accesible

`disabled` atenúa el conmutador y silencia ambas vías de alternancia. La leyenda es `label`, y el slot predeterminado gana sobre ella para contenido rico. `ariaLabel` nombra el control explícitamente: gana sobre `label`, y una cadena vacía nunca inventa un nombre, así que un conmutador gobernado por una leyenda externa sigue funcionando sin que el componente le fabrique una etiqueta vacía.

El ejemplo de Rust de abajo adjunta un manejador; el fence corre sin navegador, así que su salida es la instantánea renderizada.

```hikari tsx
import { HkSwitch } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkSwitch modelValue={true} label="Send usage data" onUpdate:modelValue={() => undefined} />
    <HkSwitch modelValue={false} disabled label="Locked by the administrator" />
    <HkSwitch modelValue={true} ariaLabel="Beta features" />
    <HkSwitch modelValue={false}>
      <span>Compact <strong>rows</strong></span>
    </HkSwitch>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Switch {
            checked: true,
            label: Some("Send usage data".to_string()),
            on_change: Some(EventHandler::new(|_checked: bool| {})),
        }
        Switch {
            checked: false,
            disabled: true,
            label: Some("Locked by the administrator".to_string()),
        }
        Switch {
            checked: true,
            aria_label: Some("Beta features".to_string()),
        }
        Switch {
            checked: false,
            children: rsx! {
                span { "Compact " strong { "rows" } }
            },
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
| `modelValue` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `color` | <code>String as PropType&lt;"primary" &#124; "secondary" &#124; "danger" &#124; "warning"&gt;</code> | `"primary"` | — |
| `label` | `String` | `undefined` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `checkedContent` | `String` | `undefined` | — |
| `uncheckedContent` | `String` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `boolean` |

### Rust

**Propiedades** — `Switch`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `checked` | `bool` | `false` | Controlled checked state (Vue: `modelValue`, default `false`). |
| `disabled` | `bool` | `false` | — |
| `size` | `SwitchSize` | `SwitchSize::Md` | — |
| `color` | `SwitchColor` | `SwitchColor::Primary` | Checked ink (Vue: `color`). |
| `label` | `Option<String>` | `None` | Label text; the default slot (`children`) wins over it when present. |
| `aria_label` | `Option<String>` | `None` | Explicit accessible name for caption-less callers (Vue `ariaLabel`); wins over `label`, empty strings never fabricate a name. |
| `checked_content` | `Option<String>` | `None` | Text shown inside the track while checked (Vue: `checkedContent`). |
| `unchecked_content` | `Option<String>` | `None` | Text shown inside the track while unchecked (Vue: `uncheckedContent`). |
| `on_change` | `Option<EventHandler<bool>>` | `None` | Emitted with the toggled value; a no-op while disabled. |
| `children` | `Element` | `(empty)` | Rich label content (Vue: the default slot). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<label>`. |
| `style` | `String` | `""` | — |

<!-- api:end -->

## Accesibilidad

- La raíz es un `<label>` alrededor del `<input type="checkbox">` nativo, así que la leyenda es el nombre del conmutador y un clic en cualquier parte de la fila lo alterna.
- El input nativo posee el rol y el estado marcado; el componente no añade ningún `aria-checked`, que anunciaría el estado dos veces.
- `ariaLabel` da a un conmutador sin leyenda un nombre determinista: la etiqueta explícita gana, `label` es la reserva, y nada se inventa cuando ambas están vacías. Sin ella, un conmutador cuya pista muestra `ON` / `OFF` tomaría esa palabra como parte de su nombre.
- El input está borrado visualmente, así que el anillo de foco se dibuja en la pista a partir del `:focus-visible` del input; el conmutador sigue siendo alcanzable y visible en el orden de tabulación.
- `disabled` usa el atributo nativo, así que el control sale del orden de teclado y se anuncia como no disponible.

## Componentes relacionados

- [HkCheckbox](./checkbox.md) — el valor recogido en un formulario, con un tercer estado indeterminado.
- [HkRadio](./radio.md) — el grupo de elección única.
- [HkSlider](./slider.md) — un número elegido a lo largo de un rango.
- [HkFormField](./form-field.md) — la cáscara de leyenda y mensaje para un control que necesita una línea de etiqueta.
