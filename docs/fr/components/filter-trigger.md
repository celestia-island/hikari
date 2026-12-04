---
title: FilterTrigger Déclencheur de filtre
icon: funnel
component:
  layer: layer2
  group: tables-lists
  order: 130
  vue: HkFilterTrigger
  rust: FilterTrigger
---

# FilterTrigger Déclencheur de filtre

`HkFilterTrigger` est l'affordance de filtre d'en-tête : un bouton à icône ghost sur l'échelle d'actions d'habillage (ghost/32 sur écrans larges, ghost/28 en étroit) qui ancre un [FilterPanel](./filter-panel.md) dans un popover sur le bureau et dans une feuille basse sur mobile, et qui porte un point vert au coin bas droit tant qu'une condition porte une valeur. C'est le frère replié de [FilterBar](./filter-bar.md) : même panneau, même état, mais la page ne montre qu'un bouton marqué jusqu'à ce que quelqu'un le demande.

- Recourez-y quand les filtres ne devraient pas occuper une bande de la page — la rangée d'actions de l'en-tête, à côté de l'affordance de recherche. Recourez à [FilterBar](./filter-bar.md) quand les champs sont l'interaction principale de la page.
- Son jumeau est [SearchTrigger](./search-trigger.md) : même barreau d'habillage, même point de coin, même interaction à un panneau, à un glyphe près. Une page porte normalement les deux, côte à côte dans la rangée d'actions de l'en-tête, le filtre avant la recherche.
- La sémantique d'application est délibérée : **le bureau n'a aucun bouton de confirmation** (les modifications se valident en direct et le panneau se ferme en cliquant à l'extérieur) ; **le mobile a exactement un bouton de confirmation** qui ferme la feuille. Il n'y a pas d'annulation, et vider une condition veut dire rouvrir le panneau et vider sa valeur.

## Importation

```tsx
import { HkFilterTrigger } from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FilterTrigger, FilterFieldDef, FilterFieldKind, FilterCondition, FilterOperator, AddMenuState
use hikari_components::prelude::*; // FilterTriggerProps, rsx!, VNode, EventHandler
```

La forme Rust est `FilterTrigger(FilterTriggerProps { … })`. Elle prend les props du panneau (`fields`, `model_value`, `disabled`, `label`) plus les siennes (`placement`, `narrow`, `open`) et transmet directement les trois couples d'état contrôlé du panneau (`add_menu_open` / `add_highlight` / `open_row` et leurs gestionnaires). Dans `rsx!`, chaque prop peut être omise sauf les deux entrées du panneau, qui valent vide par défaut.

## Le point actif, l'échelle d'habillage et le panneau

Le point est allumé précisément quand au moins une condition porte une valeur non vide — y compris une condition sur un champ que la page ne déclare plus, pour qu'un état périmé se lise encore comme « cette page est filtrée ». C'est une marque, pas un verbe : elle vit dans la forme point de la pastille de coin (teinte `success`, coin bas droit, décalage de 1 px), `aria-hidden`, et n'intercepte rien.

Le barreau du bouton est l'échelle d'habillage partagée (`ghost/32` en large, `ghost/28` en étroit — le même barreau que les boutons de recherche et de réglages), pour que le groupe d'en-tête se lise comme une seule rangée. Ce barreau, et rien d'autre, est ce que le prop Rust `narrow` change de son côté : le miroir dépense `narrow` sur le barreau d'habillage **et** sur le pied de confirmation mobile, que Vue dérive de `useBreakpoint()`.

```hikari tsx
import { HkFilterTrigger } from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const fields: HkFilterFieldDef[] = [
  { key: "name", label: "Name", kind: "text" },
  { key: "amount", label: "Amount", kind: "number" },
];
const state = ref<HkFilterCondition[]>([{ key: "name", op: "approx", value: "atlas" }]);

export default () => (
  <div style={frame}>
    <HkFilterTrigger
      fields={fields}
      label="Filters"
      modelValue={state.value}
      onUpdate:modelValue={(next: HkFilterCondition[]) => { state.value = next; }}
    />
    <p>{`${state.value.filter((c) => c.value !== "").length} filter(s) active`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        FilterTrigger {
            label: Some("Filters".to_string()),
            fields: vec![
                FilterFieldDef {
                    key: "name".to_string(),
                    label: "Name".to_string(),
                    kind: FilterFieldKind::Text,
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "amount".to_string(),
                    label: "Amount".to_string(),
                    kind: FilterFieldKind::Number,
                    ..Default::default()
                },
            ],
            model_value: vec![FilterCondition {
                key: "name".to_string(),
                op: FilterOperator::Approx,
                value: "atlas".to_string(),
            }],
        }
    }
}
```

Les deux cartes montrent le déclencheur fermé avec son point allumé. La carte TSX ouvre un vrai popover au clic ; la carte Rust ne rend que ce que dit son prop `open` — le popover / panneau est un état, pas une interaction ici.

## Un `open` contrôlé, deux empreintes

Vue garde `open` dans une ref locale et remet le même booléen à son popover. La forme Rust prend `open` comme prop et émet `on_open_change`, pour qu'un hôte câble un seul booléen au déclencheur et à la couche ; l'état contrôlé propre au panneau voyage intact (`on_value_change` est l'écriture d'état, et elle se déclenche en direct, exactement comme sur le bureau).

Le cadre `open` diffère avec le format : sur l'empreinte étroite, la couche porte un pied avec un seul bouton primaire « Apply », et Appliquer ferme la feuille — les modifications sont déjà validées. Sur l'empreinte large, il n'y a aucun pied du tout.

```hikari tsx
import { HkFilterTrigger } from "@celestia-island/hikari";
import type { HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const fields: HkFilterFieldDef[] = [
  { key: "name", label: "Name", kind: "text" },
  { key: "amount", label: "Amount", kind: "number" },
];

export default () => (
  <div style={frame}>
    <HkFilterTrigger fields={fields} label="Filters" modelValue={[]} onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        div { style: "display:flex;gap:48px;align-items:flex-start",
            FilterTrigger {
                label: Some("Filters".to_string()),
                fields: vec![
                    FilterFieldDef {
                        key: "name".to_string(),
                        label: "Name".to_string(),
                        kind: FilterFieldKind::Text,
                        ..Default::default()
                    },
                ],
                model_value: Vec::new(),
                open: true,
            }
            FilterTrigger {
                label: Some("Filters".to_string()),
                fields: vec![
                    FilterFieldDef {
                        key: "name".to_string(),
                        label: "Name".to_string(),
                        kind: FilterFieldKind::Text,
                        ..Default::default()
                    },
                ],
                model_value: Vec::new(),
                open: true,
                narrow: true,
                placement: PopoverPlacement::TopEnd,
            }
        }
    }
}
```

Les deux déclencheurs Rust sont le même panneau ouvert sur chaque empreinte : celui de gauche est large (sans pied), celui de droite est `narrow` (bouton ghost/28 plus pied Appliquer) et se place au-dessus de son ancre pour que le panneau ouvert reste dans le cadre. La carte TSX démarre fermée : pressez l'entonnoir pour voir le cadre ouvert large. Seul le moteur d'exécution Vue sait quand l'empreinte devient étroite, donc le pied mobile y apparaît sans prop — c'est la seule forme que la carte TSX ne peut pas montrer dans un aperçu de bureau.

`aboveChrome` est un prop réservé à Vue (les hôtes `isNative()` le transmettent) : il lève le panneau au-dessus de la bande de légende de fenêtre. La couche Rust est un corps en position absolue positionné par `filter_popup_layer_style` contre le `position: relative` propre au déclencheur, donc elle n'a aucune connaissance de la bande de légende et ne prend aucun tel prop.

## Désactivé, placement et ce que possède l'hôte

`disabled` atteint le bouton déclencheur, le bouton du pied Appliquer et chaque contrôle dans le panneau (qui est lui-même `disabled`). Le déclencheur garde son point si un état est encore actif — un bouton de filtre désactivé sur une page filtrée devrait encore dire que la page est filtrée.

`placement` est la relation d'ancrage (`bottom-end` par défaut des deux côtés). La couche Rust est une géométrie en ligne : aucune mesure, aucun basculement automatique, aucun bornage à la fenêtre, et aucune fermeture au clic extérieur — l'hôte possède la fermeture (clic extérieur, Échap, changement de route) et passe un placement `Top*` quand le déclencheur repose dans une bande basse. Vue tient tout cela de son moteur de popover.

```hikari tsx
import { HkFilterTrigger } from "@celestia-island/hikari";
import type { HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const fields: HkFilterFieldDef[] = [{ key: "name", label: "Name", kind: "text" }];

export default () => (
  <div style={frame}>
    <HkFilterTrigger fields={fields} label="Filters" modelValue={[]} disabled onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        FilterTrigger {
            label: Some("Filters".to_string()),
            fields: vec![
                FilterFieldDef {
                    key: "name".to_string(),
                    label: "Name".to_string(),
                    kind: FilterFieldKind::Text,
                    ..Default::default()
                },
            ],
            model_value: vec![FilterCondition {
                key: "name".to_string(),
                op: FilterOperator::Approx,
                value: "atlas".to_string(),
            }],
            disabled: true,
        }
    }
}
```

Un déclencheur désactivé : le bouton porte `disabled`, le panneau dedans est inerte, et un état actif allume encore le point — la carte Rust montre exactement cela (désactivé, point allumé). La carte TSX est désactivée sans rien d'actif encore. Pressez-la dans la carte TSX et rien ne s'ouvre ; c'est tout le contrat du désactivé.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `fields` | `Array as PropType<HkFilterFieldDef[]>` | — | ✓ |
| `modelValue` | `Array as PropType<HkFilterState>` | `() => []` | — |
| `disabled` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom-end"` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `HkFilterState` |

### Rust

**Propriétés** — `FilterTrigger`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `fields` | `Vec<FilterFieldDef>` | `[]` | The page's declared fields (Vue: `fields`, required). |
| `model_value` | `FilterState` | `Default::default()` | The condition state — the panel edits it live (Vue: `modelValue`). |
| `disabled` | `bool` | `false` | — |
| `label` | `Option<String>` | `None` | Accessible name / sheet title (Vue default: the localized "Filters"). |
| `placement` | `PopoverPlacement` | `PopoverPlacement::BottomEnd` | Layer placement against the trigger (Vue default `"bottom-end"`). |
| `narrow` | `bool` | `false` | Vue's `useBreakpoint().isMobile` stand-in: the host passes `platform::inner_width() < 768`. |
| `open` | `bool` | `false` | — |
| `add_menu_open` | `bool` | `false` | The panel's add-condition chooser (Vue: the panel's own `addMenuOpen`). |
| `add_highlight` | `i32` | `-1` | The chooser's highlighted row (Vue: the panel's `addHighlight`). |
| `open_row` | `Option<u32>` | `None` | The panel row whose popup control is open (see `FilterPanel`). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: the local `open` writes). |
| `on_value_change` | `Option<EventHandler<FilterState>>` | `None` | Fires with the next condition state (Vue: `update:modelValue`). |
| `on_add_menu_change` | `Option<EventHandler<AddMenuState>>` | `None` | Fires with the next chooser state (the panel's pass-through). |
| `on_open_row_change` | `Option<EventHandler<Option<u32>>>` | `None` | Fires with the panel row whose popup should open (the pass-through). |

<!-- api:end -->

## Accessibilité

- Le déclencheur est un vrai bouton libellé par `label` (« Filters »), avec `aria-haspopup="dialog"` et un `aria-expanded` vivant. Passez un nom qui dit ce qu'il filtre quand la page a plus d'une surface de filtre.
- Le point actif est une décoration en `aria-hidden`. Rien dans l'arbre d'accessibilité ne dit « les filtres sont actifs » sauf si votre page le dit ailleurs — un indice de compte actif dans le libellé du déclencheur, ou la ligne « showing N of M » de la liste elle-même.
- La rangée d'actions de l'en-tête garde un ordre fixe — action de création, puis bouton de filtre, puis affordance de recherche — pour que les deux points d'entrée ne s'échangent jamais entre pages. Cet ordre appartient à l'habillage de page, pas à ce composant.
- Sur le bureau, le panneau se ferme en cliquant à l'extérieur et valide en direct ; il n'y a aucun bouton de confirmation à annoncer. Sur mobile, le seul bouton Appliquer est le verbe de fermeture. N'ajoutez pas de bouton d'annulation — son absence est le dessein.
- Le panneau lui-même est un [FilterPanel](./filter-panel.md) et porte le contrat d'accessibilité de cette page (groupes d'opérateurs libellés, états pressés, patron de menu du sélecteur).
- La couche Rust n'a aucune gestion du focus : l'hôte doit déplacer le focus dans le panneau à l'ouverture, le rendre au déclencheur à la fermeture, et fermer sur Échap.

## Composants associés

- [SearchTrigger](./search-trigger.md) — l'affordance jumelle : même barreau d'habillage, même point, un panneau de mot-clé au lieu de conditions.
- [FilterPanel](./filter-panel.md) — les lignes de condition que ce déclencheur montre.
- [FilterBar](./filter-bar.md) — la bande toujours visible, quand les filtres méritent leur propre rangée.
- [FilterChip](./filter-chip.md) — le déclencheur de puce d'une seule facette, pour une bande de facettes à côté des actions d'en-tête.
