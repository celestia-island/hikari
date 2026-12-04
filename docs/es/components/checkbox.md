---
title: Checkbox Casilla
icon: square-check-big
component:
  layer: layer1
  group: choice-controls
  order: 10
  vue: HkCheckbox
  rust: Checkbox
---

# Checkbox Casilla

`HkCheckbox` es la elección independiente de activado/desactivado: una caja cuadrada con un glifo de marca, una leyenda opcional y un tercer estado, indeterminado, que dibuja una raya para «algunas de las cosas de abajo están seleccionadas». Es solo controlada: el host pasa `modelValue` y escucha `update:modelValue`. El mismo componente renderiza también la variante redonda (`type="radio"`), que es una fila de un conjunto de opciones.

- Para una elección que excluye a sus hermanos —exactamente una de un conjunto— use [HkRadio](./radio.md), que posee todo el grupo y sus opciones.
- Para un ajuste que surte efecto de inmediato, sin envío de formulario, use [HkSwitch](./switch.md).
- Para un valor numérico elegido a lo largo de un rango, use [HkSlider](./slider.md) o el campo de pasos [HkNumberInput](./number-input.md).

## Importación

```tsx
import { HkCheckbox } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Checkbox, CheckboxSize, CheckboxType
use hikari_components::prelude::*; // rsx!, VNode
```

La forma en Rust es una función simple, `Checkbox(CheckboxProps { … })`. Vue llama al estado `modelValue`, un `boolean` que hace a la vez de marcador de tres estados (`null` renderiza la raya); el espejo de Rust lo divide en dos marcas, `checked` e `indeterminate`, porque un `bool` de Rust no puede llevar `null`.

## Marcada, sin marcar e indeterminada

`modelValue` es todo el estado: `true` dibuja el glifo de marca, `false` dibuja una caja vacía, y `null` dibuja la raya de indeterminado. Un clic sobre la raya informa `true` (el navegador limpia la raya y marca la caja), así que el mismo control puede representar «todas las filas de abajo» y resolverse a sí mismo. En el espejo de Rust esa primera caja es el par `checked: false` / `indeterminate: true`. El ejemplo de Vue de abajo está en vivo: haga clic en las cajas para ver que el estado sigue al clic.

`HkCheckbox` declara `modelValue` como una prop `Boolean`, así que la rama `null` es un estado en tiempo de ejecución en lugar de un tipo TypeScript declarado; un host que gobierne la raya guarda su propio estado `boolean | null` y lo pasa. Los ejemplos de la página se ciñen al tipo declarado.

```hikari tsx
import { HkCheckbox } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };
const all = ref(false);

export default () => (
  <div style={column}>
    <HkCheckbox
      modelValue={all.value}
      onUpdate:modelValue={(value) => (all.value = value)}
      label="Select every row"
    />
    <HkCheckbox modelValue={false} label="Unchecked" />
    <HkCheckbox modelValue={true} label="Checked" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Checkbox {
            indeterminate: true,
            label: Some("Select every row".to_string()),
        }
        Checkbox {
            checked: false,
            label: Some("Unchecked".to_string()),
        }
        Checkbox {
            checked: true,
            label: Some("Checked".to_string()),
        }
    }
}
```

## Tamaños y la variante de opción

`size` —`sm` / `md` (el predeterminado) / `lg`— escala juntos la caja, el glifo y la leyenda. `type="radio"` cambia la caja cuadrada y su glifo de marca por una caja redonda con un punto, y `indeterminate` se ignora en esa rama: una opción no tiene tercer estado.

```hikari tsx
import { HkCheckbox } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkCheckbox modelValue={true} size="sm" label="Small" />
    <HkCheckbox modelValue={true} label="Medium, the default" />
    <HkCheckbox modelValue={true} size="lg" label="Large" />
    <HkCheckbox modelValue={true} type="radio" label="A round box" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Checkbox {
            checked: true,
            size: CheckboxSize::Sm,
            label: Some("Small".to_string()),
        }
        Checkbox {
            checked: true,
            label: Some("Medium, the default".to_string()),
        }
        Checkbox {
            checked: true,
            size: CheckboxSize::Lg,
            label: Some("Large".to_string()),
        }
        Checkbox {
            checked: true,
            input_type: CheckboxType::Radio,
            label: Some("A round box".to_string()),
        }
    }
}
```

