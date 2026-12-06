---
title: Fond d'écran
icon: wallpaper
component:
  layer: layer3
  group: window-desktop
  order: 370
  vue: HkWallpaperBackdrop
  rust: WallpaperBackdrop
---

# WallpaperBackdrop Fond d'écran

`HkWallpaperBackdrop` est la **surface couvrant la page** de la pile de fonds d'écran : une couche fixe à la taille de la fenêtre avec `z-index: -1` et une couche d'image dedans — un `<img>`, un `<video>` ou un `<canvas>` — choisie par l'état du fond d'écran. Il est prévu pour être enregistré sur le slot `backdrop` de `HkThemeDecor`, ce qui est la façon dont un hôte obtient un fond d'écran thémé sans câbler le composant dans chaque mise en page.

- La **racine est le plancher plein** : elle peint `rgb(var(--color-background))`, ce que « plein » a toujours voulu dire — le fond de page visible, pas une couleur de fond d'écran. Les modes image, vidéo et pipeline montent leur couche par-dessus.
- Tout ce qui est global à la page reste chez l'hôte : `body { background-image }`, le voile de teinte de la page et `html[data-wallpaper-art]` ne sont pas écrits par ce composant. Il expose `data-hk-wallpaper-art="true"` sur sa propre racine à la place, et l'hôte conditionne son voile sur cet attribut.
- Un widget de thème décoratif avec un autre travail est [ThemeDecor](./theme-decor.md) ; un état de marque plein écran est un [Splash](./splash.md).

## Importation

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

Le `WallpaperBackdrop` de Rust vit dans **`theme::`**, donc le nom nu n'est pas dans le glob de crate. Quatre graphies ont été compilées contre cet arbre :

| Graphie | Résultat |
| --- | --- |
| `rsx! { WallpaperBackdrop { … } }` avec seulement les globs de crate / prelude | **échoue** — `E0425: cannot find function, tuple struct or tuple variant \`WallpaperBackdrop\` in this scope` (et `E0433` pour `WallpaperSourceKind`) |
| `rsx! { theme::WallpaperBackdrop { … } }` | **échoue** — `error: unexpected token` |
| `use hikari_components::theme::WallpaperBackdrop;` puis la balise nue | **compile** |
| `use hikari_components::theme::wallpaper_backdrop::{WallpaperBackdrop, WallpaperSourceKind};` puis la balise nue | **compile** |

Les structures `*Props` des miroirs de thème sont dans le prelude, donc l'importation nommée n'a à couvrir que la fonction et les énumérations qu'elle prend.

## L'échelle de modes, et comment elle dégénère

La forme Vue dérive tout de `useWallpaper()` ; la forme Rust est **contrôlée** — les mêmes décisions arrivent comme props, donc l'échelle est pure et testable sans DOM. Mode demandé, dans l'ordre :

1. `isSolid` → **plein**.
2. pipeline **et** un id de préréglage → **pipeline**.
3. vidéo **et** une URL de média non vide → **vidéo**.
4. une URL de média non vide quelconque → **image**.
5. sinon → **plein**.

### La seule dérobade

Le mode effectif applique ensuite une seule dérobade : une demande **pipeline** dégénère en **plein** sous mouvement réduit ou après un attachement échoué — jamais en « un canevas vide ». Côté Vue, le mouvement réduit est l'abonnement `useMediaQuery` propre au composant (et c'est déserter l'attachement qui arrête réellement la boucle `onFrame`) ; côté Rust, les deux barrières sont des props (`reduce_motion`, `pipeline_stood_down`).

Une fois le mode réglé, la racine peint encore le plancher plein et l'attribut de barrière `data-hk-wallpaper-art` vaut `"true"` pour tout sauf plein, ce sur quoi s'indexe le voile de page de l'hôte.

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

L'aperçu de la carte TSX ci-dessus est délibérément vide : la racine Vue est en `position: fixed; inset: 0; z-index: -1`, donc dans un exemple de document elle repose derrière la page au lieu d'être dans une boîte. C'est le contrat, pas un bug de rendu — voir « Montage » ci-dessous.

## Réglages d'affichage, luminosité et le canevas du pipeline

`display` est `{ position, scale, effect, brightness }`. `position` vaut `left` / `center` / `right` (`left center` et ainsi de suite dans le style émis), `scale` vaut `cover` / `stretch` / `contain` (`stretch` devient `object-fit: fill`), `effect` vaut `none` / `frosted` / `acrylic` et `brightness` est un entier borné à `[-50, 50]`. La couche média comme le canevas lisent le même constructeur de filtre, pour que l'aspect corresponde entre les branches.

