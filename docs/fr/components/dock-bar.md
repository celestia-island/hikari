---
title: DockBar Barre d'ancrage
icon: dock
component:
  layer: layer2
  group: scroll-layout
  order: 80
  vue: HkDockBar
  rust: DockBar
---

# DockBar Barre d'ancrage

`HkDockBar` est le conteneur d'ancrage unique : toute surface flottante qui colle à un bord ou à un coin d'une page — un ancrage de croisière centré en bas, un paginateur d'étapes d'angle, une barre de discussion flottante, une pastille de plaque nominative — monte son contenu dans ce conteneur, et la page ne fournit que le slot. Un seul habillage (surface, flou, bordure, rayon) signifie qu'aucun ancrage ne redéclare son propre fond, son ombre ou son écart de bord.

- Un ancrage qui vit **dans** une région défilante appartient aux slots d'ancrage du conteneur de défilement — `dockTop` / `dockBottom` sur [HkScrollContainer](./scroll-container.md) — et non à ce composant ; celui-ci porte les ancrages qui flottent au-dessus d'une page ou d'un canevas.
- L'écart de bord est une seule famille de propriétés personnalisées CSS, si bien qu'un hôte qui veut un écart plus grand passe `gap` (Vue) ou pose `--hk-dock-gap` / `--hk-dock-gap-<edge>` sur un ancêtre (les deux formes) ; rien en JS ne lit jamais une longueur CSS.
- Le contenu dans l'ancrage est du balisage ordinaire — une rangée de [HkButton](./button.md), un groupe de [HkIconButton](./icon-button.md), un [HkFab](./fab.md) quand l'action doit flotter plutôt que s'ancrer.

## Importation

```tsx
import { HkDockBar, type HkDockBarAnchor, type HkDockBarSurface } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DockBar, DockBarAnchor, DockBarSurface
use hikari_components::prelude::*; // rsx!, VNode
```

La forme Rust est une fonction ordinaire, `DockBar(DockBarProps { … })`. Chaque prop peut être omise dans `rsx!` ; un `anchor` omis vaut `Page` et un `surface` omis `Glass`, exactement les défauts de Vue. Le miroir Rust n'a qu'un écart documenté : il ne prend aucun prop `gap`, donc un hôte qui a besoin d'un écart non par défaut pose la propriété personnalisée sur une enveloppe ancêtre à la place (voir ci-dessous).

## Ancrage

`anchor` choisit le plan qui porte l'ancrage. La boussole est la même des deux côtés : `page` (par défaut, le bord sud) et `bottom` ont une géométrie identique, `top` est le bord nord, `left` / `right` sont les milieux des bords verticaux, les quatre coins s'attachent sur les deux bords, et `plane` est l'exception — il est **dans le flux**, pour un hôte qui possède déjà le positionnement (une bande de pied fixe) et ne veut que la surface centrée et soulevée par l'écart bas.

Les formes ancrées sont en `position: absolute` contre l'ancêtre positionné le plus proche, et la boîte d'ancrage elle-même est transparente aux événements de pointeur (`pointer-events: none`) pour qu'un canevas dessous garde ses gestes ; c'est la `.hk-dock-bar-surface` intérieure qui les attrape. Donnez à la scène une boîte positionnée et dimensionnée — sinon un ancrage absolu s'échappe vers la page et atterrit au bord de la fenêtre.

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

## Surface

`surface` est la finition du panneau : `glass` (par défaut) est une surface translucide avec un flou d'arrière-plan, `solid` est opaque sans flou, et elle existe pour les canevas animés — une scène WebGL sous l'ancrage rééchantillonnerait sinon l'arrière-plan à chaque image. Le jeton atterrit sur la racine comme `data-surface`, et la feuille est l'unique source de vérité pour les deux finitions.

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

## Taille et écart de bord

`width`, `maxWidth`, `maxHeight` et `padding` sont des chaînes de valeur CSS écrites sur la surface comme propriétés personnalisées `--dock-width`, `--dock-max-width`, `--dock-max-height` et `--dock-padding` ; sans aucune d'elles, la surface se dimensionne sur son contenu. `gap` est le retrait au repos depuis le bord que l'ancrage colle, écrit en ligne comme `--hk-dock-gap` ; il se résout par bord par `--hk-dock-gap-<edge>` → `--hk-dock-inset` → le défaut de fondation de 16 px, si bien que le laisser absent hérite simplement du rythme de l'hôte.

L'ancrage `plane` est l'endroit naturel pour voir les propriétés de taille, parce que la surface est la seule chose que le conteneur positionne. Le miroir Rust porte les mêmes quatre props de taille et aucun `gap`, donc l'exemple ci-dessous donne l'écart à l'élément d'enveloppe.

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

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `anchor` | `String as PropType<HkDockBarAnchor>` | `"page"` | — |
| `surface` | `String as PropType<HkDockBarSurface>` | `"glass"` | — |
| `width` | `String` | `undefined` | — |
| `maxWidth` | `String` | `undefined` | — |
| `maxHeight` | `String` | `undefined` | — |
| `padding` | `String` | `undefined` | — |
| `gap` | `String` | `undefined` | — |

### Rust

**Propriétés** — `DockBar`

| Propriété | Type | Défaut | Description |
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

## Accessibilité

- L'ancrage est un `<section>` nu des deux côtés : il n'a ni rôle de repère propre, ni `role`, ni `aria-*`. Un `<section>` ne devient un repère `region` que quand l'hôte le nomme, donc donnez à l'ancrage un `aria-label` (Vue : un simple attribut sur la racine du composant ; Rust : un `aria-label` sur l'élément dans lequel l'hôte l'enveloppe) s'il doit être atteignable depuis une liste de repères — inventer un titre mettrait dans l'arbre un nom que l'autre forme n'a pas.
- Les parties interactives sont le contenu, pas l'ancrage : les boutons du slot gardent leurs propres noms et leur propre ordre de focus, et un ancrage qui ne tient qu'une ligne de statut n'ajoute aucune étape de focus.
- La boîte ancrée est en `pointer-events: none` tandis que la surface est en auto, si bien qu'un utilisateur au pointeur ne peut pas « cliquer à travers » l'ancrage ; un utilisateur au clavier atteint le contenu directement, dans l'ordre du document.
- Les deux formes ajoutent leur retrait de zone de sécurité à la distance au repos, si bien qu'un ancrage sur un appareil à encoche garde l'écart au lieu de glisser sous la barre système.

## Composants associés

- [HkScrollContainer](./scroll-container.md) — possède les ancrages qui vivent dans une région défilante, par ses slots `dockTop` / `dockBottom`.
- [Fab](./fab.md) — l'action unique ancrée, quand la surface est un bouton plutôt qu'une barre.
- [Button](./button.md) — le contenu habituel du slot d'un ancrage.
- [IconButton](./icon-button.md) — la rangée compacte dont est fait le groupe de queue d'un ancrage.
