---
title: Pagination Pagination
icon: chevrons-right
component:
  layer: layer2
  group: tables-lists
  order: 200
  rust: Pagination
  rust_parts: [PaginationButton]
---

# Pagination Pagination

`Pagination` est une surface de migration héritée : la barre de page de la crate Rust — une flèche précédente, les numéros de page (une simple suite jusqu'à sept pages, une fenêtre avec boutons de points de suspension au-delà), une flèche suivante, et facultativement une lecture « x–y sur n » et un sélecteur de taille de page. Il ne rend aucune ligne et ne récupère rien : l'hôte dit combien d'éléments il y a, la barre rapporte quelle page a été demandée.

`PaginationButton` est le bouton d'une page dont la barre est faite, et il n'a pas de page propre ; cette page le documente avec la barre qui le dispose. Il rend soit une flèche, soit un numéro, soit des points de suspension et enveloppe le résultat dans la lueur qui donne à la barre sa mise en avant à la pression — et c'est le seul membre de cette famille qui **n'est pas atteignable depuis `rsx!`** sous aucune forme (voir « PaginationButton » ci-dessous).

Le nouveau code devrait paginer par `HkCardList`, qui possède toute la surface de liste — les lignes, le total, l'état vide et son propre paginateur — plutôt que de monter une barre à côté d'un tableau ou d'une liste dessinés à la main.

- Recourez à `Pagination` pendant la migration d'une page Rust qui garde ses lignes et son paginateur séparés ; sur une nouvelle liste, utilisez `HkCardList`.
- Les pages propres à la barre ne sont que du texte au-delà de ce composant ; ce que contient chaque page est l'affaire de l'hôte.
- Une lecture de position de défilement plutôt que des pages est `ScrollProgressDock` ; une queue « charger plus » est [LoadMore](./load-more.md).

## Importation

```rust
use hikari_components::*;          // Pagination, PaginationButton, PaginationButtonContent
use hikari_components::prelude::*; // PaginationProps, PaginationButtonProps, rsx!, VNode
```

`Pagination` est une fonction ordinaire, `Pagination(PaginationProps { … })`. Dans `rsx!`, `current` vaut `1` par défaut, `page_size` `10`, `show_size_changer` et `show_total` `false`, `page_size_options` `[10, 20, 50, 100]`, `class` `""`, les deux gestionnaires `None` et `instance_id` `None` ; `total` est le seul champ sans défaut déclaré (la macro le remplit). `PaginationProps` et `PaginationButtonProps` sont tous deux dans le prelude ; `PaginationButtonContent` ne l'est pas, donc un hôte qui nomme l'énumération la prend dans `hikari_components`.

## Pages et fenêtre

Le nombre de pages se déduit de `total` et `page_size` — `(total - 1) / page_size + 1`, avec `0` élément comptant pour une page. Jusqu'à sept pages, la barre imprime chaque nombre comme un `button.hk-pagination-item`, le courant portant aussi `hk-pagination-active` ; au-delà de sept, elle imprime `1`, des points de suspension de saut quand la fenêtre a glissé à droite, la page courante avec ses deux voisines, un second jeu de points de suspension quand il reste des pages à droite, et le dernier nombre.

`current` amorce la barre ; la barre garde ensuite son propre signal de page. La flèche précédente est `disabled` en page 1, la suivante à la dernière page, et les deux sont des glyphes `Arrow` dans la même enveloppe de bouton ; chaque bouton — flèches comprises — est enveloppé dans un `Glow` pour que le projecteur primaire suive la pression.

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;text-align:left",
        Pagination { total: 0 }
        Pagination { total: 95 }
        Pagination { total: 95, current: 5 }
    }
}
```

## Total, taille de page et points de suspension

`show_total` ajoute en tête un `div.hk-pagination-total` contenant la fenêtre courante en texte ; `show_size_changer` ajoute en tête un `div.hk-pagination-size-selector` contenant un `select.hk-pagination-size-select` dont les options viennent de `page_size_options`. Changer la taille recalcule le nombre de pages et borne la page si elle déborde désormais, puis rapporte par `on_size_change`.

**Le miroir imprime deux des ces lectures en texte littéral.** `div.hk-pagination-total` rend la chaîne `{_start}-{_end} of {total_items}` et chaque option de taille rend `{size} / page` — une chaîne mêlée passe telle quelle plutôt qu'interpolée, si bien qu'un lecteur voit les accolades. Il en va de même pour la ligne `Page 1 to {total_pages}` du popover de saut, qui de surcroît n'existe qu'à l'intérieur d'une branche de points de suspension ouverte et n'apparaît donc jamais dans une capture.

Un bouton de points de suspension n'est pas du texte mort : il ouvre un petit popover avec un champ numérique, un bouton flèche et une ligne « Page 1 to n », et saute à la confirmation. Les deux ancres de points de suspension partagent un même état de saut par instance, et c'est pourquoi `instance_id` existe : deux barres avec le même identifiant (par défaut) écrivent les mêmes deux identifiants de DOM et ouvrent la même couche — donnez à chaque barre le sien.

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;text-align:left",
        Pagination {
            total: 250,
            current: 4,
            page_size: 20,
            show_total: true,
            show_size_changer: true,
            instance_id: Some("orders".to_string()),
        }
        Pagination {
            total: 250,
            current: 3,
            page_size: 20,
            instance_id: Some("archive".to_string()),
        }
    }
}
```

