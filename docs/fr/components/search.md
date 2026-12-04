---
title: Search Recherche
icon: text-search
component:
  layer: layer1
  group: text-inputs
  order: 180
  rust: Search
---

# Search Recherche

`Search` est une surface de migration héritée : un champ de recherche bordé avec une loupe de tête, une action de queue et un menu déroulant de suggestions pour les requêtes que vous lui donnez. Il possède son texte, filtre les suggestions par sous-chaîne, et ouvre le menu déroulant depuis un portail pour que le panneau ne soit pas rogné par le conteneur du champ. Ce sont des surfaces de migration héritées conservées pour les pages existantes ; le nouveau code devrait préférer [SearchInput](./search-input.md), le champ de recherche nu qui laisse le panneau de suggestions à l'hôte.

- Recourez-y pendant la migration d'une page qui utilise déjà cette forme : une boîte de recherche qui filtre sa propre liste de suggestions et ouvre un panneau de portail au focus.
- Le champ n'est pas contrôlé — il stocke ce qui est tapé — et chaque frappe est rapportée à `on_search`, si bien qu'un hôte peut aussi filtrer à l'extérieur.
- Pour une simple boîte de recherche, [SearchInput](./search-input.md) livre le même glyphe de tête et la même affordance d'effacement sans menu déroulant.

## Importation

