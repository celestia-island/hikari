---
title: Système stellaire
icon: orbit
component:
  layer: layer3
  group: canvas-visualization
  order: 662
  parent: board-3d
  vue: HkStarSystem
  rust: StarSystem
---

# StarSystem Système stellaire

`HkStarSystem` est une scène 3D métier prête à l'emploi : les hubs reposent à l'origine et sur un anneau d'angle d'or comme soleils du système, les nœuds orbitent autour d'eux comme des planètes, et chaque corps porte une puce de libellé avec son nom, son état et son détail. Il appartient au composite board-3d parce qu'il rend [Board3D](./board-3d.md) et rien d'autre — la racine, le slot de canevas, la couche de libellés et la surcouche sont toutes celles du plateau.

C'est l'hôte qui possède le registre et la sélection ; le composant possède la **disposition** déterministe : à quelle étoile appartient une planète, son rayon d'orbite, sa période et sa rotation. Cette séparation est tout l'intérêt — la disposition ne devine jamais la topologie, elle dérive les positions de hachages stables des identifiants pour que le même registre dessine toujours la même scène.

### Quand l'utiliser

- Recourez-y quand une page montre une flotte, un cluster ou toute topologie en étoile qui se lit mieux comme un système que comme un graphe.
- Le plateau seul, avec les objets propres à la page, est [Board3D](./board-3d.md) ; la mini-carte de coin qu'il amarre est [Minimap3D](./minimap-3d.md).
- Une topologie 2D est [Board](./board.md) ; ce composant est une scène, pas un éditeur de graphe.

## Importation

```tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StarSystem, StarSystemBodyInput, StarSystemRole
use hikari_components::prelude::*; // StarSystemProps, rsx!, VNode, Element, EventHandler
```

`bodies` est obligatoire des deux côtés et c'est la seule entrée dont la disposition a besoin. Côté Vue, chaque corps est `{ id, label, role, status, online, endpointCount?, detail? }` avec `role` valant `"star"` ou `"planet"` ; côté Rust, c'est un `StarSystemBodyInput` avec `role: StarSystemRole` et les mêmes champs, avec `endpoint_count: u32` et `detail: String` en positionnel. Chaque champ sauf l'id est une donnée que la disposition recopie sur les puces, pas quelque chose qu'elle interprète — sauf `role`, qui décide du soleil ou de la planète, et `endpoint_count`, qui dessine le système de lunes.

`minimap_slot` est obligatoire sur le miroir Rust et monte la [Minimap3D](./minimap-3d.md) de l'hôte ; `children` est la couche de surcouche.

## La grammaire de disposition

Un hub se tient à l'origine comme soleil du système. Plusieurs hubs prennent un anneau d'angle d'or — l'écart assez large pour qu'aucun soleil n'en empile un autre. Une planète est assignée à une étoile par un hachage stable de son propre id, qui ne relève que de la disposition et jamais de la topologie ; son rayon d'orbite vient de son rang dans la portée de cette étoile, si bien que les rayons ne se chevauchent jamais dans un même système. Les périodes sont d'inspiration képlérienne (`T ∝ r^1.5`) et les rotations suivent le palier, pour qu'une planète extérieure prenne visiblement plus de temps qu'une intérieure.

Le hachage est porté octet pour octet depuis la source Vue, y compris le détail que sa dernière multiplication est une multiplication double de JavaScript dont le produit arrondi décide des bits bas. Cela compte : un hachage entier « plus propre » assignerait les planètes à d'autres soleils que la scène Vue, et les deux aperçus ne s'accorderaient plus sur le même registre.

Les lunes sont plafonnées par corps — un hub à soixante stations ne doit pas ensevelir la scène sous les cailloux — tandis que la puce de libellé rapporte encore le vrai compte.

```hikari tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const bodies: HkStarSystemBodyInput[] = [
  { id: "hub-a", label: "Hub A", role: "star", status: "Online", online: true, endpointCount: 3, detail: "10 nodes" },
  { id: "node-1", label: "Node 1", role: "planet", status: "Online", online: true, endpointCount: 0, detail: "" },
  { id: "node-2", label: "Node 2", role: "planet", status: "Degraded", online: true, endpointCount: 2, detail: "1 alert" },
];

export default () => (
  <div style={stage}>
    <HkStarSystem bodies={bodies} />
  </div>
);
```

```hikari rust
let bodies = vec![
    StarSystemBodyInput { id: "hub-a".to_string(), label: "Hub A".to_string(), role: StarSystemRole::Star, status: "Online".to_string(), online: true, endpoint_count: 3, detail: "10 nodes".to_string() },
    StarSystemBodyInput { id: "node-1".to_string(), label: "Node 1".to_string(), role: StarSystemRole::Planet, status: "Online".to_string(), online: true, endpoint_count: 0, detail: String::new() },
];
rsx! {
    div { style: "width:480px;height:280px",
        StarSystem {
            bodies: bodies,
            width: 480.0,
            height: 280.0,
            minimap_slot: rsx! { span { "" } },
        }
    }
}
```

