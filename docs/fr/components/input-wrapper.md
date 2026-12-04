---
title: InputWrapper Enveloppe de champ
icon: text-wrap
component:
  layer: layer1
  group: text-inputs
  order: 150
  rust: InputWrapper
---

# InputWrapper Enveloppe de champ

`InputWrapper` est une surface de migration héritée : une enveloppe de champ bordée qui dispose l'élément de saisie propre à l'appelant entre un groupe gauche et un groupe droit d'affordances en icônes. Elle ne possède ni valeur, ni libellé, ni état de validation — elle ne dessine que la boîte, les deux groupes latéraux, et la mise en avant qui suit l'état du bus. Ce sont des surfaces de migration héritées conservées pour les pages existantes ; le nouveau code devrait préférer [Input](./input.md), dont la boîte, la légende, l'indication, la ligne d'erreur et les slots d'affixe couvrent le même terrain avec la feuille actuelle.

- Recourez-y pendant la migration d'une page qui compose déjà son champ ainsi : l'enveloppe prend un élément `input` arbitraire et n'importe quel mélange de boutons à icône et de glyphes ordinaires de chaque côté.
- Pour un champ que vous bâtiriez aujourd'hui, utilisez [Input](./input.md) ; pour un champ numérique, [NumberInput](./number-input.md), qui porte la même colonne de pas de queue.
- La mise en avant est un paquet de préréglages, pas une machine à états : `glow`, `glow_blur`, `glow_intensity` et `glow_color` sont figés au rendu.

## Importation

```rust
use hikari_components::*;          // InputWrapper, InputWrapperItem, InputWrapperSize, GlowBlur, GlowColor, GlowIntensity
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, Icon, MdiIcon
```

La forme Rust est une fonction ordinaire, `InputWrapper(InputWrapperProps { … })`. Dans `rsx!`, chaque prop peut être omise — une prop omise prend sa valeur par défaut. Les exemples ci-dessous omettent les importations que la page vient de montrer.

## Tailles et état

`size` règle le palier de boîte (`InputWrapperSize::Small`, `Medium` — par défaut — et `Large`) et, avec lui, la boîte des boutons à glyphe : 24, 32 et 40 pixels. `disabled` ajoute le marqueur désactivé de l'enveloppe, l'atténue, et désactive chaque bouton à glyphe dedans.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:12px;max-width:28rem",
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Small", style: "border:none;background:transparent;outline:none;width:100%" } }),
            size: InputWrapperSize::Small,
        }
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Medium", style: "border:none;background:transparent;outline:none;width:100%" } }),
        }
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Large", style: "border:none;background:transparent;outline:none;width:100%" } }),
            size: InputWrapperSize::Large,
        }
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Disabled", disabled: true, style: "border:none;background:transparent;outline:none;width:100%" } }),
            disabled: true,
        }
    }
}
```

## Groupes latéraux

`left` et `right` sont des listes d'`InputWrapperItem`. Chaque entrée est l'un des suivants :

- `InputWrapperItem::icon(icon)` — un affichage de glyphe ordinaire, toujours rendu comme un bouton à icône désactivé avec la mise en avant par défaut.
- `InputWrapperItem::button(icon, on_click)` — un bouton à icône vivant ; `button_with_color` ajoute une encre, `button_disabled` le rend mort.
- `InputWrapperItem::custom(element)` — n'importe quel nœud à vous, tel qu'un préfixe de texte ou une pastille.

Les entrées gardent leur ordre, et un groupe ne se rend que s'il a quelque chose dedans.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:12px;max-width:28rem",
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Magnify)],
            right: vec![
                InputWrapperItem::button(MdiIcon::Close, EventHandler::new(|_event: MouseEvent| {})),
                InputWrapperItem::custom(rsx! { span { class: "host-badge", "3" } }),
            ],
            input: Some(rsx! { input { placeholder: "With affordances", style: "border:none;background:transparent;outline:none;width:100%" } }),
        }
        InputWrapper {
            left: vec![InputWrapperItem::custom(rsx! { span { class: "host-prefix", "$" } })],
            right: vec![
                InputWrapperItem::button_with_color(MdiIcon::Check, EventHandler::new(|_event: MouseEvent| {}), "var(--hi-color-success-fg)".to_string()),
                InputWrapperItem::button_disabled(MdiIcon::ArrowRight),
            ],
            input: Some(rsx! { input { placeholder: "Amount", style: "border:none;background:transparent;outline:none;width:100%" } }),
        }
    }
}
```

