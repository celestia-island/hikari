---
title: TemplateText Texte de gabarit
icon: file-braces
component:
  layer: layer1
  group: text-inputs
  order: 110
  vue: HkTemplateText
  rust: TemplateText
---

# TemplateText Texte de gabarit

`HkTemplateText` est la moitié en lecture seule des surfaces de gabarit à trous : un gabarit `{{ token }}` se rend comme ses suites de texte littéral plus une puce en ligne par jeton, si bien qu'un gabarit stocké se lit dans une ligne, une carte ou une vue de détail exactement comme il se lit dans l'éditeur qui l'a produit. Le rendu n'est qu'affichage — l'analyse et la sérialisation de la grammaire sont des inverses exactes à l'octet, si bien que rien de ce qui s'affiche ici ne réécrit jamais ce que contient le stockage.

- Le pendant éditable est [HkTemplateField](./template-field.md) ; les deux partagent une grammaire et un style de puce.
- Une chaîne ordinaire sans placeholder n'a besoin d'aucun composant.

## Importation

```tsx
import { HkTemplateText, type HkTemplateTokenDef } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TemplateText, TemplateTokenDef
use hikari_components::prelude::*; // rsx!, VNode
```

## Texte littéral et puces

Seul `{{ word }}` à identifiant nu à l'intérieur — `[A-Za-z0-9_]` — est un jeton ; tout le reste demeure du texte littéral, si bien qu'une grammaire de moteur plus riche n'est jamais réécrite en silence par le simple fait d'être rendue par ce composant. Une puce écrit toujours la forme canonique `{{ name }}`, quels que soient les espaces utilisés par la valeur stockée.

```hikari tsx
import { HkTemplateText, type HkTemplateTokenDef } from "@celestia-island/hikari";

const tokens: HkTemplateTokenDef[] = [
  { name: "email", label: "Email", description: "The address the message goes to" },
  { name: "md5_email", label: "Email hash", description: "Lower-case MD5 of the address" },
];

export default () => (
  <HkTemplateText content="Hi {{email}}, your key is {{ md5_email }}." tokens={tokens} />
);
```

```hikari rust
let tokens = vec![
    TemplateTokenDef {
        name: "email".to_string(),
        label: Some("Email".to_string()),
        description: Some("The address the message goes to".to_string()),
        group: None,
    },
    TemplateTokenDef {
        name: "md5_email".to_string(),
        label: Some("Email hash".to_string()),
        description: Some("Lower-case MD5 of the address".to_string()),
        group: None,
    },
];
rsx! {
    TemplateText { content: "Hi {{email}}, your key is {{ md5_email }}.".to_string(), tokens: tokens }
}
```

La `description` du vocabulaire devient le `title` de la puce, pour qu'une ligne rendue s'explique encore au survol. `label` et `group` sont des champs du côté menu ; le chemin en lecture seule ne les rend jamais.

## Jetons inconnus et multiligne

Un jeton hors du vocabulaire devient quand même une puce, marquée `data-unknown` — un moteur de rendu ne doit pas cacher en silence une valeur qu'il ne comprend pas. `multiline` échange la suite en ligne contre un bloc qui se coupe à la ligne, ce dont les longues URL dans une colonne étroite ont besoin.

```hikari tsx
import { HkTemplateText, type HkTemplateTokenDef } from "@celestia-island/hikari";

const tokens: HkTemplateTokenDef[] = [
  { name: "base", label: "Base URL", description: "The site's public origin" },
  { name: "lang", label: "Locale", description: "Two-letter language tag" },
];

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "22rem" }}>
    <HkTemplateText content="{{ base }}/{{ lang }}/{{ path }}" tokens={tokens} />
    <HkTemplateText content="{{ base }}/very/long/path/{{ lang }}/index" tokens={tokens} multiline />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:22rem",
        TemplateText {
            content: "{{ base }}/{{ lang }}/{{ path }}".to_string(),
            tokens: vec![
                TemplateTokenDef { name: "base".to_string(), label: Some("Base URL".to_string()), description: Some("The site's public origin".to_string()), group: None },
                TemplateTokenDef { name: "lang".to_string(), label: Some("Locale".to_string()), description: Some("Two-letter language tag".to_string()), group: None },
            ],
            multiline: false,
        }
        TemplateText {
            content: "{{ base }}/very/long/path/{{ lang }}/index".to_string(),
            tokens: vec![
                TemplateTokenDef { name: "base".to_string(), label: Some("Base URL".to_string()), description: Some("The site's public origin".to_string()), group: None },
                TemplateTokenDef { name: "lang".to_string(), label: Some("Locale".to_string()), description: Some("Two-letter language tag".to_string()), group: None },
            ],
            multiline: true,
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
| `content` | `String` | — | ✓ |
| `tokens` | `Array as PropType<readonly HkTemplateTokenDef[]>` | `() => []` | — |
| `multiline` | `Boolean` | `false` | — |

### Rust

**Propriétés** — `TemplateText`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `content` | `String` | `""` | The raw template string, verbatim from storage (Vue: `content`, required there; `""` here parses to an empty shell). |
| `tokens` | `Vec<TemplateTokenDef>` | `[]` | Vocabulary for descriptions / unknown marking. |
| `multiline` | `bool` | `false` | Wrap as a block (long URLs in narrow columns) instead of one inline run — the shell's `data-multiline`. |

<!-- api:end -->

## Accessibilité

- Le composant rend du texte en ligne plus des puces non interactives, donc il n'ajoute ni étape de focus ni rôle : il est lu comme une partie de la phrase environnante, ce dont une prévisualisation a besoin.
- Le texte de la puce est la graphie canonique `{{ name }}`, et son `title` porte la description du vocabulaire — le survol et les technologies d'assistance reçoivent la même explication.
- Un jeton inconnu reste visible et marqué plutôt que caché, si bien qu'un gabarit à placeholder périmé se lit comme cassé au lieu de se lire en silence comme complet.

## Composants associés

- [HkTemplateField](./template-field.md) — la moitié éditable : les mêmes puces, avec un panneau de vocabulaire et un éditeur de puce.
- [HkTagInput](./tag-input.md) — un champ d'étiquettes sur un tableau ordonné de clés.
- [HkMoneyInput](./money-input.md) — un montant en devise sur du texte décimal canonique.
