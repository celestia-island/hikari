---
title: Fondo de pantalla
icon: wallpaper
component:
  layer: layer3
  group: window-desktop
  order: 370
  vue: HkWallpaperBackdrop
  rust: WallpaperBackdrop
---

# WallpaperBackdrop Fondo de pantalla

`HkWallpaperBackdrop` es la **superficie que cubre la página** de la pila de fondos de pantalla: una capa fija del tamaño de la ventana con `z-index: -1` y una capa de arte dentro —un `<img>`, un `<video>` o un `<canvas>`— elegida por el estado del fondo. Está diseñada para registrarse en el slot `backdrop` de `HkThemeDecor`, que es como un host obtiene un fondo de pantalla tematizado sin cablear el componente en cada disposición.

- La **raíz es el suelo sólido**: pinta `rgb(var(--color-background))`, que es lo que «sólido» ha significado siempre: el fondo de página mostrándose, no un color de fondo. Los modos imagen, vídeo y pipeline montan su capa encima.
- Todo lo global de página se queda con el host: `body { background-image }`, el telón de tinte de página y `html[data-wallpaper-art]` no los escribe este componente. Expone `data-hk-wallpaper-art="true"` en su propia raíz en su lugar, y el host condiciona su telón a esa marca.
- Un widget decorativo de tema con otro cometido es [ThemeDecor](./theme-decor.md); un estado de marca a página completa es [Splash](./splash.md).

## Importación

```tsx
import {
  HkWallpaperBackdrop,
  HkThemeDecor,
  registerThemeDecor,
  type HkWallpaperBackdropMode,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::*;
use hikari_components::prelude::*; // WallpaperBackdropProps, rsx!, VNode
use hikari_components::theme::{WallpaperBackdrop, WallpaperSourceKind};
```

El `WallpaperBackdrop` de Rust vive en **`theme::`**, así que el nombre desnudo no está en el glob del crate. Se compilaron cuatro grafías contra este árbol:

| Grafía | Resultado |
| --- | --- |
| `rsx! { WallpaperBackdrop { … } }` con solo los globs del crate/prelude | **falla**: `E0425: cannot find function, tuple struct or tuple variant \`WallpaperBackdrop\` in this scope` (y `E0433` para `WallpaperSourceKind`) |
| `rsx! { theme::WallpaperBackdrop { … } }` | **falla**: `error: unexpected token` |
| `use hikari_components::theme::WallpaperBackdrop;` y después la etiqueta desnuda | **compila** |
| `use hikari_components::theme::wallpaper_backdrop::{WallpaperBackdrop, WallpaperSourceKind};` y después la etiqueta desnuda | **compila** |

Las estructuras `*Props` de los espejos de tema están en el prelude, así que la importación con nombre solo tiene que cubrir la función y los enums que toma.

## La escalera de modos, y cómo se degrada

La forma de Vue deriva todo de `useWallpaper()`; la forma de Rust está **controlada**: las mismas decisiones llegan como props, así que la escalera es pura y comprobable sin DOM. Modo pedido, en orden:

1. `isSolid` → **solid**.
2. pipeline **y** un id de preajuste → **pipeline**.
3. vídeo **y** una URL de medio no vacía → **video**.
4. cualquier URL de medio no vacía → **image**.
5. en caso contrario → **solid**.

### La única retirada

El modo efectivo aplica entonces una única retirada: una petición **pipeline** se degrada a **solid** bajo movimiento reducido o tras un anclaje fallido, nunca a «un lienzo vacío». En el lado de Vue el movimiento reducido es la propia suscripción de `useMediaQuery` del componente (y retirar el anclaje es lo que de hecho detiene el bucle de `onFrame`); en el lado de Rust ambas puertas son props (`reduce_motion`, `pipeline_stood_down`).

Una vez asentado el modo, la raíz sigue pintando el suelo sólido y el atributo de puerta `data-hk-wallpaper-art` vale `"true"` para todo lo que no sea sólido, que es a lo que se engancha el telón de página del host.

```hikari tsx
import { HkWallpaperBackdrop } from "@celestia-island/hikari";

const filler = { width: "320px", height: "180px" } as const;

export default () => (
  <div style={{ display: "grid", gap: "16px", width: "320px" }}>
    <div style={{ position: "relative", ...filler }}>
      <p style={{ margin: 0, fontSize: "12px" }}>Backdrop is a fixed layer, so this box only holds the label.</p>
    </div>
  </div>
);
```

