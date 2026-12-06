---
title: Канбан-доска
icon: kanban
component:
  layer: layer3
  group: canvas-visualization
  order: 230
  vue: HkKanban
  rust: Kanban
---

# Kanban Канбан-доска

`HkKanban` — это базовая доска типизированных перетаскиваемых карточек: упорядоченные **дорожки**, у каждой свой заголовок, каждая держит карточки, которые можно перетаскивать между дорожками. Доска рендерит дорожки и сообщает о завершённом сбросе — хост его применяет и может отклонить.

- Она намеренно **не** вариант водопада: водопад перечисляет один поток в столбцы, а доска — это набор дорожек, чья идентичность — их ключ, и чьи карточки двигаются.
- Доска — это вид модели хоста, но никогда её владелец. Содержимое карточек, размер дорожек за пределами `laneSize` и любая мутация данных остаются у хоста.
- Поверхность узлов, связанных рёбрами, — это [Board](./board.md); свободное содержимое под камерой — [NodeCanvas](./node-canvas.md).

## Импорт

```tsx
import { HkKanban } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Kanban, KanbanLane, KanbanCard, KanbanAxis, KanbanDrag, KanbanMove
use hikari_components::prelude::*; // KanbanProps, rsx!, VNode
```

В Rust зеркало — обычная функция, `Kanban(KanbanProps { … })`; внутри `rsx!` форма элемента — `Kanban { … }`.

## Дорожки, карточки и полоса

Рендер — это корень, горизонтальная полоса и один `<section>` на дорожку:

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

Пустой массив `lanes` рендерит слот `empty` (полоса не рендерится вовсе). `laneSize` — это длина CSS, которая доходит до таблицы стилей как `--hk-kanban-lane-size` — ширина на досках `horizontal` и `both`, высота на досках `vertical`.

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

## Оси и модель дорожек

`axis` — это `horizontal` (дорожки бок о бок, по умолчанию), `vertical` (дорожки стопкой) или `both` — ось дорожек доски и её ось карточек независимы, а `both` прокручивает полосу по обеим. `dockTailClearance` расходует публикуемую оболочкой `--hk-scroll-tail-bottom` как потоковый разделитель хвоста, чтобы плавающий док никогда не закрывал последнюю строку; он действует только на досках `vertical` / `both`, потому что горизонтальная полоса несёт свой хвост на поперечной оси, где разделитель не генерируется.

Vue принимает четыре колбэка — `laneKeyOf`, `cardsOf`, `cardKeyOf` — потому что рендерит непрозрачные значения `unknown`. Зеркало сворачивает их в `KanbanLane { key, cards, header, footer }` и `KanbanCard { key, content }`, что и есть форма Rust для «ключевая дорожка, несущая ключевые карточки». Пустой ключ дорожки откатывается к `lane-{index}`, а пустой ключ карточки — к `{laneKey}#{index}`, поэтому каждая дорожка и карточка остаётся адресуемой, даже когда у хоста нет для неё идентичности.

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

Доска `vertical` укладывает дорожки вниз по полосе, и каждая дорожка получает `laneSize` как свою **высоту** — то же свойство, другая ось. При `draggable: false` ни одна карточка не несёт `draggable="true"`, и ни один путь сброса не активен.

## Перетаскивание: что двигается и о чём сообщают

Vue едет на **нативных** событиях перетаскивания: `dragstart` на карточке её запоминает, `dragover` на дорожке подсвечивает эту дорожку как цель, `dragleave` снимает подсветку, только когда указатель действительно покидает дорожку, а `drop` определяет, куда внутри дорожки приземлился указатель, и испускает `move`.

Полезная нагрузка `move` называет оба конца: `fromLaneKey` / `fromIndex` / `toLaneKey` / `toIndex`, плюс карточку. `toIndex` — в **координатах целевой дорожки до удаления** — сброс на карточку называет её текущий индекс, сброс в зазор, на заголовок, на подвал или в хвост называет число карточек (семантика добавления в конец). Хост, вставляющий в список, который больше не держит перетаскиваемую карточку, сдвигает на один слот влево для прямых сбросов внутри одной дорожки. Сброс на карточку, с которой начали, — не перемещение и не испускается.

Зеркало держит тот же контракт с двумя отличиями, важными при чтении его API:

- **Цепочка жестов основана на мыши, а не на нативном DnD.** События `drag*` идут через общий канал без данных, поэтому типизированный обработчик `DragEvent` никогда не срабатывает на реальной цели. Зеркало перебазирует цепочку на `mousedown` → `mouseenter` → `mouseleave` → `mouseup` плюс `mouseup` на уровне корня — та же парадигма, что у его перетаскиваемого списка и сетки. **Перетаскивание касанием недоступно** (тап всё равно кликает), а отпускание вне доски до него никогда не доходит.
- **`dragging` и `over_lane` — свойства, а не внутренние ref.** Компонент tairitsu не может держать состояние, поэтому карточка в полёте (`KanbanDrag { lane_key, index, card_key }`) и подсвеченная дорожка управляемые. Зеркало сообщает `on_card_drag_start`, `on_lane_drag_over`, `on_lane_drag_leave`, `on_move` и `on_drag_end`, а хост записывает два свойства обратно. `over_index` — сырой хит-тест, который измерил хост, и который `kanban_drop_index` превращает в тот же индекс, что вычисляет Vue.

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

Карточка Vue — интерактивная: перетащи "c2" из *To do* и сбрось в *Doing*, и доска применит перемещение, которое записал хост. Карточка Rust — тот же жест, замороженный в самый информативный момент — корень несёт `data-dragging`, а дорожка *Doing* несёт `data-drop-target` — потому что снимок никогда не запускает перетаскивание.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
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

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `move` | — |

### Rust

**Свойства** — `Kanban`

| Свойство | Тип | По умолчанию | Описание |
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

## Доступность

- `ariaLabel` называет корневой регион доски. Дорожки — это элементы section с атрибутом `data-lane`, но без собственного доступного имени: слот заголовка — там, где живёт имя дорожки, а элемент strong не является заголовком, поэтому ничто в структуре не говорит "To do" / "Doing".
- Карточки — это div. Они не фокусируемы, не имеют роли и — в форме Vue — несут `draggable="true"`, что браузер экспонирует как аффорданс только для указателя. Нет клавиатурного способа взять карточку и нет объявления о перемещении.
- Цепочка на основе мыши у зеркала полностью убирает нативный контракт перетаскивания, поэтому скринридер видит движущуюся карточку как обычное содержимое: ни `aria-grabbed`, ни `aria-dropeffect`, ни объявления сброса ни с одной стороны.
- Полоса — контейнер прокрутки; пользователь клавиатуры добирается до неё, только если она фокусируема, чего компонент не устраивает. Дай обёртке хоста `tabindex`, когда дорожки должны прокручиваться без указателя.
- `dragging` и `over_lane` — хуки стилизации без доступного аналога — подсветка только цветом, поэтому пользователь с цветовой слепотой не получает подтверждения, что дорожка примет карточку. Надёжный сигнал — отчёт о перемещении.

## Связанные компоненты

- [Board](./board.md) — поверхность узлов и рёбер, для графов, а не для дорожек с карточками.
