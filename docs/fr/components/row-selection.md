---
title: RowSelection Sélection de ligne
icon: list-checks
component:
  layer: layer2
  group: tables-lists
  order: 180
  rust: RowSelection
---

# RowSelection Sélection de ligne

`RowSelection` est une surface de migration héritée : le contrôle de sélection d'une ligne pour la crate Rust — un input que la feuille garderait hors de vue sous un contrôle dessiné à la main (sa classe n'a aucune règle de feuille aujourd'hui — voir Accessibilité), coché depuis les `selected_keys` de l'hôte et rapportant la clé de ligne à la pression. C'est la moitié par ligne de la colonne de sélection ; la colonne qui dessine chaque ligne et la ligne de sélection globale est [Selection](./selection.md).

Le nouveau code devrait utiliser la colonne `selectable` de `HkTable`, qui rend une case à cocher par ligne et son en-tête de sélection globale, et rapporte les lignes choisies par `v-model:selectedRows`. Une case à cocher autonome qui ne concerne pas des lignes du tout est `HkCheckbox`.

- Recourez à `RowSelection` pendant la migration d'une page Rust qui dessine son propre balisage de ligne et a besoin du contrôle à sa tête ; sur un nouveau tableau, utilisez le `selectable` de `HkTable`.
- Les deux formes qu'il peut dessiner sont une case à cocher avec un glyphe de coche et un bouton radio avec un point plein, choisis par `selection_type`.
- La colonne qui possède chaque ligne est [Selection](./selection.md) ; les cellules de données à côté sont [Cell](./cell.md).

## Importation

```rust
use hikari_components::*;          // RowSelection, SelectionType
use hikari_components::prelude::*; // RowSelectionProps, rsx!, VNode
```

`RowSelection` est une fonction ordinaire, `RowSelection(RowSelectionProps { … })`. Dans `rsx!`, `row_key` peut être omis (chaîne vide) bien qu'il soit le seul champ sans défaut — la macro le remplit — si bien que chaque prop a une valeur ; `selected_keys` vaut vide par défaut, `selection_type` `SelectionType::Checkbox`, `class` `""` et `on_select` `None`. `RowSelectionProps` est dans le prelude et `SelectionType` ne l'est pas (prenez-le dans `hikari_components` quand vous le nommez).

## Une case à cocher

