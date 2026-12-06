---
title: Diagramme en anneau
icon: chart-pie
component:
  layer: layer3
  group: canvas-visualization
  order: 270
  vue: HkDonutChart
  rust: DonutChart
---

# DonutChart Diagramme en anneau

`HkDonutChart` dessine un anneau plus une légende DOM découpée en morceaux : des segments de chemin sur un viewBox carré (rayon intérieur 40 %, extérieur 68 %, à partir de midi et dans le sens horaire dans l'ordre d'entrée), des lignes de légende empilées en colonnes de hauteur fixe avec chaque part affichée en ligne, et un focus de survol apparié qui soulève une part et sa ligne de légende en atténuant le reste.

- Recourez-y quand la question est « quelle part du tout » — un ensemble de comptes qui s'additionnent et doivent se comparer en fractions.
- Une série qui doit se comparer en magnitudes plutôt qu'en parts est [BarChart](./bar-chart.md) ; un anneau normalise, un diagramme à barres non.
- La géométrie vit dans un module pur (`donutSlices` en Vue, `donut_slices` en Rust), épinglé par ses propres tests, pour que les deux formes calculent des arcs identiques à partir d'entrées identiques.

## Importation

```tsx
import { HkDonutChart, donutSlices, chunkLegendItems, focusState } from "@celestia-island/hikari";
import type { HkDonutEntry, HkDonutSlice } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DonutChart, DonutEntry, DonutSlice, donut_slices, DONUT_SIZE
use hikari_components::prelude::*; // DonutChartProps, rsx!, VNode, Callback
```

`HkDonutEntry` et `HkDonutSlice` sont exportés du barillet par leur nom. En Rust, le miroir est une fonction ordinaire, `DonutChart(DonutChartProps { … })` ; une entrée est `DonutEntry { key, label, value, color, icon }`.

## Entrées, parts et l'échelle de remplissage par défaut

`entries` est obligatoire. Chaque entrée est `{ key, label, value, color?, icon? }` : `key` est l'identité stable utilisée pour le focus de survol et la charge utile de sélection, `label` est le nom localisé, et `value` est la magnitude brute. Les parts se calculent sur la **somme affichée**, si bien que les entrées non positives sont écartées et que tout le reste est renormalisé. Une entrée unique à 100 % est scindée en deux moitiés de 180°, parce qu'un arc solitaire de 360° dégénère.

Les couleurs sont pré-résolues : la `color` propre à une entrée l'emporte, et une entrée qui n'en a pas monte une échelle de dix pas de `color-mix(in srgb, var(--color-primary) N%, var(--hi-color-muted))` descendante depuis 100 % — pure en jetons, si bien qu'une bascule de thème repeint l'anneau sans aucun JavaScript. Passez les comptes par ordre décroissant pour l'aspect voulu.

```hikari tsx
import { HkDonutChart } from "@celestia-island/hikari";
import type { HkDonutEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "420px" };
const entries: HkDonutEntry[] = [
  { key: "battleship", label: "Battleship", value: 42 },
  { key: "cruiser", label: "Cruiser", value: 28 },
  { key: "destroyer", label: "Destroyer", value: 19 },
  { key: "submarine", label: "Submarine", value: 11 },
];

export default () => (
  <div style={frame}>
    <HkDonutChart entries={entries} ariaLabel="Fleet composition" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "max-width:420px",
        DonutChart {
            entries: vec![
                DonutEntry { key: "battleship".to_string(), label: "Battleship".to_string(), value: 42.0, ..Default::default() },
                DonutEntry { key: "cruiser".to_string(), label: "Cruiser".to_string(), value: 28.0, ..Default::default() },
                DonutEntry { key: "destroyer".to_string(), label: "Destroyer".to_string(), value: 19.0, ..Default::default() },
                DonutEntry { key: "submarine".to_string(), label: "Submarine".to_string(), value: 11.0, ..Default::default() },
            ],
            aria_label: Some("Fleet composition".to_string()),
        }
    }
}
```

## La légende, ses colonnes et la légende centrale

La légende est `div.hk-donut__legend` tenant des colonnes `div.hk-donut__legend-col` de `legendRows` lignes chacune (5 par défaut). Chaque ligne est un point de couleur, un libellé et la part en pourcentage entier avec un `%`. `showLegend` (`true` par défaut) retire toute la légende quand il est désactivé ; l'anneau garde son nom accessible dans les deux cas.

Le pourcentage d'une ligne est le `Math.round` **entier** de la part brute, et c'est le même nombre que celui de l'indice de la part — réarrondir le `percent` à 2 décimales pourrait diverger de la légende, donc l'implémentation n'arrondit qu'une fois et stocke le résultat.

