---
title: Fab Bouton d'action flottant
icon: plus
component:
  layer: layer1
  group: buttons
  order: 40
  vue: HkFab
  rust: Fab
---

# Fab Bouton d'action flottant

`HkFab` est le bouton d'action flottant : un déclencheur rond et ancré pour l'action primaire unique d'une surface, avec un cadran rapide facultatif de mini-actions libellées qui s'en déploient. Il est positionné par le seul CSS — `positioning` et `corner` choisissent le coin de l'ancêtre positionné le plus proche (ou celui de la fenêtre), et `offsetX` / `offsetY` affinent les retraits.

- Les actions ordinaires d'une page appartiennent à sa barre d'outils ou à son pied, en [Button](./button.md) ; le fab est réservé à l'unique action disponible depuis n'importe où sur la surface.
- Une action à icône seule à l'intérieur d'une rangée est un [HkIconButton](./icon-button.md), qui n'est pas ancré et n'a pas de cadran.

## Importation

```tsx
import { HkFab, type HFabAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Fab, FabSize, FabCorner, FabAction, …
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## Tailles et variantes

Trois tailles — `sm`, `md` (par défaut), `lg` — et deux encres : `glass`, la surface translucide par défaut, et `primary`, remplie de la couleur primaire. Chaque scène ci-dessous est une boîte positionnée, si bien que le fab s'ancre à la scène plutôt qu'à la page.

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

## Coins et décalages

`corner` vaut `bottom-right` (par défaut), `bottom-left`, `top-right` ou `top-left` ; `offsetX` et `offsetY` sont des longueurs CSS ajoutées au retrait du coin. Avec `positioning="fixed"`, l'ancre est la fenêtre plutôt que l'ancêtre — le choix habituel d'un fab à l'échelle de l'application, non montré ici parce qu'il sortirait de la scène.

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

## Cadran rapide

Avec `actions`, le bouton principal bascule un cadran : chaque action est un mini-bouton avec un glyphe et un libellé visible, et `expandDirection` dit dans quel sens elles se déploient (`up` par défaut). Presser le bouton principal émet `click`, puis `toggle` avec l'état d'ouverture demandé ; presser une action exécute son `onClick` et ferme le cadran. Échap et une pression de pointeur à l'extérieur le ferment aussi. Dans l'exemple Vue, le cadran s'ouvre à la pression du bouton.

Le miroir Rust ne garde aucun état propre : `open` est un prop que l'hôte bascule depuis `on_open_change`, si bien que la capture ci-dessous montre le cadran ouvert.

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

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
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

**Événements**

| Événement | Argument |
| --- | --- |
| `click` | `MouseEvent` |
| `toggle` | `boolean` |

### Rust

**Propriétés** — `Fab`

| Propriété | Type | Défaut | Description |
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

## Notes

- `layer="top"` fait flotter le fab au-dessus de toutes les fenêtres par la couche flottante, pour que son cadran reste atteignable pendant qu'un dialogue ou une feuille est ouvert ; la couche possède alors le coin et les décalages. La forme Rust n'a pas une telle couche et rend dans l'arbre.
- Passez toujours `aria-label` : le bouton principal est à icône seule. Quand le cadran existe, il publie aussi `aria-expanded`.
- Les mini-actions ne sont atteignables au clavier que tant que le cadran est ouvert, et chacune est nommée par son `label` (ou par sa `key` quand il n'y a pas de libellé).

## Composants associés

- [Button](./button.md) — les actions qui vivent dans une barre d'outils ou un pied.
- [HkIconButton](./icon-button.md) — une action à icône seule à l'intérieur d'une rangée.
- [HkAddTile](./add-tile.md) — un appel à ajouter en pointillés dans le contenu, pour les listes plutôt que pour les pages.
