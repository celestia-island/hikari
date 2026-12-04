---
title: PhoneInput Champ téléphone
icon: phone
component:
  layer: layer1
  group: text-inputs
  order: 50
  vue: HkPhoneInput
  rust: PhoneInput
---

# PhoneInput Champ téléphone

`HkPhoneInput` est le champ de numéro de téléphone avec une puce d'indicatif de pays collée à son bord gauche. La puce ouvre une liste de pays consultable, le numéro lui-même n'est que la partie nationale, et le champ assainit ce qu'il accepte : les chiffres, les espaces et les tirets survivent, tout le reste (un `+86` collé, des parenthèses, des lettres égarées) est écarté. Quitter le champ émet la forme E.164 composée.

- Pour une adresse, un identifiant ou tout autre texte libre, utilisez [HkInput](./input.md).
- Pour un code de vérification à six chiffres envoyé sur un téléphone, utilisez [HkOtpInput](./otp-input.md).
- Si le pays est fixé par le déploiement, un `HkInput` avec un préfixe `+86` suffit.

## Importation

```tsx
import { HkPhoneInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PhoneInput, DialCodeEntry, DIAL_CODES
use hikari_components::prelude::*; // rsx!, VNode
```

La forme Rust est une fonction ordinaire, `PhoneInput(PhoneInputProps { … })`. Son catalogue de pays est `DIAL_CODES` sauf si `countries` le remplace, et le libellé de sa puce est `dial_code`.

## Lignes de formulaire

`modelValue` n'est que le numéro national — jamais l'indicatif — si bien qu'une valeur stockée reste valide quand le pays change. `dialCode` accepte toute forme (`"+86"`, `"86"`, `"0086"`) et n'est normalisé que pour la correspondance, donc un aller-retour `v-model` garde la graphie de l'appelant. `label`, `hint` et `error` viennent directement de [HkInput](./input.md), dont ce champ imbrique l'enveloppe.

```hikari tsx
import { HkPhoneInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const national = ref("");

export default () => (
  <div style={column}>
    <HkPhoneInput
      modelValue={national.value}
      onUpdate:modelValue={(value) => (national.value = value)}
      dialCode="+86"
      placeholder="138 1234 5678"
      label="Mobile number"
      hint="A code arrives by SMS."
      required
    />
    <HkPhoneInput
      modelValue=""
      dialCode="+852"
      label="Mobile number"
      error="That number is not reachable."
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        PhoneInput {
            model_value: String::new(),
            dial_code: "+86".to_string(),
            placeholder: Some("138 1234 5678".to_string()),
            label: Some("Mobile number".to_string()),
            hint: Some("A code arrives by SMS.".to_string()),
            required: true,
        }
        PhoneInput {
            model_value: String::new(),
            dial_code: "+852".to_string(),
            label: Some("Mobile number".to_string()),
            error: Some("That number is not reachable.".to_string()),
        }
    }
}
```

## Tailles, lecture seule et désactivation

`size` suit le champ imbriqué : `sm` / `md` / `lg`. `disabled` et `readonly` atteignent à la fois le champ et la puce — un destinataire en lecture seule affiche un numéro qui doit être copié tel quel, et son pays ne peut pas davantage être changé.

```hikari tsx
import { HkPhoneInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkPhoneInput modelValue="" dialCode="+1" size="sm" placeholder="Small" />
    <HkPhoneInput modelValue="138 1234 5678" dialCode="+86" readonly label="Read-only" hint="Copied from the order." />
    <HkPhoneInput modelValue="138 1234 5678" dialCode="+86" disabled label="Disabled" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        PhoneInput {
            dial_code: "+1".to_string(),
            size: InputSize::Small,
            placeholder: Some("Small".to_string()),
        }
        PhoneInput {
            model_value: "138 1234 5678".to_string(),
            dial_code: "+86".to_string(),
            readonly: true,
            label: Some("Read-only".to_string()),
            hint: Some("Copied from the order.".to_string()),
        }
        PhoneInput {
            model_value: "138 1234 5678".to_string(),
            dial_code: "+86".to_string(),
            disabled: true,
            label: Some("Disabled".to_string()),
        }
    }
}
```

## Le catalogue de pays

`countries` limite la liste — un déploiement limité à la Chine continentale passe une seule ligne, et le catalogue livré (`DIAL_CODES`, la Chine en premier) est la valeur par défaut. La puce affiche le code `+…` canonique du pays résolu plus un caret ; choisir une ligne émet l'indicatif, émet le changement composé et, en Vue, redonne le focus au champ numérique pour que choisir puis taper n'exige pas un second appui. Le miroir Rust ne peut pas déplacer le focus, il rapporte donc la demande par le couple contrôlé `open` / `on_open_change`.

