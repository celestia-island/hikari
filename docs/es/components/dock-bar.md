---
title: DockBar Barra de acople
icon: dock
component:
  layer: layer2
  group: scroll-layout
  order: 80
  vue: HkDockBar
  rust: DockBar
---

# DockBar Barra de acople

`HkDockBar` es el único contenedor de acople: toda superficie flotante que abraza un borde o una esquina de una página —un dock de crucero centrado abajo, un paginador de pasos de esquina, una barra de chat flotante, una píldora de placa de identificación— monta su contenido dentro de este contenedor, y la página solo aporta el slot. Un solo cromo (superficie, desenfoque, borde, radio) significa que ningún dock vuelve a declarar su propio fondo, sombra o separación de borde.

- Un dock que vive **dentro** de una región de desplazamiento pertenece a los slots de dock del contenedor de desplazamiento —`dockTop` / `dockBottom` en [HkScrollContainer](./scroll-container.md)— y no a este componente; este lleva los docks que flotan sobre una página o un lienzo.
- La separación de borde es una única familia de propiedades personalizadas de CSS, así que un host que quiera una separación mayor pasa `gap` (Vue) o fija `--hk-dock-gap` / `--hk-dock-gap-<edge>` en un ancestro (ambas formas); nada en JS lee jamás una longitud CSS.
- El contenido dentro del dock es marcado corriente: una fila de [HkButton](./button.md), un grupo de [HkIconButton](./icon-button.md), un [HkFab](./fab.md) cuando la acción deba flotar en lugar de acoplarse.

## Importación

```tsx
import { HkDockBar, type HkDockBarAnchor, type HkDockBarSurface } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DockBar, DockBarAnchor, DockBarSurface
use hikari_components::prelude::*; // rsx!, VNode
```

La forma en Rust es una función simple, `DockBar(DockBarProps { … })`. Toda prop puede omitirse dentro de `rsx!`; un `anchor` omitido es `Page` y un `surface` omitido es `Glass`, exactamente los valores predeterminados de Vue. El espejo de Rust tiene un delta documentado: no acepta prop `gap`, así que un host que necesite una separación no predeterminada fija la propiedad personalizada en un envoltorio ancestro en su lugar (véase abajo).

## Ancla

`anchor` elige el plano que lleva el dock. La brújula es la misma en ambos lados: `page` (el valor predeterminado, el borde sur) y `bottom` son geometría idéntica, `top` es el borde norte, `left` / `right` son los puntos medios de los bordes verticales, las cuatro esquinas se adhieren a ambos bordes, y `plane` es la excepción: está **en el flujo**, para un host que ya posee el posicionamiento (una banda de pie fija) y solo quiere la superficie centrada y elevada por la separación inferior.

Las formas ancladas son `position: absolute` contra el ancestro posicionado más cercano, y la caja del ancla misma es transparente a los eventos de puntero (`pointer-events: none`) para que un canvas de debajo conserve sus gestos; el `.hk-dock-bar-surface` interior los captura. Dé al escenario una caja posicionada y dimensionada: de lo contrario un dock absoluto escapa a la página y aterriza en el borde de la ventana.

```hikari tsx
import { HkDockBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "240px", borderRadius: "12px", background: "#eef2f7" };
const corner: CSSProperties = { position: "relative", height: "220px", borderRadius: "12px", background: "#eef2f7" };

export default () => (
  <div style={{ display: "grid", gap: "16px", maxWidth: "520px" }}>
    <div style={stage}>
      <HkDockBar anchor="bottom">
        <HkButton size="sm">Board now</HkButton>
      </HkDockBar>
    </div>
    <div style={corner}>
      <HkDockBar anchor="top-left">
        <span style={{ fontSize: "12px" }}>HUD</span>
      </HkDockBar>
      <HkDockBar anchor="bottom-right">
        <span style={{ fontSize: "12px" }}>1 / 4</span>
      </HkDockBar>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:520px",
        div { style: "position:relative;height:240px;border-radius:12px;background:#eef2f7",
            DockBar { anchor: DockBarAnchor::Bottom,
                Button { size: ButtonSize::Sm, "Board now" }
            }
        }
        div { style: "position:relative;height:220px;border-radius:12px;background:#eef2f7",
            DockBar { anchor: DockBarAnchor::TopLeft,
                span { style: "font-size:12px", "HUD" }
            }
            DockBar { anchor: DockBarAnchor::BottomRight,
                span { style: "font-size:12px", "1 / 4" }
            }
        }
    }
}
```

## Superficie

`surface` es el acabado del panel: `glass` (el predeterminado) es una superficie translúcida con desenfoque de fondo, `solid` es opaca y sin desenfoque, y existe para lienzos en movimiento: una escena WebGL bajo el dock volvería a muestrear el fondo en cada fotograma. El token recae en la raíz como `data-surface`, y la hoja es la única fuente de verdad para ambos acabados.

