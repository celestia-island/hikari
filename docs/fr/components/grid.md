---
title: Grid Grille
icon: grid-3x3
component:
  layer: layer2
  group: scroll-layout
  order: 120
  rust: Grid
  rust_parts: [Row, Col]
---

# Grid Grille

`Grid` est le système de colonnes réservé à Rust : une grille CSS de `columns` pistes égales dont les enfants sont des `Col`, chacune réclamant une portée (et facultativement un décalage). `Row` est le pendant flex de la même famille — une rangée flex enveloppante avec écart, justification et alignement — et les deux sont documentés ensemble ici parce qu'un `Col` n'a pas de sens sans sa grille.

Cette page documente une **surface de migration héritée**. La famille s'est installée dans la crate Rust avant l'existence des pages de composants, et `packages/vue/src` ne fournit aucun `HkGrid` / `HkRow` / `HkCol`, donc il n'y a ni jumeau Vue ni miroir de feuille de style partagé. Pour du nouveau travail, ce sont un CSS Grid ou un flexbox ordinaires sur le balisage propre à l'hôte qui le remplacent — la seule vraie surface du composant est un `grid-template-columns` en ligne plus un `grid-column` en ligne par colonne, ce que le CSS fait directement — ou un `Container` quand le besoin est une enveloppe responsive à largeur maximale plutôt que des colonnes.

- Un squelette de page entier relève de l'hôte ; le cadre hérité est [Layout](./layout.md).
- Le rythme vertical et les écarts entre blocs sont `Space` ; une règle entre blocs est [Divider](./divider.md).
- Un bloc de contenu titré qui contient une grille est `Section`.

## Importation

```rust
use hikari_components::*;          // Grid, Row, Col
use hikari_components::prelude::*; // rsx!, VNode
```

Chacun est une fonction ordinaire : `Grid(GridProps { … })`, `Col(ColProps { … })`, `Row(RowProps { … })`. Tous trois ont `children` comme champ obligatoire, et aucune des trois structures de props n'est réexportée par le prelude — un hôte qui a besoin d'en nommer une la prend dans `hikari_components` lui-même. Dans `rsx!`, chaque prop peut être omise sauf le champ de slot obligatoire — et ce champ doit être nommé dans cette famille (voir ci-dessous), donc chaque exemple le passe explicitement.

## Grid et Col

`Grid` écrit `grid-template-columns: repeat({columns}, minmax(0, 1fr))` en ligne, avec `columns` valant 12 par défaut ; `gap` choisit un palier dans un ensemble clos — `sm` (0,5 rem), `md` (1 rem, par défaut) et `lg` (1,5 rem) — et tout le reste retombe sur `md`. Un contenu long ne peut pas faire éclater la piste, parce que `minmax(0, 1fr)` laisse les pistes rétrécir sous la largeur de leur contenu.

`Col` écrit `grid-column: span N` en ligne depuis `span`, et `grid-column: {offset + 1} / span N` quand `offset` est posé — le décalage est le nombre de pistes à sauter, et le `.hk-col` de la feuille n'ajoute que `min-width: 0`. `span` vaut 12 par défaut quand il est omis, si bien qu'un `Col` nu prend toute la rangée.

## Nommer le slot d'enfants

Dans cette famille, les enfants arrivent par un champ littéralement nommé `children`, écrit `children: Some(rsx! { … })` sur les trois composants — la même forme sur `Grid`, `Col` et `Row`. Un `Grid { Col { … } }` nu ne compile pas : la macro remet les nœuds du bloc au slot comme un nœud ordinaire tandis que le slot attend un `Option<VNode>` (`E0308: expected Option<VNode>, found VNode`). Omettre entièrement le champ panique au rendu avec `` `children` is required but was not provided ``.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;text-align:left;max-width:460px",
        Grid { columns: 12, gap: "lg".to_string(), children: Some(rsx! {
            Col { span: Some(4), children: Some(rsx! { p { "Four of twelve" } }) }
            Col { span: Some(8), children: Some(rsx! { p { "Eight of twelve" } }) }
            Col { span: Some(6), children: Some(rsx! { p { "Six of twelve" } }) }
            Col { span: Some(6), children: Some(rsx! { p { "Six of twelve" } }) }
        }) }
    }
}
```

## Décalage et Row

`offset` saute des pistes avant que la colonne ne commence, ce qui est la façon de pousser une colonne au bord de queue sans colonne de bourrage vide : `span: 4, offset: 4` dans une grille à douze pistes commence à la piste cinq et en couvre quatre.

`Row` est le frère flex : `gap` lit les mêmes paliers `sm` / `md` / `lg` (`md` par défaut), `wrap` vaut `true` par défaut, `justify` prend `start` (par défaut), `center`, `end`, `between` ou `around`, et `align` prend `start`, `end`, `stretch` ou `center` (par défaut). `rtl` supplante la direction de mise en page du thème pour l'instance, en basculant la rangée en `row-reverse`. Les styles en ligne écrits par le composant viennent d'abord et le prop `style` est ajouté en dernier, si bien qu'un hôte peut surcharger une déclaration qui ne lui a pas plu.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;text-align:left;max-width:460px",
        Grid { columns: 12, gap: "md".to_string(), children: Some(rsx! {
            Col { span: Some(4), children: Some(rsx! { p { "Four columns" } }) }
            Col { span: Some(4), offset: Some(4), children: Some(rsx! { p { "Pushed right" } }) }
        }) }
        Row {
            gap: "sm".to_string(),
            justify: "between".to_string(),
            children: Some(rsx! {
                p { "Left" }
                p { "Right" }
            }),
        }
    }
}
```

