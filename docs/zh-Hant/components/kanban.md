---
title: 看板
icon: kanban
component:
  layer: layer3
  group: canvas-visualization
  order: 230
  vue: HkKanban
  rust: Kanban
---

# Kanban 看板

`HkKanban` 是帶型別的、可拖曳卡片的板的基礎視圖：有序的**泳道**，各自帶自己的頁首，各自持有可在泳道之間拖曳的卡片。板渲染泳道並回報一次完成的放置——宿主套用它，也可以拒絕它。

- 它刻意**不是**瀑布流的變體：瀑布流把一條流列舉成欄，板則是一組泳道，其身分是它們的 key，而其卡片會移動。
- 板是宿主模型的視圖，永不是它的擁有者。卡片內容、`laneSize` 之外的泳道尺寸，以及每一次資料改動都留在宿主。
- 由邊連在一起的節點表面是 [Board](./board.md)；攝影機下的自由格式內容是 [NodeCanvas](./node-canvas.md)。

## 匯入

```tsx
import { HkKanban } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Kanban, KanbanLane, KanbanCard, KanbanAxis, KanbanDrag, KanbanMove
use hikari_components::prelude::*; // KanbanProps, rsx!, VNode
```

在 Rust 裡鏡像是普通函式 `Kanban(KanbanProps { … })`；在 `rsx!` 裡元素形式是 `Kanban { … }`。

## 泳道、卡片與條帶

渲染是根、一條水平條，以及每條泳道一個 `<section>`：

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

空的 `lanes` 陣列渲染 `empty` 插槽（條完全不渲染）。`laneSize` 是 CSS 長度，以 `--hk-kanban-lane-size` 到達樣式表——在 `horizontal` 與 `both` 板上是寬度，在 `vertical` 板上是高度。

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

## 軸與泳道模型

`axis` 是 `horizontal`（泳道並排，預設）、`vertical`（泳道堆疊）或 `both`——板的泳道軸與卡片軸彼此獨立，而 `both` 兩個方向都捲動條。`dockTailClearance` 把外殼發布的 `--hk-scroll-tail-bottom` 花在流內的尾端間隔上，好讓浮動停靠永不蓋住最後一列；它只在 `vertical` / `both` 板上有效，因為水平條把尾端帶在交叉軸上，那裡不生成間隔。

Vue 取三個回呼——`laneKeyOf`、`cardsOf`、`cardKeyOf`——因為它渲染不透明的 `unknown` 值。鏡像把它們收合成 `KanbanLane { key, cards, header, footer }` 與 `KanbanCard { key, content }`，那是「帶 key 的泳道承載帶 key 的卡片」的 Rust 形態。空白泳道 key 回落到 `lane-{index}`、空白卡片 key 回落到 `{laneKey}#{index}`，所以即使宿主沒有身分，每條泳道與卡片仍可尋址。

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

`vertical` 板把泳道沿條往下堆疊，每條泳道把 `laneSize` 當成它的**高度**——同一個 prop，不同的軸。`draggable: false` 時沒有卡片帶 `draggable="true"`，也沒有放置路徑是活的。

## 拖放：什麼在移動，以及回報什麼

Vue 搭**原生**拖放事件：卡片上的 `dragstart` 記錄它，泳道上的 `dragover` 把該泳道標成目標，`dragleave` 只在指標真的離開泳道時清除高亮，而 `drop` 解析指標落在泳道內的哪裡並發出 `move`。

`move` 負載命名兩端：`fromLaneKey` / `fromIndex` / `toLaneKey` / `toIndex`，加上卡片。`toIndex` 在**目標泳道移除前的座標**裡——落在某張卡片上命名該卡片當前的索引，落進空隙、落在頁首、落在頁腳或落在尾端則命名卡片數（附加到尾端的語意）。插入到已不再持有被拖卡片的清單的宿主，在同泳道往前放時要左移一格。落在它自己開始的那張卡片上不算移動，也不會發出。

鏡像保留同樣的契約，但讀它的 API 時有兩處差異要緊：

- **手勢鏈是滑鼠式的，不是原生 DnD。** `drag*` 事件經由沒有資料的泛用通道，所以具型別的 `DragEvent` 處理器從不在真實目標上觸發。鏡像把這條鏈改基於 `mousedown` → `mouseenter` → `mouseleave` → `mouseup` 加上根層級 `mouseup`，與它的可拖曳清單及網格所用的同一套範式。**觸控拖曳不可用**（輕觸仍可點擊），而板外的釋放永遠到不了它。
- **`dragging` 與 `over_lane` 是 props，不是內部 refs。** tairitsu 元件不得持有狀態，所以在飛的卡片（`KanbanDrag { lane_key, index, card_key }`）與被高亮的泳道都是受控的。鏡像回報 `on_card_drag_start`、`on_lane_drag_over`、`on_lane_drag_leave`、`on_move` 與 `on_drag_end`，而宿主把兩個 props 寫回。`over_index` 是宿主所量測的原始命中測試，由 `kanban_drop_index` 轉成 Vue 所算的同樣索引。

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

Vue 卡片是互動的那個：把「c2」從 *To do* 拖出來放進 *Doing*，板就套用宿主所寫的移動。Rust 卡片是同一手勢凍結在它最有資訊量的那一刻——根帶 `data-dragging`，而 *Doing* 泳道帶 `data-drop-target`——因為快照從不執行拖曳。

<!-- api:start -->
## API

### Vue

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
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

**事件**

| 事件 | 負載 |
| --- | --- |
| `move` | — |

### Rust

**屬性** — `Kanban`

| 屬性 | 類型 | 預設值 | 說明 |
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

## 無障礙

- `ariaLabel` 命名板的根區域。泳道是帶 `data-lane` 屬性但沒有自己無障礙名稱的 section 元素：泳道的名稱住在頁首插槽，而 strong 元素不是標題，所以大綱裡沒有任何東西說「To do」/「Doing」。
- 卡片是 div。它們不可聚焦、沒有角色，而且在 Vue 形態裡帶 `draggable="true"`，瀏覽器把它暴露成純指標可負擔性。沒有鍵盤方式撿起卡片，也沒有移動的播報。
- 鏡像的滑鼠式鏈整個去掉了原生拖曳契約，所以螢幕閱讀器把移動的卡片看成普通內容：沒有 `aria-grabbed`、沒有 `aria-dropeffect`，兩側都沒有放置播報。
- 條是捲動容器；鍵盤使用者只有在它可聚焦時才到得了，而元件不安排這件事。當泳道必須不用指標也能捲動時，請給宿主的包裝一個 `tabindex`。
- `dragging` 與 `over_lane` 是沒有無障礙對應物的樣式鉤子——高亮只有顏色，所以色盲使用者得不到「這個泳道會接受卡片」的確認。移動回報才是可靠訊號。

## 相關元件

- [Board](./board.md) —— 節點與邊的表面，用於圖而不是卡片泳道。
