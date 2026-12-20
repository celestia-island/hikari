---
title: Tableau
icon: share-2
component:
  layer: layer3
  group: canvas-visualization
  order: 200
  vue: HkBoard
  rust: Board
---

# Board Tableau

`HkBoard` est la surface partagée de nœuds et d'arêtes sur laquelle se bâtit toute page d'allure graphique : une caméra de monde, une grille de points d'ingénierie toujours active, des coquilles de nœuds positionnées en coordonnées de monde, et des arêtes SVG routées entre elles par des nœuds de jonction facultatifs. Le plateau possède le *ressenti* du graphe — échelle de zoom, bornage du déplacement, ajustement, glisser de nœuds, mini-carte — et la page possède la disposition.

- Recourez-y quand le contenu est un ensemble de boîtes à positions de monde fixes entre lesquelles des choses se connectent : une carte de topologie, une scène d'opérations, un diagramme posé à la main.
- Un plateau à voies dont les cartes se déplacent entre colonnes est un [Kanban](./kanban.md) ; un montage plein cadre nu pour un moteur de rendu est un [BlankCanvas](./blank-canvas.md) ; une caméra au-dessus de contenu libre sans modèle de nœuds est [NodeCanvas](./node-canvas.md). Les trois sont délibérément séparés — le plateau n'est pas un kanban et ne l'a jamais été.
- La *disposition* des nœuds reste l'affaire de la page : le plateau standardise comment les choses se connectent et se déplacent, il n'impose jamais un arrangement.

Le plateau porte lui-même les coins arrondis de la carte intégrée à la page : la racine prend le rayon du jeton `--radius-lg` du thème et découpe ses propres calques, l'hôte n'a donc plus à l'envelopper dans un cadre arrondi. Un hôte en pleine largeur règle `--hk-surface-radius: 0` sur le plateau (Vue) ou sur un ancêtre — la forme Rust n'a pas de prop de style, le réglage passe donc par une classe ou un enveloppeur de l'hôte.

## Importation

```tsx
import { HkBoard } from "@celestia-island/hikari";
import type { BoardEdgeInput, BoardNodeInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Board, BoardNode, BoardEdge, BoardCamera, BoardViewport
use hikari_components::prelude::*; // BoardProps, rsx!, VNode
```

La forme Vue est exportée comme `HkBoard` ; il y a aussi des alias du genre `HBoard` et `HKanban` dans le barillet, pour qu'une page existante important l'une ou l'autre graphie continue de marcher. En Rust, le miroir est une fonction ordinaire, `Board(BoardProps { … })`.

## Nœuds, coordonnées et jonctions cachées

Un nœud est un **rectangle de monde** : `id`, `x`, `y`, `w`, `h`, plus `label`, `kind`, `hidden`, `passthrough`, `draggable` facultatifs et une charge `data` libre que reçoit le slot à portée. Les positions sont en unités de monde — la caméra mappe `screen = world · k + (x, y)` avec `transform-origin: 0 0` — donc les coordonnées des nœuds ne changent jamais quand l'utilisateur zoome ou déplace.

`hidden: true` est l'idiome de jonction : le nœud ne peint rien mais compte encore comme extrémité d'arête, ce qui est la façon dont une page inscrit un coin à angle droit dans un tracé. `kind` devient le modificateur `hk-board-node--{kind}`, et un nœud dont le slot à portée est omis retombe sur la coquille fournie montrant `label`.

```hikari tsx
import { HkBoard } from "@celestia-island/hikari";
import type { BoardEdgeInput, BoardNodeInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "260px" };

const nodes: BoardNodeInput[] = [
  { id: "ingest", x: 40, y: 40, w: 140, h: 56, label: "Ingest", kind: "source" },
  { id: "corner", x: 220, y: 150, w: 0, h: 0, hidden: true },
  { id: "store", x: 300, y: 120, w: 150, h: 56, label: "Store", kind: "sink" },
];
const edges: BoardEdgeInput[] = [
  { id: "e1", from: "ingest", to: "corner" },
  { id: "e2", from: "corner", to: "store", dashed: true },
];

export default () => (
  <div style={frame}>
    <HkBoard nodes={nodes} edges={edges} minimap={false} />
  </div>
);
```

