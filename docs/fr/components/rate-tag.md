---
title: Étiquette de débit
icon: activity
component:
  layer: layer1
  group: data-display
  order: 115
  vue: HkRateTag
  rust: RateTag
---

# RateTag

`HkRateTag` est une lecture de débit de transfert : une seule ligne horizontale portant le chiffre clair `formatBytes` (échelle IEC — B / KiB / MiB / GiB, chiffres tabulaires) suivie de la paire d'unité « /s » en encre atténuée — `1.2 MiB/s`. C'est une pièce de business générale, pas un champ de formulaire : les hôtes affichent des débits compacts par ligne dans les tableaux, les docks et les lignes de statut, et le chiffre suit la prop en direct.

- La valeur est le pur résultat `formatBytes` de la magnitude — le « par seconde » est porté par les segments d'unité atténués.
- Une entrée non finie ou négative rend la valeur déterministe `0 B` ; la ligne complète `0 B/s` se rend quand même — l'appelant possède l'état vide.
- La lecture est SANS coque : le chip qui l'enveloppe possède le padding, le fond et le rayon — dans le dock c'est un `HkTag size="sm"`.

## Import

```tsx
import { HkRateTag } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // RateTag
use hikari_components::prelude::*; // rsx!, VNode
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `bytesPerSecond` | `Number as PropType<number>` | — | ✓ |

### Rust

**Propriétés** — `RateTag`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `bytes_per_second` | `f64` | `0.0` | Bytes per second; non-finite / negative renders the deterministic "0 B" value. |

<!-- api:end -->

## Usage — la puce de vitesse du dock

Le premier consommateur est le dock de chargement de l'espace de travail : les lignes de téléchargement placent la lecture à l'extrémité droite de la ligne, dans un chip `HkTag size="sm"`, pour que chaque ligne lise sa vitesse à la même adresse visuelle.

```hikari tsx
import { HkRateTag, HkTag } from "@celestia-island/hikari";

export default () => (
  <HkTag size="sm" class="s-loading-dock__speed" aria-hidden="true">
    <HkRateTag bytesPerSecond={1258291.2} />
  </HkTag>
);
```