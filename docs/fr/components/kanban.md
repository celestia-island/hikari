---
title: Tableau kanban
icon: kanban
component:
  layer: layer3
  group: canvas-visualization
  order: 230
  vue: HkKanban
  rust: Kanban
---

# Kanban Tableau kanban

`HkKanban` est la vue de base d'un plateau de cartes typées et déplaçables : des **voies** ordonnées, chacune avec son propre en-tête, chacune tenant des cartes qu'on peut glisser d'une voie à l'autre. Le plateau rend les voies et rapporte un dépôt terminé — c'est l'hôte qui l'applique, et il peut le refuser.

- Ce n'est délibérément **pas** une variante de cascade : une cascade énumère un flux en colonnes, un plateau est un ensemble de voies dont l'identité est leur clé et dont les cartes se déplacent.
- Un plateau est une vue du modèle de l'hôte, jamais son propriétaire. Le contenu des cartes, le dimensionnement des voies au-delà de `laneSize` et chaque mutation de données restent à l'hôte.
- Une surface de nœuds reliés par des arêtes est [Board](./board.md) ; du contenu libre sous une caméra est [NodeCanvas](./node-canvas.md).

## Importation

```tsx
import { HkKanban } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Kanban, KanbanLane, KanbanCard, KanbanAxis, KanbanDrag, KanbanMove
use hikari_components::prelude::*; // KanbanProps, rsx!, VNode
```

En Rust, le miroir est une fonction ordinaire, `Kanban(KanbanProps { … })` ; dans `rsx!`, la forme élément est `Kanban { … }`.

## Voies, cartes et la bande

Le rendu est une racine, une bande horizontale et une `<section>` par voie :

```text
div.hk-kanban [class] [aria-label] data-axis data-dragging?
  div.hk-scroll-container.hk-kanban-strip data-axis data-dock-tail="true"
    div.hk-kanban-lanes
      section.hk-kanban-lane data-lane data-drop-target?
        header.hk-kanban-lane-header     ← laneHeader slot
        div.hk-kanban-cards
          div.hk-kanban-card data-card data-card-index [draggable]
          div.hk-kanban-lane-tail        ← keeps the empty space hittable
        footer                           ← the laneFooter slot
```

