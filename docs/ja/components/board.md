---
title: ボード
icon: share-2
component:
  layer: layer3
  group: canvas-visualization
  order: 200
  vue: HkBoard
  rust: Board
---

# Board

`HkBoard` はグラフ風のページがどれも組み立てる共有のノードと辺のサーフェスです。1 つのワールドカメラ、常時のエンジニアリング風ドットグリッド、ワールド座標に置かれるノードのシェル、そしてそれらの間を任意のジャンクションノード経由で結ぶ SVG の辺からなります。板はグラフの *手触り*（ズームのラダー、パンの制限、フィット、ノードのドラッグ、ミニマップ）を所有し、レイアウトはページが所有します。

- 内容が、固定のワールド位置にあり互いに接続される箱の集合であるときに使います。トポロジのマップ、運用のシーン、手で配置した図などです。
- カードが列の間を移動するレーンの板は [Kanban](./kanban.md)、レンダラー用の何もない全面のマウントは [BlankCanvas](./blank-canvas.md)、ノードのモデルを持たない自由な内容の上のカメラは [NodeCanvas](./node-canvas.md) です。3 つは意図的に別物で、板はカンバンでもこれまでそうだったこともありません。
- ノードの *レイアウト* はページの仕事のままです。板はもののつながり方と動き方を標準化するだけで、並びを強制することはありません。

## インポート

```tsx
import { HkBoard } from "@celestia-island/hikari";
import type { BoardEdgeInput, BoardNodeInput } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Board, BoardNode, BoardEdge, BoardCamera, BoardViewport
use hikari_components::prelude::*; // BoardProps, rsx!, VNode
```

Vue の形式は `HkBoard` としてエクスポートされます。バレルには `HBoard` と `HKanban` 風のエイリアスもあるので、どちらの綴りでインポートしている既存のページも動き続けます。Rust ではミラーは通常の関数 `Board(BoardProps { … })` です。

## ノード、座標、隠れたジャンクション

ノードは **ワールドの矩形** です。`id`、`x`、`y`、`w`、`h` に加えて、任意の `label`、`kind`、`hidden`、`passthrough`、`draggable` と、スコープ付きスロットが受け取る自由な `data` ペイロードを持ちます。位置はワールド単位で、カメラは `transform-origin: 0 0` で `screen = world · k + (x, y)` を写像します。そのためユーザーがズームやパンをしてもノードの座標は決して変わりません。

`hidden: true` はジャンクションの用法です。ノードは何も描画しませんが、辺の端点としては数えられます。ページが経路に直角の角を焼き込むのはこのやり方です。`kind` は `hk-board-node--{kind}` の修飾子になり、スコープ付きスロットが省略されたノードは `label` を示す提供のシェルにフォールバックします。

```hikari tsx
import { HkBoard } from "@celestia-island/hikari";
import type { BoardEdgeInput, BoardNodeInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "260px", borderRadius: "8px", overflow: "hidden" };

const nodes: BoardNodeInput[] = [
  { id: "ingest", x: 40, y: 40, w: 140, h: 56, label: "Ingest", kind: "source" },
  { id: "corner", x: 220, y: 150, w: 0, h: 0, hidden: true },
  { id: "store", x: 300, y: 120, w: 150, h: 56, label: "Store", kind: "sink" },
];
const edges: BoardEdgeInput[] = [
  { id: "e1", from: "ingest", to: "corner" },
  { id: "e2", from: "corner", to: "store", dashed: true },
];

export default () => (
  <div style={frame}>
    <HkBoard nodes={nodes} edges={edges} minimap={false} />
  </div>
);
```

```hikari rust
let nodes = vec![
    BoardNode { id: "ingest".to_string(), x: 40.0, y: 40.0, w: 140.0, h: 56.0, label: "Ingest".to_string(), kind: "source".to_string(), ..Default::default() },
    BoardNode { id: "corner".to_string(), x: 220.0, y: 150.0, hidden: true, ..Default::default() },
    BoardNode { id: "store".to_string(), x: 300.0, y: 120.0, w: 150.0, h: 56.0, label: "Store".to_string(), kind: "sink".to_string(), ..Default::default() },
];
let edges = vec![
    BoardEdge::new("e1", "ingest", "corner"),
    BoardEdge { dashed: true, ..BoardEdge::new("e2", "corner", "store") },
];
rsx! {
    div { style: "position:relative;height:260px;border-radius:8px;overflow:hidden",
        Board {
            nodes: nodes,
            edges: edges,
            minimap: false,
            camera: BoardCamera::new(0.0, 0.0, 1.0),
            viewport: BoardViewport::new(800.0, 260.0),
        }
    }
}
```

