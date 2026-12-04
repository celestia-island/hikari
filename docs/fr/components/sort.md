---
title: Sort Tri
icon: arrow-down-wide-narrow
component:
  layer: layer2
  group: tables-lists
  order: 190
  rust: Sort
---

# Sort Tri

`Sort` est une surface de migration héritée : la barre de tri de la crate Rust — un `<button>` par colonne triable de la liste `columns`, chacun imprimant le titre de la colonne et un glyphe de direction, plus un bouton « Clear » qui n'apparaît que tant qu'une direction est posée. Il dessine les contrôles et rapporte le prochain état de tri ; il ne trie jamais rien lui-même, et il ne rend aucun tableau.

Le nouveau code devrait trier par `HkTable`, qui fait de l'en-tête de colonne le contrôle de tri lui-même : `sortable` sur le tableau ou sur une seule colonne l'arme, l'en-tête cycle croissant → décroissant → désactivé, et les lignes sont réordonnées dans le composant.

- Recourez à `Sort` pendant la migration d'une page Rust dont le tableau est dessiné à la main et a besoin de la barre à côté ; sur un nouveau tableau, utilisez le `sortable` de `HkTable`.
- `Sort` est une barre de colonnes ; le tri de `HkTable` vit dans les en-têtes. Les deux ne coexistent jamais dans un même tableau.
- Un *filtre* de tri sur des enregistrements plutôt qu'une barre de colonnes est [FilterBar](./filter-bar.md) ; un sélecteur unique est `HkSelect`.

## Importation

```rust
use hikari_components::*;          // Sort, SortDirection, SortConfig, ColumnDef
use hikari_components::prelude::*; // SortProps, ColumnProps, rsx!, VNode
```

`Sort` est une fonction ordinaire, `Sort(SortProps { … })`. Dans `rsx!`, `column` vaut `""` par défaut, `direction` `SortDirection::None`, `columns` une liste vide, `class` `""` et `on_sort_change` `None` — si bien qu'une barre sans colonnes est légale et rend un `div.hk-sort` vide. `SortProps` est dans le prelude ; `SortDirection`, `SortConfig` et `ColumnDef` ne le sont pas, donc un hôte qui les nomme les prend dans `hikari_components` (les valeurs d'énumération écrites dans `rsx!` n'ont besoin d'aucune importation).

## La barre

Le conteneur est `div.hk-sort` (une rangée flex enveloppante avec un écart de 8 px), et `class` est ajoutée après. Seules les colonnes dont le drapeau `sortable` est actif obtiennent un bouton — `hk-sort-button`, plus `hk-sort-active` quand cette colonne est l'active et que la direction n'est pas `None`. Chaque bouton contient un `span.hk-sort-title` (le `title` de la colonne) et un `span.hk-sort-indicator`, le glyphe.

```hikari rust
rsx! {
    Sort {
        columns: vec![
            ColumnDef { column_key: "name".to_string(), title: "Name".to_string(), sortable: true, ..Default::default() },
            ColumnDef { column_key: "qty".to_string(), title: "Qty".to_string(), sortable: true, ..Default::default() },
        ],
    }
}
```

## Direction et le bouton Clear

La direction s'affiche comme un caractère, pas une icône : `⇅` quand rien n'est trié, `↑` pour croissant et `↓` pour décroissant — l'indicateur de la colonne active reçoit la flèche, toute autre colonne garde `⇅`. Quand `direction` n'est pas `None`, un `button.hk-sort-clear` de queue est ajouté, contenant le texte « Clear » et un petit SVG de croix ; il rapporte une colonne vide avec `SortDirection::None`.

