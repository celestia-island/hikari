---
title: Mini-carte
icon: map
component:
  layer: layer3
  group: media-viewer
  order: 632
  vue: HkMinimap
  rust: Minimap
  parent: image-viewer
---

# Minimap Mini-carte

- Dans [ImageViewer](./image-viewer.md), c'est le navigateur sous le canevas pendant toute la session, `collapsible` pour que l'utilisateur puisse le masquer ; la visionneuse ne passe plus à la forme barre d'outils seule à l'ajustement (direction utilisateur 2026-12-30), si bien que cette forme est maintenant un choix explicite de l'hôte.
- Montez-la seule au-dessus de toute surface au même modèle de caméra — un canevas, une scène 3D, un plateau — en nourrissant `zoom` / `panX` / `panY` et en gérant `zoomTo` / `reset` / `panDelta`.
- Sans `imageSrc`, sans boîtes et sans `toolbarOnly`, elle ne rend rien du tout ; une carte qui n'a rien à dire n'est pas dessinée.

## Importation

```tsx
import { HkMinimap, type MinimapBox, type MinimapRect } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Minimap, MinimapBox, MinimapRect, MinimapPoint
use hikari_components::prelude::*; // MinimapProps, MinimapZoomRequest, rsx!, VNode
```

La forme Rust est une fonction ordinaire, `Minimap(MinimapProps { … })`. En Vue le type de boîte est `{ id, bounds: { x, y, w, h }, color }` ; en Rust la même forme est `MinimapBox { id, bounds: MinimapRect, … }`, et le hub est un `Option<MinimapPoint>`. `content_bounds` et la gouvernance du zoom portent tous deux des défauts, si bien qu'un bloc de composant vide rend une barre d'outils utilisable.

## La carte, les boîtes et le rectangle de fenêtre

La carte dessinée est un viewBox fixe de 200×110. Le rectangle de monde qu'elle montre est le contenu gonflé d'un débordement de `max(content * 0.5, viewport * 0.3)` sur chaque axe, ajusté avec `min(sx, sy)` et centré sur l'axe le plus court — c'est ce débordement qui permet au rectangle de fenêtre de voyager au-delà du bord du contenu sans quitter la carte. `overpan` est ce gonflement en fraction de l'étendue du contenu : `0.5` par défaut, et `0` montre le contenu seul, ce que veut un navigateur d'image (son rectangle de fenêtre ne peut pas quitter l'image, donc l'image remplit la carte au lieu d'un quart d'elle) ; le plancher lié à la fenêtre suit la fraction — 60 % de la fenêtre fois `overpan`, 30 % par défaut. Chaque boîte est un rectangle arrondi dans sa propre couleur à 28 % d'opacité ; le hub est un petit cercle plein avec une ombre portée ; la fenêtre est un rectangle en tirets, non rempli, à 85 % d'opacité, dérivé de la caméra (`left = -panX / zoom`, puis projeté).

```hikari tsx
import { HkMinimap } from "@celestia-island/hikari";

export default () => (
  <HkMinimap
    boxes={[{ id: "floor", bounds: { x: 0, y: 0, w: 400, h: 300 }, color: "#4f7cff" }]}
    hubPos={{ x: 120, y: 120 }}
    zoom={2}
    panX={-100}
    panY={-60}
    viewportWidth={800}
    viewportHeight={600}
    contentBounds={{ x: 0, y: 0, w: 1200, h: 800 }}
    zoomPercent={200}
    showReset
    collapsible
  />
);
```

```hikari rust
rsx! {
    Minimap {
        boxes: vec![MinimapBox {
            id: "floor".to_string(),
            bounds: MinimapRect { x: 0.0, y: 0.0, w: 400.0, h: 300.0 },
            color: "#4f7cff".to_string(),
        }],
        hub_pos: Some(MinimapPoint { x: 120.0, y: 120.0 }),
        zoom: 2.0,
        pan_x: -100.0,
        pan_y: -60.0,
        viewport_width: 800.0,
        viewport_height: 600.0,
        content_bounds: MinimapRect { x: 0.0, y: 0.0, w: 1200.0, h: 800.0 },
        zoom_percent: 200.0,
        show_reset: true,
    }
}
```

