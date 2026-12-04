---
title: Cell Cellule
icon: grid-2x2
component:
  layer: layer2
  group: tables-lists
  order: 160
  rust: Cell
---

# Cell Cellule

`Cell` est une surface de migration héritée : la cellule de tableau unique de la crate Rust. Elle émet un `<td>` dont la liste de classes se lit sur le `ColumnDef` que l'hôte passe (`hk-cell` plus l'alignement de la colonne), y appose les index de ligne et de colonne comme attributs `data-*`, et soit imprime sa `value`, soit la remet à un moteur de rendu que l'hôte fournit. Elle ne dessine ni en-tête de colonne, ni ligne, ni tableau, ni `thead` — c'est l'hôte qui assemble.

Le nouveau code ne devrait pas bâtir de corps à partir de `Cell`. La surface Vue livre `HkTable`, qui possède tout le tableau : il prend un tableau `columns` et un tableau `rows`, rend lui-même le `<thead>` / `<tbody>` / `<caption>`, et ajoute le dimensionnement, les rayures, le survol, le tri, la sélection, les actions de ligne et la copie qu'une page bâtie avec des cellules libres doit réinventer.

- Recourez-y seulement pendant la migration d'une page Rust qui rend déjà cette forme. Sur une nouvelle surface, utilisez `HkTable` — là, une cellule est une valeur dans un objet ligne, pas un composant.
- `HkTable` donne aussi à chaque cellule d'en-tête `scope="col"` et permet de marquer une colonne triable ; `Cell` livre un drapeau `sortable` sur sa colonne, mais la cellule elle-même ne dessine jamais d'affordance de tri (`Sort` est la barre séparée qui le fait — voir [Sort](./sort.md)).
- Une colonne de cases à cocher de tête, plutôt que des cellules de données, est [Selection](./selection.md) ou [RowSelection](./row-selection.md) ; les lignes au-dessus des cellules sont [ListRow](./list-row.md).

## Importation

```rust
use hikari_components::*;          // Cell, create_cell_renderer, ColumnDef, ColumnAlign, CellRenderer
use hikari_components::prelude::*; // CellProps, ColumnProps, rsx!, VNode
```

