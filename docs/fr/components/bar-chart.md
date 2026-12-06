---
title: Diagramme à barres
icon: chart-bar
component:
  layer: layer3
  group: canvas-visualization
  order: 260
  vue: HkBarChart
  rust: BarChart
---

# BarChart Diagramme à barres

`HkBarChart` dessine une barre par catégorie sur un SVG déclaratif écrit à la main — aucune bibliothèque de diagrammes — avec des lignes de repère à zéro, à la moitié et à un maximum arrondi, un libellé x sous chaque barre, et des indices de survol portés par le canal d'infobulle propre au consommateur. Il est muet par dessein : c'est l'appelant qui agrège et passe des catégories déjà stabilisées.

- Recourez-y quand une série de grandeurs étiquetées doit être comparée d'un coup d'œil — durée de jeu par jour, comptes par palier, requêtes par heure.
- Une ventilation de la même série en parts du total est un [DonutChart](./donut-chart.md) ; un diagramme à barres répond à « quelle est la taille de chacun », un camembert à « quelle fraction du tout ».
- Toute la géométrie vit dans un module de mise en page pur (`barLayout` en Vue, `bar_layout` en Rust), les deux épinglés par leurs propres tests, si bien que les deux formes dessinent des chemins identiques à partir de valeurs identiques.

## Importation

```tsx
import { HkBarChart, barLayout, niceMax, BAR_FRAME } from "@celestia-island/hikari";
import type { BarLayout, BarSlot } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // BarChart, BarDatum, bar_layout, nice_max, BAR_CHART_WIDTH
use hikari_components::prelude::*; // BarChartProps, rsx!, VNode, Callback
```

Le type Vue d'une catégorie (`HkBarChartBar`) n'est **pas** réexporté par le barillet ; déclarez votre propre tableau `{ label: string; value: number; hint?: string }` et laissez-le s'inférer, ou importez le type depuis le module propre au composant. En Rust, le miroir est une fonction ordinaire, `BarChart(BarChartProps { … })` ; une catégorie est un `BarDatum { label, value, hint }`.

## Catégories, cadre et échelle d'axe

`bars` est obligatoire : les catégories dans l'ordre de l'axe (du plus ancien au plus récent pour une tendance). `width` et `height` sont le viewBox du SVG, 640×220 par défaut ; le CSS met le dessin à l'échelle, donc le cadre est une proportion, pas un budget de pixels.

L'échelle verticale n'est pas le maximum brut : `nice_max` arrondit le pic sur une échelle 1-2-5, si bien qu'un pic de 3 dessine un axe jusqu'à 5 et qu'un pic de 3,7 dessine jusqu'à 4 — un axe qui se lit « 4 » plutôt que « 3,7 ». Une entrée nulle, négative ou `NaN` retombe sur `1`, pour qu'un diagramme ait toujours un axe sain. Les trois repères sont dessinés à 0, à la moitié et au maximum arrondi, chacun avec sa valeur comme libellé d'axe.

Les barres ont des emplacements égaux : un emplacement fait `(width − 2 × 44) / n` de large, la barre dedans fait 62 % de l'emplacement plafonnés à 36 px, et seuls les coins hauts sont arrondis (bornés pour qu'une barre trapue n'inverse jamais ses arrondis).

```hikari tsx
import { HkBarChart } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

type Bar = { label: string; value: number };

const frame: CSSProperties = { maxWidth: "520px" };
const playtime: Bar[] = [
  { label: "Mon", value: 3 },
  { label: "Tue", value: 7 },
  { label: "Wed", value: 5 },
  { label: "Thu", value: 9 },
  { label: "Fri", value: 4 },
];

export default () => (
  <div style={frame}>
    <HkBarChart bars={playtime} ariaLabel="Playtime per weekday, hours" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "max-width:520px",
        BarChart {
            bars: vec![
                BarDatum { label: "Mon".to_string(), value: 3.0, hint: None },
                BarDatum { label: "Tue".to_string(), value: 7.0, hint: None },
                BarDatum { label: "Wed".to_string(), value: 5.0, hint: None },
                BarDatum { label: "Thu".to_string(), value: 9.0, hint: None },
                BarDatum { label: "Fri".to_string(), value: 4.0, hint: None },
            ],
            aria_label: Some("Playtime per weekday, hours".to_string()),
        }
    }
}
```

## Valeurs, indices et l'état vide

`formatValue` transforme en texte chaque nombre que le diagramme écrit — les repères d'axe, les libellés facultatifs au-dessus des barres et le nom accessible dérivé ; le défaut est `String(Math.round(v))` en Vue et le même arrondi entier dans le miroir. Passez un formateur quand les grandeurs ne sont pas de simples comptes (une durée, un pourcentage, une devise).