Le contrôle est `div.hk-row-selection` → `label.hk-row-selection-label` → `input.hk-row-selection-input` (l'input que la feuille garderait hors de vue, si une feuille de style couvrait sa classe — voir Accessibilité) → `span.hk-row-selection-custom`, qui reçoit `hk-row-selection-checked` quand `row_key` est dans `selected_keys`. Une case cochée ajoute le SVG de coche dans ce span ; une case décochée le laisse vide.

```hikari rust
rsx! {
    div { style: "text-align:left",
        RowSelection {
            row_key: "atlas".to_string(),
            selected_keys: vec!["atlas".to_string()],
        }
    }
}
```

## La forme radio

`selection_type: SelectionType::Radio` échange le contrôle dessiné contre un point : un bouton radio coché rend un `span.hk-row-selection-radio-dot` au lieu de la coche, et chaque instance partage `name="hk-selection-radio-group"` pour que le navigateur les garde mutuellement exclusifs.

Le nom d'attribut de l'input est écrit comme identifiant brut (`r#type`), si bien qu'aucun attribut `type` n'atteint jamais le DOM, quel que soit le mode. La forme visible et le `name` partagé viennent de `selection_type` ; le « type » ne le suit pas — voir Accessibilité.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:8px;text-align:left",
        div { style: "display:flex;align-items:center;gap:8px",
            RowSelection { row_key: "card".to_string(), selection_type: SelectionType::Radio, selected_keys: vec!["card".to_string()] }
            span { "Card" }
        }
        div { style: "display:flex;align-items:center;gap:8px",
            RowSelection { row_key: "list".to_string(), selection_type: SelectionType::Radio, selected_keys: vec!["card".to_string()] }
            span { "List" }
        }
    }
}
```

## Dans une ligne, et classes de l'hôte

Le composant ne prend aucun contenu de ligne : c'est le contrôle, et c'est l'hôte qui le place à côté du balisage propre à la ligne (les exemples ci-dessus mettent un `span` à côté de lui dans une rangée flex). `class` atterrit sur le `div` extérieur après `hk-row-selection`, c'est donc ainsi qu'un hôte re-habille le contrôle d'une ligne ; il n'y a pas de prop `style`.

`on_select` est un `EventHandler<String>` qui se déclenche avec `row_key` quand l'input change. Le composant ne garde aucun état propre — `selected_keys` est toute la vérité, si bien qu'un hôte qui ne renvoie pas la nouvelle liste voit la coche rester où elle était. Une capture n'exécute jamais le gestionnaire.

```hikari rust
let on_select_sink = use_signal(String::new);
rsx! {
    div { style: "display:flex;flex-direction:column;gap:8px;text-align:left",
        div { style: "display:flex;align-items:center;gap:8px",
            RowSelection {
                row_key: "atlas".to_string(),
                class: "host-row-selection".to_string(),
                on_select: Some(event_handler(move |key: String| {
                    on_select_sink.set(key);
                })),
            }
            span { "Atlas" }
        }
        div { style: "display:flex;align-items:center;gap:8px",
            RowSelection { row_key: "borealis".to_string() }
            span { "Borealis" }
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propriétés** — `RowSelection`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `row_key` | `String` | `""` | — |
| `selected_keys` | `Vec<String>` | `[]` | — |
| `selection_type` | `SelectionType` | `SelectionType::Checkbox` | — |
| `class` | `String` | `""` | — |
| `on_select` | `Option<EventHandler<String>>` | `None` | — |

<!-- api:end -->

## Accessibilité

- **L'input n'est pas une case à cocher native.** Le miroir écrit l'attribut comme identifiant brut (`r#type`), qu'rsx émet tel quel : le balisage est `<input checked="checked" name="" r#type="checkbox" class="hk-row-selection-input">`. Aucun attribut `type` n'atteint le DOM, donc rien n'annonce une case à cocher — et la classe qui cacherait la boîte (`hk-row-selection-input`) n'a de règle dans aucune feuille, si bien que l'input sans type se rend aussi comme un champ visible et non positionné. Vérifié en rendant le composant.
- Presser la boîte dessinée bascule quand même la ligne, parce que le `<label>` enveloppe l'input et le span ; l'état lui-même est correct, seul son rôle exposé ne l'est pas.
- L'input n'a **aucun nom accessible** : il n'y a ni `<label for>`, ni texte dans le label, ni `aria-label`. Son nom est vide, donc c'est le texte de la ligne qui doit fournir le sens — hors du contrôle, comme dans les exemples.
- Le span dessiné est décoratif (un glyphe de coche ou un point), mais c'est un `<span>` nu sans `aria-hidden` ; rien ne le marque comme tel.
- Parce qu'il n'y a aucun attribut `type` vivant du tout, une ligne en forme de bouton radio n'est pas annoncée comme bouton radio non plus. Hébergez `HkRadioGroup` partout où le sens « choisir un parmi ceux-ci » compte — le mode radio de `Selection` porte le même attribut manquant et ne peut pas tenir lieu de l'un.
- Rien n'écrit `aria-selected` ni `aria-current` sur la ligne ; l'état de sélection ne vit que dans l'input.

## Composants associés

- [Selection](./selection.md) — toute la colonne de sélection, ligne de sélection globale comprise.
- `HkTable` — le tableau Vue dont la colonne `selectable` est le remplacement intégré de ce contrôle.
- `HkCheckbox` — une case à cocher autonome avec libellé, quand le choix n'est pas une ligne de tableau.
- [Cell](./cell.md) — les cellules de données auxquelles une ligne s'apparie.
- [Table](./table.md) — la page de composant du tableau Rust pour lequel ce contrôle a été écrit.
