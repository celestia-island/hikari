---
title: CopyBadge Pastille de copie
icon: copy
component:
  layer: layer1
  group: data-display
  order: 160
  vue: HkCopyBadge
  rust: CopyBadge
---

# CopyBadge Pastille de copie

`HkCopyBadge` est le standard maison des étiquettes interactives : une pastille qui ne sélectionne jamais de texte et qui copie au clic, avec une infobulle « Click to copy ». La sélection de texte est désactivée sur toutes les pastilles ; celle-ci ajoute les autres moitiés du contrat — l'indication au survol et la copie elle-même, routée par le chemin presse-papiers-avec-notification partagé pour que chaque hôte confirme avec la même notification localisée.

- Le libellé rendu est la charge utile par défaut ; passez `value` quand la chaîne à copier diffère de ce qui est affiché (un identifiant d'affichage court adossé à un plus long).
- Une étiquette qui n'est qu'un libellé est un [HkTag](./tag.md) ; une lecture d'état est un [HkStatusPill](./status-pill.md). La pastille de copie est celle qui est un *bouton*.
- `action` échange purement et simplement le comportement du clic (ouvrir un panneau, sauter à un enregistrement). Ce n'est honnête que si l'infobulle cesse de prétendre copier — passez `tooltip` en même temps.

## Importation

```tsx
import { HkCopyBadge } from "@celestia-island/hikari";
```

```rust
use hikari_components::theme::copy_badge::CopyBadge; // under `theme::copy_badge`, not at the crate root
use hikari_components::prelude::*;                   // rsx!, VNode, Callback, BadgeVariant, BadgeSize
```

L'importation Rust est délibérément la forme longue : `CopyBadge` est déclaré dans `theme/copy_badge.rs` et la racine de la crate ne le réexporte pas — `theme/mod.rs` réexporte les éléments du module, mais le `pub use theme::{ … }` propre à la racine ne liste que l'API du thème, donc ni `use hikari_components::*` ni `use hikari_components::theme::CopyBadge` n'amènent le composant. La forme Rust est sans état et ne possède aucun presse-papiers : `on_copy` reçoit la charge utile résolue et c'est l'hôte qui fait l'écriture et la notification de confirmation.

## La face de copie

Un clic arrête d'abord la propagation — une étiquette dans une ligne sélectionnable copie sans sélectionner la ligne — puis copie. Le chemin clavier est Entrée ou Espace, empêché de faire défiler et stoppé avant d'atteindre la ligne, puis la même activation. `value` conserve ses espaces tels quels ; une `value` vide ne copie rien, et sans `value` c'est le libellé rogné qui est la charge utile.

Seule une barrière TSX peut montrer l'interaction en direct ; cliquez la pastille ci-dessous et la charge utile est copiée par le chemin presse-papiers-avec-notification partagé.

```hikari tsx
import { HkCopyBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkCopyBadge>acct_9f2c41</HkCopyBadge>
    <HkCopyBadge value="build_7c3e91aa4f2b">build_7c3e</HkCopyBadge>
    <HkCopyBadge variant="primary">#release-055</HkCopyBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::copy_badge::CopyBadge;
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        CopyBadge { label: "acct_9f2c41".to_string() }
        CopyBadge {
            label: "build_7c3e".to_string(),
            value: Some("build_7c3e91aa4f2b".to_string()),
        }
        CopyBadge { label: "#release-055".to_string(), variant: BadgeVariant::Primary }
    }
}
```

La barrière Rust rend les faces statiques de la pastille : une capture ne peut pas exécuter de clic, donc le chemin de copie y est le puits `on_copy` — l'hôte le câble et possède l'écriture dans le presse-papiers et la notification.

## Anatomie de la pastille

`variant` et `size` sont les jetons propres à `HkBadge` (`default` / `primary` / `success` / `error` / `warning` / `info` / `muted`, et `sm` / `md`), pour que la pastille corresponde à la badge voisine. `mono` fait passer le libellé à la face monospace, `uppercase` le met en capitales, `pill` (actif par défaut) l'arrondit entièrement, `dot` ajoute le point d'état de tête — qui, sans libellé, se réduit à une pastille à point seul. `color`, `bgColor` et `borderColor` surchargent la teinte par les variables CSS de la pastille.

```hikari tsx
import { HkCopyBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkCopyBadge variant="success" size="sm">ready</HkCopyBadge>
    <HkCopyBadge variant="warning" dot>degraded</HkCopyBadge>
    <HkCopyBadge variant="info" mono>trace_4a91</HkCopyBadge>
    <HkCopyBadge variant="muted" uppercase pill={false}>edge-2</HkCopyBadge>
    <HkCopyBadge bgColor="#eef2ff" color="#3730a3">themed</HkCopyBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::copy_badge::CopyBadge;
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        CopyBadge { label: "ready".to_string(), variant: BadgeVariant::Success, size: BadgeSize::Sm }
        CopyBadge { label: "degraded".to_string(), variant: BadgeVariant::Warning, dot: true }
        CopyBadge { label: "trace_4a91".to_string(), variant: BadgeVariant::Info, mono: true }
        CopyBadge {
            label: "edge-2".to_string(),
            variant: BadgeVariant::Muted,
            uppercase: true,
            pill: false,
        }
        CopyBadge {
            label: "themed".to_string(),
            bg_color: Some("#eef2ff".to_string()),
            color: Some("#3730a3".to_string()),
        }
    }
}
```

## Faces désactivée et d'action

`disabled` abandonne entièrement l'interactivité : ni infobulle, ni curseur pointeur, ni sémantique de bouton — la face de pastille inerte ordinaire est rendue, la classe réservée à la copie étant retirée pour que les règles de curseur et de focus de la feuille ne s'appliquent pas davantage. `action` remplace la copie par une fonction de rappel et doit venir avec son propre `tooltip`, sinon l'indication au survol continue de prétendre copier.

```hikari tsx
import { HkCopyBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };
const open = () => window.alert("The host opens its own panel here.");

export default () => (
  <div style={row}>
    <HkCopyBadge disabled>acct_9f2c41</HkCopyBadge>
    <HkCopyBadge action={open} tooltip="Open the run panel">#run-4a91</HkCopyBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::copy_badge::CopyBadge;
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        CopyBadge { label: "acct_9f2c41".to_string(), disabled: true }
        CopyBadge {
            label: "#run-4a91".to_string(),
            action: Some(Callback::new(|_unit: ()| {})),
            tooltip: Some("Open the run panel".to_string()),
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
| `value` | `String` | `undefined` | — |
| `tooltip` | `String` | `undefined` | — |
| `action` | `Function as PropType<() => void>` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `variant` | `String as PropType<BadgeVariant>` | `"default"` | — |
| `dot` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |
| `mono` | `Boolean` | `false` | — |
| `uppercase` | `Boolean` | `false` | — |
| `pill` | `Boolean` | `true` | — |
| `color` | `String` | `undefined` | — |
| `bgColor` | `String` | `undefined` | — |
| `borderColor` | `String` | `undefined` | — |

### Rust

**Propriétés** — `CopyBadge`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `value` | `Option<String>` | `None` | What a click copies; `None` falls back to the rendered `label` (Vue: the badge root's `textContent`, trimmed). |
| `tooltip` | `Option<String>` | `None` | Tooltip override; `None` uses the localized "Click to copy". |
| `action` | `Option<Callback<()>>` | `None` | Swaps the click behavior outright (must come with a custom `tooltip` so the hint stops claiming copy — Vue warns otherwise). |
| `disabled` | `bool` | `false` | Render the inert badge face: no tooltip, no click, no cursor. |
| `variant` | `BadgeVariant` | `BadgeVariant::Default` | — |
| `dot` | `bool` | `false` | — |
| `size` | `BadgeSize` | `BadgeSize::Md` | — |
| `mono` | `bool` | `false` | — |
| `uppercase` | `bool` | `false` | — |
| `pill` | `bool` | `true` | — |
| `color` | `Option<String>` | `None` | — |
| `bg_color` | `Option<String>` | `None` | — |
| `border_color` | `Option<String>` | `None` | — |
| `label` | `String` | `""` | The rendered badge text (also the default copy payload base). |
| `class` | `String` | `""` | Host class merged onto the badge root (Vue: `attrs.class`). |
| `on_copy` | `Option<Callback<String>>` | `None` | Copy sink — receives the resolved payload (wasip2 has no clipboard; see the CLIPBOARD delta). |

<!-- api:end -->

## Accessibilité

- L'étiquette est un vrai bouton : `role="button"`, `tabindex="0"`, et Entrée / Espace font tous deux preventDefault et stopPropagation avant d'activer, si bien qu'une étiquette dans une ligne sélectionnable ne sélectionne ni ne fait défiler la ligne.
- Un clic arrête la propagation avant de copier ; envelopper l'étiquette dans une carte cliquable est donc sans danger.
- Tant qu'elle est visible, la bulle de l'infobulle est liée à la pastille par `aria-describedby` en Vue, si bien que l'indication est annoncée au focus ; le `Tooltip` du miroir Rust possède ce lien au niveau de l'enveloppe à la place.
- La face désactivée ne garde ni sémantique de bouton ni infobulle, donc elle n'est pas annoncée comme actionnable — c'est la formulation qui doit porter l'état.
- `.hk-badge` interdit la sélection de texte à la base, si bien qu'une pastille de copie ne peut jamais être à moitié sélectionnée par un glisser commencé dans la prose environnante.

## Composants associés

- [HkTag](./tag.md) — la même pastille sans le contrat de copie, pour les filtres et les sélections que l'utilisateur écarte.
- [HkStatusPill](./status-pill.md) — une lecture de santé compacte avec un point et des mots.
- [HkShareBar](./share-bar.md) — la rangée de proportions ; son miroir Rust prend la même jointure `on_copy`.
- [Comment](./comment.md) — le bloc de commentaire, où un identifiant copiable se place habituellement à côté de l'auteur.