## Deshabilitado, leyenda y cambio

`disabled` atenúa el control, lo saca del orden de tabulación y silencia el cambio: un clic no informa nada. La leyenda es `label`, y el slot predeterminado gana sobre ella cuando quien llama necesita marcado en lugar de texto: el mismo orden que mantiene el espejo de Rust entre `label` y su elemento `children`. Toda alternancia aceptada emite `update:modelValue` con el estado marcado que el navegador informa ahora; cablee ahí su propio estado.

Los ejemplos de Rust de esta sección adjuntan un manejador de eventos; los fences corren sin navegador, así que la salida es la instantánea renderizada.

```hikari tsx
import { HkCheckbox } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkCheckbox modelValue={true} label="Email me about releases" onUpdate:modelValue={() => undefined} />
    <HkCheckbox modelValue={true} disabled label="Disabled, and stays that way" />
    <HkCheckbox modelValue={false}>
      <span>I accept the <strong>terms</strong></span>
    </HkCheckbox>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Checkbox {
            checked: true,
            label: Some("Email me about releases".to_string()),
            on_change: Some(EventHandler::new(|_checked: bool| {})),
        }
        Checkbox {
            checked: true,
            disabled: true,
            label: Some("Disabled, and stays that way".to_string()),
        }
        Checkbox {
            children: rsx! {
                span { "I accept the " strong { "terms" } }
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
| `label` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `type` | <code>String as PropType&lt;"checkbox" &#124; "radio"&gt;</code> | `"checkbox"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `boolean` |

### Rust

**Propiedades** — `Checkbox`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `checked` | `bool` | `false` | Controlled checked state (Vue: `modelValue`, default `false`). |
| `indeterminate` | `bool` | `false` | Controlled indeterminate marker (Vue: `modelValue === null`). |
| `disabled` | `bool` | `false` | — |
| `input_type` | `CheckboxType` | `CheckboxType::Checkbox` | Native input kind (Vue: `type`). |
| `size` | `CheckboxSize` | `CheckboxSize::Md` | — |
| `label` | `Option<String>` | `None` | Label text; the default slot (`children`) wins over it when present. |
| `on_change` | `Option<EventHandler<bool>>` | `None` | Emitted with the checked state after a toggle; a no-op while disabled. |
| `children` | `Element` | `(empty)` | Rich label content (Vue: the default slot). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<label>`. |
| `style` | `String` | `""` | — |

<!-- api:end -->

## Accesibilidad

- La raíz es un `<label>` y el `<input type="checkbox">` nativo está dentro, así que un clic en cualquier parte de la leyenda o de la caja activa el control, y la leyenda es su nombre accesible sin cableado de `id`.
- El input posee el rol y el estado marcado; el componente no añade ningún `aria-checked` propio, porque eso anunciaría el estado dos veces.
- El estado indeterminado es la propia marca `indeterminate` del navegador en el input; la raya se dibuja al lado y no es un segundo estado que describir.
- `disabled` usa el atributo nativo, así que el control sale del orden de tabulación y se anuncia como no disponible.
- El anillo de foco se dibuja en la caja a partir del `:focus-visible` del input anidado, así que el foco de teclado es visible aunque el input sea transparente.

## Componentes relacionados

- [HkRadio](./radio.md) — la hermana de elección única, una fila por opción con un grupo alrededor.
- [HkSwitch](./switch.md) — el ajuste inmediato de activado/desactivado.
- [HkSlider](./slider.md) — una elección a lo largo de un rango numérico.
- [HkFormField](./form-field.md) — la cáscara de leyenda y mensaje para un control que necesita una línea de etiqueta.
