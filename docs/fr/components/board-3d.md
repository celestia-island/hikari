---
title: Tableau 3D
icon: boxes
component:
  layer: layer3
  group: canvas-visualization
  order: 660
  vue: HkBoard3D
  rust: Board3D
---

# Board3D Tableau 3D

`HkBoard3D` est la surface de scène 3D de la famille : un conteneur avec un canevas, une caméra de monde avec orbite / zoom / déplacement, des puces de libellé HTML ancrées au monde, une mini-carte stéréoscopique facultative et une couche de surcouche pour l'habillage propre à la page. Toute page d'allure scénique se bâtit dessus.

Le plateau possède le *ressenti* de la scène — politique de caméra, fenêtres d'orbite, mathématiques d'ajustement et de vol, sélection, synchronisation du thème — et la page possède le contenu. Il est à [Board](./board.md) ce qu'une scène 3D est à un graphe de nœuds 2D : la même séparation « la surface possède la caméra, la page possède les objets », sur un vrai moteur de rendu Three.js.

C'est un **composite**. Ses deux enfants ont chacun une page :

- [Minimap3D](./minimap-3d.md) — la mini-carte stéréoscopique de coin que le plateau amarre en bas à droite.
- [StarSystem](./star-system.md) — une scène soleil / planète / satellite prête à l'emploi bâtie sur ce plateau.

### Quand l'utiliser

- Recourez-y quand le contenu est fait d'objets à des positions de monde vus par une caméra mobile : une topologie en 3D, une scène d'opérations, une visionneuse de modèle.
- Un graphe de nœuds 2D est [Board](./board.md) ; une caméra au-dessus de DOM arbitraire est [NodeCanvas](./node-canvas.md) ; un canevas plein cadre nu pour un moteur de rendu que l'hôte possède est [BlankCanvas](./blank-canvas.md).
- La crate Rust est une cible WASI : elle possède chaque morceau d'arithmétique et la surface — un slot de canevas, la couche de libellés, l'habillage contrôlé — mais aucun WebGL, aucune scène et aucune sélection. La seconde section, c'est cette séparation.

Le plateau porte lui-même les coins arrondis de la carte intégrée à la page : la racine prend le rayon du jeton `--radius-lg` du thème et découpe ses propres calques, l'hôte n'a donc plus à l'envelopper dans un cadre arrondi. Un hôte en pleine largeur règle `--hk-surface-radius: 0` sur le plateau (Vue) ou sur un ancêtre — la forme Rust n'a pas de prop de style, le réglage passe donc par une classe ou un enveloppeur de l'hôte.

## Importation

```tsx
import { HkBoard3D, BOARD3D_HELPERS_LAYER, BOARD3D_MAIN_LAYER, type Board3DEngine, type Board3DObjectDef } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Board3D, Board3dLabel, Board3dCameraPose, Board3dPointerPick
use hikari_components::prelude::*; // Board3DProps, rsx!, VNode, Element, EventHandler
```

