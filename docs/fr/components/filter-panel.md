---
title: FilterPanel Panneau de filtres
icon: sliders-vertical
component:
  layer: layer2
  group: tables-lists
  order: 120
  vue: HkFilterPanel
  rust: FilterPanel
---

# FilterPanel Panneau de filtres

`HkFilterPanel` est la liste de lignes de condition dans l'affordance de filtre, et le seul endroit où la bibliothèque définit le **modèle de condition de filtre**. Une condition est `{ key, op, value }` — quel champ, quel opérateur, quel texte — et un champ est `{ key, label, kind, options?, operators?, placeholder? }`. Le panneau montre une ligne par condition (`[field label | operator toggles | value control | remove]`) et un verbe de croissance, « Add condition », qui ouvre un sélecteur des champs déclarés.

- C'est la moitié appariée du popover de [FilterBar](./filter-bar.md) et du bouton d'en-tête de [FilterTrigger](./filter-trigger.md) : ces composants possèdent la *surface*, celui-ci possède les *conditions*. Le placer dans le slot de champs d'une barre ou derrière le déclencheur est toute la composition.
- Une seule facette dont les alternatives sont connues d'avance (une liste de fournisseurs, un ensemble de statuts) n'a pas besoin de lignes du tout — c'est [FilterChip](./filter-chip.md). Un mot-clé est [SearchTrigger](./search-trigger.md).
- La sémantique est aussi exportée comme fonctions pures (`hkFieldMatches`, `hkConditionMatches`, `sanitizeNumberInput`) : une page peut filtrer ses propres lignes avec exactement la règle que décrit le panneau, et un serveur peut être tenu à la même règle au lieu de la réinventer.

## Importation

```tsx
import {
  HkFilterPanel,
  hkConditionMatches,
  hkFieldMatches,
  sanitizeNumberInput,
} from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef, HkFilterOperator, HkFilterState } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FilterPanel, FilterFieldDef, FilterFieldKind, FilterOperator,
                                   // FilterCondition, FilterState, FilterOption, AddMenuState
use hikari_components::prelude::*; // FilterPanelProps, rsx!, VNode, EventHandler
```

La forme Rust est `FilterPanel(FilterPanelProps { … })` ; le type d'état est `FilterState = Vec<FilterCondition>` des deux côtés. Dans `rsx!`, seuls `fields` et `model_value` comptent — `disabled`, `label`, les trois props d'état contrôlé et les trois gestionnaires valent tous « fermé / aucun » par défaut.

## Le modèle de condition : les opérateurs par genre et leur combinaison

Chaque genre de champ offre un jeu d'opérateurs fixe : `text` → `approx` / `napprox` (contient / ne contient pas), `number` → `lt` / `lte` / `eq` / `gte` / `gt`, `select` → `eq` / `ne`, `date` → `gte` / `lte`. `operators` sur le champ supplante le jeu — et une surcharge `[]` reste vide (`??` ne retombe que sur `undefined`), donc un champ peut n'en offrir aucun.

Le même champ peut porter **plusieurs** conditions : l'état est un tableau ordonné, pas une carte. Elles se combinent en deux classes — la classe *correspondance* (`approx` ; plus `eq` pour `select`) se combine en OU, si bien que `≈banana` et `≈apple` correspondent aux lignes contenant l'un ou l'autre ; toute autre condition doit tenir individuellement (ET), si bien que `≥10` et `≤50` forment une bande et que `≉draft` exclut. Les valeurs vides sont entièrement sautées ; une liste vide correspond à tout.

