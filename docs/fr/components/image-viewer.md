---
title: Visionneuse d'image
icon: scan-eye
component:
  layer: layer3
  group: media-viewer
  order: 630
  vue: HkImageViewer
  rust: ImageViewer
---

# ImageViewer Visionneuse d'image

- l'habillage d'ensemble et de zoom est [Minimap](./minimap.md), monté sous le canevas dès que l'image est chargée — carte d'ensemble incluse tant que la vue reste à l'ajustement, avec un bouton de masquage sur la barre de zoom et la carte repliée réduite à un petit bouton de carte ;
- le modèle de caméra lui-même (ajustement, plancher de zoom, bornage du déplacement, curseur) est le contrat que les deux côtés partagent, et le miroir Rust l'exporte comme fonctions pures ;
- [HkImageLightbox](./image-lightbox.md) héberge cette visionneuse pour le cas plein fenêtre, et [HkImagePreview](./image-preview.md) est la tuile qui en ouvre une.

- Recourez-y quand les pixels comptent et que le conteneur est plus petit que l'image : une capture d'écran, un scan, un diagramme, une photo qu'il faut inspecter.
- Pour une image qui appartient simplement à la mise en page, un `<img>` est le bon élément ; la visionneuse justifie son coût par le zoom et le déplacement.
- Démarrer une visionneuse coûte la coque : mesures, gestes, une mini-carte. Une grille de vignettes ne devrait pas en monter une par cellule.

## Importation

```tsx
import { HkImageViewer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ImageViewer, image_viewer_fit_scale, image_viewer_center_pan
use hikari_components::prelude::*; // ImageViewerProps, rsx!, VNode
```

Vue exige `src` ; `alt` vaut `""` par défaut. La forme Rust est une fonction ordinaire, `ImageViewer(ImageViewerProps { … })` et — contrairement à la plupart des miroirs — elle prend toute la caméra comme props, parce qu'elle ne possède aucun état.

## La caméra : ajustement, zoom et déplacement

`fit = min(1, cw / iw, ch / ih)` — jamais un agrandissement — est à la fois le zoom au repos et le plancher de zoom ; `MAX_ZOOM` (8) est le plafond. Le déplacement est borné pour qu'une image dessinée plus grande que la fenêtre ne puisse jamais exposer d'interstice (elle peut aller entre `viewport - drawn` et `0`), tandis qu'une image qui tient est centrée. L'état de repos est cet ajustement centré, et le placement initial d'ajustement / centrage ne s'anime jamais : le glissement de transformation reste désarmé jusqu'à ce que chaque positionnement issu d'un chargement ait été validé.

Les gestes propres à Vue : la molette zoome autour du curseur, un double-clic saute entre l'ajustement et `min(MAX_ZOOM, fit * 3)`, le glisser déplace, et un pincement tactile à deux doigts zoome autour du point médian. Tous écrivent les mêmes trois nombres de caméra.

```hikari tsx
import { HkImageViewer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "520px" };

export default () => (
  <div style={column}>
    <div style={{ width: "520px", height: "320px" }}>
      <HkImageViewer src="https://example.com/screenshot.png" alt="Build dashboard" />
    </div>
    <div style={{ width: "260px", height: "160px" }}>
      <HkImageViewer src="https://example.com/scan.png" alt="Scanned page" />
    </div>
  </div>
);
```

```hikari rust
let fit = image_viewer_fit_scale(1600.0, 900.0, 520.0, 320.0, 0);
rsx! {
    div { style: "display:grid;gap:24px;width:520px",
        ImageViewer {
            src: "https://example.com/screenshot.png".to_string(),
            alt: "Build dashboard".to_string(),
            content_width: 1600.0,
            content_height: 900.0,
            viewport_width: 520.0,
            viewport_height: 320.0,
            loading: false,
            style: "width:520px;height:320px".to_string(),
        }
        ImageViewer {
            src: "https://example.com/scan.png".to_string(),
            alt: "Scanned page".to_string(),
            content_width: 1600.0,
            content_height: 900.0,
            viewport_width: 260.0,
            viewport_height: 160.0,
            loading: false,
            style: "width:260px;height:160px".to_string(),
        }
    }
}
```

`[D]` Le miroir prend la caméra comme props parce qu'il ne possède aucun état : `scale` est un `Option<f64>` où `None` (le défaut) signifie « la caméra au repos de Vue » — l'échelle d'ajustement — et `Some(zoom)` est une demande explicite, bornée dans `[fit, 8]` au rendu. `loading` est le `loaded` de Vue **inversé**, parce qu'un prop Rust ne peut pas valoir `true` par défaut sans mentir sur la première peinture : `loading: true` (le défaut) est l'état initial de Vue. Les boîtes de fenêtre et de contenu sont des props aussi — Vue mesure `clientWidth` et `naturalWidth`, ce qu'un composant ne peut pas faire dans cet hôte — et un zéro d'un côté ou de l'autre signifie « inconnu », ce qui retombe sur `fit = 1` et un déplacement non borné.

