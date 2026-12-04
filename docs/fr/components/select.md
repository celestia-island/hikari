---
title: Select Sélecteur
icon: square-chevron-down
component:
  layer: layer1
  group: choice-controls
  order: 50
  vue: HkSelect
  rust: Select
---

# Select Sélecteur

`HkSelect` est le champ de choix déroulant : une légende, un bouton déclencheur qui montre le libellé de l'option choisie (ou le substitut tant que rien n'est choisi) et un chevron, et — une fois ouvert — la liste d'options. Sur un bureau, la liste est un panneau ancré ; sous 768 px, elle devient une feuille basse. Recourez-y quand une valeur sort d'une liste fixe et ordonnée et que l'ensemble complet est trop long à montrer d'un coup.

- Une poignée d'options qui tiennent toutes sur la page valent mieux comme un contrôle chacune : [HkRadio](./radio.md) pour un choix, [HkCheckbox](./checkbox.md) pour plusieurs.
- Une décision activé / désactivé est un [HkSwitch](./switch.md), et une valeur sur une piste continue est un [HkSlider](./slider.md) — les deux disent leur état sans ouvrir de surface.
- Un champ de filtre qui restreint une liste à mesure qu'on tape est un [HkSearchInput](./search-input.md).

## Importation

```tsx
import { HkSelect } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Select, SelectOption, SelectPanelPlacement
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon, EventHandler
```

La forme Rust est une fonction ordinaire, `Select(SelectProps { … })`. Chaque prop peut être omise dans `rsx!`, et une prop omise prend sa valeur par défaut. La forme Vue est contrôlée (`modelValue` + `update:modelValue`) ; la forme Rust est une image fixe, donc ses exemples passent la valeur que le champ tient. Les deux formes gardent l'état de divulgation — et, en Rust, la ligne surlignée — hors du composant ; voir [Ouverture et surlignage](#opening-and-highlighting).

## Options et états

`options` est la liste : chaque entrée porte une `value` (ce qui est émis), un `label` (ce que lisent la ligne et le déclencheur) et un `disabled` facultatif. Le déclencheur montre le libellé de l'option correspondant à `modelValue` ; quand rien ne correspond, la valeur brute est montrée, et tant que `modelValue` est vide, c'est le `placeholder` qui tient la place. `label` dessine la légende, `required` ajoute le marqueur `*`, `error` met le déclencheur en rouge et imprime une ligne dessous, et `disabled` grise tout le champ et le retire de l'ordre de tabulation.

Le panneau n'est pas dans la capture : une capture d'écran de cette page montre chaque étage ci-dessous avec son déclencheur seul, fermé. Le premier étage de la section suivante montre le panneau ouvert à la place — une image fixe ne peut pas presser un bouton, donc cet exemple presse lui-même le déclencheur une fois le champ monté.

```hikari tsx
import { HkSelect } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };
const options = [
  { value: "ts", label: "TypeScript" },
  { value: "rust", label: "Rust" },
  { value: "go", label: "Go", disabled: true },
];

export default () => (
  <div style={column}>
    <HkSelect label="Language" required options={options} modelValue="rust" />
    <HkSelect label="Language" options={options} placeholder="Pick a language" />
    <HkSelect
      label="Language"
      options={options}
      modelValue="go"
      error="This language is not enabled for the project."
    />
    <HkSelect label="Language" options={options} modelValue="rust" disabled />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:320px",
        Select {
            label: Some("Language".to_string()),
            required: true,
            model_value: "rust".to_string(),
            options: vec![
                SelectOption {
                    value: "ts".to_string(),
                    label: "TypeScript".to_string(),
                    ..Default::default()
                },
                SelectOption {
                    value: "rust".to_string(),
                    label: "Rust".to_string(),
                    ..Default::default()
                },
                SelectOption {
                    value: "go".to_string(),
                    label: "Go".to_string(),
                    disabled: true,
                },
            ],
        }
        Select {
            label: Some("Language".to_string()),
            placeholder: "Pick a language".to_string(),
            options: vec![SelectOption {
                value: "ts".to_string(),
                label: "TypeScript".to_string(),
                ..Default::default()
            }],
        }
        Select {
            label: Some("Language".to_string()),
            model_value: "go".to_string(),
            error: Some("This language is not enabled for the project.".to_string()),
            options: vec![SelectOption {
                value: "go".to_string(),
                label: "Go".to_string(),
                disabled: true,
            }],
        }
        Select {
            label: Some("Language".to_string()),
            model_value: "rust".to_string(),
            disabled: true,
            options: vec![SelectOption {
                value: "rust".to_string(),
                label: "Rust".to_string(),
                ..Default::default()
            }],
        }
    }
}
```

