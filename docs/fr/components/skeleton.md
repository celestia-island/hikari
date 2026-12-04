---
title: Skeleton Squelette
icon: bone
component:
  layer: layer1
  group: feedback
  order: 60
  vue: HkSkeleton
  rust: Skeleton
---

# Skeleton Squelette

`HkSkeleton` est le bloc substitut qui miroite : une barre arrondie de la bonne taille, postée là où le contenu arrivera, pour qu'une mise en page garde sa forme au lieu de sauter quand les données arrivent.

- Une pile entière de lignes séparées par un seul palier d'espacement est un [HkSkeletonList](./skeleton-list.md), qui n'existe qu'en Vue et compose cet atome.
- Une attente sans nom — une sauvegarde, une connexion, une navigation — est un [HkSpinner](./spinner.md) ; un squelette n'a de sens que lorsque la forme de la réponse est déjà connue.
- Une fois le chargement terminé sans rien à afficher, le substitut est remplacé par un [HkEmptyState](./empty-state.md), pas par une région vide.

## Importation

```tsx
import { HkSkeleton, type SkeletonTone } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Skeleton, SkeletonTone
use hikari_components::prelude::*; // rsx!, VNode
```

## Largeur, hauteur et rayon

`width` et `height` sont des longueurs CSS, si bien qu'une ligne de texte sur une carte fait `100%` de large et `16px` de haut, tandis qu'un avatar typique est un carré à rayon circulaire. `radius` règle le traitement des coins — passez `"50%"` pour un cercle, ou n'importe quel jeton que la feuille connaît. `animated` (actif par défaut) lance le balayage miroitant ; le désactiver donne un bloc immobile, le choix plus calme pour une région qui se recharge souvent.

```hikari tsx
import { HkSkeleton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkSkeleton height="20px" />
    <HkSkeleton width="60%" height="16px" />
    <HkSkeleton width="40px" height="40px" radius="50%" />
    <HkSkeleton height="16px" animated={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        Skeleton { height: "20px".to_string() }
        Skeleton { width: "60%".to_string(), height: "16px".to_string() }
        Skeleton { width: "40px".to_string(), height: "40px".to_string(), radius: "50%".to_string() }
        Skeleton { height: "16px".to_string(), animated: false }
    }
}
```

## Teinte

`tone` choisit l'encre du bloc : `primary` (par défaut) ou `muted`, le gris plus discret utilisé quand le substitut repose sur une surface déjà teintée. Les deux teintes miroitent ; seule la couleur au repos change.

```hikari tsx
import { HkSkeleton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const card: CSSProperties = {
  display: "grid",
  gap: "12px",
  padding: "16px",
  border: "1px solid #e4e4e7",
  borderRadius: "8px",
  background: "#fafafa",
};

export default () => (
  <div style={card}>
    <HkSkeleton height="16px" tone="muted" />
    <HkSkeleton height="16px" tone="muted" width="80%" />
    <HkSkeleton height="16px" width="50%" />
  </div>
);
```

```hikari rust
rsx! {
    div {
        style: "display:grid;gap:12px;padding:16px;border:1px solid #e4e4e7;border-radius:8px;background:#fafafa",
        Skeleton { height: "16px".to_string(), tone: SkeletonTone::Muted }
        Skeleton { height: "16px".to_string(), tone: SkeletonTone::Muted, width: "80%".to_string() }
        Skeleton { height: "16px".to_string(), width: "50%".to_string() }
    }
}
```

## Lignes dans le miroir Rust

Le miroir Rust garde une facilité que Vue n'a pas : `rows` rend N lignes empilées dans le conteneur de liste de la feuille, chaque ligne en pleine largeur sauf la dernière, à 60 %, pour que le bloc se lise comme du texte plutôt que comme une barre pleine. Un `rows` de un (ou absent) est exactement l'atome Vue — voir la note d'API ci-dessous, et préférez [HkSkeletonList](./skeleton-list.md) côté Vue.

```hikari tsx
import { HkSkeleton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkSkeleton height="16px" />
    <HkSkeleton height="16px" />
    <HkSkeleton width="60%" height="16px" />
  </div>
);
```

```hikari rust
rsx! {
    Skeleton { rows: Some(3), height: "16px".to_string() }
}
```

## Accessibilité

- Chaque bloc est `aria-hidden` : le substitut est une décoration, et un lecteur d'écran ne doit pas annoncer une pile de div vides.
- Annoncez plutôt l'attente sur le conteneur — `aria-busy="true"` sur la région en cours de chargement, retiré quand les données arrivent.
- Le miroitement est une animation de feuille de style ; aucun prop ne l'arrête instance par instance au-delà de `animated={false}`. Proposez cette variante immobile là où le mouvement distrairait.
- Dimensionnez les blocs d'après les métriques du vrai contenu ; un substitut qui modifie la mise en page au chargement est pire que pas de substitut du tout.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `width` | `String` | `"100%"` | — |
| `height` | `String` | `"16px"` | — |
| `radius` | `String` | `"var(--hk-radius-sm, 4px)"` | — |
| `animated` | `Boolean` | `true` | — |
| `tone` | `String as PropType<SkeletonTone>` | `"primary"` | — |

### Rust

**Propriétés** — `Skeleton`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `width` | `String` | `"100%".to_string()` | Vue default `"100%"`. |
| `height` | `String` | `"16px".to_string()` | Vue default `"16px"`. |
| `radius` | `String` | `"var(--hk-radius-sm, 4px)".to_string()` | Vue default `"var(--hk-radius-sm, 4px)"`. |
| `animated` | `bool` | `true` | Shimmer sweep (`data-animated`; Vue default true, `false` omits the attribute entirely). |
| `tone` | `SkeletonTone` | `SkeletonTone::Primary` | Vue default `"primary"`. |
| `rows` | `Option<u32>` | `None` | Mirror-only rows convenience — `None` is the Vue atom (see the header delta). |

<!-- api:end -->

## Composants associés

- [HkSkeletonList](./skeleton-list.md) — une pile de ces blocs avec un seul espace et une seule teinte.
- [HkSpinner](./spinner.md) — un indicateur d'occupation pour une attente sans forme connue.
- [HkEmptyState](./empty-state.md) — le panneau pour un chargement terminé sans rien à afficher.
- [HkProgressBar](./progress-bar.md) — une attente mesurable affichée sous forme de piste.
