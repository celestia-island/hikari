---
title: NavItem Élément de navigation
icon: square-chevron-right
component:
  layer: layer2
  group: navigation
  order: 20
  vue: HkNavItem
  rust: NavItem
---

# NavItem Élément de navigation

`HkNavItem` est une ligne d'une liste de navigation — et il choisit son élément d'après ce qu'*est* la ligne : un `<button>` pour une action dans la page, un `<a>` pour une destination, ou un groupe accordéon dont les enfants sont des liens de fragment. Les trois branches partagent une seule grammaire de ligne (jetons métriques de la feuille d'éléments de menu de la bibliothèque), si bien qu'une barre latérale faite de ces lignes garde une hauteur, une cellule d'icône et un voile au survol uniques, quel que soit ce que chaque ligne lie.

- Une ligne est une destination ou un groupe. La bande qui empile les lignes en barre latérale d'application, règle la route active à votre place et émet un événement de navigation est [NavSidebar](./nav-sidebar.md).
- Le panneau défilant dans lequel vit une pile de lignes est [Sidebar](./sidebar.md) ; cette page ne couvre que la ligne.
- Le chevron de queue est le chevron droit du jeu d'icônes de la bibliothèque et tourne d'un quart de tour quand un groupe s'ouvre ; le contrôle de groupe est la ligne elle-même, pas un bouton révélateur séparé.

## Importation

```tsx
import { HkNavItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // NavItem, NavItemChild, NavItemKind
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon, EventHandler, MouseEvent
```

La forme Rust est une fonction ordinaire, `NavItem(NavItemProps { … })`. Dans `rsx!`, chaque prop peut être omise. Le miroir renomme le prop tableau `children` de Vue en `sub_items` — `children` garde son sens de slot (le slot par défaut de Vue) — et il déplace deux morceaux d'état interne à Vue sur des props, ce qui fait l'objet de la troisième section ci-dessous.

## Quel élément une ligne rend

La branche est décidée dans un ordre fixe : une liste non vide de lignes enfants l'emporte sur `to`, `to` l'emporte sur `href`, et une ligne sans aucun des trois est un simple bouton. La branche compte au-delà du balisage :

- la branche `to` porte `aria-current="page"` tant que `active` est vrai, la branche `href` non ;
- les deux branches d'ancre émettent `click`, et une ancre désactivée garde sa forme `href` mais est atténuée et avale la pression (`aria-disabled` plus la barrière de la feuille de style), tandis qu'un bouton désactivé porte l'attribut natif `disabled` et est donc sauté par l'ordre de tabulation ;
- la branche groupe rend un `div` d'enveloppe autour de son bouton, et les enfants n'existent que tant que le groupe est ouvert.

Tout `to` / `href` passe par la liste blanche d'URL de la bibliothèque (`http:`, `https:`, `mailto:`, `tel:`, les chemins enracinés à `/`, les fragments `#` et `./` / `../` passent ; tout le reste devient l'inerte `"#"`). Les lignes enfants sont l'exception : elles mènent toujours à `#<child.id>` dans le même document, parce qu'un fragment ne peut pas porter de schéma.

```hikari tsx
import { HkNavItem } from "@celestia-island/hikari";
import { Cable, LayoutDashboard } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", maxWidth: "240px" };

export default () => (
  <div style={list}>
    <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }}>
      Overview
    </HkNavItem>
    <HkNavItem href="https://example.com/docs">Docs</HkNavItem>
    <HkNavItem disabled v-slots={{ icon: () => <Cable size={16} /> }}>
      Connections
    </HkNavItem>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:4px;max-width:240px",
        NavItem {
            active: true,
            to: Some("/dashboard".to_string()),
            icon_slot: Some(rsx! { Icon { icon: MdiIcon::ViewDashboard, size: 16 } }),
            "Overview"
        }
        NavItem {
            href: Some("https://example.com/docs".to_string()),
            "Docs"
        }
        NavItem {
            disabled: true,
            icon_slot: Some(rsx! { Icon { icon: MdiIcon::SwapHorizontal, size: 16 } }),
            "Connections"
        }
    }
}
```

## Les slots d'icône et de libellé

Le contenu de la ligne est deux slots, chacun enveloppé dans son propre span seulement quand il porte quelque chose : `icon` pour le glyphe de tête et `default` pour le libellé. La feuille de style possède la cellule d'icône (16 px) et tronque le libellé, si bien qu'un long nom se tronque au lieu d'élargir la ligne.