Un tableau `lanes` vide rend le slot `empty` (la bande n'est pas rendue du tout). `laneSize` est une longueur CSS qui atteint la feuille comme `--hk-kanban-lane-size` — une largeur sur les plateaux `horizontal` et `both`, une hauteur sur les `vertical`.

```hikari tsx
import { HkKanban } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

type Lane = { id: string; title: string; cards: string[] };
type Card = { id: string; title: string };

const frame: CSSProperties = { height: "240px" };
const lanes: Lane[] = [
  { id: "todo", title: "To do", cards: ["c1", "c2"] },
  { id: "doing", title: "Doing", cards: ["c3"] },
  { id: "done", title: "Done", cards: [] },
];

export default () => (
  <div style={frame}>
    <HkKanban
      lanes={lanes}
      laneKeyOf={(lane) => (lane as Lane).id}
      cardsOf={(lane) => (lane as Lane).cards}
      cardKeyOf={(card) => (card as string)}
      laneSize="200px"
      ariaLabel="Release board"
      v-slots={{
        laneHeader: (slot: { lane: unknown; laneKey: string }) => (
          <strong>{(slot.lane as Lane).title}</strong>
        ),
        card: (slot: { card: unknown }) => <div>{(slot.card as string).toUpperCase()}</div>,
      }}
    />
  </div>
);
```

```hikari rust
let lanes = vec![
    KanbanLane {
        header: rsx! { strong { "To do" } },
        ..KanbanLane::new("todo", vec![KanbanCard::new("c1", rsx! { div { "C1" } }), KanbanCard::new("c2", rsx! { div { "C2" } })])
    },
    KanbanLane {
        header: rsx! { strong { "Doing" } },
        ..KanbanLane::new("doing", vec![KanbanCard::new("c3", rsx! { div { "C3" } })])
    },
    KanbanLane { header: rsx! { strong { "Done" } }, ..KanbanLane::new("done", vec![]) },
];
rsx! {
    div { style: "height:240px",
        Kanban {
            lanes: lanes,
            lane_size: Some("200px".to_string()),
            aria_label: Some("Release board".to_string()),
        }
    }
}
```

## Axes et le modèle de voie

`axis` vaut `horizontal` (voies côte à côte, le défaut), `vertical` (voies empilées) ou `both` — l'axe des voies d'un plateau et son axe de cartes sont indépendants, et `both` fait défiler la bande sur les deux. `dockTailClearance` dépense le `--hk-scroll-tail-bottom` publié par la coquille comme espaceur de queue dans le flux, pour qu'un ancrage flottant ne couvre jamais la dernière rangée ; il n'agit que sur les plateaux `vertical` / `both`, parce qu'une bande horizontale porte sa queue sur l'axe transversal où aucun espaceur n'est généré.

Vue prend quatre fonctions de rappel — `laneKeyOf`, `cardsOf`, `cardKeyOf` — parce qu'il rend des valeurs `unknown` opaques. Le miroir les replie en `KanbanLane { key, cards, header, footer }` et `KanbanCard { key, content }`, ce qui est la forme Rust de « une voie indexée portant des cartes indexées ». Une clé de voie vide retombe sur `lane-{index}` et une clé de carte vide sur `{laneKey}#{index}`, pour que chaque voie et chaque carte reste adressable même quand l'hôte n'a aucune identité pour elle.

```hikari tsx
import { HkKanban } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

type Lane = { id: string; title: string; cards: string[] };

const frame: CSSProperties = { height: "300px" };
const lanes: Lane[] = [
  { id: "intake", title: "Intake", cards: ["a", "b"] },
  { id: "review", title: "Review", cards: ["c"] },
];

export default () => (
  <div style={frame}>
    <HkKanban
      lanes={lanes}
      laneKeyOf={(lane) => (lane as Lane).id}
      cardsOf={(lane) => (lane as Lane).cards}
      axis="vertical"
      laneSize="96px"
      draggable={false}
      ariaLabel="Intake queue"
      v-slots={{
        laneHeader: (slot: { lane: unknown }) => <strong>{(slot.lane as Lane).title}</strong>,
        card: (slot: { card: unknown }) => <span>{slot.card as string}</span>,
      }}
    />
  </div>
);
```

```hikari rust
let lanes = vec![
    KanbanLane { header: rsx! { strong { "Intake" } }, ..KanbanLane::new("intake", vec![KanbanCard::new("a", rsx! { span { "a" } }), KanbanCard::new("b", rsx! { span { "b" } })]) },
    KanbanLane { header: rsx! { strong { "Review" } }, ..KanbanLane::new("review", vec![KanbanCard::new("c", rsx! { span { "c" } })]) },
];
rsx! {
    div { style: "height:300px",
        Kanban {
            lanes: lanes,
            axis: KanbanAxis::Vertical,
            lane_size: Some("96px".to_string()),
            draggable: false,
            aria_label: Some("Intake queue".to_string()),
        }
    }
}
```

Un plateau `vertical` empile les voies dans la bande et chaque voie prend `laneSize` comme **hauteur** — le même prop, un autre axe. Avec `draggable: false`, aucune carte ne porte `draggable="true"` et aucun chemin de dépôt n'est vivant.

## Glisser-déposer : ce qui bouge et ce qui est rapporté

Vue utilise les événements de glisser-déposer **natifs** : `dragstart` sur une carte l'enregistre, `dragover` sur une voie met cette voie en évidence comme cible, `dragleave` efface la mise en évidence seulement quand le pointeur sort réellement de la voie, et `drop` résout où, dans la voie, le pointeur a atterri, puis émet `move`.

La charge `move` nomme les deux bouts : `fromLaneKey` / `fromIndex` / `toLaneKey` / `toIndex`, plus la carte. `toIndex` est dans les **coordonnées d'avant retrait de la voie cible** — un dépôt sur une carte nomme l'index courant de cette carte, un dépôt dans un interstice, sur l'en-tête, sur le pied ou en queue nomme le compte de cartes (la sémantique d'ajout en fin). Un hôte qui insère dans une liste qui ne tient plus la carte glissée décale d'un cran à gauche pour les dépôts en avant dans la même voie. Un dépôt sur la carte d'où l'on est parti n'est pas un déplacement et n'est pas émis.

Le miroir garde le même contrat avec deux différences qui comptent à la lecture de son API :