```rust
use hikari_components::*;          // Search
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

La forme Rust est une fonction ordinaire, `Search(SearchProps { … })`. Dans `rsx!`, chaque prop peut être omise sauf les trois obligatoires — `value`, `placeholder` et `suggestions`. Les exemples ci-dessous omettent les importations que la page vient de montrer.

## Valeur, substitut et suggestions

`value` amorce le champ, `placeholder` le libelle tant qu'il est vide, et `suggestions` est la réserve de requêtes. Les suggestions sont filtrées par sous-chaîne, sans tenir compte de la casse, sur ce que le champ détient actuellement ; tant que le champ est vide, le menu déroulant reste fermé (et la réserve n'est pas montrée du tout). Une capture ne peut pas ouvrir le menu déroulant — il s'ouvre au focus — donc les exemples montrent le champ au repos.

```hikari rust
let entries = use_signal(Vec::new);
provide_context(crate::portal::PortalContext {
    entries: entries.inner().clone(),
    add_entry: Callback::new(|_entry: crate::portal::PortalEntry| {}),
    remove_entry: Callback::new(|_id: String| {}),
    clear_all: Callback::new(|_unit: ()| {}),
});
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px;max-width:28rem",
        Search {
            value: "".to_string(),
            placeholder: "Search documents".to_string(),
            suggestions: vec!["Rust".to_string(), "Ruby".to_string(), "Python".to_string()],
        }
        Search {
            value: "ru".to_string(),
            placeholder: "Search documents".to_string(),
            suggestions: vec!["Rust".to_string(), "Ruby".to_string(), "Python".to_string()],
        }
        Search {
            value: "".to_string(),
            placeholder: "Disabled".to_string(),
            suggestions: vec!["Rust".to_string(), "Ruby".to_string()],
            disabled: true,
        }
    }
}
```

## Action de queue : effacer, soumettre, charger

Le slot de queue ne tient jamais qu'un seul contrôle. Tant que le champ a du texte et qu'il est actif, c'est le bouton d'effacement (`allow_clear`, actif par défaut) ; quand le champ est vide, c'est la flèche de soumission, qui rapporte la valeur à `on_search` ; tant que `loading` est posé, c'est un glyphe d'indicateur et les deux actions s'effacent ; et avec `allow_clear` désactivé, un champ non vide garde aussi la flèche de soumission.

```hikari rust
let entries = use_signal(Vec::new);
provide_context(crate::portal::PortalContext {
    entries: entries.inner().clone(),
    add_entry: Callback::new(|_entry: crate::portal::PortalEntry| {}),
    remove_entry: Callback::new(|_id: String| {}),
    clear_all: Callback::new(|_unit: ()| {}),
});
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px;max-width:28rem",
        Search {
            value: "rust".to_string(),
            placeholder: "Search documents".to_string(),
            suggestions: vec!["Rust".to_string()],
        }
        Search {
            value: "python".to_string(),
            placeholder: "Tap the arrow to submit".to_string(),
            suggestions: vec!["Rust".to_string()],
            allow_clear: false,
        }
        Search {
            value: "rust".to_string(),
            placeholder: "Loading".to_string(),
            suggestions: vec!["Rust".to_string()],
            loading: true,
        }
    }
}
```

## Rapporter les requêtes et les choix

`on_search` se déclenche avec toute la valeur du champ à chaque frappe, sur la flèche de soumission, et avec la suggestion choisie quand on clique une suggestion dans le menu déroulant ; `on_suggestion_click` se déclenche avec cette même suggestion juste avant, et `on_clear` se déclenche quand le bouton d'effacement vide le champ. `glow` bascule la mise en avant du champ (active par défaut), et `class` / `style` atterrissent sur l'enveloppe extérieure.

Les exemples de cette page bâtissent la surface de portail dont le menu déroulant a besoin avant l'arbre : `Search` lit un contexte de portail dans ses ancêtres, donc un `Search` nu sans contexte panique. Un vrai hôte place plutôt un fournisseur de portail autour de toute la page ; l'extrait ci-dessous est le substitut minimal pour une capture.

```hikari rust
let entries = use_signal(Vec::new);
provide_context(crate::portal::PortalContext {
    entries: entries.inner().clone(),
    add_entry: Callback::new(|_entry: crate::portal::PortalEntry| {}),
    remove_entry: Callback::new(|_id: String| {}),
    clear_all: Callback::new(|_unit: ()| {}),
});
rsx! {
    div { style: "max-width:28rem",
        Search {
            value: "ru".to_string(),
            placeholder: "Search documents".to_string(),
            suggestions: vec!["Rust".to_string(), "Ruby".to_string(), "Python".to_string()],
            on_search: EventHandler::new(|_query: String| {}),
            on_clear: Some(EventHandler::new(|_unit: ()| {})),
            on_suggestion_click: Some(EventHandler::new(|_suggestion: String| {})),
            allow_clear: true,
            glow: false,
            class: "host-search".to_string(),
            style: "max-width:20rem".to_string(),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propriétés** — `Search`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `value` | `String` | `""` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `bool` | `false` | — |
| `loading` | `bool` | `false` | — |
| `allow_clear` | `bool` | `true` | — |
| `suggestions` | `Vec<String>` | `[]` | — |
| `on_search` | `EventHandler<String>` | <code>EventHandler::new(&#124;_&#124; {})</code> | — |
| `on_clear` | `Option<EventHandler<()>>` | `None` | — |
| `on_suggestion_click` | `Option<EventHandler<String>>` | `None` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `glow` | `bool` | `true` | — |

<!-- api:end -->

## Notes

- Le champ n'est pas contrôlé : il s'amorce depuis `value` et garde ensuite son propre texte. Changer `value` depuis l'hôte ne ramène pas le curseur — lisez le champ par `on_search` et traitez `value` comme une valeur initiale.
- Le menu déroulant est une entrée de portail positionnée sous le champ, pour qu'il échappe au débordement du champ lui-même ; `Search` exige un contexte de portail au-dessus de lui dans l'arbre et panique sans. Le menu déroulant se ferme sur Échap (tant que le champ a le focus), sur un choix de suggestion et sur le bouton d'effacement.
- Un choix de suggestion pose le champ sur cette suggestion, puis la rapporte à `on_suggestion_click` (si fourni) puis à `on_search`.
- Les suggestions ne sont proposées que tant que le champ a du texte, si bien qu'un champ vide n'ouvre rien — la flèche de soumission est l'action de l'état vide.
- `glow` bascule le préréglage de mise en avant que porte l'enveloppe du champ ; le flou, l'intensité et la couleur de ce préréglage sont fixés par ce composant, pas par des props.

## Accessibilité

- Le champ est un `<input type="search">` : il porte la sémantique de recherche de la plateforme, et `placeholder` est le seul libellé, donc donnez à la page un libellé visible ou un `aria-label` propre.
- Les contrôles d'effacement et de soumission en queue sont des boutons à icône sans `aria-label` ; un utilisateur de lecteur d'écran ne peut pas les distinguer par leurs glyphes. Quand l'action compte, reflétez-la dans de l'habillage visible.
- Clavier : Échap ferme le menu déroulant de suggestions tant que le champ a le focus ; Entrée est celle du navigateur — le composant ne l'intercepte pas.
- Le menu déroulant n'a aucun rôle de liste, si bien que ses suggestions sont en pratique réservées au pointeur ; donnez un chemin visible équivalent pour tout ce qui compte.

## Composants associés

- [SearchInput](./search-input.md) — le champ de recherche nu : glyphe de tête, affordance d'effacement, pas de menu déroulant.
- [AutoComplete](./auto-complete.md) — un champ de suggestions dont le menu déroulant est en ligne plutôt que dans un portail.
- [Input](./input.md) — le champ textuel général, avec légende, indication et ligne d'erreur.
