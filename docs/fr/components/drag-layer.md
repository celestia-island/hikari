---
title: Couche de glisser
icon: move
component:
  layer: layer2
  group: tables-lists
  order: 210
  vue: HkDragLayer
  rust: DragLayer
---

# DragLayer

`HkDragLayer` en Vue et `DragLayer` en Rust sont le même composant des deux côtés de la frontière de crate : une surcouche fixe qui couvre toute la fenêtre et ne peint que pendant un glisser — une carte d'aperçu flottante centrée sur le pointeur, plus une indication « Drop here » centrée et facultative. La surface de props est la même surface de cinq champs dans les deux moitiés (`dragItem` / `drag_item`, `position`, `isDragging` / `is_dragging`, `showDropZones` / `show_drop_zones`, `class`), et aucune moitié ne possède le geste : l'hôte calcule les coordonnées et le drapeau et les passe, la couche les peint.

- Une liste réordonnançable qui dessine sur place son propre retour de glisser est un [HkDraggableList](./draggable-list.md) — il possède la pression, le seuil, le fantôme et le marqueur d'insertion, si bien que rien n'a besoin d'une carte flottante.
- Une grille dont le dépôt atterrit dans un vrai emplacement de cellule ou dans une ligne d'ajout est un [HkDraggableGrid](./draggable-grid.md) ; son contrat de marqueur remplace les coordonnées que cette couche demande.
- Quand ce qu'il vous faut est un placement plutôt qu'un visuel de glisser, un [HkFloatingLayer](./floating-layer.md) est la bande transparente au pointeur et fixée à la fenêtre — la même idée de superposition, sans carte d'aperçu ni drapeau de glisser.

## Importation

```tsx
import { HkDragLayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DragLayer, DragItem
use hikari_components::prelude::*; // DragLayerProps, rsx!, VNode
```

La forme Rust est une fonction ordinaire, `DragLayer(DragLayerProps { … })`, et chaque champ a un défaut, donc dans `rsx!` chaque prop peut être omise. La forme Vue prend les mêmes champs avec la graphie de Vue : `dragItem`, `isDragging` et `showDropZones` sont la forme camel de `drag_item`, `is_dragging` et `show_drop_zones`, et les champs propres à l'élément sont `id`, `label` et `itemType` en regard de `id`, `label` et `item_type` côté Rust.

## La carte d'aperçu et la position

Avec le drapeau actif et un élément fourni, l'élément devient une seule carte : `label` sur la première ligne et `itemType` en dessous, tous deux en texte simple à 14 px et 12 px. La carte est placée par la paire `position`, écrite dans le nœud comme `left: {x}px; top: {y}px` avec un `translate(-50%, -50%)` qui lui est propre, si bien que la paire est le point de pointeur auquel la carte est suspendue, et non son coin supérieur gauche. Les deux moitiés écrivent les coordonnées verbatim — la couche ne lit jamais le pointeur, ne mesure jamais une ligne et ne convertit rien, donc un hôte qui calcule des pixels de fenêtre passe des pixels de fenêtre.

`id` est un champ de gestion interne de l'hôte ; il est porté dans l'élément et jamais peint. La carte porte en revanche une animation d'entrée en fondu et échelle (150 ms), que la capture ci-dessous ne peut pas montrer et qu'un geste vivant paie une fois par début de glisser.

```hikari tsx
import { HkDragLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const spot: [number, number] = [420, 180];
const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "360px" };

export default () => (
  <div style={frame}>
    <HkDragLayer
      dragItem={{ id: "task-42", label: "Refactor the billing adapter", itemType: "Task" }}
      position={spot}
      isDragging
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:360px",
        DragLayer {
            drag_item: Some(DragItem {
                id: "task-42".to_string(),
                label: "Refactor the billing adapter".to_string(),
                item_type: "Task".to_string(),
            }),
            position: (420, 180),
            is_dragging: true,
        }
    }
}
```

La carte est une image fixe : la capture monte la couche avec le drapeau déjà actif, donc les coordonnées sont figées et rien ne suit un pointeur.