Rust のミラーは同じデータから同じ DOM を描画しますが、渡された **制御された** カメラの中で描画し、自分でフィットしたカメラの中ではありません。Vue はマウント時にフィットし（`fitOnMount` の既定は `true`）、ミラーにはフックできるマウントがないので、`camera` が言うとおりに描画します。これが次の節で詳説する最初の違いです。

## 辺、アンカー、ルーティング

辺は `id`、`from`、`to`、任意のジャンクション id のリスト `via`、経路の `style`、両端のアンカーモード、`ink`、`dashed`、`width` からなります。アンカーは線が箱から出る場所（中心、最も近い辺、上、左上、あるいは同じノードから出る各辺に自前のスロットを与える `fan` の広がり）を選び、経路は 2 つのアンカー点の間の形を決めます。`via` は辺をジャンクションノードの中心経由で連ねるので、素朴な直交の走りが階段状になります。

`width` の既定は 1.5、`ink` は `rgb(var(--color-primary) / 38%)` です。`ink` の **空文字列** は「インクなし」ではありません。空の線です。フォールバックは値がないときにだけ効くからです。

```hikari tsx
import { HkBoard } from "@celestia-island/hikari";
import type { BoardEdgeInput, BoardNodeInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "280px", borderRadius: "8px", overflow: "hidden" };

const nodes: BoardNodeInput[] = [
  { id: "hub", x: 30, y: 100, w: 130, h: 60, label: "Hub", draggable: true },
  { id: "a", x: 300, y: 20, w: 120, h: 52, label: "Branch A" },
  { id: "b", x: 300, y: 110, w: 120, h: 52, label: "Branch B" },
  { id: "c", x: 300, y: 200, w: 120, h: 52, label: "Branch C" },
];
const edges: BoardEdgeInput[] = [
  { id: "ha", from: "hub", to: "a", style: "bezier", anchorFrom: "fan" },
  { id: "hb", from: "hub", to: "b", style: "orthogonal", anchorFrom: "fan" },
  { id: "hc", from: "hub", to: "c", style: "straight", anchorFrom: "fan", dashed: true },
];

export default () => (
  <div style={frame}>
    <HkBoard nodes={nodes} edges={edges} minimap={false} gridSize={20} />
  </div>
);
```

```hikari rust
let nodes = vec![
    BoardNode { draggable: true, label: "Hub".to_string(), ..BoardNode::new("hub", 30.0, 100.0, 130.0, 60.0) },
    BoardNode { label: "Branch A".to_string(), ..BoardNode::new("a", 300.0, 20.0, 120.0, 52.0) },
    BoardNode { label: "Branch B".to_string(), ..BoardNode::new("b", 300.0, 110.0, 120.0, 52.0) },
    BoardNode { label: "Branch C".to_string(), ..BoardNode::new("c", 300.0, 200.0, 120.0, 52.0) },
];
let edges = vec![
    BoardEdge { anchor_from: BoardAnchorMode::Fan, style: BoardEdgeStyle::Bezier, ..BoardEdge::new("ha", "hub", "a") },
    BoardEdge { anchor_from: BoardAnchorMode::Fan, style: BoardEdgeStyle::Orthogonal, ..BoardEdge::new("hb", "hub", "b") },
    BoardEdge { anchor_from: BoardAnchorMode::Fan, style: BoardEdgeStyle::Straight, dashed: true, ..BoardEdge::new("hc", "hub", "c") },
];
rsx! {
    div { style: "position:relative;height:280px;border-radius:8px;overflow:hidden",
        Board {
            nodes: nodes,
            edges: edges,
            grid_size: 20.0,
            minimap: false,
            camera: BoardCamera::new(0.0, 0.0, 1.0),
            viewport: BoardViewport::new(800.0, 280.0),
        }
    }
}
```

Rust の `BoardEdgeStyle` と `BoardAnchorMode` は、Vue が文字列のプロップで名指すのと同じ 4 つの経路スタイル（straight / bezier / orthogonal＝既定 / spine）と同じ 5 つのアンカーモード（center、nearest、top、top-left、fan）なので、2 つのカードは同じ 3 本の経路を描きます。`label` が空で **かつ** スロットの内容もないノードは、両側とも空のシェルの箱として描画されます。ラベルを設定するか内容を渡してください。

## カメラ — Vue ではフィット、Rust では制御