```hikari rust
use hikari_components::theme::wallpaper_backdrop::{
    WallpaperBackdrop, WallpaperDisplaySettings, WallpaperEffect, WallpaperPosition,
    WallpaperPowerPreference, WallpaperScale, WallpaperSourceKind,
};

let display = WallpaperDisplaySettings {
    position: WallpaperPosition::Center,
    scale: WallpaperScale::Cover,
    effect: WallpaperEffect::Frosted,
    brightness: -8,
};
rsx! {
    div { style: "display:grid;gap:16px;width:480px",
        // Image: the renderer takes the img branch.
        WallpaperBackdrop {
            kind: WallpaperSourceKind::Image,
            media_url: Some("/wallpapers/island.webp".to_string()),
            display,
        }
        // Pipeline requested but stood down by the host: the solid floor
        // paints, and no canvas is left behind pretending to draw.
        WallpaperBackdrop {
            kind: WallpaperSourceKind::Pipeline,
            media_url: None,
            pipeline_preset: Some("aurora".to_string()),
            reduce_motion: false,
            pipeline_stood_down: true,
            display: WallpaperDisplaySettings::default(),
            power_preference: WallpaperPowerPreference::HighPerformance,
        }
        // Solid: the root is the whole surface.
        WallpaperBackdrop {
            kind: WallpaperSourceKind::Solid,
            media_url: None,
            pipeline_preset: None,
            reduce_motion: false,
            pipeline_stood_down: false,
            display: WallpaperDisplaySettings::default(),
            power_preference: WallpaperPowerPreference::HighPerformance,
        }
    }
}
```

La vista previa de la tarjeta TSX de arriba está deliberadamente vacía: la raíz de Vue es `position: fixed; inset: 0; z-index: -1`, así que dentro de un ejemplo documental se sienta detrás de la página en lugar de dentro de una caja. Ese es el contrato, no un fallo de renderizado: véase «Montaje» abajo.

## Ajustes de visualización, brillo y el lienzo de pipeline

`display` es `{ position, scale, effect, brightness }`. `position` es `left` / `center` / `right` (`left center` y así en el estilo emitido), `scale` es `cover` / `stretch` / `contain` (`stretch` pasa a `object-fit: fill`), `effect` es `none` / `frosted` / `acrylic` y `brightness` es un entero fijado en `[-50, 50]`. Tanto la capa de medio como el lienzo leen el mismo constructor de filtro, así que el aspecto coincide entre las ramas.

El lienzo de pipeline recibe una transformación además del filtro, y ambas cadenas son portes puros —incluido el formato `toFixed` de JS—, así que las direcciones de Vue y de Rust producen cadenas de estilo idénticas byte a byte.

**[D]** La rama de pipeline de Rust renderiza un **lienzo inerte**: no hay ningún apretón de manos `createSurface`, porque anclar un driver necesita un ref de lienzo vivo y un contexto WebGL2 que la capa de renderizado de Rust no expone. El host ancla su driver fuera de banda e informa del resultado por `pipeline_stood_down`. `power_preference` viaja para la creación de contexto propia del host. En el lado de Vue `createSurface` es la prop que hace ese trabajo, y una fábrica ausente es en sí una retirada.

```hikari tsx
import { HkWallpaperBackdrop, HkThemeDecor, registerThemeDecor } from "@celestia-island/hikari";

// Registering on the wildcard theme is what a host does to get the shared
// wallpaper stack; hikari does NOT put this component on the built-in floor
// (the floor cannot be configured away, and a page-covering layer must be
// the host's own decision).
registerThemeDecor({ themeId: "*", slot: "backdrop", component: HkWallpaperBackdrop });

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "360px" }}>
    <p style={{ margin: 0, fontSize: "12px" }}>
      Registered on the backdrop slot. The resolved layer is fixed to the viewport.
    </p>
    <div style={{ minHeight: "40px", borderTop: "1px solid rgb(var(--color-text) / 10%)" }}>
      <HkThemeDecor slot="backdrop" />
    </div>
  </div>
);
```

```hikari rust
use hikari_components::theme::wallpaper_backdrop::{
    WallpaperBackdrop, WallpaperDisplaySettings, WallpaperPowerPreference, WallpaperSourceKind,
};
use hikari_components::theme::theme_decor::{ThemeDecor, ThemeDecorRecord};

// The registry is the host's, on the Rust side: the same "*" / "backdrop"
// registration, as a record whose render builds the surface.
let registry = vec![ThemeDecorRecord {
    theme_id: "*".to_string(),
    slot: "backdrop".to_string(),
    builtin: false,
    declares_size: false,
    render: Callback::new(|_size: Option<String>| {
        rsx! {
            WallpaperBackdrop {
                kind: WallpaperSourceKind::Video,
                media_url: Some("/wallpapers/aurora.mp4".to_string()),
                pipeline_preset: None,
                reduce_motion: false,
                pipeline_stood_down: false,
                display: WallpaperDisplaySettings::default(),
                power_preference: WallpaperPowerPreference::LowPower,
            }
        }
    }),
}];
rsx! {
    div { style: "display:grid;gap:12px;width:360px",
        ThemeDecor {
            slot: "backdrop".to_string(),
            theme_id: "night".to_string(),
            registry,
            size: None,
        }
    }
}
```

