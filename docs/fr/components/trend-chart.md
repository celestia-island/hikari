---
title: Diagramme de tendance
icon: chart-line
component:
  layer: layer3
  group: canvas-visualization
  order: 280
  vue: HkTrendChart
  rust: TrendChart
---

# TrendChart Diagramme de tendance

`HkTrendChart` dessine des séries temporelles étiquetées — le composant les appelle des *plumes* — sur une fenêtre glissante, avec des repères de seuil d'alarme facultatifs. Chaque plume est `{ label, data: [{ time, value }], thresholds? }` et chaque groupe de seuils est `hh` / `h` / `l` / `ll`, tracé comme des repères horizontaux en tirets et en pointillés dans les couleurs d'alarme.

- Recourez-y quand la question est « que fait cette métrique maintenant » : CPU, latence, profondeur de file, taux de requêtes. La fenêtre est les derniers `timeWindowMs` (cinq minutes par défaut), pas tout un historique.
- Il est **sans dépendance** : ni ECharts, ni canevas, ni API de mesure, ni animation. Le composant est un sous-arbre SVG déclaratif dessiné à la main, si bien que le premier rendu *est* l'image finie — une capture et un diagramme vivant sont le même balisage.
- Une ventilation catégorielle sur une fenêtre est un [DonutChart](./donut-chart.md) ; une comparaison en barres entre catégories est un `HkBarChart`. Ni l'un ni l'autre ne porte d'axe temporel.

## Importation

```tsx
import { HkTrendChart, type TrendPen, type AlarmThresholds } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TrendChart, TrendPen, TrendPoint, AlarmThresholds
use hikari_components::prelude::*; // TrendChartProps, rsx!, VNode
```

La forme Rust est une fonction ordinaire, `TrendChart(TrendChartProps { … })`. Dans `rsx!`, chaque prop peut être omise ; un diagramme sans `pens` rend un cadre vide. Toute la projection vit dans des fonctions pures des deux côtés — `trend_geometry` dans `data::trend_chart`, `trendGeometry` dans `trendGeometry.ts` — et la couche de rendu ne fait que concaténer des chaînes.

## Plumes, échantillons et la fenêtre glissante

Un échantillon est `{ time: epochMs, value }`, et les échantillons d'une plume sont supposés en ordre croissant de temps ; le composant ne trie rien. La fenêtre est fermée aux deux bouts, `now - timeWindowMs … now`, et tout ce qui est plus ancien ou plus récent est écarté avant projection. Les échantillons qui tombent sur le même x dessinent encore un vrai segment, si bien qu'une série dense est une ligne brisée et qu'une série à un seul échantillon ne dessine rien (une ligne brisée a besoin de deux points).

`now` est un **prop des deux côtés**, et c'est la seule horloge du composant. Omettez-le et la fenêtre se fige sur l'échantillon le plus récent de toutes les plumes, ce qui rend un rendu indistinguable reproductible ; passez un horodatage et la fenêtre s'y termine. Un `timeWindowMs` non positif replie la fenêtre en un instant au lieu de diviser par zéro.

```hikari tsx
import { HkTrendChart, type TrendPen } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const BASE = 1_000_000;
const frame: CSSProperties = { width: "560px" };
const PEN_COLORS = ["rgb(var(--color-primary))", "rgb(var(--color-success))"];

const pens: TrendPen[] = [
  {
    label: "cpu",
    data: [
      { time: BASE, value: 22 },
      { time: BASE + 20_000, value: 31 },
      { time: BASE + 40_000, value: 28 },
      { time: BASE + 60_000, value: 42 },
      { time: BASE + 80_000, value: 57 },
      { time: BASE + 100_000, value: 51 },
      { time: BASE + 120_000, value: 68 },
    ],
  },
  {
    label: "memory",
    data: [
      { time: BASE, value: 31 },
      { time: BASE + 30_000, value: 34 },
      { time: BASE + 60_000, value: 39 },
      { time: BASE + 90_000, value: 44 },
      { time: BASE + 120_000, value: 52 },
    ],
  },
];

export default () => (
  <div style={frame}>
    <HkTrendChart pens={pens} now={BASE + 120_000} timeWindowMs={120_000} />
    <ul style={{ listStyle: "none", padding: 0, margin: "8px 0 0", display: "flex", gap: "16px" }}>
      {pens.map((pen, index) => (
        <li key={pen.label} style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px" }}>
          <span
            aria-hidden="true"
            style={{ width: "12px", height: "2px", background: PEN_COLORS[index % PEN_COLORS.length] }}
          />
          <span>{pen.label}</span>
        </li>
      ))}
    </ul>
  </div>
);
```

