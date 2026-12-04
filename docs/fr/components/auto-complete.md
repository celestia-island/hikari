---
title: AutoComplete Saisie assistée
icon: whole-word
component:
  layer: layer1
  group: text-inputs
  order: 170
  rust: AutoComplete
---

# AutoComplete Saisie assistée

`AutoComplete` est une surface de migration héritée : un champ textuel avec un menu déroulant de suggestions qui s'ouvre pendant que le champ est focalisé. Il filtre ses propres options par préfixe à mesure que l'hôte y renvoie des valeurs, et il rapporte chaque sélection par une seule fonction de rappel. Ces surfaces de migration héritées sont conservées pour les pages existantes ; le nouveau code devrait préférer [Input](./input.md) avec une liste de suggestions que l'hôte rend lui-même — la crate livre désormais des primitives de champ dont le popup est une décision de l'hôte plutôt qu'un menu déroulant figé.

- Recourez-y pendant la migration d'une page qui utilise déjà cette forme : une valeur contrôlée, une liste de chaînes ordinaires, et une fonction de rappel pour « l'utilisateur a choisi quelque chose ».
- Sa sémantique de sélection est délibérément simple : la fonction de rappel se déclenche sur une frappe autant que sur un choix, si bien que l'hôte peut le traiter comme « la valeur a changé » et filtrer à l'extérieur s'il le veut.
- Les options se comparent par préfixe sur toute la valeur mise en minuscules, donc un champ vide liste toutes les options.

## Importation

```rust
use hikari_components::*;          // AutoComplete
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

La forme Rust est une fonction ordinaire, `AutoComplete(AutoCompleteProps { … })`. Dans `rsx!`, chaque prop peut être omise — une prop omise prend sa valeur par défaut. Les exemples ci-dessous omettent les importations que la page vient de montrer.

## Valeur, options et substitut

`value` est le texte du champ et `options` la réserve de suggestions ; les deux sont des props obligatoires, et le champ est contrôlé — l'hôte stocke ce que rapporte `on_select` et le renvoie. Les suggestions visibles sont les options dont la valeur courante est un préfixe (sans tenir compte de la casse), et toutes les options sont listées tant que la valeur est vide. Le menu déroulant n'existe que tant que le champ est ouvert et a des suggestions.

Une capture ne peut pas ouvrir le menu déroulant : le champ démarre fermé, et seuls le focus, une frappe ou un choix l'ouvrent. L'exemple montre donc l'état au repos.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px;max-width:28rem",
        AutoComplete {
            value: "".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string(), "Python".to_string(), "Go".to_string()],
            placeholder: "Pick a language".to_string(),
        }
        AutoComplete {
            value: "Ru".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string(), "Python".to_string(), "Go".to_string()],
            placeholder: "Pick a language".to_string(),
        }
        AutoComplete {
            value: "".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string()],
            placeholder: "Disabled".to_string(),
            disabled: true,
        }
    }
}
```

## Effacement

`allow_clear` rend un petit bouton d'effacement au bord de queue du champ tant que le champ contient du texte et qu'il est actif ; le presser rapporte une chaîne vide par la même fonction de rappel et ferme le menu déroulant. C'est désactivé par défaut.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px;max-width:28rem",
        AutoComplete {
            value: "Rust".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string(), "Python".to_string()],
            placeholder: "With a clear button".to_string(),
            allow_clear: true,
        }
        AutoComplete {
            value: "".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string(), "Python".to_string()],
            placeholder: "No clear button".to_string(),
        }
    }
}
```

## Rapporter la valeur

`on_select` est le seul canal : il se déclenche avec toute la valeur du champ à chaque frappe, et avec l'option choisie sur un clic, sur Entrée sur l'option surlignée, ou sur le bouton d'effacement (comme chaîne vide). `class` est ajoutée aux classes propres du menu déroulant et `style` est écrit sur l'enveloppe avant sa règle de positionnement.

```hikari rust
rsx! {
    div { style: "max-width:28rem",
        AutoComplete {
            value: "Ru".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string(), "Ruff".to_string()],
            placeholder: "Language".to_string(),
            allow_clear: true,
            on_select: EventHandler::new(|_value: String| {}),
            class: "host-dropdown".to_string(),
            style: "max-width:20rem;".to_string(),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propriétés** — `AutoComplete`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `value` | `String` | `""` | — |
| `options` | `Vec<String>` | `[]` | — |
| `on_select` | `EventHandler<String>` | <code>EventHandler::new(&#124;_: String&#124; {})</code> | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `bool` | `false` | — |
| `allow_clear` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

<!-- api:end -->

## Notes

- Le champ est contrôlé : il ne stocke jamais la valeur qu'il montre, et l'hôte doit renvoyer chaque rapport par `value`. Tant qu'il ne le fait pas, l'input garde ce que l'utilisateur a tapé — une capture montre toujours la `value` amorcée.
- `on_select` est « la valeur que ce champ devrait maintenant contenir », pas « l'utilisateur a fini une sélection » — une frappe rapporte aussi. Les hôtes qui ont besoin d'un signal de choix distinct comparent la valeur rapportée à la liste d'options, ou guettent la fermeture du menu déroulant.
- Comportement clavier : Bas et Haut déplacent la mise en surbrillance cycliquement dans les suggestions visibles, Entrée choisit celle qui est surlignée, Échap ferme le menu déroulant. Aucune n'édite la valeur sauf Entrée.
- Le menu déroulant liste les mêmes options que le filtre de la valeur courante ; il se ferme à la perte de focus, sur Échap et sur tout choix.
- Les options sont filtrées une fois, à partir de la valeur avec laquelle le composant a été rendu, si bien que le menu déroulant suit la valeur que l'hôte renvoie — pas le texte brut présent dans le champ.
- `style` est concaténé à la règle `position: relative` propre à l'enveloppe, donc une propriété que vous y posez aussi est dupliquée plutôt que remplacée.

## Accessibilité

- Le champ est un simple `<input type="text">` avec un `placeholder` seulement : donnez-lui un libellé visible ou programmatique à vous, un substitut n'est pas un nom accessible.
- Le menu déroulant n'est pas câblé au champ comme une liste combinée : il n'y a ni `role="listbox"`, ni `aria-expanded`, ni `aria-activedescendant`, donc la mise en surbrillance au clavier est invisible pour un lecteur d'écran. Traitez le choix au clavier comme une commodité pour utilisateurs de pointeur.
- Le bouton d'effacement n'a aucun nom accessible propre ; quand il est le seul moyen de vider le champ, l'hôte devrait offrir un autre chemin.
- Les options sont du texte ordinaire : gardez-les courtes et sans ambiguïté, puisque rien d'autre ne les décrit.

## Composants associés

- [Input](./input.md) — le champ textuel actuel, avec légende, indication, ligne d'erreur et slots d'affixe.
- [Search](./search.md) — le champ de recherche avec un menu déroulant de suggestions et un panneau positionné par portail.
- [SearchInput](./search-input.md) — le champ de recherche nu.