`[D]` La carte Rust est une seule chaîne de balisage de confiance rendue par `dangerous_inner_html` sur un hôte `display: contents`, parce que la pile d'hôte crée les éléments dans l'espace de noms HTML et qu'un enfant `svg { … }` de `rsx!` ne peindrait jamais. Chaque chaîne de consommateur qui entre dans ce balisage (`color`, `imageSrc`) est échappée en attribut, et les nombres sont mis en forme par la même aide qui garde `100` plutôt que le `100.0` de Rust dans le libellé de pourcentage.

## Un fond d'image, et la forme barre d'outils seule

`imageSrc` transforme la carte en navigateur d'image : l'image remplit son `imageBounds` (retombant sur `contentBounds`) et les boîtes se dessinent par-dessus. C'est la forme qu'utilise la visionneuse, et c'est aussi pourquoi la carte se rend même sans aucune boîte dès qu'un `imageSrc` est posé : l'image elle-même est du contenu.

`toolbarOnly` abandonne la carte et garde la barre de zoom. Elle existe pour une seule situation : un hôte dont le rectangle de fenêtre n'est pas informatif au repos mais qui doit quand même des contrôles de zoom à l'utilisateur. La visionneuse optait pour elle au zoom d'ajustement ; depuis le 2026-12-30 elle garde plutôt la carte entière résidente et `collapsible`, si bien que la forme est un choix explicite de l'hôte.

```hikari tsx
import { HkMinimap } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "24px", width: "520px" }}>
    <HkMinimap
      imageSrc="https://example.com/floor-plan.png"
      imageBounds={{ x: 0, y: 0, w: 1920, h: 1080 }}
      zoom={1.5}
      panX={-200}
      panY={-120}
      viewportWidth={520}
      viewportHeight={360}
      contentBounds={{ x: 0, y: 0, w: 1920, h: 1080 }}
      zoomPercent={150}
      minZoomPercent={30}
      maxZoomPercent={800}
      showReset
    />
    <HkMinimap toolbarOnly zoomPercent={100} minZoomPercent={30} maxZoomPercent={800} showReset />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:520px",
        Minimap {
            image_src: Some("https://example.com/floor-plan.png".to_string()),
            image_bounds: Some(MinimapRect { x: 0.0, y: 0.0, w: 1920.0, h: 1080.0 }),
            zoom: 1.5,
            pan_x: -200.0,
            pan_y: -120.0,
            viewport_width: 520.0,
            viewport_height: 360.0,
            content_bounds: MinimapRect { x: 0.0, y: 0.0, w: 1920.0, h: 1080.0 },
            zoom_percent: 150.0,
            min_zoom_percent: 30.0,
            max_zoom_percent: 800.0,
            show_reset: true,
        }
        Minimap {
            toolbar_only: true,
            zoom_percent: 100.0,
            min_zoom_percent: 30.0,
            max_zoom_percent: 800.0,
            show_reset: true,
        }
    }
}
```

La gouvernance ci-dessus est une caméra de 30 % à 800 %, ce dont a besoin une visionneuse à `MAX_ZOOM` de 8 et à petite échelle d'ajustement : la plage par défaut est une caméra de 50 % à 200 % par pas de 5 %, et un hôte dont la plage native est plus large supplante les trois.

## La barre de zoom et son curseur

La barre est répartie en trois places : le bouton de réinitialisation (quand sa prop le permet) au début en ligne, la paire ± de zoom encadrant le libellé de pourcentage centré en un seul groupe, et le bouton de repli (quand sa prop le permet) à la fin en ligne. `zoomStepPercent` fait avancer les boutons, bornés dans `[minZoomPercent, maxZoomPercent]` ; un bouton se désactive à son bout de plage via `canZoomIn` / `canZoomOut`, que l'hôte calcule quand le plancher de sa caméra est dynamique.

