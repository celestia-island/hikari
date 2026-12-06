---
title: Anneau de jauge
icon: circle-gauge
component:
  layer: layer3
  group: canvas-visualization
  order: 300
  vue: HkGaugeRing
  rust: GaugeRing
---

# GaugeRing Anneau de jauge

`HkGaugeRing` empile des anneaux de pourcentage concentriques — le plus extérieur d'abord — autour d'une lecture centrée facultative. Chaque anneau est `{ pct, color, trackColor }` et se dessine comme un arc de sa circonférence, si bien qu'un anneau à 72 % est une piste avec un balayage de 72 % par-dessus. C'est la surface « à quel point ce chiffre est-il plein » : usage de quota, budget dépensé, taux de succès du cache, avancement d'une tâche.

- Recourez-y quand une poignée de parts liées vont ensemble et qu'un nombre seul ne montrerait pas à quel point on approche du plafond. Ces parts devraient partager un axe — en général une unité où 100 % signifie « épuisé ».
- Un montant linéaire unique est une barre de progression ; une ventilation d'un total en parties est un [DonutChart](./donut-chart.md) ; une valeur dans le temps est un [TrendChart](./trend-chart.md).
- La forme Rust est le même composant avec une commodité de plus (`pct` / `color` / `trackColor` quand `rings` vaut `None`) et sans animation au montage.

## Importation

```tsx
import { HkGaugeRing } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // GaugeRing, GaugeRingData
use hikari_components::prelude::*; // GaugeRingProps, rsx!, VNode
```

La forme Vue est `HkGaugeRing` ; `rings` y est obligatoire. La fonction Rust est `GaugeRing(GaugeRingProps { … })` et `rings` y est `Option<Vec<GaugeRingData>>` : `None` prend la commodité à anneau unique, `Some(vec![])` reproduit le « aucun anneau » de Vue. Dans `rsx!`, chaque autre prop peut être omise et prend le défaut de Vue.

## Anneaux, rayons et plafond d'anneaux

Les anneaux sont disposés de l'extérieur vers l'intérieur. Le premier rayon est `(size - strokeWidth) / 2` ; chaque anneau suivant rentre de `strokeWidth + gap`, et la boucle **s'arrête** dès que le rayon suivant serait inférieur à un demi-trait — une jauge petite dessine donc silencieusement moins d'anneaux que vous n'en avez passé plutôt que de les chevaucher. `size` est le diamètre extérieur et la racine fait exactement `size × size` des deux côtés.

`pct` n'est borné qu'en haut (`Math.min(pct, 100)`), donc `120` dessine un anneau plein et `-20` dessine un décalage négatif — l'arc disparaît derrière la piste au lieu de lever. C'est le comportement livré des deux côtés, conservé plutôt que « corrigé ».

```hikari tsx
import { HkGaugeRing } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "flex", gap: "24px", alignItems: "center" };
const rings = [
  { pct: 72, color: "rgb(var(--color-primary))", trackColor: "rgb(var(--color-text) / 8%)" },
  { pct: 58, color: "rgb(var(--color-success))", trackColor: "rgb(var(--color-text) / 8%)" },
  { pct: 41, color: "rgb(var(--color-warning))", trackColor: "rgb(var(--color-text) / 8%)" },
];

export default () => (
  <div style={frame}>
    <HkGaugeRing rings={rings} size={180} centerValue="72%" centerLabel="Tokens used" />
    <HkGaugeRing rings={[{ pct: 92, color: "rgb(var(--color-error))", trackColor: "rgb(var(--color-text) / 8%)" }]} size={120} centerValue="92%" />
    <HkGaugeRing rings={[]} centerValue="—" />
  </div>
);
```

```hikari rust
let rings = vec![
    GaugeRingData { pct: 72.0, color: "rgb(var(--color-primary))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() },
    GaugeRingData { pct: 58.0, color: "rgb(var(--color-success))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() },
    GaugeRingData { pct: 41.0, color: "rgb(var(--color-warning))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() },
];
rsx! {
    div { style: "display:flex;gap:24px;align-items:center",
        GaugeRing { rings: Some(rings), size: 180.0, center_value: Some("72%".to_string()), center_label: "Tokens used".to_string() }
        GaugeRing { pct: 92.0, color: "rgb(var(--color-error))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string(), size: 120.0, center_value: Some("92%".to_string()) }
        GaugeRing { rings: Some(vec![]), center_value: Some("—".to_string()) }
    }
}
```

