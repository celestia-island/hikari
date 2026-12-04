---
title: DraggableList Liste déplaçable
icon: grip
component:
  layer: layer2
  group: tables-lists
  order: 80
  vue: HkDraggableList
  rust: DraggableList
---

# DraggableList Liste déplaçable

`HkDraggableList` est une liste réordonnançable : une colonne de lignes `role="list"`, chacune avec une poignée de préhension sur son bord de tête et une voie d'actions en queue, où une pression puis un déplacement remet à l'hôte un nouvel ordre au lieu d'en animer un elle-même. Elle possède le geste (seuil, fantôme, marqueur de substitut, garde de clic) et le balisage ; l'ordre des lignes reste le tableau de l'hôte.

- Recourez-y quand les objets ont un ordre que l'utilisateur peut changer — une échelle de facteurs, l'ordre de colonnes d'une vue enregistrée, une file de tâches. Pour une liste que personne ne réordonne, [ListRow](./list-row.md) ou [Table](./table.md) est plus simple ; pour une grille de tuiles réordonnées dans deux dimensions, [DraggableGrid](./draggable-grid.md).
- Le composant **ne réordonne jamais ses propres props**. `reorder(fromIndex, toIndex)` est une demande : l'hôte l'applique à son tableau et renvoie le nouveau, si bien que chaque réordonnancement est une écriture annulable.
- Les filtres au-dessus de la liste appartiennent à [FilterBar](./filter-bar.md) ou à [FilterTrigger](./filter-trigger.md) ; cette page ne couvre que la liste.

## Importation

```tsx
import { HkDraggableList, type DragListItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DraggableList, DraggableListItem, DraggableListDrag, DraggableListDrop
use hikari_components::prelude::*; // DraggableListProps, rsx!, VNode
```

La forme Rust est une fonction ordinaire, `DraggableList(DraggableListProps { … })`, nourrie par `DraggableListItem::new(key, content)` (plus `.with_actions(…)`). Dans `rsx!`, `items`, `locked_keys` et `class` peuvent être omis ; les deux props de glisser sont des `Option` et valent par défaut « au repos ».

## Lignes, clés et cycle de vie du glisser

Un élément est `{ key, locked?, … }` : `key` est l'identité de la ligne (sa clé de patch et ce que rapportent les gestionnaires d'événement), `locked` est accepté mais jamais lu — le verrouillage s'exprime avec `lockedKeys` seul. Le corps de ligne et la voie d'actions viennent des slots `item` et `actions` (chacun `{ item, index, locked }`). Les lignes sont `role="listitem"` dans `role="list"`, et le nom accessible de la liste est `label` (`aria-label`) ; sans lui la liste reste une liste, simplement sans nom.

Un glisser épingle trois choses visibles. La **ligne source** passe `data-dragging="true"` (atténuée) ; la racine passe `data-dragging=""` tant que le geste est vivant ; la ligne **sous le substitut** porte `data-placeholder="before"` quand elle est au-dessus de la source et `after` quand elle est en dessous — le bord est l'écart dans lequel la ligne va se déplacer. Les lignes verrouillées passent `data-locked="true"` et cachent leur poignée (`data-hidden`), en gardant la voie réservée pour que les colonnes de contenu restent alignées. Quand chaque ligne est verrouillée, la racine porte `data-all-locked="true"` et la feuille replie la voie — une liste qui ne peut pas se réordonner ne doit pas montrer des poignées qui ne font rien.

L'ordre ne change qu'à l'écriture de l'hôte : `reorder(from, to)` se déclenche au relâchement, et seulement quand le substitut a quitté la ligne source.

```hikari tsx
import { HkDraggableList, type DragListItem } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const items = ref([
  { key: "density", title: "Density" },
  { key: "region", title: "Region" },
  { key: "tier", title: "Tier" },
  { key: "tenant", title: "Tenant", locked: true },
]);

export default () => (
  <div style={frame}>
    <HkDraggableList
      items={items.value}
      lockedKeys={["tenant"]}
      label="Panel order"
      onReorder={(fromIndex: number, toIndex: number) => {
        const next = items.value.slice();
        const [moved] = next.splice(fromIndex, 1);
        next.splice(toIndex, 0, moved);
        items.value = next;
      }}
    >
      {{
        item: ({ item }: { item: DragListItem }) => <span>{String(item.title)}</span>,
      }}
    </HkDraggableList>
    <p>Order: {items.value.map((item) => item.title).join(" · ")}</p>
  </div>
);
```

```hikari rust
fn row(key: &str, title: &str) -> DraggableListItem {
    DraggableListItem::new(
        key,
        rsx! { span { "{title}" } },
    )
}

rsx! {
    div { style: "width:360px",
        DraggableList {
            items: vec![
                row("density", "Density"),
                row("region", "Region"),
                row("tier", "Tier"),
                row("tenant", "Tenant"),
            ],
            locked_keys: vec!["tenant".to_string()],
            label: Some("Panel order".to_string()),
        }
    }
}
```

