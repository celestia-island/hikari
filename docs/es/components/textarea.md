---
title: Textarea Área de texto
icon: text-align-start
component:
  layer: layer1
  group: text-inputs
  order: 20
  vue: HkTextarea
  rust: Textarea
---

# Textarea Área de texto

`HkTextarea` es el editor multilínea autónomo: un `<textarea>` nativo en un envoltorio delgado, con un recuento de filas, crecimiento automático opcional, un tope nativo `maxLength` y una línea `count / max` debajo. No lleva leyenda, ni afijos, ni línea de mensaje: ese cromo pertenece a la rama de textarea de [HkInput](./input.md).

- Para una leyenda, un afijo o una línea de error, use [HkInput](./input.md) con `type="textarea"`.
- Para una entrada de una sola línea, use [HkInput](./input.md).
- Para prosa larga que deba contar caracteres contra un límite público, este es el componente: `showCount` más `maxLength`.

## Importación

```tsx
import { HkTextarea } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Textarea
use hikari_components::prelude::*; // rsx!, VNode
```

La forma en Rust es una función simple, `Textarea(TextareaProps { … })`. Su `rows` predeterminado es 4 —la rama de textarea de `HkInput` usa 3 por defecto—, así que el editor autónomo empieza una fila más alto que la variante en caja.

## Filas y crecimiento automático

`rows` fija la altura visible; `autoGrow` deja que el editor crezca con su contenido. En Vue la altura se mide tras cada entrada y en los cambios de ancho (`scrollHeight` mediante un `ResizeObserver`); el espejo de Rust solo puede activar la cara de crecimiento automático de la hoja (`resize: none; overflow: hidden`), así que un host que quiera un campo que crezca fija la altura él mismo.

```hikari tsx
import { HkTextarea } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const text = ref("");

export default () => (
  <div style={column}>
    <HkTextarea modelValue={text.value} onUpdate:modelValue={(value) => (text.value = value)} rows={3} placeholder="Three rows" />
    <HkTextarea modelValue="" rows={6} placeholder="Six rows" />
    <HkTextarea
      modelValue="This one grows as you type."
      autoGrow
      placeholder="Auto-grow"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Textarea { rows: 3, placeholder: Some("Three rows".to_string()) }
        Textarea { rows: 6, placeholder: Some("Six rows".to_string()) }
        Textarea {
            model_value: "This one grows as you type.".to_string(),
            auto_grow: true,
            placeholder: Some("Auto-grow".to_string()),
        }
    }
}
```

## Contador y límite

Con `maxLength` y `showCount` el envoltorio renderiza `count / max` bajo el editor, y el recuento se pone en rojo una vez que el valor pasa el límite. El recuento es el `String.length` del valor en ambas formas: unidades de código UTF-16, así que un carácter astral como un emoji cuenta 2.

```hikari tsx
import { HkTextarea } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkTextarea modelValue="" maxLength={280} showCount placeholder="Within the limit" />
    <HkTextarea modelValue="This sentence is already past the limit of thirty characters." maxLength={30} showCount />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Textarea {
            model_value: String::new(),
            max_length: Some(280),
            show_count: true,
            placeholder: Some("Within the limit".to_string()),
        }
        Textarea {
            model_value: "This sentence is already past the limit of thirty characters.".to_string(),
            max_length: Some(30),
            show_count: true,
        }
    }
}
```

## Deshabilitado

Un editor deshabilitado se atenúa y no puede enfocarse ni editarse, pero su texto sigue legible y seleccionable; el envoltorio lleva el marcador `hk-textarea-disabled` en el que se basa la hoja de estilos.

```hikari tsx
import { HkTextarea } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkTextarea modelValue="Submitted on 2026-11-18 and locked." rows={3} disabled />
    <HkTextarea modelValue="" rows={3} placeholder="Still editable" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Textarea {
            model_value: "Submitted on 2026-11-18 and locked.".to_string(),
            rows: 3,
            disabled: true,
        }
        Textarea { rows: 3, placeholder: Some("Still editable".to_string()) }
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
| `placeholder` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `rows` | `Number` | `4` | — |
| `autoGrow` | `Boolean` | `false` | — |
| `maxLength` | `Number` | `undefined` | — |
| `showCount` | `Boolean` | `false` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**Propiedades** — `Textarea`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""`. |
| `placeholder` | `Option<String>` | `None` | Native placeholder (Vue default undefined). |
| `disabled` | `bool` | `false` | — |
| `rows` | `u32` | `4` | Visible row count (Vue: `rows`, default 4). |
| `auto_grow` | `bool` | `false` | Auto-grow opt-in (Vue: `autoGrow`); see the header delta — the mirror can only carry the sheet's autogrow face, not the measured height. |
| `max_length` | `Option<u32>` | `None` | Native `maxlength` cap (Vue: `maxLength`, default undefined). |
| `show_count` | `bool` | `false` | Render the `count / max` line (Vue: `showCount`). |
| `class` | `String` | `""` | — |
| `oninput` | `Option<EventHandler<String>>` | `None` | Fires with the field's new text (Vue: `update:modelValue`). |
| `onchange` | `Option<EventHandler<ChangeEvent>>` | `None` | Vue: the `change` emit (a listener the attrs spread brings along). |
| `attrs` | `Vec<(String, String)>` | `[]` | Attributes set on the field element by name, after the component's own — `title`, `data-*`, `aria-*`, test hooks (Vue: the attrs spread on the element). |
| `bare` | `bool` | `false` | Render the field element alone: no wrapper, no counter line, `class` on the element and none of the sheet's own classes — the host draws the chrome and keeps the event wiring. |

<!-- api:end -->

## Accesibilidad

- El editor es un `<textarea>` nativo, así que toma el foco con Tab y acepta todos los atajos de texto de la plataforma. Su `value` viaja en el atributo `value` del elemento en ambas formas, así que la tecnología de asistencia lee lo que entregó el host.
- Este componente no renderiza ninguna leyenda, así que dele un nombre desde el host: un `<label>` a su lado (con `for` y un `id` correspondiente), o `ariaLabel` en el elemento; pase `label` a través de [HkInput](./input.md) cuando la leyenda pertenezca al cromo de la caja.
- El contador es texto plano en un `div` hermano, no una región viva: nada se anuncia mientras se escribe, lo que impide que un pegado largo interrumpa. Anuncie el límite usted mismo si un tope duro importa.
- La barra de desplazamiento nativa se mantiene a propósito: un caret vivo, la composición IME y la selección por arrastre necesitan el desplazador propio del navegador.

## Componentes relacionados

- [HkInput](./input.md) — el campo en caja, con `type="textarea"` para un editor multilínea con leyenda.
- [HkSearchInput](./search-input.md) — el campo de búsqueda de una sola línea.
- [HkOtpInput](./otp-input.md) — el otro campo que publica un borde de finalización.
