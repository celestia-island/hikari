---
title: NumberSteppers Pas à pas numérique
icon: chevrons-up-down
component:
  layer: layer1
  group: text-inputs
  order: 140
  rust: NumberSteppers
---

# NumberSteppers Pas à pas numérique

`NumberSteppers` est la colonne de pas à deux boutons que les champs numériques de hikari rendent à leur bord de queue : un chevron haut et un chevron bas dans une seule pile, dimensionnés avec le champ. Il est sans état — c'est l'hôte qui possède la valeur — et sa seule sortie est une intention de pas.

- Montez-le vous-même quand vous bâtissez un champ numérique et voulez la même affordance que celle qu'utilise le champ numérique de la crate.
- Les deux boutons restent hors de l'ordre de tabulation (`tabindex="-1"`) : les utilisateurs au clavier avancent par les flèches natives du champ, la colonne est l'affordance du pointeur.
- La source Vue de ce composant est livrée non exportée depuis le barillet du paquet, si bien que cette page n'a pas d'onglet Vue.

## Importation

```rust
use hikari_components::*;          // NumberSteppers, NumberInputSize, NumberStepperDirection
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

La forme Rust est une fonction ordinaire, `NumberSteppers(NumberSteppersProps { … })`. Dans `rsx!`, chaque paramètre peut être omis — un paramètre omis prend sa valeur par défaut.

## Tailles

`size` monte sur la racine de la pile comme modificateur et correspond aux paliers du champ numérique : `NumberInputSize::Small`, `Medium` (par défaut) et `Large`. Les chevrons se peignent toujours à 14 px ; les règles par taille de la feuille règlent la boîte des boutons.

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { size: NumberInputSize::Small }
            span { "Small" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { size: NumberInputSize::Medium }
            span { "Medium" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { size: NumberInputSize::Large }
            span { "Large" }
        }
    }
}
```

## Bornes

`can_up` et `can_down` (tous deux `true` par défaut) disent si une direction a encore de la place. Une direction dont la borne est atteinte rend son bouton désactivé, et une pression dessus n'émet rien ; `disabled` sur la colonne grise les deux. Chaque direction ne lit que sa propre borne.

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { can_up: false }
            span { "At the maximum" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { can_down: false }
            span { "At the minimum" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { disabled: true }
            span { "Disabled" }
        }
    }
}
```

## Pas et cadence de maintien

`on_step` se déclenche avec un `NumberStepperDirection` — `Up` ou `Down` — une fois par clic. Maintenir au-delà d'un délai d'armement de 300 ms et la colonne se répète toutes les 50 ms ; un maintien qui a atteint la phase de répétition avale son clic de relâchement, si bien qu'une suite maintenue livre exactement le nombre de pas qu'elle a battus, sans le pas supplémentaire. Un maintien meurt aussi à l'instant où la borne de sa direction tombe en cours de maintien. Seul le bouton primaire arme un maintien, et quitter le bouton l'annule.

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { on_step: Some(EventHandler::new(|_direction: NumberStepperDirection| {})) }
            span { "Emits up / down" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers {
                size: NumberInputSize::Large,
                on_step: Some(EventHandler::new(|_direction: NumberStepperDirection| {})),
            }
            span { "Large, emits up / down" }
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propriétés** — `NumberSteppers`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `can_up` | `bool` | `true` | Vue: `canUp`, default `true`. |
| `can_down` | `bool` | `true` | Vue: `canDown`, default `true`. |
| `disabled` | `bool` | `false` | — |
| `size` | `NumberInputSize` | `NumberInputSize::Medium` | Size step (`hk-number-input-steppers-{size}`), Vue default `md`. |
| `on_step` | `Option<EventHandler<NumberStepperDirection>>` | `None` | Vue: the `step` emit — once per click, once per repeat tick. |
| `class` | `String` | `""` | Vue attribute fallthrough, appended after the fixed class family. |

<!-- api:end -->

## Notes

- La colonne est contrôlée : elle ne tient jamais de valeur et n'en borne jamais une. C'est l'hôte qui nomme la valeur, qui décide si une direction a encore de la place (c'est ce que sont `can_up` / `can_down`) et qui re-rend.
- Les deux boutons se nomment dans le miroir Rust (`aria-label="Increase"` / `"Decrease"`) ; les glyphes restent `aria-hidden`. C'est une amélioration documentée par rapport à la forme Vue, dont les deux boutons ne sont pas libellés (le svg lucide est `aria-hidden`), si bien qu'un lecteur d'écran y annonce deux boutons sans nom.
- Un seul maintien vit à la fois, parce qu'un seul bouton tient un pointeur. Le drapeau de répétition est partagé par les deux directions, comme l'est le drapeau par instance de la forme Vue.
- Un hôte sans opérations de minuteur n'a simplement pas de cadence — un clic fait encore un pas, donc l'affordance dégénère en clic seul au lieu de se bloquer.
- La source Vue de ce composant est livrée non exportée depuis le barillet du paquet, si bien que cette page n'a pas d'onglet Vue.

## Accessibilité

- Les boutons sont des `<button type="button">` avec des noms accessibles explicites, si bien qu'un lecteur d'écran annonce un but plutôt que deux boutons sans nom.
- Les deux boutons portent `tabindex="-1"` : le chemin clavier est celui des flèches haut / bas du champ lui-même, que tout hôte garde comme vraie sémantique numérique.
- Une direction à sa borne rend l'attribut natif `disabled`, si bien que les technologies d'assistance lisent le bouton mort au lieu que la pression soit silencieusement ignorée.

## Composants associés

- [NumberInput](./number-input.md) — le champ numérique encadré, avec la colonne de pas déjà montée.
- [Input](./input.md) — le champ textuel général et son mode numérique.
- [PasswordSurface](./password-surface.md) — l'autre surface de champ à affordance de queue.
