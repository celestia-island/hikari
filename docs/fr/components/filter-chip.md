---
title: Puce de filtre
icon: funnel-plus
component:
  layer: layer2
  group: tables-lists
  order: 150
  vue: HkFilterChip
  rust: FilterChip
---

# FilterChip Puce de filtre

`HkFilterChip` est le membre facette de la famille de filtres : un déclencheur en forme de puce qui ouvre un popover (une feuille basse sur mobile) tenant un groupe de pastilles multisélection — les alternatives d'une catégorie, toutes au même endroit. Le texte propre à la puce mire la sélection, pour que la page puisse lire son état de filtre sans rien ouvrir.

- Recourez-y quand une page filtre par une poignée de facettes **énumérées** côte à côte — fournisseur, palier, région — où chacune est un ensemble de valeurs connues et où les choix dans un ensemble se combinent en OU. Pour des conditions libres, utilisez [FilterTrigger](./filter-trigger.md) et [FilterPanel](./filter-panel.md) ; pour une rangée toujours visible, [FilterBar](./filter-bar.md).
- La puce n'est pas un `toggle` : `toggle(value)` rapporte **une** option basculée et `all()` rapporte la pastille « tout » ; c'est **l'hôte** qui décide si « tout » veut dire vider ou tout sélectionner. Les valeurs sélectionnées ne changent jamais ici — `selected` est la seule source de vérité.
- Le groupe de pastilles lui-même est [PillToggleGroup](./pill-toggle-group.md) ; ce composant ajoute le déclencheur, le miroir de libellé et le popup.

## Importation

```tsx
import { HkFilterChip } from "@celestia-island/hikari";
import type { HkPillToggleGroupOption } from "@celestia-island/hikari/components/HkPillToggleGroup";
```

```rust
use hikari_components::*;          // FilterChip, FilterChipOption
use hikari_components::prelude::*; // FilterChipProps, rsx!, VNode, EventHandler
```

`HkPillToggleGroupOption` n'est **pas** un export du barillet racine — l'importation nommée depuis la racine du paquet échoue (`TS2305: Module '"@celestia-island/hikari"' has no exported member 'HkPillToggleGroupOption'`), et l'importation par sous-chemin ci-dessus est la graphie qui se résout. La forme Rust est `FilterChip(FilterChipProps { … })` ; son type d'option est `FilterChipOption` (`value`, `label`, `icon`, `trailing`). Dans `rsx!`, `options`, `selected`, `hint`, les trois coutures de glyphe et les gestionnaires peuvent être omis ; `label` et `all_label` sont obligatoires.

## Le miroir de libellé et la pastille « tout »

