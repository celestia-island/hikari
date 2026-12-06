---
title: Kanban
icon: kanban
component:
  layer: layer3
  group: canvas-visualization
  order: 230
  vue: HkKanban
  rust: Kanban
---

# Kanban

`HkKanban` is the base view for a board of typed, draggable cards: ordered **lanes**, each with its own header, each holding cards that can be dragged between lanes. The board renders the lanes and reports a completed drop — the host applies it, and may reject it.

- It is deliberately **not** a waterfall variant: a waterfall enumerates one stream into columns, a board is a set of lanes whose identity is their key and whose cards move.
- A board is a view of the host's model, never its owner. Card content, lane sizing beyond `laneSize`, and every data mutation stay with the host.
- A surface of nodes wired together by edges is [Board](./board.md); free-form content under a camera is [NodeCanvas](./node-canvas.md).

## Import

```tsx
import { HkKanban } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Kanban, KanbanLane, KanbanCard, KanbanAxis, KanbanDrag, KanbanMove
use hikari_components::prelude::*; // KanbanProps, rsx!, VNode
```

In Rust the mirror is a plain function, `Kanban(KanbanProps { … })`; inside `rsx!` the element form is `Kanban { … }`.

## Lanes, cards and the strip

The render is a root, a horizontal strip, and one `<section>` per lane:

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

An empty `lanes` array renders the `empty` slot (the strip is not rendered at all). `laneSize` is a CSS length that reaches the sheet as `--hk-kanban-lane-size` — a width on `horizontal` and `both` boards, a height on `vertical` ones.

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

## Axes and the lane model

`axis` is `horizontal` (lanes side by side, the default), `vertical` (lanes stacked) or `both` — a board's lane axis and its card axis are independent, and `both` scrolls the strip on both. `dockTailClearance` spends the shell-published `--hk-scroll-tail-bottom` as an in-flow tail spacer so a floating dock never covers the last row; it is only effective on `vertical` / `both` boards, because a horizontal strip carries its tail on the cross axis where no spacer is generated.

Vue takes four callbacks — `laneKeyOf`, `cardsOf`, `cardKeyOf` — because it renders opaque `unknown` values. The mirror collapses them into `KanbanLane { key, cards, header, footer }` and `KanbanCard { key, content }`, which is the Rust form of "a keyed lane carrying keyed cards". A blank lane key falls back to `lane-{index}` and a blank card key to `{laneKey}#{index}`, so every lane and card stays addressable even when the host has no identity for it.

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

A `vertical` board stacks lanes down the strip and each lane gets the `laneSize` as its **height** — the same prop, a different axis. With `draggable: false` no card carries `draggable="true"` and no drop path is live.

## Drag and drop: what moves and what is reported

Vue rides the **native** drag-and-drop events: `dragstart` on a card records it, `dragover` on a lane highlights that lane as the target, `dragleave` clears the highlight only when the pointer truly exits the lane, and `drop` resolves where inside the lane the pointer landed and emits `move`.

The `move` payload names both ends: `fromLaneKey` / `fromIndex` / `toLaneKey` / `toIndex`, plus the card. `toIndex` is in the **target lane's pre-removal coordinates** — a drop on a card names that card's current index, a drop into a gap, on the header, on the footer or at the tail names the card count (the append-to-end semantic). A host inserting into a list that no longer holds the dragged card shifts one slot left for same-lane forward drops. A drop on the card it started from is not a move and is not emitted.

The mirror keeps the same contract with two differences that matter when reading its API:

- **The gesture chain is mouse-based, not native DnD.** `drag*` events route through a data-less generic channel, so a typed `DragEvent` handler never fires on the real target. The mirror re-bases the chain on `mousedown` → `mouseenter` → `mouseleave` → `mouseup` plus a root-level `mouseup`, the same paradigm its draggable list and grid use. **Touch dragging is unavailable** (a tap still clicks), and a release outside the board never reaches it.
- **`dragging` and `over_lane` are props, not internal refs.** A tairitsu component may not hold state, so the card in flight (`KanbanDrag { lane_key, index, card_key }`) and the highlighted lane are controlled. The mirror reports `on_card_drag_start`, `on_lane_drag_over`, `on_lane_drag_leave`, `on_move` and `on_drag_end`, and the host writes the two props back. `over_index` is the raw hit test the host measured, which `kanban_drop_index` turns into the same index Vue computes.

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

The Vue card is the interactive one: drag "c2" out of *To do* and drop it into *Doing*, and the board applies the move the host wrote. The Rust card is that same gesture frozen at its most informative instant — the root carries `data-dragging`, and the *Doing* lane carries `data-drop-target` — because a snapshot never runs a drag.

<!-- api:start -->
## API

### Vue

**Props**

| Name | Type | Default | Required |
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

**Emits**

| Event | Payload |
| --- | --- |
| `move` | — |

### Rust

**Props** — `Kanban`

| Prop | Type | Default | Description |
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

## Accessibility

- `ariaLabel` names the board's root region. Lanes are section elements with a `data-lane` attribute but no accessible name of their own: the header slot is where the lane's name lives, and a strong element is not a heading, so nothing in the outline says "To do" / "Doing".
- Cards are divs. They are not focusable, have no role, and — in the Vue form — carry `draggable="true"`, which the browser exposes as a pointer-only affordance. There is no keyboard way to pick up a card and no announcement of a move.
- The mirror's mouse-based chain removes the native drag contract entirely, so a screen reader sees a moving card as ordinary content: no `aria-grabbed`, no `aria-dropeffect` and no drop announcement on either side.
- The strip is a scroll container; a keyboard user reaches it only if it is focusable, which the component does not arrange. Give the host's wrapper a `tabindex` when the lanes must be scrollable without a pointer.
- `dragging` and `over_lane` are styling hooks with no accessible counterpart — the highlight is colour only, so a colour-blind user gets no confirmation that the lane will accept the card. The move report is the reliable signal.

## Related components

- [Board](./board.md) — the node-and-edge surface, for graphs rather than lanes of cards.
