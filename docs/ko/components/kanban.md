---
title: 칸반
icon: kanban
component:
  layer: layer3
  group: canvas-visualization
  order: 230
  vue: HkKanban
  rust: Kanban
---

# Kanban 칸반

`HkKanban`은 타입화된 드래그 가능 카드 보드의 기본 뷰입니다: 순서를 가진 **레인**이 있고 각 레인은 자기 헤더를 가지며 레인 사이로 드래그될 수 있는 카드를 담습니다. 보드는 레인을 렌더링하고 완료된 drop을 보고하며, 호스트가 그것을 적용하고 거부할 수도 있습니다.

- 의도적으로 워터폴 변형이 **아닙니다**: 워터폴은 하나의 스트림을 열로 나열하지만, 보드는 각각의 신원이 키이고 카드가 이동하는 레인의 집합입니다.
- 보드는 호스트 모델의 뷰일 뿐 소유자가 아닙니다. 카드 내용, `laneSize` 외의 레인 크기 조정, 모든 데이터 변경은 호스트에 남습니다.
- 간선으로 연결된 노드의 표면은 [Board](./board.md)이고, 카메라 아래 자유 형태 콘텐츠는 [NodeCanvas](./node-canvas.md)입니다.

## 임포트

```tsx
import { HkKanban } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Kanban, KanbanLane, KanbanCard, KanbanAxis, KanbanDrag, KanbanMove
use hikari_components::prelude::*; // KanbanProps, rsx!, VNode
```

Rust에서 미러는 평범한 함수 `Kanban(KanbanProps { … })`이고, `rsx!` 안에서 엘리먼트 형태는 `Kanban { … }`입니다.

## 레인, 카드, 스트립

렌더는 루트, 가로 스트립, 레인마다 하나씩의 `<section>`입니다:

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

비어 있는 `lanes` 배열은 `empty` 슬롯를 렌더링됩니다(스트립은 전혀 렌더링되지 않습니다). `laneSize`는 시트에 `--hk-kanban-lane-size`로 도달하는 CSS 길이로, `horizontal`과 `both` 보드에서는 너비, `vertical` 보드에서는 높이입니다.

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

## 축과 레인 모델

`axis`는 `horizontal`(레인을 나란히, 기본값), `vertical`(레인을 쌓음), `both`입니다. 보드의 레인 축과 카드 축은 독립적이고 `both`는 스트립을 두 축모두에서 스크롤합니다. `dockTailClearance`는 셸이 배포한 `--hk-scroll-tail-bottom`을 in-flow 끝 스페이서로 써서 뜨는 독이 마지막 행을 덮지 않게 하며, `vertical` / `both` 보드에서만 효과가 있습니다. 가로 스트립은 교차 축에 끝을 둘고 거기서는 스페이서가 생성되지 않기 때문입니다.

Vue는 불투명한 `unknown` 값을 렌더링됩니다기 때문에 `laneKeyOf`, `cardsOf`, `cardKeyOf` 세 콜백을 받습니다. 미러는 그것들을 `KanbanLane { key, cards, header, footer }`와 `KanbanCard { key, content }`로 압축하는데, 이것이 "키를 가진 카드를 담은 키 있는 레인"의 Rust 형태입니다. 빈 레인 키는 `lane-{index}`로, 빈 카드 키는 `{laneKey}#{index}`로 되돌아가므로 호스트가 신원을 정하지 못한 경우에도 모든 레인과 카드는 찾을 수 있습니다.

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

`vertical` 보드는 스트립에 레인을 아래로 쌓고 각 레인은 `laneSize`를 **높이**로 받습니다 — 같은 prop이지만 축이 다릅니다. `draggable: false`면 어느 카드도 `draggable="true"`를 가지지 않고 드롭 경로도 살아 있지 않습니다.

## 드래그 앤 드롭: 무엇이 움직이고 무엇이 보고되는가

Vue는 **네이티브** 드래그 앤 드롭 이벤트를 사용합니다: 카드의 `dragstart`가 그것을 기록하고, 레인의 `dragover`가 그 레인을 대상으로 강조하며, `dragleave`는 포인터가 실제로 레인을 벗어날 때만 강조를 지우고, `drop`은 레인 내부 어디에 떨어졌는지를 결정해 `move`를 발생시킵니다.

