---
title: Contrôles de zoom
icon: maximize-2
component:
  layer: layer3
  group: media-viewer
  order: 190
  vue: HkZoomControls
  rust: ZoomControls
---

# ZoomControls

`HkZoomControls` en Vue et `ZoomControls` en Rust sont le même composant de part et d'autre de la frontière du crate : le vieil amas de zoom — un bouton de dézoom, une lecture de pourcentage optionnelle, un bouton de zoom et un bouton de réinitialisation, posés sur une seule ligne en ligne. À la différence du [ZoomToolbar](./zoom-toolbar.md) actuel, il tient le niveau de zoom **lui-même**, semé une fois depuis le prop `zoom`. C'est un miroir d'héritage à parité : il existe pour qu'une page Rust et une page Vue dessinent le même amas, non pour que de nouvelles surfaces le choisissent.

- Les deux ne sont **pas** le même composant dans une autre peau. `ZoomToolbar` est sans état : chaque intention est un événement et la caméra appartient à l'hôte. `ZoomControls` a de l'état : il mute son propre signal, borne lui-même le résultat et rapporte le nouveau niveau via `on_zoom_change` / `onZoomChange`. Monter `ZoomControls` et une visionneuse qui possède aussi une caméra vous donne deux sources de vérité concurrentes.
- Les familles de jetons diffèrent aussi. La feuille de cet amas est écrite en `--hi-*` (`--hi-color-bg-elevated`, `--hi-text-secondary`, `--hi-surface`), tandis que la barre reflète la famille `--color-*` / `--space-*` de la feuille Vue. Un hôte qui thémise une seule famille se retrouve avec l'autre sans styles.
- Une surface panoramique-zoom qui embarque sa propre caméra est [ImagePreview](./image-preview.md) ou [NodeCanvas](./node-canvas.md).

## Import

```tsx
import { HkZoomControls } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ZoomControls
use hikari_components::prelude::*; // ZoomControlsProps, rsx!, VNode
```

Les deux moitiés prennent la même surface de huit champs ; la forme Vue l'écrit `zoom`, `minZoom`, `maxZoom`, `step`, `showPercentage`, `showSlider`, `class` et `onZoomChange`, et chaque prop a sa valeur par défaut, si bien qu'un hôte peut tous les omettre.

## Le niveau, le pas et les bornes

`zoom` est un **pourcentage entier** (`100` est le niveau de repos, et la valeur par défaut). `step` (`25`) s'ajoute au zoom et se soustrait au dézoom, et le résultat est borné : le zoom prend le plafond de `max_zoom`, le dézoom a pour plancher `min_zoom`, si bien que les deux directions restent dans la bande. `min_zoom` vaut `25` et `max_zoom` vaut `400` par défaut.

L'état disabled des boutons est dérivé de la **valeur courante du signal**, pas du prop : le zoom est actif tant que le niveau est sous `max_zoom`, le dézoom tant qu'il est au-dessus de `min_zoom` — un amas semé hors de ses propres bandes rend donc les bonnes moitiés désactivées. Le bouton de réinitialisation n'est jamais disabled — il est toujours rendu, et le presser écrit `100` quoi que valent les bornes, si bien qu'un hôte qui met `min_zoom` au-dessus de `100` reçoit une réinitialisation qui atterrit sous son propre plancher.

```hikari tsx
import { HkZoomControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkZoomControls />
    <HkZoomControls zoom={400} maxZoom={400} />
    <HkZoomControls zoom={25} minZoom={25} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls {}
        ZoomControls { zoom: 400, max_zoom: 400 }
        ZoomControls { zoom: 25, min_zoom: 25 }
    }
}
```

Le premier amas est à 100% avec les deux boutons de pas vivants. Le second est rivé au plafond de `max_zoom`, donc son bouton de zoom se rend disabled. Le troisième est au plancher et désactive le dézoom. L'état disabled est à la fois un attribut `disabled` et la classe `hk-zoom-controls-button-disabled`.

## La lecture et le drapeau de curseur

`show_percentage` (`true`) rend `div.hk-zoom-controls-percentage` avec la valeur courante — un entier nu et un `%`. Il est en chiffres tabulaires, centré et doté d'une largeur minimale de 50px pour que l'amas ne tremble pas quand les chiffres changent.

`show_slider` est **déclaré mais non rendu** dans les deux moitiés. La feuille porte une règle `.hk-zoom-controls-slider` et la surface de props expose le drapeau, mais la fonction de rendu n'émet aucun élément de curseur, donc le mettre à `true` ne change rien dans le DOM. Traitez-le comme du poids mort : un hôte qui veut un curseur en dessine un à côté de l'amas.

