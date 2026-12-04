---
title: TemplateField Campo de plantilla
icon: braces
component:
  layer: layer1
  group: text-inputs
  order: 100
  vue: HkTemplateField
  rust: TemplateField
---

# TemplateField Campo de plantilla

`HkTemplateField` es la mitad de edición de las superficies de plantillas de relleno: una entrada rica de una sola línea para valores que mezclan texto literal con marcadores `{{ token }}`. Escribir `{{` abre el panel de vocabulario, elegir una fila inserta el marcador como chip en línea, y hacer clic en un chip abre el editor de chips. El modelo es y sigue siendo la cadena simple `{{ token }}`: los chips son un renderizado del valor, nunca un segundo formato de datos, y la serialización es exacta byte a byte, así que un ida y vuelta por este campo nunca reescribe un valor guardado.

- Para mostrar una plantilla guardada, use [HkTemplateText](./template-text.md), la mitad de solo lectura de la misma gramática.
- Un valor de texto simple es un `HkInput`; un conjunto ordenado de claves de etiqueta es [HkTagInput](./tag-input.md).

## Importación

```tsx
import { HkTemplateField, type HkTemplateTokenDef } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TemplateField, TemplateTokenDef, TemplateText
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

## Texto literal y chips

`modelValue` es la plantilla en crudo, tal cual del almacenamiento, y `update:modelValue` transporta el siguiente valor completo. Todo `{{ word }}` con un identificador pelado se convierte en un chip que escribe la forma canónica `{{ name }}` mientras conserva el código fuente exacto del que se analizó.

```hikari tsx
import { ref, type CSSProperties } from "vue";
import { HkTemplateField, type HkTemplateTokenDef } from "@celestia-island/hikari";

const tokens: HkTemplateTokenDef[] = [
  { name: "email", label: "Email", description: "The address the message goes to" },
  { name: "md5_email", label: "Email hash", description: "Lower-case MD5 of the address" },
  { name: "base", label: "Base URL", description: "The site's public origin", group: "url" },
  { name: "lang", label: "Locale", description: "Two-letter language tag", group: "url" },
];
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "26rem" };
const template = ref("Hi {{email}}, your key is {{ md5_email }}.");

export default () => (
  <div style={column}>
    <HkTemplateField
      modelValue={template.value}
      onUpdate:modelValue={(v: string) => {
        template.value = v;
      }}
      tokens={tokens}
      label="Greeting template"
      hint="Type {{ to pick a placeholder."
    />
  </div>
);
```

```hikari rust
let tokens = vec![
    TemplateTokenDef { name: "email".to_string(), label: Some("Email".to_string()), description: Some("The address the message goes to".to_string()), group: None },
    TemplateTokenDef { name: "md5_email".to_string(), label: Some("Email hash".to_string()), description: Some("Lower-case MD5 of the address".to_string()), group: None },
    TemplateTokenDef { name: "base".to_string(), label: Some("Base URL".to_string()), description: Some("The site's public origin".to_string()), group: Some("url".to_string()) },
    TemplateTokenDef { name: "lang".to_string(), label: Some("Locale".to_string()), description: Some("Two-letter language tag".to_string()), group: Some("url".to_string()) },
];
rsx! {
    div { style: "display:grid;gap:16px;max-width:26rem",
        TemplateField {
            model_value: "Hi {{email}}, your key is {{ md5_email }}.".to_string(),
            tokens: tokens,
            label: Some("Greeting template".to_string()),
            hint: Some("Type {{ to pick a placeholder.".to_string()),
            id: Some("greeting".to_string()),
        }
    }
}
```

El editor de chips es un popover en escritorio y una hoja inferior en un teléfono; puede cambiar el marcador por otra entrada del vocabulario, leer de qué rellena o quitarlo, y el foco se mueve a ese formulario. El espejo de Rust renderiza en su sitio el cuerpo del formulario del editor, y el host posee el estado de abierto y cerrado.

## Vocabulario agrupado

`groupLabel` asigna la clave `group` de un token al título mostrado sobre su tanda de filas, tanto en el panel de vocabulario como en el editor de chips. Sin él la clave se pasa tal cual: los grupos son claves técnicas definidas por el consumidor, así que la biblioteca no tiene opinión sobre su redacción. Un token sin grupo no es una sección propia: se renderiza bajo la banda del título anterior.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkTemplateField, type HkTemplateTokenDef } from "@celestia-island/hikari";

const tokens: HkTemplateTokenDef[] = [
  { name: "email", label: "Email", description: "The address the message goes to", group: "contact" },
  { name: "phone", label: "Phone", description: "E.164 number", group: "contact" },
  { name: "base", label: "Base URL", description: "The site's public origin", group: "url" },
  { name: "lang", label: "Locale", description: "Two-letter language tag", group: "url" },
];
const headings: Record<string, string> = { contact: "Contact details", url: "Web address" };
const column: CSSProperties = { maxWidth: "26rem" };

export default () => (
  <div style={column}>
    <HkTemplateField
      modelValue="{{ base }}/{{ lang }}"
      tokens={tokens}
      groupLabel={(group: string) => headings[group] ?? group}
      label="Public link"
    />
  </div>
);
```