## La surface ouverte

Presser le déclencheur bascule la surface. Sur un bureau, c'est un panneau ancré au déclencheur, `placement` décidant du côté et de l'alignement — `bottom-start` (le défaut), `bottom-center`, `bottom-end`, `top-start`, `top-center`, `top-end` — et il grandit vers le haut pour les valeurs `top-*`, ce dont a besoin un champ épinglé au bas de la fenêtre. Sous 768 px, la même liste s'amarre en feuille basse avec une poignée, un titre et un ✕, quoi que dise `placement`. `panelTitle` nomme la surface ouverte sans dessiner de légende sur le champ lui-même, pour qu'un champ libellé par une ligne titrée autour de lui enregistre quand même la surface avec un nom.

L'exemple Vue presse son propre déclencheur après le montage, ce qui est le seul moyen qu'une image fixe montre le panneau ouvert : le panneau est ancré au champ, liste les mêmes options avec la courante marquée, et chaque ligne est un `div` ordinaire — presser le déclencheur sur la page vivante bascule la surface.

```hikari tsx
import { defineComponent, type VNode } from "vue";
import { HkSelect } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };
const options = [
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
  { value: "archived", label: "Archived" },
];

export default defineComponent({
  setup() {
    // HkSelect keeps its disclosure state in a local ref and takes no `open`
    // prop, so a snapshot of the opened panel is taken by pressing the
    // trigger once, after the field mounts.
    const openOnMount = (vnode: VNode) => {
      const root = vnode.el as HTMLElement | null;
      const trigger = root?.querySelector(".hk-select-trigger");
      (trigger as HTMLButtonElement | null)?.click();
    };

    return () => (
      <div style={column}>
        <HkSelect
          label="Status"
          options={options}
          modelValue="paused"
          placement="bottom-start"
          onVnodeMounted={openOnMount}
        />
        <HkSelect
          label="Sort by"
          options={options}
          placeholder="Not sorted"
          panelTitle="Sort the result by"
          placement="top-start"
        />
      </div>
    );
  },
});
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:320px",
        Select {
            label: Some("Status".to_string()),
            model_value: "paused".to_string(),
            open: true,
            highlighted_index: 1,
            placement: SelectPanelPlacement::BottomStart,
            anchor: Some(PopoverAnchorRect {
                x: 16.0,
                y: 40.0,
                width: 288.0,
                height: 40.0,
            }),
            options: vec![
                SelectOption {
                    value: "active".to_string(),
                    label: "Active".to_string(),
                    ..Default::default()
                },
                SelectOption {
                    value: "paused".to_string(),
                    label: "Paused".to_string(),
                    ..Default::default()
                },
                SelectOption {
                    value: "archived".to_string(),
                    label: "Archived".to_string(),
                    ..Default::default()
                },
            ],
        }
        Select {
            label: Some("Sort by".to_string()),
            placeholder: "Not sorted".to_string(),
            panel_title: Some("Sort the result by".to_string()),
            placement: SelectPanelPlacement::TopStart,
            options: vec![SelectOption {
                value: "active".to_string(),
                label: "Active".to_string(),
                ..Default::default()
            }],
        }
    }
}
```

## Ouverture et surlignage

La divulgation est interne à Vue : le composant possède `isOpen`, et presser le déclencheur le bascule. Le miroir Rust n'a aucun état par instance à tenir, donc là le même drapeau est un couple de props — `open` + `on_open_change`, qui rapporte l'état demandé pour une pression de déclencheur, une validation de ligne, Échap ou un clic hors du champ, et c'est l'hôte qui le réécrit. Un appelant Vue lit la valeur choisie dans `update:modelValue` ; il n'a pas besoin de lier `open`.

