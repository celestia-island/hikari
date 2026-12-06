---
title: WallpaperBackdrop
icon: wallpaper
component:
  layer: layer3
  group: window-desktop
  order: 370
  vue: HkWallpaperBackdrop
  rust: WallpaperBackdrop
---

# WallpaperBackdrop

`HkWallpaperBackdrop` is the wallpaper stack's **page-covering surface**: one fixed, viewport-sized layer with `z-index: -1` and one art layer inside it — an `<img>`, a `<video>` or a `<canvas>` — chosen by the wallpaper state. It is designed to be registered on `HkThemeDecor`'s `backdrop` slot, which is how a host gets a themed wallpaper without wiring the component into every layout.

- The **root is the solid floor**: it paints `rgb(var(--color-background))`, which is what "solid" has always meant — the page background showing, not a wallpaper colour. Image, video and pipeline modes mount their layer on top of it.
- Everything page-global stays with the host: `body { background-image }`, the page tint scrim and `html[data-wallpaper-art]` are not written by this component. It exposes `data-hk-wallpaper-art="true"` on its own root instead, and the host gates its scrim on that.
- A decorative theme widget with a different job is [ThemeDecor](./theme-decor.md); a full-page branded state is [Splash](./splash.md).

## Import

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

The Rust `WallpaperBackdrop` lives in **`theme::`**, so the bare name is not in the crate glob. Four spellings were compiled against this tree:

| Spelling | Result |
| --- | --- |
| `rsx! { WallpaperBackdrop { … } }` with only the crate/prelude globs | **fails** — `E0425: cannot find function, tuple struct or tuple variant \`WallpaperBackdrop\` in this scope` (and `E0433` for `WallpaperSourceKind`) |
| `rsx! { theme::WallpaperBackdrop { … } }` | **fails** — `error: unexpected token` |
| `use hikari_components::theme::WallpaperBackdrop;` then the bare tag | **compiles** |
| `use hikari_components::theme::wallpaper_backdrop::{WallpaperBackdrop, WallpaperSourceKind};` then the bare tag | **compiles** |

`*Props` structs for the theme mirrors are in the prelude, so the named import only has to cover the function and the enums it takes.

## The mode ladder, and how it degrades

The Vue form derives everything from `useWallpaper()`; the Rust form is **controlled** — the same decisions arrive as props, so the ladder is pure and testable without a DOM. Requested mode, in order:

1. `isSolid` → **solid**.
2. pipeline **and** a preset id → **pipeline**.
3. video **and** a non-empty media url → **video**.
4. any non-empty media url → **image**.
5. otherwise → **solid**.

### The one stand-down

Effective mode then applies a single stand-down: a **pipeline** request degrades to **solid** under reduced motion or after a failed attach — never to "an empty canvas". On the Vue side reduced motion is the component's own `useMediaQuery` subscription (and standing the attach down is what actually stops the `onFrame` loop); on the Rust side both gates are props (`reduce_motion`, `pipeline_stood_down`).

Once the mode is settled, the root still paints the solid floor and the gate attribute `data-hk-wallpaper-art` is `"true"` for anything but solid, which is what a host's page scrim keys off.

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

The preview of the TSX card above is deliberately empty: the Vue root is `position: fixed; inset: 0; z-index: -1`, so inside a document example it sits behind the page instead of inside a box. That is the contract, not a rendering bug — see "Mounting" below.

## Display settings, brightness and the pipeline canvas

`display` is `{ position, scale, effect, brightness }`. `position` is `left` / `center` / `right` (`left center` and so on in the emitted style), `scale` is `cover` / `stretch` / `contain` (`stretch` becomes `object-fit: fill`), `effect` is `none` / `frosted` / `acrylic` and `brightness` is an integer clamped to `[-50, 50]`. Both the media layer and the canvas read the one filter builder, so the look matches across the branches.

The pipeline canvas gets a transform as well as the filter, and both strings are pure ports — including the JS `toFixed` formatting — so the Vue and Rust directions produce byte-identical style strings.

**[D]** The Rust pipeline branch renders an **inert canvas**: there is no `createSurface` handshake, because attaching a driver needs a live canvas ref and a WebGL2 context the Rust render layer does not expose. The host attaches its driver out of band and reports the outcome through `pipeline_stood_down`. `power_preference` rides along for the host's own context creation. On the Vue side `createSurface` is the prop that does that job, and a missing factory is itself a stand-down.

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

## Mounting, and the two instances a host may have

The Vue component renders every layer inside **its own root** — no `document.body` writes, no fixed global ids, no module-level teardown — so two instances are two independent surfaces. That is a deliberate repair of the consumer implementation it replaced, where two layouts mounted the same renderer and shared one set of global ids and one singleton pipeline teardown.

The cost of not appending to `body` is that the host must place it where **no ancestor creates a containing block for `position: fixed`**: any `transform`, `filter` or `will-change` above it quietly re-anchors the layer. Put it at the top of the app tree.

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

**Props**

| Name | Type | Default | Required |
| --- | --- | --- | --- |
| `powerPreference` | `String as PropType<WebGLPowerPreference>` | `"high-performance"` | — |
| `createSurface` | <code>Function as PropType&lt;HkWallpaperSurfaceFactory &#124; undefined&gt;</code> | `undefined` | — |

### Rust

**Props** — `WallpaperBackdrop`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `kind` | `WallpaperSourceKind` | `WallpaperSourceKind::Solid` | What the wallpaper state's source is (Vue: `isSolid` / `isPipeline` / `isVideo` from `useWallpaper()`). |
| `media_url` | `Option<String>` | `None` | The active media url (Vue: `mediaUrl`); empty = no media. |
| `pipeline_preset` | `Option<String>` | `None` | The resolved pipeline preset id (Vue: `pipelinePreset`). |
| `reduce_motion` | `bool` | `false` | The reduced-motion verdict (Vue: its own `useMediaQuery` subscription — see the header delta). |
| `pipeline_stood_down` | `bool` | `false` | The pipeline branch could not start (no WebGL2 / no driver / driver declined — the host reports the failed attach). |
| `display` | `WallpaperDisplaySettings` | `Default::default()` | The active wallpaper's display settings (Vue: `displaySettings`). |
| `power_preference` | `WallpaperPowerPreference` | `WallpaperPowerPreference::HighPerformance` | WebGL context attribute for the pipeline canvas (Vue default `"high-performance"`; consumed by the host's driver attach). |

<!-- api:end -->

## Accessibility

- The root carries `aria-hidden="true"` in every mode, on both sides, and the `<img>` layer also ships `alt=""`: the backdrop is decoration and is never announced.
- Nothing in the backdrop is focusable or operable, so it adds no tab stops and no pointer targets. The video layer is `muted`, `autoplay`, `playsinline` and `disablepictureinpicture`, which is what lets a browser autoplay it at all.
- The reduced-motion gate is real and has to be respected by the host when it writes props: a Rust host that leaves `reduce_motion` at its `false` default under a `prefers-reduced-motion` user creates the animated layer the contract says must never exist.
- Because the layer is behind the page, a corrupted or failed media source is invisible rather than broken-looking: the solid floor is always there to fall back on.

## Related components

- [ThemeDecor](./theme-decor.md) — the slot resolver this component is meant to be registered on, and the only place a theme decides what a backdrop is.
