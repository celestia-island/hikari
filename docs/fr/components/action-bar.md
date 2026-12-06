---
title: Barre d'actions
icon: bolt
component:
  layer: layer3
  group: page-scaffold
  order: 430
  vue: HkActionBar
  rust: ActionBar
---

# ActionBar Barre d'actions

`HkActionBar` est le plus petit composant de la bibliothèque et celui qui a le moins d'opinions propres : il rend **un** `div.hk-action-bar` portant un `gap` en ligne et le slot par défaut, et rien d'autre. Il existe pour qu'une rangée d'actions ait une accroche de classe stable et une gouttière partagée sans que chaque hôte réinvente un conteneur flex — les boutons dedans sont les vôtres, l'espacement entre eux est le seul prop du composant.

Tout le composant Vue fait quinze lignes et tout le miroir Rust est un seul nœud `rsx!` ; il n'y a ni état, ni émission, ni variante, ni feuille de style. C'est tout l'intérêt : la barre n'a pas de feuille et n'ajoute aucun CSS, `hk-action-bar` est une accroche de classe pour les styles de l'hôte, et la seule affirmation visuelle du composant est `gap`.

- Une barre de boutons qui **apparaît au survol** d'une ligne est `HoverRevealAction` ; une barre qui vit dans l'en-tête d'une carte est le slot `actions` de `SectionCard`.
- Le groupe d'actions au niveau de la page, avec slots, ordre et moteur de rendu, est `useActionBar` plus `ActionBarRenderer` — un système piloté par composable, pas ce conteneur.
- Un ancrage flottant unique au-dessus d'un canevas est `DockBar` ; un pied de lumières d'état est [ConnectionStatus](./connection-status.md).

## Importation

```tsx
import { HkActionBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ActionBarProps
use hikari_components::prelude::*; // rsx!, VNode
use hikari_components::theme::ActionBar; // the component fn itself
```

Le côté Vue exporte le composant sous deux graphies depuis le barillet — `HkActionBar` et l'alias hérité `HActionBar` — si bien que l'un ou l'autre nom se type. Le côté Rust est le plus délicat : `ActionBar` vit sous `theme::` et n'est **pas** réexporté à la racine de la crate, donc le nom du bloc de composant n'est pas dans la portée du seul `use hikari_components::*`. Dans un bloc `rsx!`, le correctif est un `use` au niveau du bloc avant l'appel, exactement comme l'écrit la barrière Rust de chaque exemple de cette page :

```rust
use hikari_components::theme::ActionBar;
rsx! { ActionBar { gap: "0.75rem".to_string(), children: rsx! { } } }
```

`ActionBarProps` **est** dans le prelude, donc seule la fonction se cache derrière `theme::`. Cette asymétrie vaut d'être connue avant qu'elle ne vous coûte une compilation : `use hikari_components::theme::ActionBar;` résout le composant, tandis qu'`ActionBarProps` continue de venir du prelude. (Vérifié sur ce worktree : la forme de barrière ci-dessus compile avec `docs_fences.py check-rust` ; écrire `theme::ActionBar { … }` comme bloc de composant ne compile pas — `rsx!` prend un identifiant nu comme balise.)

## La barre et son écart

