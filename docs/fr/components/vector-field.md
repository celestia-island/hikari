---
title: Champ vectoriel
icon: orbit
component:
  layer: layer3
  group: canvas-visualization
  order: 330
  vue: HkVectorField
---

# VectorField

`HkVectorField` transforme un vecteur d'incorporation réel en une image comparable : chaque dimension devient un point dans une sphère ou un cube, et une vue orthographique fixe projette cette forme sur un tracé canvas 2D.

Les entrées positives, négatives et nulles utilisent des encres de thème distinctes, tandis qu'une échelle en huit paliers de taille et d'opacité suit `|value| / max|value|`, si bien que les lignes de 768, 1024 ou 3072 dimensions se distinguent au premier coup d'œil.

- La légende sous le tracé est composée de la prop `model` et du nombre de dimensions (`"DeepSeek Embedding · 768 dims"`), ce qui garde le vecteur brut séparé de son étiquette.
- La disposition est déterministe pour un nombre de dimensions et un `shape` donnés : aucun nombre aléatoire ni valeur inventée, donc le même vecteur peint toujours le même champ.
- `null` et `[]` affichent l'état vide (texte localisé et contour pointillé), et les entrées `NaN` ou infinies sont ignorées et exclues des statistiques.

## Importation

```tsx
import {
  HkVectorField,
  HVectorField,
  vectorFieldStats,
  vectorFieldPoints,
  vectorFieldFrame,
  type VectorFieldShape,
} from "@celestia-island/hikari";
```

Le composant est réservé à Vue (sans équivalent Rust), et la même entrée du paquet exporte les helpers purs `vectorFieldStats`, `vectorFieldPoints` et `vectorFieldFrame`, ainsi que l'alias `HVectorField`.

## Comment le champ est dessiné

La sphère place la dimension `i` sur `n` dans un réseau sphérique de Fibonacci (la spirale d'angle d'or de Vogel 1979, revisitée par Roberts 2018), et le cube la place dans une séquence de Halton 3D de bases 2, 3 et 5 (Halton 1960). Les deux vues partagent une projection orthographique fixe (lacet de 45°, puis tangage `atan(1 / sqrt(2))`) qui fait tenir le cube dans le même disque unité que la sphère.

- La valeur ne déplace pas son point ; elle est portée par le signe (encres négative, nulle et positive) et par une échelle de magnitude en huit paliers, si bien que les dimensions fortes restent lisibles au-dessus des faibles.
- Une ligne de tableau peut monter un `HkVectorField` avec `size={40}` et `:show-caption="false"` ; un panneau de détail peut utiliser un `size` plus grand et garder la légende par défaut.
- Le canvas lit `--hk-vector-field-ink-positive`, `--hk-vector-field-ink-negative`, `--hk-vector-field-ink-zero` et `--hk-vector-field-ink-frame`, donc le dessin suit les thèmes clair et sombre sans couleurs codées en dur.

```hikari tsx
import { HkVectorField } from "@celestia-island/hikari";

const wave = (dimensions: number, scale: number): number[] =>
  Array.from({ length: dimensions }, (_, index) => scale * Math.cos(index * 1.7));

const samples = [
  { model: "DeepSeek Embedding", vector: wave(1024, 2), shape: "sphere" as const },
  { model: "Qwen Embedding", vector: wave(768, 1.2), shape: "cube" as const },
  { model: "Unembedded", vector: null, shape: "sphere" as const },
];

export default () => (
  <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "flex-start" }}>
    {samples.map((sample) => (
      <HkVectorField
        key={sample.model}
        vector={sample.vector}
        model={sample.model}
        shape={sample.shape}
        size={140}
      />
    ))}
  </div>
);
```

Passer `vector={null}` ou `vector={[]}` produit le contour vide pointillé avec la légende localisée de l'état vide et aucun élément `canvas`.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `vector` | <code>Array as PropType&lt;readonly number[] &#124; null&gt;</code> | `null` | — |
| `model` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `shape` | `String as PropType<VectorFieldShape>` | `"sphere"` | — |
| `size` | `Number` | `64` | — |
| `ariaLabel` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `showCaption` | `Boolean` | `true` | — |
| `formatValue` | `Function as PropType<(value: number) => string>` | `(value: number) => value.toFixed(3)` | — |

<!-- api:end -->

## Accessibilité

- Le tracé est `role="img"` et son nom accessible est `ariaLabel` lorsqu'il est fourni, sinon le résumé localisé du nombre de dimensions, du minimum, du maximum, de la moyenne et de la norme L2.
- La légende et le résumé utilisent les onze locales de hikari sous `hikari::vectorField.*` ; un hôte peut remplacer le nom du tracé par `ariaLabel` et formater les nombres du résumé avec `formatValue`.
- Le canvas lui-même est `aria-hidden="true"`, et dans l'état vide la légende est aussi masquée aux technologies d'assistance car le nom accessible du tracé décrit déjà l'état vide.
- Toutes les dimensions d'une ligne partagent un seul canvas, donc des dizaines de lignes de centaines à milliers de dimensions n'ajoutent aucun nœud DOM par dimension ; un `ResizeObserver` et le démontage des écouteurs gardent les repeints dans la disposition visible.

## Composants associés

- [CalendarHeatmap](./calendar-heatmap.md) montre une grille de valeurs dans le temps ; un champ vectoriel est la même idée appliquée aux dimensions d'un seul vecteur.
- [GaugeRing](./gauge-ring.md) est la lecture compacte à valeur unique des statistiques que ce composant résume en texte.
