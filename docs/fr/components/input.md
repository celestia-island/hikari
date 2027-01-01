---
title: Champ de saisie
icon: text-cursor-input
component:
  layer: layer1
  group: text-inputs
  order: 10
  vue: HkInput
  rust: Input
---

# Input Champ de saisie

`HkInput` est l'enveloppe de champ de texte partagée du système de design : une légende, une boîte bordée, un affixe facultatif de chaque côté, le champ natif et une ligne de message — le tout câblé pour les formulaires (`label` / `for`, `required`, `error`, `hint`, `submitOnEnter`). Il rend soit un `<input>`, soit, avec `type="textarea"`, un `<textarea>` dans le même habillage. Recourez-y pour toute saisie de texte libre qui a besoin d'un libellé ou d'un message de validation.

- Pour un éditeur multiligne simple avec compteur de caractères et sans habillage de légende, utilisez [HkTextarea](./textarea.md).
- Pour un champ dont le seul rôle est de filtrer une liste, utilisez [HkSearchInput](./search-input.md).
- Pour un champ numérique avec la colonne de pas à pas ±, utilisez [HkNumberInput](./number-input.md).

## Importation

```tsx
import { HkInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Input, InputSize, InputVariant, InputAlign
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

La forme Rust est une fonction ordinaire, `Input(InputProps { … })`. Chaque prop peut être omise dans `rsx!`, et une prop omise prend sa valeur par défaut. La forme Vue est contrôlée (`modelValue` + `update:modelValue`) ; la forme Rust est une image fixe, donc ses exemples passent la valeur que le champ détient.

## Tailles

Trois paliers, `sm` / `md` (par défaut) / `lg`, portés par `hk-input-box-{size}` : ils règlent ensemble la hauteur de la boîte, la marge intérieure et la taille de police.

```hikari tsx
import { HkInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkInput label="Small" size="sm" placeholder="Compact rows" />
    <HkInput label="Medium" placeholder="The default step" />
    <HkInput label="Large" size="lg" placeholder="Touch targets" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Input {
            label: Some("Small".to_string()),
            size: InputSize::Small,
            placeholder: Some("Compact rows".to_string()),
        }
        Input {
            label: Some("Medium".to_string()),
            placeholder: Some("The default step".to_string()),
        }
        Input {
            label: Some("Large".to_string()),
            size: InputSize::Large,
            placeholder: Some("Touch targets".to_string()),
        }
    }
}
```

## Légende, indication et erreur

`label` rend la légende au-dessus de la boîte ; `hint` est la ligne discrète en dessous, et `error` remplace cette ligne et passe la boîte en rouge. `required` ajoute le marqueur `*` à la légende. `hideLabel` garde la légende hors de vue mais la garde sémantique — le champ la porte alors comme `aria-label`.

```hikari tsx
import { HkInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkInput label="Email" required hint="We only use it for receipts." placeholder="you@example.com" />
    <HkInput label="Email" required error="Enter a valid address." modelValue="you@" />
    <HkInput label="Account" placeholder="A second caption would repeat the row header" hideLabel />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:320px",
        Input {
            label: Some("Email".to_string()),
            required: true,
            hint: Some("We only use it for receipts.".to_string()),
            placeholder: Some("you@example.com".to_string()),
        }
        Input {
            label: Some("Email".to_string()),
            required: true,
            error: Some("Enter a valid address.".to_string()),
            model_value: "you@".to_string(),
        }
        Input {
            label: Some("Account".to_string()),
            placeholder: Some("A second caption would repeat the row header".to_string()),
            hide_label: true,
        }
    }
}
```

## Affixes et alignement

`#prefix` / `#suffix` placent un contenu arbitraire dans la boîte, et `#prefixIcon` / `#suffixIcon` en sont la forme abrégée limitée au glyphe ; un slot l'emporte toujours sur l'icône. `align` choisit où se place la ligne de texte : `center` (par défaut) réserve symétriquement la place des deux affixes pour que le curseur reste sur l'axe de la boîte, tandis que `start` et `end` ne garnissent que l'affixe réellement présent.

Le miroir Rust prend les mêmes quatre slots en props d'éléments, où un slot l'emporte sur son icône exactement comme dans Vue.