```hikari rust
let headings = |group: &str| match group {
    "contact" => "Contact details".to_string(),
    "url" => "Web address".to_string(),
    other => other.to_string(),
};
rsx! {
    div { style: "max-width:26rem",
        TemplateField {
            model_value: "{{ base }}/{{ lang }}".to_string(),
            tokens: vec![
                TemplateTokenDef { name: "email".to_string(), label: Some("Email".to_string()), description: Some("The address the message goes to".to_string()), group: Some("contact".to_string()) },
                TemplateTokenDef { name: "phone".to_string(), label: Some("Phone".to_string()), description: Some("E.164 number".to_string()), group: Some("contact".to_string()) },
                TemplateTokenDef { name: "base".to_string(), label: Some("Base URL".to_string()), description: Some("The site's public origin".to_string()), group: Some("url".to_string()) },
                TemplateTokenDef { name: "lang".to_string(), label: Some("Locale".to_string()), description: Some("Two-letter language tag".to_string()), group: Some("url".to_string()) },
            ],
            group_label: Some(std::rc::Rc::new(headings)),
            label: Some("Public link".to_string()),
            id: Some("public-link".to_string()),
        }
    }
}
```

## Etiqueta, pista, error y estados

`label` nombra el campo y apunta al editable, así que un clic en la leyenda lo enfoca; `hint` es la línea de ayuda atenuada y se oculta mientras se muestra un error; `error` añade la cara de error a la caja y su propia línea (una cadena vacía no es error). `disabled` descarta `contenteditable`, y `submitOnEnter` es la intención de enter cuando no hay una fila de sugerencia activa: el mismo contrato que la familia de campos.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkTemplateField, type HkTemplateTokenDef } from "@celestia-island/hikari";

const tokens: HkTemplateTokenDef[] = [
  { name: "slug", label: "Slug", description: "URL-safe name" },
  { name: "id", label: "Id", description: "Numeric identifier" },
];
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "26rem" };