Vue はカメラをコンポーザブルで所有します。アニメーション付きで落ち着く 5% の等比ズームのラダー、ポインターを基準に固定するホイールズーム、2 本指のピンチ、制限付きの背景パン、フィットとリセット、そしてビューポートの測定を最新に保つ `ResizeObserver` です。ミラーはそのどれも保持できません（vnode のレイヤーは測るべき DOM ノードを持たず、コンポーネントはシグナルの状態を持てません）。そのためカメラ、ビューポート、ミニマップを **プロップ** として受け取り、判断のサーフェスは純粋関数として出荷します。

- **ラダー** — `board_clamp_k`、`board_level_of`、`board_k_of`、`quantize_board_k`、`board_step_rung`。
- **写像** — `board_to_screen`、`board_to_world`、`board_zoom_at`。
- **フレーミング** — `board_clamp_pan`、`board_fit`、`board_tween_cam`、`board_ease_out_cubic`、`board_tween_progress`。
- **内容** — `board_bbox`、`board_content_bounds`。
- **ジェスチャ** — `board_drag_position`、`board_drag_moved`、`board_press_is_click`。
- **辺** — `board_fan_ordinals`、`board_anchor`、`board_edge_path`、`board_via_path`、`board_edge_paths`。

したがって Rust のホストは望むカメラを `camera` に書き、ジェスチャのイベントを読み直して次のカメラを生み出します。既定値は Vue のものです。`min_k` 0.2、`max_k` 4、`grid_size` 24、ビューポート 800×600、フィットの上限 1.25（`fit_cap` が上書きしない限り）。**[D]** 1 つのプロップは意図的に転送されません。`on_wheel` は宣言されますが、ミラーは自前のホイールリスナーを `preventDefault` にだけ結び（インタラクティブな板はジェスチャの下でページをスクロールさせてはいけません）、決してこれを呼びません。これはプラットフォームの限界ではなく選択であり、カメラはホストのもので `camera` を通して駆動されます。

```hikari rust
rsx! {
    div { style: "position:relative;height:240px;border-radius:8px;overflow:hidden",
        Board {
            nodes: vec![
                BoardNode::new("zoomed", 40.0, 40.0, 160.0, 64.0),
                BoardNode::new("neighbour", 260.0, 140.0, 160.0, 64.0),
            ],
            grid: false,
            minimap: false,
            camera: BoardCamera::new(-60.0, -30.0, 1.6),
            viewport: BoardViewport::new(560.0, 240.0),
        }
    }
}
```

これが Rust の折りたたみが示す制御された静止フレームです。原点からずれた位置に焦点のある 1.6 倍のカメラで、変換が 1 枚のスナップショットで読めるようグリッドは切っています。スナップショットはトゥイーンを決して実行しないので、何もアニメーションしていません。

## インタラクション

Vue の板は既定でインタラクティブです（`interactive`）。ホイールはポインターを中心にズームし、背景のドラッグは制限の範囲でパンし、`draggable` のノードはワールド座標で動いて生きたノード参照と新しい `x` / `y` とともに `node-move` を発行し、解放時のノードの押下は `nodeClick` を発行します。`minimap` は右下に固定した `HkMinimap` をマウントし、同じカメラに配線します。

Rust のミラーは生のイベントを転送します。`on_pointer_down` / `on_pointer_move` / `on_pointer_up` / `on_pointer_cancel`（いずれも `interactive` で制御され、Vue のハンドラーとまったく同じです）、そしてノードごとに `on_node_pointer_down` がノードのワールド矩形と型付きポインターを運びます。Chromium の `pxScale()` の補正はホストのもので、`board_drag_position` の `px_scale` に給餌します。

- **`nodeClick` は別のやり方で導かれます。** Vue はルートで押下を追跡し、3px のスロップを適用するので、ノードの上で終わったドラッグはクリックになりません。ミラーはノードの箱自身の `click` イベントから `on_node_click` を発火します。ネイティブのクリックには **変位のしきい値がない** ので、同じノードの上で終わったドラッグもそれを発火させます。ドラッグに引きずられたクリックを飲み込む必要があるホストは、`board_press_is_click` で制御してください。
- **ジェスチャの終わりは観測ではなく復元されます。** Vue は解放を `window` で待ち受けますが、ここのコンポーネントにはできません。ルート自身の pointerup が板の中のすべての解放を覆い、押下がまだ掛かっているあいだにボタンが 1 つも押されていないことを報告する最初のポインタームーブが、よそで起きた解放として報告されます。
- **2 本指のピンチには手が届きません。** ミラーが追跡するのは押下 1 つなので、ピンチは自前のイベントから再構成できません。`board_zoom_at` は本物のポインター id を追跡するホストのためにエクスポートしたままです。