```hikari rust
let nodes = vec![
    BoardNode { id: "ingest".to_string(), x: 40.0, y: 40.0, w: 140.0, h: 56.0, label: "Ingest".to_string(), kind: "source".to_string(), ..Default::default() },
    BoardNode { id: "corner".to_string(), x: 220.0, y: 150.0, hidden: true, ..Default::default() },
    BoardNode { id: "store".to_string(), x: 300.0, y: 120.0, w: 150.0, h: 56.0, label: "Store".to_string(), kind: "sink".to_string(), ..Default::default() },
];
let edges = vec![
    BoardEdge::new("e1", "ingest", "corner"),
    BoardEdge { dashed: true, ..BoardEdge::new("e2", "corner", "store") },
];
rsx! {
    div { style: "position:relative;height:260px",
        Board {
            nodes: nodes,
            edges: edges,
            minimap: false,
            camera: BoardCamera::new(0.0, 0.0, 1.0),
            viewport: BoardViewport::new(800.0, 260.0),
        }
    }
}
```

Le miroir Rust rend le même DOM à partir des mêmes données — mais il le rend dans la caméra **contrôlée** que vous passez, pas dans une caméra qu'il a ajustée pour vous : Vue ajuste au montage (`fitOnMount` vaut `true` par défaut), et le miroir n'a aucun montage à accrocher, donc il peint ce que dit `camera`. C'est la première différence que la section suivante détaille.

## Arêtes, ancres et routage

Une arête est `id`, `from`, `to`, une liste `via` facultative d'ids de jonction, un `style` de tracé, un mode d'ancre à chaque bout, `ink`, `dashed` et `width`. Les ancres choisissent d'où la ligne quitte une boîte — centre, côté le plus proche, haut, en haut à gauche, ou l'étalement `fan` qui donne à chaque arête sortant du même nœud son propre emplacement — et le tracé décide de la forme entre les deux points d'ancre. `via` enchaîne l'arête par les centres des nœuds de jonction, ce qui est la façon dont un simple tracé orthogonal devient un escalier.

`width` vaut 1,5 par défaut et `ink` `rgb(var(--color-primary) / 38%)`. Une **chaîne vide** pour `ink` n'est pas « pas d'encre » : c'est un trait blanc, parce que le repli ne s'applique qu'à une valeur absente.

```hikari tsx
import { HkBoard } from "@celestia-island/hikari";
import type { BoardEdgeInput, BoardNodeInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "280px" };

const nodes: BoardNodeInput[] = [
  { id: "hub", x: 30, y: 100, w: 130, h: 60, label: "Hub", draggable: true },
  { id: "a", x: 300, y: 20, w: 120, h: 52, label: "Branch A" },
  { id: "b", x: 300, y: 110, w: 120, h: 52, label: "Branch B" },
  { id: "c", x: 300, y: 200, w: 120, h: 52, label: "Branch C" },
];
const edges: BoardEdgeInput[] = [
  { id: "ha", from: "hub", to: "a", style: "bezier", anchorFrom: "fan" },
  { id: "hb", from: "hub", to: "b", style: "orthogonal", anchorFrom: "fan" },
  { id: "hc", from: "hub", to: "c", style: "straight", anchorFrom: "fan", dashed: true },
];

export default () => (
  <div style={frame}>
    <HkBoard nodes={nodes} edges={edges} minimap={false} gridSize={20} />
  </div>
);
```

