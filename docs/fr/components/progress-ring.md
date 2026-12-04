---
title: ProgressRing Anneau de progression
icon: circle-dot-dashed
component:
  layer: layer1
  group: feedback
  order: 30
  vue: HkProgressRing
  rust: ProgressRing
---

# ProgressRing Anneau de progression

`HkProgressRing` est l'arc de progression circulaire : un anneau tracé autour d'un centre facultatif, dimensionné en pixels, avec une encre `success` / `exception`, une piste d'arrière-plan facultative, un pourcentage centré et un slot pour ce que l'appelant veut au milieu.

- Un ratio qui se lit comme une longueur — un travail à vraies étapes, un transfert de fichier, une répartition de stockage — est un [HkProgressBar](./progress-bar.md), où l'œil juge la piste restante d'un coup d'œil.
- Un travail sans fraction mesurable n'a pas d'arc à dessiner : utilisez un [HkSpinner](./spinner.md) plutôt qu'un anneau figé à zéro.

## Importation

```tsx
import { HkProgressRing } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ProgressRing, ProgressRingVariant, ProgressRingSegment
use hikari_components::prelude::*; // rsx!, VNode
```

## Valeur, taille et variante

`value` est un pourcentage de 0 à 100 ; `pct` la supplante quand l'appelant dispose déjà d'un chiffre arrondi. `size` est le diamètre extérieur en pixels et `strokeWidth` l'épaisseur de la bande — la géométrie se calcule à partir de ces deux valeurs, si bien que n'importe quel couple dessine un anneau propre. `variant` recolore l'arc : `normal` (par défaut), `success` ou `exception`. `showTrack` dessine le cercle d'arrière-plan ; désactivez-le quand l'anneau repose sur son propre cadran.

```hikari tsx
import { HkProgressRing } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkProgressRing value={25} />
    <HkProgressRing value={60} variant="success" />
    <HkProgressRing value={80} variant="exception" size={80} strokeWidth={6} />
    <HkProgressRing value={45} showTrack={false} size={64} strokeWidth={10} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:center",
        ProgressRing { value: 25.0 }
        ProgressRing { value: 60.0, variant: ProgressRingVariant::Success }
        ProgressRing { value: 80.0, variant: ProgressRingVariant::Exception, size: 80.0, stroke_width: 6.0 }
        ProgressRing { value: 45.0, show_track: false, size: 64.0, stroke_width: 10.0 }
    }
}
```

## Le centre

`showLabel` imprime le pourcentage arrondi au cinquième du diamètre de l'anneau. Le slot par défaut le remplace par votre propre contenu — un glyphe de validation quand le transfert est fini, un compte, une légende —, la forme à privilégier quand le nombre seul ne dit pas ce que l'anneau mesure. Dans le miroir Rust, ce slot est le prop d'élément `overlay`, et un overlay présent supprime le libellé intégré exactement comme dans Vue.

```hikari tsx
import { HkProgressRing, HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkProgressRing value={72} showLabel />
    <HkProgressRing value={100} variant="success">
      <HkIcon name="Check" size={24} />
    </HkProgressRing>
    <HkProgressRing value={38} size={96} strokeWidth={10}>
      <span>38/100</span>
    </HkProgressRing>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:center",
        ProgressRing { value: 72.0, show_label: true }
        ProgressRing {
            value: 100.0,
            variant: ProgressRingVariant::Success,
            overlay: Some(rsx! { Icon { icon: MdiIcon::Check, size: 24 } }),
        }
        ProgressRing { value: 38.0, size: 96.0, stroke_width: 10.0, overlay: Some(rsx! { span { "38/100" } }) }
    }
}
```

## Segments

`segments` dessine un arc par entrée plutôt qu'un remplissage unique : chaque valeur est un pourcentage de l'anneau entier, les arcs se posent bout à bout, et un espace d'un pour cent est creusé entre deux arcs voisins pour qu'ils ne se touchent jamais. Les valeurs sont bornées à ce qui reste jusqu'à 100 %, et les arcs qui se réduisent à rien sont sautés. `value`, `pct` et `variant` sont ignorés dans ce mode, et le total accessible devient la somme des segments. La couleur passe par un `stroke` en ligne, si bien que `rgb(var(--x) / a)` se résout.