```hikari tsx
import { HkPhoneInput, type DialCodeEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const mainland: DialCodeEntry[] = [
  { iso: "cn", dial: "86", en: "China", zh: "中华人民共和国" },
  { iso: "hk", dial: "852", en: "Hong Kong (China)", zh: "中国香港" },
];

export default () => (
  <div style={column}>
    <HkPhoneInput modelValue="" dialCode="+86" countries={mainland} label="Scoped catalog" />
    <HkPhoneInput modelValue="" dialCode="+86" label="The full catalog" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        PhoneInput {
            dial_code: "+86".to_string(),
            countries: Some(vec![
                DialCodeEntry::new("cn", "86", "China", "中华人民共和国"),
                DialCodeEntry::new("hk", "852", "Hong Kong (China)", "中国香港"),
            ]),
            label: Some("Scoped catalog".to_string()),
        }
        PhoneInput {
            dial_code: "+86".to_string(),
            label: Some("The full catalog".to_string()),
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
| `modelValue` | `String` | `""` | — |
| `dialCode` | `String` | `"+86"` | — |
| `countries` | `Array as PropType<readonly DialCodeEntry[]>` | `() => DIAL_CODES` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `Boolean` | `false` | — |
| `readonly` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `label` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `required` | `Boolean` | `false` | — |
| `name` | `String` | `undefined` | — |
| `submitOnEnter` | `Function as PropType<() => void>` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `string` |
| `update:dialCode` | `string` |
| `dialchange` | `string` |
| `change` | `string` |
| `focus` | `FocusEvent` |
| `blur` | `FocusEvent` |

### Rust

**Propriétés** — `PhoneInput`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | The national number only — never the dial code (Vue: `modelValue`). |
| `dial_code` | `String` | `"+86".to_string()` | Dial code in any shape; kept as given, canonicalized only for matching (Vue: `dialCode`, default `"+86"`). |
| `countries` | `Option<Vec<DialCodeEntry>>` | `None` | Country catalog; `None` uses the bundled `DIAL_CODES` (Vue: `countries`, defaulting to the same table). |
| `placeholder` | `Option<String>` | `None` | Native placeholder for the number field. |
| `disabled` | `bool` | `false` | — |
| `readonly` | `bool` | `false` | — |
| `size` | `InputSize` | `InputSize::Medium` | Field size step, carried into the nested `HkInput`. |
| `label` | `Option<String>` | `None` | Caption above the box. |
| `error` | `Option<String>` | `None` | Error ink + message line. |
| `hint` | `Option<String>` | `None` | Secondary message line, shown only when there is no error. |
| `required` | `bool` | `false` | — |
| `name` | `Option<String>` | `None` | Native `name` for the number field. |
| `submit_on_enter` | `Option<EventHandler<()>>` | `None` | Submit intent for Enter inside the number field. |
| `open` | `bool` | `false` | The picker's disclosure state (Vue owns this internally; the mirror is controlled — see the header delta). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the requested disclosure state when the chip is pressed. |
| `on_input` | `Option<EventHandler<String>>` | `None` | Vue's `update:modelValue`: the sanitized national number. |
| `on_dial_change` | `Option<EventHandler<String>>` | `None` | Vue's `update:dialCode` + `dialchange` (same payload, collapsed): the canonical `"+86"` shape. |
| `on_change` | `Option<EventHandler<String>>` | `None` | Vue's `change`: the composed E.164 on blur (`""` when the number is empty) — validate or submit without recomputing `phone_format_e164`. |
| `on_focus` | `Option<EventHandler<FocusEvent>>` | `None` | Vue's `focus` emit. |
| `on_blur` | `Option<EventHandler<FocusEvent>>` | `None` | Vue's `blur` emit. |
| `class` | `String` | `""` | Host classes, appended to the root wrapper. |
| `style` | `String` | `""` | Host style, applied to the root wrapper. |

<!-- api:end -->

## Accessibilité

- La puce est un vrai `<button type="button">` qui publie `aria-haspopup="listbox"` et `aria-expanded`, et elle est nommée par le pays et par « Choose country code » localisé — le texte visible n'est que le code. Dans le miroir Rust, le panneau est une liste intégrée (`role="listbox"` avec un `role="option"` par ligne, chacun portant `aria-selected`) ; la forme Vue ouvre à la place le sélecteur d'affixe partagé.
- Le champ du numéro est le [HkInput](./input.md) imbriqué, il garde donc la liaison de légende de ce champ, sa ligne `error` / `hint` et sa gestion d'Entrée. En Vue, le champ porte aussi `inputmode="tel"` (qui fait monter le pavé numérique sur les appareils tactiles) et `maxlength="18"` ; le miroir Rust laisse les deux à l'hôte.
- `readonly` désactive la puce autant que le champ : un numéro qui ne peut pas être modifié ne doit pas être repréfixé depuis un autre pays.
- L'E.164 composé arrive sur `change` à la perte de focus — validez ou soumettez depuis cette charge utile plutôt que de la recalculer, et gardez la valeur nationale pour votre stockage.
- Limiter trop agressivement a un coût : un champ restreint à la Chine continentale rejette silencieusement un `+1` qu'un utilisateur colle. Gardez chaque chemin de dispatch capable de téléphonie.

## Composants associés

- [HkInput](./input.md) — l'enveloppe de champ que ce contrôle imbrique.
- [HkSearchInput](./search-input.md) — le champ de recherche nu avec un bouton d'effacement.
- [HkNumberInput](./number-input.md) — le champ numérique avec une colonne de pas à pas.
- [HkOtpInput](./otp-input.md) — le code à usage unique que livre le SMS.