**Le glisser lui-même ne peut pas être montré dans la carte Rust.** Le miroir n'a pas de moteur de pointeur : glissez les lignes TSX et la liste se réordonne parce que l'hôte a appliqué `reorder` ; la carte Rust est une capture au repos de la même liste, et son `rsx!` n'exécute jamais de geste. Le côté Rust peint l'*état* du glisser depuis des props (voir plus bas), donc un aperçu statique est tout ce qu'il peut être.

## La forme Rust : un miroir d'état, pas un moteur

`DraggableList` rend le même DOM que `HkDraggableList` en plein glisser, mais depuis des props au lieu d'un geste. `dragging_index` est le `drag.fromIndex` de Vue, `placeholder_index` est `drag.placeholderIndex`, et laisser `placeholder_index` absent garde le défaut propre à Vue : le substitut démarre sur la ligne source. Chaque point que Vue observe par une mesure DOM est ici soit une fonction de rappel soit une fonction pure — `on_drag_start` se déclenche à la pression de la ligne, `on_drag_over` à la ligne dans laquelle le pointeur entre (le test de cible propre au navigateur), et `draggable_list_placeholder_for` refait la marche de milieu de Vue à partir des milieux mesurés que l'hôte fournit. La capture du pointeur, le fantôme cloné (`div.hk-draggable-list-ghost` n'est pas rendu — ses règles de feuille sont enregistrées, donc une surcouche d'hôte qui opte pour la classe se peint à l'identique), l'hystérésis d'armement de 5 px (`draggable_list_armed`) et l'avalement de clic de 300 ms (`draggable_list_swallow_click`, avec l'horodatage que l'hôte garde) sont à l'hôte, parce qu'aucun ne peut vivre dans un miroir qui ne stocke rien.

```hikari tsx
import { HkDraggableList, type DragListItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "320px" };
const rows: DragListItem[] = [
  { key: "a", title: "Alpha" },
  { key: "b", title: "Bravo" },
  { key: "c", title: "Charlie" },
];

export default () => (
  <div style={frame}>
    <HkDraggableList items={rows} label="Settled">
      {{ item: ({ item }: { item: DragListItem }) => <span>{String(item.title)}</span> }}
    </HkDraggableList>
  </div>
);
```

```hikari rust
fn row(key: &str, title: &str) -> DraggableListItem {
    DraggableListItem::new(key, rsx! { span { "{title}" } })
}

rsx! {
    div { style: "width:320px",
        div { style: "display:grid;gap:12px",
            DraggableList {
                items: vec![row("a", "Alpha"), row("b", "Bravo"), row("c", "Charlie")],
                label: Some("Settled".to_string()),
            }
            DraggableList {
                items: vec![row("a", "Alpha"), row("b", "Bravo"), row("c", "Charlie")],
                label: Some("Mid-drag, row 0 dragged onto row 2".to_string()),
                dragging_index: Some(0),
                placeholder_index: Some(2),
            }
        }
    }
}
```

La seconde liste Rust est l'état que la carte TSX ne peut atteindre qu'en glissant : la ligne 0 est la source atténuée et la ligne 2 écrit `data-placeholder="after"`. Les deux cartes montrent d'abord la **même liste au repos** ; côté Rust, une capture équivalente est tout ce qui est disponible, donc un lecteur qui compare les deux devrait glisser la première liste TSX et observer la seconde liste Rust.

## Verrouillage, la voie de poignée et les lignes façonnées par l'hôte

Trois choses décident de ce qu'une ligne peut montrer. `lockedKeys` est le seul canal de verrouillage (correspondance par clé), et il change trois surfaces d'un coup : le `data-locked` de la ligne, sa poignée cachée et le marqueur de racine tout-verrouillé. Le slot `handle` remplace la poignée par défaut sur chaque ligne — passez-le pour dessiner un autre glyphe, pas pour déplacer la poignée, dont la voie est fixe pour que les lignes restent alignées. Le slot `actions` se rend dans une voie à côté du contenu (jamais dedans), si bien qu'une ligne garde un corps pleine largeur quels que soient les boutons qu'elle porte, et les lignes verrouillées peuvent encore porter des actions.

`axis="horizontal"` dispose les lignes en une rangée qui ne se coupe jamais et n'échange que la géométrie du pointeur — l'armement lit `|dx|` au lieu de l'hypoténuse, le fantôme suit les deux axes, et le substitut compare des milieux horizontaux. Rôles, slots, voie réservée et contrat de validation au relâchement sont identiques sur les deux axes. `class` est ajoutée après la classe racine propre au composant ; la voie de contenu est à styler par l'hôte.

```hikari tsx
import { HkDraggableList, type DragListItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const rows: DragListItem[] = [
  { key: "left", title: "Left" },
  { key: "center", title: "Center" },
  { key: "right", title: "Right" },
];

export default () => (
  <div style={frame}>
    <HkDraggableList items={rows} axis="horizontal" label="Column order">
      {{
        item: ({ item }: { item: DragListItem }) => <span>{String(item.title)}</span>,
        actions: ({ item }: { item: DragListItem }) => <button type="button">{`Toggle ${String(item.title)}`}</button>,
      }}
    </HkDraggableList>
  </div>
);
```

```hikari rust
fn cell(key: &str, title: &str) -> DraggableListItem {
    DraggableListItem::new(key, rsx! { span { "{title}" } }).with_actions(rsx! {
        button { "{format!("Toggle {title}")}" }
    })
}

rsx! {
    div { style: "width:420px",
        DraggableList {
            items: vec![cell("left", "Left"), cell("center", "Center"), cell("right", "Right")],
            label: Some("Column order".to_string()),
        }
    }
}
```

La voie de queue est par élément en Rust (`DraggableListItem::actions`) là où celle de Vue est un slot au niveau du composant : remplissez chaque élément et le DOM est identique à l'octet, n'en remplissez aucun et il correspond à la sortie sans slot de Vue, et le cas mixte — impossible en Vue — ne rend la voie que là où elle a été fournie. `axis` n'a pas de pendant Rust ; le miroir est la liste verticale, et son slot `handle` est la poignée unique pour chaque ligne.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `items` | `Array as PropType<DragListItem[]>` | — | ✓ |
| `lockedKeys` | `Array as PropType<string[]>` | `() => []` | — |
| `label` | `String` | `undefined` | — |
| `axis` | <code>String as PropType&lt;"vertical" &#124; "horizontal"&gt;</code> | `"vertical"` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `reorder` | `number, number` |

### Rust

**Propriétés** — `DraggableList`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `items` | `Vec<DraggableListItem>` | `[]` | The rows, in render order (Vue: `items`, required). |
| `locked_keys` | `Vec<String>` | `[]` | Row keys that may not be dragged (Vue: `lockedKeys`). |
| `label` | `Option<String>` | `None` | The list's accessible name (Vue: `aria-label` on the `role="list"` root; `""` renders no attribute — Vue's <code>props.label &#124;&#124; undefined</code>). |
| `dragging_index` | `Option<usize>` | `None` | CONTROLLED: the source row index (Vue: `drag.fromIndex`). |
| `placeholder_index` | `Option<usize>` | `None` | CONTROLLED: the placeholder row index (Vue: `drag.placeholderIndex`). |
| `handle` | `Option<Element>` | `None` | Custom grip glyph (Vue: the `handle` slot, one glyph for every row). |
| `class` | `String` | `""` | Extra class appended to the root (Vue merges the fallthrough class). |
| `on_drag_start` | `Option<EventHandler<DraggableListDrag>>` | `None` | Fires when a press starts a drag candidate (Vue: `onPointerDown`). |
| `on_drag_over` | `Option<EventHandler<usize>>` | `None` | Fires with the row index the pointer entered (Vue: the recomputed placeholder). |
| `on_drop` | `Option<EventHandler<DraggableListDrop>>` | `None` | Fires with Vue's `reorder(fromIndex, toIndex)` payload when the drop is real. |
| `on_drag_end` | `Option<EventHandler<DraggableListDrag>>` | `None` | Fires when a drag is released (Vue: `drag.value = null`). |

<!-- api:end -->

## Accessibilité

- La racine est un `role="list"` et chaque ligne un `role="listitem"` ; la structure est annoncée que `label` la nomme ou non, donc passez `label` (« Panel order ») et gardez le texte propre des lignes signifiant.
- La poignée est un dessin, pas un contrôle : elle ne porte ni rôle, ni nom, ni tabindex, et c'est une décoration `aria-hidden`. Le geste de réordonnancement n'est qu'au pointeur — un utilisateur au clavier n'a aucun équivalent sur ce composant, donc exposez le même changement d'ordre par vos propres contrôles (des boutons monter / descendre dans le slot `actions`, ou une poignée de glisser dans un autre widget) quand l'ordre compte.
- L'état verrouillé s'exprime par `data-locked` et la poignée cachée, pas par `aria-disabled` ; si le verrou doit atteindre les technologies d'assistance, dites-le dans le contenu de la ligne ou dans un `aria-label` sur le contrôle propre à la ligne.
- Rien du glisser n'est annoncé : le fantôme, le bord du substitut et l'atténuation de la source sont de l'état visuel. Un réordonnancement se termine en silence, donc l'hôte devrait annoncer le résultat (une région live polie, ou le focus qui reste sur le contrôle propre à la ligne déplacée).

## Composants associés

- [DraggableGrid](./draggable-grid.md) — le même geste sur des rangées de cellules, avec un slot d'ajout et une ligne fantôme.
- [ListRow](./list-row.md) — une ligne statique, quand rien ne se réordonne.
- [Table](./table.md) — le conteneur tabulaire que ces listes nourrissent.
- [FilterBar](./filter-bar.md) — la rangée de filtres sous laquelle se place habituellement une liste réordonnançable.
