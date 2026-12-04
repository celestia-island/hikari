---
title: TokenInput Campo de tokens
icon: circuit-board
component:
  layer: layer1
  group: text-inputs
  order: 80
  vue: HkTokenInput
  rust: TokenInput
---

# TokenInput Campo de tokens

`HkTokenInput` es el editor autónomo de presupuesto de tokens: un segmento de valor que muestra el recuento actual («128K», «1.5M», «—» cuando no está definido) más un desplegable de sufijo de unidad (`auto` / `K` / `M` / `B`). No lleva cromo externo propio, así que los hosts lo colocan en cualquier slot, a menudo el slot final de un campo deslizador, donde la composición vive en el host.

- Un importe de dinero en texto decimal canónico es [HkMoneyInput](./money-input.md); un presupuesto de tokens es un número absoluto con una unidad, no una moneda formateada.
- Un conjunto ordenado de claves de etiqueta es [HkTagInput](./tag-input.md).
- Una plantilla de relleno `{{ token }}` es [HkTemplateField](./template-field.md).

## Importación

```tsx
import { HkTokenInput, compactTokenCount, type TokenUnit } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TokenInput, TokenUnitChoice, ParsedTokenCommit, …
use hikari_components::prelude::*; // rsx!, VNode, SelectOption, EventHandler
```

`modelValue` es el recuento absoluto (`null` = sin definir), y `update:modelValue` / `update:unit` son las dos escrituras que el host debe aplicar.

## Unidades de visualización

`unit="auto"` compacta el valor a su magnitud natural; una unidad explícita divide y añade su letra, así que `1500000` se lee `1500K`, `1.5M` o `2.5B` según el sufijo. `format` anula la compactación incorporada con la propia función `(value, unit) => string` del host.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkTokenInput } from "@celestia-island/hikari";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "20rem" };

export default () => (
  <div style={column}>
    <HkTokenInput modelValue={1500000} unit="auto" ariaLabel="Token budget" />
    <HkTokenInput modelValue={1500000} unit="K" ariaLabel="Token budget in thousands" />
    <HkTokenInput modelValue={null} ariaLabel="Token budget, unset" />
    <HkTokenInput modelValue={256000} disabled ariaLabel="Token budget, disabled" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:20rem",
        TokenInput { model_value: Some(1_500_000.0), unit: TokenUnitChoice::Auto, aria_label: Some("Token budget".to_string()) }
        TokenInput { model_value: Some(1_500_000.0), unit: TokenUnitChoice::Kilo, aria_label: Some("Token budget in thousands".to_string()) }
        TokenInput { aria_label: Some("Token budget, unset".to_string()) }
        TokenInput { model_value: Some(256_000.0), disabled: true, aria_label: Some("Token budget, disabled".to_string()) }
    }
}
```

Un valor sin definir renderiza la raya; el selector de unidad es la composición compartida `Select`, así que trae su propio disparador y su propio emergente.

## Un formateador del host

`format` gana sobre toda rama incorporada: pase `compactTokenCount` a través de un envoltorio para añadir un sufijo, o devuelva cualquier cadena que la superficie necesite. En el espejo de Rust `format` es un `Callback`, porque la prop de función de Vue lleva un valor de retorno.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkTokenInput, compactTokenCount } from "@celestia-island/hikari";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "20rem" };
const tokens = (value: number | null) => (value == null ? "not set" : `${compactTokenCount(value)} tokens`);

export default () => (
  <div style={column}>
    <HkTokenInput modelValue={128000} format={tokens} ariaLabel="Compact budget" />
    <HkTokenInput modelValue={null} format={tokens} ariaLabel="Budget, unset" />
  </div>
);
```

```hikari rust
let tokens = Callback::new(|(value, _unit): (Option<f64>, TokenUnitChoice)| match value {
    None => "not set".to_string(),
    Some(value) => format!("{} tokens", compact_token_count(Some(value))),
});
rsx! {
    div { style: "display:grid;gap:16px;max-width:20rem",
        TokenInput { model_value: Some(128_000.0), format: Some(tokens.clone()), aria_label: Some("Compact budget".to_string()) }
        TokenInput { format: Some(tokens), aria_label: Some("Budget, unset".to_string()) }
    }
}
```

## Comportamiento de edición