## Ce que rapporte une pression

`on_change` est un `EventHandler<u32>` déclenché avec la page demandée par une pression (les flèches, un numéro, ou un saut) ; `on_size_change` est un `EventHandler<u32>` déclenché avec la nouvelle taille de page. La barre avance d'abord son propre signal, si bien qu'un hôte qui ignore la fonction de rappel voit quand même la page locale bouger — ne renvoyez `current` que quand les données arrivent. Une capture est déclarative : les marques des exemples viennent de `current` seul.

## PaginationButton

`PaginationButton` est l'enveloppe de bouton que partagent les contrôles de la barre : un `div.hk-pagination-item` (plus `hk-pagination-active` quand `active` est vrai) avec la boîte en ligne fixe de 28 px, contenant une `Arrow`, un `Text` ou un littéral « ... » issu de `PaginationButtonContent`, enveloppé dans un `Glow` sauf si `disabled`. Ses `glow_blur` / `glow_color` / `glow_intensity` règlent cette lueur.

Il n'a pas d'exemple de balisage ici parce qu'**un bloc `rsx!` ne peut pas du tout le construire** : la forme champ par champ qu'émet la macro a besoin de `Default` sur la structure de props, et `PaginationButtonProps` ne dérive que `Clone, PartialEq, Props`, donc `PaginationButton { … }` échoue. Les trois formes essayées contre `cargo build` dans l'espace de travail de documentation de ce dépôt, et ce que chacune a rapporté :

```text
PaginationButton { content: …, onclick: … }
  error[E0277]: the trait bound `hikari_components::PaginationButtonProps: std::default::Default` is not satisfied

PaginationButton { content: …, onclick: …, ..some_props }     // a struct value spread in
  error[E0560]: struct `hikari_components::PaginationButtonProps` has no field named `children`
  error[E0277]: the trait bound `…PaginationButtonProps: std::default::Default` is not satisfied

rsx! { PaginationButton(props) }                              // call syntax inside a block
  error: unexpected token
```

