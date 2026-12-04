---
title: SearchInput Campo de búsqueda
icon: search
component:
  layer: layer1
  group: text-inputs
  order: 30
  vue: HkSearchInput
  rust: SearchInput
---

# SearchInput Campo de búsqueda

`HkSearchInput` es el campo de búsqueda desnudo: un glifo de lupa a la izquierda, un elemento nativo `type="search"` y un botón de limpiar que aparece mientras el campo contiene texto. Es una caja y un campo sin leyenda, sin pista y sin línea de error: la forma que quiere la cabecera de una lista o una barra de comandos, no la que quiere una fila de formulario.

- Para un campo etiquetado dentro de un formulario, use [HkInput](./input.md) con una lupa en el `#prefixIcon`.
- Para un punto de entrada de búsqueda en el cromo de página que abra una paleta, prefiera el disparador de la paleta a un campo siempre abierto.
- Para filtrar una tabla de datos, mantenga este campo pero vincúlelo con un `debounce` corto.

## Importación

```tsx
import { HkSearchInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SearchInput, SearchInputSize
use hikari_components::prelude::*; // rsx!, VNode
```

La forma en Rust es una función simple, `SearchInput(SearchInputProps { … })`. A diferencia de Vue, su prop `debounce` se acepta y es inerte: el espejo dispara `search` solo con Enter y deja la ventana de debounce al host.

## Tamaños

Tres escalones —`sm`, `md` (el predeterminado), `lg`— transportados por `hk-search-input-{size}`. `sm` encaja en una barra de herramientas densa, `lg` en una búsqueda de portada a todo el ancho.

```hikari tsx
import { HkSearchInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkSearchInput modelValue="" placeholder="Small" size="sm" />
    <HkSearchInput modelValue="" placeholder="Medium" />
    <HkSearchInput modelValue="" placeholder="Large" size="lg" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        SearchInput {
            placeholder: Some("Small".to_string()),
            size: SearchInputSize::Sm,
        }
        SearchInput { placeholder: Some("Medium".to_string()) }
        SearchInput {
            placeholder: Some("Large".to_string()),
            size: SearchInputSize::Lg,
        }
    }
}
```

## El botón de limpiar

El botón final solo se renderiza mientras el campo contiene texto y está habilitado. Pulsarlo emite `update:modelValue` con una cadena vacía y después `clear`; en Vue el campo recupera el foco para que el usuario pueda escribir la siguiente consulta de inmediato. Pase `clearAriaLabel` para nombrar el botón usted mismo: por defecto es el «Clear search» localizado.

```hikari tsx
import { HkSearchInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };
const query = ref("invoice");

export default () => (
  <div style={column}>
    <HkSearchInput
      modelValue={query.value}
      onUpdate:modelValue={(value) => (query.value = value)}
      onClear={() => (query.value = "")}
      placeholder="Search invoices"
      clearAriaLabel="Clear the invoice query"
    />
    <HkSearchInput modelValue="" placeholder="Nothing typed, nothing to clear" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        SearchInput {
            model_value: "invoice".to_string(),
            placeholder: Some("Search invoices".to_string()),
            clear_aria_label: "Clear the invoice query".to_string(),
        }
        SearchInput { placeholder: Some("Nothing typed, nothing to clear".to_string()) }
    }
}
```

## Debounce y deshabilitado

Vue vigila `modelValue` y emite `search` en cada cambio —mediante un `setTimeout` de `debounce` milisegundos cuando esa prop es mayor que 0— y vacía el temporizador pendiente con Enter. El espejo de Rust no lee ningún valor de campo a partir de un evento de tecla, así que su Enter pasa el `model_value` controlado y nunca programa un temporizador. Un campo deshabilitado descarta de una vez la interactividad del marcador de tamaño, el botón de limpiar y toda la entrada. El fence del espejo se ciñe al campo mismo: `debounce` se acepta allí y es inerte, y el contador de la última búsqueda es una interacción del lado de Vue que una instantánea estática no puede ejecutar.

```hikari tsx
import { HkSearchInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center" };
const hits = ref("—");

export default () => (
  <div style={row}>
    <div style={{ width: "220px" }}>
      <HkSearchInput
        modelValue=""
        placeholder="Debounced search"
        debounce={250}
        onSearch={(value) => (hits.value = value || "—")}
      />
    </div>
    <div style={{ width: "220px" }}>
      <HkSearchInput modelValue="locked" disabled />
    </div>
    <span>Last search: {hits.value}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;flex-wrap:wrap;align-items:center",
        div { style: "width:220px",
            SearchInput {
                placeholder: Some("Debounced search".to_string()),
            }
        }
        div { style: "width:220px",
            SearchInput { model_value: "locked".to_string(), disabled: true }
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
| `placeholder` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `debounce` | `Number` | `0` | — |
| `clearAriaLabel` | `String` | `""` | — |
| `role` | `String` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `string` |
| `search` | `string` |
| `clear` | — |

### Rust

**Propiedades** — `SearchInput`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""` (controlled). |
| `placeholder` | `Option<String>` | `None` | Native placeholder; `None` falls back to the i18n default exactly like Vue's `placeholder ?? t("hikari::searchInput.placeholder", "Search…")`. |
| `disabled` | `bool` | `false` | — |
| `size` | `SearchInputSize` | `SearchInputSize::Md` | Size step (`hk-search-input-{size}`). |
| `debounce` | `f64` | `0.0` | Vue's `debounce` (ms). |
| `clear_aria_label` | `String` | `""` | Vue's `clearAriaLabel`; the empty default falls back to the i18n string, exactly Vue's <code>clearAriaLabel &#124;&#124; t(...)</code>. |
| `oninput` | `Option<EventHandler<String>>` | `None` | Vue: `update:modelValue` — the field's new text. |
| `onsearch` | `Option<EventHandler<String>>` | `None` | Vue: the `search` emit (the mirror fires it on Enter only). |
| `onclear` | `Option<EventHandler<()>>` | `None` | Vue: the `clear` emit (after the clearing `update:modelValue`). |

<!-- api:end -->

## Accesibilidad

- El campo es un `<input type="search">` nativo, así que la tecnología de asistencia lo anuncia como caja de búsqueda y los teclados móviles ofrecen una tecla de búsqueda. No tiene leyenda, así que dele un nombre: un `aria-label` en el elemento, o una etiqueta visible cableada con `for` / `id`.
- En Vue todo atributo no declarado recae en el campo, no en la caja: `aria-label`, `aria-controls`, `aria-activedescendant` y `role="combobox"` (declare `role` como prop) llegan al input. `class` y `style` se quedan en la caja. El espejo de Rust no tiene bolsa de atributos: el campo lleva los atributos que renderiza.
- El botón de limpiar se nombra con `clearAriaLabel` (o el valor predeterminado localizado) y se quita del orden de tabulación a propósito (`tabindex="-1"`): Escape o el propio despeje del teclado mantienen el foco en el campo, y un Tab más allá del campo nunca se detiene en él.
- `search` se dispara en cada cambio y no es una región viva: aplíquele debounce en el origen en lugar de anunciar cada valor intermedio.
- Etiquete este campo, no solo su caja: la caja es cromo, el campo es el control.

## Componentes relacionados

- [HkInput](./input.md) — el campo etiquetado, con una lupa como `#prefixIcon`.
- [HkNumberInput](./number-input.md) — el campo numérico con una columna de pasos.
- [HkPhoneInput](./phone-input.md) — un campo cuyo afijo izquierdo es un selector de país.
- [HkOtpInput](./otp-input.md) — una celda por carácter para códigos de un solo uso.
