---
title: Barre latérale de navigation
icon: panel-left
component:
  layer: layer2
  group: navigation
  order: 30
  vue: HkNavSidebar
  rust: NavSidebar
---

# NavSidebar Barre latérale de navigation

`HkNavSidebar` est la bande de navigation prête à l'emploi : donnez-lui une entrée par route d'application et il rend une ligne chacune, marque la ligne dont la route égale la route courante, et rapporte une pression comme événement de navigation avec la route cible. C'est le chemin le plus court d'un tableau de routes à une barre latérale qui fonctionne — les lignes sont des [NavItem](./nav-item.md), donc la bande hérite de cette grammaire de ligne, et le panneau autour est [Sidebar](./sidebar.md).

- Quand la navigation est la vôtre — groupes, en-têtes, pied, rail d'icônes qui se replie —, bâtissez les lignes directement avec [NavItem](./nav-item.md) dans [Sidebar](./sidebar.md) ; ce composant rend toujours une liste plate.
- Les routes de la bande se comparent comme de simples chaînes, donc il convient à un hôte qui possède son routage. Une trace d'ancêtres au-dessus de la page relève de [Breadcrumb](./breadcrumb.md).
- Deux de ses props ne font pas ce que leur nom suggère — `collapsed` ne change rien en Vue, et la forme Rust rend la bande sans le panneau. Les deux sont documentés ci-dessous plutôt que laissés à découvrir.

## Importation