`move` 페이로드는 양 끝단을 이름붙입니다: `fromLaneKey` / `fromIndex` / `toLaneKey` / `toIndex`와 카드 자체입니다. `toIndex`는 **대상 레인의 제거 전 좌표**입니다 — 카드 위에 놓으면 그 카드의 현재 인덱스를, 간격·헤더·푸터·끝에 놓으면 카드 수를 이름붙입니다(끝에 추가하는 의미입니다). 드래그한 카드가 이미 없는 리스트에 삽입하는 호스트는 같은 레인 앞쪽 drop에서은 한 슬롯 왼쪽으로 보정합니다. 시작한 카드 자체 위에 놓는 것은 이동이 아니므로 발생되지 않습니다.

미러는 같은 계약을 유지하지만 API를 읽을 때 중요한 두 차이가 있습니다:

- **제스처 체인은 네이티브 DnD가 아니라 마우스 기반입니다.** `drag*` 이벤트는 데이터 없는 범용 채널로 라우팅되므로 타입화된 `DragEvent` 핸들러는 실제 대상에서 절대 발생하지 않습니다. 미러는 체인을 `mousedown` → `mouseenter` → `mouseleave` → `mouseup`과 루트 수준 `mouseup`으로 재구성하는데, 드래그 가능 리스트와 그리드가 쓰는 같은 패러다임입니다. **터치 드래그는 사용할 수 없으며**(탭은 여전히 클릭입니다), 보드 밖에서의 놓음은 보드에 도달하지 않습니다.
- **`dragging`과 `over_lane`은 내부 ref가 아니라 prop입니다.** tairitsu 컴포넌트는 상태를 소유할 수 없으므로 움직이는 카드(`KanbanDrag { lane_key, index, card_key }`)와 강조된 레인은 제어됩니다. 미러는 `on_card_drag_start`, `on_lane_drag_over`, `on_lane_drag_leave`, `on_move`, `on_drag_end` 를 보고하고 호스트가 두 prop을 되씁니다. `over_index`는 호스트가 측정한 버더 힐 테스트이고, `kanban_drop_index`가 그것을 Vue가 계산하는 같은 인덱스로 바꿉니다.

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

Vue 카드가 상호작용하는 쪽입니다: "할 일"에서 "c2"를 끌어 "하는 중"에 놓으면 호스트가 쓴 이동을 보드가 적용합니다. Rust 카드는 같은 제스처를 가장 많은 정보를 담은 순간에 얼린 것입니다 — 루트가 `data-dragging`을, "하는 중" 레인이 `data-drop-target`를 가지는 데, 스냅샷은 드래그를 절대 실행하지 않기 때문입니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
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

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `move` | — |

### Rust

**속성** — `Kanban`

| 속성 | 타입 | 기본값 | 설명 |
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

## 접근성

- `ariaLabel`은 보드 루트 영역의 이름입니다. 레인은 `data-lane` 속성을 가진 section 엘리먼트이지만 자체 접근 가능한 이름이 없습니다: 레인의 이름은 헤더 슬롯에 있고, strong 엘리먼트는 제목이 아니므로 아웃라인 어디에도 "할 일" / "하는 중"이 나타나지 않습니다.
- 카드는 div입니다. 포커스를 받지 않고 역할도 없으며, Vue 형태에서는 `draggable="true"`를 가지는데 브라우저가 이를 포인터 전용 어포던스로 노출합니다. 카드를 집는 키보드 방법은 없고 이동에 대한 알림도 없습니다.
- 미러의 마우스 기반 체인은 네이티브 드래그 계약을 통째로 제거하므로 스크린 리더는 움직이는 카드를 평범한 콘텐츠로 본다: 양쪽 모두 `aria-grabbed`도, `aria-dropeffect`도, drop 알림도 없습니다.
- 스트립은 스크롤 컨테이너이고 키보드 사용자는 그것이 포커스 가능해야만 도달할 수 있는데 컴포넌트가 그것을 마련하지 않습니다. 포인터 없이 레인을 스크롤해야 한다면 호스트 래퍼에 `tabindex`를 주십시오.
- `dragging`과 `over_lane`은 스타일링 후크이자 접근성 대응물이 없습니다. 강조가 색상뿐이므로 색각 약자는 레인이 카드를 받을지 확인할 수 없습니다. 이동 보고가 신뢰할 수 있는 신호입니다.

## 관련 컴포넌트

- [Board](./board.md) — 카드의 레인이 아니라 그래프를 위한 노드-간선 표면입니다.
