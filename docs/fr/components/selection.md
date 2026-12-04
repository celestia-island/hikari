---
title: Selection Sélection
icon: check-check
component:
  layer: layer2
  group: tables-lists
  order: 170
  rust: Selection
---

# Selection Sélection

`Selection` est une surface de migration héritée : la colonne de sélection de la crate Rust — une pile de lignes en forme de cases à cocher (ou de boutons radio) bâtie à partir d'une liste de clés — la forme dessinée est réelle, le contrôle natif ne l'est pas ; voir Accessibilité, plus une ligne « tout sélectionner » en haut, pilotée par la propre liste de l'hôte de toutes les clés sélectionnables. Il ne rend que la colonne : ni tableau, ni en-tête, ni lignes de données.

Le nouveau code ne devrait pas la monter à côté d'un tableau. `HkTable` porte sa propre sélection : `selectable` ajoute lui-même la colonne de cases à cocher de tête et son en-tête de sélection globale, et les lignes choisies sont rapportées par `v-model:selectedRows`. Une sélection sur une grille de tuiles plutôt que de lignes est `HkSelectionGrid` / `HkSelectionWaterfall`.

- Recourez à `Selection` pendant la migration d'une page Rust qui rend cette colonne à côté de ses cellules ; sur un nouveau tableau, utilisez le `selectable` de `HkTable`.
- Son frère par ligne est [RowSelection](./row-selection.md) — une case à cocher auto-dessinée pour une ligne, là où `Selection` dessine l'input de chaque ligne lui-même — voir le défaut d'input sous Accessibilité avant de vous y fier.
- Une case à cocher isolée avec un libellé est `HkCheckbox` ; une puce de valeur de filtre est [FilterChip](./filter-chip.md).

## Importation

```rust
use hikari_components::*;          // Selection, SelectionType
use hikari_components::prelude::*; // SelectionProps, rsx!, VNode
```