L'`hint` d'une catégorie atterrit dans l'`aria-label` de la barre **et** dans son attribut `data-hint` ; le défaut est `"{label}: {formatted value}"`. Hikari ne rend aucune bulle d'infobulle native — c'est l'infobulle propre à l'hôte qui lit `data-hint`, et c'est pourquoi la même chaîne sert aux deux usages.

Quand chaque catégorie est à zéro ou que la liste est vide, le composant ne dessine qu'un `div.hk-bar-chart.hk-bar-chart--empty` portant `emptyText` (« No data »). Une catégorie nulle dans un diagramme non vide ne dessine aucune barre du tout : pas de lame invisible à survoler, donc rien à cliquer ni à focaliser là.

```hikari tsx
import { HkBarChart } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

type Bar = { label: string; value: number; hint?: string };

const frame: CSSProperties = { display: "grid", gap: "16px", maxWidth: "520px" };
const mixed: Bar[] = [
  { label: "T1", value: 12, hint: "Tier 1 · 12 items" },
  { label: "T2", value: 0 },
  { label: "T3", value: 34, hint: "Tier 3 · 34 items" },
];
const idle: Bar[] = [
  { label: "Mon", value: 0 },
  { label: "Tue", value: 0 },
];

export default () => (
  <div style={frame}>
    <HkBarChart
      bars={mixed}
      showValues={true}
      formatValue={(value: number) => `${value}`}
      ariaLabel="Items per tier"
    />
    <HkBarChart bars={idle} emptyText="No activity this week" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:520px",
        BarChart {
            bars: vec![
                BarDatum { label: "T1".to_string(), value: 12.0, hint: Some("Tier 1 · 12 items".to_string()) },
                BarDatum { label: "T2".to_string(), value: 0.0, hint: None },
                BarDatum { label: "T3".to_string(), value: 34.0, hint: Some("Tier 3 · 34 items".to_string()) },
            ],
            aria_label: Some("Items per tier".to_string()),
        }
        BarChart {
            bars: vec![
                BarDatum { label: "Mon".to_string(), value: 0.0, hint: None },
                BarDatum { label: "Tue".to_string(), value: 0.0, hint: None },
            ],
            empty_text: "No activity this week".to_string(),
        }
    }
}
```

## La paire atténuée, les marques d'emplacement et la surface de delta