L'anneau du milieu est le seul endroit où les deux formes s'écrivent différemment : Vue n'a aucun raccourci à anneau unique et passe toujours un tableau, tandis que `pct` / `color` / `track_color` de Rust ne sont lus que quand `rings` vaut `None`. La troisième jauge passe un tableau vide à dessein — `Some(vec![])` est le `rings={[]}` de Vue, un cadre vide avec une lecture et aucun anneau.

## La lecture centrale, les tailles et les écarts

`centerValue` est le chiffre de tête (`.hk-gauge-ring-value`) et `centerLabel` sa légende dessous (`.hk-gauge-ring-label`) ; les deux sont absents quand ils sont vides, et tout le bloc central disparaît quand ils le sont tous les deux. Il n'y a aucun autre slot — une jauge avec un diagramme dedans, ce sont deux composants empilés par l'hôte.

`strokeWidth` (8 par défaut) et `gap` (6 par défaut) sont en px et ne sont pas mis à l'échelle par `size`, si bien qu'une jauge de 44 px avec trois anneaux manque de place selon le plafond d'anneaux ci-dessus. Les tailles des exemples ci-dessus sont choisies d'après cela : un cadre de 120 px porte volontiers un anneau, pas trois.

```hikari tsx
import { HkGaugeRing } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "flex", gap: "20px", alignItems: "center" };
const share = (pct: number, color: string) => ({ pct, color, trackColor: "rgb(var(--color-text) / 8%)" });

export default () => (
  <div style={frame}>
    <HkGaugeRing rings={[share(64, "rgb(var(--color-primary))")]} size={96} strokeWidth={12} gap={0} centerLabel="cpu" />
    <HkGaugeRing
      rings={[share(64, "rgb(var(--color-primary))"), share(38, "rgb(var(--color-success))")]}
      size={96}
      strokeWidth={6}
      gap={2}
      centerLabel="cpu"
    />
    <HkGaugeRing
      rings={[share(64, "rgb(var(--color-primary))"), share(38, "rgb(var(--color-success))")]}
      size={96}
      strokeWidth={6}
      gap={8}
      centerLabel="cpu"
    />
  </div>
);
```

```hikari rust
let wide = vec![GaugeRingData { pct: 64.0, color: "rgb(var(--color-primary))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() }];
let pair = vec![
    GaugeRingData { pct: 64.0, color: "rgb(var(--color-primary))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() },
    GaugeRingData { pct: 38.0, color: "rgb(var(--color-success))".to_string(), track_color: "rgb(var(--color-text) / 8%)".to_string() },
];
rsx! {
    div { style: "display:flex;gap:20px;align-items:center",
        GaugeRing { rings: Some(wide), size: 96.0, stroke_width: 12.0, gap: 0.0, center_label: "cpu".to_string() }
        GaugeRing { rings: Some(pair.clone()), size: 96.0, stroke_width: 6.0, gap: 2.0, center_label: "cpu".to_string() }
        GaugeRing { rings: Some(pair), size: 96.0, stroke_width: 6.0, gap: 8.0, center_label: "cpu".to_string() }
    }
}
```

## L'animation, et ce que le miroir ne porte pas

`animate` (`true` par défaut) est le balayage : Vue rend les arcs à un avancement `0`, bascule à `1` à l'image suivante par le bus d'animation, et garde une transition `stroke-dashoffset` de `0.8s` sur l'arc. Un changement de `rings` relance la montée, si bien qu'une nouvelle valeur balaie depuis zéro au lieu de sauter.

**[D]** Le miroir Rust n'a pas de montée : il passe toujours le `1.0` réglé, parce qu'une passe de rendu là-bas ne peut pas tenir d'état réactif. La transition de `0.8s` est quand même émise sur l'arc, si bien qu'un re-rendu qui confie une nouvelle `pct` s'anime depuis son décalage précédent ; seul le balayage depuis zéro au montage manque. `prefers-reduced-motion` est géré par la feuille de style, des deux côtés.