## Libellés, sélection et caméra

La puce de chaque corps montre `label · status · detail`, joints par un point médian en sautant les parties vides ; la puce de cœur du registre dit « Core » par défaut. Les puces sont la contrepartie DOM des libellés CSS2D du plateau, donc elles reposent dans l'arbre d'accessibilité de la page comme du texte et peuvent être cliquées pour sélectionner. Sélectionner émet `update:selectedId` ; un clic explicite sur le corps déjà sélectionné recentre encore la caméra, et seule une **désélection** est idempotente. Une sélection dont le corps quitte le registre est effacée et émise comme `null`.

La caméra est celle du plateau, épinglée par ce composant : `fov` 45, fenêtre de distance 3 … 420, un fond transparent et un œil initial à `[22, -19, 34]`. La scène vole quand une sélection est explicite, mais un **remontage restaure le curseur sans vol** — un aller-retour scène → liste → scène ne doit pas détourner la caméra. Vue expose aussi `focusBody(id)` et `frameFleet(ms)` pour un hôte qui veut piloter ces vols directement.

`[D]` Les deux côtés portent la scène différemment. Vue bâtit une `holographicFleetScene` sur le moteur du plateau — polyèdres, couronnes, lunes, anneaux d'orbite, lumières — et libère elle-même chaque ressource GPU. Le miroir Rust compose la surface de plateau mirée et lui remet la caméra que la flotte utiliserait plus les puces projetées ; tout ce dont un hôte a besoin pour dessiner les corps est exporté (`star_system_build_spec`, `star_system_body_position_at`, `star_system_satellite_orbit`, `star_system_fleet_enclosure`, `star_system_focus_flight_pose`, `star_system_apply_follow`).

```hikari tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const selected = ref<string | null>("node-1");
const bodies: HkStarSystemBodyInput[] = [
  { id: "hub-a", label: "Hub A", role: "star", status: "Online", online: true, endpointCount: 3 },
  { id: "node-1", label: "Node 1", role: "planet", status: "Online", online: true },
];

export default () => (
  <div style={stage}>
    <HkStarSystem
      bodies={bodies}
      selectedId={selected.value}
      onUpdate:selectedId={(id: string | null) => { selected.value = id; }}
    />
  </div>
);
```

```hikari rust
let bodies = vec![
    StarSystemBodyInput { id: "hub-a".to_string(), label: "Hub A".to_string(), role: StarSystemRole::Star, status: "Online".to_string(), online: true, endpoint_count: 3, detail: String::new() },
    StarSystemBodyInput { id: "node-1".to_string(), label: "Node 1".to_string(), role: StarSystemRole::Planet, status: "Online".to_string(), online: true, endpoint_count: 0, detail: String::new() },
];
rsx! {
    div { style: "width:480px;height:280px",
        StarSystem {
            bodies: bodies,
            selected_id: Some("node-1".to_string()),
            width: 480.0,
            height: 280.0,
            minimap_slot: rsx! { span { "" } },
        }
    }
}
```

## L'horloge, le formateur de puce et ce qui revient à l'hôte

La scène de Vue tourne sur la boucle d'animation du plateau et pose chaque corps à `elapsed` ; les images viennent du moteur de rendu, donc le seul travail de l'hôte est le registre. `makeLabel` et `makeCoreLabel` laissent un hôte frapper ses propres éléments de puce — localisés, enrichis, avec son propre comportement de clic — tandis que le défaut bâtit un `div.hk-star-system-chip` avec le texte joint.

`[D]` Le miroir Rust remplace les trois : `t` est un **prop contrôlé** (secondes depuis le début de la scène), si bien que la projection, les ancres et le cadrage sont des fonctions pures de `(bodies, t)` ; et `label_formatter` est une fonction de rappel corps → chaîne, parce qu'un moteur de rendu WASI ne peut pas frapper de nœuds DOM. L'habillage de la puce (`.hk-star-system-chip[.is-core]`) est celui de la feuille des deux côtés et identique.

`[D]` L'observateur de sélection disparue devient un prédicat pur côté Rust (`star_system_selected_still_exists`), pour que le réducteur propre à l'hôte l'applique sans observateur. `[D]` La liste `bodies` de Rust se re-dispose à chaque rendu — la disposition déterministe rend cela bon marché — tandis que Vue ne rebâtit la scène que quand la référence du registre change.

```hikari tsx
import { HkStarSystem, type HkStarSystemBodyInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const bodies: HkStarSystemBodyInput[] = [
  { id: "hub-a", label: "Hub A", role: "star", status: "Online", online: true, endpointCount: 2 },
];

export default () => (
  <div style={stage}>
    <HkStarSystem bodies={bodies} selectedId={null} onUpdate:selectedId={() => {}} />
  </div>
);
```