Le composant Rust est une fonction ordinaire, `Board3D(Board3DProps { … })`, à la racine de la crate avec ses types de valeur. Deux props sont obligatoires parce qu'ils n'ont aucun défaut et ne sont pas des `Option` : `minimap_slot` (un `Element`, monté dans l'amarrage) et `children` (la couche de surcouche). Omettre l'un ou l'autre est une erreur de compilation, donc un plateau sans mini-carte passe quand même quelque chose — un fragment vide ou un substitut d'une ligne.

Deux exports côté Vue sont des numéros de couche plutôt que des props : `BOARD3D_MAIN_LAYER` et `BOARD3D_HELPERS_LAYER` sont les couches de rendu qu'utilise le plateau lui-même, exportées pour que les objets d'aide propres à un hôte puissent adhérer au même découpage.

## La surface, la caméra et les deux côtés

Vue bâtit un `THREE.WebGLRenderer`, une `PerspectiveCamera` et des `OrbitControls` au montage, fait tourner une boucle d'images, lance des raycasts de sélection sur les objets enregistrés et possède toute la durée de vie du GPU. `fov`, `initialPosition`, `initialTarget`, `minDistance`, `maxDistance`, `enablePan` et `transparentBackground` sont **statiques après le montage** — la caméra est construite une fois, donc changer l'un d'eux demande un remontage.

`[D]` Le miroir Rust n'a rien de tout cela. Son canevas est un **slot** : l'hôte acquiert l'élément par `canvas_id`, ouvre son propre contexte et garde la scène, le contenu et le raycast. En échange, le miroir exporte chaque décision comme une fonction pure — `board3d_resolved_pose` (les deux bornages appliqués), `board3d_orbit_window` et `board3d_orbit_elevation_window` (les fenêtres normalisées), les poses de vol (`board3d_fly_pose`, `board3d_focus_pose`, `board3d_frame_pose`, `board3d_topdown_pose`), la conversion de sélection (`board3d_pointer_ndc`) et la formule de rognage (`board3d_clipping_planes`) — pour qu'un hôte reproduise la caméra de Vue octet pour octet.

`ready` est ce qui conditionne l'amarrage de la mini-carte ; `failed` échange la surface contre le slot de repli (ou une note localisée), et `error` porte le message que l'hôte a attrapé. L'émission `ready(engine)` de Vue et son émission `error` n'ont pas d'analogue direct : il n'y a aucune poignée de moteur à remettre.

```hikari tsx
import { HkBoard3D, type Board3DEngine } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };

export default () => (
  <div style={stage}>
    <HkBoard3D
      onReady={(engine: Board3DEngine) => { void engine; }}
      initialPosition={[22, 16, 26]}
      transparentBackground
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:480px;height:280px",
        Board3D {
            width: 480.0,
            height: 280.0,
            transparent_background: true,
            minimap_slot: rsx! { span { "" } },
        }
    }
}
```

## Fenêtres d'orbite, libellés et la surcouche

La fenêtre de distance de la caméra est `minDistance` / `maxDistance` (2 … 600 par défaut) ; une fenêtre inversée est normalisée. La fenêtre d'élévation est `minPolarAngle` / `maxPolarAngle` en degrés depuis l'axe `+Y` de la scène, la sphère complète 0…180° par défaut. **Des valeurs égales épinglent l'élévation et laissent l'azimut comme seul axe d'orbite** — la platine dont a besoin un sélecteur de globe — et une fenêtre inversée se normalise de la même façon. Tant que le plateau n'est pas `interactive`, les deux fenêtres s'élargissent à leur plage complète côté Rust, parce qu'une caméra pilotée de l'extérieur ne doit jamais être combattue.

Les libellés sont des puces ancrées au monde : un hôte enregistre un objet avec un élément `label` et un `labelOffset`, et le plateau garde un `CSS2DObject` par id pour que ré-enregistrer remplace la puce au lieu d'en empiler une. Côté Rust les libellés arrivent comme données — `Board3dLabel { id, text, anchor, offset, class }` — et sont projetés avec les mêmes mathématiques ; une puce dont l'ancre sort du tronc de cône prend `display:none` plutôt que d'être retirée.

La couche de surcouche est le slot par défaut : l'habillage propre à la page, posé sur le canevas, la feuille faisant aux enfants réadhérer aux événements de pointeur. `[D]` L'amarrage Rust est un conteneur ordinaire sans classe — il monte le contenu de mini-carte de l'hôte et n'ajoute rien — parce que la racine d'`HkMinimap3D` de Vue porte déjà les classes `hk-minimap hk-minimap3d` et qu'une enveloppe de même classe produirait un DOM que Vue ne produit jamais.

```hikari tsx
import { HkBoard3D } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const chrome: CSSProperties = { position: "absolute", inset: "0 0 auto 0", padding: "8px" };

export default () => (
  <div style={stage}>
    <HkBoard3D interactive={false} minimap={false} minPolarAngle={60} maxPolarAngle={60}>
      <div style={chrome}>Turntable: elevation locked at 60°.</div>
    </HkBoard3D>
  </div>
);
```

```hikari rust
let labels = vec![
    Board3dLabel {
        id: "gate".to_string(),
        text: "Gate".to_string(),
        anchor: [0.0, 0.0, 0.0],
        offset: [0.0, 0.0, 0.0],
        class: String::new(),
    },
];
rsx! {
    div { style: "width:480px;height:280px",
        Board3D {
            width: 480.0,
            height: 280.0,
            labels: labels,
            minimap_slot: rsx! { span { "" } },
            children: rsx! { div { "Overlay chrome" } },
        }
    }
}
```

## Sélection, survol et l'amarrage de la mini-carte

Vue possède la sélection : il garde un `lastHover`, lance des raycasts au survol et au clic, applique une tolérance de pression-relâchement de 4 px en Manhattan pour qu'un glisser ne soit pas un clic, et émet `objectClick` / `objectHover` avec l'id enregistré. Un glisser annule tout vol de caméra en cours.

`[D]` Le miroir Rust ne peut pas raycast, donc il émet la **sonde** à la place : `on_pick` porte `Board3dPointerPick { client_x, client_y, ndc }`, où `ndc` n'est présent que si l'hôte a fourni `canvas_rect` (Vue lit le rectangle englobant en direct). `on_pointer_move` et `on_pointer_leave` portent le même genre de fait, et `on_label_click` rapporte une activation de puce. La résolution enfant-vers-racine contre les ids de l'hôte est `board3d_pick_resolve`. Tout cela est lié à la **famille souris** (`mousedown` / `mouseup` / `mousemove`, un id de pointeur constant), donc un écran tactile ne produit aucune séquence `mousemove` et l'orbite tactile est indisponible ; une pression glissée hors du canevas perd son relâchement, que le `mouseup` propre à la racine annule.

La mini-carte s'amarre en bas à droite et monte [Minimap3D](./minimap-3d.md) une fois le plateau prêt. `minimapCollapsible` lui donne l'affordance de repli, `minimapDefaultCollapsed` la monte repliée (le moteur de rendu s'initialise alors paresseusement à la première ouverture, pour qu'une carte repliée au montage ne bâtisse jamais de surface GL), et `minimapDefaultMode` choisit la carte stéréoscopique ou la boule de navigation. `[D]` Côté Rust, ces trois-là sont une configuration que l'hôte transmet à son propre contenu de mini-carte — `minimap_collapsible`, `minimap_default_collapsed` et `minimap_default_mode` n'atteignent aucun attribut DOM du tout.

```hikari tsx
import { HkBoard3D, HkMinimap3D } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };

export default () => (
  <div style={stage}>
    <HkBoard3D minimap minimapCollapsible minimapDefaultMode="gizmo" hoverBox={false} />
  </div>
);
```

```hikari rust
use hikari_components::*;

rsx! {
    div { style: "width:480px;height:280px",
        Board3D {
            width: 480.0,
            height: 280.0,
            ready: true,
            minimap_slot: rsx! { Minimap3D { canvas: None } },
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
| `interactive` | `Boolean` | `true` | — |
| `minimap` | `Boolean` | `true` | — |
| `minimapCollapsible` | `Boolean` | `false` | — |
| `minimapDefaultCollapsed` | `Boolean` | `false` | — |
| `minimapDefaultMode` | `String as PropType<Minimap3DMode>` | `"map"` | — |
| `zoomControls` | `Boolean` | `true` | — |
| `fov` | `Number` | `45` | — |
| `initialPosition` | `asPropType<[number, number, number]>(Array)` | `() => [22, 16, 26]` | — |
| `initialTarget` | `asPropType<[number, number, number]>(Array)` | `() => [0, 0, 0]` | — |
| `minDistance` | `Number` | `2` | — |
| `maxDistance` | `Number` | `600` | — |
| `enablePan` | `Boolean` | `true` | — |
| `minPolarAngle` | `Number` | `0` | — |
| `maxPolarAngle` | `Number` | `180` | — |
| `lighting` | `Object as PropType<LightingRigOptions>` | `() => ({})` | — |
| `autoClipping` | `Boolean` | `false` | — |
| `hoverBox` | `Boolean` | `true` | — |
| `transparentBackground` | `Boolean` | `false` | — |
| `paused` | `Boolean` | `false` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `ready` | `Board3DEngine` |
| `objectClick` | `string` |
| `objectHover` | <code>string &#124; null</code> |
| `error` | `string` |

### Rust

**Propriétés** — `Board3D`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `class` | `String` | `""` | Extra classes the HOST composer carries onto the root (Vue: attr fallthrough onto the single root; Rust: rendered after the root classes). |
| `interactive` | `bool` | `true` | Wire the orbit/zoom/pan gestures and the interactive distance window (Vue: `interactive`). |
| `minimap` | `bool` | `true` | Dock the minimap in the corner (Vue: `minimap`). |
| `minimap_collapsible` | `bool` | `false` | Give the minimap the collapse affordance (Vue: `minimapCollapsible`). |
| `minimap_default_collapsed` | `bool` | `false` | Mount the minimap already folded (Vue: `minimapDefaultCollapsed`). |
| `minimap_default_mode` | `Minimap3DMode` | `Minimap3DMode::Map` | Which form the minimap mounts in (Vue: `minimapDefaultMode` — `"map"` or `"gizmo"`, the navigation controller). |
| `fov` | `f64` | `BOARD3D_DEFAULT_FOV (45.0)` | Vertical field of view in degrees; a degenerate value falls back to 45 (Vue's `init()` guard). |
| `camera_position` | `[f64; 3]` | `BOARD3D_DEFAULT_POSITION` | The controlled eye (Vue: `initialPosition` — static after mount there, because OrbitControls owns the live value). |
| `camera_target` | `[f64; 3]` | `BOARD3D_DEFAULT_TARGET` | The controlled orbit pivot (Vue: `initialTarget` / `controls.target`). |
| `min_distance` | `f64` | `BOARD3D_DEFAULT_MIN_DISTANCE (2.0)` | Orbit distance window (Vue: `minDistance` / `maxDistance`; a reversed window is normalised). |
| `max_distance` | `f64` | `BOARD3D_DEFAULT_MAX_DISTANCE (600.0)` | — |
| `min_polar_angle` | `f64` | `BOARD3D_DEFAULT_MIN_POLAR_ANGLE (0.0)` | Orbit elevation window in DEGREES from the scene's +Y axis (OrbitControls' polar angle; Vue: `minPolarAngle` / `maxPolarAngle`, default the full 0…180° sphere). |
| `max_polar_angle` | `f64` | `BOARD3D_DEFAULT_MAX_POLAR_ANGLE (180.0)` | — |
| `enable_pan` | `bool` | `true` | Wire two-finger / right-drag panning (Vue: `enablePan`). |
| `auto_clipping` | `bool` | `false` | Keep the near/far planes clipped to the framed extent (Vue: `autoClipping`; the formula is `board3d_clipping_planes`). |
| `hover_box` | `bool` | `true` | Wrap the hovered object in the 8-corner frame (Vue: `hoverBox`). |
| `transparent_background` | `bool` | `false` | Clear the canvas to transparent so the page's backdrop shows through (Vue: `transparentBackground`, mirrored as the root's inline `background: transparent`). |
| `paused` | `bool` | `false` | Freeze the frame loop (Vue: `paused`). |
| `ready` | `bool` | `false` | The host has attached its renderer (Vue: `engineRef.value`). |
| `failed` | `bool` | `false` | No WebGL (or the host's renderer never came up) — the board renders the fallback slot / note instead of the live surface (Vue: `failed`). |
| `error` | `Option<String>` | `None` | The failure message the host caught (Vue: the `error` emit payload). |
| `unavailable_text` | `Option<String>` | `None` | Override for the localized fallback note (Vue: `t("hikari::board3d.unavailable", …)`). |
| `width` | `f64` | `0.0` | Canvas WIDTH in CSS px (Vue: `ResizeObserver` on the container; the mirror cannot measure, so the host passes it). |
| `height` | `f64` | `0.0` | Canvas HEIGHT in CSS px (see `width`). |
| `canvas_rect` | `Option<Board3dCanvasRect>` | `None` | The canvas box in drawn pixels, for the pick probe's NDC conversion (Vue: `getBoundingClientRect()` at pick time). |
| `canvas_id` | `Option<String>` | `None` | The canvas element's DOM id, so the host can acquire the element and open its own context on it. |
| `labels` | `Vec<Board3dLabel>` | `[]` | World-anchored label chips (Vue: `setObject({ label, labelOffset })`). |
| `hover_id` | `Option<String>` | `None` | The controlled hovered id (Vue: `lastHover`). |
| `selection_id` | `Option<String>` | `None` | The controlled selected id (Vue: `engine.setSelection(id)`). |
| `instance_key` | `String` | `""` | The host's pointer delegate key (Vue's per-mount closure). |
| `fallback` | `Option<Element>` | `None` | Fallback slot (Vue: `slots.fallback`). |
| `minimap_slot` | `Element` | `(empty)` | Minimap slot: the mirror owns the DOCK (a plain classless container — see the header's composition delta), the host owns the map (Vue mounts `HkMinimap3D` here; the mirrored card is `scene::minimap_3d`). |
| `children` | `Element` | `(empty)` | Default slot: the page's own chrome, laid over the canvas (Vue: the `.hk-board3d-overlay` layer). |
| `on_pick` | `Option<EventHandler<Board3dPointerPick>>` | `None` | A click landed on the board: Vue raycasts here and emits `objectClick` with the registered id; the mirror hands the host the probe. |
| `on_pointer_move` | `Option<EventHandler<Board3dPointerPick>>` | `None` | The pointer moved over the board (Vue: `hoverDirty` → next-frame pick). |
| `on_pointer_leave` | `Option<EventHandler<()>>` | `None` | The pointer left the BOARD (the container, not the canvas — so moving onto a label chip does not drop the hover). |
| `on_label_click` | `Option<EventHandler<String>>` | `None` | A label chip was activated (Vue: the chip's own `click` listener). |

<!-- api:end -->

## Accessibilité

- Le plateau est une surface visuelle **sans rôle, sans nom accessible et sans tabindex** des deux côtés : c'est un `div` contenant un `canvas`. Un utilisateur de lecteur d'écran atteint les puces de libellé comme texte mais n'obtient aucune annonce qu'une scène 3D existe, et un utilisateur au clavier ne peut pas la focaliser.
- Les puces de libellé sont le contenu accessible : Vue attache l'élément propre à l'hôte (donc c'est l'hôte qui décide de sa sémantique), et le miroir Rust projette `text` dans un `div` portant la `class` de l'hôte. Donnez à l'élément enregistré du vrai texte et, quand c'est une affordance, un vrai rôle — le plateau n'ajoute que `hk-board3d-label`.
- Toute l'interaction caméra — orbite, zoom, déplacement, sélection — n'est qu'au pointeur des deux côtés, et le côté Rust est en plus limité à la famille souris, donc un utilisateur tactile ou au clavier n'a aucun chemin vers la caméra. Un hôte qui en a besoin devrait rendre ses propres contrôles dans le slot de surcouche.
- La note de repli (« 3D is unavailable on this device ») est du texte ordinaire dans un `div` ; ce n'est pas une région live, donc un hôte qui bascule `failed` après le montage devrait annoncer le changement lui-même.
- La mini-carte est un instrument à pointeur elle aussi : ses boutons portent des noms accessibles, mais balayer l'ensemble et glisser la boule de navigation sont des gestes de glisser. Voir [Minimap3D](./minimap-3d.md).
- La synchronisation du thème en Vue se fait par un `MutationObserver` sur l'élément document, pour que la scène suive un basculement clair / sombre sans que l'hôte fasse rien ; le côté Rust prend les couleurs résolues de l'hôte, ce qui est là où appartient l'écouteur de thème propre à l'hôte.

## Composants associés

- [Minimap3D](./minimap-3d.md) — la mini-carte de coin que ce plateau amarre, avec sa barre de zoom, son pop de curseur et sa boule de navigation.