```hikari tsx
import { HkInput } from "@celestia-island/hikari";
import { Search } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkInput
      label="Search the catalogue"
      placeholder="Type a query"
      v-slots={{ prefixIcon: () => <Search size={16} /> }}
    />
    <HkInput
      label="Address"
      modelValue="example.com/path"
      align="start"
      v-slots={{ prefix: () => <span>https://</span>, suffix: () => <span>.app</span> }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:320px",
        Input {
            label: Some("Search the catalogue".to_string()),
            placeholder: Some("Type a query".to_string()),
            prefix_icon: Some(rsx! { Icon { icon: MdiIcon::Magnify, size: 16 } }),
        }
        Input {
            label: Some("Address".to_string()),
            model_value: "example.com/path".to_string(),
            align: InputAlign::Start,
            prefix: Some(rsx! { span { "https://" } }),
            suffix: Some(rsx! { span { ".app" } }),
        }
    }
}
```

## Types natifs de date et d'heure

`HkInput` ne rend jamais les contrôles natifs de date et d'heure du navigateur. Les types d'entrée `date`, `time`, `datetime-local`, `week` et `month` retombent sur `type="text"` en Vue comme en Rust ; Vue consigne en plus, en développement uniquement, un avertissement par type bloqué. Pour les champs de date et d'heure, utilisez `HkDatePicker`, `HkDateTimePicker` ou `HkTimePicker`, en gardant en tête que `week` et `month` n'ont pas encore de sélecteur dédié. Le type `textarea` et tous les autres types d'entrée restent inchangés.

## Variantes et états

`variant="number"` projette l'élément sur `type="number"` et cache les boutons de pas natifs. Dans le miroir Rust, la variante n'est qu'une classe : il garde ce comportement de marqueur mais ne livre aucune colonne de pas à pas ± — un champ numérique à paliers relève de [HkNumberInput](./number-input.md) ; `type="textarea"` échange l'élément contre un `<textarea>` dans la même boîte, `rows` et `autoGrow` décidant de sa hauteur. `disabled` et `readonly` sont les états natifs — un champ désactivé est atténué et sauté par l'ordre de tabulation, un champ en lecture seule prend encore le focus pour que son texte puisse être sélectionné et copié.

