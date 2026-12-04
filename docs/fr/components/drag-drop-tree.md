---
title: DragDropTree (legacy) Arborescence par glisser-déposer
icon: arrow-up-down
component:
  layer: layer2
  group: trees
  order: 60
  rust: DragDropTree
---

# DragDropTree (legacy) Arborescence par glisser-déposer

`DragDropTree` est une surface de migration héritée : la surface de réordonnancement d'arborescence pilotée à la souris de la crate Rust. Elle rend un `div.hk-drag-drop-tree` de lignes (`div.hk-drag-node`, chacune avec une poignée `⋮⋮`, un titre, et ses enfants nichés un niveau plus profond), et transforme une pression puis un relâchement d'une ligne à l'autre en événement de dépôt. `packages/vue/src` ne livre aucun pendant ; la surface de réordonnancement de la bibliothèque Vue est une liste déplaçable plate, pas une arborescence.

`RenderDragNode`, la ligne de nœud récursive, est là où vivent la pression, le fantôme et la ligne de dépôt — mais c'est un `#[component] fn` privé, pas une partie de la surface publique : sa structure de props `RenderDragNodeProps` est réexportée et dans le prelude, tandis que la fonction elle-même ne peut être nommée que depuis l'intérieur de la crate, si bien qu'un hôte ne peut ni l'appeler ni l'envelopper.

- **C'est un geste de souris, pas le glisser natif HTML5.** Les lignes ne portent plus `draggable` ; le réordonnancement est lié à `mousedown` / `mousemove` / `mouseenter` / `mouseleave` / `mouseup` (voir « Le geste »). L'interopérabilité du glisser natif, l'image de glisser du navigateur et le réordonnancement tactile ont tous disparu avec — conséquences documentées, pas un câblage manquant.
- L'arborescence est une **vue plus une notification de réordonnancement**, pas un mutateur de données : elle ne réécrit jamais `data`. L'hôte applique le déplacement et re-rend.
- Pour une arborescence ordinaire sans réordonnancement, utilisez [Tree](./tree.md) ; pour le balisage hérité par nœud, [TreeNode](./tree-node.md).

## Importation

```rust
use hikari_components::*;          // DragDropTree, DragTreeNodeData, DragDropTreeProps, RenderDragNodeProps,
                                   // DropTarget, DropEvent, DropPosition, DragLeaveAction,
                                   // drag_press_armed, drag_leave_action, drag_commit_drop, drag_drop_moves
use hikari_components::prelude::*; // DragDropTreeProps, RenderDragNodeProps, rsx!, VNode
```

`DragDropTree` est une fonction ordinaire, `DragDropTree(DragDropTreeProps { … })`. Dans `rsx!`, chaque prop peut être omise sauf `data` : `draggable` et `drop_allowed` valent `true` par défaut, les trois fonctions de rappel `None`. `DragTreeNodeData` est une structure `#[define_props]` dont tous les défauts sont vides, si bien que `..Default::default()` fonctionne quand vous n'avez besoin que d'`item_key` et `title`.

## Le geste

Un réordonnancement est un geste en **deux temps**. `mousedown` sur une ligne ne fait qu'*enregistrer* la pression (`item_key`, `client_x`, `client_y`) dans un `thread_local` au niveau du module ; le glisser n'est publié qu'une fois le pointeur déplacé au-delà de `DRAG_ARM_PX` (5 px, strictement plus de 5) — `drag_press_armed` est la règle, et elle se déclenche depuis le `mousemove` de la ligne *ou* depuis `mouseenter`, parce qu'un geste rapide peut quitter la ligne source avant qu'un événement de déplacement n'y arrive. C'est seulement à ce moment que le fantôme apparaît, que la clé en cours de glisser est écrite et qu'`allow_drag` se déclenche avec `(key, true)`.

`mouseenter` sur une autre ligne la met en surbrillance (`hk-drag-node-drag-over`) et dessine un `div.hk-drop-line` dessous ; `mouseleave` efface la surbrillance. `mouseup` valide : la ligne arrête la propagation, ignore tout bouton autre que le primaire, et appelle `drag_commit_drop`, qui — pourvu que la cible soit une ligne **différente** (`drag_drop_moves` rejette `from == to`, donc un relâchement sur la ligne source est un clic, pas un réordonnancement) — déclenche `allow_drop` puis `on_drop` avec un `DropEvent`, et retire le geste dans les deux cas.

