---
title: لوحة كانبان
icon: kanban
component:
  layer: layer3
  group: canvas-visualization
  order: 230
  vue: HkKanban
  rust: Kanban
---

# Kanban لوحة كانبان

`HkKanban` هو العرض الأساسي للوحة من البطاقات المطبوعة النوع والقابلة للسحب: **مسارات** مرتّبة، لكل منها رأسه الخاص، وكل منها يحمل بطاقات يمكن سحبها بين المسارات. وترسم اللوحة المسارات وتُبلّغ عن إفلات مكتمل — والمضيف يطبّقه، وقد يرفضه.

- هي **ليست** عمداً متغيّراً من الشلال: فالشلال يعدّد تدفقاً واحداً في أعمدة، أما اللوحة فمجموعة مسارات هويتها مفتاحها وبطاقاتها تتحرك.
- اللوحة عرض لنموذج المضيف، لا مالكه أبداً. فمحتوى البطاقات وأحجام المسارات بما يتجاوز `laneSize` وكل تغيير في البيانات تبقى عند المضيف.
- السطح المؤلف من عقد تربطها حواف هو [Board](./board.md)؛ والمحتوى الحر تحت كاميرا هو [NodeCanvas](./node-canvas.md).

## الاستيراد

```tsx
import { HkKanban } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Kanban, KanbanLane, KanbanCard, KanbanAxis, KanbanDrag, KanbanMove
use hikari_components::prelude::*; // KanbanProps, rsx!, VNode
```

في Rust النظير دالة عادية، `Kanban(KanbanProps { … })`؛ وداخل `rsx!` تكون صيغة العنصر `Kanban { … }`.

## المسارات والبطاقات والشريط

الرسم جذر، وشريط أفقي، وعنصر `<section>` واحد لكل مسار:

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

مصفوفة `lanes` الفارغة ترسم فتحة `empty` (فالشريط لا يُرسم على الإطلاق). و`laneSize` طول CSS يصل إلى ملف الأنماط كـ `--hk-kanban-lane-size` — عرضاً في لوحات `horizontal` و`both`، وارتفاعاً في اللوحات `vertical`.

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

## المحاور ونموذج المسار

`axis` هي `horizontal` (المسارات متجاورة، وهي الافتراضية)، أو `vertical` (المسارات مكدّسة)، أو `both` — فمحور مسارات اللوحة ومحور بطاقاتها مستقلان، و`both` يمرّر الشريط على المحورين. و`dockTailClearance` ينفق `--hk-scroll-tail-bottom` المنشورة من القشرة كفاصل ذيل داخل التدفق حتى لا يغطي رصيف عائم الصف الأخير؛ ولا يكون فعّالاً إلا في لوحات `vertical` / `both`، لأن الشريط الأفقي يحمل ذيله على المحور المتقاطع حيث لا يُولَّد أي فاصل.

تأخذ Vue أربع دوال ردّ — `laneKeyOf` و`cardsOf` و`cardKeyOf` — لأنها ترسم قيماً معتمة `unknown`. ويطويها النظير إلى `KanbanLane { key, cards, header, footer }` و`KanbanCard { key, content }`، وهما صيغة Rust لـ "مسار مفتاحي يحمل بطاقات مفتاحية". ومفتاح المسار الفارغ يرتد إلى `lane-{index}` ومفتاح البطاقة الفارغ إلى `{laneKey}#{index}`، فيبقى كل مسار وكل بطاقة قابلين للعنونة حتى حين لا يملك المضيف هوية لهما.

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

لوحة `vertical` تكدّس المسارات في الشريط ويحصل كل مسار على `laneSize` **ارتفاعاً** — الخاصية نفسها، بمعنى محور آخر. ومع `draggable: false` لا تحمل أي بطاقة `draggable="true"` ولا مسار إفلات حيّ.

## السحب والإفلات: ما يتحرك وما يُبلَّغ عنه

تستعمل Vue **حوادث السحب والإفلات الأصلية**: فـ `dragstart` على بطاقة يسجّلها، و`dragover` على مسار يبرزه هدفاً، و`dragleave` يمسح الإبراز فقط حين يخرج المؤشر فعلاً من المسار، و`drop` يحلّ موضع هبوط المؤشر داخل المسار ويُطلق `move`.

