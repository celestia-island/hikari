---
title: Fab Botón de acción flotante
icon: plus
component:
  layer: layer1
  group: buttons
  order: 40
  vue: HkFab
  rust: Fab
---

# Fab Botón de acción flotante

`HkFab` es el botón de acción flotante: un disparador redondo y anclado para la única acción principal de una superficie, con un marcador de acciones opcional de miniacciones etiquetadas que se despliegan desde él. Se posiciona solo con CSS: `positioning` y `corner` eligen la esquina del ancestro posicionado más cercano (o de la ventana), y `offsetX` / `offsetY` afinan los sangrados.

- Las acciones corrientes de una página pertenecen a su barra de herramientas o a su pie como [Button](./button.md)s; el fab se reserva para la única acción que está disponible desde cualquier punto de la superficie.
- Una acción solo de icono dentro de una fila es un [HkIconButton](./icon-button.md), que no está anclado y no tiene marcador.

## Importación

```tsx
import { HkFab, type HFabAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Fab, FabSize, FabCorner, FabAction, …
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## Tamaños y variantes

Tres tamaños —`sm`, `md` (el predeterminado), `lg`— y dos tintas: `glass`, la superficie translúcida predeterminada, y `primary`, rellena con el color primario. Cada escenario de abajo es una caja posicionada, así que el fab se ancla al escenario en lugar de a la página.

```hikari tsx
import { HkFab } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px" };
const stage: CSSProperties = {
  position: "relative",
  height: "180px",
  flex: "1 1 0",
  minWidth: "140px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};

export default () => (
  <div style={row}>
    <div style={stage}>
      <HkFab icon="Plus" aria-label="Add" size="sm" />
    </div>
    <div style={stage}>
      <HkFab icon="Plus" aria-label="Add" />
    </div>
    <div style={stage}>
      <HkFab icon="Plus" aria-label="Add" size="lg" />
    </div>
    <div style={stage}>
      <HkFab icon="Plus" aria-label="Add" variant="primary" />
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px",
        div { style: "position:relative;height:180px;flex:1 1 0;min-width:140px;border:1px dashed #a1a1aa;border-radius:8px",
            Fab { icon: Some(MdiIcon::Plus), aria_label: "Add".to_string(), size: FabSize::Sm }
        }
        div { style: "position:relative;height:180px;flex:1 1 0;min-width:140px;border:1px dashed #a1a1aa;border-radius:8px",
            Fab { icon: Some(MdiIcon::Plus), aria_label: "Add".to_string() }
        }
        div { style: "position:relative;height:180px;flex:1 1 0;min-width:140px;border:1px dashed #a1a1aa;border-radius:8px",
            Fab { icon: Some(MdiIcon::Plus), aria_label: "Add".to_string(), size: FabSize::Lg }
        }
        div { style: "position:relative;height:180px;flex:1 1 0;min-width:140px;border:1px dashed #a1a1aa;border-radius:8px",
            Fab { icon: Some(MdiIcon::Plus), aria_label: "Add".to_string(), variant: FabVariant::Primary }
        }
    }
}
```

## Esquinas y desplazamientos

`corner` es uno de `bottom-right` (el predeterminado), `bottom-left`, `top-right`, `top-left`; `offsetX` y `offsetY` son longitudes CSS añadidas al sangrado de la esquina. Con `positioning="fixed"` el ancla es la ventana en lugar del ancestro, la elección habitual para un fab de toda la aplicación, no mostrada aquí porque se saldría del escenario.

```hikari tsx
import { HkFab } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  height: "220px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};

