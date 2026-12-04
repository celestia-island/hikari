---
title: IconChip Puce à icône
icon: square-round-corner
component:
  layer: layer1
  group: data-display
  order: 70
  vue: HkIconChip
  rust: IconChip
---

# IconChip Puce à icône

`HkIconChip` est la puce d'icône de tête standard : un petit carré arrondi peint dans une teinte à 12 % d'une couleur de teinte, avec cette même teinte comme encre du glyphe. C'est l'anatomie qui était autrefois copiée-collée en styles en ligne à travers les lignes de personnel, les en-têtes de carte et les bandes de statistiques — désormais un composant, une palette. La puce est purement décorative par contrat : sa racine est `aria-hidden="true"`, si bien que le sens du glyphe doit être porté par le texte à côté d'elle.

- La palette de teintes est celle que possède la carte de statistique (`primary` / `info` / `success` / `warning` / `error` / `muted`), si bien qu'une puce dans une carte de statistique correspond toujours à la couleur de santé propre à cette carte.
- Quand le glyphe *est* l'action, le contrôle est un [HkIconButton](./icon-button.md) ; une puce ne prend jamais le focus et n'émet jamais d'événement.
- Un glyphe qui a besoin de son propre nom accessible appartient à un contrôle libellé, pas à la puce : la puce est sautée par les technologies d'assistance à dessein.

## Importation

```tsx
import { HkIconChip } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // IconChip, IconChipTone, IconChipSize
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## Teintes

Six teintes, `primary` par défaut. La teinte pilote les deux canaux à la fois : l'arrière-plan est un voile de 12 % de la couleur de teinte et le glyphe est peint dans cette couleur, si bien qu'une puce ne se lit jamais comme une boîte grise avec une marque colorée. Le prop `icon` de Vue prend un composant (un export lucide) ; le prop Rust est un `MdiIcon` typé.

```hikari tsx
import { HkIconChip } from "@celestia-island/hikari";
import { Coins, Cpu, ShieldAlert, TriangleAlert, CircleCheck, CircleHelp } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkIconChip icon={Coins} />
    <HkIconChip icon={Cpu} tone="info" />
    <HkIconChip icon={CircleCheck} tone="success" />
    <HkIconChip icon={TriangleAlert} tone="warning" />
    <HkIconChip icon={ShieldAlert} tone="error" />
    <HkIconChip icon={CircleHelp} tone="muted" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        IconChip { icon: MdiIcon::Package }
        IconChip { icon: MdiIcon::Cog, tone: IconChipTone::Info }
        IconChip { icon: MdiIcon::Check, tone: IconChipTone::Success }
        IconChip { icon: MdiIcon::AlertTriangle, tone: IconChipTone::Warning }
        IconChip { icon: MdiIcon::Alert, tone: IconChipTone::Error }
        IconChip { icon: MdiIcon::Help, tone: IconChipTone::Muted }
    }
}
```

## Tailles

Deux paliers de boîte : `md` (par défaut) est un carré de 28 px avec un glyphe de 15 px, et `sm` un carré de 24 px avec un glyphe de 13 px — le palier qui tient dans une ligne de tableau dense. Le glyphe est mis à l'échelle par le composant, pas par l'appelant, pour que les deux paliers restent proportionnés.

```hikari tsx
import { HkIconChip } from "@celestia-island/hikari";
import { Coins, Server } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkIconChip icon={Coins} size="md" />
    <HkIconChip icon={Coins} size="sm" />
    <HkIconChip icon={Server} size="sm" tone="info" />
    <span>Small chips sit on the same baseline as a dense row's text.</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        IconChip { icon: MdiIcon::Package, size: IconChipSize::Md }
        IconChip { icon: MdiIcon::Package, size: IconChipSize::Sm }
        IconChip { icon: MdiIcon::Table, size: IconChipSize::Sm, tone: IconChipTone::Info }
        span { "Small chips sit on the same baseline as a dense row's text." }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `icon` | `[Object, Function] as PropType<Component>` | — | ✓ |
| `tone` | `String as PropType<StatTone>` | `"primary"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |

### Rust

**Propriétés** — `IconChip`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `icon` | `MdiIcon` | `MdiIcon::Help` | The glyph (Rust: a typed MDI icon — Vue passes a component). |
| `tone` | `IconChipTone` | `IconChipTone::Primary` | — |
| `size` | `IconChipSize` | `IconChipSize::Md` | — |

<!-- api:end -->

## Accessibilité

- La racine de la puce porte `aria-hidden="true"`, si bien que le glyphe n'atteint jamais l'arbre d'accessibilité comme image sans nom. C'est le texte à côté — le titre de la ligne, le libellé de la carte — qui nomme la chose.
- Rien dans la puce n'est focalisable et la puce n'émet aucun événement, si bien qu'elle n'ajoute aucune étape à l'ordre de tabulation et ne vole jamais un clic à sa ligne.
- Une teinte n'est qu'un canal de couleur : elle n'encode aucun texte pour les technologies d'assistance. Quand un état doit être annoncé, mettez les mots dans le texte adjacent, pas dans l'encre de la puce.

## Composants associés

- [HkIconButton](./icon-button.md) — le pendant cliquable quand le glyphe lui-même est l'action.
- [HkStatusRow](./status-row.md) — la ligne qui monte une puce dans son slot de tête et la teinte de la teinte propre à la ligne.
- [HkStatusPill](./status-pill.md) — la lecture de santé compacte, quand l'état a besoin d'un point et de mots plutôt que d'une icône.
