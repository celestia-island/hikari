---
title: Mini-carte 3D
icon: map-pinned
component:
  layer: layer3
  group: canvas-visualization
  order: 661
  parent: board-3d
  vue: HkMinimap3D
  rust: Minimap3D
---

# Minimap3D Mini-carte 3D

`HkMinimap3D` est la mini-carte stéréoscopique de coin de [Board3D](./board-3d.md) : une petite seconde vue de la scène montrant le glyphe de la caméra principale, le cadre du plan de vue et une marque par objet, avec une barre de zoom, un pop de curseur et une affordance de repli. Elle appartient au composite board-3d et le plateau la monte par défaut.

La carte a deux modes, et ce sont deux instruments différents. `mode="map"` est le moteur de rendu décrit ci-dessus. `mode="gizmo"` est un **contrôleur de vue** — une boule de navigation dessinée en SVG à partir de la seule pose de la caméra principale, plus une colonne de champ de vision — si bien qu'aucun second contexte GL ne reste vivant ; la bascule de la barre passe de l'un à l'autre à tout moment.

### Quand l'utiliser

- Vous la montez rarement vous-même : [Board3D](./board-3d.md) l'amarre en bas à droite quand c'est `ready` et non `failed`, et la conditionne à son propre prop `minimap`.
- Une mini-carte 2D au-dessus d'un graphe de nœuds est un autre composant de sa famille parente — `Minimap` sous [Board](./board.md).
- Le miroir Rust possède l'habillage de carte et les mathématiques du contrôleur ; la caméra de carte, les maillages de marqueur et la surface GL appartiennent à l'hôte (voir la troisième section).

## Importation

```tsx
import { HkMinimap3D, type Board3DEngine } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Minimap3D, Minimap3DMode, Minimap3DCamera, Minimap3DBallRect
use hikari_components::prelude::*; // Minimap3DProps, rsx!, VNode, Element, EventHandler
```

`HkMinimap3D` prend un `engine` obligatoire — le `Board3DEngine` que [Board3D](./board-3d.md) émet depuis `ready` — et rien d'autre d'obligatoire. Cette exigence est réelle : la mise en place lit immédiatement `engine.camera`, `engine.controls` et `engine.objects()`, donc un objet factice lève au montage. Un hôte qui veut la carte monte un plateau et descend le moteur émis ; il n'y a aucune forme du composant Vue sans moteur. Le miroir Rust ne prend aucun moteur : le moteur de rendu, le graphe de scène, les contrôles et la surface GL sont de l'état d'hôte, donc la caméra de carte arrive comme props contrôlés à la place.

`collapsible` agrandit le bouton de réduction dans la barre de zoom ; `defaultCollapsed` monte droit dans l'état replié en icône de carte, auquel cas le moteur de rendu s'initialise paresseusement à la première ouverture — une carte repliée au montage ne bâtit aucune surface GL du tout. `defaultMode` choisit le mode de départ. `zoomControls` (par défaut `true`) garde dans la barre le trio − / pourcentage / + ; un consommateur dont la vue principale est une caméra 3D en perspective le désactive, car le pourcentage est le rayon d'ajustement automatique de la caméra de la carte elle-même et ne suit jamais le zoom de la caméra principale. Le bouton de réinitialisation, le sélecteur de mode et le bouton de repliement restent dans les deux modes.

```hikari tsx
import { HkBoard3D, type Board3DEngine } from "@celestia-island/hikari";
import { shallowRef } from "vue";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const engine = shallowRef<Board3DEngine | null>(null);

export default () => (
  <div style={stage}>
    <HkBoard3D
      minimap
      minimapCollapsible
      onReady={(next: Board3DEngine) => { engine.value = next; }}
    />
  </div>
);
```

## Le mode carte : échelle de zoom, curseur et réinitialisation

