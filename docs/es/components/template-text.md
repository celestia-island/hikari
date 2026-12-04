---
title: TemplateText Texto de plantilla
icon: file-braces
component:
  layer: layer1
  group: text-inputs
  order: 110
  vue: HkTemplateText
  rust: TemplateText
---

# TemplateText Texto de plantilla

`HkTemplateText` es la mitad de solo lectura de las superficies de plantillas de relleno: una plantilla `{{ token }}` se renderiza como sus tramos de texto literal más un chip en línea por token, así que una plantilla guardada se lee en una fila, una tarjeta o una vista de detalle exactamente como se lee en el editor que la produjo. El renderizado es pura visualización: el análisis y la serialización de la gramática son inversos exactos byte a byte, así que nada de lo mostrado aquí reescribe jamás lo que guarda el almacenamiento.

- La contrapartida editable es [HkTemplateField](./template-field.md); ambas comparten una gramática y un estilo de chip.
- Una cadena simple sin marcadores no necesita ningún componente.

## Importación

```tsx
import { HkTemplateText, type HkTemplateTokenDef } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TemplateText, TemplateTokenDef
use hikari_components::prelude::*; // rsx!, VNode
```

## Texto literal y chips

Solo `{{ word }}` con un identificador pelado dentro —`[A-Za-z0-9_]`— es un token; todo lo demás se queda como texto literal, así que una gramática de motor más rica nunca se reescribe en silencio por el mero hecho de renderizar a través de este componente. Un chip siempre escribe la forma canónica `{{ name }}`, sea cual sea el espaciado que usara el valor guardado.

```hikari tsx
import { HkTemplateText, type HkTemplateTokenDef } from "@celestia-island/hikari";

const tokens: HkTemplateTokenDef[] = [
  { name: "email", label: "Email", description: "The address the message goes to" },
  { name: "md5_email", label: "Email hash", description: "Lower-case MD5 of the address" },
];

export default () => (
  <HkTemplateText content="Hi {{email}}, your key is {{ md5_email }}." tokens={tokens} />
);
```

```hikari rust
let tokens = vec![
    TemplateTokenDef {
        name: "email".to_string(),
        label: Some("Email".to_string()),
        description: Some("The address the message goes to".to_string()),
        group: None,
    },
    TemplateTokenDef {
        name: "md5_email".to_string(),
        label: Some("Email hash".to_string()),
        description: Some("Lower-case MD5 of the address".to_string()),
        group: None,
    },
];
rsx! {
    TemplateText { content: "Hi {{email}}, your key is {{ md5_email }}.".to_string(), tokens: tokens }
}
```

La `description` del vocabulario pasa a ser el `title` del chip, así que una fila renderizada se sigue explicando al pasar por encima. `label` y `group` son campos del lado del menú; la vía de solo lectura nunca los renderiza.

## Tokens desconocidos y multilínea

Un token fuera del vocabulario también se convierte en chip, marcado con `data-unknown`: un renderizador no debe ocultar en silencio un valor que no entiende. `multiline` cambia el tramo en línea por un bloque envolvente, que es lo que necesitan las URLs largas en una columna estrecha.

```hikari tsx
import { HkTemplateText, type HkTemplateTokenDef } from "@celestia-island/hikari";

const tokens: HkTemplateTokenDef[] = [
  { name: "base", label: "Base URL", description: "The site's public origin" },
  { name: "lang", label: "Locale", description: "Two-letter language tag" },
];

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "22rem" }}>
    <HkTemplateText content="{{ base }}/{{ lang }}/{{ path }}" tokens={tokens} />
    <HkTemplateText content="{{ base }}/very/long/path/{{ lang }}/index" tokens={tokens} multiline />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:22rem",
        TemplateText {
            content: "{{ base }}/{{ lang }}/{{ path }}".to_string(),
            tokens: vec![
                TemplateTokenDef { name: "base".to_string(), label: Some("Base URL".to_string()), description: Some("The site's public origin".to_string()), group: None },
                TemplateTokenDef { name: "lang".to_string(), label: Some("Locale".to_string()), description: Some("Two-letter language tag".to_string()), group: None },
            ],
            multiline: false,
        }
        TemplateText {
            content: "{{ base }}/very/long/path/{{ lang }}/index".to_string(),
            tokens: vec![
                TemplateTokenDef { name: "base".to_string(), label: Some("Base URL".to_string()), description: Some("The site's public origin".to_string()), group: None },
                TemplateTokenDef { name: "lang".to_string(), label: Some("Locale".to_string()), description: Some("Two-letter language tag".to_string()), group: None },
            ],
            multiline: true,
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
| `content` | `String` | — | ✓ |
| `tokens` | `Array as PropType<readonly HkTemplateTokenDef[]>` | `() => []` | — |
| `multiline` | `Boolean` | `false` | — |

### Rust

**Propiedades** — `TemplateText`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `content` | `String` | `""` | The raw template string, verbatim from storage (Vue: `content`, required there; `""` here parses to an empty shell). |
| `tokens` | `Vec<TemplateTokenDef>` | `[]` | Vocabulary for descriptions / unknown marking. |
| `multiline` | `bool` | `false` | Wrap as a block (long URLs in narrow columns) instead of one inline run — the shell's `data-multiline`. |

<!-- api:end -->

## Accesibilidad

- El componente renderiza texto en línea más chips no interactivos, así que no añade parada de foco ni rol: se lee como parte de la frase circundante, que es lo que una vista previa necesita.
- El texto del chip es la grafía canónica `{{ name }}`, y su `title` transporta la descripción del vocabulario: el hover y la tecnología de asistencia reciben la misma explicación.
- Un token desconocido sigue visible y marcado en lugar de oculto, así que una plantilla con un marcador obsoleto es legible como rota en lugar de leerse en silencio como completa.

## Componentes relacionados

- [HkTemplateField](./template-field.md) — la mitad editable: los mismos chips, con un panel de vocabulario y un editor de chips.
- [HkTagInput](./tag-input.md) — un campo de etiquetas sobre un array de claves ordenado.
- [HkMoneyInput](./money-input.md) — un importe monetario sobre texto decimal canónico.
