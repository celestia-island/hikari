---
title: Slider Field Champ curseur
icon: move-horizontal
component:
  layer: layer2
  group: fields
  order: 110
  vue: HkSliderField
  rust: SliderField
---

# Slider Field Champ curseur

`HkSliderField` est le curseur de formulaire encadré : un [HkSlider](./slider.md) reposant sur une seule ligne bordée entre un slot de tête et un slot de queue. Chaque slot prend un contenu arbitraire — un éditeur de valeur, un déroulant, une pastille — et le curseur prend toute la place qu'ils laissent, si bien que la ligne se lit comme un seul contrôle plutôt qu'un rail nu.

- Recourez-y quand un curseur a besoin de contexte dans la ligne : un couple `−` / `+` qui le flanque, une lecture numérique épinglée au bout, une pastille vivante à gauche.
- Il est purement générique : il n'a aucune idée de ce que signifie la valeur et aucun comportement propre du curseur ne change. Tout ce qui concerne le rail — la grille d'alignement, le glisser, les flèches — est documenté dans [HkSlider](./slider.md).
- Une valeur qui a besoin d'une échelle de paliers est pilotée par l'hôte dans l'espace des index (`min 0`, `max stops - 1`) avec le slot de queue portant le libellé humain.
- Pour un rail nu non encadré, utilisez [HkSlider](./slider.md) ; pour un nombre saisi ou ajusté par boutons, [HkNumberInput](./number-input.md).

## Importation

```tsx
import { HkSliderField } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SliderField, SliderSize, Callback
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

La forme Rust est une fonction ordinaire, `SliderField(SliderFieldProps { … })`. Chaque prop peut être omise dans `rsx!`. Deux différences de nommage avec Vue : la valeur est `value` sur le miroir (`modelValue` est obligatoire en Vue, tandis que les props Rust doivent être constructibles par `Default`, donc `value` vaut `0.0` par défaut), et `update:modelValue` devient `on_input`, transmis depuis le curseur interne exactement comme Vue transmet son émission.

## La ligne et ses deux slots

`#leading` et `#trailing` se rendent comme boîtes `.hk-slider-field-slot` avec `data-side="leading"` / `"trailing"` ; quand un slot est absent, sa boîte l'est aussi (pas une boîte vide), et le curseur prend simplement plus de place. La boîte possède la bordure et la marge intérieure ; la liste de classes de la racine du curseur devient `hk-slider hk-slider-field-slider`, pour que la feuille puisse dimensionner le rail dans la ligne sans toucher aux règles propres du curseur.

`size` est l'échelle à deux paliers du curseur — `sm` ou `md` (par défaut) — et atterrit comme `data-size` sur le rail interne. `showTicks` dessine un point par cran, `formatValue` devient l'`aria-valuetext` du rail, et `disabled` marque le groupe (`is-disabled`) et le rail (`aria-disabled`, `tabindex="-1"`).

```hikari tsx
import { HkSliderField } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const volume = ref(42);
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkSliderField
      ariaLabel="Output volume"
      modelValue={volume.value}
      onUpdate:modelValue={(value: number) => { volume.value = value; }}
      v-slots={{ trailing: () => <span>{volume.value}%</span> }}
    />
    <HkSliderField
      ariaLabel="Quality steps"
      modelValue={3}
      min={0}
      max={5}
      step={1}
      showTicks
      size="sm"
      formatValue={(value: number) => `Level ${value}`}
      onUpdate:modelValue={() => {}}
      v-slots={{
        leading: () => <span>Low</span>,
        trailing: () => <span>High</span>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        SliderField {
            value: 42.0,
            aria_label: Some("Output volume".to_string()),
            trailing: Some(rsx! { span { "42%" } }),
        }
        SliderField {
            value: 3.0,
            min: 0.0,
            max: 5.0,
            step: 1.0,
            show_ticks: true,
            size: SliderSize::Sm,
            aria_label: Some("Quality steps".to_string()),
            format_value: Some(Callback::new(|value: f64| format!("Level {value}"))),
            leading: Some(rsx! { span { "Low" } }),
            trailing: Some(rsx! { span { "High" } }),
        }
    }
}
```

La carte Rust est une image fixe : le curseur repose à `42%` et à `3/5`, les graduations sont dessinées, et aucun gestionnaire ne s'exécute. Dans la seconde ligne, la boîte de queue tient du texte statique — la version vivante ci-dessus garde une `ref` et en écrit la lecture.

## Valeurs, pas et l'état désactivé

`min` / `max` bornent l'intervalle (0 et 100 par défaut) et `step` est la grille d'alignement : les valeurs émises valent `min + n * step`, un pas non positif retombe à `1`, et une valeur hors intervalle est bornée avant d'être dessinée. Le champ lui-même ne fait aucune arithmétique de valeur — il transmet chaque prop au curseur et réémet ce qui revient inchangé — donc un `modelValue` hors grille est dessiné sur le cran le plus proche plutôt que là où il a été donné.

`disabled` atteint le groupe et le rail interne. Un champ désactivé est atténué, le rail quitte l'ordre de tabulation, et les slots restent visibles (une lecture à côté d'une valeur verrouillée est habituellement tout l'intérêt) — posez `disabled` vous-même sur les contrôles que vous placez dans les slots.

