---
title: Slider Curseur
icon: sliders-horizontal
component:
  layer: layer1
  group: choice-controls
  order: 40
  vue: HkSlider
  rust: Slider
---

# Slider Curseur

`HkSlider` est le contrôle d'intervalle pour les réglages et les formulaires : un rail, un curseur persistant, un remplissage jusqu'au curseur et des points de graduation facultatifs, la valeur étant alignée sur une grille de `step` ancrée à `min`. Cliquer sur le rail y fait sauter le curseur et glisser le déplace en continu ; les flèches avancent d'un pas, Page précédente / Page suivante de quatre pas, et Début / Fin sautent aux extrémités. Il est exclusivement contrôlé — passez `modelValue` et câblez `update:modelValue`.

- Pour un nombre saisi ou ajusté par boutons, utilisez [HkNumberInput](./number-input.md).
- Pour un nombre avec sa propre ligne de légende et son message de validation, enveloppez ce contrôle dans [HkFormField](./form-field.md).
- Pour un réglage à deux états, utilisez [HkSwitch](./switch.md).

## Importation

```tsx
import { HkSlider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Slider, SliderSize, Callback
use hikari_components::prelude::*; // rsx!, VNode
```

La forme Rust est une fonction ordinaire, `Slider(SliderProps { … })`. Deux différences de nommage : Vue appelle la valeur `modelValue` (un prop obligatoire) et le miroir l'appelle `value: f64`, avec `0.0` par défaut pour que la structure de props reste constructible par `Default` ; et l'émission en direct `update:modelValue` devient `on_input`, qui se déclenche en continu pendant le glissement, exactement comme dans Vue.

## Valeur, bornes et pas

`min` et `max` bornent l'intervalle (0 et 100 par défaut), et `step` est la grille d'alignement — les valeurs émises valent toujours `min + n * step`. Un `step` non positif retombe à `1`. La valeur passée comme la valeur rapportée sont bornées dans `[min, max]` puis alignées, si bien qu'un `modelValue` hors grille est dessiné sur le cran le plus proche plutôt que là où il a été donné. L'exemple Vue est actif : glissez les curseurs et la valeur affichée suit.

```hikari tsx
import { HkSlider } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "320px" };
const volume = ref(60);
const opacity = ref(0.5);

export default () => (
  <div style={column}>
    <HkSlider
      modelValue={volume.value}
      onUpdate:modelValue={(value) => (volume.value = value)}
      min={0}
      max={100}
      step={5}
      ariaLabel="Volume"
    />
    <HkSlider
      modelValue={opacity.value}
      onUpdate:modelValue={(value) => (opacity.value = value)}
      min={0}
      max={1}
      step={0.1}
      ariaLabel="Opacity"
    />
    <span>{Math.round(volume.value)} % · opacity {opacity.value.toFixed(1)}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:20px;max-width:320px",
        Slider {
            value: 60.0,
            min: 0.0,
            max: 100.0,
            step: 5.0,
            aria_label: Some("Volume".to_string()),
        }
        Slider {
            value: 0.5,
            min: 0.0,
            max: 1.0,
            step: 0.1,
            aria_label: Some("Opacity".to_string()),
        }
    }
}
```

## Graduations, tailles et texte de la valeur