`centerValue` peint une légende facultative dans l'anneau, ancrée au milieu de la boîte. C'est du texte libre : rien n'y est calculé, donc un total, un compte ou un libellé est un choix de l'hôte. `size` (150 par défaut) est la largeur et la hauteur intrinsèques de l'anneau carré et son viewBox, si bien qu'un anneau plus grand est un dessin plus grand, pas un dessin mis à l'échelle.

```hikari tsx
import { HkDonutChart } from "@celestia-island/hikari";
import type { HkDonutEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };
const entries: HkDonutEntry[] = [
  { key: "idle", label: "Idle", value: 60 },
  { key: "busy", label: "Busy", value: 30 },
  { key: "fault", label: "Fault", value: 10 },
];

export default () => (
  <div style={frame}>
    <HkDonutChart entries={entries} size={180} centerValue="100" ariaLabel="Node states" />
    <HkDonutChart entries={entries} size={120} legendRows={2} showLegend={false} ariaLabel="Node states, no legend" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        DonutChart {
            entries: vec![
                DonutEntry { key: "idle".to_string(), label: "Idle".to_string(), value: 60.0, ..Default::default() },
                DonutEntry { key: "busy".to_string(), label: "Busy".to_string(), value: 30.0, ..Default::default() },
                DonutEntry { key: "fault".to_string(), label: "Fault".to_string(), value: 10.0, ..Default::default() },
            ],
            size: 180.0,
            center_value: Some("100".to_string()),
            aria_label: Some("Node states".to_string()),
        }
        DonutChart {
            entries: vec![
                DonutEntry { key: "idle".to_string(), label: "Idle".to_string(), value: 60.0, ..Default::default() },
                DonutEntry { key: "busy".to_string(), label: "Busy".to_string(), value: 30.0, ..Default::default() },
                DonutEntry { key: "fault".to_string(), label: "Fault".to_string(), value: 10.0, ..Default::default() },
            ],
            size: 120.0,
            legend_rows: 2,
            show_legend: false,
            aria_label: Some("Node states, no legend".to_string()),
        }
    }
}
```

## État vide, indices et focus de survol

Quand chaque entrée est nulle ou que la liste est vide, le composant rend `div.hk-donut.hk-donut--empty` avec `emptyText` (« No data ») et rien d'autre — ni anneau, ni légende.

`hintOf` construit le texte de survol de chaque part ; le défaut est `"{label} · {value} · {percentInt}%"`. La chaîne atterrit dans l'`aria-label` et le `data-hint` de la part et dans le `data-hint` de sa ligne de légende — hikari ne dessine aucune bulle `title` native, donc c'est l'infobulle de l'hôte qui lit l'attribut.

Survoler une part ou sa ligne de légende soulève la paire (`is-hot`) et atténue les voisins du bloc (`is-dim`) sans remettre à l'échelle aucune forme. L'état de survol miré est effacé chaque fois que `entries` change, parce qu'un élément survolé peut se démonter sous un pointeur immobile sans déclencher `mouseleave` — une clé morte atténuerait sinon tout le diagramme jusqu'à ce que le pointeur y rentre délibérément.

Les écarts documentés entre les deux formes :

- **Le focus de survol n'est pas miré.** Le soulèvement apparié demande une valeur réactive `hovered` par instance, que la forme Rust interdit ; les classes restent dans la feuille mirée mais le miroir ne les émet jamais.
- **`select` n'est câblé que sur les lignes de légende.** Vue émet aussi depuis chaque `<path>` de part ; ceux-là vivent dans un bloc opaque `dangerous_inner_html` auquel aucun écouteur Rust ne peut s'attacher. Avec `showLegend: false`, le miroir n'a donc **aucun canal de clic du tout**.
- **Le slot à portée `legendIcon` devient `DonutEntry::icon`**, un nœud facultatif rendu à la place du libellé textuel de la ligne — le point de couleur et l'indice de la ligne restent, exactement comme le slot de Vue.
- **`hintOf` est un `Callback<DonutSlice, String>`** en Rust ; `None` reproduit le défaut de Vue. Le fallthrough d'attributs (`class` / `style`) n'est pas miré.