Le libellé est un bouton qui ouvre un pop de curseur vers le haut depuis la barre. `zoomTo` porte une `source` : `"step"` pour les boutons ±, une demande **relative** d'un barreau que le consommateur peut appliquer directionnellement, et `"slider"` pour le pop, une cible **absolue** que le consommateur doit atteindre et ne jamais dépasser. Le curseur lui-même n'est borné que par min / max — les extrémités qui barrent les boutons ne le barrent délibérément pas, donc un hôte à plancher dynamique borne dans son propre gestionnaire `zoomTo`.

```hikari tsx
import { HkMinimap } from "@celestia-island/hikari";
import { ref } from "vue";

const zoom = ref(100);
const log = ref("—");

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "320px" }}>
    <HkMinimap
      toolbarOnly
      zoomPercent={zoom.value}
      zoomStepPercent={10}
      minZoomPercent={50}
      maxZoomPercent={200}
      showReset
      onZoomTo={(percent: number, source?: "slider" | "step") => {
        zoom.value = percent;
        log.value = `${source ?? "slider"} → ${percent}%`;
      }}
      onReset={() => { zoom.value = 100; log.value = "reset"; }}
    />
    <p style={{ margin: 0, fontSize: "13px" }}>{log.value}</p>
  </div>
);
```

```hikari rust
rsx! {
    Minimap {
        toolbar_only: true,
        zoom_percent: 110.0,
        zoom_step_percent: 10.0,
        min_zoom_percent: 50.0,
        max_zoom_percent: 200.0,
        show_reset: true,
        on_zoom_to: Some(event_handler(move |request: MinimapZoomRequest| {
            let _ = (request.percent, request.source);
        })),
        on_reset: Some(event_handler(move |_event: MouseEvent| {})),
        on_collapsed_change: Some(event_handler(move |_collapsed: bool| {})),
    }
}
```

`[D]` Vue émet `zoomTo(percent, source)` ; le miroir replie les deux en un `MinimapZoomRequest { percent, source }`, un `MinimapZoomSource::{Step, Slider}`. Le pop de curseur est **contrôlé** en Rust (`slider_open` + `on_slider_open_change`), parce que la crate n'a aucune couture d'écouteur au niveau du document : Vue installe des écouteurs `pointerdown` / `keydown` en phase de capture sur `document` tant que le pop est ouvert, les libellés le basculent, et un vrai glisser de carte le ferme — le miroir garde la bascule et la fermeture par glisser mais laisse Échap et le clic extérieur à l'hôte.