## Montaje, y las dos instancias que un host puede tener

El componente de Vue renderiza cada capa dentro de **su propia raíz**: sin escrituras en `document.body`, sin ids globales fijos, sin desmontaje a nivel de módulo, así que dos instancias son dos superficies independientes. Es una reparación deliberada de la implementación de consumidor a la que sustituye, donde dos disposiciones montaban el mismo renderizador y compartían un conjunto de ids globales y un desmontaje de pipeline singleton.

El coste de no añadirse a `body` es que el host debe colocarlo donde **ningún ancestro cree un bloque contenedor para `position: fixed`**: cualquier `transform`, `filter` o `will-change` por encima reancla la capa en silencio. Póngalo en la parte más alta del árbol de la aplicación.

```hikari tsx
import { HkWallpaperBackdrop } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "8px", width: "360px" }}>
    <p style={{ margin: 0, fontSize: "12px" }}>
      Two surfaces side by side: each instance owns its own root. Because the
      root is fixed with z-index -1, both render behind this example rather
      than in it.
    </p>
    <HkWallpaperBackdrop />
    <HkWallpaperBackdrop />
  </div>
);
```

```hikari rust
use hikari_components::theme::wallpaper_backdrop::{
    WallpaperBackdrop, WallpaperDisplaySettings, WallpaperPowerPreference, WallpaperSourceKind,
};

rsx! {
    div { style: "display:grid;gap:8px;width:360px",
        WallpaperBackdrop {
            kind: WallpaperSourceKind::Solid,
            media_url: None,
            pipeline_preset: None,
            reduce_motion: false,
            pipeline_stood_down: false,
            display: WallpaperDisplaySettings::default(),
            power_preference: WallpaperPowerPreference::HighPerformance,
        }
        WallpaperBackdrop {
            kind: WallpaperSourceKind::Image,
            media_url: Some("/wallpapers/paper.webp".to_string()),
            pipeline_preset: None,
            reduce_motion: false,
            pipeline_stood_down: false,
            display: WallpaperDisplaySettings::default(),
            power_preference: WallpaperPowerPreference::HighPerformance,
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
| `powerPreference` | `String as PropType<WebGLPowerPreference>` | `"high-performance"` | — |
| `createSurface` | <code>Function as PropType&lt;HkWallpaperSurfaceFactory &#124; undefined&gt;</code> | `undefined` | — |

### Rust

**Propiedades** — `WallpaperBackdrop`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `kind` | `WallpaperSourceKind` | `WallpaperSourceKind::Solid` | What the wallpaper state's source is (Vue: `isSolid` / `isPipeline` / `isVideo` from `useWallpaper()`). |
| `media_url` | `Option<String>` | `None` | The active media url (Vue: `mediaUrl`); empty = no media. |
| `pipeline_preset` | `Option<String>` | `None` | The resolved pipeline preset id (Vue: `pipelinePreset`). |
| `reduce_motion` | `bool` | `false` | The reduced-motion verdict (Vue: its own `useMediaQuery` subscription — see the header delta). |
| `pipeline_stood_down` | `bool` | `false` | The pipeline branch could not start (no WebGL2 / no driver / driver declined — the host reports the failed attach). |
| `display` | `WallpaperDisplaySettings` | `Default::default()` | The active wallpaper's display settings (Vue: `displaySettings`). |
| `power_preference` | `WallpaperPowerPreference` | `WallpaperPowerPreference::HighPerformance` | WebGL context attribute for the pipeline canvas (Vue default `"high-performance"`; consumed by the host's driver attach). |

<!-- api:end -->

## Accesibilidad

- La raíz lleva `aria-hidden="true"` en todos los modos, en ambos lados, y la capa `<img>` incluye además `alt=""`: el fondo es decoración y nunca se anuncia.
- Nada del fondo es enfocable ni operable, así que no añade paradas de tabulación ni objetivos de puntero. La capa de vídeo es `muted`, `autoplay`, `playsinline` y `disablepictureinpicture`, que es lo que permite que un navegador la autodeponga siquiera.
- La puerta de movimiento reducido es real y el host tiene que respetarla cuando escribe props: un host de Rust que deje `reduce_motion` en su `false` predeterminado ante un usuario con `prefers-reduced-motion` crea la capa animada que el contrato dice que nunca debe existir.
- Como la capa está detrás de la página, un medio corrupto o fallido es invisible en lugar de parecer roto: el suelo sólido está siempre ahí como reserva.

## Componentes relacionados

- [ThemeDecor](./theme-decor.md) — el resolvedor de slots sobre el que este componente está pensado para registrarse, y el único sitio donde un tema decide qué es un fondo.
