---
title: SearchInput Champ de recherche
icon: search
component:
  layer: layer1
  group: text-inputs
  order: 30
  vue: HkSearchInput
  rust: SearchInput
---

# SearchInput Champ de recherche

`HkSearchInput` est le champ de recherche nu : un glyphe de loupe à gauche, un élément natif `type="search"` et un bouton d'effacement qui apparaît tant que le champ contient du texte. C'est une boîte et un champ, sans légende, sans indication et sans ligne d'erreur — la forme que veut un en-tête de liste ou une barre de commandes, pas celle que veut une ligne de formulaire.

- Pour un champ libellé dans un formulaire, utilisez [HkInput](./input.md) avec une loupe en `#prefixIcon`.
- Pour un point d'entrée de recherche dans l'habillage de page qui ouvre une palette, préférez le déclencheur de palette à un champ toujours ouvert.
- Pour filtrer un tableau de données, gardez ce champ mais liez-le avec un court `debounce`.

## Importation

```tsx
import { HkSearchInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SearchInput, SearchInputSize
use hikari_components::prelude::*; // rsx!, VNode
```

La forme Rust est une fonction ordinaire, `SearchInput(SearchInputProps { … })`. Contrairement à Vue, son prop `debounce` est accepté mais inerte : le miroir n'émet `search` que sur Entrée et laisse la fenêtre de debounce à l'hôte.

## Tailles

Trois paliers — `sm`, `md` (par défaut), `lg` — portés par `hk-search-input-{size}`. `sm` convient à une barre d'outils dense, `lg` à une recherche de tête pleine largeur.

```hikari tsx
import { HkSearchInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };

export default () => (
  <div style={column}>
    <HkSearchInput modelValue="" placeholder="Small" size="sm" />
    <HkSearchInput modelValue="" placeholder="Medium" />
    <HkSearchInput modelValue="" placeholder="Large" size="lg" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        SearchInput {
            placeholder: Some("Small".to_string()),
            size: SearchInputSize::Sm,
        }
        SearchInput { placeholder: Some("Medium".to_string()) }
        SearchInput {
            placeholder: Some("Large".to_string()),
            size: SearchInputSize::Lg,
        }
    }
}
```

## Le bouton d'effacement

Le bouton de queue ne se rend que tant que le champ contient du texte et qu'il est actif. Sa pression émet `update:modelValue` avec une chaîne vide, puis `clear` ; en Vue, le champ reprend le focus pour que l'utilisateur puisse taper aussitôt la requête suivante. Passez `clearAriaLabel` pour nommer le bouton vous-même — il vaut par défaut « Clear search » localisé.

```hikari tsx
import { HkSearchInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "320px" };
const query = ref("invoice");

export default () => (
  <div style={column}>
    <HkSearchInput
      modelValue={query.value}
      onUpdate:modelValue={(value) => (query.value = value)}
      onClear={() => (query.value = "")}
      placeholder="Search invoices"
      clearAriaLabel="Clear the invoice query"
    />
    <HkSearchInput modelValue="" placeholder="Nothing typed, nothing to clear" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        SearchInput {
            model_value: "invoice".to_string(),
            placeholder: Some("Search invoices".to_string()),
            clear_aria_label: "Clear the invoice query".to_string(),
        }
        SearchInput { placeholder: Some("Nothing typed, nothing to clear".to_string()) }
    }
}
```

## Debounce et désactivation

Vue observe `modelValue` et émet `search` à chaque changement — via un `setTimeout` de `debounce` millisecondes quand ce prop est supérieur à 0 — et vide le minuteur en attente sur Entrée. Le miroir Rust ne lit aucune valeur de champ depuis un événement de touche, si bien que son Entrée transmet le `model_value` contrôlé et ne programme jamais de minuteur. Un champ désactivé retire d'un coup l'interactivité du marqueur de taille, le bouton d'effacement et toute saisie. La barrière du miroir s'en tient au champ lui-même : `debounce` y est accepté et inerte, et le compteur de dernière recherche est une interaction côté Vue qu'une capture statique ne peut pas exécuter.

