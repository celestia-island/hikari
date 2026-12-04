---
title: FilterBar Barre de filtres
icon: list-filter
component:
  layer: layer2
  group: tables-lists
  order: 110
  vue: HkFilterBar
  rust: FilterBar
---

# FilterBar Barre de filtres

`HkFilterBar` est la bande de filtres standard des pages de liste et de tableau, sous ses deux formes normalisées : `inline` est la rangée nue — une surface, une rangée de champs alignée dans le slot par défaut, et une colonne d'actions de queue portant le compte de filtres actifs et le verbe Réinitialiser ; `popover` est la forme repliée — un bouton déclencheur (icône + libellé + compte) ancrant les mêmes champs plus un pied Appliquer / Réinitialiser. La barre possède l'habillage, le compte et les deux verbes ; **les champs sont à vous.**

- Les filtres qui *sont* l'interaction principale de la page (un registre dense) passent en `inline` ; ceux qui ne font que restreindre une page passent en `popover`, la posture par défaut — une bande de filtres ne devrait pas occuper la page en permanence.
- Deux voisins prennent la position inverse : [FilterTrigger](./filter-trigger.md) met le même panneau derrière un bouton d'icône d'en-tête, et [SearchTrigger](./search-trigger.md) le fait pour un mot-clé. Utilisez cette barre quand les champs sont toujours visibles ou tiennent sur une rangée ; utilisez le déclencheur quand la page ne devrait montrer qu'une affordance marquée.
- Les lignes de condition que le panneau de cette barre tiendrait dans une surface plus étroite sont [FilterPanel](./filter-panel.md) ; le multi-sélection d'une seule facette s'ouvrant depuis une puce est [FilterChip](./filter-chip.md).

## Importation

```tsx
import { HkFilterBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FilterBar, FilterBarMode
use hikari_components::prelude::*; // FilterBarProps, rsx!, VNode, EventHandler, MouseEvent
```

La forme Rust est `FilterBar(FilterBarProps { … })` ; `mode` est `FilterBarMode::{Inline, Popover}`, `label` est un `Option<String>` dont `None` retombe sur le « Filters » localisé, et les champs sont le slot `children`. Dans `rsx!`, tout peut être omis ; le mode par défaut est `Inline` et le pied est actif par défaut.

## En ligne : une rangée, un compte et un verbe Réinitialiser

La forme en ligne rend `role="search"` avec un `aria-label` pris de `label`, une cellule `.hk-filter-bar-fields` tenant vos contrôles, et une colonne `.hk-filter-bar-actions`. La puce de compte (une pastille `sm` primaire) ne se rend **que tant que quelque chose est actif** ; le bouton Réinitialiser est ghost/small et **désactivé à zéro** plutôt que caché — l'affordance reste exactement où elle était. Réinitialiser émet `reset` et ne change aucun état lui-même : ce sont vos champs qui décident ce que signifie vider.

```hikari tsx
import { HkFilterBar, HkSelect, HkInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "560px" };
const region = ref("eu");
const owner = ref("");

export default () => {
  const active = Number(region.value !== "all") + Number(owner.value !== "");
  return (
    <div style={frame}>
      <HkFilterBar
        label="Ledger filters"
        activeCount={active}
        onReset={() => { region.value = "all"; owner.value = ""; }}
      >
        <HkSelect
          label="Region"
          modelValue={region.value}
          onUpdate:modelValue={(value: string) => { region.value = value; }}
          options={[
            { value: "all", label: "All regions" },
            { value: "eu", label: "EU" },
            { value: "us", label: "US" },
          ]}
        />
        <HkInput
          label="Owner"
          placeholder="Owner"
          modelValue={owner.value}
          onUpdate:modelValue={(value: string) => { owner.value = value; }}
        />
      </HkFilterBar>
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "width:560px",
        FilterBar {
            label: Some("Ledger filters".to_string()),
            active_count: 1,
            children: rsx! {
                Input {
                    model_value: "eu".to_string(),
                    label: Some("Region".to_string()),
                    disabled: true,
                }
                Input {
                    model_value: String::new(),
                    placeholder: Some("Owner".to_string()),
                    label: Some("Owner".to_string()),
                    disabled: true,
                }
            }
        }
    }
}
```

Les deux champs ci-dessus sont des substituts inertes — cette page porte sur l'habillage de la barre, et la carte Rust est une capture statique. Ils peignent le cadre dans lequel la carte TSX démarre : une région choisie (EU), un propriétaire vide et le compteur actif à 1. Remplacez-les par les vrais composants de champ pour une barre vivante.

## Popover : la forme repliée et son pied