Le surlignage est un second couple, et c'est la vraie différence entre les deux formes. Vue garde `highlightedIndex` dans une ref locale, l'amorce avec la sélection courante à l'ouverture du panneau, et le déplace aux flèches et au pointeur. Le miroir Rust n'a aucun état par instance à tenir, donc l'index est `highlighted_index` + `on_highlight_change` : c'est l'hôte qui le stocke et le renvoie, et les lignes dessinent leur `data-highlighted` depuis ce que l'hôte a enregistré en dernier. Sur un panneau de bureau, les lignes rapportent aussi un survol de pointeur par le même canal.

```hikari tsx
import { defineComponent, ref, watch, type VNode } from "vue";
import { HkSelect } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "320px" };
const options = [
  { value: "draft", label: "Draft" },
  { value: "review", label: "In review" },
  { value: "live", label: "Live" },
];

export default defineComponent({
  setup() {
    const stage = ref("live");
    const picked = ref<string[]>([]);
    watch(stage, (value) => picked.value.push(value));

    // The same one-press mount hook: the panel has to be open for the
    // controlled `update:modelValue` to be observable in a still.
    const openOnce = (vnode: VNode) => {
      const root = vnode.el as HTMLElement | null;
      const trigger = root?.querySelector(".hk-select-trigger");
      (trigger as HTMLButtonElement | null)?.click();
    };

    return () => (
      <div style={column}>
        <HkSelect
          label="Stage"
          options={options}
          modelValue={stage.value}
          onUpdate:modelValue={(value: string) => {
            stage.value = value;
          }}
          onVnodeMounted={openOnce}
        />
        <p>Picked so far: {picked.value.length === 0 ? "none" : picked.value.join(" → ")}</p>
      </div>
    );
  },
});
```