```hikari rust
let base = 1_000_000.0_f64;
let cpu: Vec<TrendPoint> = [0.0_f64, 20_000.0, 40_000.0, 60_000.0, 80_000.0, 100_000.0, 120_000.0]
    .into_iter()
    .zip([22.0, 31.0, 28.0, 42.0, 57.0, 51.0, 68.0])
    .map(|(offset, value)| TrendPoint { time: base + offset, value })
    .collect();
let memory: Vec<TrendPoint> = [0.0_f64, 30_000.0, 60_000.0, 90_000.0, 120_000.0]
    .into_iter()
    .zip([31.0, 34.0, 39.0, 44.0, 52.0])
    .map(|(offset, value)| TrendPoint { time: base + offset, value })
    .collect();
let pens = vec![
    TrendPen { label: "cpu".to_string(), data: cpu, thresholds: None },
    TrendPen { label: "memory".to_string(), data: memory, thresholds: None },
];
rsx! {
    div { style: "width:560px",
        TrendChart {
            pens,
            now: Some(base + 120_000.0),
            time_window_ms: 120_000.0,
        }
    }
}
```

Aucun côté ne dessine de légende : les *libellés* de plume sont portés par les données mais jamais peints, donc c'est l'hôte qui écrit la clé (la carte TSX le fait avec une petite liste sous le cadre). C'est délibéré des deux côtés et ce n'est pas un manque de style.

## Repères de seuil

L'objet `thresholds` d'une plume tient jusqu'à quatre valeurs : `hh` et `ll` sont les extrêmes en tirets, `h` et `l` les limites douces en pointillés. Chaque valeur présente devient une ligne horizontale à son y projeté, dessinée **avant** les plumes pour qu'une plume reste lisible par-dessus. Les couleurs sont fixes, pas thémées : `hh` et `ll` sont `#FF1744`, `h` est `#FF6D00`, `l` est `#FFD600` — l'échelle d'alarme que le composant a héritée de la construction ECharts qu'il remplace.

`showThresholds` (`true` par défaut) est le coupe-circuit pour toutes ces lignes. Un seuil hors de la plage de valeurs affichée est rogné, pas borné au bord, donc un repère qu'on ne peut pas franchir n'est simplement pas montré.

```hikari tsx
import { HkTrendChart, type TrendPen } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const BASE = 1_000_000;
const frame: CSSProperties = { width: "400px" };

const pens: TrendPen[] = [
  {
    label: "load1",
    data: [
      { time: BASE, value: 2.1 },
      { time: BASE + 15_000, value: 3.4 },
      { time: BASE + 30_000, value: 5.8 },
      { time: BASE + 45_000, value: 7.2 },
      { time: BASE + 60_000, value: 9.1 },
    ],
    thresholds: { hh: 9, h: 7, l: 3 },
  },
];

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "400px" }}>
    <HkTrendChart pens={pens} now={BASE + 60_000} timeWindowMs={60_000} height="160px" />
    <HkTrendChart
      pens={pens}
      now={BASE + 60_000}
      timeWindowMs={60_000}
      height="160px"
      showThresholds={false}
    />
    <p style={{ margin: 0, fontSize: "12px", ...frame }}>Above: guides on. Below: `showThresholds` off.</p>
  </div>
);
```

```hikari rust
let base = 1_000_000.0_f64;
let load: Vec<TrendPoint> = [0.0_f64, 15_000.0, 30_000.0, 45_000.0, 60_000.0]
    .into_iter()
    .zip([2.1, 3.4, 5.8, 7.2, 9.1])
    .map(|(offset, value)| TrendPoint { time: base + offset, value })
    .collect();
let limits = AlarmThresholds { hh: Some(9.0), h: Some(7.0), l: Some(3.0), ll: None };
let upper_limits = limits.clone();
rsx! {
    div { style: "display:grid;gap:12px;width:400px",
        TrendChart {
            pens: vec![TrendPen { label: "load1".to_string(), data: load.clone(), thresholds: Some(limits) }],
            now: Some(base + 60_000.0),
            time_window_ms: 60_000.0,
            height: "160px".to_string(),
        }
        TrendChart {
            pens: vec![TrendPen { label: "load1".to_string(), data: load, thresholds: Some(upper_limits) }],
            now: Some(base + 60_000.0),
            time_window_ms: 60_000.0,
            height: "160px".to_string(),
            show_thresholds: false,
        }
    }
}
```