## L'indication de dépôt

`showDropZones` ajoute un second bloc dans la même surcouche : un conteneur de zone en pleine insertion tenant une boîte « Drop here » en pointillés, centrée par son propre style en ligne, avec la bordure en pointillés de la couleur primaire, une légère teinte et une règle de survol. Cette boîte est une **indication de présence, pas une cible de dépôt** — la racine de la surcouche est en `pointer-events: none`, donc la boîte est inerte au pointeur et la règle `:hover` de la feuille ne peut jamais se déclencher. Un hôte qui a besoin de vraies cibles de dépôt les implémente et les câble hors de cette couche.

Le texte de l'indication est la seule chaîne qui n'est pas un prop, et les deux moitiés le remplissent différemment : Vue lit la clé de catalogue `hikari::dragLayer.dropHere`, donc l'indication suit la locale de la page ; Rust écrit le littéral `"Drop here"`. Passez une phrase traduite par votre propre copie si le côté Rust doit correspondre, ou laissez l'indication éteinte et annoncez vous-même la cible valide.

```hikari tsx
import { HkDragLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const spot: [number, number] = [800, 240];
const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "360px" };

export default () => (
  <div style={frame}>
    <HkDragLayer
      dragItem={{ id: "asset-7", label: "hero-banner.webp", itemType: "Asset" }}
      position={spot}
      isDragging
      showDropZones
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:360px",
        DragLayer {
            drag_item: Some(DragItem {
                id: "asset-7".to_string(),
                label: "hero-banner.webp".to_string(),
                item_type: "Asset".to_string(),
            }),
            position: (800, 240),
            is_dragging: true,
            show_drop_zones: true,
        }
    }
}
```

## Le commutateur et l'accroche de classe

Tout le composant est un conditionnel, deux fois : `isDragging` commande la surcouche, et `dragItem` / `showDropZones` commandent les deux blocs qu'elle contient. Une page peut donc monter la couche sans condition et ne rien payer tant qu'aucun glisser n'est en cours — Vue retourne `null`, Rust retourne `VNode::empty()`, et ni l'un ni l'autre n'émet d'enveloppe. `class` est ajoutée à la liste de classes de la racine fixe (`hk-drag-layer`) et c'est l'accroche d'hôte : la moitié Vue laisse tomber une chaîne vide au lieu de l'ajouter, la moitié Rust ajoute l'espace de queue avec elle, et aucune des deux différences n'est visible.

```hikari tsx
import { HkDragLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const spot: [number, number] = [420, 560];
const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "360px" };
const note: CSSProperties = { fontSize: "12px", opacity: 0.7 };

export default () => (
  <div style={column}>
    <p style={note}>Idle: this instance paints nothing at all.</p>
    <HkDragLayer position={spot} />
    <p style={note}>Live: the same instance with the flag on.</p>
    <HkDragLayer
      class="host-drag-layer"
      dragItem={{ id: "row-9", label: "Quarterly report", itemType: "Document" }}
      position={spot}
      isDragging
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:360px",
        p { style: "font-size:12px;opacity:0.7", "Idle: this instance paints nothing at all." }
        DragLayer { position: (420, 560) }
        p { style: "font-size:12px;opacity:0.7", "Live: the same instance with the flag on." }
        DragLayer {
            class: "host-drag-layer".to_string(),
            drag_item: Some(DragItem {
                id: "row-9".to_string(),
                label: "Quarterly report".to_string(),
                item_type: "Document".to_string(),
            }),
            position: (420, 560),
            is_dragging: true,
        }
    }
}
```

## Aperçu détaché contre retour dans la surface

La paire qui a remplacé la plupart des sites d'appel de ce composant dessine son retour **à l'intérieur** de la surface source : une ligne atténuée, un bord d'insertion, une ligne fantôme, pilotés par les attributs `data-dragging` et `data-placeholder` sur les lignes elles-mêmes. Ces composants mesurent des milieux plutôt que des pixels, donc un hôte leur remet un index et non une paire de coordonnées.