```hikari rust
let nodes = vec![
    BoardNode { draggable: true, label: "Hub".to_string(), ..BoardNode::new("hub", 30.0, 100.0, 130.0, 60.0) },
    BoardNode { label: "Branch A".to_string(), ..BoardNode::new("a", 300.0, 20.0, 120.0, 52.0) },
    BoardNode { label: "Branch B".to_string(), ..BoardNode::new("b", 300.0, 110.0, 120.0, 52.0) },
    BoardNode { label: "Branch C".to_string(), ..BoardNode::new("c", 300.0, 200.0, 120.0, 52.0) },
];
let edges = vec![
    BoardEdge { anchor_from: BoardAnchorMode::Fan, style: BoardEdgeStyle::Bezier, ..BoardEdge::new("ha", "hub", "a") },
    BoardEdge { anchor_from: BoardAnchorMode::Fan, style: BoardEdgeStyle::Orthogonal, ..BoardEdge::new("hb", "hub", "b") },
    BoardEdge { anchor_from: BoardAnchorMode::Fan, style: BoardEdgeStyle::Straight, dashed: true, ..BoardEdge::new("hc", "hub", "c") },
];
rsx! {
    div { style: "position:relative;height:280px",
        Board {
            nodes: nodes,
            edges: edges,
            grid_size: 20.0,
            minimap: false,
            camera: BoardCamera::new(0.0, 0.0, 1.0),
            viewport: BoardViewport::new(800.0, 280.0),
        }
    }
}
```

`BoardEdgeStyle` et `BoardAnchorMode` en Rust sont les mêmes quatre styles de tracé (droit / bézier / orthogonal, le défaut, / colonne vertébrale) et les mêmes cinq modes d'ancre (centre, le plus proche, haut, en haut à gauche, fan) que Vue nomme dans des props à chaîne, si bien que les deux cartes dessinent les mêmes trois tracés. Un nœud avec un `label` vide **et** sans contenu de slot rend une boîte de coquille vide des deux côtés — posez le libellé ou fournissez du contenu.

## La caméra : ajustée en Vue, contrôlée en Rust

Vue possède la caméra dans un composable : une échelle de zoom géométrique de 5 % avec un règlement animé, un zoom à la molette ancré au pointeur, un pincement à deux doigts, un déplacement d'arrière-plan borné, un ajustement et une réinitialisation, plus un `ResizeObserver` qui tient la mesure de la fenêtre à jour. Le miroir ne peut rien tenir de tout cela — la couche de vnodes ne possède aucun nœud DOM à mesurer et les composants ne peuvent pas tenir d'état de signal — donc il prend la caméra, la fenêtre et la mini-carte comme **props** et livre la surface de décision comme fonctions pures à la place :

- **Échelle** — `board_clamp_k`, `board_level_of`, `board_k_of`, `quantize_board_k`, `board_step_rung`.
- **Mapping** — `board_to_screen`, `board_to_world`, `board_zoom_at`.
- **Cadrage** — `board_clamp_pan`, `board_fit`, `board_tween_cam`, `board_ease_out_cubic`, `board_tween_progress`.
- **Contenu** — `board_bbox`, `board_content_bounds`.
- **Gestes** — `board_drag_position`, `board_drag_moved`, `board_press_is_click`.
- **Arêtes** — `board_fan_ordinals`, `board_anchor`, `board_edge_path`, `board_via_path`, `board_edge_paths`.

Un hôte Rust écrit donc la caméra qu'il veut dans `camera` et relit les événements de geste pour produire la suivante. Les défauts sont ceux de Vue : `min_k` 0,2, `max_k` 4, `grid_size` 24, une fenêtre de 800×600, et un plafond d'ajustement de 1,25 sauf si `fit_cap` le supplante. **[D]** Un prop n'est délibérément pas transmis : `on_wheel` est déclaré mais le miroir lie son propre écouteur de molette uniquement à `preventDefault` (un plateau interactif ne doit pas laisser la page défiler sous le geste) et ne l'appelle jamais. C'est un choix, pas une limite de plateforme — la caméra est celle de l'hôte, pilotée par `camera`.