Le repli est contrôlé côté Rust aussi : le `collapsed` de Vue vaut `undefined` pour la forme non contrôlée (le composant possède le drapeau), tandis que le miroir prend `collapsed` comme prop et rapporte l'intention par `on_collapsed_change`. Le repli ferme aussi le pop, comme Vue.

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:320px",
        Minimap {
            boxes: vec![MinimapBox {
                id: "layer".to_string(),
                bounds: MinimapRect { x: 0.0, y: 0.0, w: 400.0, h: 300.0 },
                color: "#4f7cff".to_string(),
            }],
            collapsible: true,
            slider_open: true,
            zoom_percent: 125.0,
            min_zoom_percent: 50.0,
            max_zoom_percent: 200.0,
        }
        Minimap { collapsible: true, collapsed: true }
    }
}
```

La seconde carte ci-dessus est l'affordance repliée : un petit bouton d'icône de carte semi-transparent qui repose là où reposait la carte, et dont la pression rapporte `false` sur `on_collapsed_change` pour que l'hôte puisse la déplier de nouveau.

**Limite de capture.** Une barrière Rust rend l'habillage fixe de l'état qu'on lui a remis — la carte, la barre, et le pop quand `slider_open` est posé — et aucun gestionnaire ne s'exécute, donc une capture ne montre jamais un glisser en cours ni un pop que l'hôte a ouvert en réponse à une pression.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `boxes` | `Array as PropType<MinimapBox[]>` | `() => []` | — |
| `hubPos` | <code>Object as PropType&lt;{ x: number; y: number } &#124; null&gt;</code> | `null` | — |
| `imageSrc` | `String` | `undefined` | — |
| `imageBounds` | <code>Object as PropType&lt;MinimapRect &#124; undefined&gt;</code> | `undefined` | — |
| `zoom` | `Number` | `1` | — |
| `panX` | `Number` | `0` | — |
| `panY` | `Number` | `0` | — |
| `viewportWidth` | `Number` | `800` | — |
| `viewportHeight` | `Number` | `600` | — |
| `contentBounds` | `Object as PropType<MinimapRect>` | `() => ({ x: 0, y: 0, w: 1200, h: 800 })` | — |
| `overpan` | `Number` | `0.5` | — |
| `zoomPercent` | `Number` | `100` | — |
| `canZoomIn` | `Boolean` | `true` | — |
| `canZoomOut` | `Boolean` | `true` | — |
| `zoomStepPercent` | `Number` | `5` | — |
| `minZoomPercent` | `Number` | `50` | — |
| `maxZoomPercent` | `Number` | `200` | — |
| `showReset` | `Boolean` | `false` | — |
| `toolbarOnly` | `Boolean` | `false` | — |
| `collapsible` | `Boolean` | `false` | — |
| `collapsed` | `Boolean` | `undefined` | — |
| `onZoomTo` | <code>Function as PropType&lt;(percent: number, source?: "slider" &#124; "step") =&gt; void&gt;</code> | `undefined` | — |
| `onReset` | `Function as PropType<() => void>` | `undefined` | — |
| `onPanDelta` | `Function as PropType<(dx: number, dy: number) => void>` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:collapsed` | `boolean` |
| `zoomTo` | <code>number, "slider" &#124; "step"</code> |
| `reset` | — |
| `panDelta` | `number, number` |

### Rust

