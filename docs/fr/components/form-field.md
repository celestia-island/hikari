---
title: FormField Champ de formulaire
icon: form
component:
  layer: layer1
  group: text-inputs
  order: 160
  rust: FormField
---

# FormField Champ de formulaire

`FormField` est une surface de migration héritée : une colonne qui empile une légende, le contrôle que vous passez comme enfants, et une ligne de texte finale — texte d'aide ou message d'erreur. Elle peint aussi la légende dans une encre d'état. Ce sont des surfaces de migration héritées conservées pour les pages existantes ; le nouveau code devrait préférer [Input](./input.md), dont les props `label`, `hint`, `error` et `required` portent le même trio légende / message / marqueur d'obligation à l'intérieur du champ lui-même.

- Recourez-y pendant la migration d'une page qui enveloppe plusieurs contrôles différents dans une seule enveloppe légende + message — les enfants peuvent être n'importe quel nœud, pas seulement un champ de texte.
- Pour un champ texte ou numérique ordinaire, [Input](./input.md) et [NumberInput](./number-input.md) rendent déjà leur propre légende et leur ligne de message.
- L'état ne valide rien : `status` ne choisit que l'encre de la légende et de la boîte ; c'est vous qui le posez depuis votre propre validation.

## Importation

```rust
use hikari_components::*;          // FormField, FormFieldStatus
use hikari_components::prelude::*; // rsx!, VNode
```

La forme Rust est une fonction ordinaire, `FormField(FormFieldProps { … })`. Dans `rsx!`, chaque prop peut être omise — une prop omise prend sa valeur par défaut. Les enfants sont le slot par défaut du champ. Les exemples ci-dessous omettent les importations que la page vient de montrer.

## Légende, marqueur d'obligation et texte d'aide

`label` rend la légende ; une chaîne vide signifie « aucune légende du tout ». `required` y ajoute un astérisque rouge. `help_text` rend une ligne sous le contrôle. Les enfants sont ce que vous placez entre les deux.

```hikari rust
rsx! {
    div { style: "max-width:28rem",
        FormField {
            label: "Email".to_string(),
            required: true,
            help_text: Some("We only use it for sign-in.".to_string()),
            children: rsx! {
                input { placeholder: "name@example.com", style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
        FormField {
            label: "Nickname".to_string(),
            children: rsx! {
                input { placeholder: "Optional", style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
    }
}
```

## État et ligne d'erreur

`status` peint la légende et l'enveloppe avec l'une de quatre encres : `FormFieldStatus::Default` (par défaut), `Error`, `Warning` et `Success`. La ligne de message affiche `help_text` dès qu'il est posé ; c'est seulement quand `help_text` est absent qu'elle affiche `error_message` (une encre d'erreur seule ne supprime jamais le texte d'aide). Avec `show_status` laissé à sa valeur par défaut (`true`), cette ligne apparaît dès que `error_message` est posé ; la désactiver cache la ligne en gardant l'encre. L'exemple passe `help_text: None` pour que chaque verdict soit celui qui parle.

```hikari rust
rsx! {
    div { style: "max-width:28rem",
        FormField {
            label: "Password".to_string(),
            status: FormFieldStatus::Error,
            help_text: None,
            error_message: Some("Must be at least 8 characters.".to_string()),
            children: rsx! {
                input { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
        FormField {
            label: "Storage path".to_string(),
            status: FormFieldStatus::Warning,
            help_text: None,
            error_message: Some("This path is on a slow volume.".to_string()),
            children: rsx! {
                input { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
        FormField {
            label: "API key".to_string(),
            status: FormFieldStatus::Success,
            help_text: None,
            error_message: Some("Key verified.".to_string()),
            children: rsx! {
                input { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
    }
}
```

## Texte d'aide contre message, et n'importe quel contrôle comme enfant

`help_text` l'emporte sur `error_message` : quand les deux sont posés, seule la ligne d'aide se rend. Cela fait du texte d'aide l'endroit des consignes permanentes et de la ligne de message celui du verdict courant, et cela signifie que vous videz le texte d'aide quand vous voulez que le verdict parle. Les enfants sont un slot, si bien qu'un champ peut contenir un interrupteur, une case à cocher, une liste — n'importe quoi.

```hikari rust
rsx! {
    div { style: "max-width:28rem",
        FormField {
            label: "Display name".to_string(),
            help_text: Some("Shown to other people.".to_string()),
            error_message: Some("This line never renders while the help text is set.".to_string()),
            children: rsx! {
                input { style: "padding:8px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:14px" }
            },
        }
        FormField {
            label: "Notifications".to_string(),
            children: rsx! {
                div { style: "display:flex;gap:12px;align-items:center",
                    Checkbox { checked: true, "Email me about releases" }
                }
            },
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propriétés** — `FormField`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `label` | `String` | `""` | — |
| `required` | `bool` | `false` | — |
| `help_text` | `Option<String>` | `None` | — |
| `error_message` | `Option<String>` | `None` | — |
| `status` | `FormFieldStatus` | `FormFieldStatus::Default` | — |
| `show_status` | `bool` | `true` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## Notes

- La ligne finale ne porte qu'un message, pas deux : le texte d'aide et le message d'erreur partagent le slot, et le texte d'aide l'emporte toujours. Un champ qui doit montrer les deux en même temps a besoin de sa propre seconde ligne.
- `status` est purement présentatif. Rien dans ce composant n'inspecte les enfants ni ne décide si la valeur est valide.
- `show_status` ne filtre que la ligne de message ; l'encre d'état reste sur la légende dans les deux cas, et `help_text` l'emporte encore tant qu'il est posé.
- La ligne de message porte toujours la classe `hk-form-field-error-msg`, quel que soit l'état — c'est l'encre de la légende qui distingue l'avertissement du succès, la ligne elle-même ne le fait pas.
- Les enfants sont rendus tels quels : aucune légende n'est associée par programme, et aucun identifiant n'est généré.
- `class` et `style` atterrissent sur l'enveloppe.

## Accessibilité

- La légende est un élément `<label>` sans `for`, donc elle n'est pas liée au contrôle enfant. Donnez à l'enfant son propre `id` et une association explicite, ou utilisez `aria-labelledby`, ou un contrôle qui se nomme lui-même.
- Le marqueur d'obligation est un glyphe `*` : il n'est que visuel. Posez `required` sur le contrôle lui-même pour que les technologies d'assistance le sachent.
- La ligne de message n'est pas câblée au contrôle comme description ; quand cela compte, liez-la par `aria-describedby` sur l'enfant.
- L'encre d'état n'est que de la couleur — le texte du message doit aussi dire ce qui ne va pas.

## Composants associés

- [Input](./input.md) — le champ textuel actuel avec sa propre légende, son indication, sa ligne d'erreur et son marqueur d'obligation.
- [NumberInput](./number-input.md) — le champ numérique avec sa colonne de pas en queue.