```hikari rust
rsx! {
    div { style: "position:relative;height:240px",
        Board {
            nodes: vec![
                BoardNode::new("zoomed", 40.0, 40.0, 160.0, 64.0),
                BoardNode::new("neighbour", 260.0, 140.0, 160.0, 64.0),
            ],
            grid: false,
            minimap: false,
            camera: BoardCamera::new(-60.0, -30.0, 1.6),
            viewport: BoardViewport::new(560.0, 240.0),
        }
    }
}
```

C'est l'image fixe contrôlée que montre la barrière Rust : une caméra à 1,6× centrée hors de l'origine, avec la grille coupée pour que la transformation soit lisible sur une seule capture. Rien dedans ne s'anime, parce qu'une capture n'exécute jamais d'interpolation.

## Interaction

Le plateau de Vue est interactif par défaut (`interactive`) : la molette zoome autour du pointeur, un glisser sur l'arrière-plan déplace dans les bornes, un nœud `draggable` se déplace en coordonnées de monde et émet `node-move` avec la référence de nœud vivante plus les nouveaux `x` / `y`, et une pression de nœud suivie d'un relâchement émet `nodeClick`. `minimap` monte `HkMinimap` épinglé en bas à droite, câblé à la même caméra.

Le miroir Rust transmet les événements bruts à la place : `on_pointer_down` / `on_pointer_move` / `on_pointer_up` / `on_pointer_cancel` (tous conditionnés à `interactive`, exactement comme les gestionnaires de Vue) et, par nœud, `on_node_pointer_down` portant le rectangle de monde du nœud plus le pointeur typé. La correction `pxScale()` de Chromium est celle de l'hôte, injectée dans le `px_scale` de `board_drag_position`.

- **`nodeClick` se dérive différemment.** Vue suit la pression sur la racine et applique une tolérance de 3 px, pour qu'un glisser qui se termine sur un nœud ne soit pas un clic. Le miroir déclenche `on_node_click` depuis l'événement `click` propre à la boîte du nœud — un clic natif n'a **aucun seuil de déplacement**, donc un glisser se terminant sur le même nœud le déclenche aussi. Un hôte qui doit avaler les clics de queue de glisser le filtre avec `board_press_is_click`.
- **La fin d'un geste est récupérée, pas observée.** Vue écoute le relâchement sur `window` ; un composant ici ne le peut pas. Le pointerup propre à la racine couvre tout relâchement dans le plateau, et le premier pointer-move rapportant qu'aucun bouton n'est tenu pendant que la pression est encore verrouillée est rapporté comme le relâchement qui a eu lieu ailleurs.
- **Le pincement à deux doigts est hors de portée.** Le miroir suit une seule pression, donc le pincement ne peut pas être reconstruit à partir de ses propres événements ; `board_zoom_at` reste exporté pour un hôte qui suit de vrais ids de pointeur.

**[D]** `snap` est réservé à Vue : la règle d'atterrissage est livrée comme la fonction pure `snapGridPoint` : c'est l'hôte qui décide si un nœud glissé atterrit sur le maillage et dans quelle unité ; `board_drag_position` reste l'atterrissage sans aimantation (unités de monde entières) et ne reçoit pas d'argument de grille. C'est le même partage que `on_wheel` ci-dessus : le geste appartient à l'hôte, et le miroir ne fournit que la GÉOMÉTRIE : il ne porte aucune règle d'aimantation, si bien qu'un hôte Rust qui veut le même atterrissage porte `snapGridPoint` et l'applique à l'atterrissage non arrondi (`start + delta`), pas au `board_drag_position` déjà arrondi. Il est indépendant de `grid` : celui-ci ne peint que les points, donc `grid: false` avec `snap: true` s'aimante encore à des frontières non tracées.