## Chargement, curseurs et rotation

L'`<img>` est monté immédiatement et porte `.is-loading` jusqu'à ce que son propre `load` se déclenche ; un indicateur repose dessus en attendant. Le curseur en ligne de la région de l'image est dérivé, pas stylé à la main : `zoom-in` à l'ajustement, `grab` une fois zoomé, `grabbing` pendant le glisser. Le texte `alt` est transmis tel quel, pour qu'une visionneuse au-dessus d'une galerie donne à chaque image sa propre description.

```hikari tsx
import { HkImageViewer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "400px", height: "300px" };

export default () => (
  <div style={frame}>
    <HkImageViewer src="https://example.com/diagram.svg" alt="Deployment topology" />
  </div>
);
```

```hikari rust
let fit = image_viewer_fit_scale(2400.0, 1200.0, 400.0, 300.0, 0);
let zoomed = image_viewer_clamp_scale(fit * 2.0, fit);
let (pan_x, pan_y) = image_viewer_clamp_pan(
    2400.0 * zoomed,
    1200.0 * zoomed,
    400.0,
    300.0,
    0.0,
    0.0,
);
rsx! {
    ImageViewer {
        src: "https://example.com/diagram.svg".to_string(),
        alt: "Deployment topology".to_string(),
        content_width: 2400.0,
        content_height: 1200.0,
        viewport_width: 400.0,
        viewport_height: 300.0,
        scale: Some(zoomed),
        offset_x: pan_x,
        offset_y: pan_y,
        loading: false,
        style: "width:400px;height:300px".to_string(),
    }
}
```

La paire Rust calcule la caméra comme le feraient `setZoom` + `clampPan`, si bien que l'image montre une vue à 2× ancrée au coin borné plutôt qu'un décalage arbitraire. `rotation_turns` est une extension côté Rust : `0` (le défaut) produit la chaîne de transformation de Vue octet pour octet, et un quart de tour non nul fait tourner l'image dessinée **et** la boîte d'ajustement / déplacement avec elle, ce dont a besoin une photo étiquetée EXIF ou une bascule d'orientation. Vue n'a pas de prop de rotation.

## Contrôles d'hôte et la mini-carte

En Vue, la visionneuse rend [Minimap](./minimap.md) sous le canevas dès que l'image est chargée et lui donne la caméra et les bornes de contenu. La carte reste entière toute la session — carte d'ensemble incluse à l'ajustement, où le rectangle de fenêtre pointillé couvre simplement toute la vignette (direction utilisateur 2026-12-30, remplaçant l'ancienne forme barre d'outils seule à l'ajustement : l'utilisateur voulait le navigateur résident, pas replié par défaut) — et elle est `collapsible` : la place de fin en ligne de la barre de zoom la masque, et l'état replié est le petit bouton de carte qui la ramène. La visionneuse donne à la mini-carte `overpan={0}` : un navigateur d'image n'a jamais besoin de place au-delà de l'image — le pan y est borné, donc le rectangle de fenêtre ne peut pas la quitter — et sans le débordement historique de moitié de contenu la vignette remplit la carte 200×110 au lieu d'un quart d'elle.

Le miroir Rust ne compose pas la mini-carte lui-même — ce câblage est celui de Vue, et il lit le conteneur avec des mesures vivantes qu'un composant sans état ne peut pas prendre — donc il expose un slot `controls` à la place : l'hôte y monte le navigateur qu'il veut, au même endroit. Les mathématiques de caméra dont l'hôte a besoin sont exportées — `image_viewer_wheel_scale`, `image_viewer_anchor_pan`, `image_viewer_double_click_target`, `image_viewer_transform` — pour qu'un hôte puisse implémenter les gestes et renvoyer des nombres.

```hikari tsx
import { HkImageViewer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px", height: "360px" };

export default () => (
  <div style={frame}>
    <HkImageViewer src="https://example.com/blueprint.png" alt="Floor plan" />
  </div>
);
```

```hikari rust
rsx! {
    ImageViewer {
        src: "https://example.com/blueprint.png".to_string(),
        alt: "Floor plan".to_string(),
        content_width: 1920.0,
        content_height: 1080.0,
        viewport_width: 520.0,
        viewport_height: 360.0,
        loading: false,
        style: "width:520px;height:360px".to_string(),
        controls: Some(rsx! {
            Minimap {
                zoom_percent: 100.0,
                toolbar_only: true,
                show_reset: true,
            }
        }),
    }
}
```

