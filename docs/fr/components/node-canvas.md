---
title: Canevas de nœuds
icon: waypoints
component:
  layer: layer3
  group: canvas-visualization
  order: 220
  vue: HkNodeCanvas
  rust: NodeCanvas
---

# NodeCanvas Canevas de nœuds

`HkNodeCanvas` est la vue de base d'une surface de nœuds déplaçable et zoomable : une caméra au-dessus d'un contenu, avec une couche d'arêtes, une couche Canvas2D facultative, une surcouche en espace écran et un amarrage de mini-carte. Les topologies industrielles, les pipelines média, les cartes de sujets et les diagrammes en échelle ont tous la même forme — une caméra au-dessus d'un contenu — et c'est cette forme.

- Recourez-y quand le contenu est libre (tout ce que vous pouvez dessiner en unités de monde) et que le travail du composant est la caméra : zoom à la molette sur une grille fixe, déplacement au glisser, `fit()`, pincement, et le mapping écran ↔ monde.
- Un graphe dont le contenu est un ensemble de boîtes que le composant positionne pour vous, avec glisser de nœuds et une caméra qu'il possède, est [Board](./board.md). Un plateau à voies de cartes est [Kanban](./kanban.md) ; le montage vide sous le tout est [BlankCanvas](./blank-canvas.md).
- Tout le reste — l'allure des nœuds, leurs données, leur disposition — est à vous, dessiné par le slot par défaut en unités de **monde**.

## Importation

```tsx
import { HkNodeCanvas, NODE_CANVAS_DEFAULTS } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // NodeCanvas, NodeCanvasCamera, NodeCanvasEdge, NodeCanvasBounds, EdgeRouting, EdgeSide
use hikari_components::prelude::*; // NodeCanvasProps, rsx!, VNode
```

`NODE_CANVAS_DEFAULTS` est l'objet des défauts (`zoomFactor` 1,05, `minZoom` 0,2, `maxZoom` 4, `zoomGridStep` 0,05, `fitPadding` 40, `fitCap` 1,25) ; le miroir épingle les six mêmes comme constantes `NODE_CANVAS_*`. En Rust, le miroir est une fonction ordinaire, `NodeCanvas(NodeCanvasProps { … })`.

## Les quatre couches et la transformation de caméra

Le rendu, de haut en bas :

```text
div.hk-node-canvas [data-pannable] [aria-label] [touch-action:none]
  canvas.hk-node-canvas-canvas     ← your 2D context target (pointer-events: none)
  svg.hk-node-canvas-edges         ← the routed edges, inside the camera transform
    g[transform="translate(X Y) scale(K)"]
  div.hk-node-canvas-layer         ← the default slot: WORLD units
    style="transform: translate(Xpx, Ypx) scale(K)"
  div.hk-node-canvas-overlay       ← the overlay slot: SCREEN units, unscaled
  div.hk-node-canvas-minimap       ← the minimap slot, in a corner
```

La caméra est `{ k, x, y }` : `k` est le facteur de zoom (1 vaut 1:1) et `x` / `y` translatent l'origine du contenu en pixels **d'écran**. La couche applique `translate(x, y) scale(k)` depuis un `transform-origin: 0 0`, donc la coordonnée de monde `w` se peint à `w · k + (x, y)`. La surcouche ne se met délibérément *pas* à l'échelle — l'habillage reste lisible à tout zoom.

```hikari tsx
import { HkNodeCanvas } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "220px" };
const node: CSSProperties = {
  position: "absolute",
  left: "0px",
  top: "0px",
  width: "160px",
  height: "64px",
  padding: "12px",
  background: "#1d232c",
  color: "#c9d1d9",
  borderRadius: "8px",
};
const tag: CSSProperties = { position: "absolute", bottom: "8px", right: "8px", color: "#8b949e", fontSize: "12px" };

export default () => (
  <div style={frame}>
    <HkNodeCanvas
      contentBounds={{ x: 0, y: 0, width: 520, height: 260 }}
      minimap={false}
      ariaLabel="Pipeline"
      v-slots={{
        default: () => <div style={node}>Compressor</div>,
        overlay: () => <span style={tag}>1:1</span>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:220px",
        NodeCanvas {
            width: 640.0,
            height: 220.0,
            content_bounds: Some(NodeCanvasBounds { x: 0.0, y: 0.0, width: 520.0, height: 260.0 }),
            minimap: false,
            aria_label: Some("Pipeline".to_string()),
            camera: Some(NodeCanvasCamera { k: 1.0, x: 0.0, y: 0.0 }),
            children: rsx! {
                div { style: "position:absolute;left:0;top:0;width:160px;height:64px;padding:12px;background:#1d232c;color:#c9d1d9;border-radius:8px",
                    "Compressor"
                }
            },
            overlay: rsx! {
                span { style: "position:absolute;bottom:8px;right:8px;color:#8b949e;font-size:12px", "1:1" }
            },
        }
    }
}
```

