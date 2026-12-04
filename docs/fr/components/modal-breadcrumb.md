---
title: ModalBreadcrumb Fil d'Ariane du dialogue
icon: layers-2
component:
  layer: layer2
  group: navigation
  order: 70
  vue: HkModalBreadcrumb
  rust: ModalBreadcrumb
---

# ModalBreadcrumb Fil d'Ariane du dialogue

`HkModalBreadcrumb` est le fil d'Ariane des **fenêtres** ouvertes plutôt que des pages : une bande centrée au-dessus de l'en-tête de l'application qui liste la pile de couches — chaque dialogue modal et tiroir, plus toute surface de genre déroulant qui bloque actuellement la page comme le ferait une fenêtre — et permet à l'utilisateur d'en sortir. Elle ne rend rien du tout tant que la pile ne tient pas deux couches, parce qu'une fenêtre seule n'a rien entre quoi naviguer.

- Les couches de la bande sont la pile de couches popup, pas le routeur : pour une trace de routes, utilisez un fil d'Ariane de liens ordinaire, et pour les surfaces qui s'empilent, voir `HkModal`, `HkDrawer` et `HkPopover`.
- Chaque miette montre le nom d'une couche (coupé à un budget de libellé) ; la pile complète, la plus haute d'abord et avec les noms entiers, vit dans le menu « … » — la bande est une aide à la navigation, pas un inventaire.
- La bande est de l'habillage, pas un dialogue : elle n'ouvre aucune fenêtre propre, et demander la fermeture des couches au-dessus d'un choix est une demande — une couche dont le propriétaire n'a pas enregistré de canal de fermeture reste simplement en place.

## Importation

```tsx
import { HkModalBreadcrumb } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ModalBreadcrumb, ModalBreadcrumbProps, ModalBreadcrumbLayer
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, PopoverAnchorRect
```

La forme Rust est une fonction ordinaire, `ModalBreadcrumb(ModalBreadcrumbProps { … })`. Chaque prop peut être omise dans `rsx!` ; une `layers` omise est une pile vide, qui ne rend rien — la même chose que la barrière `visible` de Vue.

## La pile et ses miettes

La bande trie les couches qu'on lui donne par `z_index` — l'ordre de peinture de la pile, si bien que la fenêtre la plus haute est la dernière miette — et garde les genres fenêtre (`modal`, `drawer`) sans condition, plus tout autre genre seulement tant qu'il est `blocking`. Un drapeau de blocage est ce que porte une surface de genre déroulant tant qu'elle est amarrée en feuille basse ; un menu de bureau ancré est un attachement non bloquant et n'apparaît jamais ici. Chaque couche survivante devient une miette, et la courante (la plus haute) prend la classe d'accent pour que l'œil atterrisse là où se trouve réellement l'utilisateur ; les miettes sont séparées par un chevron.

Une couche qui ne porte aucun nom n'est pas laissée sans nom : elle retombe sur un dernier recours localisé — « Window » pour un genre fenêtre, « Menu » pour une surface de genre déroulant — pour qu'une fenêtre sans nom se lise encore comme une fenêtre au lieu d'un simple « Layer 3 ». Un titre *vide* prend le même repli, parce que le `title || fallback` de Vue est un test de véracité plutôt qu'un test de nullité.

`max_label_units` est la longueur maximale d'un libellé rendu, en unités de glyphes pleine chasse (un idéogramme CJK vaut 1, un glyphe latin 0,5), et l'ellipse compte dans ce budget. Un libellé qui tient est rendu octet pour octet ; un libellé qui ne tient pas est coupé et devient une miette pressable qui révèle le nom entier (voir la dernière section).

```hikari tsx
import { HkModalBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "120px", background: "#eef2f7", borderRadius: "12px" };

export default () => (
  <div style={stage}>
    <HkModalBreadcrumb />
  </div>
);
```

```hikari rust
let layers = vec![
    ModalBreadcrumbLayer::new("settings", "modal", 1000, "Settings"),
    ModalBreadcrumbLayer::new("account", "drawer", 1002, "Account details"),
    ModalBreadcrumbLayer::new("rename", "modal", 1004, "Rename workspace"),
];
rsx! {
    div { style: "position:relative;height:120px;background:#eef2f7;border-radius:12px",
        ModalBreadcrumb { layers: layers, strip_top_px: Some(24.0) }
    }
}
```

Les deux moitiés de cette paire ne sont pas symétriques, et la raison est la source de la pile. Vue n'a aucun prop `layers` : elle lit le registre de popups de l'application, si bien que la seule façon de donner quelque chose à montrer à la bande est d'ouvrir de vraies fenêtres, ce qu'une page de documentation ne doit pas laisser derrière elle. La moitié TSX rend donc le composant sans pile, ce qui est *aussi* la description honnête de son état par défaut — rien du tout. La moitié Rust prend la pile comme prop et est une bande complète et autonome à trois couches.