L'échelle de zoom va de 50 % à 250 % par pas de 15 %, 100 % signifiant « tout tient » et plus haut signifiant plus près ; `zoomPercent` est borné dans cet intervalle, et une valeur non finie se lit comme 100. La barre est répartie en trois places : le bouton de réinitialisation et celui de mode au début en ligne, la paire de pas arrière/avant encadrant le libellé de pourcentage centré en un seul groupe, et le bouton de repli à la fin en ligne. Presser le libellé de pourcentage ouvre le pop de curseur, dont les extrémités sont libellées avec les bornes de l'échelle et dont le curseur est le même curseur sm que le reste de la famille. Avec `zoomControls={false}`, le libellé de pourcentage et la paire de pas dézoomer/zoomer quittent la barre ; les boutons de réinitialisation, de mode et de repli restent.

Le bouton de réinitialisation est un contrôle, pas un membre du trio de zoom : il reste dans la barre dans les deux modes et avec `zoomControls={false}`. Il remet l'horizon à niveau (roulis à 0°), restaure l'objectif avec lequel la carte a été montée — même hors de l'échelle 10°–120° du contrôleur, le bornage appartenant à l'`applyCameraConfig` de l'hôte —, ferme le pop du curseur, ramène l'échelle de zoom à 100 %, réamorce l'œil de la carte, puis appelle l'`onReset` de l'hôte. Un objectif monté hors de (0°, 180°) ne peut pas être restauré utilement : il retombe sur la valeur par défaut de 45°. Une carte en lecture seule (`controls.enabled === false`) n'est jamais écrite, mais le rappel de l'hôte s'exécute quand même ; le pickup SCADA 3D y branche son ajustement de caméra.

La caméra de carte orbite sur une sphère autour de la caméra principale, amorcée pour que la première image montre déjà un angle utile ; un glisser la balaie, et un recadrage est limité à 300 ms pour qu'une scène en mouvement ne se recadre pas à chaque image. Le glyphe de la caméra principale et le cadre du plan de vue voyagent sur une couche d'aide, pour que les marqueurs se résolvent contre la scène pendant que les glyphes restent lisibles par-dessus.

`[D]` La **molette ne change pas l'échelle** côté Rust même si l'événement est typé et porte un vrai `deltaY` : la liaison n'existe que pour arrêter le défilement de la page et garder le geste hors du plateau. C'est l'hôte qui pilote le zoom par `zoom_percent` et `on_zoom_to`, et les boutons et le curseur le changent encore. `[D]` Le bouton de réinitialisation rapporte les trois faits de Vue comme trois appels : `on_reset`, `on_zoom_to(100)` et `on_slider_open_change(false)`.

```hikari tsx
import { HkBoard3D, type Board3DEngine } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };

export default () => (
  <div style={stage}>
    <HkBoard3D
      minimap
      minimapDefaultCollapsed
      onReady={(engine: Board3DEngine) => { void engine; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:320px",
        Minimap3D {
            canvas: None,
            zoom_percent: 100.0,
            collapsible: true,
        }
    }
}
```

## Le mode gizmo : la boule de navigation et la colonne de champ de vision

