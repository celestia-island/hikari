---
title: PersistentToastGroup Groupe de notifications persistantes
icon: messages-square
component:
  layer: layer2
  group: popovers
  order: 210
  vue: HkPersistentToastGroup
  rust: PersistentToastGroup
---

# PersistentToastGroup Groupe de notifications persistantes

`HkPersistentToastGroup` est la rangée de puces [PersistentToast](./persistent-toast.md) d'une barre d'habillage : elle rend les `maxVisible` premiers enfants dans l'ordre de l'appelant et replie le reste en un compteur passif « +N ». Elle ne possède ni état ni minuteur propre — chaque puce garde sa carte de détail et sa propre vie.

- Recourez-y quand une barre a de la place pour une ou deux puces d'état mais que la page peut porter plusieurs conditions à la fois (trois tâches en chargement, plusieurs défauts amont).
- Le compteur de débordement est du **texte passif** : ce n'est pas un bouton et il n'ouvre rien. Un hôte qui veut atteignables les puces cachées les place ailleurs (un popover d'état, une page de détail) — le groupe ne le fera pas.
- Une puce, sans débordement, est un simple [PersistentToast](./persistent-toast.md) ; cette enveloppe ne gagne sa place que lorsque le compte peut dépasser le budget.

## Importation

```tsx
import { HkPersistentToast, HkPersistentToastGroup } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PersistentToastGroup, PersistentToast, PersistentToastTone, use_portal
                                   // PERSISTENT_TOAST_GROUP_MAX_VISIBLE, persistent_toast_group_split
use hikari_components::prelude::*; // PersistentToastGroupProps, rsx!, VNode
```

Le composant Vue est exporté comme `HkPersistentToastGroup` ainsi que `HPersistentToastGroup`. La forme Rust est `PersistentToastGroup(PersistentToastGroupProps { … })`.

Une puce dans le groupe qui porte une carte `detail` panique hors d'un `PortalProvider` : le chemin d'ouverture de la carte appelle `use_portal()`, qui fait un `expect()` sur le contexte du fournisseur. Les barrières ici montrent des puces sans carte. Donnez à une puce interactive un fournisseur ancêtre : dans un vrai hôte, le fournisseur est monté une fois à la racine, si bien que toute puce en dessous hérite du contexte dans le vrai code. Ce fournisseur n'a pas de structure de props à épeler dans une barrière ici (voir [PortalProvider](./portal-provider.md)).

## La tranche et le compteur

`maxVisible` vaut `3` par défaut. La séparation est l'arithmétique d'une ligne : `visible = children.slice(0, Math.max(0, props.maxVisible))`, `extra = children.length - visible.length`, et le compteur ne se rend que quand `extra > 0`. Un budget de `0` cache chaque puce et les compte toutes. Les enfants cachés sont **démontés**, pas seulement masqués : leurs cartes de survol et leurs minuteurs sont leur état propre et meurent avec le vnode, si bien qu'une puce qui revient dans la fenêtre repart de zéro.

```hikari tsx
import { HkPersistentToast, HkPersistentToastGroup } from "@celestia-island/hikari";

export default () => (
  <HkPersistentToastGroup maxVisible={2}>
    <HkPersistentToast tone="loading" label="Loading stats" />
    <HkPersistentToast tone="warning" label="Upstream fault" />
    <HkPersistentToast tone="info" label="Queued" />
  </HkPersistentToastGroup>
);
```

```hikari rust
rsx! {
    div {
        PersistentToastGroup {
            max_visible: 2,
            items: vec![
                rsx! {
                    PersistentToast { tone: PersistentToastTone::Loading, label: "Loading stats".to_string() }
                },
                rsx! {
                    PersistentToast { tone: PersistentToastTone::Warning, label: "Upstream fault".to_string() }
                },
                rsx! {
                    PersistentToast { tone: PersistentToastTone::Info, label: "Queued".to_string() }
                },
            ],
        }
    }
}
```

Trois puces, un budget de deux : les deux cartes montrent la puce de chargement, la puce d'avertissement et **+1**. La troisième puce n'est pas dans le document — sa carte ne pourrait jamais s'ouvrir, donc il n'y a rien à survoler.

## Ce que le miroir ne peut pas copier

> **Écarts Rust, déclarés dans la source.** Vue prend les vnodes du slot par défaut ; un composant Rust n'a pas de slot, donc les puces arrivent comme `items: Vec<Element>`. Ce changement est visible à deux endroits : le groupe ne peut pas atteindre un enfant pour le lire ou le réécrire, et un élément vide **compte** quand même dans le débordement — Vue filtre les vnodes de commentaire avant la découpe, donc ne passez que de vraies puces. L'autre moitié du « démonté » (démonter l'instance d'une puce cachée) disparaît aussi, parce que la découpe est toute l'éviction ici.

Le côté Rust exporte aussi l'arithmétique comme `persistent_toast_group_split(total, max_visible) -> (usize, usize)` et le budget par défaut comme `PERSISTENT_TOAST_GROUP_MAX_VISIBLE`, pour qu'un hôte qui a besoin des mêmes nombres pour sa propre mise en page puisse les demander au lieu de les recalculer. Le défaut de Vue n'est lu que depuis la déclaration du prop.

```hikari rust
rsx! {
    div {
        PersistentToastGroup {
            max_visible: 3,
            items: vec![
                rsx! {
                    PersistentToast {
                        tone: PersistentToastTone::Loading,
                        label: "Loading stats".to_string(),
                    }
                },
                rsx! {
                    PersistentToast {
                        tone: PersistentToastTone::Loading,
                        label: "Importing events".to_string(),
                    }
                },
            ],
        }
    }
}
```

Deux puces dans le budget par défaut de trois : pas de compteur, juste les icônes et les libellés. La carte Rust est la même image fixe que rend la carte Vue — le groupe n'ajoute aucun habillage propre au-delà de `span.hk-persistent-toast-group`.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `maxVisible` | `Number as PropType<number>` | `3` | — |

### Rust

**Propriétés** — `PersistentToastGroup`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `max_visible` | `usize` | `3` | How many chips stay visible before the "+N" counter takes over. |
| `items` | `Vec<Element>` | `[]` | The chips, in caller order (Vue: the default slot). |

<!-- api:end -->

## Accessibilité

- Le groupe lui-même ne porte ni rôle ni région live : c'est un `span` de mise en page. Chaque puce garde son propre `role="status"` + `aria-live="polite"`, si bien qu'un changement de libellé sur une puce visible est encore annoncé une fois.
- Le compteur « +N » est du texte ordinaire et n'est **pas** annoncé comme une mise à jour — une puce qui disparaît dans le débordement change le compteur en silence. Si le compte compte, mettez-le dans le texte propre à la barre ou dans une région live que l'hôte possède.
- Cacher des puces les retire à la fois de l'arbre d'accessibilité et de l'ordre de tabulation, parce qu'elles sont démontées plutôt que rognées visuellement.
- Le groupe n'ajoute aucune étape de tabulation ; les seules choses focalisables à l'intérieur sont les puces interactives elles-mêmes.

## Composants associés

- [PersistentToast](./persistent-toast.md) — la puce que cette rangée dispose.
- [Toast](./toast.md) — la pile d'angle transitoire, quand l'état n'a pas sa place dans une barre.
- [BlockingToast](./blocking-toast.md) — l'invite qui attend une réponse.