## Repli, déclencheur et menu

Quand la pile est plus large que la bande, les couches de **tête** se replient derrière un déclencheur « … » ; la queue continue de se rendre normalement, et le déclencheur reste monté tant que son menu est ouvert. Quel préfixe se replie est décidé à partir des largeurs mesurées en Vue et des mathématiques pures en Rust, mais la réponse est la même des deux côtés : la plus longue queue visible gagne, et la dernière couche n'est jamais repliée — si même la couche courante seule déborde, elle garde la bande et sa propre ellipse.

`hidden_count` est le nombre de couches de tête derrière le déclencheur, et il est borné pour que la queue garde toujours au moins la couche courante. Le déclencheur est un vrai `<button>` avec `aria-haspopup="dialog"` et un `aria-expanded` suivant le menu ; le menu qu'il ouvre liste chaque couche, la plus haute d'abord, avec les noms entiers que le plafond de la bande n'atteint jamais. Choisir une ligne demande à l'hôte de fermer tout ce qui est empilé au-dessus de cette couche.

```hikari tsx
import { HkModalBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { position: "relative", height: "120px", background: "#eef2f7", borderRadius: "12px" };

export default () => (
  <div style={stage}>
    <HkModalBreadcrumb />
  </div>
);
```

```hikari rust
let layers = vec![
    ModalBreadcrumbLayer::new("settings", "modal", 1000, "Root window"),
    ModalBreadcrumbLayer::new("account", "drawer", 1002, "Mid"),
    ModalBreadcrumbLayer::new("rename", "modal", 1004, "Top"),
];
rsx! {
    div { style: "position:relative;height:120px;background:#eef2f7;border-radius:12px",
        ModalBreadcrumb {
            layers: layers,
            hidden_count: 1,
            strip_top_px: Some(24.0),
            max_width_px: Some(240.0)
        }
    }
}
```

La bande repliée ci-dessus n'existe que dans la forme Rust ; son pendant TSX est le même `<HkModalBreadcrumb />` vide que dans la paire précédente, qui ne rend rien sans pile de registre.

## Sur quoi les deux formes diffèrent

Vue mesure le DOM vivant : un clone hors écran de chaque miette sert de règle, l'en-tête de l'application lui donne sa ligne médiane, un `ResizeObserver` redécide le repli quand un échange de police web déplace une boîte, et un battement lent redérive le sommet. La bande se téléporte aussi dans la racine de surcouche, publie sa bande haute sur `<body>` pour la famille des feuilles, et possède Échap pour ses deux popovers.

**[D]** Le miroir Rust n'a **aucune API de mesure** : `hidden_count`, `strip_top_px` et `max_width_px` sont fournis par l'hôte, `None` peint sur la géométrie de repli (un écart au-dessus plus la moitié des 43 px de haut de la bande), et le clone se rend encore pour qu'un hôte qui le mesure obtienne la même règle. Les mathématiques qui transforment les mesures en ces valeurs sont exportées comme fonctions ordinaires — `modal_breadcrumb_fold_count`, `modal_breadcrumb_content_budget`, `modal_breadcrumb_strip_top`, `modal_breadcrumb_sheet_band`.

**[D]** Il n'y a ni téléportation, ni racine de surcouche, ni registre de popups : la bande se rend là où elle est placée, la liste des couches arrive par le prop `layers`, et le menu ne peut donc pas abandonner sa propre feuille enregistrée comme le fait le menu de Vue — un hôte dont le popover de menu s'enregistre comme couche bloquante doit laisser cet id hors de `layers` lui-même. **[D]** Échap appartient au `Popover` miré pour son propre panneau ; un hôte qui a besoin de la bande dans une chaîne Échap plus large la monte là. Les lignes tout-couches sont des accroches DOM de `HkMenuPanel` / `HkMenuActionItem` (`hk-menu-list`, `hk-menu-action-item`) rendues par ce composant, pas des instances de ces composants.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `appRootId` | `String` | `"app"` | — |
| `headerSelector` | `String` | `".hk-glass-header"` | — |
| `headerFallbackHeight` | `Number` | `48` | — |
| `maxLabelUnits` | `Number` | `10` | — |
| `topGap` | `Number` | `12` | — |

### Rust

