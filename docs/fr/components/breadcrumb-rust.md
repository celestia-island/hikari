---
title: Fil d'Ariane (Rust)
icon: route
component:
  layer: layer2
  group: navigation
  order: 120
  rust: Breadcrumb
  rust_parts: [BreadcrumbItem, BreadcrumbSeparator]
---

# Breadcrumb (Rust) Fil d'Ariane (Rust)

`Breadcrumb` est un composant natif de la crate Rust (l'original d'avant le miroir) : la trace de chemin de la crate Rust — un `<nav aria-label="Breadcrumb">` tenant des `BreadcrumbItem`, chacun une ancre (ou un span ordinaire) suivie d'un séparateur chevron. `BreadcrumbSeparator` est le même chevron comme élément autonome. Il garde les pages Rust existantes compilables ; le nouveau code devrait préférer la trace Vue, [HkBreadcrumb](./breadcrumb.md).

Les trois pièces n'ont pas de page propre — `BreadcrumbItem` et `BreadcrumbSeparator` sont documentés ici avec le conteneur qui les dispose.

- Les deux ne sont **pas** des miroirs l'un de l'autre, malgré le nom partagé. `HkBreadcrumb` est un composant réservé à Vue qui prend un tableau `items` (`{ label, to }`) et rend un `<ol>` dont il génère les éléments ; ce `Breadcrumb` est un conteneur Rust dont l'hôte écrit les enfants, avec un choix lien / span fait par élément à partir de `href` et `onclick`, et il ne rend ni élément de liste ni `separator` propre. Le même nom dans les deux langages signifie deux composants différents.
- Recourez-y pendant la migration d'une page Rust qui rend déjà cette forme ; sur une nouvelle surface, utilisez [HkBreadcrumb](./breadcrumb.md), qui possède la sémantique de liste et les paliers de taille.
- Une trace de sections dans un rail latéral est [Sidebar (Rust)](./sidebar-rust.md) ; un simple lien « retour à la liste » est un `Link`.

## Importation

```rust
use hikari_components::*;          // Breadcrumb, BreadcrumbItem, BreadcrumbSeparator
use hikari_components::prelude::*; // BreadcrumbProps, BreadcrumbItemProps, rsx!, VNode
```

Chacun est une fonction ordinaire prenant sa structure de props : `Breadcrumb(BreadcrumbProps { … })`, `BreadcrumbItem(BreadcrumbItemProps { … })`, `BreadcrumbSeparator(BreadcrumbSeparatorProps { … })`. Les deux structures de props à champs — `BreadcrumbProps` et `BreadcrumbItemProps` — sont dans le prelude ; `BreadcrumbSeparator` déclare son unique paramètre en ligne, donc sa structure n'y est pas. Chaque champ des trois a un défaut, donc dans `rsx!` chaque prop peut être omise — y compris `item_key`, qui se rend alors comme la chaîne vide. Deux graphies ne fonctionnent **pas**, et les deux viennent de la règle glissante du slot obligatoire : le `children` de queue de `Breadcrumb` doit s'écrire nu (`children: rsx! { … }`), et le `children` d'un élément aussi (`children: rsx! { span { "Home" } }` — notez la virgule finale) ; un `Some(…)` autour de l'un ou l'autre est une erreur de type.

## La trace et ses éléments

`Breadcrumb` bâtit sa liste de classes depuis la palette (`hk-breadcrumb` plus une rangée flex et un écart de 0,5 rem), ajoute `class`, et écrit `aria-label="Breadcrumb"` sur le `<nav>`. Ses enfants sont les éléments, dans l'ordre, et rien d'autre — le composant n'ajoute ni feuille ni séparateur de queue.

`BreadcrumbItem` prend trois formes, décidées par ses deux champs : avec `href`, il rend `<a class="hk-breadcrumb-link">` ; sans `href` mais avec `onclick`, il rend un `<span class="hk-breadcrumb-link">` qui porte encore le gestionnaire ; sans ni l'un ni l'autre, il rend `<span class="hk-breadcrumb-current">`. Dans chaque forme, un `span.hk-breadcrumb-separator` tenant le chevron est ajouté **après** le libellé, si bien qu'une trace de trois éléments dessine trois chevrons et que le dernier suit la page courante. `item_key` vaut la chaîne vide par défaut et le balisage ne le lit pas du tout.

```hikari rust
rsx! {
    Breadcrumb { children: rsx! {
        BreadcrumbItem {
            item_key: "home".to_string(),
            href: Some("/".to_string()),
            children: rsx! { span { "Home" } },
        }
        BreadcrumbItem {
            item_key: "projects".to_string(),
            href: Some("/projects".to_string()),
            children: rsx! { span { "Projects" } },
        }
        BreadcrumbItem {
            item_key: "atlas".to_string(),
            children: rsx! { span { "Atlas" } },
        }
    } }
}
```

## Une pression au lieu d'un lien, et `class`