```hikari rust
// The three controlled values the field reports back: the open flag, the
// highlighted row and the chosen value. Each callback owns its own handle,
// so every one is cloned before it moves into the closure.
let stage_open = use_signal(|| false);
let stage_highlight = use_signal(|| 1_i32);
let stage_value = use_signal(|| "live".to_string());
let open_sink = stage_open.clone();
let open_close_sink = stage_open.clone();
let highlight_sink = stage_highlight.clone();
let value_sink = stage_value.clone();
rsx! {
    Select {
        label: Some("Stage".to_string()),
        model_value: stage_value.read(),
        open: stage_open.read(),
        highlighted_index: stage_highlight.read(),
        on_open_change: Some(event_handler(move |open: bool| open_sink.set(open))),
        on_highlight_change: Some(event_handler(move |index: i32| highlight_sink.set(index))),
        on_value_change: Some(event_handler(move |value: String| {
            value_sink.set(value);
            open_close_sink.set(false);
        })),
        options: vec![
            SelectOption {
                value: "draft".to_string(),
                label: "Draft".to_string(),
                ..Default::default()
            },
            SelectOption {
                value: "review".to_string(),
                label: "In review".to_string(),
                ..Default::default()
            },
            SelectOption {
                value: "live".to_string(),
                label: "Live".to_string(),
                ..Default::default()
            },
        ],
    }
}
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `panelTitle` | `String` | `undefined` | — |
| `placeholder` | `String` | `""` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `required` | `Boolean` | `false` | — |
| `options` | `Array as PropType<HkSelectOption[]>` | `() => [] as HkSelectOption[]` | — |
| `placement` | `String as PropType<SelectPanelPlacement>` | `"bottom-start"` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**Propriétés** — `Select`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | Vue: `modelValue`, default `""`. |
| `label` | `Option<String>` | `None` | Visible caption above the trigger (Vue: `label`). |
| `panel_title` | `Option<String>` | `None` | Title for the OPENED surface only (mobile sheet heading, popout a11y name). |
| `placeholder` | `String` | `""` | Shown while the model is empty (Vue default `""`). |
| `error` | `Option<String>` | `None` | Error ink + message line (`data-error` on the trigger). |
| `disabled` | `bool` | `false` | — |
| `required` | `bool` | `false` | Appends the `*` marker to the caption (Vue: `required`). |
| `options` | `Vec<SelectOption>` | `[]` | The option model. |
| `placement` | `SelectPanelPlacement` | `SelectPanelPlacement::BottomStart` | Desktop-popout placement (Vue default `"bottom-start"`). |
| `open` | `bool` | `false` | Panel visibility (Vue: the local `isOpen`). |
| `highlighted_index` | `i32` | `-1` | Keyboard/pointer highlight index; `-1` means "none" (Vue: the local `highlightedIndex`). |
| `sheet_on_mobile` | `bool` | `true` | Dock as a bottom sheet below 768px (Vue panel default: `true`). |
| `offset` | `f64` | `4.0` | Gap between the trigger and the popout, in px (Vue panel default 4). |
| `match_anchor_width` | `bool` | `true` | Tie the popout's minimum width to the trigger (Vue panel default true). |
| `anchor` | `Option<SelectAnchorRect>` | `None` | The trigger rect to anchor against. |
| `max_height` | `Option<String>` | `None` | Cap for the DESKTOP POPOUT, as any CSS length (Vue panel `maxHeight`, published through `--hk-select-panel-max-height` on the popout only). |
| `class` | `String` | `""` | — |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:open`). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Fires with the chosen option value (Vue: `update:modelValue`). |
| `on_highlight_change` | `Option<EventHandler<i32>>` | `None` | Fires with the desired highlight index (the Rust-side stand-in for Vue's local `highlightedIndex` writes). |
| `native` | `bool` | `false` | Render a native `<select>` instead of the mirrored trigger and popout: the platform's own menu, keyboard and mobile picker, one `<option>` per option, and none of the sheet's classes — `class` and `attrs` land on the element. |
| `attrs` | `Vec<(String, String)>` | `[]` | Attributes set on the native `<select>` by name — `name`, `title`, `data-*`, `aria-*`, test hooks. |

<!-- api:end -->

## Accessibilité

- Le déclencheur est un vrai `<button type="button">` : Entrée et Espace ouvrent le champ, les flèches déplacent le surlignage et Entrée valide la ligne surlignée — une ligne désactivée refuse silencieusement la validation.
- Échap ferme le panneau ouvert et arrête la propagation, pour qu'une pression ne ferme jamais à la fois le menu déroulant et le dialogue dans lequel il repose. Un champ fermé laisse passer Échap à son hôte.
- `required` est dessiné comme marqueur `*` sur la légende, pas comme attribut `aria-required` ; passez aussi l'exigence dans le texte environnant si les technologies d'assistance doivent l'entendre.
- La légende est un `<label>` ordinaire sans `for` dans l'une ou l'autre forme, et le déclencheur ne porte aucun `aria-labelledby`. Gardez le nom du champ court et répétez-le dans le titre de la surface (`panelTitle`) quand la légende propre au champ vit dans un en-tête de ligne.
- La surface ouverte porte un `aria-label` pris de `panelTitle` (ou de `label`) ; la feuille mobile est un `role="dialog"` avec `aria-modal`, si bien qu'un lecteur d'écran annonce la liste, pas l'état du déclencheur.
- Une ligne n'est pas un contrôle natif : lisez son état par les libellés que vous passez, pas par des affordances de sélection.

## Composants associés

- [HkRadio](./radio.md) — un choix dans une courte liste, toutes les options visibles.
- [HkCheckbox](./checkbox.md) — plusieurs choix qui n'ont pas besoin d'une surface.
- [HkSwitch](./switch.md) — un état activé / désactivé qui ne prend pas de place.
- [HkSlider](./slider.md) — une valeur le long d'une piste continue.
- [HkSearchInput](./search-input.md) — un champ qui filtre une liste à mesure qu'on tape.
- [HkFormField](./form-field.md) — l'enveloppe partagée pour une légende, un contrôle et sa ligne de message.