- **La chaîne de geste est à la souris, pas le glisser-déposer natif.** Les événements `drag*` passent par un canal générique sans données, si bien qu'un gestionnaire typé `DragEvent` ne se déclenche jamais sur la vraie cible. Le miroir re-base la chaîne sur `mousedown` → `mouseenter` → `mouseleave` → `mouseup` plus un `mouseup` au niveau de la racine, le même paradigme que sa liste et sa grille déplaçables. **Le glisser tactile est indisponible** (une tape clique encore), et un relâchement hors du plateau ne l'atteint jamais.
- **`dragging` et `over_lane` sont des props, pas des refs internes.** Un composant tairitsu ne peut pas tenir d'état, donc la carte en vol (`KanbanDrag { lane_key, index, card_key }`) et la voie en évidence sont contrôlées. Le miroir rapporte `on_card_drag_start`, `on_lane_drag_over`, `on_lane_drag_leave`, `on_move` et `on_drag_end`, et c'est l'hôte qui réécrit les deux props. `over_index` est le test de collision brut que l'hôte a mesuré, que `kanban_drop_index` transforme en l'index que Vue calcule.

```hikari tsx
import { HkKanban } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

type Lane = { id: string; title: string; cards: string[] };

const frame: CSSProperties = { height: "240px" };

export default () => {
  const lanes = ref<Lane[]>([
    { id: "todo", title: "To do", cards: ["c1", "c2"] },
    { id: "doing", title: "Doing", cards: [] },
  ]);
  const moves = ref(0);
  return (
    <div style={frame}>
      <HkKanban
        lanes={lanes.value}
        laneKeyOf={(lane) => (lane as Lane).id}
        cardsOf={(lane) => (lane as Lane).cards}
        cardKeyOf={(card) => (card as string)}
        draggable={true}
        laneSize="180px"
        ariaLabel="Draggable board"
        onMove={(move: { card: unknown; fromLaneKey: string; toLaneKey: string; toIndex: number }) => {
          moves.value += 1;
          const from = lanes.value.find((lane) => lane.id === move.fromLaneKey);
          const to = lanes.value.find((lane) => lane.id === move.toLaneKey);
          const card = move.card as string;
          if (!from || !to) return;
          from.cards = from.cards.filter((entry) => entry !== card);
          to.cards = [...to.cards.slice(0, move.toIndex), card, ...to.cards.slice(move.toIndex)];
        }}
        v-slots={{
          laneHeader: (slot: { lane: unknown }) => <strong>{(slot.lane as Lane).title}</strong>,
          card: (slot: { card: unknown }) => <span>{slot.card as string}</span>,
        }}
      />
      <p>Moves applied: {moves.value}</p>
    </div>
  );
};
```

```hikari rust
let lanes = vec![
    KanbanLane { header: rsx! { strong { "To do" } }, ..KanbanLane::new("todo", vec![KanbanCard::new("c1", rsx! { span { "c1" } }), KanbanCard::new("c2", rsx! { span { "c2" } })]) },
    KanbanLane { header: rsx! { strong { "Doing" } }, ..KanbanLane::new("doing", vec![]) },
];
rsx! {
    div { style: "height:240px",
        Kanban {
            lanes: lanes,
            draggable: true,
            lane_size: Some("180px".to_string()),
            dragging: Some(KanbanDrag { lane_key: "todo".to_string(), index: 1, card_key: "c2".to_string() }),
            over_lane: Some("doing".to_string()),
            aria_label: Some("Draggable board".to_string()),
        }
    }
}
```

La carte Vue est l'interactive : glissez « c2 » hors de *To do* et déposez-la dans *Doing*, et le plateau applique le déplacement que l'hôte a écrit. La carte Rust est ce même geste figé à son instant le plus informatif — la racine porte `data-dragging`, et la voie *Doing* porte `data-drop-target` — parce qu'une capture n'exécute jamais de glisser.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `lanes` | `Array as PropType<readonly unknown[]>` | — | ✓ |
| `laneKeyOf` | `Function as PropType<(lane: unknown, index: number) => string>` | — | ✓ |
| `cardsOf` | `Function as PropType<(lane: unknown, index: number) => readonly unknown[]>` | — | ✓ |
| `cardKeyOf` | `Function as PropType<(card: unknown, index: number) => string>` | `undefined` | — |
| `axis` | `String as PropType<KanbanAxis>` | `"horizontal"` | — |
| `laneSize` | `String` | `undefined` | — |
| `draggable` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `dockTailClearance` | `Boolean` | `false` | — |
| `dockMode` | <code>String as PropType&lt;"pin" &#124; "ride"&gt;</code> | `"pin"` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `move` | — |

