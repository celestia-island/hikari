---
title: SearchTrigger Déclencheur de recherche
icon: search-check
component:
  layer: layer2
  group: tables-lists
  order: 140
  vue: HkSearchTrigger
  rust: SearchTrigger
---

# SearchTrigger Déclencheur de recherche

`HkSearchTrigger` est l'affordance de **recherche** d'en-tête — le jumeau exact d'habillage de [FilterTrigger](./filter-trigger.md) : un bouton à icône ghost sur l'échelle d'actions d'habillage (ghost/32 en large, ghost/28 en étroit) avec un glyphe de recherche, ancrant un panneau de mot-clé à un seul champ, et portant le même point vert au coin bas droit tant qu'un mot-clé est actif. « Cette page est filtrée » et « cette page est recherchée » se lisent donc pareil d'un coup d'œil, et les deux boutons reposent sur la même rangée d'en-tête.

- Recourez-y quand une page recherche dans un espace de noms textuel (un registre, un catalogue) avec un seul mot-clé. Pour un champ de recherche toujours visible, utilisez [SearchInput](./search-input.md) directement ; pour des conditions structurées, [FilterTrigger](./filter-trigger.md) ou [FilterPanel](./filter-panel.md).
- Ce qui correspond au mot-clé **est l'affaire de l'hôte** — chaque page le projette sur ses propres colonnes. Ce composant possède un déclencheur, un panneau et un mot-clé.
- Le mot-clé a un effacement de premier ordre : une ébauche vide valide `""` immédiatement, et effacer n'a jamais besoin d'un verbe séparé.

## Importation

```tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SearchTrigger
use hikari_components::prelude::*; // SearchTriggerProps, rsx!, VNode, EventHandler
```

La forme Rust est `SearchTrigger(SearchTriggerProps { … })`. Elle prend le mot-clé (`model_value`) plus `placeholder`, `label`, `debounce`, `min_length`, `placement`, `narrow`, et deux props contrôlés propres (`open`, `draft`) avec leurs fonctions d'écriture. Dans `rsx!` tout peut être omis : aucun mot-clé, aucun substitut, `debounce` 300, `min_length` 1, `bottom-end`.

## Le modèle de validation : ébauche, anti-rebond, longueur minimale

Le panneau tient une **ébauche locale** qui valide vers `modelValue` sur trois bords : avec anti-rebond pendant la frappe (300 ms par défaut ; le minuteur vit dans `HkSearchInput`), immédiatement sur Entrée, et immédiatement quand l'ébauche devient vide. Cette dernière compte — un effacement avec anti-rebond laisserait le point actif traîner après que le champ a paru vide. Une ébauche non vide plus courte que `minLength` (plancher à 1) ne valide pas, donc les modifications du panneau restent gratuites jusqu'à ce qu'elles soient validables ; l'ébauche vide passe toujours, parce qu'effacer est un verbe, pas une requête. Une ébauche égale au mot-clé actif est un no-op.

Fermer le panneau vide l'ébauche (`commit(draft)`), pour qu'une frappe dans la fenêtre d'anti-rebond atteigne encore l'hôte — le popover se démonte, et ce démontage tue le minuteur de l'input.