```hikari tsx
import {
  HkFilterPanel,
  hkFieldMatches,
} from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const fields: HkFilterFieldDef[] = [
  { key: "name", label: "Name", kind: "text" },
  { key: "amount", label: "Amount", kind: "number", placeholder: "0" },
  { key: "provider", label: "Provider", kind: "select", options: [
    { value: "deepseek", label: "DeepSeek" },
    { value: "openai", label: "OpenAI" },
  ] },
];
const state = ref<HkFilterCondition[]>([
  { key: "name", op: "approx", value: "banana" },
  { key: "name", op: "approx", value: "apple" },
  { key: "amount", op: "gte", value: "10" },
  { key: "amount", op: "lte", value: "50" },
]);

const sample = { name: "Apple juice", amount: "24" };
const text = fields[0];
const number = fields[1];

export default () => (
  <div style={frame}>
    <HkFilterPanel
      fields={fields}
      label="Ledger filters"
      modelValue={state.value}
      onUpdate:modelValue={(next: HkFilterCondition[]) => { state.value = next; }}
    />
    <p>{`${sample.name} matches text: ${hkFieldMatches(text.kind, state.value.filter((c) => c.key === "name"), sample.name)}`}</p>
    <p>{`${sample.amount} matches amount: ${hkFieldMatches(number.kind, state.value.filter((c) => c.key === "amount"), sample.amount)}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:420px",
        FilterPanel {
            label: Some("Ledger filters".to_string()),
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
                    placeholder: Some("0".to_string()),
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "provider".to_string(),
                    label: "Provider".to_string(),
                    kind: FilterFieldKind::Select,
                    options: vec![
                        FilterOption { value: "deepseek".to_string(), label: "DeepSeek".to_string() },
                        FilterOption { value: "openai".to_string(), label: "OpenAI".to_string() },
                    ],
                    ..Default::default()
                },
            ],
            model_value: vec![
                FilterCondition {
                    key: "name".to_string(),
                    op: FilterOperator::Approx,
                    value: "banana".to_string(),
                },
                FilterCondition {
                    key: "name".to_string(),
                    op: FilterOperator::Approx,
                    value: "apple".to_string(),
                },
                FilterCondition {
                    key: "amount".to_string(),
                    op: FilterOperator::Gte,
                    value: "10".to_string(),
                },
                FilterCondition {
                    key: "amount".to_string(),
                    op: FilterOperator::Lte,
                    value: "50".to_string(),
                },
            ],
        }
    }
}
```

Les deux cartes montrent les mêmes quatre lignes ; la carte TSX imprime en plus `field_matches` pour une ligne d'exemple de chaque champ (« Apple juice » touche la classe texte, « 24 » repose dans la bande). Modifier une valeur dans la carte TSX est vivant — les contrôles sont réels — tandis que les lignes Rust peignent l'état donné.

## Lignes épinglées, le sélecteur et les clés non déclarées

Le panneau porte **deux classes de condition**. Un champ déclaré avec `pinned` se rend comme une ligne permanente en tête : une ligne par champ, toujours visible, jamais supprimable — l'entrée « All » propre à son contrôle de valeur est l'effacement. Les champs épinglés n'apparaissent jamais dans le sélecteur. Tout autre champ reste à la demande derrière « Add condition », dont le menu liste les champs ajoutables ; re-choisir un champ que le panneau tient déjà avec une condition vide identique n'ajoute rien.

Une entrée d'état dont la clé ne correspond plus à un champ déclaré (une page a renommé un champ sous un état vivant) se rend encore — une ligne nue nommant la clé brute, supprimable mais non éditable — pour qu'un état hérité ne disparaisse jamais en silence.

> **Manque Rust.** `FilterFieldDef` n'a aucun champ `pinned` et le panneau Rust rend chaque entrée d'état comme une ligne supprimable ordinaire. Une bande épinglée est une forme réservée à Vue ; côté Rust, exprimez un champ permanent comme le fait son entrée « All » — une condition de sélection à valeur vide, qui ne filtre rien tant qu'on ne la choisit pas.

```hikari tsx
import { HkFilterPanel } from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };
const fields: HkFilterFieldDef[] = [
  { key: "scope", label: "Scope", kind: "select", pinned: true, options: [
    { value: "", label: "All scopes" },
    { value: "own", label: "Owned by me" },
    { value: "team", label: "My team" },
  ] },
  { key: "name", label: "Name", kind: "text" },
  { key: "created", label: "Created", kind: "date" },
];
const state = ref<HkFilterCondition[]>([{ key: "name", op: "approx", value: "atlas" }]);

