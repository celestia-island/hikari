---
title: DraggableGrid Grille déplaçable
icon: grid-3x2
component:
  layer: layer2
  group: tables-lists
  order: 90
  vue: HkDraggableGrid
  rust: DraggableGrid
---

# DraggableGrid Grille déplaçable

`HkDraggableGrid` est une grille réordonnable : des rangées de cellules, chaque cellule étant une poignée plus un corps, où une pression puis un déplacement dépose une cellule dans un emplacement de cellule réel, dans le slot d'ajout d'une rangée, ou dans une rangée fantôme au-delà de la dernière. Comme son frère de liste, il possède le geste et le balisage, et l'hôte possède le tableau — `reorder(from, to)` rapporte des adresses, jamais une grille mutée.

- Recourez-y quand les objets reposent dans une mosaïque que l'utilisateur peut réagencer — les tuiles d'un tableau de bord, les cadres d'une galerie, un plateau épinglé. Pour une seule colonne, la liste est [DraggableList](./draggable-list.md) ; pour une grille qui n'est jamais réordonnée, [Masonry](./masonry.md) ou [Table](./table.md).
- Les rangées sont irrégulières : `rows` est un `GridItem[][]` et chaque rangée peut porter un compte différent. Une cellule est `{ key, … }`, et `key` est l'identité de la cellule à la fois dans le patch et dans la charge de glisser.
- **Le slot d'ajout fait partie du contrat.** Un dépôt peut atterrir un cran après la dernière cellule d'une rangée (la rangée ajoute) ou dans une rangée fantôme après la dernière rangée réelle (une nouvelle rangée apparaît là où l'hôte choisit de la mettre).

## Importation

```tsx
import { HkDraggableGrid, type GridItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DraggableGrid, DraggableGridItem, DraggableGridAddress, DraggableGridDrag, DraggableGridDrop
use hikari_components::prelude::*; // DraggableGridProps, rsx!, VNode
```

La forme Rust est `DraggableGrid(DraggableGridProps { … })`, nourrie par `DraggableGridItem::new(key, content)` bâtis en `Vec<Vec<…>>`. Dans `rsx!`, seuls les deux props de glisser sont des drapeaux facultatifs — `rows`, `locked_keys` et `class` peuvent aussi être omis.

## Cellules, adresses et l'espace de dépôt

Une adresse est `{ row, col }`. Une **cellule réelle** est `col < row_len` ; le **slot d'ajout** d'une rangée est `col == row_len` ; la **rangée fantôme** est `row == len(rows) && col == 0`. Les deux premiers sont ce qu'un pointeur peut produire, le troisième n'apparaît qu'après qu'une rangée pleine a redirigé le placeholder — une rangée à capacité (`MAX_COLS = 3`) qui ne contient pas la source pousse le placeholder au premier slot de la rangée suivante.

Marqueurs : la cellule source passe à `data-dragging="true"` pendant que la racine porte `data-dragging=""` ; la cellule placeholder dessine son bord gauche (`data-placeholder="before"`), la rangée au-delà de laquelle elle atterrit dessine son bord droit (`data-placeholder-row="after"`), et la fantôme se rend comme `.hk-draggable-grid-row-phantom` avec une seule cellule cible. Chaque rangée porte `data-cols` et la propriété personnalisée `--hk-grid-cols` (au moins 1, pour qu'une rangée vide reste lisible).

```hikari tsx
import { HkDraggableGrid, type GridItem } from "@celestia-island/hikari";
import type { GridCellAddress } from "@celestia-island/hikari/components/HkDraggableGrid";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const rows = ref<GridItem[][]>([
  [{ key: "a", title: "CPU" }, { key: "b", title: "Memory" }, { key: "c", title: "Disk" }],
  [{ key: "d", title: "Latency" }, { key: "e", title: "Errors", locked: true }],
]);

function move(from: GridCellAddress, to: GridCellAddress) {
  const next = rows.value.map((cells) => cells.slice());
  const [moved] = next[from.row].splice(from.col, 1);
  while (next.length <= to.row) next.push([]);
  next[to.row].splice(Math.min(to.col, next[to.row].length), 0, moved);
  rows.value = next.filter((cells, index) => cells.length > 0 || index < 2);
}

export default () => (
  <div style={frame}>
    <HkDraggableGrid
      rows={rows.value}
      lockedKeys={["e"]}
      onReorder={(from: GridCellAddress, to: GridCellAddress) => { move(from, to); }}
    >
      {{
        cell: ({ item }: { item: GridItem }) => <span>{String(item.title)}</span>,
      }}
    </HkDraggableGrid>
  </div>
);
```

```hikari rust
fn cell(key: &str, title: &str) -> DraggableGridItem {
    DraggableGridItem::new(key, rsx! { span { "{title}" } })
}

rsx! {
    div { style: "width:360px",
        DraggableGrid {
            rows: vec![
                vec![cell("a", "CPU"), cell("b", "Memory"), cell("c", "Disk")],
                vec![cell("d", "Latency"), cell("e", "Errors")],
            ],
            locked_keys: vec!["e".to_string()],
        }
    }
}
```

**Le glisser ne peut pas s'exécuter dans une capture.** Déplacez une cellule TSX à la souris : le placeholder suit le pointeur, le slot d'ajout en fin de rangée est atteignable, et le dépôt atteint `reorder`. La carte Rust rend la même grille posée ; ce sont ses props qui décrivent une image en pleine glisser (section suivante), et rien dans `rsx!` ne démarre un geste.

## La forme Rust : des adresses depuis les clés, l'état depuis les props

Le glisser du miroir, c'est `dragging_key` (une clé de cellule, résolue à sa première adresse en ordre ligne-majeur) plus `placeholder` (un `DraggableGridAddress`). Laisser `placeholder` absent garde l'adresse source, ce qui est la valeur de Vue au moment de la pression. `on_drag_start` se déclenche sur la pression d'une cellule et rapporte `DraggableGridDrag { from, key }` ; `on_drag_over` rapporte la cellule qu'a atteinte le pointeur ; `on_drop` rapporte `DraggableGridDrop { from, to }` — le même couple que `reorder` émet en Vue — et `on_drag_end` ferme le geste.

Tout ce que Vue mesure est arithmétique ici : `draggable_grid_row_for` parcourt les milieux de rangée, `draggable_grid_col_for` parcourt les milieux de cellule d'une rangée et retombe sur le slot d'ajout (`cell_mids.len()`), `draggable_grid_full_row_redirect` porte la règle de capacité, et `draggable_grid_address_in_bounds` filtre un placeholder fourni par l'hôte avant qu'il ne puisse devenir une cible de dépôt. Le fantôme, la capture de pointeur, la division de zoom et l'ordonnancement des images sont à l'hôte — le miroir rend les règles de feuille de `div.hk-draggable-grid-ghost` mais pas le nœud.

```hikari tsx
import { HkDraggableGrid, type GridItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const rows: GridItem[][] = [
  [{ key: "a", title: "CPU" }, { key: "b", title: "Memory" }, { key: "c", title: "Disk" }],
  [{ key: "d", title: "Latency" }],
];

export default () => (
  <div style={frame}>
    <HkDraggableGrid rows={rows}>
      {{ cell: ({ item }: { item: GridItem }) => <span>{String(item.title)}</span> }}
    </HkDraggableGrid>
  </div>
);
```

```hikari rust
fn cell(key: &str, title: &str) -> DraggableGridItem {
    DraggableGridItem::new(key, rsx! { span { "{title}" } })
}

rsx! {
    div { style: "width:360px",
        div { style: "display:grid;gap:16px",
            DraggableGrid {
                rows: vec![
                    vec![cell("a", "CPU"), cell("b", "Memory"), cell("c", "Disk")],
                    vec![cell("d", "Latency")],
                ],
            }
            DraggableGrid {
                rows: vec![
                    vec![cell("a", "CPU"), cell("b", "Memory"), cell("c", "Disk")],
                    vec![cell("d", "Latency")],
                ],
                dragging_key: Some("a".to_string()),
                placeholder: Some(DraggableGridAddress::new(2, 0)),
            }
        }
    }
}
```

La seconde grille Rust est la rangée fantôme dans son état ouvert : le placeholder repose à `(2, 0)` — au-delà des deux rangées réelles — donc `.hk-draggable-grid-row-phantom` se rend sous la grille. Aucun prop TSX ne peut demander cette image ; la carte TSX ne l'atteint qu'en glissant au-delà de la dernière rangée.

## Remplissage, le slot d'ajout et les aides de géométrie

Les rangées se remplissent par leur compte de cellules : une rangée de trois, de deux, de une — la forme irrégulière est à bâtir par vous, et le `--hk-grid-cols` de la feuille garde chaque rangée honnête dans son étirement. Le slot d'ajout est une cible de dépôt légale mais **pas une cellule**, donc un hôte qui aplatit la grille pour une API linéaire devrait utiliser `draggable_grid_linear_index` (qui renvoie `None` pour un slot) et `draggable_grid_address_at` (son inverse sur les mêmes rangées irrégulières) plutôt que deviner un pas.

```hikari tsx
import { HkDraggableGrid, type GridItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "320px" };
const rows: GridItem[][] = [
  [{ key: "a", title: "A" }],
  [{ key: "b", title: "B", locked: true }, { key: "c", title: "C" }, { key: "d", title: "D" }],
  [],
  [{ key: "e", title: "E" }],
];

export default () => (
  <div style={frame}>
    <HkDraggableGrid rows={rows}>
      {{ cell: ({ item }: { item: GridItem }) => <span>{String(item.title)}</span> }}
    </HkDraggableGrid>
  </div>
);
```

```hikari rust
fn cell(key: &str, title: &str) -> DraggableGridItem {
    DraggableGridItem::new(key, rsx! { span { "{title}" } })
}

rsx! {
    div { style: "width:320px",
        DraggableGrid {
            rows: vec![
                vec![cell("a", "A")],
                vec![cell("b", "B"), cell("c", "C"), cell("d", "D")],
                vec![],
                vec![cell("e", "E")],
            ],
            locked_keys: vec!["b".to_string()],
        }
    }
}
```

Une rangée vide réclame encore une colonne (`draggable_grid_col_count`) pour que son marqueur d'insertion et son `flex-basis` gardent la rangée lisible ; une rangée vide ne possède pas non plus d'index linéaire, donc `draggable_grid_address_at(&[[], [a]], 0)` vaut `(1, 0)`. Le slot `handle` remplace la poignée sur chaque cellule, et `class` est ajoutée à la racine. Il n'y a ici aucun choix d'axe — une grille en a deux.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `rows` | `Array as PropType<GridItem[][]>` | — | ✓ |
| `lockedKeys` | `Array as PropType<string[]>` | `() => []` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `reorder` | `GridCellAddress, GridCellAddress` |

### Rust

**Propriétés** — `DraggableGrid`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `rows` | `Vec<Vec<DraggableGridItem>>` | `[]` | The rows of cells, in render order (Vue: `rows`, required). |
| `locked_keys` | `Vec<String>` | `[]` | Cell keys that may not start a drag (Vue: `lockedKeys`). |
| `dragging_key` | `Option<String>` | `None` | CONTROLLED: the key of the cell being dragged (Vue: `drag.from`). |
| `placeholder` | `Option<DraggableGridAddress>` | `None` | CONTROLLED: the placeholder slot (Vue: `drag.placeholder`). |
| `handle` | `Option<Element>` | `None` | Custom grip glyph (Vue: the `handle` slot, one glyph for every row). |
| `class` | `String` | `""` | Extra class appended to the root (Vue merges the fallthrough class). |
| `on_drag_start` | `Option<EventHandler<DraggableGridDrag>>` | `None` | Fires when a press starts a drag candidate (Vue: `onPointerDown`). |
| `on_drag_over` | `Option<EventHandler<DraggableGridAddress>>` | `None` | Fires with the cell the pointer entered (Vue: the recomputed placeholder). |
| `on_drop` | `Option<EventHandler<DraggableGridDrop>>` | `None` | Fires with Vue's `reorder(from, to)` payload when the drop is real. |
| `on_drag_end` | `Option<EventHandler<DraggableGridDrag>>` | `None` | Fires when a drag is released (Vue: `drag.value = null`). |

<!-- api:end -->

## Accessibilité

- La grille est une **mise en page purement visuelle** : aucun `role`, aucun `aria-label`, et les cellules sont de simples `div` avec un dessin comme poignée. Les lecteurs d'écran voient le contenu des cellules dans l'ordre du DOM et rien d'autre, donc si l'ordre des cellules porte du sens, mirez-le dans votre propre balisage (une liste imbriquée, ou des contrôles libellés) au lieu de compter sur ce composant.
- La poignée est une décoration sans rôle ni tabindex, et le geste de réordonnancement n'est qu'au pointeur. Fournissez un chemin clavier dans le contenu de vos cellules — des boutons haut / gauche / droite / bas, un menu « move », ou un ordre-par-sélection — quand le réordonnancement est une exigence plutôt qu'une commodité.
- Les cellules verrouillées (`lockedKeys`) ne sont marquées que par `data-locked` et une poignée cachée ; l'état n'atteint pas les technologies d'assistance. Dites-le dans le contenu propre à la cellule, ou désactivez aussi ses contrôles clavier de déplacement.
- Le glisser ne produit aucune annonce — l'atténuation, les bords et la fantôme sont visuels. Annoncez le dépôt dans une région live si le réordonnancement fait partie d'une tâche, et gardez le focus sur un contrôle dans la cellule déplacée.
- Fixer la capacité de rangée à trois est une convention de mise en page, pas une convention sémantique : une rangée qui contient plus de cellules que `MAX_COLS` ne peut simplement pas être laissée pour un ajout en rangée suivante, et la redirection fantôme ne se déclenche jamais pour elle.

## Composants associés

- [DraggableList](./draggable-list.md) — le frère à une colonne, avec un marqueur verrouillé que la liste transforme en voie de poignée repliée.
- [Masonry](./masonry.md) — une mosaïque statique, quand les tuiles ne bougent jamais.
- [Table](./table.md) — le conteneur de rangées pour des données tabulaires.
- [FilterBar](./filter-bar.md) — la bande au-dessus d'un plateau ou d'un registre.