**[D]** `snap` は Vue 側のみ：着地点の規則は純粋関数 `snapGridPoint` として提供されるため、ドラッグしたノードを格子に吸着させるかどうか、どの単位で吸着させるかはホストが決めます。`board_drag_position` は吸着しない着地点（ワールド整数単位）のままで、格子幅の引数は持ちません。上の `on_wheel` と同じ切り分けです。ジェスチャはホストのもので、ミラーは幾何だけを提供します——吸着規則は持たないため、同じ着地点が欲しい Rust ホストは `snapGridPoint` を移植し、丸め済みの `board_drag_position` ではなく未丸めの着地点（`start + delta`）に適用します。`grid` とは独立です: あちらは点を描くだけで、`grid: false` と `snap: true` の組み合わせでも描かれていない境界に吸着します。

```hikari tsx
import { HkBoard } from "@celestia-island/hikari";
import type { BoardEdgeInput, BoardNodeInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { position: "relative", height: "260px", borderRadius: "8px", overflow: "hidden" };

const layout: BoardNodeInput[] = [
  { id: "left", x: 40, y: 90, w: 140, h: 60, label: "Drag me", draggable: true },
  { id: "right", x: 320, y: 90, w: 140, h: 60, label: "Target" },
];
const edges: BoardEdgeInput[] = [{ id: "l-r", from: "left", to: "right" }];

export default () => {
  const nodes = ref<BoardNodeInput[]>(layout.map((node) => ({ ...node })));
  const moves = ref(0);
  return (
    <div>
      <div style={frame}>
        <HkBoard
          nodes={nodes.value}
          edges={edges}
          minimap={false}
          onNodeMove={(node: BoardNodeInput, x: number, y: number) => {
            moves.value += 1;
            const target = nodes.value.find((candidate) => candidate.id === node.id);
            if (target) {
              target.x = x;
              target.y = y;
            }
          }}
        />
      </div>
      <p>Node moves reported: {moves.value}</p>
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "position:relative;height:260px;border-radius:8px;overflow:hidden",
        Board {
            nodes: vec![
                BoardNode { draggable: true, label: "Drag me".to_string(), ..BoardNode::new("left", 40.0, 90.0, 140.0, 60.0) },
                BoardNode { label: "Target".to_string(), ..BoardNode::new("right", 320.0, 90.0, 140.0, 60.0) },
            ],
            edges: vec![BoardEdge::new("l-r", "left", "right")],
            minimap: false,
            camera: BoardCamera::new(0.0, 0.0, 1.0),
            viewport: BoardViewport::new(800.0, 260.0),
        }
    }
}
```

Vue のサンプルはインタラクティブなほうです。板はドラッグ中にノードのオブジェクトを **その場で** 変更し、生きた参照を発行するので、ホストは凍結したコピーではなく深いリアクティブで可変なノードのオブジェクトを渡さなければなりません。Rust のサンプルは同じグラフを静止フレームとして示します。スナップショットはジェスチャを決して実行しないので、「Drag me」の箱はデータが置いた場所にとどまります。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `nodes` | `Array as PropType<BoardNodeInput[]>` | `() => []` | — |
| `edges` | `Array as PropType<BoardEdgeInput[]>` | `() => []` | — |
| `interactive` | `Boolean` | `true` | — |
| `grid` | `Boolean` | `true` | — |
| `gridSize` | `Number` | `24` | — |
| `snap` | `Boolean` | `false` | — |
| `minimap` | `Boolean` | `true` | — |
| `minimapCollapsible` | `Boolean` | `false` | — |
| `zoomLadder` | `String as PropType<BoardZoomLadder>` | `"geometric"` | — |
| `zoomStepPercent` | `Number` | `5` | — |
| `pan` | `String as PropType<BoardPanMode>` | `"clamp"` | — |
| `minK` | `Number` | `0.2` | — |
| `maxK` | `Number` | `4` | — |
| `fitCap` | `Number` | `undefined` | — |
| `fitEndReserve` | `Number` | `0` | — |
| `animated` | `Boolean` | `true` | — |
| `fitOnMount` | `Boolean` | `true` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `nodeClick` | `BoardNodeInput` |
| `nodeMove` | `BoardNodeInput, number, number` |
| `viewportChange` | `BoardCamera` |