La paire Rust monte le miroir **[Minimap](./minimap.md)** dans le slot `controls` — le seul navigateur qui ait un jumeau Rust —, ce qu'un hôte ferait exactement pour reproduire la composition de Vue. `[D]` La gestion du pointeur diffère sur un point qu'il vaut la peine de connaître : le miroir lie la vraie chaîne `pointerdown` / `pointermove` / `pointerup` / `pointercancel` et transmet l'événement typé, mais un relâchement **hors** du canevas n'a pas de `pointerup` là (aucune capture côté composant), donc il est récupéré au premier `pointermove` rapportant `buttons == 0` — et seulement tant que l'hôte garde `dragging: true`, ce qui est le contrat qui rend cette récupération possible.

**Limite de capture.** Une barrière Rust rend la caméra fixe qu'on lui a remise : l'`<img>` est présent avec sa transformation et son curseur, l'indicateur est absent dès que `loading: false`, et aucun gestionnaire de geste ne s'exécute jamais dans la capture.

## Calque : dessiner dans l'espace de l'image

Le slot `overlay` est l'endroit où un hôte dessine **dans les pixels de l'image elle-même**—— poignées de sélection, traits, marqueurs—— sans ré-implémenter la caméra. Son enveloppe monte sur la très transformation que monte le `<img>` (une chaîne calculée : même pan, même zoom, même glisse armée), si bien que tout ce que le slot dessine suit les pixels qu'il annote à travers chaque geste. Le slot reçoit `{ width, height, zoom }` : la taille naturelle est le repère, `zoom` est l'échelle de la caméra—— dimensionner le chrome à `1 / zoom` garde poignées et traits constants à l'écran.

```hikari tsx
import { HkImageViewer, type HkImageViewerOverlaySlotProps } from "@celestia-island/hikari";

// A frame drawn around a region of interest, in image pixels.
export default () => (
  <HkImageViewer src="https://example.com/scan.png" alt="Scanned page">
    {{ overlay: ({ width, height }: HkImageViewerOverlaySlotProps) => (
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%" style="display: block">
        <rect x={120} y={80} width={300} height={200} fill="none" stroke="#e11d48" stroke-width={4} />
      </svg>
    ) }}
  </HkImageViewer>
);
```

Contrat de pointeur : l'enveloppe est **transparente au pointeur**. Un pointeur sur une région non dessinée atteint l'image et panne exactement comme avant ; le contenu du slot opte avec `pointer-events: auto`, et un pointeur qui atterrit sur du contenu optant **ne panne jamais la visionneuse et n'est jamais capturé par elle** (sauf si le contenu rend la région — voir ci-dessous)—— ce geste appartient au consommateur—— tandis que le zoom molette, le zoom double-clic et le pincement à deux doigts continuent de fonctionner depuis partout (un consommateur en plein trait voit le second `pointerdown` et peut annuler son trait). Le calque ne monte qu'une fois l'image chargée (un repère sans dimensions n'a pas de coordonnées) et tombe lors d'un changement de `src` jusqu'à ce que la nouvelle image soit résolue.

 L'enveloppe suit les pointeurs optants en **phase de capture**, si bien qu'un consommateur peut arrêter la propagation sur son propre contenu — un `pointerup` avalé ne laisse aucun doigt fantôme — et une capture que le consommateur prend et relâche lui appartient : la visionneuse ne retire jamais un pointeur qu'elle n'a pas capturé. Le slot est rappelé à chaque rendu de la caméra ( chaque frame de pan / zoom lui passe de nouveaux props ), donc gardez l'état de dessin dans des composants enfants ou hors du slot, jamais dans la fermeture du slot ; et le second `pointerdown` qu'écoute un consommateur qui annule son trait est visible depuis le conteneur de la visionneuse ou au-dessus — et depuis l'élément du consommateur lui-même quand le doigt y atterrit ; un élément hors du chemin de l'événement (du contenu de slot que le doigt a manqué) ne le voit pas.

Le contenu optant peut rendre une région **à la visionneuse** : un élément (ou un ancêtre jusqu'à l'enveloppe) portant `data-hk-viewer-pan`. Un pointeur qui y atterrit panne et est capturé exactement comme s'il avait atterri sur l'image — la main l'agrippe — tandis que le consommateur voit toujours la pression qui bouillonne (il peut désélectionner dessus). L'enveloppe porte le curseur propre de l'image (`zoom-in` à l'ajustement, `grab` avec zoom, `grabbing` pendant le pan), si bien qu'un contenu de slot qui laisse le curseur hériter se lit comme la même surface ; l'outil `select` de [ImageAnnotator](./image-annotator.md) marque ainsi son espace vide.

`[D]` Le calque n'existe qu'en Vue : le miroir Rust n'a pas encore de slot pour lui—— la surface `controls` du miroir est le siège de la mini-carte, pas une couche de dessin.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `alt` | `String` | `""` | — |

### Rust