Le texte de la puce est l'`allLabel` quand rien n'est choisi, sinon les libellés choisis **dans l'ordre canonique des options** (pas l'ordre dans lequel on les a cliqués), joints par des virgules et plafonnés à trois avec une queue ` +N` — une facette à douze choix ne doit pas élargir la bande. `chipText` supplante entièrement le miroir pour les hôtes dont la puce dit autre chose (un corridor d'intervalle lit « VI – ★ ») ; le nom accessible suit la même règle : `label` seul sans choix, `label: chipText` dès qu'une sélection ou une surcharge s'engage, pour que l'état visible ne soit jamais masqué par un simple nom de catégorie. `icon` transforme le déclencheur en bouton **ancre d'icône** : la puce repliée dessine ce glyphe — un vnode déjà construit (`h('svg', …)`)— au lieu de son texte, sur un bouton fantôme de barre d'outils (le cran d'icône de 28px de la famille), et l'état choisi chevauche la propre face `--on` de la variante. `label` reste le nom accessible, si bien que le bouton ne se lit jamais comme un glyphe sans nom, et le miroir de sélection atteint toujours ce nom même si l'œil ne le voit plus.

La pastille « tout » de tête porte la teinte active précisément quand rien n'est choisi — « tout » est un état, pas une action. La presser émet `all()` et ne change rien par elle-même.

```hikari tsx
import { HkFilterChip } from "@celestia-island/hikari";
import type { HkPillToggleGroupOption } from "@celestia-island/hikari/components/HkPillToggleGroup";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const options: HkPillToggleGroupOption[] = [
  { value: "deepseek", label: "DeepSeek" },
  { value: "openai", label: "OpenAI" },
  { value: "anthropic", label: "Anthropic" },
  { value: "google", label: "Google" },
];
const open = ref(false);
const selected = ref(new Set(["deepseek", "openai", "anthropic", "google"]));

function toggle(value: string) {
  const next = new Set(selected.value);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  selected.value = next;
}

export default () => (
  <div style={frame}>
    <HkFilterChip
      label="Provider"
      allLabel="All providers"
      options={options}
      selected={selected.value}
      open={open.value}
      onUpdate:open={(value: boolean) => { open.value = value; }}
      onToggle={(value: string) => { toggle(value); }}
      onAll={() => { selected.value = new Set(); }}
    />
    <p>{`Selected: ${selected.value.size}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:420px",
        FilterChip {
            label: "Provider".to_string(),
            all_label: "All providers".to_string(),
            options: vec![
                FilterChipOption {
                    value: "deepseek".to_string(),
                    label: "DeepSeek".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "openai".to_string(),
                    label: "OpenAI".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "anthropic".to_string(),
                    label: "Anthropic".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "google".to_string(),
                    label: "Google".to_string(),
                    ..Default::default()
                },
            ],
            selected: vec![
                "deepseek".to_string(),
                "openai".to_string(),
                "anthropic".to_string(),
                "google".to_string(),
            ],
        }
    }
}
```

Les quatre sont choisis, donc les deux cartes lisent **DeepSeek, OpenAI, Anthropic +1** et la puce porte sa face active. Pressez la puce dans la carte TSX pour ouvrir le groupe de pastilles ; la carte Rust est une capture fermée — aucun popover ne s'ouvre là-bas.

## Le popup, les indications et les coutures de l'hôte

Dans le popup, chaque pastille est un bouton sans `role` avec `aria-pressed` (le groupe est un `role="group"` nommé par `label`), et chaque pastille peut porter un glyphe de tête (`icon`) et un glyphe de queue (`trailing` par option, `allTrailing` pour la pastille « tout »). `hint` ajoute une ligne sous le groupe — la sémantique de la facette (« multi-select », « clears the others ») est l'histoire de l'hôte à raconter, pas celle du composant. `chipText` supplante le miroir comme décrit.

Les coutures d'hôte existent pour les préoccupations au niveau de la bande qui ne sont pas le travail de ce composant : les flèches de tri / de sens (`renderChipTrailing` sur le déclencheur, `renderPillTrailing(value)` sur chaque pastille), le retrait du contenu du popup (`padding`, `lg` par défaut parce que le popup tient du contenu, pas des voix de menu), et la fermeture extérieure (`closeOnBackdrop`) pour les barres qui possèdent leur propre fermeture.

```hikari tsx
import { HkFilterChip } from "@celestia-island/hikari";
import type { HkPillToggleGroupOption } from "@celestia-island/hikari/components/HkPillToggleGroup";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const options: HkPillToggleGroupOption[] = [
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "quarter", label: "This quarter" },
];
const open = ref(true);
const selected = ref(new Set(["month"]));