Les couleurs passent par des **déclarations `style` en ligne aussi bien que** par l'attribut de présentation `stroke`, dans les deux formes. C'est délibéré et documenté dans les deux sources : une référence `var()` dans un attribut de présentation n'est pas substituée sur tous les moteurs, et Firefox écarterait sinon la déclaration et peindrait `stroke: none` — un anneau invisible.

```hikari tsx
import { HkGaugeRing } from "@celestia-island/hikari";
import { ref } from "vue";

const levels = [12, 47, 88];
const index = ref(0);

export default () => (
  <div style={{ display: "grid", gap: "12px", justifyItems: "start" }}>
    <HkGaugeRing
      rings={[{ pct: levels[index.value] ?? 0, color: "rgb(var(--color-primary))", trackColor: "rgb(var(--color-text) / 8%)" }]}
      size={140}
      centerValue={`${levels[index.value] ?? 0}%`}
      centerLabel="quota"
    />
    <button
      type="button"
      onClick={() => { index.value = ((index.value ?? 0) + 1) % levels.length; }}
    >
      Next value
    </button>
  </div>
);
```

La carte Rust de celui-ci serait le cadre déclaratif ci-dessus avec une `pct` fixe ; une capture n'a aucun gestionnaire à exécuter, donc les exemples appariés restent sur les deux premières sections.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `rings` | `Array as () => RingData[]` | — | ✓ |
| `size` | `Number` | `140` | — |
| `strokeWidth` | `Number` | `8` | — |
| `gap` | `Number` | `6` | — |
| `centerLabel` | `String` | `""` | — |
| `centerValue` | `String` | `""` | — |
| `animate` | `Boolean` | `true` | — |

### Rust

**Propriétés** — `GaugeRing`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `rings` | `Option<Vec<GaugeRingData>>` | `None` | The rings, outermost first (Vue: `rings`, required there). |
| `size` | `f64` | `GAUGE_RING_SIZE (140.0)` | Outer diameter in px (Vue default 140). |
| `stroke_width` | `f64` | `GAUGE_RING_STROKE_WIDTH (8.0)` | Stroke width in px (Vue default 8). |
| `gap` | `f64` | `GAUGE_RING_GAP (6.0)` | Radial gap between rings in px (Vue default 6). |
| `center_label` | `String` | `""` | The read-out's caption (Vue: `centerLabel`, default empty). |
| `center_value` | `Option<String>` | `None` | The read-out's headline (Vue: `centerValue`, default empty). |
| `animate` | `bool` | `true` | Vue default true — see the header for the missing mount ramp. |
| `pct` | `f64` | `0.0` | Single-ring convenience: the drawn share when `rings` is `None`. |
| `color` | `String` | `""` | Single-ring convenience: the progress ink when `rings` is `None`. |
| `track_color` | `String` | `""` | Single-ring convenience: the track ink when `rings` is `None`. |

<!-- api:end -->

## Accessibilité

- Il n'y a ni rôle ni nom accessible nulle part dans le balisage : le SVG est un dessin décoratif, et la lecture est deux `div` ordinaires. Le pourcentage n'est donc atteignable comme texte que quand l'hôte le passe dans `centerValue` — une jauge dont la valeur ne vit que dans l'arc est muette.
- `centerLabel` repose *après* la valeur dans l'ordre du DOM, donc un lecteur d'écran lit « 72% » puis « Tokens used ». Mettez le nom en premier dans le libellé (« used: 72 » avec `centerValue="used"`) si l'ordre de lecture compte.
- Rien n'est focalisable et rien ne peut y recevoir le focus : aucun chemin clavier, aucune infobulle, aucun état de survol. Un contrôle de quota interactif a besoin d'un vrai contrôle à côté.
- La couleur de piste est la seule chose qui sépare « le reste de l'anneau » de la page, donc passez le même `trackColor` que les exemples (`rgb(var(--color-text) / 8%)`) dans un hôte qui thème la surface.

## Composants associés

- [DonutChart](./donut-chart.md) — un total découpé en parties, quand les parties comptent et pas seulement la plénitude de l'anneau.
