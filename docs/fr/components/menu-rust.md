---
title: Menu (Rust)
icon: square-menu
component:
  layer: layer2
  group: menus-tabs
  order: 40
  rust: Menu
  rust_parts: [MenuItem, SubMenu]
---

# Menu (Rust) Menu (Rust)

`Menu` est l'ancien conteneur de menu de la crate Rust : un `<ul role="menu">` dont la liste de classes vient de la palette (`hk-menu`, plus les marqueurs inline / mode / compact / popover) et dont les enfants sont des lignes. `MenuItem` est une ligne et `SubMenu` un groupe de lignes repliable. Cette page documente un **composant natif de la crate Rust (l'original d'avant le miroir)** — elle garde les pages Rust existantes compilables ; les nouvelles surfaces devraient utiliser le menu Vue, [HkMenu](./menu.md).

`MenuItem` et `SubMenu` n'ont pas de page propre ; ils sont documentés ici avec le conteneur qui les met en contexte.

- Le nom partagé est le piège. [HkMenu](./menu.md) est un menu en cascade réservé à Vue, bâti sur la surface déroulante ; ce `Menu` est une liste Rust en ligne avec ses propres composants de ligne, et **rien en Vue ne le mire**.
- Recourez-y pendant la migration d'une page Rust qui rend déjà cette forme : une liste statique, toujours visible, d'actions ou de liens. Pour un menu qui s'ouvre depuis un déclencheur, utilisez le [HkMenu](./menu.md) de Vue ; pour un conteneur de menu sans lignes propres, le [MenuPanel](./menu-panel.md) actuel.
- Le sous-état dont un menu vivant a besoin — quelle ligne est active, quel groupe est ouvert — est refermé dans ces composants ; l'hôte n'en voit rien. Lisez la troisième section avant de compter sur la sélection.

## Importation

```rust
use hikari_components::*;          // Menu, MenuItem, SubMenu, MenuMode, MenuItemHeight
use hikari_components::prelude::*; // MenuProps, MenuItemProps, SubMenuProps, rsx!, VNode, Icon, MdiIcon
```

