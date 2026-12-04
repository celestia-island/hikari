---
title: Button Botón
icon: rectangle-horizontal
component:
  layer: layer1
  group: buttons
  order: 10
  vue: HkButton
  rust: Button
---

# Button Botón

`HkButton` es el botón canónico del sistema de diseño: un elemento `<button>` nativo con cinco variantes semánticas, cuatro escalones de tamaño, un glifo inicial o final opcional, un chip de atajo de teclado, un estado de ocupado y un nombre accesible. Recurra a él siempre que el usuario dispare una acción: el envío de un formulario, el pie de un diálogo, un comando de una barra de herramientas.

- Para un disparador solo de icono en una fila de cromo densa, use [HkIconButton](./icon-button.md): la misma familia en una huella cuadrada.
- Para la única acción principal flotante de una página, use [HkFab](./fab.md).
- Para un recurso discontinuo de «añadir uno más», use [HkAddTile](./add-tile.md).

## Importación

```tsx
import { HkButton } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Button, ButtonVariant, ButtonSize
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

La forma en Rust es una función simple, `Button(ButtonProps { … })`. Dentro de `rsx!` toda prop puede omitirse (una prop omitida toma su valor predeterminado) y los hijos del componente llenan su slot predeterminado. Los ejemplos de abajo omiten las importaciones que la página acaba de mostrar.

## Variantes

La variante elige la tinta y el relleno: `primary` (la predeterminada) para la única acción principal de una superficie, `secondary` para acompañantes de una acción principal, `outline` para una acción enmarcada más discreta, `ghost` para una acción que se sitúa dentro de otro contenido, y `danger` para una acción destructiva.

```hikari tsx
import { HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkButton variant="primary">Primary</HkButton>
    <HkButton variant="secondary">Secondary</HkButton>
    <HkButton variant="outline">Outline</HkButton>
    <HkButton variant="ghost">Ghost</HkButton>
    <HkButton variant="danger">Danger</HkButton>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        Button { variant: ButtonVariant::Primary, "Primary" }
        Button { variant: ButtonVariant::Secondary, "Secondary" }
        Button { variant: ButtonVariant::Outline, "Outline" }
        Button { variant: ButtonVariant::Ghost, "Ghost" }
        Button { variant: ButtonVariant::Danger, "Danger" }
    }
}
```

## Tamaños

Cuatro escalones, `xs` / `sm` / `md` / `lg`; `md` es el predeterminado. El escalón fija el relleno, la altura mínima y el tamaño de fuente; el glifo se queda en 16px en todos los escalones.

```hikari tsx
import { HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkButton size="xs">Extra small</HkButton>
    <HkButton size="sm">Small</HkButton>
    <HkButton size="md">Medium</HkButton>
    <HkButton size="lg">Large</HkButton>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        Button { size: ButtonSize::Xs, "Extra small" }
        Button { size: ButtonSize::Sm, "Small" }
        Button { size: ButtonSize::Md, "Medium" }
        Button { size: ButtonSize::Lg, "Large" }
    }
}
```

## Glifos, etiquetas y atajos

`icon` y `suffix` ponen un glifo de 16px antes y después de la leyenda, y `shortcut` renderiza un chip `kbd` al final. Un botón que lleva un glifo pero ningún texto colapsa al mismo cuadrado que un botón de icono. Pase `label` en lugar de un slot predeterminado cuando la leyenda deba servir también de nombre accesible, lo cual debe hacer con `collapseLabel`, el punto de ruptura por debajo del cual la etiqueta visible desaparece.

En la forma de Vue `icon` y `suffix` son nombres del registro (nombres de exportación de lucide como `"Plus"`); en la forma de Rust son slots de elemento, así que el ejemplo pasa el propio `Icon` del crate.

```hikari tsx
import { HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkButton icon="Plus" label="New document" />
    <HkButton label="Continue" suffix="ArrowRight" />
    <HkButton shortcut="Ctrl+K" label="Search" />
    <HkButton icon="Check" label="Done" variant="outline" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        Button {
            icon: Some(rsx! { Icon { icon: MdiIcon::Plus, size: 16 } }),
            label: Some("New document".to_string()),
        }
        Button {
            label: Some("Continue".to_string()),
            suffix: Some(rsx! { Icon { icon: MdiIcon::ArrowRight, size: 16 } }),
        }
        Button { shortcut: Some("Ctrl+K".to_string()), label: Some("Search".to_string()) }
        Button {
            variant: ButtonVariant::Outline,
            icon: Some(rsx! { Icon { icon: MdiIcon::Check, size: 16 } }),
            label: Some("Done".to_string()),
        }
    }
}
```

## Estados

`loading` sustituye el glifo por un anillo, fija `aria-busy` y deshabilita el botón manteniéndolo montado; `disabled` es el estado deshabilitado nativo; `block` estira el botón a todo el ancho de su contenedor.

```hikari tsx
import { HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };
const full: CSSProperties = { width: "100%" };

