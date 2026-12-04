---
title: DragLayer (legacy) Couche de glisser
icon: move
component:
  layer: layer2
  group: tables-lists
  order: 210
  rust: DragLayer
---

# DragLayer (legacy) Couche de glisser

`DragLayer` est l'ancienne visualisation de glisser de la crate Rust : une surcouche fixe sur toute la fenêtre qui rend une **carte d'aperçu flottante** à une position `(x, y)` plus une zone centrée « Drop here » facultative, tant que `is_dragging` est vrai. `DragItem` est la forme qui remplit l'aperçu. Cette page documente une **surface de migration héritée** — elle garde les pages Rust existantes compilables ; les nouvelles surfaces devraient utiliser [DraggableList](./draggable-list.md) ou [DraggableGrid](./draggable-grid.md), dont l'état de glisser et le contrat de marqueur forment la paire actuelle.

- **Aucun pendant Vue, et aucun miroir.** Il n'y a pas de `HkDragLayer` : c'est un composant réservé à Rust laissé par la crate d'avant les miroirs, et il ne partage son nom avec rien dans le barillet Vue.
- Il ne possède **aucun geste** — ni la pression, ni le test de cible, ni le dépôt. C'est l'hôte qui calcule `position` et `is_dragging` et les passe ; la couche les peint.
- La paire actuelle dessine son propre retour de glisser *à l'intérieur* de la surface source (une ligne atténuée, un bord d'insertion, une ligne fantôme). Utilisez-la sauf si une page dépend encore d'une carte d'aperçu flottant librement.

## Importation

```rust
use hikari_components::*;          // DragLayer, DragItem
use hikari_components::prelude::*; // DragLayerProps, rsx!, VNode
```

`DragLayer` est une fonction ordinaire, `DragLayer(DragLayerProps { … })`. Dans `rsx!`, chaque prop peut être omise : `drag_item` vaut `None`, `position` `(0, 0)`, les deux booléens `false` et `class` la chaîne vide.

## La carte d'aperçu et la position

La surcouche ne rend rien du tout sauf si `is_dragging` est vrai — tout le composant est un conditionnel, si bien qu'une page peut le monter sans condition et ne rien payer tant qu'aucun glisser n'est en cours. Le drapeau actif, le `drag_item` (un id, un `label` et un `item_type`) devient une seule carte : le libellé sur la première ligne et le type en dessous, tous deux en texte simple. La carte est positionnée depuis la paire `position`, écrite dans le nœud comme `left: {x}px; top: {y}px` — c'est l'hôte qui convertit ses coordonnées de pointeur, ce composant ne lit jamais le pointeur.

`class` est ajoutée à la liste de classes de la racine depuis la chaîne propre à la page, à côté de la classe de couche de glisser de la palette — la seule accroche d'hôte sur laquelle comptent les pages qui utilisent encore ce composant.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        DragLayer {
            drag_item: Some(DragItem {
                id: "task-42".to_string(),
                label: "Refactor the billing adapter".to_string(),
                item_type: "Task".to_string(),
            }),
            position: (24, 24),
            is_dragging: true,
        }
    }
}
```

Une image fixe de l'ancien aperçu : la carte à (24, 24). La surcouche elle-même est fixée à la fenêtre et se peint au-dessus de tout, donc un aperçu de page seule la montre naturellement par-dessus la surface de l'exemple.

## La surcouche de zone de dépôt

`show_drop_zones` ajoute un second bloc dans la même surcouche : un conteneur de zone en pleine insertion tenant une boîte « Drop here » en pointillés, centrée par son propre style en ligne, avec la bordure en pointillés de la couleur primaire et une légère teinte. C'est une **indication de présence, pas une cible de dépôt** — la racine de la surcouche est en `pointer-events: none`, donc la boîte est inerte au pointeur quoi que dise la règle `:hover` de la feuille, et un hôte qui a besoin de vraies cibles de dépôt les implémente et les câble lui-même. Comme la carte, elle ne se rend que tant que `is_dragging` est actif.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        DragLayer {
            drag_item: Some(DragItem {
                id: "asset-7".to_string(),
                label: "hero-banner.webp".to_string(),
                item_type: "Asset".to_string(),
            }),
            position: (160, 40),
            is_dragging: true,
            show_drop_zones: true,
        }
    }
}
```

## Migrer hors de ce composant

La paire actuelle remplace les deux moitiés de ce composant dans l'ordre inverse : le **retour de glisser** est désormais rendu par la surface source elle-même — `data-dragging` sur la ligne ou la cellule, des bords `data-placeholder` / `data-placeholder-row`, la ligne fantôme dans la grille et la classe de fantôme montée par l'hôte — et la **position** n'est plus un prop mais une mesure que l'hôte possède (`draggable_list_placeholder_for`, `draggable_grid_row_for` / `draggable_grid_col_for` prennent des milieux, pas des pixels).

Ce que la paire plus récente ne donne pas à une page en migration est un aperçu flottant libre détaché de la liste. Si une page en a vraiment besoin, une surcouche d'hôte qui opte pour la classe de fantôme mirée (`hk-draggable-list-ghost` ou `hk-draggable-grid-ghost`) se peint avec les mêmes règles de feuille que le moteur d'exécution Vue — c'est la forme prise en charge ; gardez `DragLayer` seulement tant que la migration est en cours.

<!-- api:start -->
## API

### Rust

**Propriétés** — `DragLayer`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `drag_item` | `Option<DragItem>` | `None` | — |
| `position` | `(i32, i32)` | `(0, 0)` | — |
| `is_dragging` | `bool` | `false` | — |
| `show_drop_zones` | `bool` | `false` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accessibilité

- La surcouche est invisible aux technologies d'assistance au sens qui compte : c'est une couche fixe de `div` ordinaires et de texte, sans rôles, sans région live et sans focus. Les utilisateurs de lecteurs d'écran n'en apprennent rien — le glisser n'est pas annoncé quand il commence ni quand il finit.
- La boîte « Drop here » est du texte décoratif dans une couche `pointer-events: none`. Ce n'est pas un bouton, elle n'est pas focalisable et elle n'est pas pédagogique ; ne comptez pas sur elle pour communiquer une cible valide.
- Le libellé et le type de la carte se lisent dans l'ordre du DOM si un utilisateur navigue dans la couche, ce qu'il ne fera normalement pas — la couche n'est pas focalisable.
- Parce que l'hôte possède le geste, l'hôte possède aussi le chemin accessible : annoncez le début du glisser et le résultat du dépôt dans votre propre région live, et offrez une alternative clavier (boutons de déplacement, un menu de réordonnancement) si l'ordre compte.
- La paire actuelle ([DraggableList](./draggable-list.md), [DraggableGrid](./draggable-grid.md)) a la même limite — ses poignées sont décoratives et le réordonnancement est réservé au pointeur — donc migrer resserre la surface mais ne résout pas à soi seul le chemin clavier.

## Composants associés

- [DraggableList](./draggable-list.md) — la liste réordonnançable actuelle, avec le retour de glisser dans la surface.
- [DraggableGrid](./draggable-grid.md) — la grille réordonnançable actuelle, avec un slot d'ajout et une ligne fantôme.
- La paire actuelle n'a aucun aperçu flottant : les deux dessinent leur retour sur place, et un fantôme monté par l'hôte est le remplacement le plus proche de la carte de cette couche.