export default () => (
  <div style={column}>
    <HkTemplateField modelValue="/posts/{{ slug }}" tokens={tokens} label="Path" hint="Literal text stays as typed." />
    <HkTemplateField modelValue="/posts/{{ slug " tokens={tokens} label="Path" error="A placeholder is not closed" />
    <HkTemplateField modelValue="/posts/{{ id }}" tokens={tokens} label="Path" disabled placeholder="/posts/{{ slug }}" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:26rem",
        TemplateField {
            model_value: "/posts/{{ slug }}".to_string(),
            tokens: vec![
                TemplateTokenDef { name: "slug".to_string(), label: Some("Slug".to_string()), description: Some("URL-safe name".to_string()), group: None },
                TemplateTokenDef { name: "id".to_string(), label: Some("Id".to_string()), description: Some("Numeric identifier".to_string()), group: None },
            ],
            label: Some("Path".to_string()),
            hint: Some("Literal text stays as typed.".to_string()),
            id: Some("path".to_string()),
        }
        TemplateField {
            model_value: "/posts/{{ slug ".to_string(),
            tokens: vec![
                TemplateTokenDef { name: "slug".to_string(), label: Some("Slug".to_string()), description: Some("URL-safe name".to_string()), group: None },
                TemplateTokenDef { name: "id".to_string(), label: Some("Id".to_string()), description: Some("Numeric identifier".to_string()), group: None },
            ],
            label: Some("Path".to_string()),
            error: Some("A placeholder is not closed".to_string()),
            id: Some("path-error".to_string()),
        }
        TemplateField {
            model_value: "/posts/{{ id }}".to_string(),
            tokens: vec![
                TemplateTokenDef { name: "slug".to_string(), label: Some("Slug".to_string()), description: Some("URL-safe name".to_string()), group: None },
                TemplateTokenDef { name: "id".to_string(), label: Some("Id".to_string()), description: Some("Numeric identifier".to_string()), group: None },
            ],
            label: Some("Path".to_string()),
            disabled: true,
            placeholder: "/posts/{{ slug }}".to_string(),
            id: Some("path-disabled".to_string()),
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
| `tokens` | `Array as PropType<readonly HkTemplateTokenDef[]>` | `() => []` | — |
| `label` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `Boolean` | `false` | — |
| `submitOnEnter` | `Function` | `undefined` | — |
| `groupLabel` | `Function as PropType<(group: string) => string>` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**Propiedades** — `TemplateField`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `model_value` | `String` | `String::new()` | The raw `{{ token }}` value, verbatim from storage (Vue `modelValue`, default ""). |
| `tokens` | `Vec<TemplateTokenDef>` | `Vec::new()` | Vocabulary offered by the panel + chip editor (Vue `tokens`, the shared `HkTemplateTokenDef` of `templateGrammar.ts` — the same `TemplateTokenDef` the read-only `TemplateText` renders from). |
| `label` | `Option<String>` | `None` | Field caption; points the label at the editable (label clicks focus, screen readers announce the field by name). |
| `hint` | `Option<String>` | `None` | Muted helper line under the field (hidden while an error shows). |
| `error` | `Option<String>` | `None` | Error line + the box's error face (an EMPTY string is no error, exactly Vue's truthiness). |
| `placeholder` | `String` | `String::new()` | The `:empty` placeholder of the editable (Vue `placeholder`, default ""). |
| `disabled` | `bool` | `false` | — |
| `submit_on_enter` | `Option<EventHandler<()>>` | `None` | Submit intent on Enter (when no suggestion row is active) — the same contract as `Input`. |
| `group_label` | `Option<Rc<dyn Fn(&str) -> String>>` | `None` | Maps a token's `group` key to the heading label shown over its run (Vue: the `groupLabel` FUNCTION prop). |
| `id` | `Option<String>` | `None` | Element id of the editable (Vue generates one with `useId`); also seeds the panel-rows / row ids. |
| `panel_anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect to anchor the vocabulary panel against (`feedback::popover::anchor_rect_from_element_id` measures one by id); `None` pins the popout to the nearest positioned ancestor. |
| `panel_offset` | `f64` | `6.0` | Gap between the field and the vocabulary panel (Vue: HkMenu's `offset` default 6). |
| `suggest_open` | `bool` | `false` | Vocabulary panel visibility (Vue: `suggestOpen`). |
| `suggest_query` | `String` | `String::new()` | The typed identifier inside the live `{{ query` trigger (Vue: `suggestQuery`) — the panel's filter input. |
| `suggest_active` | `i32` | `0` | The panel's keyboard cursor: an index into the FILTERED rows (Vue: `suggestActive`). |
| `trigger` | `Option<TemplateFieldTrigger>` | `None` | The live trigger's serialized span (Vue: `triggerRange`) — what a pick replaces. |
| `editor_open` | `bool` | `false` | Chip editor visibility (Vue: `editorOpen`). |
| `editor_chip` | `Option<usize>` | `None` | The chip the editor edits, by token-segment index (Vue holds the DOM element). |
| `editor_token` | `String` | `String::new()` | The token name the editor shows (Vue: `editorToken`). |
| `editor_query` | `String` | `String::new()` | The editor's search query (Vue: `editorQuery`). |
| `onupdate_model_value` | `Option<EventHandler<String>>` | `None` | Vue: `update:modelValue` — the full next value. |
| `oncaret` | `Option<EventHandler<usize>>` | `None` | The caret writer: every pick / apply / remove emits the serialized offset editing resumes at (Vue parks the caret itself; see the header's engine delta). |
| `on_input` | `Option<EventHandler<InputEvent>>` | `None` | The editable's RAW input event, forwarded untouched — the host normalizes through the pure algebra and writes `model_value` back (see the header's engine delta). |
| `on_suggest_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired panel state (Vue: HkMenu's `update:open`). |
| `on_suggest_active` | `Option<EventHandler<i32>>` | `None` | The keyboard cursor's writer (Vue: the local `suggestActive` writes). |
| `on_editor_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired editor state (Vue: HPopover's `update:modelValue`). |
| `on_editor_chip` | `Option<EventHandler<Option<usize>>>` | `None` | The edited chip's writer (Vue: the local `editorChip` ref writes; `None` on close). |
| `on_editor_token` | `Option<EventHandler<String>>` | `None` | The edited token name's writer (Vue: the local `editorToken` writes). |
| `on_editor_query` | `Option<EventHandler<String>>` | `None` | The editor search's writer (Vue: the local `editorQuery` writes). |

<!-- api:end -->

## Accesibilidad

- El editable es un `role="textbox"` con `aria-multiline="false"`; el `for` / `id` de la leyenda apunta a él, así que el campo se anuncia por su nombre y un clic en la leyenda lo enfoca.
- Mientras el panel de vocabulario está abierto el editable publica `aria-haspopup="menu"`, `aria-expanded` y `aria-owns` (las filas del popup fuera del flujo pasan a ser descendientes virtuales), y la fila resaltada se expone como `aria-activedescendant`: las teclas de flecha se anuncian sin sacar el foco del DOM del campo.
- Los chips son `contenteditable="false"` y el valor guardado se serializa desde el `data-raw` de cada chip, así que la entrada por voz y la composición IME editan alrededor de un chip en lugar de partirlo.
- `error` se renderiza como su propia línea bajo la caja, y la caja toma la cara de error; `hint` se aparta mientras se muestra un error.

## Componentes relacionados

- [HkTemplateText](./template-text.md) — el renderizado de solo lectura de la misma gramática de plantillas.
- [HkTagInput](./tag-input.md) — un campo de etiquetas ordenado con un catálogo consultable.
- [HkMoneyInput](./money-input.md) — un importe monetario sobre texto decimal canónico.
- [HkTokenInput](./token-input.md) — un presupuesto de tokens con un selector de unidad.