### Rust

**Propriétés** — `Kanban`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `lanes` | `Vec<KanbanLane>` | `[]` | The lanes, in display order (Vue `lanes`, required). |
| `axis` | `KanbanAxis` | `KanbanAxis::Horizontal` | Which way the board scrolls (Vue `axis`). |
| `lane_size` | `Option<String>` | `None` | CSS width (horizontal / both) or height (vertical) of one lane (Vue `laneSize`; omitted when unset). |
| `draggable` | `bool` | `false` | Whether cards can be dragged between lanes (Vue `draggable`). |
| `aria_label` | `Option<String>` | `None` | Accessible name for the board region (Vue `ariaLabel`). |
| `dock_tail_clearance` | `bool` | `false` | Spend the shell-published `--hk-scroll-tail-bottom` as an in-flow tail spacer (Vue `dockTailClearance`). |
| `dragging` | `Option<KanbanDrag>` | `None` | The card in flight — CONTROLLED (Vue's internal `dragging` ref). |
| `over_lane` | `Option<String>` | `None` | The lane the pointer is over — CONTROLLED (Vue's internal `dropTarget` ref). |
| `over_index` | `Option<i64>` | `None` | The raw landing index the host's hit test read inside `over_lane` (Vue: `dropIndexWithin`'s `data-card-index` reading). |
| `empty` | `Option<Element>` | `None` | What to render when there are no lanes (Vue's `empty` slot). |
| `class` | `String` | `""` | Extra class appended to the board root (Vue's attribute fallthrough). |
| `on_card_drag_start` | `Option<EventHandler<KanbanDrag>>` | `None` | Fired when a card drag starts (Vue: `onDragStart` writing `dragging`). |
| `on_lane_drag_over` | `Option<EventHandler<String>>` | `None` | Fired when a lane becomes a candidate target (Vue: `onDragOver` assigning `dropTarget`); only while `draggable` AND a card is in flight. |
| `on_lane_drag_leave` | `Option<EventHandler<String>>` | `None` | Fired when the pointer leaves a lane (Vue: `onDragLeave` clearing `dropTarget`). |
| `on_move` | `Option<EventHandler<KanbanMove>>` | `None` | Fired with the resolved move (Vue: the `move` emit). |
| `on_drag_end` | `Option<EventHandler<()>>` | `None` | Fired when the drag gesture ends (Vue: `onDragEnd`, which clears both internal refs — both are host state here). |

<!-- api:end -->

## Accessibilité

- `ariaLabel` nomme la région racine du plateau. Les voies sont des éléments de section avec un attribut `data-lane` mais aucun nom accessible propre : le slot d'en-tête est là où vit le nom de la voie, et un élément `strong` n'est pas un titre, donc rien dans le plan ne dit « To do » / « Doing ».
- Les cartes sont des div. Elles ne sont pas focalisables, n'ont aucun rôle et — dans la forme Vue — portent `draggable="true"`, que le navigateur expose comme une affordance réservée au pointeur. Il n'y a aucun moyen clavier de prendre une carte et aucune annonce d'un déplacement.
- La chaîne à la souris du miroir retire entièrement le contrat de glisser natif, donc un lecteur d'écran voit une carte qui bouge comme du contenu ordinaire : ni `aria-grabbed`, ni `aria-dropeffect`, et aucune annonce de dépôt d'aucun côté.
- La bande est un conteneur de défilement ; un utilisateur au clavier ne l'atteint que si elle est focalisable, ce que le composant n'arrange pas. Donnez un `tabindex` à l'enveloppe de l'hôte quand les voies doivent être défilables sans pointeur.
- `dragging` et `over_lane` sont des accroches de style sans contrepartie accessible — la mise en évidence n'est que de la couleur, donc un utilisateur daltonien n'obtient aucune confirmation que la voie acceptera la carte. Le rapport de déplacement est le signal fiable.

## Composants associés

- [Board](./board.md) — la surface nœuds-et-arêtes, pour les graphes plutôt que les voies de cartes.