## Les suppléments que porte la forme Vue

`HkTrendChart` accepte des props facultatifs au-delà du cadre du miroir Rust : des `guides` nommés au niveau du diagramme (lignes de palier en tirets avec libellés au bord gauche), l'encre des points par échantillon (`TrendPoint.fill` / `.hint`), des nombres de ligne de grille sur l'axe y (`yAxisFormat` plus la règle de collision `yAxisClearancePx`), des graduations x de base (`xTickCount` + `xTickFormat` + `xTickDomain`), une `grid` de fond discrète, un cadre `plotPadding` redimensionnable, une étendue y par paliers (`yDomain` avec `padToMultiple` / `minSpan` / `floorAtZero`) et une surcharge de `preserveAspectRatio`. **Tous absents, le balisage est identique octet pour octet à celui du miroir Rust** — et c'est pourquoi les exemples appariés ci-dessus se ressemblent des deux côtés.

`grid` (faux par défaut) ne trace l'encre discrète QUE sur les positions de graduation définies par les suppléments d'axe : les lignes horizontales exigent `yAxisFormat` (trois — bas, milieu, haut), les lignes verticales exigent `xTickCount` avec `xTickFormat`. Pas de graduations, pas de grille.

`plotPadding` est une carte d'insets partielle, `{ top?, right?, bottom?, left? }`, en px de viewBox : un côté omis garde la marge du cadre pleine taille (30 haut / 20 droite / 40 bas / 50 gauche), si bien qu'une carte compacte peut dépenser sa hauteur dans le tracé au lieu d'hériter des gouttières d'un graphique pleine taille — `HkMetricCard` passe `{ top: 4, right: 8, bottom: 20, left: 32 }`.

`xTickDomain` (`"data"` par défaut) choisit l'étendue des graduations x. `"data"` garde la règle historique : les graduations se répartissent sur les échantillons affichés et leur nombre est ramené au nombre d'échantillons existants, donc une page à un seul échantillon aplatit l'axe. `"window"` étiquette à la place toute la fenêtre glissante `timeWindowMs`, si bien que les graduations restent en place pendant que les échantillons arrivent un par un — chaque libellé reste formaté par `xTickFormat`.

Le même balisage est aussi disponible comme chaîne pure sans monter Vue : `renderTrendChartSvg(pens, options)` est exporté depuis la racine du paquet, pour qu'un hôte puisse inliner un export statique ou le poser comme URL `data:`. `trendGeometry`, `trendPenColor`, `trendWindowEnd` et les constantes `TREND_CHART_*` sont exportés à côté.

**[D]** Le miroir Rust s'arrête à ce cadre partagé : il enregistre `grid`, `plotPadding` et `xTickDomain` sur ses props sans les implémenter, et il n'a ni `guides`, ni points, ni texte d'axe, ni `yDomain`, ni `preserveAspectRatio`, et il rend toujours le remplissage d'aire sous chaque ligne — le cadre par défaut de Vue le fait aussi, donc les images de base correspondent, mais les suppléments n'existent que côté Vue. Le passthrough d'attributs de l'hôte (`class` / `style` sur `<HkTrendChart>`) n'existe qu'en Vue aussi ; enveloppez le diagramme Rust dans un `div` quand il a besoin d'un placement.

```hikari tsx
import { HkTrendChart, type TrendPen } from "@celestia-island/hikari";

const BASE = 1_000_000;

const pens: TrendPen[] = [
  {
    label: "cost",
    data: [
      { time: BASE, value: 1.2 },
      { time: BASE + 30_000, value: 1.8 },
      { time: BASE + 60_000, value: 2.9 },
      { time: BASE + 90_000, value: 6.4 },
    ],
    thresholds: { hh: 5 },
  },
];

export default () => (
  <div style={{ width: "480px" }}>
    <HkTrendChart
      pens={pens}
      now={BASE + 90_000}
      timeWindowMs={90_000}
      height="180px"
      guides={[{ value: 3, label: "warning tier" }]}
      yAxisFormat={(value: number) => value.toFixed(1)}
      yDomain={{ padToMultiple: 2, floorAtZero: true }}
      xTickCount={3}
      xTickFormat={(timeMs: number) => `${Math.round((timeMs - BASE) / 1000)}s`}
    />
  </div>
);
```