Le canevas du pipeline reçoit une transformation en plus du filtre, et les deux chaînes sont des ports purs — y compris le formatage `toFixed` de JS — si bien que les deux directions Vue et Rust produisent des chaînes de style identiques octet pour octet.

**[D]** La branche pipeline de Rust rend un **canevas inerte** : il n'y a aucune poignée de main `createSurface`, parce qu'attacher un pilote demande une ref de canevas vivante et un contexte WebGL2 que la couche de rendu Rust n'expose pas. L'hôte attache son pilote hors bande et rapporte le résultat par `pipeline_stood_down`. `power_preference` voyage pour la création de contexte propre à l'hôte. Côté Vue, c'est le prop `createSurface` qui fait ce travail, et une fabrique absente est elle-même une dérobade.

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

## Montage, et les deux instances qu'un hôte peut avoir

Le composant Vue rend chaque couche dans **sa propre racine** — aucune écriture dans `document.body`, aucun id global fixe, aucun démontage au niveau du module — si bien que deux instances sont deux surfaces indépendantes. C'est une réparation délibérée de l'implémentation consommateur qu'il remplace, où deux mises en page montaient le même moteur de rendu et partageaient un jeu d'ids globaux et un seul démontage de pipeline singleton.

Le coût de ne pas annexer au `body`, c'est que l'hôte doit le placer là où **aucun ancêtre ne crée de bloc conteneur pour `position: fixed`** : un `transform`, un `filter` ou un `will-change` au-dessus réancre silencieusement la couche. Mettez-le en tête de l'arbre d'application.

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

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `powerPreference` | `String as PropType<WebGLPowerPreference>` | `"high-performance"` | — |
| `createSurface` | <code>Function as PropType&lt;HkWallpaperSurfaceFactory &#124; undefined&gt;</code> | `undefined` | — |

### Rust

**Propriétés** — `WallpaperBackdrop`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `kind` | `WallpaperSourceKind` | `WallpaperSourceKind::Solid` | What the wallpaper state's source is (Vue: `isSolid` / `isPipeline` / `isVideo` from `useWallpaper()`). |
| `media_url` | `Option<String>` | `None` | The active media url (Vue: `mediaUrl`); empty = no media. |
| `pipeline_preset` | `Option<String>` | `None` | The resolved pipeline preset id (Vue: `pipelinePreset`). |
| `reduce_motion` | `bool` | `false` | The reduced-motion verdict (Vue: its own `useMediaQuery` subscription — see the header delta). |
| `pipeline_stood_down` | `bool` | `false` | The pipeline branch could not start (no WebGL2 / no driver / driver declined — the host reports the failed attach). |
| `display` | `WallpaperDisplaySettings` | `Default::default()` | The active wallpaper's display settings (Vue: `displaySettings`). |
| `power_preference` | `WallpaperPowerPreference` | `WallpaperPowerPreference::HighPerformance` | WebGL context attribute for the pipeline canvas (Vue default `"high-performance"`; consumed by the host's driver attach). |

<!-- api:end -->

## Accessibilité

- La racine porte `aria-hidden="true"` dans chaque mode, des deux côtés, et la couche `<img>` livre aussi `alt=""` : le fond d'écran est de la décoration et n'est jamais annoncé.
- Rien dans le fond d'écran n'est focalisable ni opérable, donc il n'ajoute ni étape de tabulation ni cible de pointeur. La couche vidéo est `muted`, `autoplay`, `playsinline` et `disablepictureinpicture`, ce qui est ce qui permet à un navigateur de la lancer du tout.
- La barrière de mouvement réduit est réelle et doit être respectée par l'hôte quand il écrit les props : un hôte Rust qui laisse `reduce_motion` à son défaut `false` sous un utilisateur `prefers-reduced-motion` crée la couche animée que le contrat dit ne jamais devoir exister.
- Parce que la couche est derrière la page, une source média corrompue ou échouée est invisible plutôt que d'apparence cassée : le plancher plein est toujours là pour y retomber.

## Composants associés

- [ThemeDecor](./theme-decor.md) — le résolveur de slot sur lequel ce composant est censé être enregistré, et le seul endroit où un thème décide ce qu'est un fond d'écran.
