---
title: Layout Mise en page
icon: layout-template
component:
  layer: layer2
  group: scroll-layout
  order: 110
  rust: Layout
  rust_parts: [Aside, Content, Header, Footer]
---

# Layout Mise en page

`Layout` est le squelette d'application réservé à Rust : un arrière-plan fixe, un en-tête pleine largeur, une rangée de corps tenant un aparté et une région principale défilante, et un pied pleine largeur. Les quatre pièces qu'il place — `Header`, `Aside`, `Content`, `Footer` — n'ont pas de page propre ; cette page les documente avec le cadre qui les dispose.

Cette page documente une **surface de migration héritée**. `Layout` s'est installé dans la crate Rust avant l'existence des pages de composants, et `packages/vue/src` ne fournit aucun `HkLayout`, donc il n'y a ni jumeau Vue ni miroir de feuille de style partagé. Considérez sa forme comme figée, et non comme le patron maison. Pour du nouveau travail, le squelette de page propre à l'hôte (une coquille CSS grid ou flex autour des vraies régions de la page) remplace `Layout` : le composant code en dur une boîte `100vh`, un corps `calc(100vh - 60px)` malgré un en-tête de 64 px, et une couche `Background` dans chaque arbre, ce qui se bat contre une page qui possède déjà sa mise en page — et `Header` / `Aside` / `Footer` restent utilisables seuls dans une telle coquille.

- Une barre flottante au-dessus d'une page ou d'un canevas est [DockBar](./dock-bar.md) ; un squelette de page est le balisage propre à l'hôte.
- Après le cadre, le contenu est fait de sections ordinaires : `Section` pour un bloc titré, `Space` pour les écarts, [Divider](./divider.md) pour les règles.
- Un système de colonnes responsive est [Grid](./grid.md).

## Importation

```rust
use hikari_components::*;          // Layout, Header, Aside, Content, Footer
use hikari_components::prelude::*; // rsx!, VNode
```

Chacun est une fonction ordinaire prenant ses props directement : `Layout(LayoutProps { … })`, `Header(HeaderProps { … })`. `Layout` / `Header` / `Content` / `Aside` sont déclarées avec des listes de paramètres en ligne, si bien que leurs structures `*Props` ne sont pas réexportées par le prelude — importez-les explicitement si un hôte a besoin de nommer le type. `Footer` is the one that declares a `FooterProps`, and it is in the prelude; `Grid` / `Row` / `Col` follow the same split (see [Grid](./grid.md)). Inside `rsx!` every prop may be omitted except the required `children` slot, which has no default on any of the five (omitting it panics with `` `children` is required but was not provided ``). In these examples `children` is written as `children: Some(rsx! { … })` on `Layout`, `Header` and `Aside` — the shape the macro accepts here — and as the bare `children: rsx! { … }` the `Footer` and `Content` blocks take; `header`, `aside` and `right_content` are `Option` slots written as `Some(rsx! { … })`.

## Le cadre (Layout, Header, Aside, Footer)

`Layout` a trois props de slot et un slot par défaut : `header` se rend en pleine largeur en haut, `aside` devient la barre latérale et active la classe `hk-layout-has-sidebar` (une colonne fixe de 260 px à côté de la région principale), `footer` se rend en pleine largeur en bas, et les enfants remplissent `<main class="hk-layout-content">`, la seule région défilante du cadre. `glassmorphism` et `background_color` sont déclarés mais la feuille ignore les deux : la racine est `transparent` et `hk-layout-light` supplante son propre fond, si bien que la seule chose peinte derrière le cadre est l'élément `Background` que le composant émet toujours en premier.

Le cadre est en `height: 100vh` avec `overflow: hidden`, si bien qu'il réclame toute la fenêtre où qu'il soit monté ; dans un exemple de document, il remplit donc la scène au lieu d'y être encadré.

```hikari rust
rsx! {
    Layout {
        header: Some(rsx! { Header { children: Some(rsx! { h1 { "Console" } }) } }),
        aside: Some(rsx! { Aside { children: Some(rsx! { nav { a { "Overview" } a { "Members" } } }) } }),
        footer: Some(rsx! { Footer { children: rsx! { p { "Built 2026" } } } }),
        children: Some(rsx! { p { "Main region." } }),
    }
}
```

## Header et Aside

`Header` est la barre supérieure collante : 64 px de haut, `position: sticky` à `top: 0`, `z-index: 100`, une bordure basse jusqu'à ce que `bordered: false` la bascule en variante transparente. Ses enfants forment le groupe de tête ; `right_content` est un élément de queue épinglé au bord opposé. `show_menu_toggle` ajoute le hamburger, qui est en `display: none` au-dessus de 768 px et ne devient atteignable que sur les fenêtres étroites, et `on_menu_toggle` est le gestionnaire que l'hôte lui donne.

