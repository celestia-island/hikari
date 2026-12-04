---
title: Textarea Zone de texte
icon: text-align-start
component:
  layer: layer1
  group: text-inputs
  order: 20
  vue: HkTextarea
  rust: Textarea
---

# Textarea Zone de texte

`HkTextarea` est l'éditeur multiligne autonome : un `<textarea>` natif dans une enveloppe fine, avec un nombre de lignes, une croissance automatique facultative, une limite native `maxLength` et une ligne `count / max` en dessous. Il ne porte ni légende, ni affixes, ni ligne de message — cet habillage appartient à la branche textarea de [HkInput](./input.md).

- Pour une légende, un affixe ou une ligne d'erreur, utilisez [HkInput](./input.md) avec `type="textarea"`.
- Pour une saisie sur une seule ligne, utilisez [HkInput](./input.md).
- Pour de la prose longue dont il faut compter les caractères par rapport à une limite publique, c'est le composant à utiliser : `showCount` plus `maxLength`.

## Importation

```tsx
import { HkTextarea } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Textarea
use hikari_components::prelude::*; // rsx!, VNode
```

La forme Rust est une fonction ordinaire, `Textarea(TextareaProps { … })`. Son `rows` par défaut vaut 4 — la branche textarea de `HkInput` vaut 3 — si bien que l'éditeur autonome démarre une ligne plus haut que la variante encadrée.

## Lignes et croissance automatique

`rows` règle la hauteur visible ; `autoGrow` laisse l'éditeur grandir avec son contenu. En Vue, la hauteur est mesurée après chaque saisie et à chaque changement de largeur (`scrollHeight` via un `ResizeObserver`) ; le miroir Rust ne peut qu'activer la face de croissance automatique de la feuille (`resize: none; overflow: hidden`), si bien qu'un hôte qui veut un champ grandissant fixe lui-même la hauteur.

```hikari tsx
import { HkTextarea } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const text = ref("");

export default () => (
  <div style={column}>
    <HkTextarea modelValue={text.value} onUpdate:modelValue={(value) => (text.value = value)} rows={3} placeholder="Three rows" />
    <HkTextarea modelValue="" rows={6} placeholder="Six rows" />
    <HkTextarea
      modelValue="This one grows as you type."
      autoGrow
      placeholder="Auto-grow"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Textarea { rows: 3, placeholder: Some("Three rows".to_string()) }
        Textarea { rows: 6, placeholder: Some("Six rows".to_string()) }
        Textarea {
            model_value: "This one grows as you type.".to_string(),
            auto_grow: true,
            placeholder: Some("Auto-grow".to_string()),
        }
    }
}
```

## Compteur et limite

Avec `maxLength` et `showCount`, l'enveloppe rend `count / max` sous l'éditeur, et le compte passe au rouge dès que la valeur dépasse la limite. Le compte est la `String.length` de la valeur dans les deux formes — des unités de code UTF-16, si bien qu'un caractère astral comme un emoji compte pour 2.

```hikari tsx
import { HkTextarea } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkTextarea modelValue="" maxLength={280} showCount placeholder="Within the limit" />
    <HkTextarea modelValue="This sentence is already past the limit of thirty characters." maxLength={30} showCount />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Textarea {
            model_value: String::new(),
            max_length: Some(280),
            show_count: true,
            placeholder: Some("Within the limit".to_string()),
        }
        Textarea {
            model_value: "This sentence is already past the limit of thirty characters.".to_string(),
            max_length: Some(30),
            show_count: true,
        }
    }
}
```

## Désactivation

Un éditeur désactivé est atténué et ne peut être ni focalisé ni modifié, mais son texte reste lisible et sélectionnable ; l'enveloppe porte le marqueur `hk-textarea-disabled` sur lequel la feuille de style se branche.

```hikari tsx
import { HkTextarea } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkTextarea modelValue="Submitted on 2026-11-18 and locked." rows={3} disabled />
    <HkTextarea modelValue="" rows={3} placeholder="Still editable" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Textarea {
            model_value: "Submitted on 2026-11-18 and locked.".to_string(),
            rows: 3,
            disabled: true,
        }
        Textarea { rows: 3, placeholder: Some("Still editable".to_string()) }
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
| `placeholder` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `rows` | `Number` | `4` | — |
| `autoGrow` | `Boolean` | `false` | — |
| `maxLength` | `Number` | `undefined` | — |
| `showCount` | `Boolean` | `false` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**Propriétés** — `Textarea`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""`. |
| `placeholder` | `Option<String>` | `None` | Native placeholder (Vue default undefined). |
| `disabled` | `bool` | `false` | — |
| `rows` | `u32` | `4` | Visible row count (Vue: `rows`, default 4). |
| `auto_grow` | `bool` | `false` | Auto-grow opt-in (Vue: `autoGrow`); see the header delta — the mirror can only carry the sheet's autogrow face, not the measured height. |
| `max_length` | `Option<u32>` | `None` | Native `maxlength` cap (Vue: `maxLength`, default undefined). |
| `show_count` | `bool` | `false` | Render the `count / max` line (Vue: `showCount`). |
| `class` | `String` | `""` | — |
| `oninput` | `Option<EventHandler<String>>` | `None` | Fires with the field's new text (Vue: `update:modelValue`). |
| `onchange` | `Option<EventHandler<ChangeEvent>>` | `None` | Vue: the `change` emit (a listener the attrs spread brings along). |
| `attrs` | `Vec<(String, String)>` | `[]` | Attributes set on the field element by name, after the component's own — `title`, `data-*`, `aria-*`, test hooks (Vue: the attrs spread on the element). |
| `bare` | `bool` | `false` | Render the field element alone: no wrapper, no counter line, `class` on the element and none of the sheet's own classes — the host draws the chrome and keeps the event wiring. |

<!-- api:end -->

## Accessibilité

- L'éditeur est un `<textarea>` natif, donc il prend le focus à la tabulation et accepte tous les raccourcis de texte de la plateforme. Son `value` passe par l'attribut `value` de l'élément dans les deux formes, si bien que les technologies d'assistance lisent ce que l'hôte a fourni.
- Ce composant ne rend aucune légende, donc donnez-lui un nom depuis l'hôte : un `<label>` à côté (avec `for` et un `id` correspondant), ou `ariaLabel` sur l'élément — passez `label` par [HkInput](./input.md) quand la légende appartient à l'habillage de la boîte.
- Le compteur est du texte ordinaire dans un `div` voisin, pas une région live : rien n'est annoncé pendant la frappe, ce qui évite qu'un long collage interrompe. Annoncez la limite vous-même si un plafond strict compte.
- La barre de défilement native est gardée à dessein — un curseur vivant, la composition IME et la sélection par glisser ont besoin du défileur propre au navigateur.

## Composants associés

- [HkInput](./input.md) — le champ encadré, avec `type="textarea"` pour un éditeur multiligne à légende.
- [HkSearchInput](./search-input.md) — le champ de recherche sur une seule ligne.
- [HkOtpInput](./otp-input.md) — l'autre champ qui publie un seuil d'achèvement.
