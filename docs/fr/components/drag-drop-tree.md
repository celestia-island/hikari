---
title: Arborescence par glisser-déposer
icon: arrow-up-down
component:
  layer: layer2
  group: trees
  order: 60
  vue: HkDragDropTree
  rust: DragDropTree
---

# DragDropTree

`HkDragDropTree` en Vue et `DragDropTree` en Rust sont la même surface héritée de réordonnancement d'arborescence des deux côtés de la frontière de crate : un `div.hk-drag-drop-tree` de lignes (`div.hk-drag-node`, chacune avec une poignée `⋮⋮`, un titre et ses enfants nichés un niveau plus profond), où une pression puis un relâchement d'une ligne à l'autre devient un `DropEvent`. Les deux moitiés exécutent la **même machine à états pilotée à la souris** — une pression est enregistrée sur `mousedown`, armée au-delà d'un seuil de 5px, surlignée ligne par ligne sous le pointeur et validée au relâchement — et aucune moitié n'utilise le glisser-déposer HTML5 natif. La surface de props est la même surface de sept champs (`data`, `draggable`, `dropAllowed` / `drop_allowed`, `class`, et les trois rappels de geste `allowDrag` / `allow_drag`, `allowDrop` / `allow_drop`, `onDrop` / `on_drop`), et les deux moitiés exportent autour d'elle le même vocabulaire (`DropTarget`, `DropEvent`, `DropPosition`, `DRAG_ARM_PX`, et les règles pures `dragPressArmed` / `drag_press_armed`, `dragLeaveAction` / `drag_leave_action`, `dragDropMoves` / `drag_drop_moves`).

- **C'est un geste de souris, pas un glisser HTML5 natif.** Les lignes ne portent aucun attribut `draggable` dans aucune moitié ; le réordonnancement est lié à `mousedown` / `mousemove` / `mouseenter` / `mouseleave` / `mouseup` (voir « Le geste »). L'interopérabilité avec le glisser natif, l'image de glisser du navigateur et le réordonnancement tactile sont indisponibles — des conséquences documentées du reliage L88 de la moitié Rust, gardées fidèlement par le miroir.
- L'arborescence est une **vue plus une notification de réordonnancement**, pas un modificateur de données : elle ne réécrit jamais `data`. C'est l'hôte qui applique le déplacement et redessine.
- Pour une arborescence ordinaire sans réordonnancement, prenez [Tree](./tree.md) ; pour le balisage de nœud hérité, [TreeNode](./tree-node.md) ; pour une liste plate avec la même grammaire, [HkDraggableList](./draggable-list.md) — c'est sa règle de distance d'armement que suit `DRAG_ARM_PX`.

## Importation

```tsx
import {
  HkDragDropTree,
  DRAG_ARM_PX,
  dragPressArmed,
  dragLeaveAction,
  dragDropMoves,
} from "@celestia-island/hikari";
import type {
  DragTreeNodeData,
  DropTarget,
  DropEvent,
  DropPosition,
  DragLeaveAction,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DragDropTree, DragTreeNodeData, DropTarget, DropEvent, DropPosition,
                                   // DragLeaveAction, DRAG_ARM_PX, drag_press_armed, drag_leave_action,
                                   // drag_commit_drop, drag_drop_moves
use hikari_components::prelude::*; // DragDropTreeProps, rsx!, VNode
```

La forme Rust est une fonction ordinaire, `DragDropTree(DragDropTreeProps { … })`. Dans `rsx!` chaque prop peut être omise sauf `data` : `draggable` et `drop_allowed` valent `true` par défaut, les trois rappels `None`. `DragTreeNodeData` est une structure `#[define_props]` dont les défauts sont tous vides, donc `..Default::default()` fonctionne quand il ne vous faut que `item_key` et `title`. Le moteur de rendu récursif des lignes est privé dans la moitié Rust (`RenderDragNode`, pas une partie de la surface publique) ; la moitié Vue rend les lignes par une fermeture interne de la même façon, si bien qu'aucune moitié ne demande à l'hôte de bâtir les lignes.

## Le geste

Un réordonnancement est un geste **en deux étapes**, et les deux moitiés exécutent les mêmes deux portes :

