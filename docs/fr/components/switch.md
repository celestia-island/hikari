---
title: Switch Interrupteur
icon: toggle-right
component:
  layer: layer1
  group: choice-controls
  order: 30
  vue: HkSwitch
  rust: Switch
---

# Switch Interrupteur

`HkSwitch` est le réglage marche/arrêt immédiat : une piste avec un curseur qui glisse vers la droite quand la valeur est active. Il repose sur un `<input type="checkbox">` natif caché dans un `<label>`, si bien qu'un clic sur la légende, la piste ou le curseur bascule tous la même valeur, et que le changement est annoncé comme celui d'une case à cocher. Recourez-y quand basculer la valeur prend effet aussitôt — une préférence, un filtre en direct — plutôt que d'être collectée pour une soumission.

- Pour une valeur collectée dans un formulaire et confirmée plus tard, utilisez [HkCheckbox](./checkbox.md).
- Pour un choix qui exclut ses voisins, utilisez [HkRadio](./radio.md).
- Pour un niveau numérique choisi le long d'un intervalle, utilisez [HkSlider](./slider.md).

## Importation

```tsx
import { HkSwitch } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Switch, SwitchSize, SwitchColor
use hikari_components::prelude::*; // rsx!, VNode
```

La forme Rust est une fonction ordinaire, `Switch(SwitchProps { … })`. `modelValue` devient `checked`, et `update:modelValue` devient `on_change`, qui porte la valeur basculée plutôt que celle que l'hôte détient déjà.

## Tailles et couleurs

Trois tailles de piste — `sm`, `md` (par défaut), `lg` — et quatre encres d'état actif : `primary` (par défaut), `secondary`, `danger` et `warning`. `color` ne peint la piste que lorsque l'interrupteur est actif ; la piste inactive est le remplissage neutre partagé, et c'est pourquoi un interrupteur `danger` désactivé ressemble à n'importe quel autre.

```hikari tsx
import { HkSwitch } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkSwitch modelValue={true} size="sm" label="Small" />
    <HkSwitch modelValue={true} label="Primary, the default" />
    <HkSwitch modelValue={true} size="lg" label="Large" />
    <HkSwitch modelValue={true} color="secondary" label="Secondary" />
    <HkSwitch modelValue={true} color="danger" label="Danger" />
    <HkSwitch modelValue={true} color="warning" label="Warning" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Switch {
            checked: true,
            size: SwitchSize::Sm,
            label: Some("Small".to_string()),
        }
        Switch {
            checked: true,
            label: Some("Primary, the default".to_string()),
        }
        Switch {
            checked: true,
            size: SwitchSize::Lg,
            label: Some("Large".to_string()),
        }
        Switch {
            checked: true,
            color: SwitchColor::Secondary,
            label: Some("Secondary".to_string()),
        }
        Switch {
            checked: true,
            color: SwitchColor::Danger,
            label: Some("Danger".to_string()),
        }
        Switch {
            checked: true,
            color: SwitchColor::Warning,
            label: Some("Warning".to_string()),
        }
    }
}
```

## Texte dans la piste

`checkedContent` et `uncheckedContent` placent un mot court dans la piste, à côté du curseur : un seul des deux n'est jamais rendu, et seulement de son propre côté de l'état. Ce sont des chaînes ordinaires plutôt que des slots, si bien qu'une piste peut dire `ON` / `OFF` sans balisage supplémentaire.

L'exemple Vue est actif : pressez un interrupteur pour voir le mot de sa piste permuter.

```hikari tsx
import { HkSwitch } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };
const wifi = ref(true);

export default () => (
  <div style={column}>
    <HkSwitch
      modelValue={wifi.value}
      onUpdate:modelValue={(value) => (wifi.value = value)}
      checkedContent="ON"
      uncheckedContent="OFF"
      label="Wi-Fi"
    />
    <span>The radio is {wifi.value ? "on" : "off"}.</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Switch {
            checked: true,
            checked_content: Some("ON".to_string()),
            unchecked_content: Some("OFF".to_string()),
            label: Some("Wi-Fi".to_string()),
        }
        Switch {
            checked: false,
            checked_content: Some("ON".to_string()),
            unchecked_content: Some("OFF".to_string()),
            label: Some("Wi-Fi".to_string()),
        }
    }
}
```

## Désactivation, légende et nom accessible

