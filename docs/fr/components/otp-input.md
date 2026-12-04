---
title: OtpInput Champ OTP
icon: asterisk
component:
  layer: layer1
  group: text-inputs
  order: 60
  vue: HkOtpInput
  rust: OtpInput
---

# OtpInput Champ OTP

`HkOtpInput` est le champ de code à une cellule par caractère : codes TOTP, codes de vérification par SMS et par e-mail, codes d'invitation et codes de récupération. Les cellules sont une projection d'une seule chaîne `modelValue`, si bien que le champ reste contrôlé : taper une suite la répartit vers l'avant de cellule en cellule, un collage verse tout le presse-papiers à travers elles, Retour arrière recule d'une cellule, et `complete` se déclenche une fois sur le passage de court à complet. Recourez-y chaque fois qu'un code est court, contigu et tapé depuis un autre appareil.

- Pour une quantité numérique dans un formulaire, utilisez [HkNumberInput](./number-input.md).
- Pour une chaîne arbitraire que l'utilisateur compose, utilisez [HkInput](./input.md).
- Pour le numéro de téléphone qui reçoit le code, utilisez [HkPhoneInput](./phone-input.md).

## Importation

```tsx
import { HkOtpInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // OtpInput, OtpSize
use hikari_components::prelude::*; // rsx!, VNode
```

La forme Rust est une fonction ordinaire, `OtpInput(OtpInputProps { … })`. `length` est borné à `1..=12` dans le miroir, exactement comme le `cellCount` de Vue.

## Longueur et groupement

`length` règle le nombre de cellules — 6 est la largeur universelle du TOTP et du SMS, 4 celle d'un code PIN. `separated` divise une rangée paire en deux groupes (la forme `123 456`) et est ignoré quand le compte est impair. `size` — `sm` / `md` / `lg` — n'est qu'une classe : la feuille de style possède la boîte de cellule, l'espace et le plafond de police de chaque rampe.

```hikari tsx
import { HkOtpInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", justifyItems: "start" };
const code = ref("");

export default () => (
  <div style={column}>
    <HkOtpInput modelValue={code.value} onUpdate:modelValue={(value) => (code.value = value)} length={6} label="Verification code" />
    <HkOtpInput modelValue="123456" length={6} separated label="Grouped" />
    <HkOtpInput modelValue="12" length={4} label="A four-digit PIN" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;justify-items:start",
        OtpInput {
            length: 6,
            label: Some("Verification code".to_string()),
            id: Some("otp-main".to_string()),
        }
        OtpInput {
            model_value: "123456".to_string(),
            length: 6,
            separated: true,
            label: Some("Grouped".to_string()),
        }
        OtpInput {
            model_value: "12".to_string(),
            length: 4,
            label: Some("A four-digit PIN".to_string()),
        }
    }
}
```

## Alphabet

Chiffres seuls par défaut ; `alphanumeric` élargit l'ensemble accepté à `[0-9A-Za-z]` pour les codes d'invitation et de récupération. L'alphabet est appliqué deux fois — filtrage à l'entrée et pavé numérique sur les appareils tactiles via `inputmode` — si bien qu'un collage de lettres dans une rangée de chiffres seuls est écarté au lieu d'être peint dans une cellule.

```hikari tsx
import { HkOtpInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkOtpInput modelValue="482913" length={6} label="SMS code" hint="Six digits." />
    <HkOtpInput modelValue="K7QF2M" length={6} alphanumeric label="Invite code" hint="Letters and digits." />
    <HkOtpInput modelValue="" length={8} alphanumeric label="Recovery code" size="lg" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;justify-items:start",
        OtpInput {
            model_value: "482913".to_string(),
            length: 6,
            label: Some("SMS code".to_string()),
            hint: Some("Six digits.".to_string()),
        }
        OtpInput {
            model_value: "K7QF2M".to_string(),
            length: 6,
            alphanumeric: true,
            label: Some("Invite code".to_string()),
            hint: Some("Letters and digits.".to_string()),
        }
        OtpInput {
            model_value: String::new(),
            length: 8,
            alphanumeric: true,
            label: Some("Recovery code".to_string()),
            size: OtpSize::Lg,
        }
    }
}
```

## États et messages

`error` peint la rangée et les cellules dans le canal d'erreur et imprime la ligne de message ; `hint` est la ligne discrète affichée tant qu'il n'y a pas d'erreur. `disabled` et `readonly` atteignent chaque cellule, et les cellules désactivées publient aussi `aria-disabled`. Le passage de court à complet est là où un hôte soumet ou vérifie — `complete` s'y déclenche une fois, et `autoSubmit` en fait un signal de soumission.

