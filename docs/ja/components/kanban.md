---
title: カンバン
icon: kanban
component:
  layer: layer3
  group: canvas-visualization
  order: 230
  vue: HkKanban
  rust: Kanban
---

# Kanban

`HkKanban` は型付きでドラッグ可能なカードの板のベースのビューです。順序付きの **レーン** があり、それぞれが自前のヘッダーを持ち、レーンの間をドラッグできるカードを収めます。板はレーンを描画し、完了したドロップを報告します。ホストが適用し、拒否することもできます。

- 意図的にウォーターフォールの変種では **ありません**。ウォーターフォールは 1 つのストリームを列に列挙し、板はキーが身元でありカードが動くレーンの集合です。
- 板はホストのモデルのビューであって、その所有者になることは決してありません。カードの内容、`laneSize` を超えるレーンのサイズ、そしてすべてのデータの変更はホストに残ります。
- エッジで接続されたノードのサーフェスは [Board](./board.md)、カメラの下の自由な内容は [NodeCanvas](./node-canvas.md) です。

## インポート

```tsx
import { HkKanban } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Kanban, KanbanLane, KanbanCard, KanbanAxis, KanbanDrag, KanbanMove
use hikari_components::prelude::*; // KanbanProps, rsx!, VNode
```

Rust ではミラーは通常の関数 `Kanban(KanbanProps { … })` で、`rsx!` の中では要素形式 `Kanban { … }` になります。

## レーン、カード、ストリップ

描画はルート、横方向のストリップ、そしてレーンごとに 1 つの `<section>` です。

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

空の `lanes` 配列は `empty` スロットを描画します（ストリップはまったく描画されません）。`laneSize` はシートに `--hk-kanban-lane-size` として届く CSS の長さで、`horizontal` と `both` の板では幅、`vertical` の板では高さになります。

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

## 軸とレーンのモデル

`axis` は `horizontal`（レーンを並べる。既定）、`vertical`（レーンを積む）、`both` です。板のレーンの軸とカードの軸は独立で、`both` はストリップを両方向にスクロールさせます。`dockTailClearance` はシェルが公開する `--hk-scroll-tail-bottom` をフロー内の末尾のスペーサーとして使い、浮かぶドックが最後の行を覆わないようにします。効くのは `vertical` / `both` の板だけです。横方向のストリップは末尾を交差軸に載せ、そこではスペーサーが生成されないからです。

Vue は 4 つのコールバック（`laneKeyOf`、`cardsOf`、`cardKeyOf`）を取ります。不透明な `unknown` の値を描画するからです。ミラーはそれらを `KanbanLane { key, cards, header, footer }` と `KanbanCard { key, content }` に畳みます。これは「キー付きのカードを運ぶキー付きのレーン」の Rust の形です。空のレーンのキーは `lane-{index}` に、空のカードのキーは `{laneKey}#{index}` にフォールバックするので、ホストが身元を持たないレーンやカードも解決可能なままです。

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

`vertical` の板はレーンをストリップに沿って積み、各レーンは `laneSize` を **高さ** として得ます（同じプロップで、軸が違うだけです）。`draggable: false` ではどのカードも `draggable="true"` を帯びず、ドロップの経路も生きたままになりません。

## ドラッグ＆ドロップ — 何が動き、何が報告されるか

Vue は **ネイティブの** ドラッグ＆ドロップのイベントに乗ります。カードの `dragstart` が記録し、レーンの `dragover` がそのレーンを対象としてハイライトし、`dragleave` はポインターが本当にレーンを出たときにだけハイライトを消し、`drop` はレーンの中でポインターがどこに落ちたかを解決して `move` を発行します。

`move` のペイロードは両端を名指します。`fromLaneKey` / `fromIndex` / `toLaneKey` / `toIndex` に加えてカードです。`toIndex` は **対象レーンの除去前の座標** です。カードの上へのドロップはそのカードの現在のインデックスを名指し、すき間、ヘッダー、フッター、末尾へのドロップはカードの件数を名指します（末尾へ追加の意味論）。ドラッグ中のカードをもはや含まないリストへ挿入するホストは、同じレーンでの前方へのドロップでは 1 スロット左へずらします。開始したカード自身へのドロップは移動ではなく、発行されません。

ミラーは同じ契約を保ちますが、API を読むときに重要な違いが 2 つあります。

- **ジェスチャの連鎖はマウスベースで、ネイティブの DnD ではありません。** `drag*` のイベントはデータを持たない汎用のチャネルを通るので、型付きの `DragEvent` ハンドラーが本物の対象で発火することは決してありません。ミラーは連鎖を `mousedown` → `mouseenter` → `mouseleave` → `mouseup` とルートレベルの `mouseup` に載せ替え、これはドラッグ可能なリストとグリッドが使っているのと同じパラダイムです。**タッチのドラッグは使えません**（タップはクリックのままです）。また板の外での解放は決して届きません。
- **`dragging` と `over_lane` はプロップで、内部の ref ではありません。** tairitsu のコンポーネントは状態を保持できないので、飛行中のカード（`KanbanDrag { lane_key, index, card_key }`）とハイライト中のレーンは制御されます。ミラーは `on_card_drag_start`、`on_lane_drag_over`、`on_lane_drag_leave`、`on_move`、`on_drag_end` を報告し、ホストが 2 つのプロップを書き戻します。`over_index` はホストが測った生のヒットテストで、`kanban_drop_index` がそれを Vue が計算するのと同じインデックスに変えます。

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

Vue のカードはインタラクティブなほうです。「c2」を *To do* からドラッグして *Doing* へ落とすと、板はホストが書いた移動を適用します。Rust のカードはその同じジェスチャを最も情報量の多い瞬間で凍結したもので（ルートは `data-dragging` を帯び、*Doing* のレーンは `data-drop-target` を帯びます）、スナップショットはドラッグを決して実行しないからです。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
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

**イベント**

| イベント | ペイロード |
| --- | --- |
| `move` | — |

### Rust

**プロップ** — `Kanban`

| プロップ | 型 | デフォルト | 説明 |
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

## アクセシビリティ

- `ariaLabel` は板のルートの領域に名前を付けます。レーンは `data-lane` 属性を持つ section 要素ですが、自前のアクセシブルな名前はありません。レーンの名前はヘッダースロットに住んでおり、strong 要素は見出しではないので、アウトラインには「To do」/「Doing」と語るものが何もありません。
- カードは div です。フォーカスできず、ロールもなく、そして Vue の形式では `draggable="true"` を帯びます。ブラウザーはこれをポインター専用の操作口として公開します。カードを持ち上げるキーボードの方法はなく、移動のアナウンスもありません。
- ミラーのマウスベースの連鎖はネイティブのドラッグの契約を完全に取り除くので、スクリーンリーダーは動くカードを普通の内容として見ます。どちらの側にも `aria-grabbed` も `aria-dropeffect` もドロップのアナウンスもありません。
- ストリップはスクロールのコンテナです。キーボード利用者が到達できるのはそれがフォーカス可能なときだけで、コンポーネントはそれを用意しません。ポインターなしでレーンをスクロールさせる必要があるときは、ホストのラッパーに `tabindex` を与えてください。
- `dragging` と `over_lane` はアクセシブルな対応物を持たないスタイルの手がかりです。ハイライトは色だけで、色覚に頼る利用者にはレーンがカードを受け入れるという確認が何も得られません。移動の報告が信頼できる信号です。

## 関連コンポーネント

- [Board](./board.md) — カードのレーンではなくグラフ向けの、ノードと辺のサーフェス。