**Propriétés** — `ImageViewer`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `src` | `String` | `""` | Image URL (Vue: `src`, required there; Rust props must be `Default`-constructible, so an empty string is the "unset" value). |
| `alt` | `String` | `""` | Alternate text (Vue default `""`). |
| `scale` | `Option<f64>` | `None` | Camera zoom (Vue's `zoom`). |
| `offset_x` | `f64` | `0.0` | Camera pan X in container px (Vue's `panX`), clamped at render time. |
| `offset_y` | `f64` | `0.0` | Camera pan Y in container px (Vue's `panY`), clamped at render time. |
| `rotation_turns` | `u8` | `0` | Quarter turns of host-side rotation (&#91;D&#93; extension; `0` = Vue). |
| `loading` | `bool` | `true` | Vue's `!loaded`: render the spinner, fade the image in and report "not zoomed" while the load is pending. |
| `animatable` | `bool` | `false` | Vue's `.is-animatable`: arm the transform glide (see the header &#91;D&#93;). |
| `dragging` | `bool` | `false` | Vue's `dragging` flag. |
| `content_width` | `f64` | `0.0` | Natural image width in px (Vue: `naturalWidth`). |
| `content_height` | `f64` | `0.0` | Natural image height in px (Vue: `naturalHeight`). |
| `viewport_width` | `f64` | `0.0` | Container width in px (Vue: `clientWidth`). |
| `viewport_height` | `f64` | `0.0` | Container height in px (Vue: `clientHeight`). |
| `class` | `String` | `""` | Host class appended after `hk-image-viewer`. |
| `style` | `String` | `""` | Host style attribute (Vue attribute fallthrough; omitted when empty). |
| `controls` | `Option<Element>` | `None` | Host control surface (&#91;D&#93; stand-in for Vue's `HkMinimap`), rendered inside the canvas once the load has settled. |
| `on_load` | `Option<EventHandler<()>>` | `None` | The image finished loading (Vue's `load` handler) — the host flips `loading` from here. |
| `on_error` | `Option<EventHandler<()>>` | `None` | The image failed (Vue surfaces no error UI; see the header). |
| `on_wheel` | `Option<EventHandler<WheelEvent>>` | `None` | Wheel pass-through (Vue: `passive:false` + `preventDefault` + zoom). |
| `on_pointer_down` | `Option<EventHandler<PointerEvent>>` | `None` | Pointerdown pass-through (Vue: registers the pointer + captures it). |
| `on_pointer_move` | `Option<EventHandler<PointerEvent>>` | `None` | Pointermove pass-through (Vue: panned / pinch frames). |
| `on_pointer_up` | `Option<EventHandler<PointerEvent>>` | `None` | Pointerup pass-through (Vue: retires the pointer). |
| `on_pointer_cancel` | `Option<EventHandler<PointerEvent>>` | `None` | Pointercancel pass-through (Vue: retires the pointer). |
| `on_lost_pointer_capture` | `Option<EventHandler<PointerEvent>>` | `None` | Capture-loss pass-through. |
| `on_double_click` | `Option<EventHandler<MouseEvent>>` | `None` | Double-click pass-through (Vue: `setZoom` to `image_viewer_double_click_target`, anchored at the pointer). |

<!-- api:end -->

## Accessibilité

- L'`<img>` porte l'`alt` tel quel, si bien que le contenu accessible de la visionneuse est exactement la description qu'a écrite l'hôte — un `alt` vide la rend décorative, ce qui est le bon choix dans une lightbox qui nomme déjà l'image ailleurs.
- Le canevas n'est pas focalisable et les gestes sont pilotés au pointeur : un utilisateur au clavier ne peut ni le déplacer ni le zoomer. Les boutons de la mini-carte ([Minimap](./minimap.md)) sont le chemin de zoom atteignable au clavier, et un hôte qui a besoin d'un déplacement clavier doit ajouter ses propres contrôles.
- L'indicateur de chargement n'a aucun libellé textuel ; l'image annoncée sans pixels encore est l'état honnête, et une erreur n'est pas rendue non plus comme une surface distincte — le gestionnaire `error` rapporte l'échec et c'est l'hôte qui décide quoi montrer.
- Le curseur dérivé n'est qu'une affordance visuelle — il ne devient jamais le nom accessible de quoi que ce soit — donc rien du geste ne change ce qu'un lecteur d'écran lit.
- Le zoom s'exprime visuellement et dans la lecture de pourcentage de la mini-carte ; il n'y a pas d'`aria-valuenow` sur le canevas lui-même, donc un utilisateur de lecteur d'écran apprend le niveau de zoom par le libellé du navigateur, pas par l'image.

## Composants associés

- [Minimap](./minimap.md) — l'habillage d'ensemble et de zoom que cette visionneuse monte sous son canevas, et le seul navigateur qu'un hôte Rust peut y glisser lui-même.