## Portées responsives

`span_md` et `span_lg` remplissent les classes utilitaires `md:col-span-*` / `lg:col-span-*`, et les points de rupture sont ceux de la feuille : `md` à partir de 768 px, `lg` à partir de 1024 px. `span_sm` est déclaré mais n'a aucun pendant dans la feuille de style — il n'y a pas de règle `sm:col-span-*` et rien ne le lit, si bien que l'omettre ne change rien à l'écran. Il n'y a **aucun** point de rupture derrière la classe de base — `.col-responsive` est `grid-column: span 12` et le composant écrit aussi `grid-column: span N` en ligne, donc sur une fenêtre sous 768 px une colonne couvre encore sa portée de base, pas douze. Un hôte qui a besoin d'un vrai empilement mobile d'abord pose lui-même la déclaration en ligne ou utilise ses propres classes.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;text-align:left;max-width:460px",
        Grid { columns: 12, gap: "sm".to_string(), children: Some(rsx! {
            Col { span: Some(4), span_md: Some(6), span_lg: Some(3), children: Some(rsx! { p { "Responsive" } }) }
            Col { span: Some(4), span_md: Some(6), span_lg: Some(9), children: Some(rsx! { p { "Responsive" } }) }
        }) }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propriétés** — `Grid`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `columns` | `u8` | `12` | — |
| `gap` | `String` | `"md".to_string()` | — |
| `class` | `String` | `""` | — |


**Propriétés** — `Row`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `gap` | `String` | `"md".to_string()` | — |
| `wrap` | `bool` | `true` | — |
| `justify` | `String` | `"start".to_string()` | — |
| `align` | `String` | `"center".to_string()` | — |
| `rtl` | `Option<bool>` | `None` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |


**Propriétés** — `Col`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `span` | `Option<u8>` | `None` | — |
| `span_sm` | `Option<u8>` | `None` | — |
| `span_md` | `Option<u8>` | `None` | — |
| `span_lg` | `Option<u8>` | `None` | — |
| `offset` | `Option<u8>` | `None` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## Accessibilité

- `Grid`, `Col` et `Row` rendent de simples `div` sans rôle, sans repère et sans nom ; l'ordre de lecture et de tabulation est l'ordre du DOM que l'hôte a écrit, et un réordonnancement visuel par `offset` ou par une `Row` inversée ne le change pas — gardez l'ordre du DOM signifiant pour les utilisateurs au clavier et de lecteur d'écran.
- Le retour à la ligne (`Row.wrap`, le défaut) peut réordonner visuellement les éléments sur les fenêtres étroites ; rien n'annonce ce reflux, donc évitez de séparer un libellé de son contrôle au fil du retour à la ligne.
- Il n'y a ici ni gestion du focus ni gestion du clavier ; les étapes de focus viennent du contenu.
- `Grid` écrit la liste des pistes en ligne, donc une feuille de style d'hôte ne peut pas y ajouter un point de rupture sans surcharger la déclaration en ligne.

## Composants associés

- [Layout](./layout.md) — le cadre de page hérité dont la rangée de corps tient un aparté et une région principale.
- `Container` — l'enveloppe responsive à largeur maximale pour le contenu de page.
- `Space` — la primitive d'empilement et d'écart pour le rythme vertical entre les rangées de grille.
- [Divider](./divider.md) — la ligne de règle, quand une région a besoin d'un bord visible plutôt que d'un écart.
