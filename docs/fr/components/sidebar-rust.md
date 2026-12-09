---
title: Barre latérale (Rust)
icon: panel-left-dashed
component:
  layer: layer2
  group: navigation
  order: 130
  rust: Sidebar
  rust_parts: [SidebarSection, SidebarItem, SidebarLeaf]
---

# Sidebar (Rust) Barre latérale (Rust)

`Sidebar` est un composant natif de la crate Rust (l'original d'avant le miroir) : l'arborescence de navigation à plusieurs niveaux de la crate Rust — un `<nav aria-label="Sidebar navigation">` dont les enfants sont des `SidebarSection`, des `SidebarItem` et des `SidebarLeaf`, chaque niveau repliant ses propres enfants. Elle garde les pages Rust existantes compilables ; le nouveau code devrait préférer le panneau Vue, [HkSidebar](./sidebar.md).

Les trois composants de ligne n'ont pas de page propre, donc cette page les documente avec le conteneur qui fournit leur contexte de sélection.

- Les deux ne sont **pas** des miroirs l'un de l'autre, malgré le nom partagé. `HkSidebar` est un panneau réservé à Vue : un `<aside>` avec des slots `header` / `footer`, un rail d'icônes repliable avec un survol d'aperçu, et il ne rend aucune ligne du tout — c'est l'hôte qui met un menu dedans. Ce `Sidebar` est un `<nav>` Rust qui livre sa propre arborescence de sections, d'éléments et de feuilles. Le même nom dans les deux langages signifie deux composants différents.
- Recourez-y pendant la migration d'une page Rust qui rend déjà cette forme ; sur une nouvelle surface, utilisez [HkSidebar](./sidebar.md), qui possède le cadre et laisse la navigation au menu qu'il enveloppe.
- Une trace de chemin plutôt qu'une arborescence est [Breadcrumb (Rust)](./breadcrumb-rust.md) ; un rail dans la page au-dessus du même document est un `Anchor`.

## Importation

```rust
use hikari_components::*;          // Sidebar, SidebarItem, SidebarLeaf, SidebarSection
use hikari_components::prelude::*; // SidebarProps, SidebarSectionProps, SidebarItemProps, SidebarLeafProps, rsx!, VNode
```

Chacun est une fonction ordinaire prenant sa structure de props : `Sidebar(SidebarProps { … })`, `SidebarSection(SidebarSectionProps { … })`, et ainsi de suite pour les deux autres. Les quatre structures de props sont dans le prelude, et chaque champ des quatre a un défaut — une ligne sans `id` et sans titre est légale et se rend vide. La seule chose qui doive être orthographiée délibérément est un slot imbriqué : sur `SidebarSection` et `SidebarLeaf`, le champ `children` s'écrit nu (`children: rsx! { … }`), tandis que sur `SidebarItem` c'est le slot `items: Option<Element>` écrit `Some(rsx! { … })` ; le slot `content` de `SidebarItem` est de même `Some(…)`.

## Le conteneur et le contexte de sélection

`Sidebar` rend un `<nav class="hk-sidebar">` avec `role="navigation"` et l'`aria-label="Sidebar navigation"` codé en dur, ajoute `class`, et — la partie qui fait fonctionner les lignes — fournit un `SidebarContext` à tout ce qui est en dessous : l'`active_id` courant et une fonction de rappel `on_select`. Un `SidebarLeaf` lit ce contexte, compare son propre `id` à `active_id`, se marque `data-active="true"` quand ils correspondent, et au clic appelle `on_select` avec son `id`.

La forme est donc `Sidebar { active_id, on_select, … rows … }` et c'est l'hôte qui possède l'état : presser une feuille rapporte l'id, et l'hôte renvoie le nouvel `active_id`. N'étant pas un élément de contexte, un `SidebarItem` ne rapporte jamais de pression.

La feuille donne au panneau `width: 100%` et `height: 100%`, si bien qu'il remplit la boîte que l'hôte lui donne ; sans parent dimensionné, il se réduit à son contenu dans un flux de document.