export default () => (
  <div style={frame}>
    <HkFilterPanel
      fields={fields}
      modelValue={state.value}
      onUpdate:modelValue={(next: HkFilterCondition[]) => { state.value = next; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:460px",
        FilterPanel {
            fields: vec![
                FilterFieldDef {
                    key: "scope".to_string(),
                    label: "Scope".to_string(),
                    kind: FilterFieldKind::Select,
                    options: vec![
                        FilterOption { value: "own".to_string(), label: "Owned by me".to_string() },
                        FilterOption { value: "team".to_string(), label: "My team".to_string() },
                    ],
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "name".to_string(),
                    label: "Name".to_string(),
                    kind: FilterFieldKind::Text,
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "created".to_string(),
                    label: "Created".to_string(),
                    kind: FilterFieldKind::Date,
                    ..Default::default()
                },
            ],
            model_value: vec![
                FilterCondition {
                    key: "scope".to_string(),
                    op: FilterOperator::Eq,
                    value: String::new(),
                },
                FilterCondition {
                    key: "name".to_string(),
                    op: FilterOperator::Approx,
                    value: "atlas".to_string(),
                },
            ],
        }
    }
}
```

La carte TSX montre la bande épinglée au-dessus de deux lignes à la demande ; la carte Rust reproduit les deux mêmes lignes de condition avec la portée comme ligne ordinaire dont la valeur vide se rend comme l'entrée « All » localisée. La différence visible est l'absence du verbe de suppression sur la ligne épinglée et sa position fixe — une forme réservée à Vue.

## État contrôlé : ce que Vue garde en refs, ce que Rust prend en props

Vue tient trois transitoires dans des refs locales : le sélecteur (`addMenuOpen`, `addHighlight`), et le contrôle de popup propre à chaque ligne (`open`). Le miroir Rust prend les trois comme props — `add_menu_open`, `add_highlight: i32` (`-1` = aucun), `open_row: Option<u32>` — avec `on_add_menu_change`, `on_open_row_change` et `on_value_change` en sortie. Un seul câblage d'hôte pilote tout le panneau, et le miroir ne stocke rien. La réconciliation `watch(fields)` de Vue devient la fonction pure `add_menu_reconciled` (ferme le sélecteur sur un menu vide, borne un surlignage hors limites) ; le modèle clavier est `add_menu_key` (les flèches déplacent le surlignage en bouclant, Entrée / Espace confirment, Échap ferme une couche et arrête la remontée).

**Une capture ne peut pas exécuter la couche popover.** Le sélecteur Rust se rend comme frère en position absolue du panneau — Vue téléporte le sien, et ni l'un ni l'autre ne s'exécute dans un aperçu statique — donc l'exemple ci-dessous passe `add_menu_open: true` et `add_highlight: 1` pour peindre le sélecteur ouvert statiquement. Côté TSX, le sélecteur est un vrai popover : pressez « Add condition » pour voir le même cadre.

```hikari tsx
import { HkFilterPanel } from "@celestia-island/hikari";
import type { HkFilterFieldDef } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const fields: HkFilterFieldDef[] = [
  { key: "name", label: "Name", kind: "text" },
  { key: "amount", label: "Amount", kind: "number" },
  { key: "created", label: "Created", kind: "date" },
];

export default () => (
  <div style={frame}>
    <HkFilterPanel fields={fields} modelValue={[]} onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:420px",
        FilterPanel {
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
                FilterFieldDef {
                    key: "created".to_string(),
                    label: "Created".to_string(),
                    kind: FilterFieldKind::Date,
                    ..Default::default()
                },
            ],
            model_value: Vec::new(),
            add_menu_open: true,
            add_highlight: 1,
        }
    }
}
```

La carte Rust peint le panneau vide avec son sélecteur ouvert et le second champ surligné ; la carte TSX démarre vide avec le sélecteur fermé, et l'ouvre au clic. Un second état réservé à Rust est « un seul popup de ligne à la fois » : `open_row: Some(0)` ouvre le contrôle de valeur de la première ligne, là où Vue laisse chaque ligne tenir sa propre ref.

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

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `HkFilterState` |

### Rust

**Propriétés** — `FilterPanel`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `fields` | `Vec<FilterFieldDef>` | `[]` | The page's declared fields (Vue: `fields`, required). |
| `model_value` | `FilterState` | `Default::default()` | The visible row list — the single source of truth (Vue: `modelValue`). |
| `disabled` | `bool` | `false` | — |
| `label` | `Option<String>` | `None` | Panel aria-label (Vue: `label`, defaulting to the localized "Filters"). |
| `add_menu_open` | `bool` | `false` | The add-condition chooser's visibility (Vue: the local `addMenuOpen`). |
| `add_highlight` | `i32` | `-1` | The chooser's highlighted row (Vue: the local `addHighlight`). |
| `open_row` | `Option<u32>` | `None` | The row whose popup control is open (Vue: each row control's local `open`; the mirror carries one index — see the header delta). |
| `on_value_change` | `Option<EventHandler<FilterState>>` | `None` | Fires with the next state (Vue: `update:modelValue`). |
| `on_add_menu_change` | `Option<EventHandler<AddMenuState>>` | `None` | Fires with the next chooser state (Vue: the `addMenuOpen` / `addHighlight` ref writes). |
| `on_open_row_change` | `Option<EventHandler<Option<u32>>>` | `None` | Fires with the row whose popup should open (`None` = close them all). |

<!-- api:end -->

## Accessibilité

- La racine du panneau est nommée par `label` (`aria-label`) — « Ledger filters » — et porte des marqueurs `data-active` / `data-empty` que la feuille lit ; ni l'un ni l'autre n'est annoncé.
- La colonne d'opérateur de chaque ligne est un `role="group"` nommé « `<field label> — <panel label>` », pour que les glyphes d'opérateur se lisent avec leur champ. Chaque opérateur est un vrai bouton portant `aria-pressed` pour celui qui est choisi, un `aria-label` et un `title` correspondant ; le libellé est l'opération réelle (« contains », « at least »), jamais un nom de glyphe.
- `[D]` Côté Rust, la paire exacte d'un champ `select` est dessinée et nommée comme **equals / not equals** (= / ≠), là où Vue met les glyphes et les mots de la paire floue (≈ « fuzzy match »). C'est la forme tairitsu qui s'accorde avec `condition_matches` ; traitez la formulation de Vue comme la déviation, pas la référence.
- Le verbe de suppression est un bouton avec `aria-label` / `title` « Remove condition » ; ajoutez le nom du champ au contexte de ligne si vous rendez plusieurs conditions sur le même champ (« Remove condition: Name, contains banana ») — le libellé par défaut ne distingue pas les frères.
- Le verbe de croissance est un `aria-haspopup="menu"` avec un `aria-expanded` vivant et `data-state` ; son sélecteur est un `role="menu"` de boutons `role="menuitem"` nommés « Choose a field to add ». Le focus reste sur le déclencheur et les flèches déplacent un surlignage — un patron mobile que l'hôte doit mirer s'il rend son propre sélecteur.
- Les lignes épinglées ne portent aucun verbe de suppression, donc un utilisateur ne peut pas retirer ce champ ; le contrôle de valeur de la ligne est le seul verbe. Dites-le dans le libellé ou l'indication si l'état n'est pas évident.
- Les lignes à clé non déclarée sont inertes : leurs boutons d'opérateur et leurs contrôles sont `disabled`, parce qu'il n'y a rien de déclaré contre quoi éditer. Elles restent supprimables.

## Composants associés

- [FilterBar](./filter-bar.md) — la bande qui héberge ce panneau en ligne ou dans son popover.
- [FilterTrigger](./filter-trigger.md) — le bouton d'en-tête qui l'héberge comme dialogue.
- [FilterChip](./filter-chip.md) — l'alternative en facette, pour un jeu d'options connu.
- [SearchTrigger](./search-trigger.md) — le jumeau mot-clé qui repose à côté du bouton de filtre.