Le contrôleur est une boule avec un anneau, un contour, trois axes et six poignées — une par extrémité d'axe, peintes d'arrière en avant — plus un point de roulis. Les poignées sont `role="button"` avec `aria-disabled` et un nom accessible ; l'anneau est une surface de glisser pour le roulis d'horizon. Une extrémité vers laquelle la carte ne peut pas réellement voler — une fenêtre polaire qui n'atteint pas cette vue, comme un globe sur son axe qui n'offre pas de vues polaires — porte `data-reachable="false"`, s'assombrit, sort de l'ordre de tabulation et est annoncée comme désactivée : un contrôle qui semble actif et ne fait rien se lit comme cassé, donc la carte déclare quelles vues la scène possède. Deux arcs se reflètent autour de la boule sur une même surface de dessin 200×110 : l'arc de champ de vision du côté fin de ligne (sa colonne lit la focale en degrés) et l'arc de roulis du côté début de ligne (sa colonne lit le roulis d'horizon). Tous deux sont des rails `role="slider"` avec une colonne de valeur, un contrat clavier et un glisser absolu. La forme de la barre est désormais la même dans les deux modes : l'ancien trio de roulis du contrôleur a disparu, et le bouton de mode devient « Show minimap ».

L'arc de roulis est une échelle absolue de −180° à +180° qui nomme l'angle sans détour — une pression ou un glisser fixe le roulis directement dans l'image où il se produit (le contrôleur pilote la mise à jour des propres contrôles de l'hôte via `applyCameraConfig`, si bien qu'un hôte qui rend à la demande repeint aussitôt au lieu d'attendre le prochain changement étranger), le clavier avance de 1° / 4° avec Home / End aux extrémités, et la lecture à la couture ±180° conserve le signe vers lequel l'utilisateur a marché, car ce sont une seule pose. `steerable` est ce que la boule reflète — quand le plateau n'accepte pas le pilotage, le contrôleur dégénère en lecture : aucun geste, aucune zone de saisie d'anneau, les deux arcs désactivés.

`[D]` Le pilotage est **rapporté, jamais exécuté** : Vue mute l'`OrbitControls` propre au plateau, `camera.up` et les vols de moteur en place ; le miroir émet les nombres déjà résolus que prendrait l'appel des contrôles (`on_steer` pour `rotateLeft` / `rotateUp`, `on_dolly` pour la molette, `on_fov` pour `applyCameraConfig`, `on_axis_view` pour une tape sur une extrémité d'axe, `on_roll` / `on_roll_to` pour l'anneau et l'arc de roulis). C'est l'hôte qui garde la fenêtre polaire et décide si une vue d'axe est atteignable. Le miroir n'a pas de fenêtre polaire à lire : il ne peut pas poser cette question. Tant que la carte est pilotable **et qu'un gestionnaire `on_axis_view` est branché**, chaque extrémité qu'il peint porte `data-reachable="true"`, et sinon les six portent `false` — il rapporte le tap par `on_axis_view` et laisse l'hôte décider ; le même booléen gouverne leur `tabindex` / `aria-disabled`. Un hôte Vue qui prend l'alignement à son compte définit `engine.axisView(axis, sign)` : la présence du crochet prend les six extrémités. Le contrôleur met l'horizon à plat, remet l'appui sans émettre son propre vol d'alignement (seule l'annulation de vol `flyTo(..., 0)` que fait chaque appui s'exécute) et marque toutes les extrémités comme atteignables, parce que l'hôte a pris la question (un runtime qui élargit sa propre fenêtre polaire pour le vol peut s'aligner sur des vues que la fenêtre seule dit inatteignables).

```hikari tsx
import { HkBoard3D, type Board3DEngine } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };

export default () => (
  <div style={stage}>
    <HkBoard3D
      minimap
      minimapDefaultMode="gizmo"
      onReady={(engine: Board3DEngine) => { void engine; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:320px",
        Minimap3D {
            canvas: None,
            mode: Minimap3DMode::Gizmo,
            steerable: true,
            roll_deg: 0.0,
        }
    }
}
```

## Repli, contrat d'habillage et surface appartenant à l'hôte

Le repli rend un petit bouton en icône de carte à la place de la carte ; le presser l'ouvre. La barre se cache pendant un glisser en cours, et l'habillage de zoom marque ses propres gestes pour qu'une pression sur la barre n'arme jamais une orbite.

`[D]` Chaque API 3D appartient à l'hôte, une par une : la seconde `PerspectiveCamera` (fov 48, near 0,1, far 10000), les glyphes de couche d'aide, le cadre du plan de vue, les maillages de marqueur par objet et leur couleur, `addPostRender` / `removePostRender`, et le `dispose()` + `forceContextLoss()` au démontage. Le miroir rend la coquille nue `canvas.hk-minimap3d-canvas` de Vue avec les mêmes attributs `width`/`height` quand l'hôte n'injecte aucun canevas, pour qu'un hôte qui résout l'élément par classe le trouve encore.

