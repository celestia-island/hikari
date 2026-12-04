---
title: NumberInput Champ numérique
icon: hash
component:
  layer: layer1
  group: text-inputs
  order: 40
  vue: HkNumberInput
  rust: NumberInput
---

# NumberInput Champ numérique

`HkNumberInput` est le champ numérique encadré : un élément natif `type="number"` avec des affixes de préfixe et de suffixe dans le champ, borné par `min` / `max` et gardé par la colonne partagée `HkNumberSteppers` à droite. Les valeurs sont bornées aux limites déclarées et ne sont jamais alignées sur la grille de pas. Recourez-y pour des quantités, des comptes, des prix en unités entières — tout ce qu'un utilisateur ajuste de un en un.

- Pour une saisie libre qui se trouve avoir l'air numérique, utilisez [HkInput](./input.md).
- Pour un sélecteur à curseur avec un intervalle visible, utilisez plutôt la famille des curseurs.
- Pour un champ monétaire avec masque de devise, enveloppez [HkInput](./input.md) avec un suffixe et votre propre analyseur.

## Importation

```tsx
import { HkNumberInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // NumberInput, NumberInputSize, NumberStepperDirection
use hikari_components::prelude::*; // rsx!, VNode
```

La forme Rust est une fonction ordinaire, `NumberInput(NumberInputProps { … })`. Une différence de nommage : Vue appelle la valeur `modelValue` (un prop obligatoire), le miroir Rust l'appelle `value: f64` et lui donne `0.0` par défaut pour que la structure de props reste constructible par `Default`.

## Bornes et pas

`min` et `max` bornent tous les chemins — la frappe, la colonne ± et les flèches natives — et chacun ferme aussi son extrémité de la colonne : à `max`, le bouton haut grise, à `min`, le bouton bas. `step` est à la fois la quantité dont chaque pression déplace et l'attribut natif `step`.

```hikari tsx
import { HkNumberInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "280px" };
const seats = ref(25);

export default () => (
  <div style={column}>
    <HkNumberInput
      modelValue={seats.value}
      onUpdate:modelValue={(value) => (seats.value = value)}
      min={0}
      max={100}
      step={1}
      label="Seats"
    />
    <span>Seats booked: {seats.value}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:280px",
        NumberInput {
            value: 25.0,
            min: Some(0.0),
            max: Some(100.0),
            step: 1.0,
            label: Some("Seats".to_string()),
            id: Some("seats".to_string()),
        }
    }
}
```

## Affixes et tailles

`prefix` et `suffix` rendent du texte dans le champ, centré en flex de part et d'autre de l'input ; en Vue, les slots `#prefix` / `#suffix` l'emportent sur les props de texte. `size` — `sm` / `md` / `lg` — est partagé avec la colonne de pas à pas pour que le champ et ses boutons restent un seul bloc.

Le miroir Rust prend les deux mêmes affixes en props de texte plus les props de slot `prefix_slot` / `suffix_slot`, qui l'emportent dans le même ordre.

```hikari tsx
import { HkNumberInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "280px" };

export default () => (
  <div style={column}>
    <HkNumberInput modelValue={12} min={0} label="Quantity" suffix="pcs" />
    <HkNumberInput modelValue={128} min={0} max={999} step={10} label="Weight" suffix="kg" size="sm" />
    <HkNumberInput modelValue={480} min={0} step={4} label="Price" prefix="¥" size="lg" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:280px",
        NumberInput {
            value: 12.0,
            min: Some(0.0),
            label: Some("Quantity".to_string()),
            suffix: Some("pcs".to_string()),
        }
        NumberInput {
            value: 128.0,
            min: Some(0.0),
            max: Some(999.0),
            step: 10.0,
            label: Some("Weight".to_string()),
            suffix: Some("kg".to_string()),
            size: NumberInputSize::Small,
        }
        NumberInput {
            value: 480.0,
            min: Some(0.0),
            step: 4.0,
            label: Some("Price".to_string()),
            prefix: Some("¥".to_string()),
            size: NumberInputSize::Large,
        }
    }
}
```

## États et bornes

Un champ désactivé atténue la boîte, les affixes et toute la colonne de pas à pas d'un coup, si bien que rien ne s'y lit comme pressable. Un champ tenu à une borne n'affiche qu'une moitié active de la colonne.

