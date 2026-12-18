---
title: Barre de progression
icon: arrow-right-to-line
component:
  layer: layer1
  group: feedback
  order: 20
  vue: HkProgressBar
  rust: ProgressBar
---

# ProgressBar Barre de progression

`HkProgressBar` est la piste de progression horizontale : un remplissage dans un rail arrondi, avec trois encres d'état, trois hauteurs de piste, une ligne de légende facultative et un mode segmenté pour les barres qui montrent comment un tout se divise plutôt que où en est un travail donné.

- Un ratio unique dans une tuile ronde — un score, une pastille de quota, un anneau de téléversement dans une barre d'outils — est un [HkProgressRing](./progress-ring.md), qui se lit à des tailles où une piste ne serait qu'un filet.
- Une opération de durée inconnue est annoncée par un [HkSpinner](./spinner.md) ou par le corps d'un [HkLoadingVeil](./loading-veil.md) ; une barre sans `value` dessine déjà le balayage indéterminé, mais elle ne dit rien de ce qui se passe.

## Importation

```tsx
import { HkProgressBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ProgressBar, ProgressBarStatus, ProgressBarSize, ProgressBarSegment
use hikari_components::prelude::*; // rsx!, VNode
```

## Valeur, secondaire et état

`value` est lue par rapport à `max` (`100` par défaut) et bornée à 0–100 %, si bien qu'un appelant peut passer des octets, des lignes ou des minutes et laisser la barre faire l'arithmétique. `secondary` dessine un remplissage tampon derrière le remplissage principal — la forme d'un téléversement, où le remplissage clair est ce que le serveur a confirmé. `status` choisit l'encre : `loading` (par défaut), `done` ou `error`. Le dernier palier montre aussi `size="md"` — l'une des trois hauteurs de piste (`xs`, `sm` — par défaut — et `md`), détaillées sous Tailles ci-dessous.

```hikari tsx
import { HkProgressBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkProgressBar value={40} />
    <HkProgressBar value={60} secondary={80} />
    <HkProgressBar value={100} status="done" />
    <HkProgressBar value={30} status="error" size="md" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        ProgressBar { value: Some(40.0) }
        ProgressBar { value: Some(60.0), secondary: Some(80.0) }
        ProgressBar { value: Some(100.0), status: ProgressBarStatus::Done }
        ProgressBar { value: Some(30.0), status: ProgressBarStatus::Error, size: ProgressBarSize::Md }
    }
}
```

## Tailles et ligne de libellé

`size` règle la hauteur du rail : `xs`, `sm` (par défaut) et `md`. Avec `showLabel`, une ligne de légende se place au-dessus de la piste — le pourcentage arrondi par défaut, ou ce que dit `label`, ce qui permet d'y mettre le nom d'un travail ou « 12 fichiers sur 20 ». Laissez `value` absente et la piste exécute le balayage indéterminé à la place (dernier palier ci-dessous).

```hikari tsx
import { HkProgressBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkProgressBar value={12} max={40} size="xs" />
    <HkProgressBar value={12} max={40} size="sm" showLabel label="Uploading photos" />
    <HkProgressBar value={12} max={40} size="md" showLabel />
    <HkProgressBar />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        ProgressBar { value: Some(12.0), max: 40.0, size: ProgressBarSize::Xs }
        ProgressBar {
            value: Some(12.0),
            max: 40.0,
            size: ProgressBarSize::Sm,
            show_label: true,
            label: Some("Uploading photos".to_string()),
        }
        ProgressBar { value: Some(12.0), max: 40.0, size: ProgressBarSize::Md, show_label: true }
        ProgressBar {}
    }
}
```

## Segments

`segments` fait passer la piste en blocs : chaque entrée est un pourcentage du tout, disposée de gauche à droite dans l'ordre donné, avec n'importe quelle couleur CSS — y compris la syntaxe à espace `rgb(var(--x) / a)`, pour que les variables CSS se résolvent. La somme des entrées ne doit pas dépasser 100. Le mode segmenté ignore `status` et n'a pas de valeur unique à afficher, donc seul un `label` explicite s'affiche. En Rust, un vecteur vide sélectionne quand même le mode, exactement comme le tableau vide de Vue.

```hikari tsx
import { HkProgressBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const parts = [
  { value: 50 },
  { value: 25, color: "rgb(34 197 94)" },
  { value: 15, color: "rgb(59 130 246 / 0.6)" },
];
const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkProgressBar segments={parts} size="md" showLabel label="Storage by account" />
    <HkProgressBar segments={[{ value: 70 }]} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        ProgressBar {
            size: ProgressBarSize::Md,
            show_label: true,
            label: Some("Storage by account".to_string()),
            segments: Some(vec![
                ProgressBarSegment { value: 50.0, ..Default::default() },
                ProgressBarSegment {
                    value: 25.0,
                    color: Some("rgb(34 197 94)".to_string()),
                    ..Default::default()
                },
                ProgressBarSegment {
                    value: 15.0,
                    color: Some("rgb(59 130 246 / 0.6)".to_string()),
                    ..Default::default()
                },
            ]),
        }
        ProgressBar {
            segments: Some(vec![ProgressBarSegment { value: 70.0, ..Default::default() }]),
        }
    }
}
```