```hikari tsx
import { HkDockBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "240px", borderRadius: "12px", background: "#eef2f7" };

export default () => (
  <div style={{ display: "grid", gap: "16px", maxWidth: "480px" }}>
    <div style={stage}>
      <HkDockBar anchor="bottom" surface="glass">
        <HkButton size="sm" variant="secondary">Glass over a canvas</HkButton>
      </HkDockBar>
    </div>
    <div style={stage}>
      <HkDockBar anchor="bottom" surface="solid">
        <HkButton size="sm" variant="secondary">Solid over a video</HkButton>
      </HkDockBar>
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:480px",
        div { style: "position:relative;height:240px;border-radius:12px;background:#eef2f7",
            DockBar { anchor: DockBarAnchor::Bottom, surface: DockBarSurface::Glass,
                Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Glass over a canvas" }
            }
        }
        div { style: "position:relative;height:240px;border-radius:12px;background:#eef2f7",
            DockBar { anchor: DockBarAnchor::Bottom, surface: DockBarSurface::Solid,
                Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Solid over a video" }
            }
        }
    }
}
```

## Tamaño y separación del borde

`width`, `maxWidth`, `maxHeight` y `padding` son cadenas de valores CSS escritas en la superficie como las propiedades personalizadas `--dock-width`, `--dock-max-width`, `--dock-max-height` y `--dock-padding`; sin ninguna definida la superficie se ajusta a su contenido. `gap` es el sangrado en reposo desde el borde que abraza el dock, escrito en línea como `--hk-dock-gap`; se resuelve por borde mediante `--hk-dock-gap-<edge>` → `--hk-dock-inset` → el valor predeterminado de base de 16px, así que dejarlo sin definir sencillamente hereda el ritmo del host.

El ancla `plane` es el lugar natural para ver las propiedades de tamaño, porque la superficie es lo único que posiciona el contenedor. El espejo de Rust lleva las mismas cuatro props de tamaño y ningún `gap`, así que el ejemplo de abajo da la separación al elemento envoltorio.

```hikari tsx
import { HkDockBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const plane: CSSProperties = { display: "grid", gap: "16px", maxWidth: "440px" };

export default () => (
  <div style={plane}>
    <HkDockBar anchor="plane" width="320px" padding="6px 12px">
      <HkButton size="sm">Sized surface</HkButton>
    </HkDockBar>
    <HkDockBar anchor="plane" gap="2rem" maxWidth="320px">
      <HkButton size="sm" variant="secondary">Wider gap</HkButton>
    </HkDockBar>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:440px",
        DockBar {
            anchor: DockBarAnchor::Plane,
            width: Some("320px".to_string()),
            padding: Some("6px 12px".to_string()),
            Button { size: ButtonSize::Sm, "Sized surface" }
        }
        div { style: "--hk-dock-gap: 2rem",
            DockBar {
                anchor: DockBarAnchor::Plane,
                max_width: Some("320px".to_string()),
                Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Wider gap" }
            }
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
| `anchor` | `String as PropType<HkDockBarAnchor>` | `"page"` | — |
| `surface` | `String as PropType<HkDockBarSurface>` | `"glass"` | — |
| `width` | `String` | `undefined` | — |
| `maxWidth` | `String` | `undefined` | — |
| `maxHeight` | `String` | `undefined` | — |
| `padding` | `String` | `undefined` | — |
| `gap` | `String` | `undefined` | — |

### Rust

**Propiedades** — `DockBar`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `anchor` | `DockBarAnchor` | `DockBarAnchor::Page` | Which plane carries the dock (Vue default `page`). |
| `surface` | `DockBarSurface` | `DockBarSurface::Glass` | Surface finish: glass (blur) or solid (moving canvas). |
| `width` | `Option<String>` | `None` | CSS width of the surface (`--dock-width`); unset = shrink-wrap content. |
| `max_width` | `Option<String>` | `None` | CSS max-width of the surface (`--dock-max-width`). |
| `max_height` | `Option<String>` | `None` | CSS max-height of the surface (`--dock-max-height`; the vertical side anchors add their own viewport-aware default in the sheet). |
| `padding` | `Option<String>` | `None` | CSS padding override (`--dock-padding`; the sheet's shared chrome rhythm applies when unset). |
| `class` | `String` | `""` | Extra class appended to the root. |
| `children` | `Element` | `(empty)` | The dock's content (Vue: the default slot). |

<!-- api:end -->

## Accesibilidad

- El dock es un `<section>` desnudo en ambos lados: no tiene rol de referente propio, ni `role`, ni `aria-*`. Un `<section>` solo se convierte en referente `region` cuando el host lo nombra, así que dé al dock un `aria-label` (Vue: un atributo simple en la raíz del componente; Rust: un `aria-label` en el elemento en el que el host lo envuelve) si debe ser alcanzable desde una lista de referentes: inventar un título pondría un nombre en el árbol que la otra forma no tiene.
- Las partes interactivas son el contenido, no el dock: los botones del slot conservan sus propios nombres y orden de foco, y un dock que solo contenga una línea de estado no añade parada de foco.
- La caja anclada es `pointer-events: none` mientras la superficie es auto, así que un usuario de puntero no puede «clicar a través» del dock; un usuario de teclado llega al contenido directamente, en orden de documento.
- Ambas formas añaden su sangrado de área segura a la distancia de reposo, así que un dock en un dispositivo con muesca conserva la separación en lugar de deslizarse bajo la barra del sistema.

## Componentes relacionados

- [HkScrollContainer](./scroll-container.md) — posee los docks que viven dentro de una región de desplazamiento, mediante sus slots `dockTop` / `dockBottom`.
- [Fab](./fab.md) — la única acción anclada, cuando la superficie es un botón en lugar de una barra.
- [Button](./button.md) — el contenido habitual del slot de un dock.
- [IconButton](./icon-button.md) — la fila compacta con la que se construye el grupo final de un dock.