```hikari tsx
import { HkProgressRing } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const parts = [
  { value: 45 },
  { value: 25, color: "rgb(34 197 94)" },
  { value: 15, color: "rgb(59 130 246)" },
];
const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkProgressRing segments={parts} showLabel size={120} />
    <HkProgressRing segments={parts} showTrack={false} size={72} strokeWidth={8} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:center",
        ProgressRing {
            show_label: true,
            size: 120.0,
            segments: Some(vec![
                ProgressRingSegment { value: 45.0, ..Default::default() },
                ProgressRingSegment {
                    value: 25.0,
                    color: Some("rgb(34 197 94)".to_string()),
                    ..Default::default()
                },
                ProgressRingSegment {
                    value: 15.0,
                    color: Some("rgb(59 130 246)".to_string()),
                    ..Default::default()
                },
            ]),
        }
        ProgressRing {
            show_track: false,
            size: 72.0,
            stroke_width: 8.0,
            segments: Some(vec![
                ProgressRingSegment { value: 45.0, ..Default::default() },
                ProgressRingSegment {
                    value: 25.0,
                    color: Some("rgb(34 197 94)".to_string()),
                    ..Default::default()
                },
                ProgressRingSegment {
                    value: 15.0,
                    color: Some("rgb(59 130 246)".to_string()),
                    ..Default::default()
                },
            ]),
        }
    }
}
```

## Accessibilité

- La racine est un `progressbar` : il publie `aria-valuenow` (le pourcentage, ou la somme des segments), un minimum de 0 et un maximum de 100, si bien que l'anneau n'a pas besoin de légende séparée pour être lisible.
- L'arc est découpé dans un cercle entier par un décalage de tiret, ce qui signifie que la valeur survit au zoom et à l'impression à n'importe quelle taille en pixels — rien dans l'anneau ne dépend de la couleur seule pour transmettre le nombre.
- En mode segments, le total est arrondi à une décimale et borné à 100 ; les arcs eux-mêmes ne sont pas annoncés individuellement.
- L'anneau n'est pas interactif ; il ne prend ni focus ni saisie au clavier.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `value` | `Number` | `0` | — |
| `pct` | `Number` | `undefined` | — |
| `size` | `Number` | `120` | — |
| `strokeWidth` | `Number` | `8` | — |
| `variant` | <code>String as PropType&lt;"normal" &#124; "success" &#124; "exception"&gt;</code> | `"normal"` | — |
| `showLabel` | `Boolean` | `false` | — |
| `showTrack` | `Boolean` | `true` | — |
| `segments` | `Array as PropType<HProgressRingSegment[]>` | `undefined` | — |

### Rust

**Propriétés** — `ProgressRing`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | Ring value 0-100 (Vue default 0). |
| `pct` | `Option<f64>` | `None` | Explicit percentage override (Vue: `pct` wins over `value`). |
| `size` | `f64` | `120.0` | Outer ring diameter in px (default 120). |
| `stroke_width` | `f64` | `8.0` | Stroke width in px (default 8). |
| `variant` | `ProgressRingVariant` | `ProgressRingVariant::Normal` | Fill ink flavor. |
| `show_label` | `bool` | `false` | Render the centered percentage label (suppressed when `overlay` is present, like Vue's default-slot check). |
| `show_track` | `bool` | `true` | Render the background track circle (false for overlay-only use). |
| `segments` | `Option<Vec<ProgressRingSegment>>` | `None` | Segmented mode: when `Some` (an empty vec included) each segment is its own arc; `value`/`pct`/`variant` are ignored. |
| `overlay` | `Option<Element>` | `None` | Centered overlay content (Vue: the default slot). |

<!-- api:end -->

## Composants associés

- [HkProgressBar](./progress-bar.md) — le même ratio sous forme de piste, avec segments et ligne de légende.
- [HkSpinner](./spinner.md) — un indicateur d'occupation indéfini là où un anneau se lirait comme bloqué.
- [HkSkeleton](./skeleton.md) — la forme substitut de ce que l'anneau mesure.
- [HkEmptyState](./empty-state.md) — le panneau à afficher quand l'attente se termine sans rien.
- [HkIconButton](./icon-button.md) — un déclencheur à icône seule, quand l'anneau est censé tenir dans un bouton.
