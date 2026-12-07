---
title: Contrôles de zoom (anciens)
icon: maximize-2
component:
  layer: layer3
  group: media-viewer
  order: 190
  rust: ZoomControls
---

# ZoomControls (legacy) Contrôles de zoom

`ZoomControls` est l'ancien groupe de zoom de la crate Rust : un bouton de réduction, une lecture de pourcentage facultative, un bouton d'agrandissement et un bouton de réinitialisation, disposés sur une rangée en ligne. Contrairement à l'actuelle [ZoomToolbar](./zoom-toolbar.md), il détient le niveau de zoom **lui-même**, dans un signal amorcé depuis le prop `zoom`.

Cette page documente une **surface de migration héritée**. `ZoomControls` s'est installé dans la crate Rust avant l'existence des pages de composants et il n'a **aucun jumeau Vue** — `packages/vue/src` ne fournit aucun `HkZoomControls`, donc rien dans le barillet Vue n'en exporte un. Le composant est documenté pour qu'un hôte Rust puisse continuer à s'en servir et pour qu'un remplacement paraisse délibéré ; les nouvelles surfaces devraient recourir à [ZoomToolbar](./zoom-toolbar.md), qui est un miroir un pour un du composant Vue canonique et utilise la famille de jetons et les noms de classes actuels.

- Les deux ne sont **pas** le même composant sous une autre peau. `ZoomToolbar` est sans état : chaque intention est un événement et c'est l'hôte qui possède la caméra. `ZoomControls` est à état : il mute son propre `use_signal`, borne lui-même le résultat et rapporte le nouveau niveau par `on_zoom_change`. Monter `ZoomControls` et une visionneuse qui possède aussi une caméra vous donne deux sources de vérité en concurrence.
- Les familles de jetons diffèrent aussi. La feuille de ce composant est écrite en `--hi-*` (`--hi-color-bg-elevated`, `--hi-text-secondary`, `--hi-surface`), tandis que la barre d'outils mire la famille `--color-*` / `--space-*` de la feuille Vue. Un hôte qui ne thème qu'une seule famille en obtient une non stylée.
- Une surface de déplacement et de zoom qui livre sa propre caméra est [ImagePreview](./image-preview.md) ou [NodeCanvas](./node-canvas.md).

## Importation

```rust
use hikari_components::*;          // ZoomControls
use hikari_components::prelude::*; // ZoomControlsProps, rsx!, VNode
```

`ZoomControls` est une fonction ordinaire, `ZoomControls(ZoomControlsProps { … })` ; dans `rsx!`, la forme élément est `ZoomControls { … }` et chaque prop peut être omise.

## Le niveau, le pas et les bornes

`zoom` est un **pourcentage entier** (`100` est le niveau au repos, et la valeur par défaut). `step` (`25`) est ajouté à l'agrandissement et soustrait à la réduction, et le résultat est borné : l'agrandissement prend `min(max_zoom)` et la réduction prend `saturating_sub(step)` suivi de `max(min_zoom)`, si bien que les deux sens sont sûrs vis-à-vis du dépassement. `min_zoom` vaut `25` et `max_zoom` `400` par défaut.

L'état désactivé des boutons se dérive de la **valeur courante du signal**, pas du prop : `can_zoom_in` vaut `zoom.get() < max_zoom` et `can_zoom_out` `zoom.get() > min_zoom`. Le bouton de réinitialisation n'est jamais désactivé — il est toujours rendu, et sa pression écrit `100` quelles que soient les bornes, si bien qu'un hôte qui pose `min_zoom` au-dessus de `100` obtient une réinitialisation qui atterrit sous son propre plancher.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        ZoomControls {}
        ZoomControls { zoom: 400, max_zoom: 400 }
        ZoomControls { zoom: 25, min_zoom: 25 }
    }
}
```

Le premier groupe est à 100 % avec les deux boutons de pas actifs. Le second est épinglé au plafond `max_zoom`, donc son bouton d'agrandissement se rend désactivé. Le troisième est au plancher et désactive la réduction. L'état désactivé est à la fois un attribut `disabled` et la classe `hk-zoom-controls-button-disabled`.

## La lecture et le drapeau de curseur

`show_percentage` (`true`) rend `div.hk-zoom-controls-percentage` avec la valeur courante comme entier nu et un `%`. Il est en chiffres tabulaires, centré et doté d'une largeur minimale de 50 px pour que le groupe ne tremble pas quand les chiffres changent.

`show_slider` est **déclaré mais non rendu**. La feuille porte une règle `.hk-zoom-controls-slider` et `ZoomControlsProps` expose le drapeau, mais la fonction de rendu n'émet aucun élément de curseur du tout, si bien que le poser à `true` ne change rien dans le DOM. Traitez-le comme un poids mort : un hôte qui veut un curseur en dessine un à côté du groupe.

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

`on_zoom_change` est `Option<EventHandler<u32>>` et se déclenche **après** l'écriture du signal, avec la nouvelle valeur bornée. Il est appelé depuis les trois gestionnaires, ce qui permet à un hôte de mirer le niveau dans son propre modèle. Le composant garde quand même sa propre copie — le prop est un amorçage, pas une valeur contrôlée — donc un hôte qui réécrit dans `zoom` devrait s'attendre à ce que le signal interne l'emporte jusqu'au remontage du composant.

`class` est ajoutée à la liste de classes du conteneur après `hk-zoom-controls`. Il n'y a pas de prop `style`.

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

## Notes sur la source : ce qu'une migration ne doit pas hériter

- **Un prop d'amorçage sans chemin de réécriture.** `zoom` amorce `use_signal` une fois ; rien ne le resynchronise quand le prop change. Un hôte qui possède une caméra ne peut pas faire suivre ce composant — c'est la raison structurelle pour laquelle le remplacement a été écrit sans état.
- **La réinitialisation ignore les bornes.** `handle_reset` écrit `100` sans condition, même quand `min_zoom > 100` ou `max_zoom < 100`, donc la réinitialisation peut atterrir hors de l'intervalle que les deux boutons de pas imposent.
- **`show_slider` ne fait rien**, comme décrit plus haut.

Aucun de ces points n'est un défaut à contourner dans du nouveau code ; ce sont les raisons de préférer [ZoomToolbar](./zoom-toolbar.md).

<!-- api:start -->
## API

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

- Les trois boutons sont des éléments bouton natifs. Les boutons de réduction et d'agrandissement n'ont **aucun nom accessible** — ils ne contiennent qu'une icône, et le seul texte du bouton de réinitialisation est son `title="Reset to 100%"`, qu'un navigateur utilise comme nom de repli. Un utilisateur de lecteur d'écran entend « button, button, Reset to 100% », donc posez un `aria-label` sur l'enveloppe du groupe, ou enveloppez chaque bouton dans votre propre contrôle libellé.
- Les icônes sont des `Icon { icon: MdiIcon::Minus | MagnifyPlus | Magnify }` à 18 px. Elles ne sont pas marquées `aria-hidden`, donc un lecteur d'écran peut s'arrêter sur le SVG en ligne ; le jeu d'icônes n'ajoute aucun texte de titre propre.
- La lecture change en silence. Il n'y a ni `role="status"` ni région live, donc un utilisateur au clavier qui presse deux fois l'agrandissement n'entend rien — le nouveau niveau n'est que visible.
- `disabled` est natif, donc une limite retire le bouton de l'ordre de tabulation plutôt que de le griser sur place.

## Composants associés

- [ZoomToolbar](./zoom-toolbar.md) — le miroir sans état du groupe Vue canonique ; le remplacement de ce composant sur les nouvelles surfaces.
