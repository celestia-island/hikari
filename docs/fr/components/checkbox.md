---
title: Checkbox Case à cocher
icon: square-check-big
component:
  layer: layer1
  group: choice-controls
  order: 10
  vue: HkCheckbox
  rust: Checkbox
---

# Checkbox Case à cocher

`HkCheckbox` est le choix indépendant marche/arrêt : une boîte carrée avec un glyphe de coche, une légende facultative, et un troisième état — indéterminé — qui dessine un tiret pour « certains des éléments ci-dessous sont sélectionnés ». Il est exclusivement contrôlé : l'hôte passe `modelValue` et écoute `update:modelValue`. Le même composant rend aussi la variante ronde (`type="radio"`), qui est une ligne d'un ensemble de boutons radio.

- Pour un choix qui exclut ses voisins — exactement un d'un ensemble —, utilisez [HkRadio](./radio.md), qui possède tout le groupe et ses options.
- Pour un réglage qui prend effet aussitôt, sans soumission de formulaire, utilisez [HkSwitch](./switch.md).
- Pour une valeur numérique choisie le long d'un intervalle, utilisez [HkSlider](./slider.md) ou le champ à pas [HkNumberInput](./number-input.md).

## Importation

```tsx
import { HkCheckbox } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Checkbox, CheckboxSize, CheckboxType
use hikari_components::prelude::*; // rsx!, VNode
```

La forme Rust est une fonction ordinaire, `Checkbox(CheckboxProps { … })`. Vue appelle l'état `modelValue`, un `boolean` qui sert aussi de marqueur tri-état (`null` rend le tiret) ; le miroir Rust le scinde en deux drapeaux, `checked` et `indeterminate`, parce qu'un `bool` Rust ne peut pas porter `null`.

## Cochée, décochée et indéterminée

`modelValue` est tout l'état : `true` dessine le glyphe de coche, `false` dessine une boîte vide, et `null` dessine le tiret indéterminé. Un clic sur le tiret rapporte `true` — le navigateur efface le tiret et coche la boîte — si bien que le même contrôle peut représenter « toutes les lignes ci-dessous » et se résoudre lui-même. Dans le miroir Rust, cette première boîte est le couple `checked: false` / `indeterminate: true`. L'exemple Vue ci-dessous est actif : cliquez sur les boîtes pour voir l'état suivre le clic.

`HkCheckbox` déclare `modelValue` comme prop `Boolean`, si bien que la branche `null` est un état d'exécution plutôt qu'un type TypeScript déclaré ; un hôte qui pilote le tiret garde son propre état `boolean | null` et le passe. Les exemples de la page restent sur le type déclaré.

```hikari tsx
import { HkCheckbox } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };
const all = ref(false);

export default () => (
  <div style={column}>
    <HkCheckbox
      modelValue={all.value}
      onUpdate:modelValue={(value) => (all.value = value)}
      label="Select every row"
    />
    <HkCheckbox modelValue={false} label="Unchecked" />
    <HkCheckbox modelValue={true} label="Checked" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Checkbox {
            indeterminate: true,
            label: Some("Select every row".to_string()),
        }
        Checkbox {
            checked: false,
            label: Some("Unchecked".to_string()),
        }
        Checkbox {
            checked: true,
            label: Some("Checked".to_string()),
        }
    }
}
```

## Tailles et variante radio

`size` — `sm` / `md` (par défaut) / `lg` — met à l'échelle la boîte, le glyphe et la légende ensemble. `type="radio"` échange la boîte carrée et son glyphe de coche contre une boîte ronde avec un point, et `indeterminate` est ignoré sur cette branche : un bouton radio n'a pas de troisième état.

```hikari tsx
import { HkCheckbox } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkCheckbox modelValue={true} size="sm" label="Small" />
    <HkCheckbox modelValue={true} label="Medium, the default" />
    <HkCheckbox modelValue={true} size="lg" label="Large" />
    <HkCheckbox modelValue={true} type="radio" label="A round box" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Checkbox {
            checked: true,
            size: CheckboxSize::Sm,
            label: Some("Small".to_string()),
        }
        Checkbox {
            checked: true,
            label: Some("Medium, the default".to_string()),
        }
        Checkbox {
            checked: true,
            size: CheckboxSize::Lg,
            label: Some("Large".to_string()),
        }
        Checkbox {
            checked: true,
            input_type: CheckboxType::Radio,
            label: Some("A round box".to_string()),
        }
    }
}
```