## Accessibilité

- La piste n'expose aucun rôle ARIA propre : une barre qui porte un nombre doit le dire en texte. Utilisez `showLabel` avec votre propre `label` (« 12 fichiers sur 40 ») plutôt que de vous fier à la largeur du remplissage.
- Ne vous appuyez pas sur la seule encre d'état : `done` et `error` doivent aussi être dits dans le texte environnant ou dans la légende, puisque la couleur de remplissage est la seule différence.
- Le balayage indéterminé ne dit rien de la progression ni de la durée — associez-lui une courte ligne de texte disant ce qui tourne.
- Les segments sont des tranches décoratives d'un même tout ; donnez à la barre une légende nommant le total, car les technologies d'assistance ne savent pas additionner des largeurs de blocs.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `value` | `Number` | `null` | — |
| `secondary` | `Number` | `null` | — |
| `max` | `Number` | `100` | — |
| `status` | `String as PropType<ProgressBarStatus>` | `"loading"` | — |
| `size` | <code>String as PropType&lt;"xs" &#124; "sm" &#124; "md"&gt;</code> | `"sm"` | — |
| `showLabel` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |
| `segments` | `Array as PropType<HProgressBarSegment[]>` | `undefined` | — |
| `overValue` | `Number` | `null` | — |
| `overspendLabel` | `String` | `undefined` | — |
| `overspendTone` | `String as PropType<OverspendTone>` | `"muted"` | — |
| `ghost` | `Boolean` | `false` | — |
| `debounceMs` | `Number` | `0` | — |
| `monotone` | `Boolean` | `false` | — |

### Rust

**Propriétés** — `ProgressBar`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `value` | `Option<f64>` | `None` | Determinate fill percentage input, scaled by `max`. |
| `secondary` | `Option<f64>` | `None` | Secondary (buffered) fill behind the primary one. |
| `max` | `f64` | `100.0` | The `value`/`secondary` scale denominator (default 100). |
| `status` | `ProgressBarStatus` | `ProgressBarStatus::Loading` | Fill ink. |
| `size` | `ProgressBarSize` | `ProgressBarSize::Sm` | Track size (`data-size`). |
| `show_label` | `bool` | `false` | Render the label line above the track. |
| `label` | `Option<String>` | `None` | Explicit label text; when empty the rounded percentage shows (and segments mode shows nothing without it). |
| `segments` | `Option<Vec<ProgressBarSegment>>` | `None` | Segmented mode: when `Some` (an empty vec included) the track renders one block per segment instead of the value/secondary fills. |
| `over_value` | `Option<f64>` | `None` | Overspend amount, in the same unit as `value`/`max`: how far the measured quantity runs past `max`. |
| `overspend_label` | `Option<String>` | `None` | Caption for the overspend stretch ("超支 0.8 度"). |
| `overspend_tone` | `ProgressBarOverspendTone` | `ProgressBarOverspendTone::Muted` | Overspend block tone; see `ProgressBarOverspendTone`. |
| `ghost` | `bool` | `false` | Trailing ghost layer (determinate value mode): a half-strength primary fill under the solid one, whose width rides the trail position prop. |
| `debounce_ms` | `u32` | `0` | Debounce window (ms) for value changes, host-side: the first change of a burst applies immediately, everything landing inside the window coalesces into one trailing apply. |
| `monotone` | `bool` | `false` | Hold the displayed value at its running maximum - progress only ever moves forward while the pass runs; a None value clears the hold. |
| `trail` | `Option<f64>` | `None` | The ghost layer's position in pct units, as animated by the host's clock (exponential approach toward value). |

<!-- api:end -->

## Composants associés

- [HkProgressRing](./progress-ring.md) — le même ratio sous forme d'arc circulaire, pour les pastilles et les tuiles compactes.
- [HkSpinner](./spinner.md) — l'indicateur d'occupation en ligne pour un travail sans largeur mesurable.
- [HkLoadingVeil](./loading-veil.md) — une surcouche bloquante quand une page entière attend.
- [HkSkeleton](./skeleton.md) — la forme substitut du contenu encore en chargement.
- [HkEmptyState](./empty-state.md) — ce qu'une région affiche quand le chargement s'est terminé sans rien.