`disabled` atténue l'interrupteur et fait taire les deux voies de bascule. La légende est `label`, et le slot par défaut l'emporte sur elle pour du contenu riche. `ariaLabel` nomme le contrôle explicitement : il l'emporte sur `label`, et une chaîne vide n'invente jamais de nom — si bien qu'un interrupteur piloté par une légende externe continue de fonctionner sans que le composant fabrique pour lui un libellé vide.

L'exemple Rust ci-dessous attache un gestionnaire ; la barrière s'exécute sans navigateur, donc sa sortie est la capture rendue.

```hikari tsx
import { HkSwitch } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkSwitch modelValue={true} label="Send usage data" onUpdate:modelValue={() => undefined} />
    <HkSwitch modelValue={false} disabled label="Locked by the administrator" />
    <HkSwitch modelValue={true} ariaLabel="Beta features" />
    <HkSwitch modelValue={false}>
      <span>Compact <strong>rows</strong></span>
    </HkSwitch>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Switch {
            checked: true,
            label: Some("Send usage data".to_string()),
            on_change: Some(EventHandler::new(|_checked: bool| {})),
        }
        Switch {
            checked: false,
            disabled: true,
            label: Some("Locked by the administrator".to_string()),
        }
        Switch {
            checked: true,
            aria_label: Some("Beta features".to_string()),
        }
        Switch {
            checked: false,
            children: rsx! {
                span { "Compact " strong { "rows" } }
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
| `disabled` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `color` | <code>String as PropType&lt;"primary" &#124; "secondary" &#124; "danger" &#124; "warning"&gt;</code> | `"primary"` | — |
| `label` | `String` | `undefined` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `checkedContent` | `String` | `undefined` | — |
| `uncheckedContent` | `String` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `boolean` |

### Rust

**Propriétés** — `Switch`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `checked` | `bool` | `false` | Controlled checked state (Vue: `modelValue`, default `false`). |
| `disabled` | `bool` | `false` | — |
| `size` | `SwitchSize` | `SwitchSize::Md` | — |
| `color` | `SwitchColor` | `SwitchColor::Primary` | Checked ink (Vue: `color`). |
| `label` | `Option<String>` | `None` | Label text; the default slot (`children`) wins over it when present. |
| `aria_label` | `Option<String>` | `None` | Explicit accessible name for caption-less callers (Vue `ariaLabel`); wins over `label`, empty strings never fabricate a name. |
| `checked_content` | `Option<String>` | `None` | Text shown inside the track while checked (Vue: `checkedContent`). |
| `unchecked_content` | `Option<String>` | `None` | Text shown inside the track while unchecked (Vue: `uncheckedContent`). |
| `on_change` | `Option<EventHandler<bool>>` | `None` | Emitted with the toggled value; a no-op while disabled. |
| `children` | `Element` | `(empty)` | Rich label content (Vue: the default slot). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<label>`. |
| `style` | `String` | `""` | — |

<!-- api:end -->

## Accessibilité

- La racine est un `<label>` autour de l'`<input type="checkbox">` natif, si bien que la légende est le nom de l'interrupteur et qu'un clic n'importe où sur la ligne le bascule.
- L'input natif possède le rôle et l'état coché ; le composant n'ajoute aucun `aria-checked`, qui annoncerait l'état deux fois.
- `ariaLabel` donne à un interrupteur sans légende un nom déterministe : le libellé explicite l'emporte, `label` est le repli, et rien n'est inventé quand les deux sont vides. Sans lui, un interrupteur dont la piste affiche `ON` / `OFF` prendrait ce mot pour une partie de son nom.
- L'input est effacé visuellement, donc l'anneau de focus est dessiné sur la piste depuis le `:focus-visible` de l'input ; l'interrupteur reste atteignable et visible dans l'ordre de tabulation.
- `disabled` utilise l'attribut natif, donc le contrôle quitte l'ordre clavier et est annoncé comme indisponible.

## Composants associés

- [HkCheckbox](./checkbox.md) — la valeur collectée dans un formulaire, avec un troisième état indéterminé.
- [HkRadio](./radio.md) — le groupe à choix unique.
- [HkSlider](./slider.md) — un nombre choisi le long d'un intervalle.
- [HkFormField](./form-field.md) — l'enveloppe de légende et de message pour un contrôle qui a besoin d'une ligne de libellé.
