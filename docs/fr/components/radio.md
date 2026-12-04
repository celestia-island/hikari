---
title: Radio Bouton radio
icon: circle-dot
component:
  layer: layer1
  group: choice-controls
  order: 20
  vue: HkRadio
  rust: RadioGroup
---

# Radio Bouton radio

`HkRadio` est le groupe à choix unique : il reçoit un tableau `options`, dessine une ligne par option et rapporte la valeur choisie par `update:modelValue`. Une seule ligne peut être sélectionnée, et `null` signifie rien encore — la forme dont un formulaire a besoin avant que l'utilisateur ait répondu. Le groupe possède les lignes, il n'y a donc pas de bouton radio autonome à placer soi-même.

- Pour un choix qui n'exclut pas ses voisins — n'importe quel nombre peut être actif —, utilisez [HkCheckbox](./checkbox.md).
- Pour un réglage qui prend effet aussitôt, sans soumission de formulaire, utilisez [HkSwitch](./switch.md).
- Pour une longue liste de valeurs mutuellement exclusives, un sélecteur ou une saisie assistée est plus convivial qu'un mur de lignes radio ; voir les pages de saisie de texte à partir de [HkInput](./input.md).

## Importation

```tsx
import { HkRadio } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // RadioGroup, RadioOption, RadioDirection, RadioSize
use hikari_components::prelude::*; // rsx!, VNode
```