L'appel direct fonctionne, hors de `rsx!` — `PaginationButton(PaginationButtonProps { … })` renvoie l'élément — mais la barrière doit finir sur une racine `rsx!`, donc un exemple de documentation ne peut pas le montrer. Deux choses sur cet appel valent la peine d'être connues si vous migrez le code à la main : `onclick` est un `EventHandler<MouseEvent>` nu (et non un `Option<…>`, contrairement à tous les autres gestionnaires de cette famille), donc il s'écrit `onclick: event_handler(|_event: MouseEvent| ())` ; et la barre elle-même n'utilise **pas** ce composant — `Pagination` construit ses propres éléments `button.hk-pagination-item`, et c'est pourquoi les contrôles de la barre sont de vrais boutons et que la boîte de celui-ci est un `div`.

<!-- api:start -->
## API

### Rust

**Propriétés** — `Pagination`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `instance_id` | `Option<String>` | `None` | Instance identity for the jump layer (ids + shared state). |
| `current` | `u32` | `1` | — |
| `total` | `u32` | `0` | — |
| `page_size` | `u32` | `10` | — |
| `show_size_changer` | `bool` | `false` | — |
| `show_total` | `bool` | `false` | — |
| `page_size_options` | `Vec<u32>` | `vec![10, 20, 50, 100]` | — |
| `class` | `String` | `""` | — |
| `on_change` | `Option<EventHandler<u32>>` | `None` | — |
| `on_size_change` | `Option<EventHandler<u32>>` | `None` | — |


**Propriétés** — `PaginationButton`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `content` | `PaginationButtonContent` | `Default::default()` | — |
| `active` | `bool` | `false` | — |
| `disabled` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `onclick` | `EventHandler<MouseEvent>` | `Default::default()` | — |
| `glow_blur` | `GlowBlur` | `GlowBlur::Medium` | — |
| `glow_color` | `GlowColor` | `GlowColor::Primary` | — |
| `glow_intensity` | `GlowIntensity` | `GlowIntensity::Dim` | — |

<!-- api:end -->

## Accessibilité

- Les contrôles de page de la barre sont de vrais `<button>`, donc ils sont dans l'ordre de tabulation et Entrée / Espace les activent ; les flèches désactivées le sont réellement, ce qui les retire de l'ordre de tabulation et dit à un lecteur d'écran qu'elles sont indisponibles. (Le `PaginationButton` autonome, si un hôte l'utilise, émet un `div` avec un gestionnaire de clic à la place — sans rôle, sans étape de tabulation.)
- Rien ne marque la page courante comme telle aux technologies d'assistance : `hk-pagination-active` est une classe, et aucun `aria-current="page"` (ni `aria-pressed`) n'est écrit, si bien que la page sélectionnée est annoncée comme tous les autres nombres.
- La barre n'a ni repère, ni liste, ni rôle de groupe, et les flèches n'ont pas de nom accessible : le seul contenu du bouton est un glyphe SVG sans `aria-label` ni `title`, donc un lecteur d'écran atteint un bouton sans nom pour précédent et suivant.
- Les boutons de points de suspension sont des `<button>` contenant une icône de points, eux aussi sans nom ; ils ouvrent un popover dont le contenu (un champ numérique, une flèche de validation, une ligne d'intervalle) se trouve hors du nom du bouton.
- Le sélecteur de taille est un `<select>` natif dont les options s'écrivent « `<n>` / page » ; il n'a pas de `<label>` associé, si bien que le contrôle est annoncé sans son but au-delà du texte des options.
- La lecture de total est du texte nu sans libellé, donc « 51-100 of 250 » se lit comme une suite de nombres plutôt que comme un intervalle d'un total.

## Composants associés

- `HkCardList` — la liste Vue qui possède lignes, total, état vide et son paginateur ; le remplacement d'une barre montée à côté de lignes libres.
- [LoadMore](./load-more.md) et [InfiniteTail](./infinite-tail.md) — faire croître une liste sur place au lieu de la paginer.
- [Cell](./cell.md) et [Table](./table.md) — les lignes qu'un paginateur entraîne, et le tableau Rust pour lequel elles ont été écrites.
- `ScrollProgressDock` — où vous en êtes dans une longue liste, plutôt que sur quelle page.