`showTicks` dessine un point par cran, les crans déjà franchis étant marqués actifs. Les points ne sont dessinés que pour un nombre de crans lisible — moins de deux crans, ou plus de trente-deux, rend le rail nu, pour qu'un intervalle 0–100 par pas de 1 reste propre. `size` vaut `sm` ou `md` (par défaut) ; il n'y a pas de palier `lg`. `formatValue` fournit la forme parlée de la valeur (l'`aria-valuetext`), ce qui permet d'annoncer un pourcentage ou une unité au lieu d'un nombre nu.

Le miroir Rust prend le même formateur sous le nom `format_value`, un `Callback<f64, String>` : `Callback::new` enveloppe une fonction d'un nombre vers son texte parlé.

```hikari tsx
import { HkSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "320px" };
const percent = (value: number) => `${Math.round(value)}%`;

export default () => (
  <div style={column}>
    <HkSlider modelValue={30} step={10} showTicks ariaLabel="Small rail with ticks" size="sm" formatValue={percent} />
    <HkSlider modelValue={30} step={10} showTicks ariaLabel="Medium rail with ticks" formatValue={percent} />
    <HkSlider modelValue={30} ariaLabel="Too many stops, so no ticks" showTicks formatValue={percent} />
  </div>
);
```

```hikari rust
fn percent_text(value: f64) -> String {
    format!("{}%", value.round())
}

rsx! {
    div { style: "display:grid;gap:20px;max-width:320px",
        Slider {
            value: 30.0,
            step: 10.0,
            show_ticks: true,
            size: SliderSize::Sm,
            aria_label: Some("Small rail with ticks".to_string()),
            format_value: Some(Callback::new(percent_text)),
        }
        Slider {
            value: 30.0,
            step: 10.0,
            show_ticks: true,
            aria_label: Some("Medium rail with ticks".to_string()),
            format_value: Some(Callback::new(percent_text)),
        }
        Slider {
            value: 30.0,
            aria_label: Some("Too many stops, so no ticks".to_string()),
            show_ticks: true,
            format_value: Some(Callback::new(percent_text)),
        }
    }
}
```

## Vertical, désactivation et suivi du glisser

`vertical` dresse le rail : les valeurs montent du bas vers le haut, le curseur et les graduations passent sur `top` plutôt que sur `left`, l'étendue du remplissage devient `height`, et la racine annonce `aria-orientation="vertical"`. C'est l'hôte qui dimensionne la hauteur — le contrôle n'en a pas d'intrinsèque — donc l'exemple lui donne une scène. `disabled` atténue le rail, le sort de l'ordre de tabulation et fait taire le pointeur comme le clavier.

Le miroir Rust suit un glisser par les événements de souris de l'élément racine lui-même : un glisser qui quitte la piste cesse d'émettre jusqu'au retour du pointeur, et un relâchement à l'extérieur est récupéré depuis l'état du bouton, si bien qu'un survol ultérieur n'écrit jamais de valeur. Vue attache ses écouteurs de déplacement et de relâchement à la fenêtre, et c'est pourquoi un glisser continue d'être suivi au-delà de l'élément.

```hikari tsx
import { HkSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "flex-end" };
const stage: CSSProperties = {
  height: "160px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  width: "80px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};

export default () => (
  <div style={row}>
    <div style={stage}>
      <HkSlider modelValue={40} vertical ariaLabel="Vertical level" showTicks step={25} />
    </div>
    <HkSlider modelValue={70} disabled ariaLabel="Locked by the plan" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-end",
        div { style: "height:160px;display:flex;align-items:center;justify-content:center;width:80px;border:1px dashed #a1a1aa;border-radius:8px",
            Slider {
                value: 40.0,
                vertical: true,
                show_ticks: true,
                step: 25.0,
                aria_label: Some("Vertical level".to_string()),
            }
        }
        Slider {
            value: 70.0,
            disabled: true,
            aria_label: Some("Locked by the plan".to_string()),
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
| `modelValue` | `Number` | — | ✓ |
| `min` | `Number` | `0` | — |
| `max` | `Number` | `100` | — |
| `step` | `Number` | `1` | — |
| `disabled` | `Boolean` | `false` | — |
| `showTicks` | `Boolean` | `false` | — |
| `size` | <code>String as () =&gt; "sm" &#124; "md"</code> | `"md"` | — |
| `vertical` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `formatValue` | `Function as PropType<(value: number) => string>` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `number` |

### Rust

**Propriétés** — `Slider`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | Controlled value (Vue: `modelValue`, required there; `0.0` here because Rust props need a `Default`). |
| `min` | `f64` | `0.0` | — |
| `max` | `f64` | `100.0` | — |
| `step` | `f64` | `1.0` | Snap step; non-positive values fall back to `1` (Vue's `safeStep`). |
| `disabled` | `bool` | `false` | — |
| `show_ticks` | `bool` | `false` | Render one tick dot per stop (Vue: `showTicks`). |
| `size` | `SliderSize` | `SliderSize::Md` | — |
| `vertical` | `bool` | `false` | Stand the rail upright (Vue: `vertical`, default `false`): values climb bottom→top, the thumb and ticks ride `top`, the fill's extent is `height`, the root announces `aria-orientation="vertical"` and the pointer maps off the track's bottom edge. |
| `aria_label` | `Option<String>` | `None` | `aria-label` (Vue: `ariaLabel`); omitted when `None`. |
| `format_value` | `Option<Callback<f64, String>>` | `None` | `aria-valuetext` formatter (Vue: `formatValue`). |
| `on_input` | `Option<EventHandler<f64>>` | `None` | Emitted with the snapped value while interacting (Vue: `update:modelValue`, emitted continuously like Vue's drag/keyboard path). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |
| `style` | `String` | `""` | — |

<!-- api:end -->

## Accessibilité

- La racine est un `<div role="slider">` avec `aria-valuemin`, `aria-valuemax`, `aria-valuenow` et `aria-valuetext`, si bien que la valeur courante est lue au focus et à chaque changement.
- `aria-valuetext` est le rendu propre du nombre sauf si `formatValue` est fourni ; passez-en un chaque fois que le nombre brut n'est pas ce que l'utilisateur entend (un pourcentage, une unité, un mot).
- Passez `ariaLabel` : le contrôle n'a pas de légende visible propre et ne serait sinon annoncé que par son rôle et sa valeur.
- La racine est focalisable (`tabindex="0"`, et `-1` quand il est désactivé), et les flèches, Page précédente / Page suivante et Début / Fin le déplacent toutes ; `aria-orientation="vertical"` n'est posé qu'en mode vertical, et le clavier y est inchangé — Haut et Droite augmentent tous deux.
- `formatValue` n'est appelée que pour la valeur parlée ; elle ne change jamais le nombre émis.

## Composants associés

- [HkFormField](./form-field.md) — l'enveloppe de légende et de message pour un contrôle qui a besoin d'une ligne de libellé.
- [HkNumberInput](./number-input.md) — le même scalaire, saisi ou ajusté par pas au lieu d'être glissé.
- [HkSwitch](./switch.md) — le réglage à deux états.
- [HkCheckbox](./checkbox.md) — le choix indépendant marche/arrêt.