Les champs `children` / `overlay` / `minimap_slot` n'ont pas de défaut, donc chacun est un `Option<Element>` sur le fil ; `children` et `overlay` prennent un bloc `rsx!` nu ci-dessus (la règle de slot de ce composant). Un slot **vide** ne peut pas s'écrire `rsx! {}` — la macro le rejette avec « Expected element, braced expression, or control flow » — donc un canevas sans contenu par défaut passe un élément vide tel que `rsx! { span { } }` à la place.

## Zoom, déplacement, ajustement et bornage

Vue possède la caméra sauf si vous passez `camera` en `v-model:camera` ; avec une caméra contrôlée, il mire vos écritures par une petite file de demandes en attente et cesse l'ajustement automatique. Le jeu de gestes :

- La **molette** zoome de `zoomFactor` par cran, ancré au pointeur, aligné sur `zoomGridStep` (`0` désactive l'alignement) et borné à `[minZoom, maxZoom]`.
- Le **glisser** déplace ; une pression doit parcourir une distance avant de compter comme glisser (`PAN_SLOP`), sinon c'est une tape.
- Le **pincement** zoome autour du point médian de deux pointeurs tactiles (quand `pinchable`).
- **`fit()`** cadre `contentBounds` avec `fitPadding` autour, plafonné à `fitCap` pour qu'un petit graphe ne soit pas gonflé.
- **`clampToBounds`** (actif par défaut) refuse toute caméra qui pousserait l'enveloppe du contenu à plus d'une demi-fenêtre au-delà du bord visible.

`fitOnLoad` cadre la caméra **propre** au composant au démarrage, et s'arrête définitivement une fois la caméra déplacée à la main — pour qu'un changement tardif de `contentBounds` ne jette pas la vue de l'utilisateur. `fitControlled` fait adhérer une caméra fournie par l'hôte à ce premier cadrage.

Le miroir transforme tout cela en aides pures que l'hôte pilote : `node_canvas_zoom_by`, `node_canvas_fit_camera`, `node_canvas_settle`, `node_canvas_clamp_camera_to_bounds`, `node_canvas_lod_level`, `node_canvas_layer_transform`, `node_canvas_world_to_screen`.

```hikari rust
rsx! {
    div { style: "height:220px",
        NodeCanvas {
            width: 640.0,
            height: 220.0,
            content_bounds: Some(NodeCanvasBounds { x: 0.0, y: 0.0, width: 520.0, height: 260.0 }),
            minimap: false,
            camera: Some(NodeCanvasCamera { k: 1.6, x: -40.0, y: -24.0 }),
            children: rsx! {
                div { style: "position:absolute;left:0;top:0;width:160px;height:64px;background:#1d232c;color:#c9d1d9;border-radius:8px;display:grid;place-items:center",
                    "Compressor"
                }
                div { style: "position:absolute;left:260px;top:120px;width:160px;height:64px;background:#1d232c;color:#c9d1d9;border-radius:8px;display:grid;place-items:center",
                    "Radiator"
                }
            },
            overlay: rsx! {
                span { style: "position:absolute;bottom:8px;right:8px;color:#8b949e;font-size:12px", "160%" }
            },
        }
    }
}
```

La capture est une **image fixe contrôlée** : une caméra à 1,6× translatée hors de l'origine. Rien ne s'anime et aucun geste ne tourne — la barrière Rust montre où le prop `camera` met le contenu, ce qui est exactement ce que verra un hôte qui pilote la caméra lui-même.

## Arêtes : routage, côtés et la conséquence du balisage injecté

Une arête est `{ id, from, to, type?, label?, routing?, color?, width?, dashed?, fromSide?, toSide?, subpaths? }`, avec `from` / `to` en coordonnées de **monde**. `edgeRouting` choisit la stratégie par défaut et une arête individuelle la supplante : `bezier` (un cubique dont les points de contrôle sortent le long des normales du côté d'ancre, le défaut), `orthogonal` (un coude Manhattan), ou `direct` (une ligne droite). `fromSide` / `toSide` (`N` / `S` / `E` / `W`) épinglent le côté par lequel la ligne sort et arrive au lieu de laisser le routeur deviner depuis le delta ; `subpaths` supplante entièrement la géométrie visible pour des tracés posés à la main.

`interactiveEdges` est coupé par défaut. L'activer ajoute un trait de collision épais et invisible sur chaque arête, une mise en évidence au survol qui atténue le reste (`hoverDimming`), et les événements `edge-hover` / `edge-click` / `edge-contextmenu` — un appui long tactile sur une arête synthétise le menu contextuel, pour que pointeur et tactile partagent un seul chemin de menu.

**[D]** La couche d'arêtes du miroir Rust est du balisage injecté : l'arbre d'éléments de tairitsu n'a aucun chemin de création en espace de noms SVG, donc tout le `<svg>` passe par `dangerous_inner_html` sur un hôte `display:contents`. Un sous-arbre injecté ne porte aucune liaison d'événement vdom, donc le protocole survol / clic / menu contextuel est **côté hôte** là-bas. Le balisage expose encore `data-edge-id` et `data-edge-type` sur chaque trait, le survol et la sélection sont des props contrôlés (`hovered_edge_id` / `selected_edge_id`), et les règles survivent comme aides pures : `node_canvas_edge_classes`, `node_canvas_edge_hit_width`, `node_canvas_edge_hold_survives`.

```hikari tsx
import { HkNodeCanvas } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

type Camera = { k: number; x: number; y: number };
type Edge = {
  id: string;
  from: { x: number; y: number };
  to: { x: number; y: number };
  label?: string;
  routing?: "bezier" | "orthogonal" | "direct";
  dashed?: boolean;
};

const frame: CSSProperties = { height: "200px" };
const camera: Camera = { k: 1, x: 0, y: 0 };
const edges: Edge[] = [
  { id: "steam", from: { x: 160, y: 32 }, to: { x: 300, y: 32 }, label: "steam", routing: "bezier" },
  { id: "water", from: { x: 160, y: 96 }, to: { x: 300, y: 96 }, routing: "orthogonal", dashed: true },
];

export default () => (
  <div style={frame}>
    <HkNodeCanvas
      camera={camera}
      edges={edges}
      edgeRouting="direct"
      interactiveEdges={true}
      selectedEdgeId="water"
      contentBounds={{ x: 0, y: 0, width: 460, height: 160 }}
      minimap={false}
      ariaLabel="Two-pipe schematic"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:200px",
        NodeCanvas {
            width: 640.0,
            height: 200.0,
            content_bounds: Some(NodeCanvasBounds { x: 0.0, y: 0.0, width: 460.0, height: 160.0 }),
            minimap: false,
            camera: Some(NodeCanvasCamera { k: 1.0, x: 0.0, y: 0.0 }),
            edge_routing: EdgeRouting::Direct,
            interactive_edges: true,
            selected_edge_id: Some("water".to_string()),
            edges: vec![
                NodeCanvasEdge {
                    id: "steam".to_string(),
                    from: NodeCanvasPoint { x: 160.0, y: 32.0 },
                    to: NodeCanvasPoint { x: 300.0, y: 32.0 },
                    label: Some("steam".to_string()),
                    routing: Some(EdgeRouting::Bezier),
                    ..Default::default()
                },
                NodeCanvasEdge {
                    id: "water".to_string(),
                    from: NodeCanvasPoint { x: 160.0, y: 96.0 },
                    to: NodeCanvasPoint { x: 300.0, y: 96.0 },
                    routing: Some(EdgeRouting::Orthogonal),
                    dashed: Some(true),
                    ..Default::default()
                },
            ],
            children: rsx! { span { } },
            overlay: rsx! { span { } },
        }
    }
}
```

`selectedEdgeId` est la sélection de l'hôte et garde cette arête dans la classe sélectionnée quel que soit le survol ; en Vue c'est un prop, en Rust `selected_edge_id`, et les deux formes épellent la charge de la même façon. Les exemples Vue ci-dessus déclarent localement les formes de caméra et d'arête (`type Camera` / `type Edge`) parce que le barillet exporte le composant et `NODE_CANVAS_DEFAULTS` mais pas les interfaces de géométrie — le composant les réexporte de son propre module, pas de la racine du paquet.

## Mode impression et les exportateurs retirés

`printMode` transforme la surface en boîte papier fixe (`printPaper` choisit le format, `auto` suit la fenêtre), retire `data-pannable`, et délie tout geste, molette comprise — une surface d'impression ne prend jamais de défilement. Le miroir garde `print_mode` + `print_paper` et épingle la boîte par `node_canvas_paper_size`.

Vue expose aussi `exportSVG()` et `exportPNG()`. Ils sont **retirés du miroir** : ils bâtissent des nœuds DOM, ce qu'un hôte WASI ne peut pas. La charge vectorielle est déjà dans le DOM comme balisage injecté, donc un hôte Rust sérialise ce qu'il a rendu.

```hikari rust
rsx! {
    div { style: "height:220px",
        NodeCanvas {
            width: 640.0,
            height: 220.0,
            print_mode: true,
            minimap: false,
            aria_label: Some("Printed schematic".to_string()),
            camera: Some(NodeCanvasCamera { k: 1.0, x: 0.0, y: 0.0 }),
            children: rsx! {
                div { style: "position:absolute;left:20px;top:20px;width:200px;height:80px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center",
                    "Printed layout"
                }
            },
            overlay: rsx! { span { } },
        }
    }
}
```

## Interaction

Les gestes de Vue utilisent la famille de pointeurs : `pointerdown` / `pointermove` / `pointerup` / `pointercancel` plus un relâchement au niveau de la fenêtre, avec une vraie capture de pointeur et un `ResizeObserver` qui tient la mesure de la fenêtre à jour. Le miroir re-base toute la machine sur la **famille souris** (`mousedown` / `mousemove` / `mouseup`) et garde son état de geste dans un registre au niveau du module indexé par `instance_key`, le `PAN_SLOP` de Vue filtrant encore le premier déplacement.

Les conséquences sont déclarées, pas accidentelles :

- **Le déplacement tactile est indisponible.** Un écran tactile ne produit aucune séquence `mousemove`, donc la chaîne à la souris ne démarre jamais.
- **Un déplacement qui quitte la surface cesse de suivre** jusqu'au retour du pointeur ; le `mouseup` au niveau de la racine termine un relâchement dans la surface, et un relâchement hors d'elle est à rapporter par l'hôte (`node_canvas_blur` est la soupape d'échappement).
- **Le pincement à deux pointeurs est inatteignable** depuis les liaisons propres au composant : la souris se lit comme un seul id de pointeur. La machine de pincement pure reste exportée pour un hôte qui suit de vrais ids de pointeur.
- **La molette ne fait rien avancer.** Le gestionnaire appelle `preventDefault` tant que `zoomable` (la page ne doit pas défiler sous le canevas) et ne lit aucune charge : c'est l'hôte qui pilote la caméra par le prop `camera`.
- **`instance_key` doit être non vide** pour que les gestes s'enregistrent. Une clé non posée aliasserait chaque canevas à clé par défaut dans un même emplacement de registre partagé, donc les fonctions du registre court-circuitent sur la chaîne vide.

```hikari tsx
import { HkNodeCanvas } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "220px" };
const node: CSSProperties = {
  position: "absolute",
  left: "40px",
  top: "40px",
  width: "180px",
  height: "72px",
  padding: "12px",
  background: "#1d232c",
  color: "#c9d1d9",
  borderRadius: "8px",
};

export default () => {
  const camera = ref({ k: 1, x: 0, y: 0 });
  return (
    <div style={frame}>
      <HkNodeCanvas
        v-model:camera={camera.value}
        contentBounds={{ x: 0, y: 0, width: 460, height: 220 }}
        minimap={false}
        ariaLabel="Pannable pipeline"
        v-slots={{ default: () => <div style={node}>Wheel to zoom, drag to pan</div> }}
      />
    </div>
  );
};
```

C'est la carte interactive : la molette zoome autour du pointeur en s'alignant sur la grille de 0,05, un glisser d'arrière-plan déplace, et `fit()` est disponible par la poignée exposée du composant. Il n'y a aucun fond Rust pour elle — une capture est une image fixe et toute la carte est le geste.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `camera` | <code>Object as PropType&lt;NodeCanvasCamera &#124; undefined&gt;</code> | `undefined` | — |
| `contentBounds` | <code>Object as PropType&lt;NodeCanvasBounds &#124; null&gt;</code> | `null` | — |
| `minZoom` | `Number` | `NODE_CANVAS_DEFAULTS.minZoom` | — |
| `maxZoom` | `Number` | `NODE_CANVAS_DEFAULTS.maxZoom` | — |
| `zoomFactor` | `Number` | `NODE_CANVAS_DEFAULTS.zoomFactor` | — |
| `zoomGridStep` | `Number` | `NODE_CANVAS_DEFAULTS.zoomGridStep` | — |
| `fitPadding` | `Number` | `NODE_CANVAS_DEFAULTS.fitPadding` | — |
| `fitCap` | `Number` | `NODE_CANVAS_DEFAULTS.fitCap` | — |
| `fitFloor` | `Number` | `undefined` | — |
| `fitOnLoad` | `Boolean` | `true` | — |
| `fitControlled` | `Boolean` | `false` | — |
| `pannable` | `Boolean` | `true` | — |
| `zoomable` | `Boolean` | `true` | — |
| `clampToBounds` | `Boolean` | `true` | — |
| `minimap` | `Boolean` | `true` | — |
| `minimapPlacement` | `String as PropType<MinimapPlacement>` | `"bottom-right"` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `edges` | `Array as PropType<NodeCanvasEdge[]>` | `() => []` | — |
| `edgeRouting` | `String as PropType<EdgeRouting>` | `"bezier" as EdgeRouting` | — |
| `interactiveEdges` | `Boolean` | `false` | — |
| `selectedEdgeId` | <code>String as PropType&lt;string &#124; null &#124; undefined&gt;</code> | `undefined` | — |
| `hoverDimming` | `Boolean` | `true` | — |
| `lodThresholds` | `Object as PropType<LodThresholds>` | `() => ({ ...LOD_DEFAULTS })` | — |
| `onFrame` | <code>Function as PropType&lt;((frame: NodeCanvasFrameContext) =&gt; void) &#124; undefined&gt;</code> | `undefined` | — |
| `printMode` | `Boolean` | `false` | — |
| `printPaper` | `String as PropType<PrintPaper>` | `"auto" as PrintPaper` | — |
| `tweenMs` | `Number` | `0` | — |
| `pinchable` | `Boolean` | `true` | — |
| `respectReducedMotion` | `Boolean` | `true` | — |
| `pointerScale` | <code>Function as PropType&lt;(() =&gt; { x: number; y: number }) &#124; undefined&gt;</code> | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:camera` | — |
| `edge-hover` | — |
| `edge-click` | — |
| `edge-contextmenu` | — |

### Rust

**Propriétés** — `NodeCanvas`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `camera` | `Option<NodeCanvasCamera>` | `None` | The controlled camera (Vue: `camera`, `v-model:camera`). |
| `inner_camera` | `Option<NodeCanvasCamera>` | `None` | Vue's internal seed camera (used only when `camera` is absent — Vue's `inner` ref, which `fitOnLoad` frames). |
| `content_bounds` | `Option<NodeCanvasBounds>` | `None` | The content hull, in world units — what `fit` frames and what the bounds clamp refuses to strand. |
| `width` | `f64` | `0.0` | The measured viewport in CSS px (Vue: the `ResizeObserver`). |
| `height` | `f64` | `0.0` | — |
| `origin` | `Option<NodeCanvasPoint>` | `None` | The root box's client-space origin, subtracted from a pointer position before a wheel zoom or a pinch (Vue: `getBoundingClientRect()`). |
| `min_zoom` | `f64` | `NODE_CANVAS_MIN_ZOOM (0.2)` | Smallest zoom the camera will settle on. |
| `max_zoom` | `f64` | `NODE_CANVAS_MAX_ZOOM (4.0)` | Largest zoom the camera will settle on. |
| `zoom_factor` | `f64` | `NODE_CANVAS_ZOOM_FACTOR (1.05)` | One wheel/trackpad step multiplies zoom by this factor. |
| `zoom_grid_step` | `f64` | `NODE_CANVAS_ZOOM_GRID_STEP (0.05)` | Zoom is snapped to this grid (0 disables snapping). |
| `fit_padding` | `f64` | `NODE_CANVAS_FIT_PADDING (40.0)` | Padding (px) left around the content when fitting. |
| `fit_cap` | `f64` | `NODE_CANVAS_FIT_CAP (1.25)` | Largest zoom `fit` will choose. |
| `fit_floor` | `Option<f64>` | `None` | Smallest zoom `fit` will choose, independent of the manual minimum. |
| `fit_on_load` | `bool` | `true` | Frame the content immediately instead of starting at 1:1. |
| `fit_controlled` | `bool` | `false` | Also frame a host-supplied `camera` (Vue: `fitControlled`). |
| `pannable` | `bool` | `true` | Whether dragging pans the camera. |
| `zoomable` | `bool` | `true` | Whether the wheel zooms. |
| `clamp_to_bounds` | `bool` | `true` | Keep the content within reach (the bounds clamp). |
| `minimap` | `bool` | `true` | Mount the minimap in the corner (Vue: `minimap`). |
| `minimap_placement` | `MinimapPlacement` | `MinimapPlacement::BottomRight` | Which corner the minimap takes. |
| `aria_label` | `Option<String>` | `None` | The surface's accessible name. |
| `edges` | `Vec<NodeCanvasEdge>` | `[]` | Edges to render between nodes. |
| `edge_routing` | `EdgeRouting` | `EdgeRouting::Bezier` | Default routing strategy for edges (each edge may override it). |
| `interactive_edges` | `bool` | `false` | Make the edge layer interactive: halo ink, the hover/dim class table and the fat hit strokes. |
| `selected_edge_id` | `Option<String>` | `None` | The edge id that stays highlighted regardless of hover — the host's selection. |
| `hover_dimming` | `bool` | `true` | Dim the edges that are neither hovered nor selected while one IS hovered. |
| `lod_thresholds` | `LodThresholds` | `LodThresholds::default()` | Zoom thresholds for level of detail. |
| `print_mode` | `bool` | `false` | Print mode: no gestures, a fixed paper box. |
| `print_paper` | `PrintPaper` | `PrintPaper::Auto` | Paper size for print mode (`auto` follows the viewport). |
| `tween_ms` | `f64` | `0.0` | Camera tween duration in ms (0 disables tweening). |
| `pinchable` | `bool` | `true` | Two-finger pinch-to-zoom on touch devices. |
| `respect_reduced_motion` | `bool` | `true` | Snap tweens when reduced motion is active. |
| `reduced_motion` | `bool` | `false` | Whether reduced motion is active (Vue: a `matchMedia` computed). |
| `pointer_scale` | `(f64, f64)` | `(1.0, 1.0)` | DPI scale provider: maps pointer coordinates to drawn coordinates for a canvas inside a CSS `zoom`/`transform: scale()` container. |
| `hovered_edge_id` | `Option<String>` | `None` | The controlled hovered edge id (Vue's `hoveredEdgeId` ref — see the header for why it cannot be the component's). |
| `instance_key` | `String` | `""` | The gesture registry key (Vue's per-mount closures). |
| `canvas_id` | `Option<String>` | `None` | The canvas element's DOM id, so the host can acquire the 2D context. |
| `children` | `Element` | `(empty)` | Default slot: the host draws node content in WORLD coordinates. |
| `overlay` | `Element` | `(empty)` | Overlay slot: screen-coordinate chrome (inspectors, rails, HUD). |
| `minimap_slot` | `Element` | `(empty)` | Minimap slot: the component owns where the map sits, the host owns what it shows. |
| `on_camera_change` | `Option<EventHandler<NodeCanvasCamera>>` | `None` | A gesture (or an imperative camera move) resolved to a new camera. |

<!-- api:end -->

## Accessibilité

- La racine est un div qui prend son `aria-label` d'`ariaLabel`, mais un `div` sans rôle n'est pas une région nommée : le libellé est surtout inerte. Enveloppez le canevas dans le repère dont la page a besoin.
- Rien dedans n'est focalisable, et aucune forme ne livre de déplacement ni de zoom clavier. Une surface réservée à la souris est la lecture honnête ; un chemin clavier est du travail d'hôte.
- `touch-action: none` n'est posé en ligne que quand `pannable` ou `zoomable`, et seulement hors du mode impression, pour qu'une surface qui consomme le geste arrête le défilement de la page sous le doigt et qu'une surface d'impression ne le fasse jamais.
- Les traits de collision des arêtes n'existent que tant qu'`interactiveEdges` est actif, et ce sont des éléments `path` non focalisables — le menu contextuel qu'ils ouvrent n'est qu'au pointeur et au tactile. Fournissez un second chemin vers la même action.
- `printMode` retire la surface de geste mais garde la charge visuelle, ce qui est la bonne forme pour « rends ceci, n'interagis pas avec ».

## Composants associés

- [Board](./board.md) — le plateau de nœuds et d'arêtes qui positionne vos boîtes pour vous et possède sa propre caméra.