```hikari tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const keyword = ref("atlas");

export default () => (
  <div style={frame}>
    <HkSearchTrigger
      modelValue={keyword.value}
      label="Search"
      placeholder="Search records…"
      onUpdate:modelValue={(next: string) => { keyword.value = next; }}
    />
    <p>{keyword.value === "" ? "No keyword" : `Keyword: ${keyword.value}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SearchTrigger {
            model_value: "atlas".to_string(),
            label: Some("Search".to_string()),
            placeholder: Some("Search records…".to_string()),
        }
    }
}
```

Les deux cartes démarrent avec un mot-clé actif (« atlas ») et un point allumé. Ouvrez le déclencheur TSX et tapez : le mot-clé se met à jour avec anti-rebond, Entrée valide aussitôt, et vider le champ efface immédiatement le point. La carte Rust est une capture du déclencheur fermé — le panneau et la frappe ne s'exécutent jamais là-bas.

## Un état, deux formes : ce que Vue garde en refs, ce que Rust prend en props

Vue garde trois choses dans le composant : `open`, le `draft`, et (par le popover) le focus. La forme Rust prend `open` et `draft` comme props et rapporte par `on_open_change`, `on_draft_change` et `on_value_change` ; **l'amorçage au bord d'ouverture** (`draft := model_value` quand le panneau s'ouvre) et **la prise de focus** de l'input relèvent de l'hôte, parce que le miroir n'a ni observateur ni poignées d'élément. La barrière de validation est exportée comme la fonction pure `search_trigger_commit_value(value, min_length, model_value, disabled)`, et chaque écriture — l'événement de recherche de l'input, l'effacement immédiat, le vidage d'Appliquer — passe par elle.

**L'anti-rebond est aussi à l'hôte** en Rust : le `SearchInput` miré documente qu'aucun minuteur limité au rendu ne survit à un re-rendu sur ce moteur d'exécution, donc `debounce` est accepté et inerte là-bas, et `onsearch` ne se déclenche que sur Entrée. Un hôte Rust qui veut la fenêtre de 300 ms la programme lui-même et appelle la barrière de validation à son expiration.

Le cadre `narrow` ajoute l'unique bouton de confirmation (« Apply »), qui **vide l'ébauche puis ferme** — le même ordre que le gestionnaire de fermeture de Vue.

```hikari tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkSearchTrigger modelValue="" label="Search" onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        div { style: "display:flex;gap:48px;align-items:flex-start",
            SearchTrigger {
                label: Some("Search".to_string()),
                open: true,
                draft: "atlas".to_string(),
                placement: PopoverPlacement::TopEnd,
            }
            SearchTrigger {
                label: Some("Search".to_string()),
                open: true,
                draft: "atlas".to_string(),
                narrow: true,
                placement: PopoverPlacement::TopEnd,
            }
        }
    }
}
```

Les deux déclencheurs Rust sont le panneau ouvert sur chaque empreinte — large avec l'input nu, étroit avec le pied Appliquer — et les deux reposent au-dessus de leurs ancres pour que le panneau reste dans le cadre. La forme Rust n'ouvre un panneau que par `open: true` ; une capture ne peut pas cliquer.

## Les deux états de lecture

Le déclencheur a exactement deux faces qu'un lecteur doit distinguer : aucun mot-clé, et un mot-clé validé. Rien du *contenu* du mot-clé ne se montre dans l'habillage — le point est le seul signal, donc ce sont les états qui comptent, et la capture peut peindre les deux.

```hikari tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkSearchTrigger modelValue="" label="Search" onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        div { style: "display:grid;gap:16px",
            SearchTrigger {
                label: Some("Search".to_string()),
            }
            SearchTrigger {
                model_value: "atlas".to_string(),
                label: Some("Search".to_string()),
            }
        }
    }
}
```

Une carte ne peut pas montrer une validation de mot-clé sans que quelqu'un le tape, donc la colonne Rust porte les deux états côte à côte : le déclencheur nu, et le déclencheur avec « atlas » validé et son point allumé. La carte TSX montre le nu ; ouvrez-la, tapez, et pressez Entrée pour atteindre la même seconde image.

## Désactivé, placement et l'autre affordance de la page

`disabled` désactive le déclencheur et l'input, et coupe le chemin de validation (la barrière Rust renvoie `None` pour un composant désactivé, si bien que même un effacement ne peut pas se déclencher). `placement` vaut `bottom-end` par défaut des deux côtés. La couche Rust est une géométrie en ligne contre le `position: relative` du déclencheur : aucune mesure, aucun basculement automatique, aucun bornage à la fenêtre, et **aucune fermeture au clic extérieur** — c'est l'hôte qui ferme, et quand il le fait, il doit d'abord exécuter `search_trigger_commit_value(draft, …)` pour obtenir le même vidage de dernière frappe que fait le démontage de Vue. Sur l'empreinte étroite, l'hôte doit aussi décider de ce qu'il advient de la présentation en feuille basse mobile, que Vue tient de son moteur de popover.

```hikari tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkSearchTrigger modelValue="" label="Search" disabled onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SearchTrigger {
            model_value: "atlas".to_string(),
            label: Some("Search".to_string()),
            disabled: true,
        }
    }
}
```

La carte Rust est le déclencheur désactivé avec un mot-clé actif — le point s'allume quand même, parce que la page est toujours recherchée ; le presser ne peut plus ouvrir ni valider. La carte TSX est désactivée sans mot-clé.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `placeholder` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |
| `debounce` | `Number` | `300` | — |
| `minLength` | `Number` | `1` | — |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom-end"` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**Propriétés** — `SearchTrigger`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | The ACTIVE keyword ("" = none). |
| `placeholder` | `Option<String>` | `None` | Input placeholder; `None` falls back to the search input's own localized "Search…" (Vue: `placeholder`). |
| `disabled` | `bool` | `false` | — |
| `label` | `Option<String>` | `None` | Accessible name / panel title; defaults to the localized "Search" — the same word the icon says (Vue: `label`). |
| `debounce` | `f64` | `300.0` | Commit debounce while typing, in ms (Vue default 300; ACCEPTED AND INERT — the host owns the window, see the header deltas). |
| `min_length` | `u32` | `1` | Drafts shorter than this do not commit (Vue default 1). |
| `placement` | `PopoverPlacement` | `PopoverPlacement::BottomEnd` | Layer placement against the trigger (Vue default `"bottom-end"`). |
| `narrow` | `bool` | `false` | Vue's `useBreakpoint().isMobile` stand-in: the host passes `platform::inner_width() < 768`. |
| `open` | `bool` | `false` | Panel visibility. |
| `draft` | `String` | `""` | The LOCAL draft inside the panel (seeded from `model_value` on the opening edge — the host's write). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: the local `open` writes). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Fires with the next ACTIVE keyword (Vue: `update:modelValue`). |
| `on_draft_change` | `Option<EventHandler<String>>` | `None` | Fires with the panel draft's new text (the Rust-side writer for Vue's local `draft` ref). |