La forme repliée enveloppe un bouton secondaire/small libellé par `label` (avec le glyphe de filtre et la puce de compte dedans), ouvrant un `.hk-filter-bar-panel` qui tient les champs et, tant que `showFooter` reste actif, un pied Appliquer / Réinitialiser. Le verbe Appliquer ferme le panneau **puis** émet `apply` — cet ordre est délibéré (`open = false`, puis `emit("apply")`), pour qu'un hôte qui recharge sur `apply` soit déjà après la fermeture ; Réinitialiser dans le pied émet le même `reset` que la forme en ligne. Ne coupez le pied que quand les champs se valident en direct d'eux-mêmes.

L'état ouvert du popover est celui de Vue (il démarre fermé et c'est l'`update:modelValue` de Vue qui le pilote) ; la forme Rust prend `open` comme prop contrôlé avec `on_open_change` en sortie. **Une capture ne peut pas ouvrir un popover**, donc l'exemple Rust ci-dessous passe `open: true` pour rendre le cadre ouvert statiquement — c'est l'état, pas une interaction.

```hikari tsx
import { HkFilterBar, HkSelect } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const tier = ref("all");

export default () => (
  <div style={frame}>
    <HkFilterBar
      mode="popover"
      label="Filters"
      activeCount={tier.value === "all" ? 0 : 1}
      onApply={() => { void tier.value; }}
      onReset={() => { tier.value = "all"; }}
    >
      <HkSelect
        label="Tier"
        modelValue={tier.value}
        onUpdate:modelValue={(value: string) => { tier.value = value; }}
        options={[
          { value: "all", label: "All tiers" },
          { value: "pro", label: "Pro" },
          { value: "free", label: "Free" },
        ]}
      />
    </HkFilterBar>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px;display:grid;gap:16px",
        FilterBar {
            mode: FilterBarMode::Popover,
            label: Some("Filters".to_string()),
            children: rsx! {
                Input {
                    model_value: "All tiers".to_string(),
                    label: Some("Tier".to_string()),
                    disabled: true,
                }
            }
        }
        FilterBar {
            mode: FilterBarMode::Popover,
            label: Some("Filters".to_string()),
            active_count: 1,
            open: true,
            children: rsx! {
                Input {
                    model_value: "Pro".to_string(),
                    label: Some("Tier".to_string()),
                    disabled: true,
                }
            }
        }
    }
}
```

La première barre Rust est le cadre replié (`aria-expanded="false"`, aucun panneau dans le DOM) ; la seconde est l'ouverte — panneau, champs et pied. La carte TSX démarre repliée : pressez le déclencheur pour voir le même cadre ouvert, et Appliquer pour le fermer. Il n'y a aucun moyen d'écrire « open » comme prop TSX, parce que Vue possède cette ref.

**[D]** En Vue, la puce de compte du déclencheur et le panneau partagent le popover propre au déclencheur ; en Rust il n'y a aucun moteur de popover du tout — le panneau est en position absolue contre la racine `position: relative` propre à la barre via `filter_popup_layer_style`, donc un `placement` sur la barre Rust prend un `PopoverPlacement` et positionne la couche en ligne, sans mesure, sans basculement et sans bornage à la fenêtre. Le `placement` de Vue atteint le vrai popper. Même place à l'écran pour un panneau bottom-start, machinerie différente — l'ancrage dans un ancêtre défilant ou rognant peut différer.

## Désactivé, le contrat de compte et l'ordre des verbes

`disabled` atteint trois endroits : le verbe de réinitialisation (toujours), le verbe Appliquer du pied et le déclencheur du popover. Il ne désactive jamais vos champs — ce sont vos contrôles, et la barre ne peut pas savoir ce que « désactivé » veut dire pour eux. Le compte est un **nombre que vous fournissez** (`activeCount`) ; la barre n'inspecte pas les champs, donc une barre qui montre `3` vous dit que trois conditions sont vivantes, et c'est votre travail de garder cela honnête.

La règle de compte est partagée dans toute la famille de filtres : [FilterTrigger](./filter-trigger.md) transforme un compte non nul en point de coin à la place, [FilterPanel](./filter-panel.md) compte les valeurs de condition non vides, et [FilterChip](./filter-chip.md) compte une sélection. Choisissez une règle de compte par page pour que les marques s'accordent.

