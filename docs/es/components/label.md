---
title: Label Etiqueta
icon: type-outline
component:
  layer: layer1
  group: typography
  order: 50
  vue: HkLabel
  rust: Label
---

# Label Etiqueta

`HkLabel` es la cáscara unificada de etiqueta y texto: un `span.hk-label.hk-label-{size}` en el que todo control que muestra una posición de etiqueta escribe sus palabras —filas de casillas, filas de botones de opción, filas de conmutadores, y la línea de acuerdo bajo un formulario de inicio de sesión—. El texto simple pasa por `text`; algo más rico (un enlace dentro de un acuerdo, un icono, énfasis mezclado) pasa por el slot predeterminado. Ambos recaen en la misma cáscara, así que un simple «Remember login» y un acuerdo con un enlace clicable se leen con la misma fuente, tamaño y color.

- Una leyenda *encima de un campo* es la prop `label` propia del campo: véase [HkInput](./input.md); `HkLabel` es el texto de un control que ya tiene su caja.
- Una etiqueta que nombra el contenido de todo un panel es un título, no esta cáscara.
- Un chip de descarte es [Tag](./tag.md); la cáscara no lleva recurso de cerrar.

## Importación

```tsx
import { HkLabel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Label, LabelSize
use hikari_components::prelude::*; // rsx!, VNode, empty_vnode
```

La forma en Rust es una función simple, `Label(LabelProps { … })`. Como la forma de Vue, no renderiza absolutamente nada cuando no tiene ni `text` ni contenido de slot, y el slot gana sobre `text` cuando ambos están presentes.

Ambas formas están en la raíz del crate y en el prelude, así que los ejemplos compilan con las importaciones glob de la propia biblioteca y sin línea de importación adicional.

## Tamaños

Tres escalones, transportados por `hk-label-sm` / `hk-label-md` / `hk-label-lg`: `sm` es el escalón extrapequeño de la hoja, `md` (el predeterminado) el escalón base y `lg` el escalón medio. El tamaño solo cambia el tamaño de fuente: la altura de línea y la tinta se quedan de la regla base, así que una fila de tamaños mezclados en una línea conserva una línea base común.

```hikari tsx
import { HkLabel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkLabel text="Small label" size="sm" />
    <HkLabel text="Medium label" />
    <HkLabel text="Large label" size="lg" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px",
        Label { text: Some("Small label".to_string()),
            size: LabelSize::Sm
        }
        Label { text: Some("Medium label".to_string()) }
        Label { text: Some("Large label".to_string()),
            size: LabelSize::Lg
        }
    }
}
```

## Texto o slot

`text` es la vía de texto plano: se escapa y se escribe dentro de la cáscara, así que una cadena de traducción o un nombre de usuario puede entrar sin analizar marcado. El slot predeterminado es la vía rica: enlaces, iconos, varios tramos con énfasis distinto; la cáscara conserva su tipografía en cualquier caso, que es todo el propósito de tener un solo componente de etiqueta.

```hikari tsx
import { HkLabel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "8px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkLabel text="Remember login" />
    <HkLabel>
      I have read and agree to the <a href="#terms">User Agreement</a>
    </HkLabel>
    <HkLabel size="md">
      Prices include tax. <strong>Final amount</strong> is shown at checkout.
    </HkLabel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:420px",
        Label { text: Some("Remember login".to_string()) }
        Label {
            "I have read and agree to the "
            a { href: "#terms", "User Agreement" }
        }
        Label { size: LabelSize::Sm,
            "Prices include tax. "
            strong { "Final amount" }
            " is shown at checkout."
        }
    }
}
```

El enlace del segundo bloque es el único elemento rico sancionado: la hoja colorea las anclas con el acento primario y las subraya al pasar por encima y al enfocar, así que un enlace de acuerdo es visiblemente interactivo sin CSS del host. En Rust, un bloque solo con slot y sin `text` pasa la vaciedad al estilo `empty_vnode()` por la misma comprobación de «ninguno presente»: la cáscara se renderiza cuando hay contenido.

## Estado vacío

Sin `text` ni contenido de slot el componente no renderiza **nada**: Vue devuelve `null` desde su función de renderizado y el espejo de Rust devuelve un vnode vacío. Eso es deliberado: un slot de etiqueta que un padre rellena condicionalmente (al estilo `v-if`) no deja una caja vacía detrás, ni un margen perdido, ni un `<span>` anónimo que una disposición cuente.

```hikari tsx
import { HkLabel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkLabel text="Visible" />
    <HkLabel />
    <HkLabel text="" />
    <HkLabel size="sm" />
    <span>kept on one line</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center",
        Label { text: Some("Visible".to_string()) }
        Label {}
        Label { text: Some(String::new()) }
        Label { size: LabelSize::Sm }
        span { "kept on one line" }
    }
}
```

Una cadena vacía cuenta como ausente en ambos lados (Vue comprueba `!!props.text`, el espejo comprueba `!text.is_empty()`), así que `text=""` y ninguna `text` se comportan igual.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `text` | `String` | `undefined` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

### Rust

**Propiedades** — `Label`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `text` | `Option<String>` | `None` | Plain-text label; rendered as-is (escaped) inside the shell. |
| `size` | `LabelSize` | `LabelSize::Md` | — |
| `children` | `Element` | `(empty)` | Rich content (links/icons/emphasis) — wins over `text` when present (Vue: `hasSlot ? slots.default!() : props.text`). |

<!-- api:end -->

## Accesibilidad

- La cáscara es un `<span>`: no es un elemento label y no es enfocable. No hace clicable una casilla ni un conmutador, y **no** está asociada al control que tiene al lado. Un control que deba etiquetarse por su texto necesita un `<label>` real (o su propio `aria-labelledby` apuntando a la cáscara) alrededor o al lado de la cáscara: los controles del sistema de diseño reciben ese cableado en su propio componente.
- Mantenga el texto visible como nombre del control: los lectores de pantalla leen el texto dentro de la cáscara en orden de documento, así que un enlace dentro de un acuerdo es alcanzable y se anuncia como enlace mientras el resto de la frase se lee como texto.
- No use la cáscara para un título ni para la leyenda de un referente: no lleva rol de título, así que una página construida solo con etiquetas no tiene esquema. Use un título real y deje que la tipografía siga a la página.
- El tamaño es solo visual; los tres escalones se leen a sus propios tamaños, así que una etiqueta `sm` sigue siendo un nombre completo, pero una fila `sm` en una superficie táctil da un objetivo de toque más pequeño para el control que nombra. Empareje `sm` con una altura de fila generosa y no con un control pequeño.

## Componentes relacionados

- [HkInput](./input.md) — el campo cuya leyenda es un `<label>` real, y el contraste con lo que esta cáscara no hace.
- [HkIcon](./icon.md) — un glifo que viaja dentro del slot de una etiqueta.
- [HkKbd](./kbd.md) — la pista de atajo que se sitúa al final de esas mismas filas.
- [Tag](./tag.md) — un chip, para tokens en lugar de texto de etiqueta.
