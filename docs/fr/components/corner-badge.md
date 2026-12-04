---
title: CornerBadge Pastille d'angle
icon: badge-plus
component:
  layer: layer1
  group: data-display
  order: 60
  vue: HkCornerBadge
  rust: CornerBadge
---

# CornerBadge Pastille d'angle

`HkCornerBadge` est la marque ancrée : un point, un compte de notifications plafonné par `N+`, ou un court libellé personnalisé placé sur un coin de — ou à côté de — ce qui se trouve dans le slot par défaut. C'est le composant sur lequel ont convergé toutes les pastilles improvisées « posées sur un déclencheur », et il est décoratif par défaut : il visualise un état que l'ancre expose déjà, et seul son prop `label` le fait annoncer quoi que ce soit.

- Le slot est l'**ancre**, jamais le texte du libellé. Le surcharger faisait fuir le texte propre de chaque enfant ancré dans la pastille, et c'est précisément le défaut que ce composant retire.
- Pour une pastille d'état autonome qui fait partie du flux de contenu, utilisez [Badge](./badge.md) ; pour une puce d'entité retirable, utilisez [Tag](./tag.md).

## Importation

```tsx
import { HkCornerBadge } from "@celestia-island/hikari";
```

```rust
use hikari_components::theme::CornerBadge;  // not in the crate root, see the note below
use hikari_components::prelude::*;          // rsx!, VNode
```

Le miroir Rust vit sous `hikari_components::theme` — le composant de cette page se trouve dans le module de thème de la crate, pas à la racine de la crate, donc `use hikari_components::*;` n'amène pas `CornerBadge` dans la portée et le nom doit être importé depuis son module. Les énumérations `CornerBadgeVariant` et `CornerBadgePlacement` voyagent avec lui depuis le même module, et chaque exemple ci-dessous répète cette importation parce qu'un exemple est compilé à part.

Un bloc de composant `rsx!` n'accepte qu'un identifiant, pas un chemin : `theme::CornerBadge { … }` ne s'analyse pas. L'importation doit être un `use` au niveau du bloc avant le `rsx!` — la forme qu'utilisent les exemples.

La forme Rust est une fonction ordinaire, `CornerBadge(CornerBadgeProps { … })`. Dans `rsx!`, chaque prop peut être omise, et les enfants du composant sont l'ancre.

## Comptes, plafonds et texte personnalisé

`count` rend le nombre. `0` cache la marque sauf avec `showZero` — sémantique de notification — et un compte au-delà de `max` rend `{max}+` ; un compte égal à `max` rend le nombre nu. Sans compte, `text` est le libellé ; une chaîne vide cache la marque. La forme compte l'emporte sur `text`.

La marque elle-même est `aria-hidden` sauf si `label` est fourni, et c'est pourquoi le compte est ici une affirmation visuelle : il n'annonce rien tant que l'hôte ne le nomme pas.

```hikari tsx
import { HkCornerBadge } from "@celestia-island/hikari";
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "32px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkCornerBadge count={3}>
      <HkBadge variant="primary">Inbox</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge count={128} max={99} label="128 unread messages">
      <HkBadge variant="primary">Unread</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge text="beta" variant="info">
      <HkBadge>Release</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge count={0}>
      <HkBadge>Zero</HkBadge>
    </HkCornerBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::{CornerBadge, CornerBadgePlacement, CornerBadgeVariant, CornerBadgeProps};
rsx! {
    div { style: "display:flex;gap:32px;align-items:center",
        CornerBadge { count: Some(3),
            Badge { variant: BadgeVariant::Primary, "Inbox" }
        }
        CornerBadge { count: Some(128), max: Some(99),
            Badge { variant: BadgeVariant::Primary, "Unread" }
        }
        CornerBadge { text: Some("beta".to_string()), variant: CornerBadgeVariant::Info,
            Badge { "Release" }
        }
        CornerBadge { count: Some(0),
            Badge { "Zero" }
        }
    }
}
```

## Points

`dot` rend la forme point nue — le marqueur de feu de circulation — sans aucun texte. Elle s'affiche dès que `dot` est posé, même quand la résolution du texte a caché un compte, et la marque garde alors la géométrie propre au point.

```hikari tsx
import { HkCornerBadge } from "@celestia-island/hikari";
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "32px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkCornerBadge dot variant="success">
      <HkBadge>Online</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge dot variant="error" label="Degraded">
      <HkBadge>Degraded</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge dot>
      <HkBadge>Idle</HkBadge>
    </HkCornerBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::{CornerBadge, CornerBadgePlacement, CornerBadgeVariant, CornerBadgeProps};
rsx! {
    div { style: "display:flex;gap:32px;align-items:center",
        CornerBadge { dot: true, variant: CornerBadgeVariant::Success,
            Badge { "Online" }
        }
        CornerBadge { dot: true, variant: CornerBadgeVariant::Error, label: Some("Degraded".to_string()),
            Badge { "Degraded" }
        }
        CornerBadge { dot: true,
            Badge { "Idle" }
        }
    }
}
```