**Propriétés** — `ModalBreadcrumb`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `layers` | `Vec<ModalBreadcrumbLayer>` | `[]` | The popup stack, straight from the host's registry (Vue reads the popup manager's); only the window-like layers join — see `modal_breadcrumb_stack`. |
| `max_label_units` | `f64` | `MODAL_BREADCRUMB_DEFAULT_MAX_LABEL_UNITS (10.0)` | Longest a layer label may render, in full-width glyph units (Vue: `maxLabelUnits`, default 10). |
| `top_gap` | `f64` | `MODAL_BREADCRUMB_DEFAULT_TOP_GAP_PX (12.0)` | Least daylight between the app's top edge and the strip's (Vue: `topGap`, default 12; non-finite falls back to it). |
| `hidden_count` | `usize` | `0` | How many LEADING layers sit behind the "…" trigger (Vue's `hiddenCount` ref — controlled here; the pure `modal_breadcrumb_fold_count` computes it from measurements). |
| `menu_open` | `bool` | `false` | The all-layers menu's visibility (Vue's `menuOpen` ref). |
| `revealed_id` | `Option<String>` | `None` | The truncated label whose whole name is revealed (Vue's `revealed` ref, by crumb id); the surface renders only while the id names a TRUNCATED crumb still on the stack (Vue's watcher contract). |
| `strip_top_px` | `Option<f64>` | `None` | The strip's inline `top` (Vue's `topPx` ref). |
| `max_width_px` | `Option<f64>` | `None` | The viewport fence as local px (Vue's `maxWidthPx` ref — the sheet keeps its own `100vw` fence when `None`). |
| `menu_anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect the menu popover anchors against (Vue wires the trigger's own ref; the mirrored Popover takes geometry). |
| `reveal_anchor` | `Option<PopoverAnchorRect>` | `None` | The crumb rect the reveal popover anchors against. |
| `on_open_menu` | `Option<EventHandler<()>>` | `None` | The "…" trigger was pressed (Vue's `openMenu` — which also closes any open reveal; the host owns that mutual exclusion). |
| `on_close_menu` | `Option<EventHandler<()>>` | `None` | The all-layers menu asked to close (its popover's `update:modelValue(false)` — backdrop, grabber, Escape). |
| `on_toggle_reveal` | `Option<EventHandler<String>>` | `None` | A truncated, visible crumb was pressed (Vue's `toggleReveal` — the host toggles `revealed_id`, closing the menu when it opens one). |
| `on_reveal_close` | `Option<EventHandler<()>>` | `None` | The reveal surface asked to close. |
| `on_navigate` | `Option<EventHandler<String>>` | `None` | A layer was chosen from the all-layers menu (Vue's `selectLayer` → `manager.closeAbove(id)`): everything stacked ABOVE that layer is asked to close, top-down — the host owns the close channels. |

<!-- api:end -->

## Accessibilité

- La bande est un `<nav>` libellé « Window layers » avec `aria-live="polite"` : une couche qui rejoint ou quitte est annoncée comme mise à jour de région au lieu de changer silencieusement sous l'utilisateur. Gardez la pile peu profonde — une pile profonde transforme chaque ouverture en salve de réannonces.
- Le libellé est `hikari::modal.stackLabel` côté Vue et `components.hk.modalBreadcrumb.stackLabel` côté Rust — le même littéral anglais sous deux espaces de noms de clés — si bien qu'une traduction ajoutée à un seul dictionnaire laisse les deux formes parler des langues différentes.
- Le clone de mesure est `aria-hidden="true"`, pour qu'un utilisateur de lecteur d'écran entende chaque couche une fois, pas deux : la règle est une copie complète de chaque miette à sa largeur naturelle, et sans l'attribut elle doublerait la bande dans l'arbre d'accessibilité.
- Un libellé tronqué est un `<button>` dont le nom accessible est le nom **entier** de la couche, pas la chaîne coupée ; un libellé non coupé est du texte ordinaire sans étape de focus. Une miette coupée est donc atteignable au clavier, et l'activer ouvre la surface de révélation.
- Le déclencheur « … » est un `<button>` avec `aria-label` « All layers », `aria-haspopup="dialog"` et `aria-expanded`, si bien que son état est annoncé avant que le menu n'apparaisse ; le menu lui-même est une liste `role="menu"` de lignes `role="menuitem"` avec la couche courante marquée sélectionnée.
- Sortir du menu, de la révélation ou de la feuille est le travail du `Popover` miré côté Rust ; côté Vue la bande écoute Échap tant que l'une des deux surfaces est ouverte.

## Composants associés

- [DockBar](./dock-bar.md) — l'autre pièce d'habillage qui flotte au-dessus d'un bord de page ; celle-ci couvre le haut.
- `HkModal` — la couche fenêtre dont une miette porte le nom.
- `HkDrawer` — la couche latérale qui rejoint la pile exactement comme un dialogue modal.
- `HkPopover` — possède la forme ancrée ou feuille qu'utilisent le menu et la révélation.