يسمّي محتوى `move` الطرفين: `fromLaneKey` / `fromIndex` / `toLaneKey` / `toIndex`، زائد البطاقة. و`toIndex` **بإحداثيات المسار الهدف قبل الإزالة** — فالإفلات على بطاقة يسمّي فهرسها الحالي، والإفلات في فجوة، أو على الرأس، أو على التذييل، أو عند الذيل يسمّي عدد البطاقات (دلالة الإضافة إلى النهاية). والمضيف الذي يُدرج في قائمة لم تعد تحمل البطاقة المسحوبة يزيح موضعاً واحداً يساراً للإفلاتات الأمامية داخل المسار نفسه. والإفلات على البطاقة التي بدأ منها ليس نقلاً ولا يُطلَق.

يحفظ النظير العقد نفسه باختلافين يهمّان عند قراءة واجهته:

- **سلسلة الإيماءات مبنية على الفأرة لا على السحب والإفلات الأصلي.** فحوادث `drag*` تُمرَّر عبر قناة عامة بلا بيانات، فمعالج `DragEvent` مطبوع النوع لا يُطلق أبداً على الهدف الحقيقي. ويعيد النظير تأسيس السلسلة على `mousedown` → `mouseenter` → `mouseleave` → `mouseup` زائد `mouseup` على مستوى الجذر، وهو النموذج نفسه الذي تستخدمه قائمته وشبكته القابلتان للسحب. **السحب باللمس غير متاح** (فالنقرة ما زالت تنقر)، والإفلات خارج اللوحة لا يبلغه أبداً.
- **`dragging` و`over_lane` خصائص لا refs داخلية.** فمكوّن tairitsu لا يجوز أن يحفظ حالة، فالبطاقة في الطريق (`KanbanDrag { lane_key, index, card_key }`) والمسار المبرز متحكَّم فيهما. ويبلّغ النظير عبر `on_card_drag_start` و`on_lane_drag_over` و`on_lane_drag_leave` و`on_move` و`on_drag_end`، ويكتب المضيف الخاصيتين رجوعاً. و`over_index` هو اختبار الإصابة الخام الذي قاسه المضيف، ويحوّله `kanban_drop_index` إلى الفهرس نفسه الذي تحسبه Vue.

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
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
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

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `move` | — |

### Rust

**الخصائص** — `Kanban`

| الخاصية | النوع | الافتراضي | الوصف |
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

بطاقة Vue هي التفاعلية: اسحب "c2" من *To do* وأفلتها في *Doing*، فتطبّق اللوحة النقل الذي كتبه المضيف. وبطاقة Rust هي الإيماءة نفسها مجمّدة عند أكثر لحظاتها إفادة — فالجذر يحمل `data-dragging`، ومسار *Doing* يحمل `data-drop-target` — لأن المقتطف لا يشغّل سحباً أبداً.

## إمكانية الوصول

- `ariaLabel` تسمّي منطقة الجذر في اللوحة. والمسارات عناصر section بسمة `data-lane` لكن بلا اسم مفيد خاص بها: ففتحة الرأس هي موضع اسم المسار، والعنصر strong ليس عنواناً، فلا شيء في المخطط يقول "To do" / "Doing".
- البطاقات عناصر div. غير قابلة للتركيز، بلا دور، وفي صيغة Vue تحمل `draggable="true"`، وهو ما يعرضه المتصفح كأداة مؤشَّرة وحدها. ولا سبيل بلوحة المفاتيح إلى التقاط بطاقة، ولا إعلان لنقل.
- سلسلة النظير المبنية على الفأرة تزيل عقد السحب الأصلي كلياً، فيرى قارئ الشاشة بطاقة تتحرك كمحتوى عادي: لا `aria-grabbed`، ولا `aria-dropeffect`، ولا إعلان إفلات على أي جانب.
- الشريط حاوية تمرير؛ ولا يبلغه مستخدم لوحة المفاتيح إلا إن كان قابلاً للتركيز، وهو ما لا يرتّبه المكوّن. أعطِ غلاف المضيف `tabindex` حين يجب أن تكون المسارات قابلة للتمرير بلا مؤشر.
- `dragging` و`over_lane` خطافا تنميق بلا مقابل مفيد — فالإبراز لوني فقط، فلا يحصل مصاب بعمى الألوان على تأكيد بأن المسار سيقبل البطاقة. وتقرير النقل هو الإشارة الموثوقة.

## المكوّنات ذات الصلة

- [Board](./board.md) — سطح العقد والحواف، للرسوم البيانية لا لمسارات البطاقات.