export default () => (
  <div style={frame}>
    <HkFilterChip
      label="Range"
      allLabel="All time"
      options={options}
      selected={selected.value}
      open={open.value}
      hint="Out-of-range requests stay visible."
      chipText="This month"
      onUpdate:open={(value: boolean) => { open.value = value; }}
      onToggle={(value: string) => { selected.value = new Set(value === "" ? [] : [value]); }}
      onAll={() => { selected.value = new Set(); }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        FilterChip {
            label: "Range".to_string(),
            all_label: "All time".to_string(),
            options: vec![
                FilterChipOption {
                    value: "week".to_string(),
                    label: "This week".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "month".to_string(),
                    label: "This month".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "quarter".to_string(),
                    label: "This quarter".to_string(),
                    ..Default::default()
                },
            ],
            selected: vec!["month".to_string()],
            chip_text: Some("This month".to_string()),
            hint: Some("Out-of-range requests stay visible.".to_string()),
            open: true,
        }
    }
}
```

Ici le texte de la puce est la surcharge explicite `This month`, et la ligne d'indication repose sous les pastilles. Les deux cartes montrent ce cadre **ouvert** — la carte TSX parce que sa ref `open` démarre à vrai, la carte Rust parce que `open: true` est le seul moyen qu'une capture l'ouvre. Fermez la puce TSX pour voir le déclencheur replié avec le même texte surchargé.

## Facettes à sélection unique, les manques Rust et la teinte

Une facette qui doit se comporter en sélection **unique** est une règle de l'hôte, pas du composant : lisez `onToggle`, puis reconstruisez `selected` avec cette seule valeur (comme le fait l'exemple ci-dessus). Le groupe de pastilles est multisélection par construction.

> **Manques Rust.** Le miroir en a quatre — des props et des coutures propres à Vue, pas des oublis de ce côté : `selected` est un `Vec<String>` plutôt qu'un `Set` (l'appartenance est tout ce dont le contrat a besoin, et un Vec garde le prop comparable) ; `icon` est un slot `Element` plutôt qu'un composant ou un nom que le groupe résout ; il n'y a pas non plus de **mode ancre d'icône** — le déclencheur dessine toujours du texte, et ici `icon` nomme le glyphe de tête d'une pastille (`FilterChipOption::icon`) ; et il n'y a **aucun canal de teinte** — le `options[].tone` / `data-tone` de Vue (la teinte de teinte par voie) n'a pas de pendant, donc le miroir n'émet que `data-active`. Les règles de teinte de la feuille vendue sont inertes dans la forme Rust plutôt que fausses.

Il n'y a pas non plus de branche feuille basse mobile en Rust : `sheetOnMobile` est une présentation que Vue tient de son moteur de popover, et le miroir garde la couche ancrée pendant que l'hôte décide du facteur de forme.

```hikari tsx
import { HkFilterChip } from "@celestia-island/hikari";
import type { HkPillToggleGroupOption } from "@celestia-island/hikari/components/HkPillToggleGroup";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const options: HkPillToggleGroupOption[] = [
  { value: "free", label: "Free" },
  { value: "pro", label: "Pro" },
];
const open = ref(false);
const selected = ref(new Set<string>());

