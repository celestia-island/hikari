---
title: Pagination
icon: chevrons-right
component:
  layer: layer2
  group: tables-lists
  order: 120
  vue: HkPagination
  rust: Pagination
---

# Pagination

`HkPagination` est la barre de pagination numérotée : flèches précédent/suivant, série de pages repliée (première page, fenêtre autour de la page courante, dernière page, une ellipse partout où des pages ont été repliées), plus, en option, le compteur total et le sélecteur de taille. Elle existe pour que les listes paginées cessent d'emprunter la queue « charger plus » quand le producteur connaît déjà le nombre de pages, et pour que chaque page de liste montre une même forme de pager.

- C'est un composant **contrôlé** qui ne stocke rien : `page` entre, chaque requête sort verbatim par `update:page` (et l'événement `change`) — pas de bornage, pas de copie locale. L'hôte possède la valeur ; un hôte qui ignore une requête garde sa page.
- `pageCount` est la division de l'hôte lui-même, jamais déduite ici : un producteur qui connaît la taille de fenêtre et le total compte ses pages et envoie le nombre. La barre rend ce qu'on lui dit.
- Pour une liste dont la longueur est réellement inconnue (un flux, une queue qui grandit), utilisez [LoadMore](./load-more.md) — le pager exige un nombre de pages faisant autorité.

## Import

```tsx
import { HkPagination } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Pagination, PaginationSize, pagination_page_marks
use hikari_components::prelude::*; // PaginationProps, rsx!, VNode, EventHandler
```

La forme Rust est une fonction simple, `Pagination(PaginationProps { … })` ; dans `rsx!` la forme élément est `Pagination { … }` et toute prop sauf `page` / `page_count` peut être omise. La paire `update:page` + `change` de Vue y devient le seul `on_page_change`, et la chaîne `size` est l'enum `PaginationSize` — `Small`, `Medium` (défaut), `Large`.

## La série de pages repliée

La série montre la page 1, une fenêtre de largeur `siblings` autour de la page courante, la page `pageCount`, et une marque `…` partout où un segment de pages non listées a été replié. Les ancres portent toujours les bords : une page de la fenêtre qui EST un bord est l'ancre elle-même, et le carré n'est jamais rendu deux fois. `siblings` vaut `1` par défaut, ce qui garde cinq carrés et deux flèches sur une longue série — la forme qu'un utilisateur compte d'un coup d'œil. Un `pageCount` dégénéré (`<= 1`) rend le seul carré de première page, sans ellipse.

```hikari tsx
import { HkPagination } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "20px", width: "440px" };
const note: CSSProperties = { margin: "0", color: "#8a929e", fontSize: "12px" };

export default () => {
  const page = ref(5);
  return () => (
    <div style={frame}>
      <HkPagination page={page.value} pageCount={20} onChange={(p: number) => (page.value = p)} />
      <HkPagination page={2} pageCount={5} showTotal showSizer total={47} pageSize={10} />
      <p style={note}>A long run folds to anchors + window; a short one lists every page.</p>
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:20px;width:440px",
        Pagination { page: 5, page_count: 20 }
        Pagination {
            page: 2,
            page_count: 5,
            total: Some(47),
            page_size: Some(10),
            show_total: true,
            show_sizer: true,
        }
    }
}
```

## Compteur total et sélecteur de taille

`showTotal` rend la ligne localisée « début–fin sur total » et exige À LA FOIS `total` et `pageSize` — l'un manquant supprime la ligne plutôt que d'imprimer un dénominateur deviné. `showSizer` rend le `<select>` de taille avec la liste par défaut historique (`10 / 20 / 50 / 100`) plus la taille de l'hôte quand elle n'est pas dans la liste ; un choix émet `update:pageSize` + `sizeChange` et c'est L'HÔTE qui recalcule `pageCount` (la barre ne redit jamais la division ni le bornage).

## La brancher sur une page

La barre rapporte l'intention, la page possède les données : gardez `page` dans une ref (ou le modèle de données de la surface), relancez la requête sur `change` et rendez la fenêtre renvoyée. `disabled` refuse chaque contrôle de la barre — flèches, carrés, sélecteur — pour un instantané qui ne doit pas naviguer.

## Accessibilité

- La barre est un repère `<nav>` avec `aria-label` (« Pagination ») : un lecteur d'écran la nomme et l'utilisateur peut sauter d'une barre à l'autre dans un long document.
- Le carré courant porte `aria-current="page"` — l'état est annoncé par le bouton lui-même, pas par un emballage.
- Les flèches sont de vrais boutons avec des `aria-label` localisés (« Page précédente » / « Page suivante ») et rendent `disabled` à leurs extrémités ; une flèche désactivée sort de l'ordre de tabulation au lieu d'être annoncée comme cassée.
- Les marques `…` sont des spans `aria-hidden` : les pages repliées ne sont pas des contrôles atteignables, et une ellipse n'est pas un bouton — l'annoncer suggérerait une affordance inexistante.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `page` | `Number` | — | ✓ |
| `pageCount` | `Number` | — | ✓ |
| `total` | `Number` | `undefined` | — |
| `pageSize` | `Number` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `showTotal` | `Boolean` | `false` | — |
| `showSizer` | `Boolean` | `false` | — |
| `siblings` | `Number` | `1` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:page` | `number` |
| `change` | `number` |
| `update:pageSize` | `number` |
| `sizeChange` | `number` |

### Rust

**Propriétés** — `Pagination`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `page` | `u32` | `0` | The current page (1-based). |
| `page_count` | `u32` | `0` | How many pages exist (the host's own division; never derived here). |
| `total` | `Option<u32>` | `None` | Full item count (renders the total read-out with `show_total`). |
| `page_size` | `Option<u32>` | `None` | Items per page (sizes the sizer and the total read-out). |
| `disabled` | `bool` | `false` | Refuses every control on the bar. |
| `size` | `PaginationSize` | `PaginationSize::Medium` | Size rung (`hk-pagination-{size}`). |
| `show_total` | `bool` | `false` | Render the "start–end of total" read-out (needs `total` + `page_size`). |
| `show_sizer` | `bool` | `false` | Render the size selector. |
| `siblings` | `u32` | `1` | Unlisted pages kept visible on each side of the current one. |
| `on_page_change` | `Option<EventHandler<u32>>` | `None` | A page was asked for (Vue: the `update:page` + `change` pair). |
| `on_size_change` | `Option<EventHandler<u32>>` | `None` | A sizer option was picked (Vue: the `update:pageSize` + `sizeChange` pair). |

<!-- api:end -->

## Composants liés