Chacun est une fonction ordinaire prenant sa structure de props : `Menu(MenuProps { … })`, `MenuItem(MenuItemProps { … })`, `SubMenu(SubMenuProps { … })`. Les trois structures de props sont dans le prelude ; `MenuMode` et `MenuItemHeight` ne le sont pas. Chaque champ a un défaut sauf `MenuItem::height` et `SubMenu::height` — ces deux ne déclarent aucun `#[default]`, donc un bloc `rsx!` pour une ligne doit nommer une hauteur (`MenuItemHeight::Default` ou l'une des deux variantes de densité).

`Menu` et `SubMenu` prennent tous deux un élément `children`. Écrivez-le **nu** (`children: rsx! { … }`) sur `Menu` et sur `SubMenu` ; un `Some(…)` autour de l'un ou de l'autre est une erreur de type.

## Le conteneur, les modes et la densité

`Menu` bâtit une seule liste de classes sur son `<ul>` : `hk-menu`, `hk-menu-inline` quand `inline`, la classe de mode (`hk-menu-vertical` par défaut, `hk-menu-horizontal` sous `MenuMode::Horizontal`), `hk-menu-compact` quand `compact`, `hk-menu-popover` quand `in_popover`, puis `class`. Le `<ul>` porte `role="menu"` et rend `children` tel quel — le conteneur n'ajoute ni ligne, ni séparateur, ni titre propre.

`default_active` amorce un signal que nulle ligne ne lit, `mode` et `compact` sont les deux commutateurs de présentation, et `glow` / `in_popover` ne voyagent que par un contexte que lit `MenuItem` (voir ci-dessous). `on_select` est déclaré et jamais appelé : aucune ligne ne lui rapporte de sélection.

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        Menu {
            default_active: "inbox".to_string(),
            inline: true,
            children: rsx! {
                MenuItem {
                    item_key: "inbox".to_string(),
                    icon: Some(rsx! { Icon { icon: MdiIcon::Mail, size: 16 } }),
                    children: rsx! { span { "Inbox" } },
                }
                MenuItem {
                    item_key: "starred".to_string(),
                    icon: Some(rsx! { Icon { icon: MdiIcon::Star, size: 16 } }),
                    children: rsx! { span { "Starred" } },
                }
                MenuItem {
                    item_key: "snoozed".to_string(),
                    disabled: true,
                    children: rsx! { span { "Snoozed" } },
                }
            },
            glow: true,
        }
        Menu {
            mode: MenuMode::Horizontal,
            compact: true,
            children: rsx! {
                MenuItem { item_key: "file".to_string(), children: rsx! { span { "File" } } }
                MenuItem { item_key: "edit".to_string(), children: rsx! { span { "Edit" } } }
            },
            in_popover: true,
        }
    }
}
```

## Lignes : `MenuItem` et `SubMenu`

`MenuItem` rend `li.hk-menu-item[role="menuitem"]` avec `data-key` = `item_key`, le drapeau désactivé comme attribut (non standard) `aria_disabled` = `"true"` / `"false"`, un gestionnaire de clic, et dedans un `div.hk-menu-item-inner` tenant un `span.hk-menu-item-icon` facultatif autour d'`icon` et un `span.hk-menu-item-content` autour de `children`. `class` est ajoutée aux classes propres à la ligne et `height` ajoute l'une de `hk-menu-height-default` / `-compact` / `-extra-compact`.

Le clic d'une ligne ne s'exécute que si elle n'est pas désactivée : il appelle `onclick` avec l'événement de souris, puis — si la ligne repose dans un `Menu` avec `request_close` — appelle cette fonction de rappel de fermeture. C'est la seule pièce de comportement au niveau du menu à laquelle une ligne participe, et elle existe pour le cas popover : une ligne pressée dans un popup ferme le popup.

`SubMenu` rend `li.hk-menu-submenu[role="none"]` avec `data-key`, une bande de titre et un `<ul role="menu">` imbriqué. La bande de titre est un `div` (pas un bouton) portant la classe de hauteur, le même attribut `aria_disabled`, l'icône facultative, un `span` avec `title` et un glyphe `Arrow` qui pointe vers le bas quand c'est ouvert et vers la droite quand c'est fermé. Une pression sur le titre bascule un signal amorcé depuis `default_expanded` sauf si le groupe est désactivé. La visibilité de la liste imbriquée est écrite en ligne : `display: block` / `none`, `opacity` 1 / 0, `translateX(0)` / `translateX(-8px)`, plus un `padding-left: 1em` fixe — et son `aria-hidden` suit l'état ouvert.

`item_key` et `level` sont portés mais non lus pour la mise en page : l'imbrication, ce sont les `children` de l'hôte, pas `level`.

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:280px",
        Menu {
            children: rsx! {
                MenuItem {
                    item_key: "profile".to_string(),
                    height: MenuItemHeight::Default,
                    children: rsx! { span { "Profile" } },
                }
                MenuItem {
                    item_key: "api".to_string(),
                    height: MenuItemHeight::Compact,
                    children: rsx! { span { "API keys" } },
                }
                SubMenu {
                    item_key: "more".to_string(),
                    title: "More".to_string(),
                    children: rsx! {
                        MenuItem { item_key: "archive".to_string(), children: rsx! { span { "Archive" } } }
                        MenuItem { item_key: "trash".to_string(), children: rsx! { span { "Trash" } } }
                    },
                }
            },
        }
        Menu {
            compact: true,
            children: rsx! {
                MenuItem {
                    item_key: "dense".to_string(),
                    height: MenuItemHeight::ExtraCompact,
                    children: rsx! { span { "Extra compact row" } },
                }
            },
        }
    }
}
```