```hikari tsx
import { HkInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkInput label="Quantity" variant="number" modelValue="12" hint="Whole units only." />
    <HkInput type="textarea" label="Notes" modelValue="" rows={4} autoGrow placeholder="Anything else?" />
    <HkInput label="Disabled" modelValue="Locked by the plan" disabled />
    <HkInput label="Read-only" modelValue="acct_9f2c41" readonly hint="Copy it with Ctrl+C." />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:320px",
        Input {
            label: Some("Quantity".to_string()),
            variant: InputVariant::Number,
            model_value: "12".to_string(),
            hint: Some("Whole units only.".to_string()),
        }
        Input {
            input_type: Some("textarea".to_string()),
            label: Some("Notes".to_string()),
            rows: 4,
            auto_grow: true,
            placeholder: Some("Anything else?".to_string()),
        }
        Input {
            label: Some("Disabled".to_string()),
            model_value: "Locked by the plan".to_string(),
            disabled: true,
        }
        Input {
            label: Some("Read-only".to_string()),
            model_value: "acct_9f2c41".to_string(),
            readonly: true,
            hint: Some("Copy it with Ctrl+C.".to_string()),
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
| `type` | `String` | `"text"` | — |
| `placeholder` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `readonly` | `Boolean` | `false` | — |
| `required` | `Boolean` | `false` | — |
| `name` | `String` | `undefined` | — |
| `id` | `String` | `undefined` | — |
| `spellcheck` | `Boolean` | `undefined` | — |
| `submitOnEnter` | `Function as PropType<() => void>` | `undefined` | — |
| `autocomplete` | `String` | `undefined` | — |
| `rows` | `Number` | `3` | — |
| `autoGrow` | `Boolean` | `false` | — |
| `autoGrowMax` | `Number` | `undefined` | — |
| `size` | <code>String as () =&gt; "sm" &#124; "md" &#124; "lg"</code> | `"md"` | — |
| `hideLabel` | `Boolean` | `false` | — |
| `variant` | <code>String as () =&gt; "text" &#124; "password" &#124; "number"</code> | `"text"` | — |
| `passwordTrailing` | <code>String as () =&gt; "eye" &#124; "strength" &#124; "none"</code> | `"eye"` | — |
| `revealStrategy` | <code>String as () =&gt; "filter" &#124; "sweep" &#124; "noise" &#124; "plain"</code> | `"filter"` | — |
| `revealTrigger` | <code>String as () =&gt; "hold" &#124; "toggle"</code> | `"hold"` | — |
| `revealAutoHideMs` | `Number` | `8000` | — |
| `strengthEvaluator` | `Function as PropType<PasswordStrengthEvaluator>` | `undefined` | — |
| `align` | <code>String as () =&gt; "center" &#124; "start" &#124; "end"</code> | `"center"` | — |
| `placeholderVariant` | <code>String as () =&gt; "marquee" &#124; "truncate"</code> | `"marquee"` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `string` |
| `focus` | `FocusEvent` |
| `blur` | `FocusEvent` |
| `keydown` | `KeyboardEvent` |

### Rust

**Propriétés** — `Input`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""`. |
| `value` | `Option<String>` | `None` | Pre-mirror alias of `InputProps::model_value`; wins when `Some`. |
| `input_type` | `Option<String>` | `None` | Vue's `type` (`"text"`, `"number"`, `"textarea"`, …); `None` renders `"text"`. |
| `placeholder` | `Option<String>` | `None` | Native placeholder. |
| `label` | `Option<String>` | `None` | Caption above the box (Vue: `label`, default undefined). |
| `error` | `Option<String>` | `None` | Error ink + message line; wins over `InputProps::hint`. |
| `hint` | `Option<String>` | `None` | Secondary message line, shown only when there is no error. |
| `disabled` | `bool` | `false` | — |
| `readonly` | `bool` | `false` | — |
| `required` | `bool` | `false` | Appends the `*` marker to the caption (Vue: `required`). |
| `name` | `Option<String>` | `None` | Native `name` attribute. |
| `id` | `Option<String>` | `None` | Element id the caption's `for` points at (Vue: `id`, `useId()` when omitted — no Rust analogue, see the header deltas). |
| `spellcheck` | `Option<bool>` | `None` | Native `spellcheck` toggle; `None` keeps the browser default. |
| `submit_on_enter` | `Option<EventHandler<()>>` | `None` | Submit intent on a modifier-free Enter (Vue: `submitOnEnter`). |
| `autocomplete` | `Option<String>` | `None` | Native `autocomplete`; `None` renders `"off"` (Vue's `?? "off"`). |
| `autofocus` | `bool` | `false` | Focus the field on mount (Vue leaves this to the attrs spread). |
| `rows` | `u32` | `3` | Textarea row count (Vue: `rows`, default 3). |
| `auto_grow` | `bool` | `false` | Textarea auto-grow opt-in (Vue: `autoGrow`); adds the `data-autogrow` box marker and the element's autogrow class. |
| `size` | `InputSize` | `InputSize::Medium` | Size step (`hk-input-box-{size}`). |
| `hide_label` | `bool` | `false` | Keep `label` semantic but off screen: the element gets `aria-label={label}` instead (Vue: `hideLabel`). |
| `variant` | `InputVariant` | `InputVariant::Text` | Input variant; `number` maps the element type, `password` renders the password surface. |
| `align` | `InputAlign` | `InputAlign::Center` | Text-line alignment (`data-align`). |
| `prefix` | `Option<Element>` | `None` | Affix slot (Vue: `#prefix`); wins over `InputProps::prefix_icon`. |
| `prefix_icon` | `Option<Element>` | `None` | Icon affix (Vue: `#prefixIcon`). |
| `suffix` | `Option<Element>` | `None` | Affix slot (Vue: `#suffix`); wins over `InputProps::suffix_icon`. |
| `suffix_icon` | `Option<Element>` | `None` | Icon affix (Vue: `#suffixIcon`). |
| `class` | `String` | `""` | — |
| `oninput` | `Option<EventHandler<String>>` | `None` | Fires with the field's new text (Vue: `update:modelValue`). |
| `onfocus` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `focus` emit. |
| `onblur` | `Option<EventHandler<FocusEvent>>` | `None` | Vue: the `blur` emit. |
| `onkeydown` | `Option<EventHandler<KeyboardEvent>>` | `None` | Vue: the `keydown` emit (after the submit-on-Enter interception). |
| `onchange` | `Option<EventHandler<ChangeEvent>>` | `None` | Vue: the `change` emit (a listener the attrs spread brings along). |
| `password_trailing` | `PasswordTrailing` | `PasswordTrailing::Eye` | Right-edge affordance of the password surface (Vue: `passwordTrailing`, default `eye`). |
| `reveal_trigger` | `PasswordRevealTrigger` | `PasswordRevealTrigger::Hold` | Reveal interaction of the password eye (Vue: `revealTrigger`, default `hold`). |
| `host_password_strength` | `Option<PasswordLevel>` | `None` | The host classifier's verdict for the strength dot (Vue: `strengthEvaluator`). |
| `reveal_strategy` | `PasswordRevealStrategy` | `PasswordRevealStrategy::Filter` | What the eye reveal paints (Vue: `revealStrategy`, default `filter`). |
| `reveal_auto_hide_ms` | `u32` | `8000` | Vue's `revealAutoHideMs` (default 8000, `0` disables) — the delay the surface publishes through its own `on_auto_hide` intent; this shell runs no clock. |
| `placeholder_variant` | `PasswordPlaceholderVariant` | `PasswordPlaceholderVariant::Marquee` | The placeholder's overflow strategy (Vue: `placeholderVariant`). |
| `password_visible` | `bool` | `false` | The controlled reveal state of the password surface (Vue's local `revealing` ref). |
| `password_reveal` | `Option<Element>` | `None` | What the reveal shows (Vue: the canvas reveal pass, &#91;D1&#93; here): rendered after the text lanes and before the input while `password_visible`. |
| `on_password_auto_hide` | `Option<EventHandler<Option<u32>>>` | `None` | The auto-hide INTENT of the password surface: `Some(ms)` = hide the reveal after this delay, `None` = disarm. |
| `attrs` | `Vec<(String, String)>` | `[]` | Attributes set on the field element by name, after the component's own — `maxlength`, `min`, `step`, `title`, `data-*`, `aria-*`, test hooks (Vue: the attrs spread on the element). |
| `bare` | `bool` | `false` | Render the field element alone: no caption, box, affixes or message line, `class` on the element and none of the sheet's own classes — the host draws the chrome and keeps the event wiring. |
| `glow` | `bool` | `false` | Retired glow toggle; the Vue sheet owns the field chrome. |
| `glow_blur` | `GlowBlur` | `GlowBlur::Medium` | Retired glow blur step. |
| `glow_color` | `GlowColor` | `GlowColor::Ghost` | Retired glow ink. |
| `glow_intensity` | `GlowIntensity` | `GlowIntensity::Soft` | Retired glow intensity. |

<!-- api:end -->

## Accessibilité

- La légende est un vrai `<label>` dont le `for` pointe vers le champ. En Vue, l'identifiant du champ est généré par `useId()` quand `id` est omis, si bien qu'un simple `label` est associé sans effort de l'appelant ; le miroir Rust ne génère aucun identifiant, donc passez `id` quand une légende et son champ doivent être liés par programme.
- `hideLabel` ne retire pas le nom : le champ porte alors `aria-label={label}` au lieu d'une légende visible.
- `error` est annoncé comme texte sous le champ ; câblez-le à votre propre `aria-describedby` si vous avez besoin que l'association survive à un re-rendu, et gardez `required` sur le champ pour que les lecteurs d'écran l'annoncent.
- Entrée sans modificateur déclenche `submitOnEnter` — sauf pour un textarea, où Entrée est le saut de ligne natif sauf si `submitOnEnter` a été fourni. Le champ garde alors son focus ; la soumission implicite du formulaire par le navigateur est d'abord empêchée.
- `autocomplete="off"` est la valeur par défaut, et les champs qui se soustraient au remplissage des gestionnaires de mots de passe (`data-1p-ignore` / `data-lpignore`) le font sur leur propre élément.

## Composants associés

- [HkTextarea](./textarea.md) — le même éditeur sans l'habillage de légende et d'affixe, plus un compteur de caractères.
- [HkSearchInput](./search-input.md) — le champ de recherche nu avec une loupe de tête et un bouton d'effacement.
- [HkNumberInput](./number-input.md) — un champ numérique avec une colonne de pas à pas et des affixes internes.
- [HkPhoneInput](./phone-input.md) — un Input dont l'affixe de tête est un sélecteur d'indicatif de pays.
- [HkOtpInput](./otp-input.md) — une cellule par caractère pour les codes à usage unique.