```hikari tsx
import { HkFilterBar, HkInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };

export default () => (
  <div style={frame}>
    <HkFilterBar label="Filters" activeCount={0} disabled onReset={() => {}} onApply={() => {}}>
      <HkInput label="Owner" placeholder="Owner" modelValue="" onUpdate:modelValue={() => {}} />
    </HkFilterBar>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:520px;display:grid;gap:16px",
        FilterBar {
            label: Some("Filters".to_string()),
            active_count: 0,
            disabled: true,
            children: rsx! {
                input { placeholder: "Owner" }
            }
        }
        FilterBar {
            mode: FilterBarMode::Popover,
            label: Some("Filters".to_string()),
            active_count: 0,
            disabled: true,
            open: true,
            children: rsx! {
                input { placeholder: "Owner" }
            }
        }
    }
}
```

À zéro filtre actif, le Réinitialiser en ligne est désactivé (pas retiré), la puce de compte n'est pas rendue du tout, et le déclencheur du popover porte `disabled` ; la barre Rust ouverte montre le même état de déclencheur avec les deux verbes du pied désactivés. La `class` sur la barre Rust est ajoutée à la racine ; le côté Vue prend une classe de passthrough ordinaire.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `mode` | <code>String as PropType&lt;"inline" &#124; "popover"&gt;</code> | `"inline"` | — |
| `activeCount` | `Number` | `0` | — |
| `label` | `String` | `undefined` | — |
| `showFooter` | `Boolean` | `true` | — |
| `disabled` | `Boolean` | `false` | — |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom-start"` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `apply` | — |
| `reset` | — |

### Rust

**Propriétés** — `FilterBar`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `mode` | `FilterBarMode` | `FilterBarMode::Inline` | Which standardized shape renders (Vue default `"inline"`). |
| `active_count` | `u32` | `0` | How many filters are currently active (drives the count badge). |
| `label` | `Option<String>` | `None` | Accessible name / trigger text (Vue default: the localized "Filters"). |
| `show_footer` | `bool` | `true` | popover mode: render the Apply/Reset footer. |
| `disabled` | `bool` | `false` | — |
| `placement` | `PopoverPlacement` | `PopoverPlacement::BottomStart` | Layer placement against the trigger (Vue default `"bottom-start"`). |
| `open` | `bool` | `false` | popover mode: the panel's visibility (Vue: the local `open` ref). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: the local `open` writes). |
| `on_apply` | `Option<EventHandler<()>>` | `None` | The Apply verb in the footer (Vue: the `apply` emit). |
| `on_reset` | `Option<EventHandler<()>>` | `None` | The reset verb (inline actions column / popover footer; Vue: `reset`). |
| `children` | `Element` | `(empty)` | The consumer's own field controls (Vue: the default slot). |

<!-- api:end -->

## Accessibilité

- La forme en ligne est un **repère de recherche** : `role="search"` nommé par `label`. Passez un libellé qui dit ce qui est filtré (« Ledger filters »), pas un « Filters » générique, pour que la liste des repères soit navigable.
- Le déclencheur du popover est un vrai bouton libellé par `label`, et il porte `aria-haspopup="dialog"` et un `aria-expanded` vivant, pour que l'état de divulgation soit toujours énoncé. Dans la forme Rust les mêmes attributs voyagent sur le bouton ; il n'y a pas d'`aria-controls` d'aucun côté (le panneau n'a pas d'id stable) — donnez au panneau un titre libellé s'il en a besoin.
- La puce de compte est du texte (`2`) dans le déclencheur ou la colonne d'actions ; elle n'a pas de libellé propre, donc dites « 2 filters active » dans le `label` du bouton si le chiffre seul est ambigu.
- Le verbe Réinitialiser est `disabled` à zéro plutôt que caché — un contrôle qui apparaît et disparaît est plus dur à trouver qu'un contrôle qui grise. Gardez ce comportement si vous fabriquez la colonne d'actions à la main.
- Le pied Appliquer / Réinitialiser n'appartient qu'à la forme popover ; la forme en ligne n'a pas de pied, donc une barre en ligne qui valide en direct n'a besoin d'aucun verbe supplémentaire.
- Les champs dans la barre sont à vous : libellez-les (`ariaLabel` sur les inputs de la bibliothèque), et gardez l'ordre du DOM des champs comme l'ordre de lecture que vous voulez.

## Composants associés

- [FilterTrigger](./filter-trigger.md) — le même panneau derrière un bouton d'icône d'en-tête, avec un point de coin au lieu d'un compte.
- [FilterPanel](./filter-panel.md) — les lignes de condition qu'une barre en ligne peut tenir dans son slot de champs.
- [FilterChip](./filter-chip.md) — le déclencheur de puce d'une seule facette, pour une bande de facettes à côté de la barre.
- [SearchTrigger](./search-trigger.md) — le jumeau mot-clé du déclencheur, pour les pages qui recherchent aussi.
- [Table](./table.md) — le registre que la barre restreint.