`Cell` est une fonction ordinaire, `Cell(CellProps { … })`. Dans `rsx!`, chaque prop peut être omise sauf `column`, le seul champ obligatoire (`ColumnDef` implémente `Default`, donc `column: ColumnDef::default()` compile — cela rend simplement une cellule avec un `data-key` vide et l'alignement à gauche). `CellProps` et `ColumnProps` sont dans le prelude ; `ColumnDef`, `ColumnAlign`, `CellRenderer` et `create_cell_renderer` ne le sont pas, donc un hôte qui les nomme les prend dans `hikari_components`, comme le fait la ligne d'importation ci-dessus. Une fermeture `render` est enveloppée par la fonction libre `create_cell_renderer`, qui est le seul constructeur public de ce type.

## Une cellule

La liste de classes se construit depuis la colonne, pas depuis la cellule : `hk-cell`, puis `hk-align-left` / `hk-align-center` / `hk-align-right` depuis `ColumnDef::align`, puis `hk-cell-hover` sur chaque instance, puis `hk-cell-editable` quand `editable` est actif, puis ce que l'hôte ajoute en `class`. Le `<td>` porte toujours `data-row-index`, `data-col-index` (tous deux `"0"` sauf indication) et `data-key` (le `column_key` de la colonne), et — sur le chemin par défaut seulement — `data-editable`.

```hikari rust
rsx! {
    table { style: "border-collapse:collapse",
        thead {
            tr {
                th { "Name" }
                th { "Quantity" }
                th { "State" }
            }
        }
        tbody {
            tr {
                Cell {
                    value: "Atlas".to_string(),
                    column: ColumnDef { column_key: "name".to_string(), title: "Name".to_string(), ..Default::default() },
                    row_index: 0,
                    col_index: 0,
                }
                Cell {
                    value: "42".to_string(),
                    column: ColumnDef { column_key: "qty".to_string(), align: ColumnAlign::Right, ..Default::default() },
                    row_index: 0,
                    col_index: 1,
                }
                Cell {
                    value: "live".to_string(),
                    column: ColumnDef { column_key: "state".to_string(), align: ColumnAlign::Center, ..Default::default() },
                    row_index: 0,
                    col_index: 2,
                    editable: true,
                    class: "host-cell".to_string(),
                }
            }
        }
    }
}
```

## Un moteur de rendu personnalisé

`render` prend un `CellRenderer`, un `Rc<dyn Fn(&str, usize, usize) -> Element>` ; `create_cell_renderer` en bâtit un depuis une fermeture qui reçoit la `value` et les deux index. Avec un moteur de rendu, le composant renvoie le `td` **avant** d'exécuter le chemin par défaut, si bien que `data-editable` n'est pas apposé et que `editable` n'atteint que la liste de classes. La cellule n'imprime encore aucune enveloppe propre : ce que renvoie la fermeture atterrit directement dans le `<td>`.

Le moteur de rendu ne fait pas partie du `PartialEq` de `CellProps` (seuls `value`, `column`, les deux index, `class` et `editable` se comparent), donc un re-rendu n'est pas provoqué par l'échange d'une fermeture différente avec les mêmes valeurs.

```hikari rust
let status = create_cell_renderer(|value: &str, _row: usize, _col: usize| {
    let label = value.to_string();
    rsx! { span { class: "host-status", {label} } }
});
rsx! {
    table { style: "border-collapse:collapse",
        thead {
            tr {
                th { "State" }
            }
        }
        tbody {
            tr {
                Cell {
                    value: "Ready".to_string(),
                    column: ColumnDef { column_key: "state".to_string(), ..Default::default() },
                    render: Some(status.clone()),
                }
            }
        }
    }
}
```

## Notes sur la forme

- Le `title` de `ColumnDef` **n'est pas** rendu par `Cell` : c'est le texte d'en-tête qu'un autre composant place (le `<th>` de `HkTable`, ou `Column`). Une cellule bâtie avec une colonne titrée ne montre encore que `value`.
- `width`, `min_width`, `max_width`, `fixed`, `sortable`, `filterable`, `resizable` et la `class` propre à la colonne ne sont lus par personne dans `Cell` ; la liste de classes vient de `align` et de la `class` de l'hôte alone.
- `class` est ajoutée après les classes de palette sans espace séparateur propre, si bien que les colonnes bâtie avec `..Default::default()` et une `class` vide gardent l'espace de queue que laisse le constructeur de palette — cosmétique dans le balisage, inoffensif en CSS.

<!-- api:start -->
## API

### Rust

**Propriétés** — `Cell`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `value` | `String` | `""` | — |
| `column` | `ColumnDef` | `Default::default()` | — |
| `row_index` | `usize` | `0` | — |
| `col_index` | `usize` | `0` | — |
| `class` | `String` | `""` | — |
| `render` | `Option<CellRenderer>` | `None` | — |
| `editable` | `bool` | `false` | — |

<!-- api:end -->

## Accessibilité

- Le composant émet un vrai `<td>`, donc il hérite la sémantique du tableau que l'hôte enveloppe autour — mais il n'écrit ni `scope`, ni association d'en-tête, ni `role`. `HkTable` émet `<th scope="col">` pour chaque en-tête ; un tableau bâti à la main doit fournir lui-même la ligne d'en-tête et son `scope`.
- Les index `data-*` sont des accroches pour le CSS et les tests de l'hôte, pas pour les technologies d'assistance : la position de ligne et de colonne n'est jamais annoncée à partir d'eux.
- `editable` n'est qu'une classe et (sur le chemin par défaut) un attribut `data-editable`. Il n'y a ni `<input>`, ni `contenteditable`, ni `aria-readonly`, donc une cellule marquée modifiable reste du texte ordinaire — l'affordance d'édition est à bâtir par l'hôte.
- Le texte est le corps de la cellule ; la sortie d'un moteur de rendu personnalisé est insérée telle quelle dans le `<td>` et relève donc de la responsabilité de l'hôte pour le nom et le rôle.

## Composants associés

- `HkTable` — le tableau Vue qui remplace un corps de cellules assemblé à la main : définitions de colonnes, tri, sélection et actions de ligne dans un seul composant.
- [Sort](./sort.md) — la barre de tri qui appartient à un jeu de colonnes, plutôt qu'une affordance sur une cellule.
- [Selection](./selection.md) et [RowSelection](./row-selection.md) — la colonne de sélection de tête et la case à cocher par ligne.
- [ListRow](./list-row.md) — la forme de ligne pour une liste, quand les données ne sont pas une grille.
- [Table](./table.md) — la page de composant du tableau Rust pour lequel cette cellule a été écrite.