```hikari tsx
import { HkSearchInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center" };
const hits = ref("—");

export default () => (
  <div style={row}>
    <div style={{ width: "220px" }}>
      <HkSearchInput
        modelValue=""
        placeholder="Debounced search"
        debounce={250}
        onSearch={(value) => (hits.value = value || "—")}
      />
    </div>
    <div style={{ width: "220px" }}>
      <HkSearchInput modelValue="locked" disabled />
    </div>
    <span>Last search: {hits.value}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;flex-wrap:wrap;align-items:center",
        div { style: "width:220px",
            SearchInput {
                placeholder: Some("Debounced search".to_string()),
            }
        }
        div { style: "width:220px",
            SearchInput { model_value: "locked".to_string(), disabled: true }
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
| `placeholder` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `debounce` | `Number` | `0` | — |
| `clearAriaLabel` | `String` | `""` | — |
| `role` | `String` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `string` |
| `search` | `string` |
| `clear` | — |

### Rust

**Propriétés** — `SearchInput`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""` (controlled). |
| `placeholder` | `Option<String>` | `None` | Native placeholder; `None` falls back to the i18n default exactly like Vue's `placeholder ?? t("hikari::searchInput.placeholder", "Search…")`. |
| `disabled` | `bool` | `false` | — |
| `size` | `SearchInputSize` | `SearchInputSize::Md` | Size step (`hk-search-input-{size}`). |
| `debounce` | `f64` | `0.0` | Vue's `debounce` (ms). |
| `clear_aria_label` | `String` | `""` | Vue's `clearAriaLabel`; the empty default falls back to the i18n string, exactly Vue's <code>clearAriaLabel &#124;&#124; t(...)</code>. |
| `oninput` | `Option<EventHandler<String>>` | `None` | Vue: `update:modelValue` — the field's new text. |
| `onsearch` | `Option<EventHandler<String>>` | `None` | Vue: the `search` emit (the mirror fires it on Enter only). |
| `onclear` | `Option<EventHandler<()>>` | `None` | Vue: the `clear` emit (after the clearing `update:modelValue`). |

<!-- api:end -->

## Accessibilité

- Le champ est un `<input type="search">` natif, si bien que les technologies d'assistance l'annoncent comme une zone de recherche et que les claviers mobiles proposent une touche de recherche. Il n'a pas de légende, donc donnez-lui un nom : un `aria-label` sur l'élément, ou un libellé visible câblé avec `for` / `id`.
- En Vue, tout attribut non déclaré atterrit sur le champ, pas sur la boîte — `aria-label`, `aria-controls`, `aria-activedescendant` et `role="combobox"` (déclarez `role` comme prop) atteignent l'input. `class` et `style` restent sur la boîte. Le miroir Rust n'a pas de sac d'attributs : le champ porte les attributs qu'il rend.
- Le bouton d'effacement est nommé par `clearAriaLabel` (ou par le défaut localisé) et est retiré de l'ordre de tabulation à dessein (`tabindex="-1"`) : Échap ou l'effacement propre au clavier gardent le focus sur le champ, et une tabulation au-delà du champ ne s'y arrête jamais.
- `search` se déclenche à chaque changement et n'est pas une région live : débouncez-le à la source plutôt que d'annoncer chaque valeur intermédiaire.
- Libellez ce champ, pas seulement sa boîte : la boîte est de l'habillage, le champ est le contrôle.

## Composants associés

- [HkInput](./input.md) — le champ libellé, avec une loupe comme `#prefixIcon`.
- [HkNumberInput](./number-input.md) — le champ numérique avec une colonne de pas à pas.
- [HkPhoneInput](./phone-input.md) — un champ dont l'affixe de gauche est un sélecteur de pays.
- [HkOtpInput](./otp-input.md) — une cellule par caractère pour les codes à usage unique.