```hikari tsx
import { HkSliderField } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkSliderField
      ariaLabel="Opacity"
      modelValue={80}
      min={0}
      max={100}
      step={10}
      showTicks
      formatValue={(value: number) => `${value} %`}
      onUpdate:modelValue={() => {}}
    />
    <HkSliderField
      ariaLabel="Expiry (days)"
      modelValue={30}
      min={1}
      max={365}
      disabled
      onUpdate:modelValue={() => {}}
      v-slots={{ trailing: () => <span>Locked by policy</span> }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        SliderField {
            value: 80.0,
            min: 0.0,
            max: 100.0,
            step: 10.0,
            show_ticks: true,
            aria_label: Some("Opacity".to_string()),
            format_value: Some(Callback::new(|value: f64| format!("{value} %"))),
        }
        SliderField {
            value: 30.0,
            min: 1.0,
            max: 365.0,
            disabled: true,
            aria_label: Some("Expiry (days)".to_string()),
            trailing: Some(rsx! { span { "Locked by policy" } }),
        }
    }
}
```

## Interaction

La ligne est contrôlée en Vue : `update:modelValue` vient du curseur interne inchangé, donc l'hôte fait toute l'écriture. La carte ci-dessous apparie une lecture de queue avec la valeur qu'elle lit — presser, glisser ou flécher sur le rail déplace les deux.

```hikari tsx
import { HkSliderField } from "@celestia-island/hikari";
import { ref } from "vue";

const zoom = ref(50);

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "420px" }}>
    <HkSliderField
      ariaLabel="Zoom"
      modelValue={zoom.value}
      min={50}
      max={200}
      step={10}
      showTicks
      formatValue={(value: number) => `${value} %`}
      onUpdate:modelValue={(value: number) => { zoom.value = value; }}
      v-slots={{ leading: () => <span>1×</span>, trailing: () => <span>{zoom.value} %</span> }}
    />
  </div>
);
```

Le côté Rust de la même boucle est `on_input` : il se déclenche en continu pendant le glisser, exactement comme Vue, et une image fixe ne l'exécute jamais. Un hôte Rust garde `value` dans son propre état et y réécrit le nombre rapporté.

## Accessibilité

- La ligne est un `role="group"` et tient son nom d'`ariaLabel`. `[D]` Le miroir garde la double émission de Vue : le nom atterrit sur le groupe et est transmis au rail, si bien que le curseur lui-même est annoncé comme « Output volume, slider » dans un groupe du même nom. Vue fait exactement la même chose, donc c'est un nom entendu deux fois plutôt qu'un nom perdu.
- Le rail est le contrôle focalisable (`role="slider"`, `tabindex="0"`) avec `aria-valuemin` / `aria-valuemax` / `aria-valuenow` depuis les props transmis — une étape de tabulation, et les flèches / Page précédente / Page suivante / Début / Fin fonctionnent comme documenté sur [HkSlider](./slider.md).
- `formatValue` est la façon de donner du sens à la valeur pour un lecteur d'écran : il devient `aria-valuetext`, donc `"Level 3"` ou `"80 %"` remplacent un nombre nu.
- `disabled` pose `aria-disabled="true"` et sort le rail de l'ordre de tabulation (`tabindex="-1"`) ; le groupe garde son nom pour que la ligne annonce encore ce qu'elle est.
- Le contenu que vous placez dans les slots est votre propre balisage — un simple `<span>42%</span>` se lit une fois, juste après le curseur, et un input dans un slot a besoin de son propre libellé.

## Composants associés

- [HkSlider](./slider.md) — le rail non encadré que ce champ enveloppe, avec le contrat complet de clavier et de pas.
- [HkNumberInput](./number-input.md) — un champ numérique avec une colonne de pas à pas, pour une valeur saisie plutôt que glissée.
- [HkFormField](./form-field.md) — l'enveloppe de légende et de message autour d'un seul contrôle.
- [HkFilePickerField](./file-picker-field.md) — un autre champ qui apparie un contrôle et une action de queue.
- [HkImagePreview](./image-preview.md) — l'autre tuile à état de la famille des champs : le contenu du slot peut être un aperçu.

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
| `ariaLabel` | `String` | `undefined` | — |
| `formatValue` | `Function as PropType<(value: number) => string>` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `number` |

### Rust

**Propriétés** — `SliderField`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | Controlled value (Vue: `modelValue`, required there; `0.0` here so the props stay `Default`-constructible). |
| `min` | `f64` | `0.0` | — |
| `max` | `f64` | `100.0` | — |
| `step` | `f64` | `1.0` | Snap step — every emitted value lands on the `min + n * step` grid. |
| `disabled` | `bool` | `false` | — |
| `show_ticks` | `bool` | `false` | Render one tick dot per stop (Vue: `showTicks`). |
| `size` | `SliderSize` | `SliderSize::Md` | Slider size step, passed straight to the inner slider (Vue: <code>"sm" &#124; "md"</code>, default `md`). |
| `aria_label` | `Option<String>` | `None` | `role="group"` / slider accessible name (Vue: `ariaLabel`); the mirror keeps Vue's double emission (group + slider). |
| `format_value` | `Option<Callback<f64, String>>` | `None` | `aria-valuetext` formatter, forwarded to the slider (Vue: `formatValue`). |
| `leading` | `Option<Element>` | `None` | Vue: the `#leading` slot. |
| `trailing` | `Option<Element>` | `None` | Vue: the `#trailing` slot. |
| `on_input` | `Option<EventHandler<f64>>` | `None` | Vue: `update:modelValue`, forwarded from the inner slider. |
| `class` | `String` | `""` | Host class appended last (Vue attribute fallthrough). |
| `style` | `String` | `""` | Host style attribute (Vue attribute fallthrough). |

<!-- api:end -->
- [HkFileField](./file-field.md) — une page sœur de la famille des champs à la même surface à deux faces.
- [HkFileBrowserDialog](./file-browser-dialog.md) — une page sœur de la famille des champs à la même surface à deux faces.