Une ligne enfant a une troisième cellule propre : `badge`, une petite pastille poussée à la fin en ligne. La pastille n'existe que sur les lignes enfants — le `NavItemChild` de Vue est le seul endroit où elle est lue — donc une ligne de premier niveau qui a besoin d'un compte le met dans le slot de libellé.

Dans le miroir Rust, l'icône est un `MdiIcon` typé plutôt qu'un composant, et `icon_slot: Some(empty_vnode())` garde délibérément une cellule d'icône vide, ce qui est le comportement du test de présence de slot de Vue quand la fonction de slot ne rend rien.

```hikari tsx
import { HkNavItem } from "@celestia-island/hikari";
import { FolderOpen, Layers } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", maxWidth: "240px" };

export default () => (
  <div style={list}>
    <HkNavItem
      children={[
        { id: "alpha", label: "Alpha", active: true, badge: "3" },
        { id: "beta", label: "Beta" },
      ]}
    >
      Environments
    </HkNavItem>
    <HkNavItem v-slots={{ icon: () => <FolderOpen size={16} /> }}>Exports</HkNavItem>
    <HkNavItem v-slots={{ icon: () => <Layers size={16} /> }}>A label long enough to be truncated by the row</HkNavItem>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:4px;max-width:240px",
        NavItem {
            sub_items: vec![
                NavItemChild { id: "alpha".to_string(), label: "Alpha".to_string(), active: true, badge: Some("3".to_string()), ..Default::default() },
                NavItemChild { id: "beta".to_string(), label: "Beta".to_string(), ..Default::default() },
            ],
            "Environments"
        }
        NavItem {
            icon_slot: Some(rsx! { Icon { icon: MdiIcon::BookOpen, size: 16 } }),
            "Exports"
        }
        NavItem {
            icon_slot: Some(rsx! { Icon { icon: MdiIcon::Layers, size: 16 } }),
            "A label long enough to be truncated by the row"
        }
    }
}
```

## Le groupe accordéon, et les deux façons de le piloter