La forme Rust est une fonction ordinaire, et son nom ne correspond pas à celui de Vue : `RadioGroup(RadioGroupProps { … })`. Vue appelle la sélection `modelValue` (`null` quand rien n'est choisi) ; le miroir Rust l'appelle `value: Option<String>`, si bien que `None` est ce même état « rien de choisi ».

## Options et valeur sélectionnée

`options` est obligatoire et ordonné : chaque entrée porte une `value`, un `label` et un `disabled` propre facultatif. `modelValue` nomme l'option sélectionnée par sa valeur, et une ligne déjà sélectionnée n'émet rien quand on clique dessus — le bouton radio natif ne déclenche un changement que quand il devient coché. La capture ci-dessous montre deux groupes, l'un avec un choix et l'autre encore sans réponse.

L'exemple Vue est actif : cliquez une ligne pour déplacer la sélection.

```hikari tsx
import { HkRadio } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "360px" };
const transit = ref<string | number | null>(null);

export default () => (
  <div style={column}>
    <HkRadio
      modelValue={transit.value}
      onUpdate:modelValue={(value) => (transit.value = value)}
      options={[
        { value: "rail", label: "Rail" },
        { value: "coach", label: "Coach" },
        { value: "flight", label: "Flight" },
      ]}
      aria-label="How do you get there?"
    />
    <span>Chosen: {transit.value ?? "nothing yet"}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;max-width:360px",
        RadioGroup {
            value: Some("coach".to_string()),
            options: vec![
                RadioOption::new("rail", "Rail"),
                RadioOption::new("coach", "Coach"),
                RadioOption::new("flight", "Flight"),
            ],
        }
    }
}
```

## Direction et taille

`direction` vaut `horizontal` (par défaut) ou `vertical` ; il ne règle que la direction flex du groupe et son retour à la ligne, si bien qu'une longue liste d'options passe à la ligne au lieu de déborder. `size` — `sm` / `md` (par défaut) / `lg` — met à l'échelle l'espace, la boîte et la légende d'un même palier.

```hikari tsx
import { HkRadio } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkRadio modelValue="daily" direction="vertical" options={[
      { value: "hourly", label: "Hourly" },
      { value: "daily", label: "Daily" },
    ]} />
    <HkRadio modelValue="daily" size="sm" options={[{ value: "hourly", label: "Hourly" }, { value: "daily", label: "Daily" }]} />
    <HkRadio modelValue="daily" size="lg" options={[{ value: "hourly", label: "Hourly" }, { value: "daily", label: "Daily" }]} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;max-width:320px",
        RadioGroup {
            value: Some("daily".to_string()),
            direction: RadioDirection::Vertical,
            options: vec![
                RadioOption::new("hourly", "Hourly"),
                RadioOption::new("daily", "Daily"),
            ],
        }
        RadioGroup {
            value: Some("daily".to_string()),
            size: RadioSize::Sm,
            options: vec![
                RadioOption::new("hourly", "Hourly"),
                RadioOption::new("daily", "Daily"),
            ],
        }
        RadioGroup {
            value: Some("daily".to_string()),
            size: RadioSize::Lg,
            options: vec![
                RadioOption::new("hourly", "Hourly"),
                RadioOption::new("daily", "Daily"),
            ],
        }
    }
}
```

## Désactivation de lignes et du groupe entier

`disabled` met tout le groupe hors jeu ; le `disabled` propre à une option ne désactive que cette ligne, et les deux se combinent par OU, si bien qu'un drapeau au niveau du groupe l'emporte sur une ligne qui serait autrement sélectionnable. Une ligne désactivée est atténuée, sautée par le clavier et n'émet rien.

```hikari tsx
import { HkRadio } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkRadio modelValue="team" options={[
      { value: "solo", label: "Solo" },
      { value: "team", label: "Team" },
      { value: "enterprise", label: "Enterprise, on request", disabled: true },
    ]} />
    <HkRadio modelValue="team" disabled options={[{ value: "solo", label: "Solo" }, { value: "team", label: "Team" }]} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;max-width:320px",
        RadioGroup {
            value: Some("team".to_string()),
            options: vec![
                RadioOption::new("solo", "Solo"),
                RadioOption::new("team", "Team"),
                RadioOption {
                    value: "enterprise".to_string(),
                    label: "Enterprise, on request".to_string(),
                    disabled: true,
                },
            ],
        }
        RadioGroup {
            value: Some("team".to_string()),
            disabled: true,
            options: vec![
                RadioOption::new("solo", "Solo"),
                RadioOption::new("team", "Team"),
            ],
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
| `modelValue` | <code>[String, Number] as PropType&lt;string &#124; number &#124; null&gt;</code> | `null` | — |
| `options` | `Array as PropType<HkRadioOption[]>` | — | ✓ |
| `disabled` | `Boolean` | `false` | — |
| `direction` | <code>String as PropType&lt;"horizontal" &#124; "vertical"&gt;</code> | `"horizontal"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | <code>string &#124; number</code> |

### Rust

**Propriétés** — `RadioGroup`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `value` | `Option<String>` | `None` | The selected option's value (Vue: `modelValue`, default `null`). |
| `options` | `Vec<RadioOption>` | `[]` | The rows, in render order (Vue: `options`, required). |
| `disabled` | `bool` | `false` | Group-wide disable; a row's own `disabled` is OR-ed with it. |
| `direction` | `RadioDirection` | `RadioDirection::Horizontal` | — |
| `size` | `RadioSize` | `RadioSize::Md` | — |
| `on_change` | `Option<EventHandler<String>>` | `None` | Emitted with the chosen option's value (never for the current one). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |
| `style` | `String` | `""` | — |

<!-- api:end -->

## Accessibilité

- Chaque option est un `<label>` qui enveloppe son `<input type="radio">` natif, si bien que le texte de légende nomme la ligne et qu'un clic n'importe où sur la ligne la sélectionne.
- Les lignes ne partagent aucun attribut `name`, si bien que le navigateur ne les groupe pas nativement ; c'est le `modelValue` du composant qui rend l'ensemble exclusif. Gardez la valeur dans votre machine à états plutôt que de compter sur le groupement natif du formulaire.
- L'input natif possède le rôle et l'état coché, et le composant n'ajoute aucun `aria-*` propre.
- `options` n'a pas de nom de groupe ; donnez au groupe environnant un nom accessible depuis votre propre balisage (un `fieldset` avec un `legend`, ou un conteneur libellé) quand le choix compte.
- Une ligne désactivée utilise l'attribut natif, donc elle quitte l'ordre clavier et est annoncée comme indisponible.

## Composants associés

- [HkCheckbox](./checkbox.md) — le choix indépendant marche/arrêt qui peut être sélectionné aux côtés de ses voisins.
- [HkSwitch](./switch.md) — le réglage marche/arrêt immédiat.
- [HkSlider](./slider.md) — un choix le long d'un intervalle numérique.
- [HkFormField](./form-field.md) — l'enveloppe de légende et de message pour un groupe qui a besoin d'une ligne de libellé.