Les entrées `guides` ci-dessus sont écrites en ligne plutôt que par une annotation `TrendGuide[]` à dessein : `HkTrendChart.tsx` réexporte `TrendGuide` et `TrendYDomain` depuis son propre module, mais `packages/vue/src/index.ts` s'arrête avant ces deux noms — `import { type TrendGuide } from "@celestia-island/hikari"` est aujourd'hui un `TS2305`, tandis que `TrendPen`, `TrendPoint` et `AlarmThresholds` passent par le barillet.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `pens` | `Array as PropType<TrendPen[]>` | `() => []` | — |
| `height` | `String` | `"240px"` | — |
| `showThresholds` | `Boolean` | `true` | — |
| `timeWindowMs` | `Number` | `300_000` | — |
| `now` | `Number` | `undefined` | — |
| `width` | `Number` | `640` | — |
| `guides` | `Array as PropType<TrendGuide[]>` | `undefined` | — |
| `yAxisFormat` | `Function as PropType<(value: number) => string>` | `undefined` | — |
| `yAxisClearancePx` | `Number` | `0` | — |
| `xTickCount` | `Number` | `undefined` | — |
| `xTickFormat` | `Function as PropType<(timeMs: number) => string>` | `undefined` | — |
| `xTickDomain` | <code>String as PropType&lt;"data" &#124; "window"&gt;</code> | `"data"` | — |
| `grid` | `Boolean` | `false` | — |
| `plotPadding` | `Object as PropType<TrendPlotPadding>` | `undefined` | — |
| `yDomain` | `Object as PropType<TrendYDomain>` | `undefined` | — |
| `preserveAspectRatio` | <code>String as PropType&lt;"none" &#124; "xMidYMid meet"&gt;</code> | `"none"` | — |

### Rust

**Propriétés** — `TrendChart`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `pens` | `Vec<TrendPen>` | `[]` | The labelled series (Vue: `pens`, default `[]`). |
| `height` | `String` | `"240px".to_string()` | Vue's inline height on the root div (default `"240px"`); its px value also sizes the viewBox. |
| `show_thresholds` | `bool` | `true` | Draw the alarm threshold guides (Vue default true). |
| `time_window_ms` | `f64` | `TREND_CHART_TIME_WINDOW_MS (300_000.0)` | Rolling window length in ms (Vue default 300_000 — five minutes). |
| `now` | `Option<f64>` | `None` | The window's "now" in epoch ms. |
| `width` | `f64` | `TREND_CHART_WIDTH (640.0)` | The viewBox width (the mirror's frame; Vue let ECharts measure the container instead). |
| `grid` | `bool` | `false` | Vue-only visual ink: this mirror records the prop without drawing it. |
| `x_tick_domain` | `String` | `"data".to_string()` | Vue-only axis rule: this mirror records the prop without implementing it. |
| `plot_padding` | `TrendPlotPadding` | `Default::default()` | Vue-only plot frame: this mirror records the prop without implementing it. |

<!-- api:end -->

## Accessibilité

- La racine est un `div` sans rôle ni nom accessible des **deux** côtés, et les libellés de plume ne sont jamais rendus. Un lecteur d'écran ne tire rien du diagramme, donc l'hôte doit fournir l'alternative textuelle : une légende, un couple `figure` / `figcaption`, ou une table adjacente des mêmes nombres.
- Chaque couche d'encre est de la décoration : le `<svg>` n'est invisible qu'équivalent à `aria-hidden` parce que rien dedans n'est du texte — repères de seuil, remplissages d'aire et lignes brisées sont des chemins sans contenu accessible.
- Rien n'est interactif. Ni lecture au survol, ni réticule, ni infobulle, ni chemin clavier ; le composant ne réclame jamais le focus. Un diagramme qu'un utilisateur doit interroger a besoin que les nombres soient publiés à côté.
- L'échelle de couleurs (primaire du thème → succès → avertissement → erreur → info, par index de plume) et les couleurs d'alarme fixes sont le seul canal qui sépare une plume d'une autre, donc un hôte avec plus de deux plumes sur un cadre devrait aussi les distinguer par autre chose que la teinte.

## Composants associés

- [DonutChart](./donut-chart.md) — la même approche SVG sans dépendance pour une ventilation en parts du total plutôt qu'un axe temporel.