## Placement et décalage

Les six placements se répartissent en deux familles. `top-right`, `top-left`, `bottom-right` (par défaut) et `bottom-left` **se superposent** à l'ancre : la marque se centre sur le coin, la moitié à cheval sur le bord. `right` et `left` placent la marque dans le flux de l'enveloppe à côté de l'ancre, centrée verticalement, pour que la boîte et le texte propres à l'ancre ne soient jamais recouverts — le défaut des groupes de boutons et des déclencheurs d'onglets.

`offset` est un nombre de pixels de dégagement supplémentaire. Sur un coin, il pousse la marque hors du coin ; sur un côté, il s'ajoute à l'espace partagé. `0` — la valeur par défaut — signifie « posée sur le coin », et n'écrit aucune propriété personnalisée.

```hikari tsx
import { HkCornerBadge } from "@celestia-island/hikari";
import { HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "32px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkCornerBadge count={2} placement="top-right">
      <HkBadge>Sessions</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge count={2} placement="bottom-left" offset={4}>
      <HkBadge>Sessions</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge count={2} placement="right">
      <HkBadge>Filters</HkBadge>
    </HkCornerBadge>
    <HkCornerBadge text="5h" placement="left">
      <HkBadge>Range</HkBadge>
    </HkCornerBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::{CornerBadge, CornerBadgePlacement, CornerBadgeVariant, CornerBadgeProps};
rsx! {
    div { style: "display:flex;gap:32px;align-items:center",
        CornerBadge { count: Some(2), placement: CornerBadgePlacement::TopRight,
            Badge { "Sessions" }
        }
        CornerBadge { count: Some(2), placement: CornerBadgePlacement::BottomLeft, offset: 4,
            Badge { "Sessions" }
        }
        CornerBadge { count: Some(2), placement: CornerBadgePlacement::Right,
            Badge { "Filters" }
        }
        CornerBadge { text: Some("5h".to_string()), placement: CornerBadgePlacement::Left,
            Badge { "Range" }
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
| `variant` | `String as PropType<CornerBadgeVariant>` | `"primary"` | — |
| `dot` | `Boolean` | `false` | — |
| `count` | `Number` | `undefined` | — |
| `max` | `Number` | `undefined` | — |
| `showZero` | `Boolean` | `false` | — |
| `text` | `String` | `undefined` | — |
| `placement` | `String as PropType<CornerBadgePlacement>` | `"bottom-right"` | — |
| `offset` | `Number` | `0` | — |
| `label` | `String` | `undefined` | — |

### Rust

**Propriétés** — `CornerBadge`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `variant` | `CornerBadgeVariant` | `CornerBadgeVariant::Primary` | — |
| `dot` | `bool` | `false` | Bare dot form (the green/red/traffic light) — renders no text. |
| `count` | `Option<i64>` | `None` | Count form: the number, or `{max}+` past `max`, hidden at `0` unless `show_zero`. |
| `max` | `Option<i64>` | `None` | — |
| `show_zero` | `bool` | `false` | — |
| `text` | `Option<String>` | `None` | Custom label text (the pill form). |
| `placement` | `CornerBadgePlacement` | `CornerBadgePlacement::BottomRight` | Where the mark hangs (Vue: `placement`; the three corner families overlay, `Right`/`Left` sit beside the anchor). |
| `offset` | `i64` | `0` | Extra clearance in px. |
| `label` | `Option<String>` | `None` | Accessible name; without it the mark is decorative (`aria-hidden`). |
| `children` | `Element` | `(empty)` | The anchored child (Vue: the default slot). |

<!-- api:end -->

## Accessibilité

- Sans `label`, la marque est une décoration `aria-hidden="true"` : elle est entièrement sautée, ce qui est juste quand l'ancre dit déjà la même chose. Passez `label` quand le compte n'est annoncé nulle part ailleurs — la marque devient alors `role="img"` avec cet `aria-label`, le seul chemin qu'a un compte vers un lecteur d'écran.
- La marque pose `pointer-events: none` et n'est pas focalisable, donc elle ne vole jamais un clic ni une étape de tabulation à l'ancre.
- Un placement latéral (`right` / `left`) se lit dans l'ordre du document après l'ancre ; la feuille de style le fait passer avant l'ancre sur `left` sans changer le DOM, donc gardez le libellé signifiant à lui seul.
- Le libellé doit se lire comme une phrase complète — « 128 messages non lus » plutôt que « 128 », qui s'annonce comme un nombre nu sans sujet.

## Composants associés

- [Badge](./badge.md) — le libellé autonome codé par teinte, pour le flux de contenu plutôt que pour le coin d'une ancre.
- [Tag](./tag.md) — la puce d'entité retirable.
- [HkAvatar](./avatar.md) — la puce d'identité ronde qui porte habituellement cette marque.