### Rust

**プロップ** — `Board`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `nodes` | `Vec<BoardNode>` | `[]` | The nodes, in paint order (Vue `nodes`). |
| `edges` | `Vec<BoardEdge>` | `[]` | The edges (Vue `edges`). |
| `interactive` | `bool` | `true` | Wire wheel / pointer gestures (Vue `interactive`; node presses always reach the host, because Vue tracks them for clicks regardless). |
| `grid` | `bool` | `true` | The engineering dot grid (Vue `grid`). |
| `grid_size` | `f64` | `BOARD_DEFAULT_GRID_SIZE (24.0)` | World units per grid step (Vue `gridSize`). |
| `minimap` | `bool` | `true` | The minimap dock (Vue `minimap`). |
| `camera` | `BoardCamera` | `Default::default()` | The camera — CONTROLLED (Vue: `useBoardCamera`'s `camera` ref). |
| `viewport` | `BoardViewport` | `Default::default()` | The measured viewport box (Vue: `viewportSize`, fed by the ResizeObserver). |
| `min_k` | `f64` | `BOARD_DEFAULT_MIN_K (BOARD_K_MIN)` | The ladder's floor (Vue `minK`). |
| `max_k` | `f64` | `BOARD_DEFAULT_MAX_K (BOARD_K_MAX)` | The ladder's ceiling (Vue `maxK`). |
| `fit_cap` | `Option<f64>` | `None` | Ceiling for the fit zoom (Vue `fitCap`; `None` keeps `BOARD_FIT_CAP`). |
| `animated` | `bool` | `true` | Animate camera settles (Vue `animated`; a reduced-motion host snaps instead, which is its call). |
| `fit_on_mount` | `bool` | `true` | Fit the board on mount and after an unplaced start (Vue `fitOnMount`). |
| `minimap_content` | `Option<Element>` | `None` | The rendered minimap (see the header note on the dock). |
| `class` | `String` | `""` | Extra class appended to the board root (Vue's attribute fallthrough). |
| `on_wheel` | `Option<EventHandler<WheelEvent>>` | `None` | Wheel gesture (Vue: the imperative non-passive listener). |
| `on_pointer_down` | `Option<EventHandler<PointerEvent>>` | `None` | Viewport pointer press (Vue `onPointerDown`). |
| `on_pointer_move` | `Option<EventHandler<PointerEvent>>` | `None` | Viewport pointer move (Vue `onPointerMove`). |
| `on_pointer_up` | `Option<EventHandler<PointerEvent>>` | `None` | Viewport pointer release (Vue `onPointerUp`; Vue resolves a node click here — see `board_press_is_click`). |
| `on_pointer_cancel` | `Option<EventHandler<PointerEvent>>` | `None` | Viewport pointer cancel (Vue `onPointerCancel`: an aborted gesture must never synthesise a click). |
| `on_node_pointer_down` | `Option<EventHandler<BoardNodePress>>` | `None` | A press that started on a node (Vue `onNodePointerDown`). |
| `on_node_click` | `Option<EventHandler<BoardNodeRef>>` | `None` | A node's click (Vue `nodeClick`). |

<!-- api:end -->

## アクセシビリティ

- 板のルートはロールもアクセシブルな名前もない div で、ノードのシェルも div です。グラフは一連のテキストとして読み上げられ、ノード、辺、接続の概念はありません。グラフを移動可能にする必要があるホストは、同じデータの並行するテキストかリストの表現を公開すべきです。
- サーフェスの上でフォーカスできるものは何もありません。キーボードのパンも、キーボードのズームも、フォーカス可能なノードもなく、キーボード利用者はグラフにまったく到達できません。ミニマップもそれを変えません。
- `draggable` のノードはクリック **と** 押下を報告します。Vue の 3px のスロップがそこでドラッグがクリックになるのを防いでおり、Rust のミラーにはそのガードがありません（インタラクションの節を参照）。そのため Rust のホストが制御する必要があります。
- マウスとペンは本物のポインターファミリーを通してミラーのジェスチャを駆動します。タッチ画面では、ホストがポインターの連鎖を転送する場所でだけタップと 1 本指のパンが動き、ピンチはありません。
- ドットグリッドは装飾的で（`pointer-events: none`）、読み上げられません。`grid: false` は見た目から消しますが、要素はマウントしたままにします。

## 関連コンポーネント

- [Kanban](./kanban.md) — ノード同士をつなぐのではなく、作業項目が列の間を移動する、レーンとカードの板。