```tsx
import { HkNavSidebar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // NavSidebar, NavSidebarItem
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

La forme Rust est une fonction ordinaire, `NavSidebar(NavSidebarProps { … })` ; le prop `navItems` de Vue y est `items`. Dans `rsx!`, chaque prop peut être omise, et une liste omise rend une bande vide.

## Éléments, la route active et les pastilles

Chaque entrée est `{ key, icon, label, route, disabled?, badge? }`. `icon` est un *nom* — l'une des vingt clés de la table d'icônes propre au composant (`chart`, `plug`, `bot`, `cpu`, `zap`, `folder`, `radio`, `monitor`, `box`, `link`, `key`, `shield`, `bar`, `gauge`, `mic`, `settings`, `panels`, `bell`, `share`, `manifest`) — et non le nom d'un composant de glyphe ; une clé hors de la table ne dessine aucune icône mais garde la cellule d'icône vide, pour que les libellés restent alignés.

`currentRoute` se compare à la `route` de chaque entrée par égalité de chaîne exacte : ni correspondance de préfixe, ni normalisation de barre finale, si bien que `/dashboard/` et `/dashboard` sont des routes différentes. Une pression émet `navigate` avec la route de l'entrée pressée — la bande ne change jamais elle-même la ligne active, donc c'est l'hôte qui décide si la route prend effet.

`badge` rend une petite pastille après le libellé, avec le nom accessible « ‹badge› pending » (« 3 pending »). Elle est sautée quand la chaîne de pastille est vide. En Vue, ce texte de libellé est de l'anglais codé en dur ; la forme Rust rend le même texte par le paquet de traduction (`components.hk.navSidebar.badgePending`, `"{badge} pending"`), si bien qu'un hôte peut le traduire là-bas.

```hikari tsx
import { HkNavSidebar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const items = [
  { key: "overview", icon: "chart", label: "Overview", route: "/dashboard", badge: "3" },
  { key: "connections", icon: "plug", label: "Connections", route: "/connections" },
  { key: "keys", icon: "key", label: "API keys", route: "/keys" },
  { key: "billing", icon: "gauge", label: "Billing", route: "/billing", disabled: true },
  { key: "mystery", icon: "nope", label: "Unknown icon key", route: "/mystery" },
];
const frame: CSSProperties = { width: "224px" };

export default () => (
  <div style={frame}>
    <HkNavSidebar navItems={items} currentRoute="/dashboard" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:224px",
        NavSidebar {
            items: vec![
                NavSidebarItem { key: "overview".to_string(), icon: "chart".to_string(), label: "Overview".to_string(), route: "/dashboard".to_string(), badge: Some("3".to_string()), ..Default::default() },
                NavSidebarItem { key: "connections".to_string(), icon: "plug".to_string(), label: "Connections".to_string(), route: "/connections".to_string(), ..Default::default() },
                NavSidebarItem { key: "keys".to_string(), icon: "key".to_string(), label: "API keys".to_string(), route: "/keys".to_string(), ..Default::default() },
                NavSidebarItem { key: "billing".to_string(), icon: "gauge".to_string(), label: "Billing".to_string(), route: "/billing".to_string(), disabled: true, ..Default::default() },
                NavSidebarItem { key: "mystery".to_string(), icon: "nope".to_string(), label: "Unknown icon key".to_string(), route: "/mystery".to_string(), ..Default::default() },
            ],
            current_route: "/dashboard".to_string(),
        }
    }
}
```

## Le panneau, et pourquoi `collapsed` ne fait rien

En Vue, la bande est montée dans `<HSidebar width="224px">` : l'habillage du panneau, le corps défilant et la bordure sont ceux de [Sidebar](./sidebar.md), et ce composant ne fournit que le `<nav>` et ses lignes. Cette largeur est un littéral du composant, donc la bande fait toujours 224 px de large dans la colonne que l'hôte lui donne.

`collapsed` est déclaré sur ce composant puis jamais transmis au panneau — le rendu de Vue passe `width` et rien d'autre. La bande reste donc en pleine largeur avec ses libellés visibles quoi que dise le drapeau, et la forme Rust garde le prop pour la parité de surface et reproduit le même rendu au lieu d'inventer une disposition repliée que la forme Vue ne peut pas montrer. Pour obtenir un rail d'icônes, utilisez le rail propre à [Sidebar](./sidebar.md) (ses props `collapsible` / `collapsed`), ou bâtissez les lignes vous-même.

La forme Rust ne rend **pas** le panneau : le `Sidebar` de la crate est un composant natif de la crate Rust (l'original d'avant le miroir), donc un miroir de `HkSidebar` n'est pas disponible pour composer encore. `NavSidebar` rend exactement la bande `<nav>` que Vue niche dans le panneau et laisse le panneau à l'hôte, exportant la largeur qu'il doit utiliser comme `nav_sidebar_panel_width()` (`"224px"`).

```hikari tsx
import { HkNavSidebar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const items = [
  { key: "overview", icon: "chart", label: "Overview", route: "/dashboard" },
  { key: "settings", icon: "settings", label: "Settings", route: "/settings" },
];
const frame: CSSProperties = { display: "grid", gap: "16px", width: "224px" };

export default () => (
  <div style={frame}>
    <HkNavSidebar navItems={items} currentRoute="/dashboard" />
    <HkNavSidebar navItems={items} currentRoute="/dashboard" collapsed />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:224px",
        NavSidebar {
            items: vec![
                NavSidebarItem { key: "overview".to_string(), icon: "chart".to_string(), label: "Overview".to_string(), route: "/dashboard".to_string(), ..Default::default() },
                NavSidebarItem { key: "settings".to_string(), icon: "settings".to_string(), label: "Settings".to_string(), route: "/settings".to_string(), ..Default::default() },
            ],
            current_route: "/dashboard".to_string(),
        }
        NavSidebar {
            items: vec![
                NavSidebarItem { key: "overview".to_string(), icon: "chart".to_string(), label: "Overview".to_string(), route: "/dashboard".to_string(), ..Default::default() },
                NavSidebarItem { key: "settings".to_string(), icon: "settings".to_string(), label: "Settings".to_string(), route: "/settings".to_string(), ..Default::default() },
            ],
            current_route: "/dashboard".to_string(),
            collapsed: true,
        }
    }
}
```

Les deux lignes ci-dessus sont identiques à dessein : `collapsed` est inerte des deux côtés.

## Icônes, et les deux vocabulaires

Vue résout la clé d'icône de chaque entrée en un composant lucide, donc la bande peint ce que ce jeu porte. Le miroir Rust résout les mêmes vingt clés sur l'énumération `MdiIcon` volontairement minimale de la crate : neuf sont des équivalents exacts (`zap`, `mic`, `settings`, `panels`, `bell`, `box`, `chart`, `bar`, `manifest`) et les onze autres sont le glyphe le plus proche dont dispose l'ensemble minimal — `plug` est une flèche à double sens, `folder` un livre ouvert, `radio` une flèche à droite, `monitor` une séparation en colonnes, `link` une branche, `key` une étiquette, `shield` un cercle de coche, `share` un agrandissement horizontal, et `cpu` / `bot` un cube et une bulle de discussion. Une clé inconnue est un échec des deux côtés et laisse la cellule d'icône vide. `nav_sidebar_icon(key)` est la correspondance pure si un hôte doit placer le même glyphe ailleurs.

```hikari tsx
import { HkNavSidebar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const items = [
  { key: "chart", icon: "chart", label: "Overview", route: "/" },
  { key: "plug", icon: "plug", label: "Connections", route: "/connections" },
  { key: "folder", icon: "folder", label: "Exports", route: "/exports" },
  { key: "bell", icon: "bell", label: "Notifications", route: "/notifications" },
];
const frame: CSSProperties = { width: "224px" };

export default () => (
  <div style={frame}>
    <HkNavSidebar navItems={items} currentRoute="/connections" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:224px",
        NavSidebar {
            items: vec![
                NavSidebarItem { key: "chart".to_string(), icon: "chart".to_string(), label: "Overview".to_string(), route: "/".to_string(), ..Default::default() },
                NavSidebarItem { key: "plug".to_string(), icon: "plug".to_string(), label: "Connections".to_string(), route: "/connections".to_string(), ..Default::default() },
                NavSidebarItem { key: "folder".to_string(), icon: "folder".to_string(), label: "Exports".to_string(), route: "/exports".to_string(), ..Default::default() },
                NavSidebarItem { key: "bell".to_string(), icon: "bell".to_string(), label: "Notifications".to_string(), route: "/notifications".to_string(), ..Default::default() },
            ],
            current_route: "/connections".to_string(),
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
| `navItems` | `Array as PropType<NavItem[]>` | — | ✓ |
| `currentRoute` | `String` | — | ✓ |
| `collapsed` | `Boolean` | `false` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `navigate` | — |

### Rust

**Propriétés** — `NavSidebar`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `items` | `Vec<NavSidebarItem>` | `[]` | Vue: `navItems` (required upstream; an empty list renders an empty band). |
| `current_route` | `String` | `""` | Vue: `currentRoute` (required upstream) — the row whose `route` equals it is the active one. |
| `collapsed` | `bool` | `false` | Vue: `collapsed` — see the header delta: declared upstream and never threaded into the panel, so it changes nothing in the render. |
| `on_navigate` | `Option<EventHandler<String>>` | `None` | The `navigate` emit (Vue: `emits: ["navigate"]`, payload `route`). |
| `class` | `String` | `""` | Host class for the band (Vue: attribute fallthrough on `<nav>`). |

<!-- api:end -->

## Accessibilité

- La bande est un repère `<nav>`. Elle ne porte aucun nom accessible propre des deux côtés, et ses lignes sont des boutons plutôt que des liens, donc « naviguer » est une pression sur un bouton qui change ensuite la page : les technologies d'assistance ne l'annoncent pas comme une navigation entre pages.
- La ligne active est marquée visuellement et par `data-active`, mais pas par `aria-current` — cet attribut appartient à la branche `to` de [NavItem](./nav-item.md), que cette bande n'utilise pas. La route courante n'est donc qu'un changement de couleur et de graisse.
- Une entrée `disabled` rend un bouton nativement désactivé, si bien qu'il est sauté par l'ordre de tabulation et annoncé comme désactivé. (Dans les branches d'ancre de [NavItem](./nav-item.md), le même drapeau garde la ligne focalisable.)
- La pastille ne porte aucun `aria-hidden` ; son nom accessible (« 3 pending ») vient de l'`aria-label` de la pastille, donc le compte est lu après le libellé plutôt que comme une partie de lui.
- La forme Rust ne fournit que le `<nav>` et ses lignes : le repère dans lequel l'hôte l'enveloppe, et le comportement de défilement et de focus propre au panneau, sont la responsabilité de l'hôte.

## Composants associés

- [NavItem](./nav-item.md) — la ligne unique dont cette bande est faite, avec son groupe accordéon et ses formes d'ancre.
- [Sidebar](./sidebar.md) — le panneau et le rail d'icônes dans lesquels la bande Vue est montée.
- [SidebarRailToggle](./sidebar-rail-toggle.md) — le contrôle circulaire qui replie un panneau en son rail d'icônes.
- [Breadcrumb](./breadcrumb.md) — la trace au-dessus de la page, pour la hiérarchie plutôt que pour la navigation de l'application.
- [ModalBreadcrumb](./modal-breadcrumb.md) — la bande de chaîne de fenêtres, quand la navigation en question est la pile de surcouches ouvertes.