```hikari tsx
import { HkBoard } from "@celestia-island/hikari";
import type { BoardEdgeInput, BoardNodeInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "260px" };

const layout: BoardNodeInput[] = [
  { id: "left", x: 40, y: 90, w: 140, h: 60, label: "Drag me", draggable: true },
  { id: "right", x: 320, y: 90, w: 140, h: 60, label: "Target" },
];
const edges: BoardEdgeInput[] = [{ id: "l-r", from: "left", to: "right" }];

export default () => {
  const nodes = ref<BoardNodeInput[]>(layout.map((node) => ({ ...node })));
  const moves = ref(0);
  return (
    <div>
      <div style={frame}>
        <HkBoard
          nodes={nodes.value}
          edges={edges}
          minimap={false}
          onNodeMove={(node: BoardNodeInput, x: number, y: number) => {
            moves.value += 1;
            const target = nodes.value.find((candidate) => candidate.id === node.id);
            if (target) {
              target.x = x;
              target.y = y;
            }
          }}
        />
      </div>
      <p>Node moves reported: {moves.value}</p>
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "position:relative;height:260px",
        Board {
            nodes: vec![
                BoardNode { draggable: true, label: "Drag me".to_string(), ..BoardNode::new("left", 40.0, 90.0, 140.0, 60.0) },
                BoardNode { label: "Target".to_string(), ..BoardNode::new("right", 320.0, 90.0, 140.0, 60.0) },
            ],
            edges: vec![BoardEdge::new("l-r", "left", "right")],
            minimap: false,
            camera: BoardCamera::new(0.0, 0.0, 1.0),
            viewport: BoardViewport::new(800.0, 260.0),
        }
    }
}
```

L'échantillon Vue est l'interactif : le plateau mute l'objet nœud **en place** pendant un glisser et émet la référence vivante, donc l'hôte doit passer des objets nœud profonds, réactifs et mutables, pas des copies gelées. L'échantillon Rust est le même graphe en image fixe — une capture n'exécute jamais de geste, donc la boîte « Drag me » reste là où les données la mettent.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `nodes` | `Array as PropType<BoardNodeInput[]>` | `() => []` | — |
| `edges` | `Array as PropType<BoardEdgeInput[]>` | `() => []` | — |
| `interactive` | `Boolean` | `true` | — |
| `grid` | `Boolean` | `true` | — |
| `gridSize` | `Number` | `24` | — |
| `snap` | `Boolean` | `false` | — |
| `minimap` | `Boolean` | `true` | — |
| `minimapCollapsible` | `Boolean` | `false` | — |
| `zoomLadder` | `String as PropType<BoardZoomLadder>` | `"geometric"` | — |
| `zoomStepPercent` | `Number` | `5` | — |
| `pan` | `String as PropType<BoardPanMode>` | `"clamp"` | — |
| `minK` | `Number` | `0.2` | — |
| `maxK` | `Number` | `4` | — |
| `fitCap` | `Number` | `undefined` | — |
| `fitEndReserve` | `Number` | `0` | — |
| `animated` | `Boolean` | `true` | — |
| `fitOnMount` | `Boolean` | `true` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `nodeClick` | `BoardNodeInput` |
| `nodeMove` | `BoardNodeInput, number, number` |
| `viewportChange` | `BoardCamera` |

### Rust