export default () => (
  <div style={row}>
    <HkButton loading label="Saving" />
    <HkButton disabled label="Disabled" />
    <HkButton variant="outline" disabled label="Unavailable" />
    <div style={full}>
      <HkButton block label="Full width" />
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        Button { loading: true, label: Some("Saving".to_string()) }
        Button { disabled: true, label: Some("Disabled".to_string()) }
        Button { variant: ButtonVariant::Outline, disabled: true, label: Some("Unavailable".to_string()) }
        div { style: "width:100%",
            Button { block: true, label: Some("Full width".to_string()) }
        }
    }
}
```

## Interacción

El evento `click` transporta el `MouseEvent` nativo. El ejemplo cuenta pulsaciones; la forma de Rust no tiene instantánea aquí porque una instantánea es una foto fija: nunca ejecuta un manejador de eventos. `onclick` es la prop de Rust que recibe el mismo evento.

```hikari tsx
import { ref } from "vue";
import { HkButton } from "@celestia-island/hikari";

export default () => {
  const count = ref(0);
  return (
    <HkButton
      onClick={() => {
        count.value += 1;
      }}
    >
      Clicked {count.value} {count.value === 1 ? "time" : "times"}
    </HkButton>
  );
};
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `variant` | `String as PropType<ButtonVariant>` | `"primary"` | — |
| `size` | `String as PropType<ButtonSize>` | `"md"` | — |
| `loading` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `block` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `shortcut` | `String` | `undefined` | — |
| `icon` | `String` | `undefined` | — |
| `suffix` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `collapseLabel` | `String as PropType<ButtonLabelCollapse>` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**Propiedades** — `Button`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `variant` | `ButtonVariant` | `ButtonVariant::Primary` | Semantic variant (`hk-btn-{variant}`); also the ink/fill pair. |
| `size` | `ButtonSize` | `ButtonSize::Md` | Size step (`hk-btn-{size}`). |
| `loading` | `bool` | `false` | Busy state: renders the SMIL ring, hides the prefix glyph and forces `disabled` (Vue: <code>disabled &#124;&#124; loading</code>) while keeping the button mounted and `aria-busy`. |
| `disabled` | `bool` | `false` | Native `disabled` (plus `loading`, which disables as well). |
| `block` | `bool` | `false` | Full-width presentation (`hk-btn-block`); also suppresses the label-collapse class (a full-width button has nothing to collapse into). |
| `aria_label` | `Option<String>` | `None` | Accessible name override; when unset the `label` text is used (Vue: `ariaLabel ?? label`). |
| `label` | `Option<String>` | `None` | Plain-text label rendered in `.hk-btn-label` after the glyph. |
| `collapse_label` | `Option<ButtonLabelCollapse>` | `None` | Breakpoint below which the label hides and the button collapses to the icon-only square. |
| `shortcut` | `Option<String>` | `None` | Keyboard shortcut hint, rendered as `HKbd` (`size: sm`) in a trailing chip. |
| `icon` | `Option<Element>` | `None` | Prefix glyph slot, rendered inside `.hk-btn-icon` and hidden while `loading` (Vue: the `icon` name prop through `HIcon`; see the file header delta). |
| `suffix` | `Option<Element>` | `None` | Suffix glyph slot, rendered inside `.hk-btn-suffix` (stays visible while loading, like Vue). |
| `children` | `Element` | `(empty)` | Default slot: the button body when no `label` text is given. |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | Click handler (Vue: the `click` emit). |
| `onmouseenter` | `Option<EventHandler<MouseEvent>>` | `None` | Pointer-enter handler on the root `<button>` (Vue: an `onMouseenter` listener reaches the root through the `$attrs` fallthrough). |
| `onmouseleave` | `Option<EventHandler<MouseEvent>>` | `None` | Pointer-leave handler on the root `<button>` (Vue: `onMouseleave` through the fallthrough). |
| `attrs` | `Vec<(String, String)>` | `[]` | Attributes set on the root `<button>` by name, after the component's own: `title`, `id`, `form`, `data-*`, `aria-*`, test hooks (Vue: the `$attrs` fallthrough). |
| `class` | `String` | `""` | Extra class appended after the whole `.hk-btn*` family (Vue merges `attrs.class` last). |
| `style` | `String` | `""` | Host `style` attribute (Vue: <code>attrs.style &#124;&#124; undefined</code> — omitted when empty). |
| `button_type` | `String` | `"button".to_string()` | `type` attribute (Vue: <code>attrs.type &#124;&#124; "button"</code>). |
| `autofocus` | `bool` | `false` | Autofocus attribute (Vue: attrs passthrough). |

<!-- api:end -->

## Accesibilidad

- El botón es un `<button>` real: es enfocable y reacciona a Enter y Espacio. Su nombre accesible es la prop `ariaLabel`, si no la prop `label`, si no el texto del slot predeterminado.
- Un botón solo de icono necesita un `ariaLabel` explícito: un glifo solo no nombra nada.
- Mientras está `loading` el botón publica `aria-busy="true"` y el atributo nativo `disabled`, así que la tecnología de asistencia anuncia el estado de ocupado en lugar de un control que desaparece.
- Con `collapseLabel` la etiqueta visible desaparece por debajo del punto de ruptura pero `label` sigue siendo el nombre accesible.

## Componentes relacionados

- [HkIconButton](./icon-button.md) — el miembro cuadrado y solo de icono de la familia.
- [HkFab](./fab.md) — el botón de acción flotante, con un marcador de acciones opcional.
- [HkAuthSubmitButton](./auth-submit-button.md) — un botón de bloque que ejecuta el ciclo de vida del desafío de inicio de sesión.
- [HkSupplementInset](./supplement-inset.md) — una superficie de botón con un control secundario revelado al pasar por encima.