Un relâchement sur la marge intérieure de l'arborescence ou en dehors d'elle est retiré par le `mouseup` / `mouseleave` de la racine, le bord le plus proche que possède un composant par rapport au `pointerup` au niveau du document de Vue ; `drag_leave_action` est la règle derrière le chemin de sortie.

```hikari rust
let data = vec![
    DragTreeNodeData {
        item_key: "alpha".to_string(),
        title: "Alpha".to_string(),
        node_children: vec![
            DragTreeNodeData { item_key: "beta".to_string(), title: "Beta".to_string(), ..Default::default() },
        ],
        ..Default::default()
    },
    DragTreeNodeData { item_key: "gamma".to_string(), title: "Gamma".to_string(), ..Default::default() },
];
rsx! {
    DragDropTree { data, class: String::new() }
}
```

La capture est une image fixe : les lignes et leurs poignées se dessinent, et aucun état de geste n'existe parce qu'aucun gestionnaire ne s'est exécuté.

## Position de dépôt, et ce que rapporte réellement un dépôt

`DropPosition` a trois valeurs (`Before`, `After`, `Inside`, la première par défaut) et `DropTarget` porte `{ target_key, position }` — mais le chemin de validation **code en dur `DropPosition::Inside`** pour chaque dépôt qu'il émet. Les deux autres variantes de l'énumération ne sont jamais produites par ce composant, si bien qu'un hôte ne peut pas bâtir « insérer au-dessus / en dessous » à partir du seul `on_drop` ; la position rapportée dit toujours « à l'intérieur de la cible ». `allow_drop` se déclenche d'abord (une notification — son gestionnaire renvoie l'unité, donc elle ne peut pas opposer un veto), puis `on_drop`.

`allow_drag` a la même forme : c'est une notification au moment de l'armement, pas un contrôle de permission. Une ligne qui ne doit pas démarrer de glisser est refusée par `draggable: false` sur l'arborescence ou `disabled` sur le nœud (le gestionnaire de pression vérifie les deux avant d'enregistrer quoi que ce soit), et non en renvoyant depuis la fonction de rappel.

```hikari rust
let calls = EventHandler::new(|_event: DropEvent| {});
let allowed = EventHandler::new(|_target: (DropTarget, bool)| {});
let data = vec![
    DragTreeNodeData { item_key: "alpha".to_string(), title: "Alpha".to_string(), ..Default::default() },
    DragTreeNodeData { item_key: "beta".to_string(), title: "Beta".to_string(), ..Default::default() },
];
rsx! {
    div { style: "display:grid;gap:16px;max-width:320px",
        DragDropTree {
            data: data.clone(),
            on_drop: Some(calls.clone()),
            class: String::new(),
        }
        DragDropTree {
            data,
            draggable: false,
            drop_allowed: false,
            allow_drag: Some(EventHandler::new(|_pair: (String, bool)| {})),
            allow_drop: Some(allowed.clone()),
            on_drop: Some(calls.clone()),
            class: String::new(),
        }
    }
}
```

La capture est une image fixe : elle montre les mêmes lignes, geste désactivé. Avec `draggable: false`, le glyphe `⋮⋮` a disparu de chaque poignée (il est conditionné par `draggable` et par le nœud non désactivé), tandis que les lignes et les enfants continuent de se rendre — la seconde arborescence se lit donc comme une liste ordinaire, ce qui est exactement la forme pour laquelle ce drapeau existe.

## Lignes, poignées et profondeur

Chaque nœud est un `div.hk-drag-node` (plus `hk-drag-node-dragging` / `-drag-over` / `-disabled`), contenant `div.hk-drag-handle` → le glyphe `⋮⋮` (seulement quand `draggable` et non `disabled`) → `div.hk-node-content` avec le titre, et, pendant un glisser, un `div.hk-drag-ghost`. Les enfants vont dans `div.hk-node-children`, en retrait du `--hi-drag-indent` de la feuille (24 px).