1. **L'armement** — un `mousedown` sur une ligne ne fait qu'*enregistrer* la pression (clé, `clientX`, `clientY`) ; le glisser n'est pas publié tant que le pointeur n'a pas bougé au-delà de `DRAG_ARM_PX` (5px, strictement plus que 5 — `dragPressArmed` / `drag_press_armed` est la règle, le même retour anticipé `Math.hypot(...) <= ARM_PX` qu'exécute `HkDraggableList`). L'armement se déclenche depuis le `mousemove` de la ligne **ou** depuis `mouseenter`, car un coup rapide peut quitter la ligne source avant qu'un événement de mouvement ne s'y pose ; la clé source vient toujours de la pression en attente, jamais de la ligne où le pointeur est entré. C'est seulement à ce moment que le fantôme se lève, que la clé traînée est écrite et que `allowDrag` se déclenche une fois avec `(key, true)` — une notification, pas un veto.
2. **La validation** — un relâchement sur la ligne où la pression a commencé est un CLIC, pas un réordonnancement (`dragDropMoves` / `drag_drop_moves` rejette `from == to`, le même rejet qu'applique la règle de réordonnancement du sélecteur d'en-tête), et il retire le geste **sans** émission. Un relâchement sur une autre ligne déclenche `allowDrop` puis `onDrop` avec un `DropEvent`, et retire le geste dans tous les cas.

`mouseenter` sur une ligne la surligne (`hk-drag-node-drag-over`) et dessine `div.hk-drop-line` dessous tant que `drop_allowed` est actif ; `mouseleave` efface la surbrillance. Seul le bouton principal valide, et la ligne arrête la propagation pour qu'une ligne nichée ne puisse pas valider un second dépôt.

Quitter la surface passe par le remplaçant `window pointerup` (`dragLeaveAction` / `drag_leave_action`) : une pression en attente est retirée net (rien n'était armé), et un glisser armé est retiré sauf si une cible de survol de glisser a survécu à la sortie — c'est ce qui efface un fantôme laissé par un relâchement au-dessus du chrome de l'OS. Le `mouseup` de la racine retire un relâchement tombé sur le rembourrage de l'arborescence.

```hikari tsx
import { HkDragDropTree } from "@celestia-island/hikari";
import type { DragTreeNodeData } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: DragTreeNodeData[] = [
  {
    itemKey: "alpha",
    title: "Alpha",
    nodeChildren: [{ itemKey: "beta", title: "Beta", nodeChildren: [], disabled: false }],
    disabled: false,
  },
  { itemKey: "gamma", title: "Gamma", nodeChildren: [], disabled: false },
];
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };

export default () => (
  <div style={frame}>
    <HkDragDropTree
      data={data}
      onDrop={(e) => console.log(`move ${e.draggedKey} into ${e.targetKey}`)}
    />
  </div>
);
```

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

La capture est une image fixe : les lignes et leurs poignées se dessinent, et aucun état de geste n'existe parce qu'aucun gestionnaire n'a tourné.

## La position de dépôt, et ce qu'un dépôt rapporte réellement

`DropPosition` a trois valeurs (`Before`, `After`, `Inside`) et `DropTarget` porte `{ targetKey, position }` / `{ target_key, position }` — mais le chemin de validation **code en dur `Inside`** pour chaque dépôt qu'il émet, dans les deux moitiés. Les deux autres variantes de l'énumération ne sont jamais produites, donc un hôte ne peut pas bâtir « insérer au-dessus / en dessous » à partir du seul `onDrop` ; la position rapportée dit toujours « à l'intérieur de la cible ». `allowDrop` se déclenche d'abord (aussi une notification — son gestionnaire ne peut pas opposer de veto), puis `onDrop`.

`allowDrag` a la même forme : c'est une notification au moment de l'armement, pas une vérification de permission. Une ligne qui ne doit pas commencer un glisser est refusée par `draggable: false` sur l'arborescence ou `disabled: true` sur le nœud (le gestionnaire de pression vérifie les deux avant d'enregistrer quoi que ce soit), pas par la valeur de retour du rappel. `drop_allowed: false` / `dropAllowed: false` ne barre que **la surbrillance et la ligne de dépôt** — un relâchement valide quand même.

```hikari tsx
import { HkDragDropTree } from "@celestia-island/hikari";
import type { DragTreeNodeData, DropEvent } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const data: DragTreeNodeData[] = [
  { itemKey: "alpha", title: "Alpha", nodeChildren: [], disabled: false },
  { itemKey: "beta", title: "Beta", nodeChildren: [], disabled: false },
];
const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };

export default () => (
  <div style={frame}>
    <HkDragDropTree data={data} onDrop={(e: DropEvent) => console.log(e.targetKey)} />
    <HkDragDropTree data={data} draggable={false} dropAllowed={false} />
  </div>
);
```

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

Avec `draggable: false`, le glyphe `⋮⋮` disparaît de chaque poignée (il est cadenassé sur `draggable` et sur le fait que le nœud ne soit pas `disabled`), tandis que les lignes et les enfants continuent de se rendre — si bien que la seconde arborescence se lit comme une liste plate, exactement la forme pour laquelle ce drapeau existe.

## Lignes, poignées et profondeur

Chaque nœud est un `div.hk-drag-node` (plus `hk-drag-node-dragging` / `-drag-over` / `-disabled`), contenant `div.hk-drag-handle` → le glyphe `⋮⋮` (seulement quand `draggable` et pas `disabled`) → `div.hk-node-content` avec le titre, et, pendant le glisser, un `div.hk-drag-ghost`. Les enfants vont dans `div.hk-node-children`, indentés par le `--hi-drag-indent` de la feuille (24px). Les deux moitiés expédient la même feuille pour ce chrome — la moitié Rust compile la feuille miroir vendue elle-même (`vue-mirror/components/HkDragDropTree.scss` ; l'ancienne `styles/components/drag.scss` est partie avec la vague miroir), et la moitié Vue importe précisément la feuille qu'elle reflète — donc le fantôme, la ligne de dépôt et le mur du désactivé se peignent à l'identique.

L'imbrication est portée par `depth`, mais rien de visible ne la consomme : la feuille indente par les enveloppes `.hk-node-children` nichées, et `depth` elle-même ne fait que descendre la récursion. Un nœud `disabled` s'atténue, reçoit `cursor: not-allowed` et — par la règle de la feuille — `pointer-events: none`, ce qui sort tout son sous-arbre de la portée du pointeur, et pas seulement le nœud.

L'arborescence n'est ni aplatie ni pliable : chaque nœud rend ses enfants sans condition, donc une grande arborescence se rend en entier et ne peut pas être repliée.

```hikari tsx
import { HkDragDropTree } from "@celestia-island/hikari";
import type { DragTreeNodeData } from "@celestia-island/hikari";

const data: DragTreeNodeData[] = [
  {
    itemKey: "root",
    title: "Root",
    nodeChildren: [
      {
        itemKey: "child",
        title: "Child",
        nodeChildren: [
          { itemKey: "grandchild", title: "Grandchild", nodeChildren: [], disabled: false },
        ],
        disabled: false,
      },
      { itemKey: "off", title: "Disabled", nodeChildren: [], disabled: true },
    ],
    disabled: false,
  },
];

export default () => <HkDragDropTree data={data} class="host-drag" />;
```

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

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `data` | `Array as PropType<DragTreeNodeData[]>` | — | ✓ |
| `draggable` | `Boolean` | `true` | — |
| `dropAllowed` | `Boolean` | `true` | — |
| `allowDrag` | `Function as PropType<(key: string, ok: boolean) => void>` | `undefined` | — |
| `allowDrop` | `Function as PropType<(target: DropTarget, ok: boolean) => void>` | `undefined` | — |
| `onDrop` | `Function as PropType<(event: DropEvent) => void>` | `undefined` | — |
| `class` | `String` | `""` | — |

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

- **Toute la surface est réservée au pointeur, dans les deux moitiés.** Les lignes sont des `div` : pas de `tabindex`, pas de rôle, pas de raccourcis clavier, et pas d'équivalent de « monter / descendre ». Un utilisateur au clavier ou de lecteur d'écran ne peut rien réordonnancer, ne peut même pas apprendre que le réordonnancement existe.
- **Aucune sémantique d'arborescence.** La racine `div.hk-drag-drop-tree` n'a pas de `role="tree"`, les lignes ni `role="treeitem"` ni `aria-level`, et il n'y a pas de `aria-grabbed` / `aria-dropeffect` (tous deux obsolètes, et absents ici de toute façon). L'imbrication n'est annoncée comme rien.
- **Aucune annonce live du geste.** Le fantôme, la ligne de dépôt et la surbrillance sont des `div` avec des classes seulement — pas de texte, pas de région `aria-live` — donc un changement de cible de dépôt est invisible pour un lecteur d'écran même si la ligne était focalisable.
- La poignée `⋮⋮` est du texte simple dans un `span` sans étiquette : elle se lit comme deux points de suspension verticaux sans explication, et c'est la seule affordance qui dit « cette ligne se déplace ».
- Un nœud `disabled` est atténué et inerte au pointeur, mais rien n'annonce l'état ; la classe `hk-drag-node-disabled` est la seule porteuse.
- Le geste a aussi une **entrée réservée au pointeur**, inévitable : l'armement exige un `mousemove` au-delà de 5px, et un écran tactile ne produit aucun `mousemove`, donc le réordonnancement est indisponible sur les appareils tactiles. Un hôte qui a besoin de réordonnancement tactile a besoin d'une autre surface.

## Composants associés

- [Tree](./tree.md) — l'arborescence prise en charge, avec repli, sélection et curseur clavier.
- [TreeNode](./tree-node.md) — le balisage de nœud hérité, sans le geste de réordonnancement.
- [VirtualTree](./virtual-tree.md) — le viewport d'aplatissement hérité pour les grandes arborescences.
- [HkDraggableList](./draggable-list.md) — la surface de réordonnancement Vue pour une liste plate ; c'est sa règle de distance d'armement que suit `DRAG_ARM_PX`.
