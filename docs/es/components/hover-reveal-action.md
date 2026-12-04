---
title: HoverRevealAction Acción revelada al pasar por encima
icon: eye-closed
component:
  layer: layer1
  group: buttons
  order: 90
  vue: HkHoverRevealAction
  rust: HoverRevealAction
---

# HoverRevealAction Acción revelada al pasar por encima

`HkHoverRevealAction` mantiene las acciones secundarias de una fila fuera de la vista hasta que se quieren: el contenido del host se sitúa en el slot predeterminado como lo haría siempre, y un slot de extensión —un grupo en línea de botones de icono— se desliza a su lado cuando la fila se pasa por encima, se pulsa o se enfoca. En reposo nada de la extensión es visible ni clicable.

- Un segundo control que empuja el control principal a un lado dentro de una misma superficie de botón es [HkSupplementInset](./supplement-inset.md); este componente superpone su extensión sobre lo que siga al host.
- Las acciones que siempre están visibles son [HkIconButton](./icon-button.md)s simples.

## Importación

```tsx
import { HkHoverRevealAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // HoverRevealAction, HoverRevealPlacement, …
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## Pasar por encima para revelar

El slot predeterminado es el host; el slot `extension` es el grupo que aparece. El elemento raíz es un `span` salvo que `as` nombre otra etiqueta. Pase por encima de la fila —o tabule hasta ella— y las dos acciones se deslizan por la derecha; aleje el puntero y se van tras un breve retardo. La forma de Rust renderiza una foto fija, así que los ejemplos que muestran la extensión usan `forceRevealed` abajo.

```hikari tsx
import { HkHoverRevealAction, HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = {
  display: "flex",
  gap: "12px",
  alignItems: "center",
  padding: "8px 12px",
  border: "1px solid #e4e4e7",
  borderRadius: "6px",
  maxWidth: "420px",
};

export default () => (
  <div style={row}>
    <HkHoverRevealAction
      v-slots={{
        default: () => <span>budget-2026.tsv · 24 KB</span>,
        extension: () => (
          <>
            <HkIconButton icon="Copy" size={24} aria-label="Copy name" />
            <HkIconButton icon="Pencil" size={24} aria-label="Rename" />
          </>
        ),
      }}
    />
  </div>
);
```

## Posicionamiento

`placement` elige el lado por el que se desliza la extensión: `right` (el predeterminado), `left`, `top` o `bottom`. `forceRevealed` fija la extensión: mientras está definido el temporizador de ocultar nunca corre, así que el grupo se queda una vez que ha aparecido. La instantánea de Rust lo aplica en el renderizado y muestra las cuatro extensiones abiertas; en la vista previa de Vue, pase por encima de una fila para ver su dirección. En la forma de Vue el slot `extension` recibe además `{ revealed }`, por si el grupo necesita saber si está en pantalla.

```hikari tsx
import { HkHoverRevealAction, HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "flex", flexDirection: "column", gap: "48px", alignItems: "flex-start" };
const row: CSSProperties = {
  display: "flex",
  gap: "12px",
  alignItems: "center",
  padding: "8px 12px",
  border: "1px solid #e4e4e7",
  borderRadius: "6px",
};
const placements = [
  { placement: "right", caption: "Expands to the right (the default)" },
  { placement: "left", caption: "Expands to the left" },
  { placement: "top", caption: "Expands upward" },
  { placement: "bottom", caption: "Expands downward" },
] as const;

export default () => (
  <div style={column}>
    {placements.map(({ placement, caption }) => (
      <div key={placement} style={row}>
        <HkHoverRevealAction
          placement={placement}
          forceRevealed
          v-slots={{
            default: () => <span>{caption}</span>,
            extension: () => <HkIconButton icon="Pencil" size={24} aria-label="Edit" />,
          }}
        />
      </div>
    ))}
  </div>
);
```

```hikari rust
let edit = || rsx! {
    IconButton { icon: Some(MdiIcon::Pencil), size: IconButtonSize::S24, aria_label: Some("Edit".to_string()) }
};
rsx! {
    div { style: "display:flex;flex-direction:column;gap:48px;align-items:flex-start",
        div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px",
            HoverRevealAction {
                force_revealed: true,
                main: rsx! { span { "Expands to the right (the default)" } },
                extension: Some(edit()),
            }
        }
        div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px",
            HoverRevealAction {
                placement: HoverRevealPlacement::Left,
                force_revealed: true,
                main: rsx! { span { "Expands to the left" } },
                extension: Some(edit()),
            }
        }
        div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px",
            HoverRevealAction {
                placement: HoverRevealPlacement::Top,
                force_revealed: true,
                main: rsx! { span { "Expands upward" } },
                extension: Some(edit()),
            }
        }
        div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px",
            HoverRevealAction {
                placement: HoverRevealPlacement::Bottom,
                force_revealed: true,
                main: rsx! { span { "Expands downward" } },
                extension: Some(edit()),
            }
        }
    }
}
```

## Temporización y táctil

`hideDelay` es cuánto permanece la extensión después de que el puntero se va (140ms por defecto). En un dispositivo táctil no hay hover: con `touchRevealMode="tap"` cualquier toque la revela y permanece `touchHideDelay`; con `"longpress"` el dedo debe reposar antes `longPressDelay`, así que los toques y deslizamientos ocasionales nunca hacen parpadear las acciones.

```hikari tsx
import { HkHoverRevealAction, HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = {
  display: "flex",
  gap: "12px",
  alignItems: "center",
  padding: "8px 12px",
  border: "1px solid #e4e4e7",
  borderRadius: "6px",
  maxWidth: "420px",
};

export default () => (
  <div style={row}>
    <HkHoverRevealAction
      hideDelay={400}
      touchRevealMode="longpress"
      longPressDelay={600}
      forceRevealed
      v-slots={{
        default: () => <span>Press and hold on a touch screen</span>,
        extension: () => <HkIconButton icon="Pencil" size={24} aria-label="Edit" />,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px;max-width:420px",
        HoverRevealAction {
            hide_delay: 400.0,
            touch_reveal_mode: HoverRevealTouchMode::LongPress,
            long_press_delay: 600.0,
            force_revealed: true,
            main: rsx! { span { "Press and hold on a touch screen" } },
            extension: Some(rsx! {
                IconButton { icon: Some(MdiIcon::Pencil), size: IconButtonSize::S24, aria_label: Some("Edit".to_string()) }
            }),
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
| `hideDelay` | `Number` | `140` | — |
| `touchHideDelay` | `Number` | `3000` | — |
| `touchRevealMode` | <code>String as PropType&lt;"tap" &#124; "longpress"&gt;</code> | `"tap"` | — |
| `longPressDelay` | `Number` | `500` | — |
| `as` | `String` | `"span"` | — |
| `placement` | `String as PropType<HoverRevealPlacement>` | `"right"` | — |
| `forceRevealed` | `Boolean` | `false` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `revealChange` | `boolean` |

### Rust

**Propiedades** — `HoverRevealAction`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `hide_delay` | `f64` | `140.0` | Mouse-leave hide delay in ms (Vue default 140). |
| `touch_hide_delay` | `f64` | `3000.0` | How long a touch-revealed extension lingers after the finger lifts (Vue default 3000). |
| `touch_reveal_mode` | `HoverRevealTouchMode` | `HoverRevealTouchMode::Tap` | When a touch reveals the extension (Vue default `tap`). |
| `long_press_delay` | `f64` | `500.0` | Rest duration before a `longpress` reveal fires (Vue default 500). |
| `as_tag` | `String` | `"span".to_string()` | The host tag (Vue prop `as`, default `"span"`). |
| `placement` | `HoverRevealPlacement` | `HoverRevealPlacement::Right` | Placement side of the extension (Vue default `right`). |
| `force_revealed` | `bool` | `false` | Pin the extension open (Vue default false). |
| `main` | `Element` | `(empty)` | The main slot. |
| `extension` | `Option<Element>` | `None` | The extension slot (the revealed action cluster). |
| `on_reveal_change` | `Option<EventHandler<bool>>` | `None` | Vue's `revealChange` emit. |

<!-- api:end -->

## Notas

- `revealChange` informa de cada transición con el nuevo estado, para un host que necesite saber cuándo el grupo está en pantalla.
- En la forma de Vue `forceRevealed` se aplica cuando cambia, no cuando el componente se monta con él: una fila que se monta fijada se revela con su primer hover y se queda abierta a partir de ahí.
- El espejo de Rust guarda su estado en el nodo del DOM en lugar de en props, y solo vincula la familia de ratón: los controles táctiles los lee un host que gobierna él mismo la máquina táctil exportada.
- La extensión es `pointer-events: none` hasta que se revela, así que un clic nunca recae sobre una acción invisible.

## Accesibilidad

- Los usuarios de teclado obtienen la extensión mediante `:focus-within`: tabular hacia el host la revela antes de que el foco se mueva hacia dentro.
- No esconda tras el hover la única forma de alcanzar una acción: en una pantalla táctil no hay hover, así que ofrezca las mismas acciones también en un menú, o mantenga `touchRevealMode="tap"`.

## Componentes relacionados

- [HkIconButton](./icon-button.md) — el contenido habitual del slot de extensión.
- [HkSupplementInset](./supplement-inset.md) — un control complementario dentro de una superficie de botón.