## Désactivation, légende et changement

`disabled` atténue le contrôle, le sort de l'ordre de tabulation et fait taire le changement : un clic ne rapporte rien. La légende est `label`, et le slot par défaut l'emporte sur elle quand un appelant a besoin de balisage plutôt que de texte — le même ordre que le miroir Rust garde entre `label` et son élément `children`. Chaque bascule acceptée émet `update:modelValue` avec l'état coché que le navigateur rapporte désormais ; câblez-y votre propre état.

Les exemples Rust de cette section attachent un gestionnaire d'événement ; les barrières s'exécutent sans navigateur, donc la sortie est la capture rendue.

```hikari tsx
import { HkCheckbox } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkCheckbox modelValue={true} label="Email me about releases" onUpdate:modelValue={() => undefined} />
    <HkCheckbox modelValue={true} disabled label="Disabled, and stays that way" />
    <HkCheckbox modelValue={false}>
      <span>I accept the <strong>terms</strong></span>
    </HkCheckbox>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Checkbox {
            checked: true,
            label: Some("Email me about releases".to_string()),
            on_change: Some(EventHandler::new(|_checked: bool| {})),
        }
        Checkbox {
            checked: true,
            disabled: true,
            label: Some("Disabled, and stays that way".to_string()),
        }
        Checkbox {
            children: rsx! {
                span { "I accept the " strong { "terms" } }
            },
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `type` | <code>String as PropType&lt;"checkbox" &#124; "radio"&gt;</code> | `"checkbox"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `boolean` |

### Rust

**Propriétés** — `Checkbox`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `checked` | `bool` | `false` | Controlled checked state (Vue: `modelValue`, default `false`). |
| `indeterminate` | `bool` | `false` | Controlled indeterminate marker (Vue: `modelValue === null`). |
| `disabled` | `bool` | `false` | — |
| `input_type` | `CheckboxType` | `CheckboxType::Checkbox` | Native input kind (Vue: `type`). |
| `size` | `CheckboxSize` | `CheckboxSize::Md` | — |
| `label` | `Option<String>` | `None` | Label text; the default slot (`children`) wins over it when present. |
| `on_change` | `Option<EventHandler<bool>>` | `None` | Emitted with the checked state after a toggle; a no-op while disabled. |
| `children` | `Element` | `(empty)` | Rich label content (Vue: the default slot). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<label>`. |
| `style` | `String` | `""` | — |

<!-- api:end -->

## Accessibilité

- La racine est un `<label>` et l'`<input type="checkbox">` natif se trouve à l'intérieur, si bien qu'un clic n'importe où sur la légende ou la boîte active le contrôle, et la légende est son nom accessible sans câblage d'`id`.
- L'input possède le rôle et l'état coché ; le composant n'ajoute aucun `aria-checked` propre, parce que cela annoncerait l'état deux fois.
- L'état indéterminé est le drapeau `indeterminate` propre au navigateur sur l'input ; le tiret est dessiné à côté et n'est pas un second état à décrire.
- `disabled` utilise l'attribut natif, donc le contrôle quitte l'ordre de tabulation et est annoncé comme indisponible.
- L'anneau de focus est dessiné sur la boîte depuis le `:focus-visible` de l'input imbriqué, si bien que le focus clavier est visible même si l'input est transparent.

## Composants associés

- [HkRadio](./radio.md) — le frère à choix unique, une ligne par option avec un groupe autour d'elles.
- [HkSwitch](./switch.md) — le réglage marche/arrêt immédiat.
- [HkSlider](./slider.md) — un choix le long d'un intervalle numérique.
- [HkFormField](./form-field.md) — l'enveloppe de légende et de message pour un contrôle qui a besoin d'une ligne de libellé.
