---
title: Badge Pastille
icon: badge
component:
  layer: layer1
  group: data-display
  order: 20
  vue: HkBadge
  rust: Badge
---

# Badge Pastille

`HkBadge` est le petit libellé codé par teinte : une pastille (ou un carré, ou un point nu) qui marque un contenu d'un état — un compte, une version, un « bêta », un indicateur en direct — sans prendre de clic. Son modèle de couleur est piloté par variables : un `variant` règle de façon cohérente les canaux du texte, de l'arrière-plan et de la bordure, et `color` / `bgColor` / `borderColor` surchargent un canal isolé.

- Une puce retirable dont le × déclenche le retrait — un jeton, un filtre, une sélection — est un [Tag](./tag.md).
- Un compte ou un point épinglé au coin d'un autre élément est un [HkCornerBadge](./corner-badge.md).
- Une puce d'identité qui porte la photo ou l'initiale d'une personne est un [HkAvatar](./avatar.md).

## Importation

```tsx
import { HkBadge } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Badge, BadgeVariant, BadgeSize
use hikari_components::prelude::*; // rsx!, VNode
```

La forme Rust est une fonction ordinaire, `Badge(BadgeProps { … })`. Dans `rsx!`, chaque prop peut être omise et les enfants du composant forment le texte de la pastille — `Badge { "Beta" }` rend le même balisage que `<HkBadge>Beta</HkBadge>`.

## Variantes

Sept teintes : `default` (la pastille neutre simple), `primary`, `success`, `error`, `warning`, `info` et `muted`. Chacune règle les trois canaux de couleur d'un coup, et chacune suit la palette du thème, si bien qu'un hôte thémé les recolore ensemble.

```hikari tsx
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkBadge>Default</HkBadge>
    <HkBadge variant="primary">Primary</HkBadge>
    <HkBadge variant="success">Success</HkBadge>
    <HkBadge variant="warning">Warning</HkBadge>
    <HkBadge variant="error">Error</HkBadge>
    <HkBadge variant="info">Info</HkBadge>
    <HkBadge variant="muted">Muted</HkBadge>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Badge { "Default" }
        Badge { variant: BadgeVariant::Primary, "Primary" }
        Badge { variant: BadgeVariant::Success, "Success" }
        Badge { variant: BadgeVariant::Warning, "Warning" }
        Badge { variant: BadgeVariant::Error, "Error" }
        Badge { variant: BadgeVariant::Info, "Info" }
        Badge { variant: BadgeVariant::Muted, "Muted" }
    }
}
```

## Taille, forme et typographie

`size` a deux paliers, `sm` et `md` (par défaut), portés par `data-size`. `pill` vaut vrai par défaut ; `pill={false}` donne la puce à coins carrés. `mono` fait passer le libellé à la famille monospace et `uppercase` le met en capitales avec un peu d'interlettrage en plus — utile pour une étiquette de version ou un code.

```hikari tsx
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkBadge size="sm">Small</HkBadge>
    <HkBadge>Medium</HkBadge>
    <HkBadge pill={false}>Square</HkBadge>
    <HkBadge mono>v0.55.530</HkBadge>
    <HkBadge uppercase variant="info">Beta</HkBadge>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Badge { size: BadgeSize::Sm, "Small" }
        Badge { "Medium" }
        Badge { pill: false, "Square" }
        Badge { mono: true, "v0.55.530" }
        Badge { uppercase: true, variant: BadgeVariant::Info, "Beta" }
    }
}
```

## Point et surcharges de couleur

`dot` place un petit marqueur rond avant le texte, et sans aucun contenu la pastille se réduit au point seul — la pastille abandonne sa marge intérieure, sa bordure et son arrière-plan pour que ce qui reste soit l'indicateur, et non un point dans une pastille vide. Dans la forme Vue, `pulse` anime ce point (un état en direct / en cours) ; il ne prend effet qu'avec `dot`, et un hôte sous `prefers-reduced-motion` reçoit le point immobile.

Les trois props de couleur écrivent les propriétés personnalisées `--hk-badge-text` / `--hk-badge-bg` / `--hk-badge-border`, si bien qu'elles surchargent exactement un canal de la variante et laissent les deux autres intacts.

```hikari tsx
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkBadge variant="success" dot>Online</HkBadge>
    <HkBadge variant="error" dot pulse>Live</HkBadge>
    <HkBadge variant="success" dot />
    <HkBadge color="#7c3aed" bgColor="#f3e8ff" borderColor="#d8b4fe">Custom ink</HkBadge>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Badge { variant: BadgeVariant::Success, dot: true, "Online" }
        Badge { variant: BadgeVariant::Error, dot: true, "Live" }
        Badge { variant: BadgeVariant::Success, dot: true }
        Badge {
            color: Some("#7c3aed".to_string()),
            bg_color: Some("#f3e8ff".to_string()),
            border_color: Some("#d8b4fe".to_string()),
            "Custom ink"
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
| `variant` | `String as PropType<BadgeVariant>` | `"default"` | — |
| `dot` | `Boolean` | `false` | — |
| `pulse` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |
| `mono` | `Boolean` | `false` | — |
| `uppercase` | `Boolean` | `false` | — |
| `pill` | `Boolean` | `true` | — |
| `color` | `String` | `undefined` | — |
| `bgColor` | `String` | `undefined` | — |
| `borderColor` | `String` | `undefined` | — |

### Rust

**Propriétés** — `Badge`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `variant` | `BadgeVariant` | `BadgeVariant::Default` | — |
| `dot` | `bool` | `false` | Render the leading dot marker. |
| `size` | `BadgeSize` | `BadgeSize::Md` | — |
| `mono` | `bool` | `false` | Monospace ink (`data-mono`). |
| `uppercase` | `bool` | `false` | Uppercase ink (`data-uppercase`). |
| `pill` | `bool` | `true` | Pill radius (Vue default true; `false` emits `data-pill="false"`). |
| `color` | `Option<String>` | `None` | `--hk-badge-text` override. |
| `bg_color` | `Option<String>` | `None` | `--hk-badge-bg` override. |
| `border_color` | `Option<String>` | `None` | `--hk-badge-border` override. |
| `children` | `Element` | `(empty)` | The badge content (Vue: the default slot). |

<!-- api:end -->

## Accessibilité

- La pastille est un `<span>` : elle ne porte aucun rôle, n'est pas focalisable et ne prend aucun clic, donc elle n'entre jamais dans l'ordre de tabulation.
- Le texte est le contenu accessible — une couleur de variante ne l'est jamais. Une pastille qui ne dit « Success » que par son remplissage vert est annoncée comme le mot « Success » et rien de plus, donc gardez le sens dans le texte.
- Un point sans texte rend un marqueur vide, qui est décoratif ; il n'annonce rien, et c'est délibéré. Si le point est le seul porteur de l'état, mettez l'état dans le texte environnant.
- `uppercase` n'est qu'une transformation visuelle : le nœud de texte garde sa casse d'origine pour les technologies d'assistance et pour le copier-coller.

## Composants associés

- [Tag](./tag.md) — la puce retirable, avec un bouton de fermeture facultatif.
- [HkCornerBadge](./corner-badge.md) — un point ou un compte ancré au coin d'un autre élément.
- [HkAvatar](./avatar.md) — la puce d'identité ronde.