```hikari rust
rsx! {
    div { style: "width:220px;text-align:left",
        Sidebar {
            active_id: "overview".to_string(),
            children: rsx! {
                SidebarLeaf { id: "overview".to_string(), children: rsx! { span { "Overview" } } }
                SidebarLeaf { id: "members".to_string(), children: rsx! { span { "Members" } } }
            },
        }
    }
}
```

## Sections, éléments et feuilles

`SidebarSection` est le groupe de premier niveau : un en-tête cliquable (`div.hk-sidebar-section-header`, tenant le titre, un `secondary_title` facultatif et un chevron) qui bascule un attribut `data-expanded` sur le conteneur des enfants, dont l'`aria-hidden` suit le même état. `default_expanded` est la valeur initiale et aussi la valeur qu'une capture montre ; `class` est ajoutée après celles de la section et est sa seule accroche de style.

`SidebarItem` est le niveau médian : un en-tête toujours visible, un élément `content` facultatif (un `a` de l'hôte, une pastille, tout ce que la ligne devrait montrer à la place du libellé) et un élément `items` facultatif — les lignes imbriquées. Seul un élément qui a des `items` obtient un chevron, et c'est alors seulement que l'en-tête bascule : un élément sans enfants est cliquable mais inerte.

`SidebarLeaf` est la ligne terminale : un `div` avec `role="button"`, `tabindex="0"`, `data-id`, `data-active` et ses enfants (plus un `secondary_label` facultatif). C'est la ligne qui rapporte la sélection.

L'imbrication est arbitraire : chaque niveau `.hk-sidebar-item-children` supplémentaire ajoute 0,5 rem d'indentation à la marge de l'en-tête, jusqu'à la règle du quatrième niveau.

```hikari rust
rsx! {
    div { style: "width:220px;text-align:left",
        Sidebar {
            active_id: "members".to_string(),
            children: rsx! {
                SidebarSection {
                    id: "workspace".to_string(),
                    title: "Workspace".to_string(),
                    secondary_title: Some("3".to_string()),
                    default_expanded: true,
                    children: rsx! {
                        SidebarItem {
                            id: "people".to_string(),
                            label: "People".to_string(),
                            default_expanded: true,
                            items: Some(rsx! {
                                SidebarLeaf { id: "members".to_string(), children: rsx! { span { "Members" } } }
                                SidebarLeaf { id: "invites".to_string(), children: rsx! { span { "Invites" } } }
                            }),
                        }
                        SidebarLeaf {
                            id: "settings".to_string(),
                            secondary_label: Some("admin".to_string()),
                            children: rsx! { span { "Settings" } },
                        }
                    },
                }
            },
        }
    }
}
```

## Contenu d'hôte dans une ligne, et classes d'hôte

Le slot `content` de `SidebarItem` remplace entièrement le balisage du libellé ; la feuille fait remplir toute la ligne d'en-tête par un `a` descendant en le positionnant sur la marge de la ligne, si bien qu'un lien d'hôte obtient une zone de clic pleine largeur. `SidebarLeaf` n'a pas de slot de contenu — ses enfants sont le corps de la ligne — donc un lien y est le `<a>` propre à l'hôte dans les enfants, et c'est sur l'ancre, pas sur le `div`, que le pointeur atterrit.

Les quatre composants prennent `class` ; sur une ligne, elle est ajoutée après les classes propres à la ligne, ce qui est la seule accroche de style de la famille — il n'y a aucun prop `style` nulle part.

`on_select` est un `Callback<String>` : l'échantillon lui en donne un qui écrit l'id dans un signal d'hôte, ce qui est le câblage qu'utilise une page vivante. Une capture ne l'exécute jamais — les marques de l'échantillon viennent de `active_id` seul.

```hikari rust
let on_select_sink = use_signal(String::new);
rsx! {
    div { style: "width:220px;text-align:left",
        Sidebar {
            active_id: "reports".to_string(),
            on_select: Some(Callback::new(move |id: String| {
                on_select_sink.set(id);
            })),
            children: rsx! {
                SidebarSection {
                    id: "library".to_string(),
                    title: "Library".to_string(),
                    class: "host-section".to_string(),
                    default_expanded: true,
                    children: rsx! {
                        SidebarItem {
                            id: "files".to_string(),
                            label: "Files".to_string(),
                            content: Some(rsx! { a { href: "/files", "Files" } }),
                        }
                        SidebarLeaf { id: "reports".to_string(), class: "host-leaf".to_string(), children: rsx! { span { "Reports" } } }
                        SidebarLeaf { id: "archive".to_string(), children: rsx! { span { "Archive" } } }
                    },
                }
            },
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propriétés** — `Sidebar`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `active_id` | `String` | `"".to_string()` | — |
| `on_select` | `Option<Callback<String>>` | `None` | Called with the clicked leaf's `id`. |
| `class` | `String` | `"".to_string()` | — |
| `children` | `Element` | `VNode::empty()` | — |


**Propriétés** — `SidebarSection`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `id` | `String` | `"".to_string()` | — |
| `title` | `String` | `"".to_string()` | — |
| `secondary_title` | `Option<String>` | `None` | — |
| `default_expanded` | `bool` | `false` | — |
| `class` | `String` | `"".to_string()` | — |
| `children` | `Element` | `VNode::empty()` | — |


**Propriétés** — `SidebarItem`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `id` | `String` | `"".to_string()` | — |
| `label` | `String` | `"".to_string()` | — |
| `secondary_label` | `Option<String>` | `None` | — |
| `default_expanded` | `bool` | `false` | — |
| `class` | `String` | `"".to_string()` | — |
| `content` | `Option<Element>` | `None` | — |
| `items` | `Option<Element>` | `None` | — |


**Propriétés** — `SidebarLeaf`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `id` | `String` | `"".to_string()` | — |
| `secondary_label` | `Option<String>` | `None` | — |
| `class` | `String` | `"".to_string()` | — |
| `children` | `Element` | `VNode::empty()` | — |

<!-- api:end -->

## Accessibilité

- Le conteneur est un vrai `<nav>` avec un `aria-label`, et le résumé que la région annonce est le « Sidebar navigation » codé en dur — chaque instance d'une page a le même nom, et un hôte ne peut pas le renommer.
- Seule une feuille est dans l'ordre de tabulation (`role="button"`, `tabindex="0"`) ; les sections et les éléments sont de simples `div` avec un `onclick`, donc le repli n'est qu'au pointeur. Il n'y a pas non plus de gestion de touche sur une feuille : Entrée et Espace ne font rien, parce que rien ne transforme la pression de touche en clic.
- Une feuille s'annonce comme un bouton dont le nom est le texte de la ligne, mais rien ne dit quelle ligne est courante : `data-active` est un attribut que la feuille lit pour la teinte, et aucun `aria-current` ni `aria-pressed` n'est écrit.
- Les enfants d'une section repliée sont en `display: none` plus `aria-hidden="true"`, si bien qu'ils quittent ensemble la lecture et l'ordre de tabulation — cohérent, mais l'en-tête lui-même n'expose toujours aucun état déplié à un lecteur d'écran (`aria-expanded` est posé sur le `div` d'en-tête, qui n'a aucun rôle de bouton pour le porter).
- Les chevrons sont des SVG décoratifs du jeu d'icônes sans `aria-hidden` ; ils n'ajoutent aucun nom à aucune ligne.
- Le panneau Vue [HkSidebar](./sidebar.md) résout le cadre (un `<aside>` avec slots d'en-tête et de pied, un rail, un tiroir mobile) ; ses lignes de navigation viennent du menu que l'hôte monte dedans.

## Composants associés

- [HkSidebar](./sidebar.md) — le panneau Vue du même nom ; le cadre pour les nouvelles surfaces, et non un miroir de ce composant.
- [Breadcrumb (Rust)](./breadcrumb-rust.md) — la trace de chemin Rust, quand l'emplacement est un chemin plutôt qu'une arborescence.
- `Anchor` — le rail dans la page au-dessus d'un document.
- [Layout](./layout.md) — le cadre de page hérité dont l'`Aside` est la colonne dans laquelle ce panneau se pose habituellement.