Ce que la paire plus récente ne donne pas à une page, c'est un aperçu détaché de la liste. Si une page en a vraiment besoin, c'est la forme livrée pour cela — et la carte est délibérément mince : deux lignes de texte et aucune interactivité, parce que tout l'intéressant du geste reste chez l'hôte. Une surcouche bâtie par l'hôte qui opte pour la classe de fantôme mirée (`hk-draggable-list-ghost` ou `hk-draggable-grid-ghost`) se peint avec les mêmes règles de feuille que le moteur d'exécution Vue, et c'est l'autre réponse prise en charge.

```hikari tsx
import { HkDragLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const spot: [number, number] = [820, 560];
const column: CSSProperties = { display: "grid", gap: "6px", maxWidth: "360px" };
const row: CSSProperties = {
  padding: "8px 12px",
  border: "1px solid #d4d4d8",
  borderRadius: "6px",
};
const lifted: CSSProperties = { ...row, opacity: 0.4 };

export default () => (
  <div style={column}>
    <div style={lifted}>Billing adapter</div>
    <div style={row}>Session store</div>
    <div style={row}>Retry policy</div>
    <HkDragLayer
      dragItem={{ id: "row-billing", label: "Billing adapter", itemType: "Row" }}
      position={spot}
      isDragging
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:6px;max-width:360px",
        div { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:6px;opacity:0.4", "Billing adapter" }
        div { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:6px", "Session store" }
        div { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:6px", "Retry policy" }
        DragLayer {
            drag_item: Some(DragItem {
                id: "row-billing".to_string(),
                label: "Billing adapter".to_string(),
                item_type: "Row".to_string(),
            }),
            position: (820, 560),
            is_dragging: true,
        }
    }
}
```

## Accessibilité

- La surcouche n'annonce rien. C'est une couche fixe de `div` ordinaires et de texte, sans rôles, sans région live et sans focus, donc un utilisateur de lecteur d'écran n'apprend rien quand le glisser commence ni quand il finit.
- L'indication est du texte décoratif dans une couche `pointer-events: none` : pas un bouton, non focalisable, et non annoncée comme cible. Ne comptez jamais sur elle pour communiquer qu'un dépôt est valide.
- Aucune des deux moitiés n'est atteignable au clavier, et les deux lignes de la carte ne sont lues que si un utilisateur navigue dans la couche, ce qu'il ne peut normalement pas faire.
- Parce que l'hôte possède le geste, l'hôte possède aussi le chemin accessible : annoncez le début du glisser et le résultat du dépôt dans votre propre région live, et fournissez une alternative clavier (des boutons de déplacement, un menu de réordonnancement) partout où l'ordre compte.
- La même limite s'applique à la paire dans la surface — ses poignées sont de la décoration et son réordonnancement est réservé au pointeur — donc y migrer resserre la surface mais ne vous donne pas, à soi seul, de chemin clavier.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `dragItem` | <code>Object as PropType&lt;HkDragItem &#124; null&gt;</code> | `null` | — |
| `position` | `Array as unknown as PropType<[number, number]>` | `() => [0, 0]` | — |
| `isDragging` | `Boolean` | `false` | — |
| `showDropZones` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |

### Rust

**Propriétés** — `DragLayer`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `drag_item` | `Option<DragItem>` | `None` | — |
| `position` | `(i32, i32)` | `(0, 0)` | — |
| `is_dragging` | `bool` | `false` | — |
| `show_drop_zones` | `bool` | `false` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Composants associés

- [HkDraggableList](./draggable-list.md) — la liste réordonnançable actuelle, avec le retour de glisser dans la surface.
- [HkDraggableGrid](./draggable-grid.md) — la grille réordonnançable actuelle, avec un emplacement d'ajout et une ligne fantôme.
- [HkFloatingLayer](./floating-layer.md) — du chrome fixé à la fenêtre et transparent au pointeur, sans carte d'aperçu.
- [HkDragDropTree](./drag-drop-tree.md) — la surface de réordonnancement d'arborescence Rust, qui porte de vraies cibles de dépôt.