```hikari tsx
import { HkNumberInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "280px" };

export default () => (
  <div style={column}>
    <HkNumberInput modelValue={4} disabled label="Disabled" />
    <HkNumberInput modelValue={10} min={0} max={10} label="At the maximum" />
    <HkNumberInput modelValue={0} min={0} max={10} label="At the minimum" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:280px",
        NumberInput { value: 4.0, disabled: true, label: Some("Disabled".to_string()) }
        NumberInput {
            value: 10.0,
            min: Some(0.0),
            max: Some(10.0),
            label: Some("At the maximum".to_string()),
        }
        NumberInput {
            value: 0.0,
            min: Some(0.0),
            max: Some(10.0),
            label: Some("At the minimum".to_string()),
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
| `modelValue` | `Number` | `0` | — |
| `min` | `Number` | `undefined` | — |
| `max` | `Number` | `undefined` | — |
| `step` | `Number` | `1` | — |
| `disabled` | `Boolean` | `false` | — |
| `placeholder` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `id` | `String` | `undefined` | — |
| `prefix` | `String` | `undefined` | — |
| `suffix` | `String` | `undefined` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `number` |

### Rust

**Propriétés** — `NumberInput`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | Controlled value (Vue: `modelValue`, default 0). |
| `min` | `Option<f64>` | `None` | Lower bound; also the decrement dead end (Vue default `undefined`). |
| `max` | `Option<f64>` | `None` | Upper bound; also the increment dead end (Vue default `undefined`). |
| `step` | `f64` | `1.0` | Step size used by the ± column and the native `step` attribute. |
| `disabled` | `bool` | `false` | — |
| `placeholder` | `Option<String>` | `None` | Native placeholder; `None` renders no attribute. |
| `label` | `Option<String>` | `None` | Caption above the box (Vue: `label`); empty means "no caption". |
| `prefix` | `Option<String>` | `None` | In-field affix text before the input (Vue: `prefix`). |
| `suffix` | `Option<String>` | `None` | In-field affix text after the input (Vue: `suffix`). |
| `prefix_slot` | `Option<Element>` | `None` | Vue: the `#prefix` slot — wins over `NumberInputProps::prefix`. |
| `suffix_slot` | `Option<Element>` | `None` | Vue: the `#suffix` slot — wins over `NumberInputProps::suffix`. |
| `size` | `NumberInputSize` | `NumberInputSize::Medium` | Size step (`hk-number-input-{size}`), shared with the step column. |
| `id` | `Option<String>` | `None` | Element id; when present, the caption's `for` points at the field and the field carries the id (delta &#91;D&#93; — Vue leaves the caption unbound). |
| `class` | `String` | `""` | Host class appended last (Vue attribute fallthrough). |
| `style` | `String` | `""` | Host style attribute (Vue attribute fallthrough). |
| `oninput` | `Option<EventHandler<f64>>` | `None` | Vue's `update:modelValue` — live, per keystroke and per step. |
| `onchange` | `Option<EventHandler<f64>>` | `None` | Commit channel (delta &#91;D&#93;): the field's native `change` (blur / Enter) and every step click, with the same clamped value as `oninput`. |

<!-- api:end -->

## Accessibilité

- Le champ est un `<input type="number">` natif : les technologies d'assistance l'annoncent comme un bouton de pas, les flèches le font avancer nativement et les boutons de pas natifs sont cachés par la feuille de style. Une valeur vide se lit `0`, comme le `Number("")` de JavaScript.
- La légende est liée : Vue génère l'identifiant du champ avec `useId()` quand `id` est omis, et le miroir Rust émet `for={id}` et l'`id` propre au champ quand l'hôte en passe un. Passez `label` plutôt qu'un texte voisin détaché pour que le nom reste attaché.
- Les deux boutons de pas sont de vrais boutons possédés par `HkNumberSteppers`, et ils se rendent grisés en bout de course au lieu de disparaître — une borne est visible avant d'être atteinte.
- En Rust, le miroir scinde l'émission unique de Vue : `oninput` se déclenche à chaque valeur acceptée, `onchange` seulement à la validation (perte de focus, Entrée ou pression sur un pas), les deux portant la même valeur bornée.

## Composants associés

- [HkInput](./input.md) — le champ textuel général, avec une variante numérique qui abandonne la colonne de pas à pas.
- [HkSearchInput](./search-input.md) — le champ de recherche nu.
- [HkPhoneInput](./phone-input.md) — le champ téléphone avec une puce d'indicatif.
- [HkOtpInput](./otp-input.md) — le champ de code à usage unique.