```hikari rust
let bodies = vec![
    StarSystemBodyInput { id: "hub-a".to_string(), label: "Hub A".to_string(), role: StarSystemRole::Star, status: "Online".to_string(), online: true, endpoint_count: 2, detail: String::new() },
];
rsx! {
    div { style: "width:480px;height:280px",
        StarSystem {
            bodies: bodies,
            t: 12.0,
            core_label: "Registry core".to_string(),
            width: 480.0,
            height: 280.0,
            minimap_slot: rsx! { span { "" } },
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
| `bodies` | `Array as PropType<readonly StarSystemBodyInput[]>` | — | ✓ |
| `selectedId` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `makeLabel` | `Function as PropType<(body: FleetBodySpec) => HTMLElement>` | `undefined` | — |
| `makeCoreLabel` | `Function as PropType<() => HTMLElement>` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:selectedId` | <code>string &#124; null</code> |

### Rust

**Propriétés** — `StarSystem`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `bodies` | `Vec<StarSystemBodyInput>` | `[]` | The host's roster — every field is caller-owned data. |
| `selected_id` | `Option<String>` | `None` | Controlled selection. |
| `t` | `f64` | `0.0` | Seconds since scene start (Vue: the board's `elapsed`). |
| `core_label` | `String` | `STAR_SYSTEM_CORE_LABEL.to_string()` | The registry core chip's text (Vue's `defaultCoreLabel` writes "Core"). |
| `label_formatter` | `Option<Callback<StarSystemBody, String>>` | `None` | The mirror of `makeLabel`: a body → the chip's TEXT (Vue returns an element). |
| `camera_position` | `[f64; 3]` | `STAR_SYSTEM_INITIAL_POSITION` | The controlled camera eye (Vue passes `initialPosition={[22, -19, 34]}`). |
| `camera_target` | `[f64; 3]` | `STAR_SYSTEM_INITIAL_TARGET` | The controlled orbit pivot. |
| `width` | `f64` | `0.0` | Canvas WIDTH in CSS px (Vue measures the board; the mirror cannot). |
| `height` | `f64` | `0.0` | Canvas HEIGHT in CSS px (see `width`). |
| `canvas_id` | `Option<String>` | `None` | The canvas element's DOM id (the host canvas slot). |
| `ready` | `bool` | `false` | The host has attached its renderer (gates the board's minimap dock). |
| `minimap` | `bool` | `true` | Dock the host's minimap (Vue mounts `HkMinimap3D`; only docked when a slot is actually supplied). |
| `instance_key` | `String` | `""` | The gesture registry key passed through to the board. |
| `children` | `Element` | `(empty)` | Page chrome laid over the sky (Vue: `slots.default`). |
| `minimap_slot` | `Element` | `(empty)` | The host's minimap. |
| `fallback` | `Option<Element>` | `None` | The board's no-WebGL fallback (Vue: `slots.fallback`). |
| `on_select` | `Option<EventHandler<Option<String>>>` | `None` | A body (or the core) asked to be selected; `None` clears the selection (Vue: `update:selectedId`). |

<!-- api:end -->

## Accessibilité

- La scène hérite de l'accessibilité du plateau : **ni rôle, ni nom, ni tabindex** sur la racine, et toute l'interaction caméra n'est qu'au pointeur. Les puces sont le seul contenu qu'un lecteur d'écran atteint.
- Les puces sont du vrai texte DOM (`label · status · detail`), si bien qu'un lecteur entend l'identité et l'état de chaque corps même si les corps eux-mêmes sont des maillages 3D. Le `makeLabel` de Vue laisse un hôte y mettre une forme plus forte (un titre, un bouton) ; le `label_formatter` de Rust ne renvoie que du texte, donc ses puces ne peuvent pas porter de rôle propre.
- Les puces sont cliquables pour sélectionner, ce qui en fait des affordances de pointeur sans chemin clavier ; un hôte qui a besoin d'une sélection au clavier devrait rendre son propre registre dans le slot de surcouche et piloter `selectedId` depuis lui.
- Il n'y a aucune région live annonçant un changement de sélection ou un corps qui passe hors ligne — `online` ne change que le dessin. Un hôte qui rapporte les transitions d'état devrait le faire dans son propre habillage, dans la surcouche.
- La mini-carte que le plateau amarre porte ses propres noms sur chaque bouton ; voir [Minimap3D](./minimap-3d.md).
- Avec `failed`, le plateau bascule sur son slot de repli, que fournit l'hôte ; faites de ce slot un vrai message plutôt qu'un élément vide, puisque rien n'annonce la bascule.

## Composants associés

- [Board3D](./board-3d.md) — la surface 3D sur laquelle cette scène se rend, et la page qui documente la caméra, la couche de libellés et le contrat de sélection.