`Aside` est la colonne latérale : `width` vaut `sm` / `md` / `lg` (200 / 260 / 320 px selon les valeurs propres à la feuille — `Layout` code en dur 260 px pour la colonne qu'il dispose), `variant` vaut `light` ou n'importe quoi d'autre pour `dark`, et `header` / `footer` sont des slots d'éléments facultatifs encadrant la région de contenu défilante. `rtl` supplante la direction de mise en page du thème pour cette instance. Deux props sont déclarés mais inertes : `collapsible` et `initial_open` amorcent un `use_signal` local qu'aucune règle de la feuille ne lit, si bien que le tiroir ne se referme jamais autour du panneau — un hôte qui a besoin du repli le garde de son côté.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;text-align:left;max-width:460px",
        Header {
            children: Some(rsx! { h1 { "Console" } }),
            right_content: Some(rsx! { span { style: "font-size:12px", "ada" } }),
        }
        div { style: "display:flex;height:180px",
            Aside {
                children: Some(rsx! { nav { a { "Overview" } a { "Members" } } }),
                header: Some(rsx! { h2 { "Menu" } }),
                width: "sm".to_string(),
            }
        }
    }
}
```

## Content et Footer

`Content` est l'enveloppe de la zone principale : `background_color` vaut `var(--hi-background, #f5f5f5)` par défaut, `padding` vaut la chaîne `"p-6 lg:p-10"` par défaut — que le composant écrit telle quelle dans `style="padding: …"`, si bien que le défaut ne fonctionne comme déclaration de marge que pour une valeur CSS, et qu'un hôte qui veut le retrait voulu passe une vraie longueur. `scrollable` (par défaut) ajoute `overflow-y-auto`.

`Footer` est une bande centrée avec une marge de 24 px et une bordure haute ; ses enfants en sont le seul contenu. `Header` comme `Aside` reposent dans la rangée de corps du cadre, tandis que `Content` est l'enveloppe à laquelle recourir quand une région principale n'est pas le `<main>` propre du cadre.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;text-align:left;max-width:460px",
        Content {
            children: Some(rsx! { p { "Main region." } }),
            padding: "16px".to_string(),
        }
        Footer { children: rsx! { p { "Built 2026" } } }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propriétés** — `Layout`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `header` | `Option<Element>` | `None` | — |
| `aside` | `Option<Element>` | `None` | — |
| `footer` | `Option<Element>` | `None` | — |
| `children` | `Element` | — | — |
| `glassmorphism` | `bool` | `true` | — |
| `background_color` | `String` | `"var(--hi-background, #f8fafc)".to_string()` | — |
| `class` | `String` | `""` | — |


**Propriétés** — `Aside`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `header` | `Option<Element>` | `None` | — |
| `footer` | `Option<Element>` | `None` | — |
| `width` | `String` | `"md".to_string()` | — |
| `variant` | `String` | `"white".to_string()` | — |
| `collapsible` | `bool` | `true` | — |
| `initial_open` | `bool` | `false` | — |
| `rtl` | `Option<bool>` | `None` | — |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `class` | `String` | `""` | — |


**Propriétés** — `Content`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `background_color` | `String` | `"var(--hi-background, #f5f5f5)".to_string()` | — |
| `padding` | `String` | `"p-6 lg:p-10".to_string()` | — |
| `scrollable` | `bool` | `true` | — |
| `class` | `String` | `""` | — |


**Propriétés** — `Header`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `bordered` | `bool` | `true` | — |
| `show_menu_toggle` | `bool` | `false` | — |
| `on_menu_toggle` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `rtl` | `Option<bool>` | `None` | — |
| `class` | `String` | `""` | — |
| `right_content` | `Option<Element>` | `None` | — |


**Propriétés** — `Footer`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accessibilité

- Le cadre rend de vrais éléments `header`, `main` et `footer`, si bien que les technologies d'assistance obtiennent des repères `banner` et `contentinfo` à partir des noms de balises — mais seulement quand le cadre est la mise en page de premier niveau de la page ; le nicher dans un autre article ou une section transforme ces repères en repères délimités.
- `Aside` rend un `<aside>` nu, qui n'est un repère `complementary` que quand il est nommé ; donnez à son slot d'en-tête un vrai titre (`h2`) pour que la colonne puisse être sautée par un saut de repère ou de titre.
- La région défilante est `<main class="hk-layout-content">` ; un utilisateur au clavier ne l'atteint comme boîte de défilement focalisable que lorsqu'elle est focalisée, donc gardez le contenu focalisé dedans plutôt que de compter sur la région elle-même comme étape.
- Le bouton de menu que `Header` peut rendre a un `aria-label="Toggle menu"` codé en dur et est caché par le CSS au-dessus de 768 px ; pointer `on_menu_toggle` sur un tiroir ne garde le bouton honnête que tant que ce tiroir existe.
- `Layout` peint un élément `Background` dans chaque arbre et ne lui donne aucun texte ; il est décoratif et ne porte aucun nom.

## Composants associés

- [DockBar](./dock-bar.md) — la barre flottante pour les ancrages qui vivent au-dessus d'une page ou d'un canevas plutôt que dans un cadre.
- [Grid](./grid.md) — le système de colonnes qu'un hôte peut utiliser pour bâtir son propre squelette.
- `Section` — un bloc de contenu titré, avec `Spacer` pour les écarts.
- `Container` — l'enveloppe responsive à largeur maximale pour le contenu de page.
- [Divider](./divider.md) — la règle entre les régions d'un squelette bâti à la main.