`[D]` Les libellés diffèrent de source mais pas de formulation : Vue code en dur les littéraux `zoomToolbar.*`, tandis que le miroir lit `components.hk.minimap3d.*` et `components.hk.zoomToolbar.resetView` par `t()` avec ces mêmes mots en repli, si bien que le DOM anglais est identique. `[D]` Il n'y a aucune fermeture de pop au niveau du document et aucune capture de pointeur côté Rust : Échap et le clic extérieur pour le pop de curseur appartiennent à l'hôte, et un glisser qui sort de la carte s'arrête jusqu'au retour du pointeur.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        Minimap3D { canvas: None, collapsed: true, collapsible: true }
        Minimap3D { canvas: None, slider_open: true, zoom_percent: 115.0 }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `engine` | `Object as PropType<Minimap3DEngine>` | — | ✓ |
| `collapsible` | `Boolean` | `false` | — |
| `defaultCollapsed` | `Boolean` | `false` | — |
| `defaultMode` | `String as PropType<Minimap3DMode>` | `"map"` | — |
| `zoomControls` | `Boolean` | `true` | — |
| `onReset` | `Function as PropType<() => void>` | `undefined` | — |

### Rust

**Propriétés** — `Minimap3D`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `canvas` | `Option<Element>` | `None` | The HOST's render canvas (see the header). |
| `collapsed` | `bool` | `false` | The folded state (Vue: the local `collapsed` ref seeded by `defaultCollapsed`); controlled here. |
| `collapsible` | `bool` | `false` | Grow the minimize button in the zoom bar (Vue: `collapsible`). |
| `slider_open` | `bool` | `false` | Whether the slider pop is open (Vue's local `sliderOpen`); controlled here (see the header). |
| `zoom_percent` | `f64` | `MINIMAP_3D_DEFAULT_ZOOM_PERCENT (100.0)` | The map ladder's current rung (Vue's local `zoomPercent` ref). |
| `theta` | `f64` | `0.0` | The map eye's azimuth on the sphere centred on the main camera (Vue's local `theta`; seed it with `minimap_3d_seed_angles`). |
| `phi` | `f64` | `MINIMAP_3D_DEFAULT_POLAR (1.1)` | The map eye's polar angle (Vue's local `phi`, seeded at `1.1`). |
| `on_zoom_to` | `Option<EventHandler<f64>>` | `None` | Zoom request with an already clamped percent (Vue: the wheel / ± / slider writes into `zoomPercent`). |
| `on_orbit` | `Option<EventHandler<(f64, f64)>>` | `None` | Orbit request with the running `(theta, phi)` (Vue: the drag mutation). |
| `on_reset` | `Option<EventHandler<MouseEvent>>` | `None` | Reset intent (user ruling 2026-12-20: the button is a control in BOTH modes). |
| `on_collapsed_change` | `Option<EventHandler<bool>>` | `None` | Collapse intent (Vue's `toggleCollapsed`). |
| `on_slider_open_change` | `Option<EventHandler<bool>>` | `None` | Slider-pop open/close intent (Vue's local `sliderOpen` writes). |
| `mode` | `Minimap3DMode` | `Minimap3DMode::Map` | Which form the card is in (Vue's local `mode` ref, seeded by `defaultMode`); controlled here — echo `on_mode_change` back. |
| `on_mode_change` | `Option<EventHandler<Minimap3DMode>>` | `None` | Mode-switch intent with the mode being switched TO (Vue's `toggleMode`). |
| `camera` | `Minimap3DCamera` | `Default::default()` | The main camera's pose — the controller draws the ball and the FOV read-out from it (Vue reads `engine.camera` every frame). |
| `steerable` | `bool` | `true` | Whether the board accepts steering (Vue: `controls.enabled !== false`). |
| `roll_deg` | `f64` | `0.0` | The horizon roll in degrees, as the bar prints it. |
| `ball_rect` | `Option<Minimap3DBallRect>` | `None` | The navigation ball's client rect, so a press maps into ball units (Vue: `ballRef.getBoundingClientRect()`). |
| `on_steer` | `Option<EventHandler<(f64, f64)>>` | `None` | A ball drag, in CSS px (Vue: `controls.rotateLeft` / `rotateUp` via `minimap_3d_gizmo_orbit_angles`). |
| `on_roll` | `Option<EventHandler<f64>>` | `None` | A ring drag's swept angle in degrees, already wrapped (Vue: `rollBy`). |
| `on_roll_to` | `Option<EventHandler<f64>>` | `None` | An absolute roll target, already clamped to the ladder (Vue: the roll arc's `pickRoll`). |
| `on_axis_view` | `Option<EventHandler<(u8, i8)>>` | `None` | An axis-end tap: <code>(axis 0&#124;1&#124;2, sign ±1)</code>. |
| `on_fov` | `Option<EventHandler<f64>>` | `None` | A clamped field-of-view target (Vue: `applyCameraConfig({ fov })`). |
| `on_dolly` | `Option<EventHandler<GizmoDollyRequest>>` | `None` | A wheel dolly request (Vue: `controls.dollyIn` / `dollyOut`). |
| `on_cancel_flight` | `Option<EventHandler<()>>` | `None` | The engine's tween cancel, fired once per press (Vue: `cancelFlight` — `flyTo(current pose, 0)`). |

<!-- api:end -->

## Accessibilité

- Chaque bouton de barre porte un nom accessible et un `title` correspondant, et le bouton de mode se lit « Show view controller » ou « Show minimap » selon ce qu'apporte un clic ; le bouton de réinitialisation garde « Reset view », les contrôles de zoom propres à la carte gardent « Zoom out » / « Zoom in » / « Zoom level », et les deux arcs du contrôleur portent leurs propres noms de curseur (« Roll », « Field of view »).
- Le libellé de pourcentage est un bouton avec `aria-haspopup="dialog"` et un `aria-expanded` qui suit le pop de curseur, si bien que le pop s'annonce comme un révélateur au lieu de surgir de nulle part.
- Les libellés d'échelle du pop de curseur aux deux extrémités sont en `aria-hidden`, parce que c'est le curseur lui-même qui porte la valeur et l'intervalle ; ils ne sont qu'un contexte visuel.
- L'état replié est un seul bouton nommé « Show minimap » — il y a exactement un contrôle dans cet état, et il fait une chose.
- La boule de navigation émet par poignée `role="button"`, un `tabindex` et `aria-disabled`, si bien que les extrémités d'axe sont exposées aux technologies d'assistance. `[D]` Elles ne sont **pas activables au clavier côté Rust** : la boule arrive comme une seule chaîne de balisage de confiance, donc aucun écouteur de touche par nœud ne peut y être attaché. Une pression-relâchement dans la tolérance de la poignée déclenche `on_axis_view` ; un hôte qui veut la parité clavier possède la gestion des touches d'un SVG qu'il réémet.
- Balayer l'ensemble, glisser la boule et glisser l'anneau sont des gestes de glisser sans équivalent clavier d'aucun côté ; les boutons de la barre sont le sous-ensemble atteignable au clavier, et c'est pourquoi ils portent des noms.
- La carte est un instrument à pointeur dans un instrument à pointeur plus grand : le plateau lui-même n'est pas focalisable, donc rien ici n'est atteignable sans pointeur sauf si l'hôte fournit ses propres contrôles dans la surcouche du plateau.

## Composants associés

- [Board3D](./board-3d.md) — la surface de scène à laquelle cette mini-carte appartient, et le composant qui l'amarre par défaut.