```hikari tsx
import { HkDonutChart } from "@celestia-island/hikari";
import type { HkDonutEntry } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "420px" };
const entries: HkDonutEntry[] = [
  { key: "alpha", label: "Alpha", value: 34 },
  { key: "beta", label: "Beta", value: 26 },
  { key: "gamma", label: "Gamma", value: 40 },
];

export default () => {
  const picked = ref<string | null>(null);
  return (
    <div style={frame}>
      <HkDonutChart
        entries={entries}
        ariaLabel="Segments"
        onSelect={(key: string) => { picked.value = key; }}
      />
      <p>{picked.value === null ? "Click a slice or a legend row." : `Selected: ${picked.value}`}</p>
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "max-width:420px",
        DonutChart {
            entries: vec![
                DonutEntry { key: "alpha".to_string(), label: "Alpha".to_string(), value: 34.0, ..Default::default() },
                DonutEntry { key: "beta".to_string(), label: "Beta".to_string(), value: 26.0, ..Default::default() },
                DonutEntry { key: "gamma".to_string(), label: "Gamma".to_string(), value: 40.0, ..Default::default() },
            ],
            hint_of: Some(Callback::new(|slice: DonutSlice| format!("{} — {} units", slice.label, slice.value))),
            aria_label: Some("Segments".to_string()),
        }
    }
}
```

La carte Vue est l'interactive : un clic sur une part ou sur une ligne de légende émet la `key` de l'entrée. La carte Rust est le même diagramme avec un formateur d'indice personnalisé ; une capture n'exécute jamais de pointeur, donc elle se peint sans soulèvement au survol et sans sélection.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `entries` | `Array as PropType<HkDonutEntry[]>` | — | ✓ |
| `size` | `Number` | `150` | — |
| `legendRows` | `Number` | `LEGEND_ROWS_PER_COLUMN` | — |
| `showLegend` | `Boolean` | `true` | — |
| `centerValue` | `String` | `null` | — |
| `hintOf` | `Function as PropType<(slice: HkDonutSlice) => string>` | `null` | — |
| `ariaLabel` | `String` | `null` | — |
| `emptyText` | `String` | `"No data"` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `select` | `string` |

### Rust

**Propriétés** — `DonutChart`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `entries` | `Vec<DonutEntry>` | `[]` | The slices' source rows; pass count-desc for the wowsp look (Vue: `entries`, required). |
| `size` | `f64` | `DONUT_SIZE (150.0)` | Square ring size (px, Vue default 150) — the SVG's intrinsic width/height and the viewBox. |
| `legend_rows` | `usize` | `DONUT_LEGEND_ROWS_PER_COLUMN (5)` | Legend rows per column (Vue default 5). |
| `show_legend` | `bool` | `true` | Render the DOM legend (Vue default true). |
| `center_value` | `Option<String>` | `None` | Optional center caption inside the ring (Vue default null). |
| `hint_of` | `Option<Callback<DonutSlice, String>>` | `None` | Per-slice hover hint (Vue: `hintOf`). |
| `aria_label` | `Option<String>` | `None` | Accessible name; `None` derives the legend summary. |
| `empty_text` | `String` | `"No data".to_string()` | Rendered when there is nothing to show (Vue default `"No data"`). |
| `on_select` | `Option<EventHandler<String>>` | `None` | Fired with the slice key when a legend row is clicked (Vue's `select` — see the header for the slice-side gap). |

<!-- api:end -->

## Accessibilité

- La racine est un div avec `role="img"` et un `aria-label`. Sans `ariaLabel` explicite, le nom est le résumé de la légende — chaque part sous la forme `"{label} {percentInt}%"`, jointes par des virgules — ce qui reste lisible pour une poignée de parts et inutilisable pour une douzaine ; passez un vrai nom.
- L'anneau est annoncé comme **une seule image**. Les lignes de légende, les points de couleur et les pourcentages dans le même sous-arbre ne sont pas séparément atteignables : un utilisateur de lecteur d'écran obtient le résumé, pas le tableau. Un hôte qui a besoin d'une ventilation par part doit rendre sa propre liste à côté du diagramme.
- Chaque chemin de part a `tabindex="0"` et son indice comme `aria-label`, si bien que les parts sont des étapes de tabulation même si elles sont dans un conteneur `role="img"`. C'est une contradiction qu'il vaut la peine de connaître : le focus entre dans les parts mais la structure environnante n'est pas exposée.
- Le focus apparié n'est que couleur et opacité (`is-hot` / `is-dim`), sans pendant accessible — un lecteur d'écran n'entend aucun changement quand le pointeur parcourt l'anneau.
- Les lignes de légende sont des div avec un attribut `data-hint` et un gestionnaire de clic, pas des boutons : elles ne sont pas focalisables et n'ont pas de rôle, donc le chemin `select` de la légende n'est qu'au pointeur.
- L'échelle de remplissage par défaut est un mélange en dix pas du jeton primaire, ce qui est une échelle de nuances ordonnée, pas une palette catégorielle — des parts adjacentes au milieu de l'échelle sont proches en luminosité. Passez des `color` explicites quand les parts doivent se distinguer sans la légende.

## Composants associés

- [BarChart](./bar-chart.md) — le même agrégat dessiné en magnitudes comparables au lieu de parts.