`Selection` est une fonction ordinaire, `Selection(SelectionProps { … })`. Chaque champ peut être omis dans `rsx!` : `row_keys` et `available_keys` valent des listes vides par défaut, `selection_type` `SelectionType::Checkbox`, `fixed_column` `false`, `class` `""` et `on_change` `None` — mais `total_rows` a lui aussi un défaut écrit à la main, `0`, que le composant ne lit jamais, si bien que le compte des lignes vient de `available_keys` seul. `SelectionProps` est dans le prelude ; `SelectionType` ne l'est pas, donc un hôte qui nomme l'énumération la prend dans `hikari_components` (une valeur d'énumération écrite dans `rsx!` n'a besoin d'aucune importation).

## Cases à cocher et la ligne de sélection globale

Le `<div>` extérieur est `hk-row-selection hk-selection-column`, plus `hk-selection-fixed` quand `fixed_column` est actif ; un `<div>` intérieur répète `hk-selection-column` (et `hk-selection-fixed`) et tient les lignes. Chaque clé devient une `div.hk-selection-row` → `label.hk-selection-item` → `input.hk-selection-checkbox` avec la clé pour texte.

Pour le type case à cocher, une ligne de plus est ajoutée **après** les lignes de clés : `div.hk-selection-header` → `label.hk-selection-all` → un input sans texte ni libellé propre. Son `checked` suit le signal « tout sélectionné », que le composant déduit de `available_keys` — pas de `total_rows`.

```hikari rust
rsx! {
    div { style: "text-align:left",
        Selection {
            total_rows: 3,
            available_keys: vec!["atlas".to_string(), "borealis".to_string(), "cascade".to_string()],
        }
    }
}
```

## Radio, clés présélectionnées et colonne fixe

`selection_type: SelectionType::Radio` échange le type d'input et donne à chaque input le `name="hk-selection-radio-group"` partagé, si bien que le navigateur les traite comme un seul groupe — et la ligne de sélection globale disparaît. `row_keys` est la sélection courante de l'hôte : elle amorce les inputs cochés et c'est la valeur que le composant garde à mesure que l'utilisateur presse. `fixed_column` n'est qu'une classe (`hk-selection-fixed`) ; la feuille marque la variante fixe, le positionnement est celui du tableau.

`class` est ajoutée après les classes de palette sur le `<div>` extérieur et c'est la seule accroche de style de la colonne — il n'y a pas de prop `style`.

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;text-align:left",
        Selection {
            total_rows: 3,
            selection_type: SelectionType::Radio,
            available_keys: vec!["atlas".to_string(), "borealis".to_string(), "cascade".to_string()],
        }
        Selection {
            total_rows: 3,
            row_keys: vec!["atlas".to_string(), "cascade".to_string()],
            available_keys: vec!["atlas".to_string(), "borealis".to_string(), "cascade".to_string()],
            fixed_column: true,
            class: "host-selection".to_string(),
        }
    }
}
```

## Ce que fait la pression

`on_change` est un `EventHandler<Vec<String>>` ; il se déclenche avec la nouvelle liste de clés après une pression — la clé pressée est retirée si elle était déjà sélectionnée, ajoutée sinon, et pour les boutons radio la liste est réduite à cette seule clé. La ligne de sélection globale écrit une liste vide quand tout est sélectionné et la liste `available_keys` entière sinon, et appelle le même gestionnaire.

Une capture est déclarative et n'exécute aucun gestionnaire, donc un exemple ne montre que l'état produit par `row_keys`. Notez aussi qu'une pression sur une colonne radio **ajoute la clé à une liste** ; le « un seul » visuel vient du `name` partagé des boutons radio, pas du composant qui imposerait une clé unique.

<!-- api:start -->
## API

### Rust

**Propriétés** — `Selection`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `row_keys` | `Vec<String>` | `[]` | — |
| `selection_type` | `SelectionType` | `SelectionType::Checkbox` | — |
| `fixed_column` | `bool` | `false` | — |
| `total_rows` | `u32` | `0` | — |
| `available_keys` | `Vec<String>` | `[]` | — |
| `class` | `String` | `""` | — |
| `on_change` | `Option<EventHandler<Vec<String>>>` | `None` | — |

<!-- api:end -->

## Accessibilité

- **Les inputs ne deviennent jamais des contrôles natifs.** Le miroir écrit le nom d'attribut comme identifiant brut (`r#type`), qu'rsx émet tel quel, si bien que le balisage rendu est `<input name="" r#type="checkbox" class="hk-selection-checkbox">` — un attribut `type` n'apparaît jamais et le navigateur traite l'élément comme un simple champ texte. Vérifié en rendant le composant : trois lignes produisent trois tels éléments. Tant que la source n'écrit pas une clé littérale `"type"`, ne décrivez pas ces éléments comme des cases à cocher ou des boutons radio, et donnez à tout vrai formulaire un contrôle dessiné par l'hôte.
- De ce fait, le texte de la clé n'est cliquable que par l'enveloppe `<label>` que le miroir émet aussi — le clic bascule encore l'état de la ligne, mais les technologies d'assistance annoncent un input sans type, pas une case à cocher.
- L'input de sélection globale n'a **aucun nom accessible du tout** : il repose dans un `label` sans texte, sans `aria-label` et sans `title`. Un utilisateur de lecteur d'écran entend un champ sans nom auquel rien n'est attaché ; donnez à la colonne une vraie cellule d'en-tête avec du texte (ou une légende sur le tableau) pour que le sens soit disponible.
- Il n'y a pas d'`aria-checked="mixed"` sur l'input de sélection globale : le composant suit un signal « indéterminé » mais ne l'écrit jamais dans le DOM, donc une sélection partielle n'est pas annoncée.
- Rien ne reçoit de rôle de groupe ni de nom, et les lignes sont de simples `div` : la colonne n'est pas annoncée comme une liste, et les noms de ses lignes ne sont lus qu'un à un.
- Les lignes ne portent ni `aria-selected` ni `aria-current` ; quand la colonne repose dans un tableau, la sémantique de ligne vient du tableau, pas de ce composant.

## Composants associés

- `HkTable` — le tableau Vue avec une colonne de sélection intégrée (`selectable` + `v-model:selectedRows`) ; le remplacement d'une `Selection` placée à la main.
- [RowSelection](./row-selection.md) — la case à cocher auto-dessinée d'une ligne unique.
- [Cell](./cell.md) — les cellules de données qui se placent à côté de cette colonne.
- `HkSelectionGrid` — la sélection sur des tuiles plutôt que sur des lignes de tableau.
- [Table](./table.md) — la page de composant du tableau Rust pour lequel cette colonne a été écrite.