`gap` est une `String` des deux côtés avec le même défaut, `"0.5rem"`, et elle est écrite **telle quelle** dans le style en ligne de l'élément — `gap:{gap}`, sans validation, sans conversion d'unité. Donc `gap: "1.5rem"`, `gap: "12px"` et `gap: "var(--space-8)"` fonctionnent tous (une propriété personnalisée CSS est une valeur d'écart valide), et une valeur que le navigateur ne comprend pas est écartée par le navigateur exactement comme elle le serait dans un attribut style écrit à la main.

La barre ne pose **pas** `display` elle-même — le style en ligne du composant est le `gap` et rien d'autre, et aucune règle `hk-action-bar` n'existe dans l'arbre Vue ni dans le miroir vendu. L'élément est donc un bloc ordinaire tant que *quelqu'un* ne le style pas : avec deux boutons dedans, ils s'empilent verticalement sous la mise en page en bloc par défaut, et seule une règle de l'hôte (ou un consommateur qui enveloppe la barre dans son propre habillage) produit une rangée. Ne supposez pas que « barre » signifie « rangée » à partir du composant seul ; ajoutez votre propre classe quand vous en avez besoin.

```hikari tsx
import { HkActionBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };

export default () => (
  <div style={frame}>
    <HkActionBar>
      <HkButton variant="secondary">Cancel</HkButton>
      <HkButton variant="primary">Save</HkButton>
    </HkActionBar>
  </div>
);
```

```hikari rust
use hikari_components::theme::ActionBar;
rsx! {
    div { style: "width:420px",
        ActionBar {
            gap: "0.75rem".to_string(),
            children: rsx! {
                button { "Cancel" }
                button { "Save" }
            },
        }
    }
}
```

La carte TSX utilise de vrais boutons de la bibliothèque ; la carte Rust utilise de simples éléments `<button>` parce que cette page porte sur le conteneur, et le balisage d'exemple du miroir reste au niveau du conteneur. Ce qui compte est la partie partagée : les deux cartes sont un seul `.hk-action-bar` avec un `gap:0.75rem` en ligne et deux enfants dedans.

## Un seul prop, et la règle de pass-through

`gap` est le seul prop déclaré des deux côtés, et le `children: Element` de Rust n'a pas de défaut — `children` omis panique plutôt que de rendre une barre vide : `` `children` is required but was not provided `` rather than rendering an empty bar. On the Vue side the default slot is optional and an empty slot renders an empty `.hk-action-bar` div vide avec le gap encore dessus, ce qui est une rangée de hauteur nulle inoffensive.

Parce que le composant ne déclare rien d'autre, **tout autre attribut passe à travers** : `class`, `id`, `role`, `aria-label`, `data-*` et les écouteurs d'événements atterrissent intacts sur le div racine. C'est la soupape d'échappement voulue pour ce composant — la barre n'a délibérément pas de feuille de style, donc le thème et le nommage sont du travail d'hôte et le passthrough est le seul canal.

```hikari tsx
import { HkActionBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "420px" };

export default () => (
  <div style={frame}>
    <HkActionBar gap="0.25rem" aria-label="Dialog actions">
      <HkButton variant="ghost" size="sm">Later</HkButton>
      <HkButton variant="primary" size="sm">Confirm</HkButton>
    </HkActionBar>
    <HkActionBar gap="1.5rem">
      <HkButton variant="secondary">Discard</HkButton>
      <HkButton variant="secondary">Duplicate</HkButton>
      <HkButton variant="primary">Publish</HkButton>
    </HkActionBar>
  </div>
);
```

```hikari rust
use hikari_components::theme::ActionBar;
rsx! {
    div { style: "display:grid;gap:12px;width:420px",
        ActionBar {
            gap: "0.25rem".to_string(),
            children: rsx! {
                button { "Later" }
                button { "Confirm" }
            },
        }
        ActionBar {
            gap: "1.5rem".to_string(),
            children: rsx! {
                button { "Discard" }
                button { "Duplicate" }
                button { "Publish" }
            },
        }
    }
}
```

**[D]** l'`aria-label` de la première carte n'existe qu'en Vue. Vue écrit l'`aria-label` non déclaré sur la racine par son passthrough normal, si bien que la barre peut être nommée — mais `role` n'est **pas** non déclaré au sens du type : `vue-tsc` rejette `<HkActionBar role="group">` avec `TS2322 ... Property 'role' does not exist on type ... HkActionBar`, parce que le type du composant JSX n'admet que les props déclarés. À l'exécution, l'attribut atteint encore le DOM ; seul le contrôle de type refuse qu'on l'écrive en TSX. Un groupe nommé a donc besoin de `role` appliqué hors du composant (un `div` d'enveloppe), des deux côtés. Le miroir déclare `gap` / `children` et rien d'autre — ni `class`, ni `style`, ni sac d'attributs — donc un hôte Rust ne peut ni nommer la barre ni lui attacher une classe par le composant. Si une page Rust a besoin du repère de groupe, enveloppez la barre dans un `div` qui porte `role` et `aria-label` ; la barre intérieure est inchangée.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `gap` | `String` | `"0.5rem"` | — |

### Rust

**Propriétés** — `ActionBar`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `gap` | `String` | `"0.5rem".to_string()` | Row gutter between the slotted actions (Vue default `"0.5rem"`). |
| `children` | `Element` | `(empty)` | The actions themselves (Vue: the default slot). |

<!-- api:end -->

## Accessibilité

- La barre est un simple `<div>` : ni rôle, ni repère, ni étape de tabulation, ni nom propre. L'ordre de focus est exactement l'ordre des boutons dedans, donc une barre de quatre actions fait quatre étapes et rien d'autre.
- La nommer relève de l'hôte, et `role` ne peut pas être posé sur le composant en TSX (voir « Un seul prop, et la règle de pass-through ») : enveloppez la barre dans un `div role="group" aria-label="Dialog actions"`, ou ne passez qu'`aria-label` et acceptez que la barre soit nommée sans être un groupe. Côté Rust, il n'y a aucun passthrough — l'enveloppe est la seule route.
- Rien dans le composant n'est visuellement caché, décoratif ou annoncé ; il n'y a ni icône, ni texte, ni région live. Ce qu'un lecteur d'écran dit quand le focus entre dans la barre est dit par les enfants.
- L'accès clavier est entièrement celui des enfants : la barre ne piège pas le focus, n'ajoute pas de navigation aux flèches et ne gère pas de tabindex mobile. Une barre d'outils qui veut une seule étape de tabulation et des flèches doit apporter ce comportement elle-même.
- Le style en ligne `gap` n'est que de la présentation et ne porte aucune sémantique pour les technologies d'assistance.

## Composants associés

- [ConnectionStatus](./connection-status.md) — l'autre conteneur `theme::` de cette couche : une bande de pied qui compose une pastille d'état plutôt qu'une rangée d'actions.