`default_expanded` vaut `false` par défaut, donc les deux groupes ci-dessus rendent leurs listes imbriquées fermées ; posez-le à `true` (comme le fait le premier groupe de l'exemple suivant) pour voir les lignes. Re-fermer est la pression de l'utilisateur, qu'une capture n'exécute jamais.

## État que l'hôte ne peut pas atteindre

Trois pièces d'état vivent dans ces composants et ne sont pas exposées :

- **les groupes ouverts.** `SubMenu` possède son propre signal ; une pression le bascule et rien ne rapporte la nouvelle valeur. Un hôte ne peut pas lire si un groupe est ouvert, ne peut pas l'ouvrir de l'extérieur et ne peut pas persister le choix.
- **la sélection.** `Menu::default_active` amorce un signal que nulle ligne ne lit, et `MenuItem` n'a ni prop `active` ni classe active : aucune ligne ne peut paraître sélectionnée. `on_select` n'est jamais appelé, donc l'hôte doit posséder sa propre notion de « ligne courante » et la dessiner dans `class` ou dans les `children` de la ligne.
- **le halo.** `MenuItem::glow` et `Menu::glow` / `Menu::in_popover` décident si la ligne est enveloppée dans un habillage `Glow` : `should_glow` est le drapeau propre à la ligne OU (le menu est dans un popover ET le halo du menu est actif). Le titre de `SubMenu` passe toujours par l'enveloppe de halo, et son enveloppe abandonne aussi le drapeau `block` que pose celle de `MenuItem`, si bien que les deux enveloppes n'ont pas exactement la même forme.

`request_close` est un `Callback<()>` sur le menu que chaque `MenuItem` actif appelle après son propre gestionnaire ; `SubMenu` ne le lit pas et ne le transmet pas, donc une ligne dans un groupe ne ferme pas le menu.

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:280px",
        Menu {
            children: rsx! {
                SubMenu {
                    item_key: "open".to_string(),
                    title: "Open by default".to_string(),
                    default_expanded: true,
                    children: rsx! {
                        MenuItem { item_key: "child".to_string(), children: rsx! { span { "A nested row" } } }
                    },
                }
                SubMenu {
                    item_key: "shut".to_string(),
                    title: "Shut by default".to_string(),
                    default_expanded: false,
                    children: rsx! {
                        MenuItem { item_key: "hidden".to_string(), children: rsx! { span { "Hidden until pressed" } } }
                    },
                }
            },
        }
        Menu {
            in_popover: true,
            glow: true,
            request_close: Some(Callback::new(|_unit: ()| {})),
            children: rsx! {
                MenuItem {
                    item_key: "logout".to_string(),
                    glow: true,
                    children: rsx! { span { "Log out" } },
                }
            },
        }
    }
}
```

Les deux groupes ne diffèrent que par `default_expanded` : le premier rend sa liste imbriquée en `display: block`, le second en `display: none` et `aria-hidden="true"`. Ce drapeau est toute la différence — il n'y a ni animation ni mesure.

<!-- api:start -->
## API

### Rust

**Propriétés** — `Menu`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `default_active` | `String` | `""` | — |
| `inline` | `bool` | `false` | — |
| `mode` | `MenuMode` | `MenuMode::Vertical` | — |
| `compact` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |
| `on_select` | `Option<EventHandler<String>>` | `None` | — |
| `in_popover` | `bool` | `false` | — |
| `glow` | `bool` | `false` | — |
| `request_close` | `Option<Callback<()>>` | `None` | — |


**Propriétés** — `MenuItem`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `item_key` | `String` | `"".to_string()` | — |
| `disabled` | `bool` | `false` | — |
| `icon` | `Option<Element>` | `None` | — |
| `children` | `Element` | `VNode::empty()` | — |
| `class` | `String` | `"".to_string()` | — |
| `level` | `u32` | `0` | — |
| `height` | `MenuItemHeight` | `MenuItemHeight::Default` | — |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `glow` | `bool` | `false` | — |


**Propriétés** — `SubMenu`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `item_key` | `String` | `""` | — |
| `title` | `String` | `""` | — |
| `icon` | `Option<Element>` | `None` | — |
| `disabled` | `bool` | `false` | — |
| `default_expanded` | `bool` | `false` | — |
| `level` | `u32` | `0` | — |
| `height` | `MenuItemHeight` | `MenuItemHeight::Default` | — |
| `children` | `Element` | `(empty)` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accessibilité

- Le conteneur est un vrai `ul[role="menu"]`, chaque `MenuItem` est un `li[role="menuitem"]`, et un `SubMenu` est un `li[role="none"]` enveloppant une bande de titre et un `ul[role="menu"]` imbriqué. Les rôles sont en place, mais rien n'implémente le comportement qu'ils promettent : ni navigation aux flèches, ni `tabindex` mobile, ni `aria-activedescendant`, ni gestion du focus, ni gestion de la touche Menu. Un utilisateur au clavier n'atteint les lignes que si l'hôte les rend focalisables.
- Le titre de `SubMenu` est un `div`, pas un bouton : il n'a ni rôle, ni `tabindex`, ni activation clavier, donc un groupe ne peut s'ouvrir qu'au pointeur. Son état ouvert n'est pas annoncé non plus — la liste imbriquée porte `aria-hidden`, mais le titre ne porte ni `aria-expanded` ni `aria-controls` vers une cible.
- Le drapeau désactivé atteint le DOM comme l'attribut **`aria_disabled`** — un tiret bas, parce que c'est ainsi que le rendu l'écrit — donc les technologies d'assistance ne voient pas du tout `aria-disabled` ; le gestionnaire de clic de la ligne vérifie bien le drapeau, mais l'élément reste focalisable et rien dans le DOM n'énonce l'état à un lecteur d'écran, si bien qu'une ligne désactivée est visuellement atténuée et sinon muette.
- Le glyphe de flèche dans un titre de `SubMenu` est un SVG en ligne sans `aria-hidden`, donc un lecteur d'écran peut s'y arrêter et n'annoncer rien.
- L'enveloppe de halo insère un `div` entre le `li` et son contenu quand une ligne a un halo ; c'est purement de la présentation, mais c'est un élément de plus à compter quand l'hôte style les lignes par des sélecteurs du genre `:first-child`.

## Composants associés

- [HkMenu](./menu.md) — le menu actuel, côté Vue : un popup en cascade ou une variante de barre latérale en ligne, et non un miroir de ce composant.
- [MenuPanel](./menu-panel.md) — le conteneur de menu d'aujourd'hui dans les deux langages, quand la liste est un panneau ordinaire de lignes toujours ouvert.
- [MenuActionItem](./menu-action-item.md) — la grammaire de ligne actuelle pour une action de menu, avec la cellule d'icône et les états qui manquent à cette surface.
- [NavItem](./nav-item.md) — une ligne de navigation qui choisit son élément d'après ce qu'est la ligne, si la liste est faite de routes plutôt que d'actions.