```hikari tsx
import { HkZoomControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkZoomControls zoom={150} showPercentage={false} />
    <HkZoomControls zoom={150} />
    <HkZoomControls zoom={175} step={25} minZoom={50} maxZoom={200} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls { zoom: 150, show_percentage: false }
        ZoomControls { zoom: 150 }
        ZoomControls { zoom: 175, step: 25, min_zoom: 50, max_zoom: 200 }
    }
}
```

## Rapporter un changement, et `class`

`on_zoom_change` est `Option<EventHandler<u32>>` en Rust et `onZoomChange` en Vue, et il se déclenche **après** l'écriture de la valeur interne, avec le nouveau niveau borné. Il est appelé par les trois gestionnaires — c'est ce qui permet à un hôte de refléter le niveau dans son propre modèle. Le composant garde tout de même sa propre copie — le prop est une semence, pas une valeur contrôlée — si bien qu'un hôte qui réécrit dans `zoom` doit s'attendre à ce que le signal interne l'emporte jusqu'au remontage du composant.

Une scission de localisation : l'infobulle du bouton de réinitialisation lit la clé de catalogue `hikari::zoomControls.reset` en Vue et suit la langue de la page ; Rust écrit le littéral `title="Reset to 100%"`. `class` s'ajoute à la liste des classes du conteneur après `hk-zoom-controls` (la moitié Vue laisse tomber une chaîne vide au lieu de l'ajouter, la moitié Rust l'ajoute avec son espace de queue, et aucune des deux différences ne se voit). Il n'y a pas de prop `style`.

```hikari tsx
import { HkZoomControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkZoomControls
      zoom={100}
      class="host-zoom-cluster"
      step={10}
      minZoom={50}
      maxZoom={150}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls {
            zoom: 100,
            class: "host-zoom-cluster".to_string(),
            step: 10,
            min_zoom: 50,
            max_zoom: 150,
        }
    }
}
```

## Notes sources : ce qu'une migration ne doit pas hériter

- **Un prop-semence sans chemin de réécriture.** `zoom` sème le signal interne une fois ; rien ne resynchronise quand le prop change. Un hôte qui possède une caméra ne peut pas faire suivre ce composant — c'est la raison structurelle pour laquelle le remplaçant fut écrit sans état.
- **La réinitialisation ignore les bornes.** Le gestionnaire de réinitialisation écrit `100` sans condition, même quand `min_zoom > 100` ou `max_zoom < 100`, donc la réinitialisation peut atterrir hors de la plage que les deux boutons de pas font respecter.
- **`show_slider` ne fait rien**, comme décrit plus haut.

Rien de tout cela n'est un bug à contourner dans du nouveau code ; ce sont les raisons de préférer [ZoomToolbar](./zoom-toolbar.md).

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `zoom` | `Number` | `100` | — |
| `minZoom` | `Number` | `25` | — |
| `maxZoom` | `Number` | `400` | — |
| `step` | `Number` | `25` | — |
| `showPercentage` | `Boolean` | `true` | — |
| `showSlider` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |
| `onZoomChange` | `Function as PropType<(zoom: number) => void>` | `undefined` | — |

### Rust

**Propriétés** — `ZoomControls`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `zoom` | `u32` | `100` | — |
| `min_zoom` | `u32` | `25` | — |
| `max_zoom` | `u32` | `400` | — |
| `step` | `u32` | `25` | — |
| `show_percentage` | `bool` | `true` | — |
| `show_slider` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `on_zoom_change` | `Option<EventHandler<u32>>` | `None` | — |

<!-- api:end -->

## Accessibilité

- Les trois boutons sont des éléments button natifs. Les boutons de dézoom et de zoom n'ont **pas de nom accessible** — ils ne contiennent qu'une icône, et le seul texte du bouton de réinitialisation est son `title="Reset to 100%"` (la clé de catalogue en Vue, le littéral en Rust), que le navigateur utilise comme nom de repli. Un utilisateur de lecteur d'écran entend « bouton, bouton, Reset to 100% » ; placez donc un `aria-label` sur l'enveloppe de l'amas, ou enveloppez chaque bouton dans votre propre contrôle étiqueté.
- Les icônes sont des signes de 18px — un moins, un zoom plus et une loupe ; Rust porte le jeu MDI du crate, Vue lucide. Ils ne sont pas marqués `aria-hidden`, donc un lecteur d'écran peut s'arrêter sur le SVG en ligne ; le jeu d'icônes n'ajoute aucun texte de titre.
- La lecture change en silence. Il n'y a ni `role="status"` ni région live : un utilisateur clavier qui presse deux fois le zoom n'entend rien — le nouveau niveau n'est que visible.
- `disabled` est natif, donc une borne sort le bouton de l'ordre de tabulation au lieu de le griser sur place.

## Composants liés

- [ZoomToolbar](./zoom-toolbar.md) — le reflet sans état de l'amas canonique Vue ; le remplacement de ce composant sur les nouvelles surfaces.