`SortDirection::toggle` parcourt `None → Ascending → Descending → None`, et `SortDirection::icon` est ce qui produit les trois glyphes. Le `SortDirection::class` déprécié existe encore pour la compatibilité de source mais renvoie `hk-sort-asc` / `hk-sort-desc`, qu'aucun composant n'émet et qu'aucune feuille ne style.

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;text-align:left",
        Sort {
            columns: vec![
                ColumnDef { column_key: "name".to_string(), title: "Name".to_string(), sortable: true, ..Default::default() },
                ColumnDef { column_key: "qty".to_string(), title: "Qty".to_string(), sortable: true, ..Default::default() },
            ],
            column: "name".to_string(),
            direction: SortDirection::Ascending,
        }
        Sort {
            columns: vec![
                ColumnDef { column_key: "name".to_string(), title: "Name".to_string(), sortable: true, ..Default::default() },
                ColumnDef { column_key: "qty".to_string(), title: "Qty".to_string(), sortable: true, ..Default::default() },
            ],
            column: "qty".to_string(),
            direction: SortDirection::Descending,
            class: "host-sort".to_string(),
        }
    }
}
```

## Ce que rapporte une pression

`on_sort_change` est un `EventHandler<SortConfig>`, où `SortConfig` porte `column` et `direction`. Presser la colonne active appelle `SortDirection::toggle` ; presser une colonne différente démarre toujours à `SortDirection::Ascending`. Le bouton Clear l'appelle avec une colonne vide et `SortDirection::None`. L'hôte applique l'ordre et renvoie les nouveaux `column` / `direction` ; le composant ne détient aucun état propre, et une capture n'exécute jamais le gestionnaire.

```hikari rust
let on_sort_change_sink = use_signal(String::new);
rsx! {
    Sort {
        columns: vec![
            ColumnDef { column_key: "name".to_string(), title: "Name".to_string(), sortable: true, ..Default::default() },
            ColumnDef { column_key: "qty".to_string(), title: "Qty".to_string(), sortable: true, ..Default::default() },
            ColumnDef { column_key: "note".to_string(), title: "Note".to_string(), ..Default::default() },
        ],
        column: "name".to_string(),
        direction: SortDirection::Ascending,
        on_sort_change: Some(event_handler(move |config: SortConfig| {
            on_sort_change_sink.set(config.direction.icon().to_string());
        })),
    }
}
```

<!-- api:start -->
## API

### Rust

**Propriétés** — `Sort`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `column` | `String` | `""` | — |
| `direction` | `SortDirection` | `SortDirection::None` | — |
| `columns` | `Vec<ColumnDef>` | `[]` | — |
| `class` | `String` | `""` | — |
| `on_sort_change` | `Option<EventHandler<SortConfig>>` | `None` | — |

<!-- api:end -->

## Accessibilité

- Chaque contrôle est un vrai `<button>`, donc il est dans l'ordre de tabulation, Entrée et Espace l'activent, et un lecteur d'écran annonce un bouton nommé par son texte (« Name », « Qty », « Clear »).
- La direction est portée par un glyphe (`⇅` / `↑` / `↓`) qu'un lecteur d'écran peut lire comme un symbole ou sauter ; aucun `aria-sort` n'est écrit nulle part, et le bouton actif ne reçoit aucun `aria-pressed`. Un utilisateur qui ne voit pas le glyphe n'a aucune annonce de quelle colonne est triée ni dans quel sens.
- L'état actif est une classe (`hk-sort-active`) utilisée pour la couleur de l'indicateur ; les glyphes et titres des colonnes non actives sont identiques par ailleurs, si bien que les deux états ne diffèrent que par la couleur et par la flèche.
- Le nom du bouton d'effacement est son texte visible, « Clear », sans contexte supplémentaire — dans une barre de colonnes, il ne dit pas quel tri il efface. Placez à côté de la barre un texte propre à l'hôte quand le sens n'est pas évident.
- Les colonnes non marquées `sortable` ne produisent aucun bouton du tout, donc l'absence n'est annoncée par rien.

## Composants associés

- `HkTable` — le tableau Vue dont les en-têtes de colonne sont le contrôle de tri, l'ordre étant appliqué pour vous.
- [Cell](./cell.md) — les cellules de données que la barre trie.
- [Selection](./selection.md) — la colonne de sélection habituellement placée à côté des colonnes triées.
- [FilterBar](./filter-bar.md) — resserrer une liste plutôt que l'ordonner.
- [Table](./table.md) — la page de composant du tableau Rust pour lequel cette barre a été écrite.