L'imbrication est portée par `depth`, mais rien de visible ne la consomme : la feuille met en retrait par les enveloppes `.hk-node-children` nichées, et `depth` lui-même ne fait que descendre la récursion (il n'est pas écrit dans le balisage). Un nœud `disabled` s'atténue, reçoit `cursor: not-allowed` et — par la règle de la feuille — `pointer-events: none`, ce qui retire tout son sous-arbre de la portée du pointeur, pas seulement le nœud.

L'arborescence n'est ni aplatie ni repliable : chaque nœud rend ses enfants sans condition, donc une grande arborescence se rend entièrement et ne peut pas être repliée.

```hikari rust
let data = vec![
    DragTreeNodeData {
        item_key: "root".to_string(),
        title: "Root".to_string(),
        node_children: vec![
            DragTreeNodeData {
                item_key: "child".to_string(),
                title: "Child".to_string(),
                node_children: vec![
                    DragTreeNodeData { item_key: "grandchild".to_string(), title: "Grandchild".to_string(), ..Default::default() },
                ],
                ..Default::default()
            },
            DragTreeNodeData { item_key: "off".to_string(), title: "Disabled".to_string(), disabled: true, ..Default::default() },
        ],
        ..Default::default()
    },
];
rsx! {
    DragDropTree { data, class: "host-drag".to_string() }
}
```

<!-- api:start -->
## API

### Rust

**Propriétés** — `DragDropTree`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `data` | `Vec<DragTreeNodeData>` | `[]` | — |
| `draggable` | `bool` | `true` | — |
| `drop_allowed` | `bool` | `true` | — |
| `allow_drag` | `Option<EventHandler<(String, bool)>>` | `None` | — |
| `allow_drop` | `Option<EventHandler<(DropTarget, bool)>>` | `None` | — |
| `on_drop` | `Option<EventHandler<DropEvent>>` | `None` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accessibilité

- **Toute la surface n'est qu'au pointeur.** Les lignes sont des `div` : pas de `tabindex`, pas de rôle, pas de raccourcis clavier, et aucun équivalent de « monter / descendre ». Un utilisateur au clavier ou de lecteur d'écran ne peut rien réordonner, ni même apprendre que le réordonnancement existe.
- **Aucune sémantique d'arborescence.** La racine `div.hk-drag-drop-tree` n'a pas de `role="tree"`, les lignes pas de `role="treeitem"` ni d'`aria-level`, et il n'y a ni `aria-grabbed` ni `aria-dropeffect` (tous deux obsolètes, et absents de toute façon ici). L'imbrication n'est annoncée par rien.
- **Aucune annonce live du geste.** Le fantôme, la ligne de dépôt et la surbrillance sont des `div` avec des classes seulement — pas de texte, pas de région `aria-live` — donc un changement de cible de dépôt est invisible pour un lecteur d'écran même si la ligne était focalisable.
- La poignée `⋮⋮` est du texte ordinaire dans un `span` sans libellé : elle se lit comme deux points de suspension verticaux sans explication, et c'est la seule affordance qui dise « cette ligne se déplace ».
- Un nœud `disabled` est atténué et inerte au pointeur, mais rien n'annonce l'état ; la classe `hk-drag-node-disabled` en est le seul porteur.
- Le geste a aussi une **ouverture au pointeur inévitable** : l'armement demande un `mousemove` au-delà de 5 px, et un écran tactile ne produit aucun `mousemove` du tout, si bien que le réordonnancement est indisponible sur les appareils tactiles.

## Composants associés

- [Tree](./tree.md) — l'arborescence prise en charge avec repli, sélection et curseur clavier.
- [TreeNode](./tree-node.md) — le balisage hérité de nœud, sans le geste de réordonnancement.
- [VirtualTree](./virtual-tree.md) — la fenêtre d'aplatissement héritée pour les grandes arborescences.
- `HkDraggableList` — la surface de réordonnancement Vue, pour une liste plate ; sa règle de distance d'armement est celle que suit `DRAG_ARM_PX`.