export default () => (
  <div style={stage}>
    <HkFab icon="Plus" aria-label="Add" corner="bottom-left" />
    <HkFab icon="Pencil" aria-label="Compose" corner="top-right" offsetX="24px" offsetY="24px" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:220px;border:1px dashed #a1a1aa;border-radius:8px",
        Fab { icon: Some(MdiIcon::Plus), aria_label: "Add".to_string(), corner: FabCorner::BottomLeft }
        Fab {
            icon: Some(MdiIcon::Pencil),
            aria_label: "Compose".to_string(),
            corner: FabCorner::TopRight,
            offset_x: Some("24px".to_string()),
            offset_y: Some("24px".to_string()),
        }
    }
}
```

## Marcador de acciones

Con `actions` el botón principal alterna un marcador: cada acción es un minibotón con un glifo y una etiqueta visible, y `expandDirection` dice hacia dónde se despliegan (`up` por defecto). Pulsar el botón principal emite `click` y después `toggle` con el estado abierto solicitado; pulsar una acción ejecuta su `onClick` y cierra el marcador. Escape y una pulsación de puntero exterior también lo cierran. En el ejemplo de Vue el marcador se abre al pulsar el botón.

El espejo de Rust no guarda estado propio: `open` es una prop que el host cambia desde `on_open_change`, así que la instantánea de abajo muestra el marcador abierto.

```hikari tsx
import { HkFab, type HFabAction } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const actions: HFabAction[] = [
  { key: "doc", label: "New document", icon: "FileText" },
  { key: "upload", label: "Upload", icon: "Upload" },
];
const stage: CSSProperties = {
  position: "relative",
  height: "220px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};

export default () => (
  <div style={stage}>
    <HkFab icon="Plus" aria-label="Create" actions={actions} corner="bottom-right" expandDirection="up" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:220px;border:1px dashed #a1a1aa;border-radius:8px",
        Fab {
            icon: Some(MdiIcon::Plus),
            aria_label: "Create".to_string(),
            corner: FabCorner::BottomRight,
            expand_direction: FabExpandDirection::Up,
            open: true,
            actions: Some(vec![
                FabAction {
                    key: "doc".to_string(),
                    label: Some("New document".to_string()),
                    icon: Some(MdiIcon::FileEdit),
                    ..Default::default()
                },
                FabAction {
                    key: "upload".to_string(),
                    label: Some("Upload".to_string()),
                    icon: Some(MdiIcon::Upload),
                    ..Default::default()
                },
            ]),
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
| `icon` | `String` | `""` | — |
| `ariaLabel` | `String` | `""` | — |
| `positioning` | `String as PropType<FabPositioning>` | `"absolute"` | — |
| `corner` | `String as PropType<FabCorner>` | `"bottom-right"` | — |
| `offsetX` | `String` | `undefined` | — |
| `offsetY` | `String` | `undefined` | — |
| `size` | `String as PropType<FabSize>` | `"md"` | — |
| `variant` | `String as PropType<FabVariant>` | `"glass"` | — |
| `disabled` | `Boolean` | `false` | — |
| `actions` | `Array as PropType<HFabAction[]>` | `undefined` | — |
| `expandDirection` | `String as PropType<FabExpandDirection>` | `"up"` | — |
| `layer` | `String as PropType<FabLayer>` | `"host"` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `click` | `MouseEvent` |
| `toggle` | `boolean` |

### Rust

**Propiedades** — `Fab`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `icon` | `Option<MdiIcon>` | `None` | The main glyph (Vue: a registry name string; the Rust primitive is typed). |
| `aria_label` | `String` | `""` | Accessible label for the main button (Vue: `ariaLabel`). |
| `positioning` | `FabPositioning` | `FabPositioning::Absolute` | — |
| `corner` | `FabCorner` | `FabCorner::BottomRight` | — |
| `offset_x` | `Option<String>` | `None` | `--hk-fab-offset-x` override (Vue: `offsetX`). |
| `offset_y` | `Option<String>` | `None` | `--hk-fab-offset-y` override (Vue: `offsetY`). |
| `size` | `FabSize` | `FabSize::Md` | — |
| `variant` | `FabVariant` | `FabVariant::Glass` | — |
| `disabled` | `bool` | `false` | — |
| `actions` | `Option<Vec<FabAction>>` | `None` | Speed-dial entries; empty = a plain round icon button. |
| `expand_direction` | `FabExpandDirection` | `FabExpandDirection::Up` | — |
| `open` | `bool` | `false` | The dial's open flag (Vue owns this internally; the mirror is controlled — see the header delta). |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | Fired on a main-button press (before any toggle request). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the requested open state (main press with actions, or an action press closing the dial). |
| `on_action` | `Option<EventHandler<String>>` | `None` | Fired for an activated speed-dial entry (with the entry key). |

<!-- api:end -->

## Notas

- `layer="top"` flota el fab por encima de toda ventana mediante la capa flotante, así que su marcador sigue siendo alcanzable mientras hay un modal o una hoja abiertos; la capa pasa entonces a poseer la esquina y los desplazamientos. La forma de Rust no tiene esa capa y renderiza en el árbol.
- Pase siempre `aria-label`: el botón principal es solo de icono. Cuando existe el marcador, también publica `aria-expanded`.
- Las miniacciones solo son alcanzables con teclado mientras el marcador está abierto, y cada una se nombra con su `label` (o con su `key` cuando no hay etiqueta).

## Componentes relacionados

- [Button](./button.md) — las acciones que viven en una barra de herramientas o un pie.
- [HkIconButton](./icon-button.md) — una acción solo de icono dentro de una fila.
- [HkAddTile](./add-tile.md) — un recurso de «añadir» discontinuo dentro del contenido, para listas en lugar de páginas.