Deux props facultatifs portent les besoins de l'histogramme par palier. `showValues` peint la valeur mise en forme comme petite étiquette au-dessus de chaque barre — une catégorie nulle n'obtient aucune étiquette, pour qu'un emplacement non joué ne montre jamais un « 0 » égaré. `activeIndex` est la tête d'une **paire atténuée** : la barre à cet index garde son relief de survol (`data-hot`) et chaque autre barre est atténuée (`data-dim`, environ 0,45 d'opacité). L'hôte la câble depuis les événements `hover` ; `null` ne dessine aucune paire.

L'`icon` d'une catégorie remplace son libellé x visible par une marque — l'étoile de supership — positionnée depuis la boîte lucide de 24 unités sur une marque de 12 unités centrée sur le centre optique du libellé. La chaîne accessible utilise encore le `label` de la catégorie.

Les écarts documentés entre les deux formes :

- **`select` n'est pas miré.** Les barres de Vue sont des `<path>` cliquables individuellement et émettent `select(index)` ; les marques du miroir vivent dans un bloc opaque `dangerous_inner_html` où aucun écouteur Rust ne peut être attaché, donc le miroir n'expose aucun `on_select` plutôt qu'un qui ne pourrait jamais se déclencher. Chaque barre garde le `data-hint` / `aria-label` / `tabindex="0"` de Vue, si bien qu'un hôte peut déléguer lui-même par index de catégorie.
- **`formatValue` est un `Callback`.** Vue prend une fonction ordinaire ; le miroir prend un `Option<Callback<f64, String>>`, et `None` reproduit le défaut de Vue.
- **Le passthrough d'attributs n'est pas miré.** La racine du miroir est un hôte inerte en `display: contents`, pas la racine `<svg>` de Vue, si bien qu'une `class` / un `style` passés à `<BarChart>` n'ont nulle part où atterrir.

```hikari tsx
import { HkBarChart } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

type Bar = { label: string; value: number; hint?: string };

const frame: CSSProperties = { maxWidth: "520px" };
const tiers: Bar[] = [
  { label: "T1", value: 12 },
  { label: "T2", value: 20 },
  { label: "T3", value: 34 },
  { label: "T4", value: 9 },
];

export default () => {
  const active = ref<number | null>(null);
  return (
    <div style={frame}>
      <HkBarChart
        bars={tiers}
        activeIndex={active.value}
        showValues={true}
        ariaLabel="Tier histogram"
        onHover={(index: number | null) => { active.value = index; }}
        onSelect={(index: number) => { active.value = index; }}
      />
      <p>{active.value === null ? "Hover or focus a bar to isolate it." : `Focused: T${active.value + 1}`}</p>
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "max-width:520px",
        BarChart {
            bars: vec![
                BarDatum { label: "T1".to_string(), value: 12.0, hint: None },
                BarDatum { label: "T2".to_string(), value: 20.0, hint: None },
                BarDatum { label: "T3".to_string(), value: 34.0, hint: None },
                BarDatum { label: "T4".to_string(), value: 9.0, hint: None },
            ],
            format_value: Some(Callback::new(|value: f64| format!("{value:.0} pts"))),
            aria_label: Some("Tier histogram".to_string()),
        }
    }
}
```

La carte Vue est la carte interactive : survoler, focaliser ou cliquer une barre écrit `activeIndex` depuis l'hôte et la paire atténuée suit. La carte Rust est le même diagramme avec un formateur `Callback` — une capture n'exécute jamais de survol, donc elle peint sans aucune paire.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `bars` | `Array as PropType<HkBarChartBar[]>` | — | ✓ |
| `width` | `Number` | `640` | — |
| `height` | `Number` | `220` | — |
| `formatValue` | `Function as PropType<(v: number) => string>` | `(v: number) => String(Math.round(v))` | — |
| `ariaLabel` | `String` | `null` | — |
| `emptyText` | `String` | `"No data"` | — |
| `showValues` | `Boolean` | `false` | — |
| `activeIndex` | <code>Number as PropType&lt;number &#124; null&gt;</code> | `null` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `select` | `number` |
| `hover` | <code>number &#124; null</code> |

### Rust

**Propriétés** — `BarChart`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `bars` | `Vec<BarDatum>` | `[]` | The buckets, in axis order (Vue: `bars`, required). |
| `width` | `f64` | `BAR_CHART_WIDTH (640.0)` | Frame size — the SVG viewBox; CSS scales it (Vue default 640). |
| `height` | `f64` | `BAR_CHART_HEIGHT (220.0)` | Vue default 220. |
| `format_value` | `Option<Callback<f64, String>>` | `None` | Value formatter for the axis guides and the aria label. |
| `aria_label` | `Option<String>` | `None` | Accessible name; `None` derives the value summary. |
| `empty_text` | `String` | `"No data".to_string()` | Rendered when every bucket is zero / the list is empty (Vue default `"No data"`). |

<!-- api:end -->

## Accessibilité

- Le svg porte `role="img"` et un `aria-label`. Sans `ariaLabel` explicite, le nom se dérive en joignant chaque catégorie comme `"{label} {formatted value}"`, ce qui est un repli utilisable pour une poignée de barres et illisible pour trente — passez un vrai nom.
- Chaque barre est un chemin avec `tabindex="0"`, donc les barres sont atteignables au clavier et l'`aria-label` de chacune est son indice. Le contenu accessible du diagramme est donc la somme des barres, pas une structure visuelle — ce qui est le bon compromis pour une série plate.
- Parce qu'un `aria-label` sur le chemin remplace le contenu propre du chemin, l'indice de survol **est** le nom accessible ; l'infobulle visuelle d'un hôte et le texte qu'il prononce doivent rester synchronisés, et c'est pourquoi les deux viennent de la même chaîne.
- La paire atténuée n'est que couleur et opacité : `data-dim` réduit l'opacité d'une barre à environ 45 % sans contrepartie accessible, donc un lecteur d'écran entend les mêmes libellés qu'une paire soit active ou non.
- Les axes et les libellés x sont des nœuds de texte dans le même `<svg role="img">`, ce qui veut dire qu'un lecteur d'écran prend le nom de l'image et **ne parcourt pas** les nœuds de texte individuels. Ne comptez pas sur l'annonce des libellés d'axe.
- Les barres de Vue répondent à `select` au clic ; rien dans l'une ou l'autre forme ne fournit d'équivalent clavier de « activer cette barre », donc un approfondissement au clic seul est réservé au pointeur.

## Composants associés

- [DonutChart](./donut-chart.md) — l'anneau de part du total pour le même genre d'agrégat.