<!-- api:end -->

## Accessibilité

- Le déclencheur est un vrai bouton nommé par `label` (« Search »), avec `aria-haspopup="dialog"` et un `aria-expanded` vivant. Le nom par défaut est le mot que signifie l'icône, et c'est l'intérêt : l'icône et le nom accessible s'accordent.
- Le point actif est une décoration en `aria-hidden`. Si la présence du mot-clé compte pour un utilisateur de lecteur d'écran, énoncez-la ailleurs — la ligne du compte de résultats, ou un contrôle « clear search » libellé sur la page.
- L'input dans le panneau est nommé par le contrat propre à `SearchInput` : un substitut localisé « Search… », et un bouton d'effacement avec son propre `aria-label` (« Clear search » par défaut ; `clearAriaLabel` / `clear_aria_label` le supplante). Un substitut n'est pas un nom, donc quand le panneau est le seul champ de recherche de la page, nommez-le — une légende visible, ou un `aria-label` sur le champ par l'enveloppe propre à l'hôte.
- La validation sur Entrée n'est annoncée nulle part par ce composant — une liste de résultats de recherche devrait porter une région live polie (« 12 results for atlas ») pour que l'utilisateur au clavier apprenne ce qui s'est passé sans quitter le champ.
- L'effacement est immédiat par conception ; un utilisateur qui supprime le dernier caractère récupère la page non filtrée sans étape de confirmation. Dites-le dans l'état vide de la page plutôt que d'ajouter un dialogue de confirmation.
- La couche Rust n'a aucune gestion du focus : l'hôte focalise l'input quand `open` passe à vrai et rend le focus au déclencheur à la fermeture.

## Composants associés

- [FilterTrigger](./filter-trigger.md) — l'affordance jumelle : même barreau d'habillage, même point, des lignes de condition au lieu d'un mot-clé.
- [FilterBar](./filter-bar.md) — la bande de filtres standard, quand une page porte les deux surfaces.
- [FilterChip](./filter-chip.md) — une puce de facette, pour filtrer un jeu d'options connu.
- [SearchInput](./search-input.md) — le champ nu, quand la boîte de recherche doit toujours être visible.