```hikari tsx
import { HkOtpInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", justifyItems: "start" };
const state = ref("Waiting for the code");

export default () => (
  <div style={column}>
    <HkOtpInput modelValue="" length={6} label="Verification code" hint="Six digits, sent by SMS." />
    <HkOtpInput modelValue="000000" length={6} label="Verification code" error="That code has expired." />
    <HkOtpInput modelValue="123456" length={6} label="Read-only" readonly disabled />
    <span>{state.value}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;justify-items:start",
        OtpInput {
            length: 6,
            label: Some("Verification code".to_string()),
            hint: Some("Six digits, sent by SMS.".to_string()),
        }
        OtpInput {
            model_value: "000000".to_string(),
            length: 6,
            label: Some("Verification code".to_string()),
            error: Some("That code has expired.".to_string()),
        }
        OtpInput {
            model_value: "123456".to_string(),
            length: 6,
            label: Some("Read-only".to_string()),
            readonly: true,
            disabled: true,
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
| `length` | `Number` | `6` | — |
| `error` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `size` | <code>String as () =&gt; "sm" &#124; "md" &#124; "lg"</code> | `"md"` | — |
| `disabled` | `Boolean` | `false` | — |
| `readonly` | `Boolean` | `false` | — |
| `alphanumeric` | `Boolean` | `false` | — |
| `separated` | `Boolean` | `false` | — |
| `autofocus` | `Boolean` | `false` | — |
| `id` | `String` | `undefined` | — |
| `submitOnEnter` | `Function as PropType<() => void>` | `undefined` | — |
| `autoSubmit` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `cellAriaLabel` | `Function as PropType<(index: number) => string>` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `string` |
| `complete` | `string` |
| `focus` | `FocusEvent` |
| `blur` | `FocusEvent` |
| `keydown` | `KeyboardEvent` |

### Rust

**Propriétés** — `OtpInput`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | The composed code, at most `length` characters (Vue: `modelValue`). |
| `length` | `i32` | `6` | Cell count; clamped to `1..=12` like Vue's `cellCount`. |
| `error` | `Option<String>` | `None` | Error ink + message line; also marks every cell `aria-invalid`. |
| `hint` | `Option<String>` | `None` | Quiet message under the row, shown only while `error` is unset. |
| `label` | `Option<String>` | `None` | Visible caption above the row. |
| `size` | `OtpSize` | `OtpSize::Md` | — |
| `disabled` | `bool` | `false` | — |
| `readonly` | `bool` | `false` | — |
| `alphanumeric` | `bool` | `false` | Accept `[0-9A-Za-z]` instead of digits only (invite / recovery codes). |
| `separated` | `bool` | `false` | Split an even row into two groups (the "123 456" SMS shape). |
| `id` | `Option<String>` | `None` | First cell's id (Vue: `id`); cell &#42;n&#42; gets `{id}-{n}`. |
| `submit_on_enter` | `Option<EventHandler<()>>` | `None` | Submit intent: Enter in any cell, and `auto_submit` on the fill edge. |
| `auto_submit` | `bool` | `false` | Fire `submit_on_enter` the moment the row fills (Vue: `autoSubmit`). |
| `aria_label` | `Option<String>` | `None` | Accessible name for the row (Vue: `ariaLabel`, falls back to `label`). |
| `cell_aria_label` | `Option<Callback<usize, String>>` | `None` | Per-cell accessible name (Vue: `cellAriaLabel`, called with the 1-based position). |
| `on_cursor_change` | `Option<EventHandler<usize>>` | `None` | The caret index Vue would have moved to (see the header delta) — auto-advance after a keystroke/paste, the step-back target after Backspace, the landing cell after ←/→/Home/End. |
| `on_input` | `Option<EventHandler<String>>` | `None` | Vue: `update:modelValue`, emitted with the sanitized code. |
| `on_complete` | `Option<EventHandler<String>>` | `None` | Vue: `complete`, fired on the short → full edge only. |
| `on_focus` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `focus` emit (per cell). |
| `on_blur` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `blur` emit (per cell). |
| `on_keydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Vue: the `keydown` emit, forwarded after the field's own handling. |
| `class` | `String` | `""` | Host classes, appended to the row (Vue merges `$attrs.class` there). |
| `style` | `String` | `""` | Host style, applied to the row (Vue merges `$attrs.style` there). |

<!-- api:end -->

## Accessibilité

- La rangée est un `role="group"` nommé par `aria-label`, avec `label` en repli ; sa description facultative pointe vers l'identifiant de la ligne d'indication (`{id}-hint`). La légende visible est un `<label>` dont le `for` vise l'identifiant de la première cellule, et chaque cellule après la première reçoit `{id}-{index}`.
- Chaque cellule porte son propre nom, `Digit {n}` par défaut ou ce que renvoie `cellAriaLabel` pour la position en base 1 — si bien qu'un lecteur d'écran entend « Digit 2 of 6 » plutôt que huit inputs anonymes. Passez `ariaLabel` quand la rangée a besoin d'un nom que la légende ne peut pas donner.
- `error` pose `aria-invalid` sur chaque cellule et rend le message dans un paragraphe `role="alert"`, si bien qu'un échec de vérification est annoncé sans refocus manuel.
- Clavier : les caractères tapés avancent le curseur, Retour arrière efface la cellule courante ou recule dans la précédente, Suppr efface seulement la cellule courante, et les flèches, Début et Fin parcourent la rangée (Début/Fin sautent aux extrémités). Chaque cellule est sa propre étape de tabulation.
- Dans le navigateur, la rangée opte pour le remplissage automatique de code à usage unique — la première cellule porte `autocomplete="one-time-code"` — et désactive l'autocapitalisation, l'autocorrection et la vérification orthographique pour qu'un code ne soit jamais « corrigé ».
- Le miroir Rust ne peut pas déplacer le focus, il rapporte donc par `on_cursor_change` l'index que Vue aurait focalisé ; l'hôte effectue le déplacement. Entrée soumet là où le ferait le `submitOnEnter` de Vue, et `autoSubmit` le déclenche au passage de court à complet.

## Composants associés

- [HkPhoneInput](./phone-input.md) — le numéro auquel le code est envoyé.
- [HkInput](./input.md) — toute saisie libre ou secrète.
- [HkNumberInput](./number-input.md) — une quantité numérique avec pas à pas.
- [HkSearchInput](./search-input.md) — le champ de recherche nu.