Pulsar el segmento de valor pide el editor de precisión (`editor_open` en el espejo de Rust); la aritmética del editor sigue una semántica fija: se abre en la magnitud natural del valor, un cambio de unidad reexpresa el mismo presupuesto absoluto (`1.5M` ⇄ `1500K`) en lugar de rescalarlo, un campo vaciado a propósito deja el valor sin definir, y un intermedio transitoriamente no analizable («1e», «-») no confirma nada. El espejo de Rust expone esa álgebra como funciones libres —`seed_editor_unit`, `rescale_editor_text`, `parse_editor_commit`, `switch_unit_expression`—, que un editor del lado del host puede reutilizar; la forma de Vue mantiene el mismo comportamiento dentro de sus propios internos.

La forma de Vue monta el editor en un diálogo adaptativo (una ventana de escritorio arrastrable / hoja móvil) y acepta un slot `#editor` para un cuerpo personalizado. El espejo de Rust no tiene host de diálogo en esta oleada: el botón de valor solo emite `onupdate_editor_open(true)` y el host renderiza el cuerpo; las funciones puras de arriba son toda la aritmética de ese editor.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `modelValue` | <code>Number as () =&gt; number &#124; null</code> | `null` | — |
| `unit` | <code>String as () =&gt; "auto" &#124; TokenUnit</code> | `"auto"` | — |
| `disabled` | `Boolean` | `false` | — |
| `editorTitle` | `String` | `undefined` | — |
| `format` | <code>Function as PropType&lt;(value: number &#124; null, unit: "auto" &#124; TokenUnit) =&gt; string&gt;</code> | `undefined` | — |
| `ariaLabel` | `String` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | <code>number &#124; null</code> |
| `update:unit` | <code>"auto" &#124; TokenUnit</code> |

### Rust

**Propiedades** — `TokenInput`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `model_value` | `Option<f64>` | `None` | Vue: `modelValue` — the absolute token count; `None` = unset (`null`). |
| `unit` | `TokenUnitChoice` | `TokenUnitChoice::Auto` | Vue: `unit`, default `auto`. |
| `disabled` | `bool` | `false` | — |
| `editor_title` | `Option<String>` | `None` | The precision editor's title (Vue: `editorTitle`); falls back to `t("hikari::tokenField.editValue", "Edit value")`. |
| `aria_label` | `Option<String>` | `None` | Accessible name of the whole group (Vue: `ariaLabel`). |
| `format` | `Option<Callback<(Option<f64>, TokenUnitChoice), String>>` | `None` | Vue's `format` — a host display formatter `(value, unit) => string` that wins over the built-in compaction. |
| `editor_open` | `bool` | `false` | The precision editor's open flag (Vue: the local `editorOpen` ref); the dialog body itself is host-side (see the deltas). |
| `unit_open` | `bool` | `false` | The nested unit picker's open flag (the mirrored `Select`'s controlled contract; Vue's HkSelect owns this internally). |
| `unit_highlighted_index` | `i32` | `-1` | The nested unit picker's highlight index (`-1` = none), same contract. |
| `onupdate_model_value` | `Option<EventHandler<Option<f64>>>` | `None` | Vue: `update:modelValue` (fired by the host's editor, using the pure commit rules this module exposes). |
| `onupdate_unit` | `Option<EventHandler<TokenUnitChoice>>` | `None` | Vue: `update:unit` — the suffix picker asked for another unit. |
| `onupdate_editor_open` | `Option<EventHandler<bool>>` | `None` | The value button asked to open the precision editor (Vue: `openEditor`). |
| `on_unit_open_change` | `Option<EventHandler<bool>>` | `None` | Nested unit picker: `update:open`. |
| `on_unit_highlight_change` | `Option<EventHandler<i32>>` | `None` | Nested unit picker: the highlight moved. |

<!-- api:end -->

## Accesibilidad

- La raíz es un `role="group"` nombrado por `ariaLabel`; dele uno, porque el segmento de valor solo es un disparador de glifo más número.
- El disparador de valor es un `<button>` real con `aria-haspopup="dialog"`, y su nombre accesible es `"{editor title}: {display}"`, así que un campo sin definir se anuncia como «Edit value: —» en lugar de como un control vacío.
- El desplegable de sufijo es el select compartido, con su propia semántica de disparador y su navegación de teclado.

## Componentes relacionados

- [HkMoneyInput](./money-input.md) — un importe monetario sobre texto decimal canónico.
- [HkTagInput](./tag-input.md) — un campo de etiquetas ordenado con un catálogo consultable.
- [HkTemplateField](./template-field.md) — el editor para plantillas de relleno `{{ token }}`.
- [HkPlaceholderMarquee](./placeholder-marquee.md) — la estrategia de desbordamiento para un marcador de posición que no cabe.
