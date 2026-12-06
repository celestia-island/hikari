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

# Kanban

`HkKanban` 是带类型、可拖拽卡片的板的基础视图：有序的**泳道**，每条泳道有自己的页头，每条泳道装着可以在泳道之间拖动的卡片。板渲染泳道并报告一次完成的放下——宿主去应用它，并且可以拒绝它。

- 它刻意**不是**瀑布流变体：瀑布流把一条流枚举成列，而板是一组泳道，泳道的身份是它的键，卡片在其中移动。
- 板是宿主模型的一个视图，绝不是它的所有者。卡片内容、超出 `laneSize` 的泳道尺寸，以及每一次数据改动都留在宿主那里。
- 由连线接起来的节点表面是 [Board](./board.md)；相机下的自由内容 [NodeCanvas](./node-canvas.md)。

## 导入

Rust 里镜像是普通函数 `Kanban(KanbanProps { … })`；在 `rsx!` 里元素写法是 `Kanban { … }`。

```tsx
import { HkKanban } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Kanban, KanbanLane, KanbanCard, KanbanAxis, KanbanDrag, KanbanMove
use hikari_components::prelude::*; // KanbanProps, rsx!, VNode
```

## 泳道、卡片与条带

渲染是一个根节点、一条水平条带，以及每条泳道一个 `<section>`：

空的 `lanes` 数组会渲染 `empty` 插槽（条带完全不渲染）。`laneSize` 是一个以 `--hk-kanban-lane-size` 到达样式表的 CSS 长度——在 `horizontal` 与 `both` 板上是宽度，在 `vertical` 板上是高度。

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

## 轴向与泳道模型

`axis` 是 `horizontal`（泳道并排，默认）、`vertical`（泳道堆叠）或 `both`——板的泳道轴与卡片轴互相独立，而 `both` 让条带在两个方向都能滚。`dockTailClearance` 把外壳发布的 `--hk-scroll-tail-bottom` 用作一条在流内的尾部占位，好让浮动停靠栏永不盖住最后一行；它只在 `vertical` / `both` 板上有效，因为水平条带把它的尾部带在交叉轴上，那里不会生成占位。

Vue 接收四个回调——`laneKeyOf`、`cardsOf`、`cardKeyOf`——因为它渲染的是不透明的 `unknown` 值。镜像把它们收敛成 `KanbanLane { key, cards, header, footer }` 与 `KanbanCard { key, content }`，也就是「一条带键的泳道装着带键的卡片」的 Rust 形态。空的泳道键回退到 `lane-{index}`，空的卡片键回退到 `{laneKey}#{index}`，所以即使宿主对它们没有身份，每条泳道和每张卡片都仍然可寻址。

`vertical` 板让泳道沿条带向下堆叠，每条泳道把 `laneSize` 作为自己的**高度**——同一个 prop，不同的轴。`draggable: false` 时没有卡片带 `draggable="true"`，也没有放下的路径是活的。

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

## 拖放：什么在移动，什么被报告

Vue 走**原生**拖放事件：卡片上的 `dragstart` 记录它，泳道上的 `dragover` 把那条泳道高亮为目标，`dragleave` 只在指针真正离开泳道时才清除高亮，而 `drop` 解析指针落在泳道内哪里并发出 `move`。

`move` 载荷两端都点明：`fromLaneKey` / `fromIndex` / `toLaneKey` / `toIndex`，外加那张卡片。`toIndex` 位于**目标泳道移除前的坐标**——落在某张卡片上就命名那张卡片的当前索引，落在空隙、页头、页脚或尾部就命名卡片数量（追加到末尾的语义）。往一个已不再包含被拖卡片的列表里插入的宿主，对同泳道向前放的会左移一格。落在它出发的那张卡片上不是移动，也不会发出。

镜像保持同一份契约，但有两个在阅读它的 API 时很重要的差异：

- **手势链基于鼠标，不是原生 DnD。** `drag*` 事件经一条无数据的通用通道转发，所以带类型的 `DragEvent` 处理器永远不会在真实目标上触发。镜像把这条链换基到 `mousedown` → `mouseenter` → `mouseleave` → `mouseup` 加一个根级 `mouseup`，与它可拖拽列表和网格用的同一范式。**触摸拖动不可用**（轻触仍然会点击），而板外的释放永远到不了它。
- **`dragging` 与 `over_lane` 是 prop，不是内部 ref。** tairitsu 组件不许持有状态，所以飞行中的卡片（`KanbanDrag { lane_key, index, card_key }`）与高亮的泳道都是受控的。镜像报告 `on_card_drag_start`、`on_lane_drag_over`、`on_lane_drag_leave`、`on_move` 与 `on_drag_end`，宿主把两个 prop 写回去。`over_index` 是宿主测出的原始命中测试，`kanban_drop_index` 把它变成与 Vue 相同的索引。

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

Vue 卡片是交互式的那个：把「c2」从 *To do* 拖出来、放进 *Doing*，板会应用宿主写下的移动。Rust 卡片是同一个手势冻在它信息最丰富的时刻——根节点带 `data-dragging`，而 *Doing* 泳道带 `data-drop-target`——因为快照从不跑拖动。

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

<!-- api:start -->
## API

### Vue

**属性**

| 名称 | 类型 | 默认值 | 必填 |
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

| 事件 | 载荷 |
| --- | --- |
| `move` | — |

### Rust

**属性** — `Kanban`

| 属性 | 类型 | 默认值 | 说明 |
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

## 无障碍

- `ariaLabel` 给板的根区域命名。泳道是带 `data-lane` 属性的 section 元素，但没有自己的无障碍名称：页头插槽才是泳道名字所在之处，而 strong 元素不是标题，所以大纲里没有任何东西说「To do」/「Doing」。
- 卡片是 div。它们不可聚焦、没有角色，而且在 Vue 形态里带 `draggable="true"`，浏览器把它暴露为仅指针的入口。没有键盘方式拿起卡片，也没有移动的播报。
- 镜像基于鼠标的那条链把原生拖拽契约整个移除，所以屏幕阅读器看到的移动卡片就是普通内容：两侧都没有 `aria-grabbed`、没有 `aria-dropeffect`，也没有放下播报。
- 条带是滚动容器；键盘用户只有在它可聚焦时才够得到它，而组件并不安排这一点。当泳道必须不用指针也能滚动时，请给宿主的包装器一个 `tabindex`。
- `dragging` 与 `over_lane` 是没有无障碍对应物的样式钩子——高亮只有颜色，所以色盲用户得不到「这条泳道会接收卡片」的确认。移动报告才是可靠的信号。

## 相关组件

- [Board](./board.md)——节点与连线表面，用于图而不是卡片泳道。