export default () => (
  <div style={frame}>
    <HkFilterChip
      label="Tier"
      allLabel="All tiers"
      options={options}
      selected={selected.value}
      open={open.value}
      padding="sm"
      onUpdate:open={(value: boolean) => { open.value = value; }}
      onToggle={(value: string) => { selected.value = new Set([value]); }}
      onAll={() => { selected.value = new Set(); }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        FilterChip {
            label: "Tier".to_string(),
            all_label: "All tiers".to_string(),
            options: vec![
                FilterChipOption {
                    value: "free".to_string(),
                    label: "Free".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "pro".to_string(),
                    label: "Pro".to_string(),
                    ..Default::default()
                },
            ],
            selected: Vec::new(),
        }
    }
}
```

Rien n'est choisi : la puce lit « All tiers » dans sa face de repos et la pastille « tout » serait la teintée dedans. La carte Rust ne porte aucun `padding` — le retrait est une affaire de popover Vue ; le corps du miroir est la boîte propre de la feuille.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `allLabel` | `String` | — | ✓ |
| `options` | `Array as PropType<HkPillToggleGroupOption[]>` | `() => []` | — |
| `selected` | `Object as PropType<Set<string>>` | `() => new Set<string>()` | — |
| `open` | `Boolean` | `false` | — |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom-start"` | — |
| `hint` | `String` | `undefined` | — |
| `chipText` | `String` | `undefined` | — |
| `padding` | `String as PropType<HkPad>` | `"lg"` | — |
| `closeOnBackdrop` | `Boolean` | `true` | — |
| `renderChipTrailing` | <code>Function as PropType&lt;() =&gt; VNode &#124; undefined&gt;</code> | `undefined` | — |
| `renderPillTrailing` | <code>Function as PropType&lt;(value: string &#124; null) =&gt; VNode &#124; undefined&gt;</code> | `undefined` | — |
| `icon` | <code>[Object, Function] as PropType&lt;VNode &#124; object&gt;</code> | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:open` | `boolean` |
| `toggle` | `string` |
| `all` | — |

### Rust

**Propriétés** — `FilterChip`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `label` | `String` | `""` | Popup title + the trigger's accessible name (the category). |
| `all_label` | `String` | `""` | Chip text with nothing picked, and the all-pill's label. |
| `options` | `Vec<FilterChipOption>` | `[]` | Facet values in canonical display order (also the chip-label order). |
| `selected` | `Vec<String>` | `[]` | The picked values — single source of truth, never mutated here. |
| `open` | `bool` | `false` | Popup visibility (Vue: the `open` prop + `update:open` emit). |
| `placement` | `PopoverPlacement` | `PopoverPlacement::BottomStart` | Layer placement against the anchor (Vue default `"bottom-start"`). |
| `hint` | `Option<String>` | `None` | Bottom hint line below the pill group. |
| `chip_text` | `Option<String>` | `None` | Chip-label override (Vue: `chipText`) — for hosts whose chip text is not the picked-label list (a range corridor). |
| `trailing` | `Option<Element>` | `None` | Trigger-suffix glyph (Vue: `renderChipTrailing()`) — the seat for the host's direction arrow; rendered UNWRAPPED after the text span, carrying its own classes. |
| `all_trailing` | `Option<Element>` | `None` | All-pill suffix glyph (Vue: `renderPillTrailing(null)`). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:open`). |
| `on_toggle` | `Option<EventHandler<String>>` | `None` | Fires with the toggled option value (Vue: `toggle`). |
| `on_all` | `Option<EventHandler<()>>` | `None` | Fires when the all-pill is activated (Vue: `all`). |

<!-- api:end -->

## Accessibilité

- Le déclencheur est un vrai bouton avec `aria-haspopup="dialog"` et un `aria-expanded` vivant ; son nom accessible (`label` seul, ou `label: chipText`) contient toujours le texte que l'œil voit dès qu'une sélection s'engage, si bien que l'état n'est pas masqué par le nom de catégorie. `title` porte la catégorie nue, ce qui est l'infobulle dont une longue puce a besoin.
- Le déclencheur ne rend **aucun caret** : la divulgation est annoncée par `aria-expanded`, et c'est pourquoi cet attribut n'est pas de la décoration facultative. Ne stylez pas la puce de façon que l'état de divulgation ne soit que visuel.
- Le groupe de pastilles est un `role="group"` nommé par `label`. Chaque pastille est un bouton bascule avec `aria-pressed` ; la pastille « tout » fait partie du même groupe, si bien que son état pressé (« tout est montré ») est énoncé dans le même vocabulaire que les choix.
- La ligne d'indication est du texte ordinaire sous le groupe — aucun rôle. Si la sémantique de la facette (multi-sélection, efface les autres) porte du sens, dites-la dans un `hint` ou dans le contexte du groupe pour qu'un utilisateur de lecteur d'écran l'entende.
- La couche Rust n'a aucune gestion du focus et aucune fermeture au clic extérieur : c'est l'hôte qui l'ouvre (en écrivant `open`), focalise la première pastille, la ferme sur Échap ou un clic extérieur, et rend le focus à la puce.

## Composants associés

- [PillToggleGroup](./pill-toggle-group.md) — le multisélection que ce popup enveloppe.
- [FilterBar](./filter-bar.md) — la bande dans laquelle ces puces reposent.
- [FilterTrigger](./filter-trigger.md) — l'alternative à conditions structurées, pour les filtres qui ne sont pas un jeu d'options connu.
- [FilterPanel](./filter-panel.md) — les lignes de condition derrière le déclencheur, quand une facette ne suffit pas.
- [SearchTrigger](./search-trigger.md) — l'affordance de mot-clé qui partage l'en-tête avec ces puces.