En Vue, l'état ouvert d'un groupe accordéon est privé : le composant garde une `ref` `expanded` qui démarre fermée, le bouton du groupe la bascule, et les lignes enfants apparaissent dans le groupe. Rien à l'extérieur ne peut lire l'état, et aucun événement ne rapporte la bascule — la pression du bouton n'atteint pas non plus l'émission `click` (le gestionnaire propre au groupe s'exécute au lieu de celui de la ligne). Un hôte qui doit savoir si un groupe est ouvert ne peut donc pas l'obtenir de ce composant en Vue ; il re-rend le groupe avec sa propre liste d'enfants, ou utilise son propre balisage d'accordéon.

Le miroir Rust ne peut pas garder cet état dans le composant — les hooks de corps de composant du framework sont limités au rendu — donc il expose le drapeau comme prop contrôlé : `expanded` dit si le groupe se rend ouvert, et une pression appelle `on_toggle` avec la valeur qu'elle *prendrait* (`!expanded`). L'hôte stocke le drapeau et le renvoie. Deux autres écarts du miroir découlent de la même contrainte : Vue teste la présence du tableau d'enfants, donc un `[]` vide rend encore l'enveloppe d'accordéon, tandis que le miroir teste la vacuité (un `Vec` Rust ne peut pas distinguer « absent » de « vide ») ; et le glyphe de flèche est le balisage de l'icône de la bibliothèque monté sur un hôte inerte à la peinture, ce qui est un détail de rendu plutôt que de comportement.

Comme le miroir ne possède aucun état, un `NavItem` avec des `sub_items` et `expanded: false` rend l'enveloppe repliée et aucun enfant dans la capture ci-dessous — le chevron est la seule différence visible entre les deux lignes jusqu'à ce qu'un hôte bascule le drapeau.

```hikari tsx
import { HkNavItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", maxWidth: "240px" };

export default () => (
  <div style={list}>
    <HkNavItem
      children={[
        { id: "alpha", label: "Alpha", active: true, badge: "3" },
        { id: "beta", label: "Beta" },
      ]}
    >
      Environments
    </HkNavItem>
    <HkNavItem children={[]}>An empty group still renders the shell</HkNavItem>
  </div>
);
```

```hikari rust
let toggles = EventHandler::new(|_expanded: bool| {});

rsx! {
    div { style: "display:grid;gap:4px;max-width:240px",
        NavItem {
            sub_items: vec![
                NavItemChild { id: "alpha".to_string(), label: "Alpha".to_string(), active: true, badge: Some("3".to_string()), ..Default::default() },
                NavItemChild { id: "beta".to_string(), label: "Beta".to_string(), ..Default::default() },
            ],
            expanded: true,
            on_toggle: Some(toggles.clone()),
            "Environments"
        }
        NavItem {
            sub_items: vec![
                NavItemChild { id: "alpha".to_string(), label: "Alpha".to_string(), active: true, badge: Some("3".to_string()), ..Default::default() },
                NavItemChild { id: "beta".to_string(), label: "Beta".to_string(), ..Default::default() },
            ],
            on_toggle: Some(toggles.clone()),
            "Environments (collapsed)"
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
| `active` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `to` | `String` | `undefined` | — |
| `href` | `String` | `undefined` | — |
| `children` | `Array as PropType<NavItemChild[]>` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**Propriétés** — `NavItem`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `active` | `bool` | `false` | Vue: `active` (the row is the current route). |
| `disabled` | `bool` | `false` | Vue: `disabled`. |
| `to` | `Option<String>` | `None` | Vue: `to` — the route target; renders an anchor that also carries `aria-current="page"` while active. |
| `href` | `Option<String>` | `None` | Vue: `href` — a link target without `aria-current`. |
| `sub_items` | `Vec<NavItemChild>` | `[]` | Vue: the `children` ARRAY prop — the child rows of the accordion branch (see the header delta on the rename). |
| `expanded` | `bool` | `false` | The accordion flag (Vue: the local `expanded` ref); controlled here. |
| `icon_slot` | `Option<Element>` | `None` | The icon slot (Vue: `slots.icon`). |
| `children` | `Element` | `(empty)` | The default slot (Vue: `slots.default`, the row label). |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | The `click` emit (Vue: `emits: { click }`). |
| `on_toggle` | `Option<EventHandler<bool>>` | `None` | The accordion toggle; it fires with the NEW value (Vue's group button flips its own ref instead of emitting). |
| `class` | `String` | `""` | Fallthrough host class (Vue: the `class` attr merge on the branch root). |

<!-- api:end -->

## Accessibilité

- L'élément suit le travail de la ligne, donc la sémantique native vient gratuitement : un bouton se presse avec Entrée ou Espace, un lien se suit avec Entrée, et l'état désactivé atteint les technologies d'assistance par `disabled` (bouton) ou `aria-disabled` (ancre).
- `active` sur une ligne `to` ajoute `aria-current="page"`. Le même `active` sur une ligne `href` ou un simple bouton ne change que le visuel — ces branches n'ont aucune sémantique de page courante — donc une ligne qui marque l'emplacement courant devrait être bâtie avec `to`.
- Le bouton du groupe est un `<button type="button">` libellé par son slot de libellé, et le chevron est tourné par une classe plutôt qu'annoncé ; le bouton ne porte pas d'`aria-expanded` dans aucune des deux formes, donc l'état ouvert/fermé d'un groupe accordéon n'est aujourd'hui que visuel.
- L'anneau de focus est dessiné dans la boîte propre à la ligne (`outline-offset: -2px`), ce qui le garde visible pour les lignes enfants qui reposent dans le bloc d'enfants en retrait.
- Une ancre désactivée reste dans l'ordre de tabulation même si elle ne peut pas être suivie ; un bouton désactivé n'y est pas. Choisissez la branche délibérément quand une ligne est indisponible plutôt qu'inatteignable.

## Composants associés

- [NavSidebar](./nav-sidebar.md) — la bande prête à l'emploi de ces lignes, avec correspondance de route et un événement de navigation.
- [Sidebar](./sidebar.md) — le panneau défilant qui tient une pile de lignes, avec un rail d'icônes facultatif.
- [Breadcrumb](./breadcrumb.md) — la trace horizontale, pour la hiérarchie au-dessus de la page plutôt que pour la navigation en son sein.
- [SidebarRailToggle](./sidebar-rail-toggle.md) — le contrôle circulaire qui replie un panneau de lignes en son rail d'icônes.