Un élément avec `onclick` et sans `href` est le cas de routeur propre à l'hôte : le span n'est pas focalisable et ne porte aucun rôle, mais le gestionnaire est câblé, et la règle `.hk-breadcrumb-item:last-child .hk-breadcrumb-link` de la feuille fait lire le texte du dernier élément comme la page courante et lui retire ses événements de pointeur — donc un gestionnaire de clic appartient aux éléments **avant** le dernier.

`class` sur le conteneur est ajoutée après les classes de palette, et `class` sur un élément après celles de cet élément ; les deux sont les soupapes d'échappement pour espacer une seule trace.

```hikari rust
let on_click_sink = use_signal(|| 0_u32);
let on_click_label = on_click_sink.clone();
let on_click_handler = on_click_sink.clone();
rsx! {
    Breadcrumb {
        class: "host-breadcrumb".to_string(),
        children: rsx! {
            BreadcrumbItem {
                item_key: "root".to_string(),
                class: "host-breadcrumb-item".to_string(),
                onclick: Some(event_handler(move |_event: MouseEvent| on_click_sink.set(on_click_label.read() + 1))),
                children: rsx! { span { "Root" } },
            }
            BreadcrumbItem {
                item_key: "leaf".to_string(),
                onclick: Some(event_handler(move |_event: MouseEvent| on_click_handler.set(on_click_handler.read() + 1))),
                children: rsx! { span { "Leaf" } },
            }
        },
    }
}
```

## Le séparateur autonome

`BreadcrumbSeparator` rend `span.hk-breadcrumb-separator` et prend une seule chaîne `separator`, vide par défaut. Vide signifie le chevron SVG de 16 px ; toute valeur non vide est écrite comme texte à la place, si bien que `separator: "›".to_string()` donne un séparateur de caractère. Notez que ce n'est **pas** le `separator` de `BreadcrumbProps` — celui-là est déclaré sur le conteneur, vaut `"/"` par défaut, et aucun chemin de code ne le lit, si bien qu'il n'atteint jamais un élément ni la page.

Un élément ajoute déjà son propre chevron, donc un séparateur placé entre des éléments double le séparateur : utilisez l'élément autonome avec des éléments dont vous avez supprimé le chevron, ou comme séparateur dans une trace écrite à la main.

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        BreadcrumbSeparator { separator: String::new() }
        BreadcrumbSeparator { separator: "›".to_string() }
        BreadcrumbSeparator { separator: "/".to_string() }
        BreadcrumbSeparator { separator: "»".to_string() }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propriétés** — `Breadcrumb`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `separator` | `String` | `"/".to_string()` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |


**Propriétés** — `BreadcrumbItem`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `item_key` | `String` | `""` | — |
| `href` | `Option<String>` | `None` | — |
| `children` | `Element` | `(empty)` | — |
| `class` | `String` | `""` | — |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | — |


**Propriétés** — `BreadcrumbSeparator`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `separator` | `String` | `""` | — |

<!-- api:end -->

## Accessibilité

- Le conteneur est un vrai `<nav>` nommé « Breadcrumb », si bien qu'un utilisateur de lecteur d'écran obtient un repère `navigation` vers lequel sauter. Deux traces sur une page produisent deux repères du même nom ; séparez-les ou renommez l'un dans le balisage de l'hôte.
- Il n'y a **aucune liste** : les éléments sont des `div` de liens et de spans, si bien que le nombre de niveaux et la « page courante » ne sont pas annoncés. `aria-current="page"` n'est écrit par aucun des deux composants — l'élément courant est marqué par la classe `hk-breadcrumb-current` et par la seule règle du dernier enfant de la feuille.
- Le séparateur chevron est un SVG en ligne sans `aria-hidden` et sans titre, si bien qu'un lecteur d'écran peut s'y arrêter et n'annoncer rien. Le chevron de queue du dernier élément est le fautif habituel ; la trace Vue [HkBreadcrumb](./breadcrumb.md) omet le séparateur après le dernier élément.
- Un élément rendu cliquable par `onclick` sans `href` est un `<span>` : il n'est pas focalisable et n'a pas de rôle, donc l'action est réservée au pointeur. Donnez à l'hôte un vrai lien (un `href`) chaque fois que la trace doit être opérable au clavier.
- Les événements de pointeur du dernier élément sont retirés par la feuille, ce qui est la bonne forme pour « vous êtes ici » et le mauvais endroit pour un menu.

## Composants associés

- [HkBreadcrumb](./breadcrumb.md) — la trace Vue du même nom ; la graphie préférée pour les nouvelles surfaces, et non un miroir de ce composant.
- [Sidebar (Rust)](./sidebar-rust.md) — l'arborescence de sections Rust, quand la trace est un rail plutôt qu'un chemin.
- [Stepper](./stepper.md) — la barre de séquence numérotée, quand c'est la position dans un flux qui compte plutôt que le lieu dans une hiérarchie.
