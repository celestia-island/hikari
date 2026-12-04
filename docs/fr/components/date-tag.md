---
title: DateTag Étiquette de date
icon: calendar
component:
  layer: layer1
  group: data-display
  order: 110
  vue: HkDateTag
  rust: DateTag
---

# DateTag Étiquette de date

`HkDateTag` est une pastille de date sensible à la locale : une ligne horizontale dont les chiffres calendaires se lisent dans l'ordre où la locale *active* écrit les dates — `2024/10/06` l'année d'abord pour le chinois, `10/06/2024` l'année en dernier pour l'anglais, `06.10.2024` le jour d'abord pour l'allemand et le russe — joints par les séparateurs littéraux propres à cette locale. La pastille est une pièce métier générique plutôt qu'un champ de formulaire : les hôtes rendent des dates compactes par ligne dans des tableaux et des cartes, et un changement de locale réordonne la ligne en direct.

- Avec `time`, un quatrième segment atténué porte l'heure après un séparateur vide.
- Une `value` vide ou illisible rend l'enveloppe de la pastille sans enfants — l'appelant possède l'état vide.
- Quand l'utilisateur doit *choisir* une date, ce n'est pas le contrôle : un champ de date possède ce flux, et la pastille n'affiche que ce qu'il a stocké.

## Importation

```tsx
import { HkDateTag } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DateTag
use hikari_components::prelude::*; // rsx!, VNode
```

## Ordre de locale et séparateurs

L'ordre des segments et les deux séparateurs sont ceux que produit `Intl.DateTimeFormat(locale, { year: "numeric", month: "2-digit", day: "2-digit" })`. Vue interroge le formateur de la plateforme à chaque rendu, si bien qu'un `setLocale` de l'hôte réordonne la ligne ; le miroir Rust porte la même disposition en neuf langues sous forme de table et lit la langue active depuis le contexte i18n à chaque rendu.

Le mois et le jour sont complétés par des zéros, l'année jamais. Le segment d'année et le segment d'heure facultatif se lisent comme une encre de contexte atténuée ; les chiffres du mois et du jour portent l'encre du corps.

```hikari tsx
import { HkDateTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkDateTag value="2024-10-06" />
    <HkDateTag value={1728172800000} />
    <HkDateTag value={new Date(2024, 9, 6)} />
    <HkDateTag value="not-a-date" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        DateTag { value: Some("2024-10-06".to_string()) }
        DateTag { value: Some("1728172800000".to_string()) }
        DateTag { value: Some("2024-1-6".to_string()) }
        DateTag { value: Some("not-a-date".to_string()) }
    }
}
```

Le `value` de Rust n'est que la forme textuelle : un `YYYY-M-D` simple, un `THH:MM[:SS]` facultatif (ou une espace à la place du `T`), ou une chaîne décimale d'epoch en **milli**secondes — jamais en secondes. Une valeur d'epoch est lue comme UTC, parce que cette crate ne porte aucune base de zones ; Vue rend le même instant dans la zone locale de l'hôte. Le miroir tolère aussi un `2024-1-6` sans zéros, que l'analyseur `Date` de Vue rejette vers la pastille vide. Les dates hors intervalle (`2026-02-31`) ne s'analysent dans aucune des deux formes — le miroir valide le calendrier au lieu de laisser un constructeur normalisant rouler jusqu'en mars.

## Le segment d'heure

`time` ajoute le segment d'horloge atténué : heure et minute, sur deux chiffres. En Vue, `seconds` élargit ce même segment à `hour:minute:second` et ne fait rien quand `time` est désactivé ; le miroir Rust n'a que la forme `HH:mm`.

```hikari tsx
import { HkDateTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkDateTag value="2024-10-06T09:05:00" time />
    <HkDateTag value="2024-10-06T09:05:59" time seconds />
    <HkDateTag value="2024-10-06" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        DateTag { value: Some("2024-10-06T09:05:00".to_string()), time: true }
        DateTag { value: Some("2024-10-06T09:05:59".to_string()), time: true }
        DateTag { value: Some("2024-10-06".to_string()) }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `value` | <code>[String, Number, Date] as PropType&lt;string &#124; number &#124; Date&gt;</code> | — | ✓ |
| `time` | `Boolean` | `false` | — |
| `seconds` | `Boolean` | `false` | — |

### Rust

**Propriétés** — `DateTag`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `value` | `Option<String>` | `None` | The date to render — `YYYY-M-D`, `YYYY-M-DTHH:MM[:SS]` or a decimal epoch-MILLISECONDS string (Vue: <code>Date &#124; number &#124; string</code>, required). |
| `time` | `bool` | `false` | Append the muted time segment (Vue default `false`). |
| `class` | `String` | `""` | Appended to the root span, after `hk-date-tag`. |

<!-- api:end -->

## Accessibilité

- La pastille est un seul élément de texte en ligne, donc un lecteur d'écran lit les chiffres et les séparateurs dans l'ordre où ils apparaissent — le même ordre qu'un lecteur voyant.
- Les séparateurs sont une encre atténuée, pas des glyphes cachés : ils restent dans le texte et continuent de se lire comme la ponctuation de la locale.
- Le segment d'heure est atténué à dessein, pour qu'un balayage de ligne tombe d'abord sur la date ; il reste du texte, donc il est encore annoncé.
- Une pastille vide ne rend aucun texte. Si une date manquante compte, rendez le substitut propre à l'appelant (une ligne [HkEmptyState](./empty-state.md) ou un « — ») au lieu de laisser une pastille blanche sans annonce.

## Composants associés

- [HkStatusPill](./status-pill.md) — l'autre lecture compacte en ligne : un état de santé au lieu d'une date.
- [HkCountdownDigit](./countdown-digit.md) — une horloge qui bouge, pour les secondes restantes plutôt que pour un instant.
- [HkEmptyState](./empty-state.md) — le traitement vide possédé par l'appelant pour une date manquante.