**Propriétés** — `Minimap`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `boxes` | `Vec<MinimapBox>` | `[]` | The content blocks to draw (Vue: `boxes`, default `[]`). |
| `hub_pos` | `Option<MinimapPoint>` | `None` | The hub marker (Vue: `hubPos`, default `null`). |
| `image_src` | `Option<String>` | `None` | Optional background image source (Vue: `imageSrc`); when set the map renders even with no boxes (image-navigator form). |
| `image_bounds` | `Option<MinimapRect>` | `None` | The background image's world rect (Vue: `imageBounds`, falling back to `MinimapProps::content_bounds` like `imageBounds ?? contentBounds`). |
| `zoom` | `f64` | `1.0` | The main surface's camera scale (`translate(panX, panY) scale(zoom)`). |
| `pan_x` | `f64` | `0.0` | The main surface's camera pan, inline axis. |
| `pan_y` | `f64` | `0.0` | The main surface's camera pan, block axis. |
| `viewport_width` | `f64` | `800.0` | The viewport's width in px (Vue measures it; the host passes it). |
| `viewport_height` | `f64` | `600.0` | The viewport's height in px. |
| `content_bounds` | `MinimapRect` | `MINIMAP_DEFAULT_CONTENT_BOUNDS (MinimapRect { x: 0.0, y: 0.0, w: 1200.0, h: 800.0, })` | The pannable content's world rect (Vue: `contentBounds`). |
| `overpan` | `f64` | `MINIMAP_DEFAULT_OVERPAN (MINIMAP_OVERPAN_CONTENT_RATIO)` | Overpan around the content on every side, as a fraction of the content's extent (Vue: `overpan`, default 0.5 — half the content again on each side, floored at 60% of the viewport's extent times the same fraction, i.e. 30% at the default). |
| `zoom_percent` | `f64` | `MINIMAP_DEFAULT_ZOOM_PERCENT (100.0)` | The zoom bar's current percent (Vue: `zoomPercent`). |
| `can_zoom_in` | `bool` | `true` | Extra zoom-in allowance (Vue: `canZoomIn`). |
| `can_zoom_out` | `bool` | `true` | Extra zoom-out allowance (Vue: `canZoomOut`). |
| `zoom_step_percent` | `f64` | `MINIMAP_ZOOM_STEP_PERCENT (5.0)` | The zoom bar's fixed step (Vue: `zoomStepPercent`). |
| `min_zoom_percent` | `f64` | `MINIMAP_MIN_ZOOM_PERCENT (50.0)` | The zoom bar's floor (Vue: `minZoomPercent`). |
| `max_zoom_percent` | `f64` | `MINIMAP_MAX_ZOOM_PERCENT (200.0)` | The zoom bar's ceiling (Vue: `maxZoomPercent`). |
| `show_reset` | `bool` | `false` | Render the reset button (Vue: `showReset`). |
| `toolbar_only` | `bool` | `false` | Render the zoom bar alone, with no overview map (Vue: `toolbarOnly`). |
| `collapsible` | `bool` | `false` | Render the minimize button (Vue: `collapsible`). |
| `collapsed` | `bool` | `false` | The collapsed state (Vue: `collapsed`; controlled here, see the header) — the card folds into the semi-transparent map-icon button. |
| `slider_open` | `bool` | `false` | Whether the slider pop is open (Vue's internal `sliderOpen`; controlled here, see the header). |
| `on_zoom_to` | `Option<EventHandler<MinimapZoomRequest>>` | `None` | Zoom request — a clamped percent plus the gesture source (Vue: `zoomTo`). |
| `on_reset` | `Option<EventHandler<MouseEvent>>` | `None` | Reset intent (Vue: `reset`). |
| `on_pan_delta` | `Option<EventHandler<(f64, f64)>>` | `None` | Pan request in world px (Vue: `panDelta`). |
| `on_collapsed_change` | `Option<EventHandler<bool>>` | `None` | Collapse intent (Vue: `update:collapsed`). |
| `on_slider_open_change` | `Option<EventHandler<bool>>` | `None` | Slider-pop open/close intent (Vue's local `sliderOpen` writes). |

<!-- api:end -->

## Accessibilité

- La barre de zoom est une rangée d'éléments `<button>` natifs, chacun nommé par un `aria-label` localisé (« Zoom out », « Zoom in », « Reset view », « Hide minimap ») ; les glyphes sont de la décoration en `aria-hidden`.
- Le libellé de pourcentage est un bouton avec `aria-haspopup="dialog"` et `aria-expanded`, pour qu'un lecteur d'écran sache qu'il ouvre quelque chose et si ce quelque chose est ouvert. Le curseur du pop est un curseur ordinaire avec le niveau de zoom comme valeur.
- Un bouton de pas se désactive à son bout de plage — `disabled` natif, donc il quitte l'ordre de tabulation tant que l'état tient ; le bouton de réinitialisation est absent plutôt que désactivé quand il n'est pas offert, ce qui est la forme honnête pour « rien à réinitialiser ».
- La carte elle-même est de la décoration : le `svg` ne porte ni rôle, ni titre, ni alternative textuelle, et les formes dedans ne sont pas atteignables. L'état réel de la caméra est le pourcentage du libellé, qui est le seul nombre qu'un utilisateur de lecteur d'écran entend.
- L'affordance repliée est un seul bouton nommé « Show minimap » dont le contenu visible est un glyphe de carte, en `aria-hidden` — le libellé est donc tout le nom et le glyphe ne peut pas être lu comme du texte.
- Les deux chemins de pointeur sont à la souris seule dans le miroir Rust : la carte lie `mousedown` / `mousemove` / `mouseup`, donc le tactile ne produit aucun glisser, et un glisser qui sort de la carte cesse d'émettre jusqu'au retour du pointeur (le `mouseup` propre à la carte et la garde `buttons == 0` y mettent quand même fin). Les boutons de zoom sont le chemin atteignable au clavier des deux côtés, et le déplacement reste sur la surface de l'hôte.

## Composants associés

- [ImageViewer](./image-viewer.md) — la visionneuse que cette carte navigue, et le modèle de caméra que les deux supposent.