**Propriétés** — `Board`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `nodes` | `Vec<BoardNode>` | `[]` | The nodes, in paint order (Vue `nodes`). |
| `edges` | `Vec<BoardEdge>` | `[]` | The edges (Vue `edges`). |
| `interactive` | `bool` | `true` | Wire wheel / pointer gestures (Vue `interactive`; node presses always reach the host, because Vue tracks them for clicks regardless). |
| `grid` | `bool` | `true` | The engineering dot grid (Vue `grid`). |
| `grid_size` | `f64` | `BOARD_DEFAULT_GRID_SIZE (24.0)` | World units per grid step (Vue `gridSize`). |
| `minimap` | `bool` | `true` | The minimap dock (Vue `minimap`). |
| `camera` | `BoardCamera` | `Default::default()` | The camera — CONTROLLED (Vue: `useBoardCamera`'s `camera` ref). |
| `viewport` | `BoardViewport` | `Default::default()` | The measured viewport box (Vue: `viewportSize`, fed by the ResizeObserver). |
| `min_k` | `f64` | `BOARD_DEFAULT_MIN_K (BOARD_K_MIN)` | The ladder's floor (Vue `minK`). |
| `max_k` | `f64` | `BOARD_DEFAULT_MAX_K (BOARD_K_MAX)` | The ladder's ceiling (Vue `maxK`). |
| `fit_cap` | `Option<f64>` | `None` | Ceiling for the fit zoom (Vue `fitCap`; `None` keeps `BOARD_FIT_CAP`). |
| `animated` | `bool` | `true` | Animate camera settles (Vue `animated`; a reduced-motion host snaps instead, which is its call). |
| `fit_on_mount` | `bool` | `true` | Fit the board on mount and after an unplaced start (Vue `fitOnMount`). |
| `minimap_content` | `Option<Element>` | `None` | The rendered minimap (see the header note on the dock). |
| `class` | `String` | `""` | Extra class appended to the board root (Vue's attribute fallthrough). |
| `on_wheel` | `Option<EventHandler<WheelEvent>>` | `None` | Wheel gesture (Vue: the imperative non-passive listener). |
| `on_pointer_down` | `Option<EventHandler<PointerEvent>>` | `None` | Viewport pointer press (Vue `onPointerDown`). |
| `on_pointer_move` | `Option<EventHandler<PointerEvent>>` | `None` | Viewport pointer move (Vue `onPointerMove`). |
| `on_pointer_up` | `Option<EventHandler<PointerEvent>>` | `None` | Viewport pointer release (Vue `onPointerUp`; Vue resolves a node click here — see `board_press_is_click`). |
| `on_pointer_cancel` | `Option<EventHandler<PointerEvent>>` | `None` | Viewport pointer cancel (Vue `onPointerCancel`: an aborted gesture must never synthesise a click). |
| `on_node_pointer_down` | `Option<EventHandler<BoardNodePress>>` | `None` | A press that started on a node (Vue `onNodePointerDown`). |
| `on_node_click` | `Option<EventHandler<BoardNodeRef>>` | `None` | A node's click (Vue `nodeClick`). |

<!-- api:end -->

## Accessibilité

- La racine du plateau est un div sans rôle ni nom accessible, et les coquilles de nœuds sont des div : le graphe s'annonce comme une suite de texte, sans notion de nœuds, d'arêtes ni de connexions. Un hôte qui a besoin d'un graphe navigable devrait exposer une représentation textuelle ou en liste parallèle des mêmes données.
- Rien sur la surface n'est focalisable. Ni déplacement clavier, ni zoom clavier, ni nœud focalisable — un utilisateur au clavier ne peut pas atteindre le graphe du tout. La mini-carte n'y change rien.
- Les nœuds `draggable` rapportent un clic **et** une pression ; la tolérance de 3 px de Vue est ce qui empêche là-bas un glisser de devenir un clic, et le miroir Rust n'a pas cette garde (voir la section interaction), donc un hôte Rust doit la poser.
- Souris et stylet pilotent les gestes du miroir par la vraie famille de pointeurs ; un écran tactile produit une tape qui marche et un déplacement à un doigt qui marche là où l'hôte transmet la chaîne de pointeurs, et il n'y a pas de pincement.
- La grille de points est décorative (`pointer-events: none`) et n'est pas annoncée ; `grid: false` la retire visuellement mais garde l'élément monté.

## Composants associés

- [Kanban](./kanban.md) — le plateau à voies et cartes, pour des éléments de travail qui se déplacent entre colonnes plutôt que des nœuds reliés entre eux.