## Mise en avant

Par défaut la boîte porte la mise en avant par défaut de l'hôte (`glow: true`). Poser `glow: false` l'abandonne et laisse la boîte bordée ordinaire ; sinon `glow_blur`, `glow_intensity` et `glow_color` choisissent le préréglage. `class` et `style` atterrissent sur la boîte elle-même, après la famille de classes fixe.

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:12px;max-width:28rem",
        InputWrapper {
            input: Some(rsx! { input { placeholder: "No highlight", style: "border:none;background:transparent;outline:none;width:100%" } }),
            glow: false,
        }
        InputWrapper {
            input: Some(rsx! { input { placeholder: "Primary, heavy", style: "border:none;background:transparent;outline:none;width:100%" } }),
            glow_blur: GlowBlur::Heavy,
            glow_color: GlowColor::Primary,
            glow_intensity: GlowIntensity::Bright,
        }
        InputWrapper {
            input: Some(rsx! { input { placeholder: "Ghost, light", style: "border:none;background:transparent;outline:none;width:100%" } }),
            glow_blur: GlowBlur::Light,
            glow_color: GlowColor::Ghost,
            glow_intensity: GlowIntensity::Soft,
            style: "max-width:24rem".to_string(),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propriétés** — `InputWrapper`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `left` | `Vec<InputWrapperItem>` | `[]` | — |
| `right` | `Vec<InputWrapperItem>` | `[]` | — |
| `input` | `Option<Element>` | `None` | — |
| `size` | `InputWrapperSize` | `InputWrapperSize::Medium` | — |
| `disabled` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `glow` | `bool` | `true` | — |
| `glow_blur` | `GlowBlur` | `GlowBlur::Medium` | — |
| `glow_intensity` | `GlowIntensity` | `GlowIntensity::Soft` | — |
| `glow_color` | `GlowColor` | `GlowColor::Ghost` | — |

<!-- api:end -->

## Notes

- L'enveloppe est une coquille, pas un champ : elle ne tient aucune valeur, n'émet aucun changement et ne valide rien. L'état que votre champ montre doit vivre dans l'élément que vous passez comme `input`.
- Chaque élément est rendu comme un bouton à icône, y compris les entrées `icon`, qui sont toujours désactivées pour se lire comme des glyphes d'affichage seul.
- `disabled` se propage : l'enveloppe se marque elle-même et désactive chaque bouton à glyphe qu'elle rend ; l'élément `input` que vous passez est à vous de désactiver.
- Les entrées `custom` sont insérées telles quelles et ne participent ni à la sémantique de bouton de l'enveloppe ni à son dimensionnement.
- Les exemples passent leur propre `<input>` non stylé : l'enveloppe ne style pas l'élément qu'on lui remet.

## Accessibilité

- L'enveloppe n'ajoute aucune sémantique propre ; le nom accessible du champ doit venir de l'élément que vous passez ou d'une légende hors de l'enveloppe.
- Les boutons à icône ont besoin d'un nom : cette surface rend ses boutons à glyphe sans `aria-label`, donc un hôte qui compte sur les lecteurs d'écran devrait envelopper ses actions dans des entrées `custom` avec des libellés explicites, ou passer aux slots d'affixe d'[Input](./input.md).
- Les entrées `icon` sont des boutons désactivés — de la décoration avec un rôle de bouton — donc gardez-les hors du sens : préférez un élément `custom` pour un glyphe vraiment non interactif.
- `disabled` sur l'enveloppe atténue la boîte mais n'atteint que les boutons à glyphe ; un `input` passé garde son propre état actif sauf si vous le désactivez.

## Composants associés

- [Input](./input.md) — le champ textuel actuel : boîte, légende, indication, ligne d'erreur et slots d'affixe.
- [NumberInput](./number-input.md) — le champ numérique avec sa colonne de pas en queue.
- [SearchInput](./search-input.md) — le champ de recherche nu.
