---
title: ノードキャンバス
icon: waypoints
component:
  layer: layer3
  group: canvas-visualization
  order: 220
  vue: HkNodeCanvas
  rust: NodeCanvas
---

# NodeCanvas

`HkNodeCanvas` は、パンもズームもできるノードサーフェスのベースのビューです。ある内容の上に載るカメラ、辺のレイヤー、任意の Canvas2D のレイヤー、スクリーン空間のオーバーレイ、ミニマップのドックからなります。産業のトポロジ、メディアのパイプライン、トピックのマップ、はしごの図はどれも同じ形、つまり内容の上のカメラであり、これがその形です。

- 内容が自由な形（ワールド単位で描けるものなら何でも）で、コンポーネントの仕事がカメラであるときに使います。固定グリッド上のホイールズーム、ドラッグでのパン、`fit()`、ピンチ、そして画面とワールドの写像です。
- 内容が箱の集合で、コンポーネントが位置を決め、ノードのドラッグと自前のカメラを持つグラフは [Board](./board.md) です。カードのレーンの板は [Kanban](./kanban.md)、すべての下の空のマウントは [BlankCanvas](./blank-canvas.md) です。
- それ以外はすべてあなたのものです。ノードの見た目、ノードのデータ、ノードのレイアウトは、デフォルトスロットを通して **ワールド** 単位で描きます。

## インポート

```tsx
import { HkNodeCanvas, NODE_CANVAS_DEFAULTS } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // NodeCanvas, NodeCanvasCamera, NodeCanvasEdge, NodeCanvasBounds, EdgeRouting, EdgeSide
use hikari_components::prelude::*; // NodeCanvasProps, rsx!, VNode
```

`NODE_CANVAS_DEFAULTS` は既定値のオブジェクトです（`zoomFactor` 1.05、`minZoom` 0.2、`maxZoom` 4、`zoomGridStep` 0.05、`fitPadding` 40、`fitCap` 1.25）。ミラーは同じ 6 つを `NODE_CANVAS_*` の定数として固定しています。Rust ではミラーは通常の関数 `NodeCanvas(NodeCanvasProps { … })` です。

## 4 つのレイヤーとカメラの変換

描画は上から下へこうなります。

```text
div.hk-node-canvas [data-pannable] [aria-label] [touch-action:none]
  canvas.hk-node-canvas-canvas     ← your 2D context target (pointer-events: none)
  svg.hk-node-canvas-edges         ← the routed edges, inside the camera transform
    g[transform="translate(X Y) scale(K)"]
  div.hk-node-canvas-layer         ← the default slot: WORLD units
    style="transform: translate(Xpx, Ypx) scale(K)"
  div.hk-node-canvas-overlay       ← the overlay slot: SCREEN units, unscaled
  div.hk-node-canvas-minimap       ← the minimap slot, in a corner
```

カメラは `{ k, x, y }` です。`k` はズームの係数（1 が 1:1）で、`x` / `y` は **スクリーン** ピクセルで内容の原点を平行移動させます。レイヤーは `transform-origin: 0 0` から `translate(x, y) scale(k)` を適用するので、ワールド座標 `w` は `w · k + (x, y)` に描かれます。オーバーレイは意図的に拡大しません。クロームはどのズームでも読める状態を保ちます。

```hikari tsx
import { HkNodeCanvas } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "220px" };
const node: CSSProperties = {
  position: "absolute",
  left: "0px",
  top: "0px",
  width: "160px",
  height: "64px",
  padding: "12px",
  background: "#1d232c",
  color: "#c9d1d9",
  borderRadius: "8px",
};
const tag: CSSProperties = { position: "absolute", bottom: "8px", right: "8px", color: "#8b949e", fontSize: "12px" };

export default () => (
  <div style={frame}>
    <HkNodeCanvas
      contentBounds={{ x: 0, y: 0, width: 520, height: 260 }}
      minimap={false}
      ariaLabel="Pipeline"
      v-slots={{
        default: () => <div style={node}>Compressor</div>,
        overlay: () => <span style={tag}>1:1</span>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:220px",
        NodeCanvas {
            width: 640.0,
            height: 220.0,
            content_bounds: Some(NodeCanvasBounds { x: 0.0, y: 0.0, width: 520.0, height: 260.0 }),
            minimap: false,
            aria_label: Some("Pipeline".to_string()),
            camera: Some(NodeCanvasCamera { k: 1.0, x: 0.0, y: 0.0 }),
            children: rsx! {
                div { style: "position:absolute;left:0;top:0;width:160px;height:64px;padding:12px;background:#1d232c;color:#c9d1d9;border-radius:8px",
                    "Compressor"
                }
            },
            overlay: rsx! {
                span { style: "position:absolute;bottom:8px;right:8px;color:#8b949e;font-size:12px", "1:1" }
            },
        }
    }
}
```

`children` / `overlay` / `minimap_slot` のフィールドには既定値がないので、ワイヤー上ではそれぞれ `Option<Element>` です。`children` と `overlay` は上で素の `rsx!` ブロックを取ります（このコンポーネントのスロット規則）。**空の** スロットを `rsx! {}` とは書けません。マクロが「Expected element, braced expression, or control flow」で拒否するからです。そのためデフォルトの内容を持たないキャンバスは、`rsx! { span { } }` のような空の要素を渡します。

## ズーム、パン、フィット、制限

`camera` を `v-model:camera` として渡さない限り、カメラは Vue が所有します。制御されたカメラの場合、Vue は小さな保留リクエストのキューを通して書き込みを反映し、自動フィットを止めます。ジェスチャは次のとおりです。

- **ホイール** は 1 ティックにつき `zoomFactor` だけズームし、ポインターを基準に固定し、`zoomGridStep` にスナップし（`0` でスナップ無効）、`[minZoom, maxZoom]` に制限します。
- **ドラッグ** でパンします。押下はドラッグと数えられる前に移動が必要で（`PAN_SLOP`）、そうでなければタップです。
- **ピンチ** は 2 つのタッチポインターの中点を中心にズームします（`pinchable` のとき）。
- **`fit()`** は `contentBounds` を、その周りの `fitPadding` とともに収め、`fitCap` で上限を付けます。小さなグラフを拡大しすぎないためです。
- **`clampToBounds`**（既定で有効）は、内容の外殻を可視の縁から半ビューポート以上押し出そうとするカメラを拒否します。

`fitOnLoad` は開始時にコンポーネント **自身の** カメラを収め、手でカメラが動かされたら永久に止まります。遅れて `contentBounds` が変わっても、ユーザーの視点を投げ捨てないようにするためです。`fitControlled` はホストが用意したカメラをその最初のフレーミングに加えます。

ミラーはそのすべてを、ホストが駆動する純粋なヘルパーに変えます。`node_canvas_zoom_by`、`node_canvas_fit_camera`、`node_canvas_settle`、`node_canvas_clamp_camera_to_bounds`、`node_canvas_lod_level`、`node_canvas_layer_transform`、`node_canvas_world_to_screen` です。

```hikari rust
rsx! {
    div { style: "height:220px",
        NodeCanvas {
            width: 640.0,
            height: 220.0,
            content_bounds: Some(NodeCanvasBounds { x: 0.0, y: 0.0, width: 520.0, height: 260.0 }),
            minimap: false,
            camera: Some(NodeCanvasCamera { k: 1.6, x: -40.0, y: -24.0 }),
            children: rsx! {
                div { style: "position:absolute;left:0;top:0;width:160px;height:64px;background:#1d232c;color:#c9d1d9;border-radius:8px;display:grid;place-items:center",
                    "Compressor"
                }
                div { style: "position:absolute;left:260px;top:120px;width:160px;height:64px;background:#1d232c;color:#c9d1d9;border-radius:8px;display:grid;place-items:center",
                    "Radiator"
                }
            },
            overlay: rsx! {
                span { style: "position:absolute;bottom:8px;right:8px;color:#8b949e;font-size:12px", "160%" }
            },
        }
    }
}
```

スナップショットは **制御された静止フレーム** です。原点から平行移動した 1.6 倍のカメラです。何もアニメーションせず、ジェスチャも走っていません。Rust の折りたたみはカメラのプロップが内容をどこに置くかを示し、それはカメラを自分で駆動するホストが見るものとまったく同じです。

## 辺 — ルーティング、辺、注入マークアップの帰結

辺は `{ id, from, to, type?, label?, routing?, color?, width?, dashed?, fromSide?, toSide?, subpaths? }` で、`from` / `to` は **ワールド** 座標です。`edgeRouting` が既定の戦略を選び、個々の辺がそれを上書きします。`bezier`（制御点がアンカー側の法線に沿って出る 3 次曲線。既定）、`orthogonal`（マンハッタンの肘）、`direct`（直線）です。`fromSide` / `toSide`（`N` / `S` / `E` / `W`）は、ルーターに差分から推測させる代わりに、線が出る側と入る側を固定します。`subpaths` は手で経路を引いた走りに対して表示される幾何を全面的に上書きします。

`interactiveEdges` は既定でオフです。オンにすると、すべての辺の上に太い見えないヒットのストロークが加わり、残りを暗くするホバーのハイライト（`hoverDimming`）と、`edge-hover` / `edge-click` / `edge-contextmenu` のイベントが加わります。辺の上のタッチの長押しはコンテキストメニューを合成するので、ポインターとタッチが 1 つのメニューの経路を共有します。

**[D]** Rust のミラーの辺のレイヤーは注入マークアップです。tairitsu の要素ツリーには SVG 名前空間の生成経路がないので、`<svg>` 全体が `display:contents` のホストに `dangerous_inner_html` で渡ります。注入されたサブツリーは vdom のイベントバインディングを持たないので、ホバー／クリック／コンテキストメニューのプロトコルはそこでは **ホスト側** です。マークアップはすべてのストロークに `data-edge-id` と `data-edge-type` を公開し、ホバーと選択は制御されたプロップ（`hovered_edge_id` / `selected_edge_id`）であり、規則は純粋なヘルパーとして残ります。`node_canvas_edge_classes`、`node_canvas_edge_hit_width`、`node_canvas_edge_hold_survives` です。

```hikari tsx
import { HkNodeCanvas } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

type Camera = { k: number; x: number; y: number };
type Edge = {
  id: string;
  from: { x: number; y: number };
  to: { x: number; y: number };
  label?: string;
  routing?: "bezier" | "orthogonal" | "direct";
  dashed?: boolean;
};

const frame: CSSProperties = { height: "200px" };
const camera: Camera = { k: 1, x: 0, y: 0 };
const edges: Edge[] = [
  { id: "steam", from: { x: 160, y: 32 }, to: { x: 300, y: 32 }, label: "steam", routing: "bezier" },
  { id: "water", from: { x: 160, y: 96 }, to: { x: 300, y: 96 }, routing: "orthogonal", dashed: true },
];

export default () => (
  <div style={frame}>
    <HkNodeCanvas
      camera={camera}
      edges={edges}
      edgeRouting="direct"
      interactiveEdges={true}
      selectedEdgeId="water"
      contentBounds={{ x: 0, y: 0, width: 460, height: 160 }}
      minimap={false}
      ariaLabel="Two-pipe schematic"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "height:200px",
        NodeCanvas {
            width: 640.0,
            height: 200.0,
            content_bounds: Some(NodeCanvasBounds { x: 0.0, y: 0.0, width: 460.0, height: 160.0 }),
            minimap: false,
            camera: Some(NodeCanvasCamera { k: 1.0, x: 0.0, y: 0.0 }),
            edge_routing: EdgeRouting::Direct,
            interactive_edges: true,
            selected_edge_id: Some("water".to_string()),
            edges: vec![
                NodeCanvasEdge {
                    id: "steam".to_string(),
                    from: NodeCanvasPoint { x: 160.0, y: 32.0 },
                    to: NodeCanvasPoint { x: 300.0, y: 32.0 },
                    label: Some("steam".to_string()),
                    routing: Some(EdgeRouting::Bezier),
                    ..Default::default()
                },
                NodeCanvasEdge {
                    id: "water".to_string(),
                    from: NodeCanvasPoint { x: 160.0, y: 96.0 },
                    to: NodeCanvasPoint { x: 300.0, y: 96.0 },
                    routing: Some(EdgeRouting::Orthogonal),
                    dashed: Some(true),
                    ..Default::default()
                },
            ],
            children: rsx! { span { } },
            overlay: rsx! { span { } },
        }
    }
}
```

`selectedEdgeId` はホストの選択で、ホバーに関係なくその辺を選択のクラスに保ちます。Vue ではプロップ、Rust では `selected_edge_id` で、どちらの形式もペイロードを同じように綴ります。上の Vue の例がカメラと辺の形をローカルに宣言している（`type Camera` / `type Edge`）のは、バレルがコンポーネントと `NODE_CANVAS_DEFAULTS` はエクスポートするものの幾何のインターフェースはエクスポートしないからです。コンポーネントはそれらを自前のモジュールから再エクスポートしており、パッケージのルートからではありません。

## プリントモードと廃止されたエクスポーター

`printMode` はサーフェスを固定の紙の箱にし（`printPaper` がサイズを選び、`auto` はビューポートに従います）、`data-pannable` を外し、ホイールを含むすべてのジェスチャを解きます。プリントのサーフェスがスクロールを受けることは決してありません。ミラーは `print_mode` + `print_paper` を保ち、箱を `node_canvas_paper_size` で固定します。

Vue は `exportSVG()` と `exportPNG()` も公開します。これらはミラーでは **廃止** されています。DOM ノードを組み立てますが、WASI のホストにはそれができません。ベクターのペイロードはすでに注入マークアップとして DOM にあるので、Rust のホストは描画したものをシリアライズします。

```hikari rust
rsx! {
    div { style: "height:220px",
        NodeCanvas {
            width: 640.0,
            height: 220.0,
            print_mode: true,
            minimap: false,
            aria_label: Some("Printed schematic".to_string()),
            camera: Some(NodeCanvasCamera { k: 1.0, x: 0.0, y: 0.0 }),
            children: rsx! {
                div { style: "position:absolute;left:20px;top:20px;width:200px;height:80px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center",
                    "Printed layout"
                }
            },
            overlay: rsx! { span { } },
        }
    }
}
```

## インタラクション

Vue のジェスチャはポインターファミリーに乗ります。`pointerdown` / `pointermove` / `pointerup` / `pointercancel` に加えて window レベルの解放、本物のポインターキャプチャ、そしてビューポートの測定を最新に保つ `ResizeObserver` です。ミラーは仕組み全体を **マウスファミリー**（`mousedown` / `mousemove` / `mouseup`）に載せ替え、ジェスチャの状態を `instance_key` で引くモジュールレベルのレジストリに保ち、Vue の `PAN_SLOP` がやはり最初の移動を制御します。

帰結は事故ではなく宣言されたものです。

- **タッチのパンは使えません。** タッチ画面は `mousemove` の連続を生まないので、マウスベースの連鎖は決して始まりません。
- **サーフェスを離れるパンは追跡を止めます**（ポインターが戻るまで）。ルートレベルの `mouseup` はサーフェスの中の解放を終わらせ、外での解放はホストが報告します（`node_canvas_blur` が逃げ道です）。
- **2 本指のピンチは到達不能** です（コンポーネント自身のバインディングからは）。マウスは 1 つのポインター id として読まれるからです。純粋なピンチの仕組みは、本物のポインター id を追うホストのためにエクスポートしたままです。
- **ホイールは何も段階を進めません。** ハンドラーは `zoomable` のあいだ `preventDefault` を呼び（キャンバスの下でページがスクロールしてはいけません）、ペイロードを一切読みません。カメラはホストが `camera` プロップを通して駆動します。
- **`instance_key` は空でない必要があります**（ジェスチャが登録されるために）。未設定のキーは既定キーのすべてのキャンバスを 1 つの共有レジストリスロットに別名付けしてしまうので、レジストリの関数は空文字列で短絡します。

```hikari tsx
import { HkNodeCanvas } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "220px" };
const node: CSSProperties = {
  position: "absolute",
  left: "40px",
  top: "40px",
  width: "180px",
  height: "72px",
  padding: "12px",
  background: "#1d232c",
  color: "#c9d1d9",
  borderRadius: "8px",
};

export default () => {
  const camera = ref({ k: 1, x: 0, y: 0 });
  return (
    <div style={frame}>
      <HkNodeCanvas
        v-model:camera={camera.value}
        contentBounds={{ x: 0, y: 0, width: 460, height: 220 }}
        minimap={false}
        ariaLabel="Pannable pipeline"
        v-slots={{ default: () => <div style={node}>Wheel to zoom, drag to pan</div> }}
      />
    </div>
  );
};
```

これがインタラクティブなカードです。ホイールはポインターを中心に 0.05 のグリッドへスナップしてズームし、背景のドラッグはパンし、`fit()` はコンポーネントが公開するハンドルを通して使えます。これの Rust の背景はありません。スナップショットは静止フレームで、カード全体がジェスチャだからです。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `camera` | <code>Object as PropType&lt;NodeCanvasCamera &#124; undefined&gt;</code> | `undefined` | — |
| `contentBounds` | <code>Object as PropType&lt;NodeCanvasBounds &#124; null&gt;</code> | `null` | — |
| `minZoom` | `Number` | `NODE_CANVAS_DEFAULTS.minZoom` | — |
| `maxZoom` | `Number` | `NODE_CANVAS_DEFAULTS.maxZoom` | — |
| `zoomFactor` | `Number` | `NODE_CANVAS_DEFAULTS.zoomFactor` | — |
| `zoomGridStep` | `Number` | `NODE_CANVAS_DEFAULTS.zoomGridStep` | — |
| `fitPadding` | `Number` | `NODE_CANVAS_DEFAULTS.fitPadding` | — |
| `fitCap` | `Number` | `NODE_CANVAS_DEFAULTS.fitCap` | — |
| `fitFloor` | `Number` | `undefined` | — |
| `fitOnLoad` | `Boolean` | `true` | — |
| `fitControlled` | `Boolean` | `false` | — |
| `pannable` | `Boolean` | `true` | — |
| `zoomable` | `Boolean` | `true` | — |
| `clampToBounds` | `Boolean` | `true` | — |
| `minimap` | `Boolean` | `true` | — |
| `minimapPlacement` | `String as PropType<MinimapPlacement>` | `"bottom-right"` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `edges` | `Array as PropType<NodeCanvasEdge[]>` | `() => []` | — |
| `edgeRouting` | `String as PropType<EdgeRouting>` | `"bezier" as EdgeRouting` | — |
| `interactiveEdges` | `Boolean` | `false` | — |
| `selectedEdgeId` | <code>String as PropType&lt;string &#124; null &#124; undefined&gt;</code> | `undefined` | — |
| `hoverDimming` | `Boolean` | `true` | — |
| `lodThresholds` | `Object as PropType<LodThresholds>` | `() => ({ ...LOD_DEFAULTS })` | — |
| `onFrame` | <code>Function as PropType&lt;((frame: NodeCanvasFrameContext) =&gt; void) &#124; undefined&gt;</code> | `undefined` | — |
| `printMode` | `Boolean` | `false` | — |
| `printPaper` | `String as PropType<PrintPaper>` | `"auto" as PrintPaper` | — |
| `tweenMs` | `Number` | `0` | — |
| `pinchable` | `Boolean` | `true` | — |
| `respectReducedMotion` | `Boolean` | `true` | — |
| `pointerScale` | <code>Function as PropType&lt;(() =&gt; { x: number; y: number }) &#124; undefined&gt;</code> | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:camera` | — |
| `edge-hover` | — |
| `edge-click` | — |
| `edge-contextmenu` | — |

### Rust

**プロップ** — `NodeCanvas`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `camera` | `Option<NodeCanvasCamera>` | `None` | The controlled camera (Vue: `camera`, `v-model:camera`). |
| `inner_camera` | `Option<NodeCanvasCamera>` | `None` | Vue's internal seed camera (used only when `camera` is absent — Vue's `inner` ref, which `fitOnLoad` frames). |
| `content_bounds` | `Option<NodeCanvasBounds>` | `None` | The content hull, in world units — what `fit` frames and what the bounds clamp refuses to strand. |
| `width` | `f64` | `0.0` | The measured viewport in CSS px (Vue: the `ResizeObserver`). |
| `height` | `f64` | `0.0` | — |
| `origin` | `Option<NodeCanvasPoint>` | `None` | The root box's client-space origin, subtracted from a pointer position before a wheel zoom or a pinch (Vue: `getBoundingClientRect()`). |
| `min_zoom` | `f64` | `NODE_CANVAS_MIN_ZOOM (0.2)` | Smallest zoom the camera will settle on. |
| `max_zoom` | `f64` | `NODE_CANVAS_MAX_ZOOM (4.0)` | Largest zoom the camera will settle on. |
| `zoom_factor` | `f64` | `NODE_CANVAS_ZOOM_FACTOR (1.05)` | One wheel/trackpad step multiplies zoom by this factor. |
| `zoom_grid_step` | `f64` | `NODE_CANVAS_ZOOM_GRID_STEP (0.05)` | Zoom is snapped to this grid (0 disables snapping). |
| `fit_padding` | `f64` | `NODE_CANVAS_FIT_PADDING (40.0)` | Padding (px) left around the content when fitting. |
| `fit_cap` | `f64` | `NODE_CANVAS_FIT_CAP (1.25)` | Largest zoom `fit` will choose. |
| `fit_floor` | `Option<f64>` | `None` | Smallest zoom `fit` will choose, independent of the manual minimum. |
| `fit_on_load` | `bool` | `true` | Frame the content immediately instead of starting at 1:1. |
| `fit_controlled` | `bool` | `false` | Also frame a host-supplied `camera` (Vue: `fitControlled`). |
| `pannable` | `bool` | `true` | Whether dragging pans the camera. |
| `zoomable` | `bool` | `true` | Whether the wheel zooms. |
| `clamp_to_bounds` | `bool` | `true` | Keep the content within reach (the bounds clamp). |
| `minimap` | `bool` | `true` | Mount the minimap in the corner (Vue: `minimap`). |
| `minimap_placement` | `MinimapPlacement` | `MinimapPlacement::BottomRight` | Which corner the minimap takes. |
| `aria_label` | `Option<String>` | `None` | The surface's accessible name. |
| `edges` | `Vec<NodeCanvasEdge>` | `[]` | Edges to render between nodes. |
| `edge_routing` | `EdgeRouting` | `EdgeRouting::Bezier` | Default routing strategy for edges (each edge may override it). |
| `interactive_edges` | `bool` | `false` | Make the edge layer interactive: halo ink, the hover/dim class table and the fat hit strokes. |
| `selected_edge_id` | `Option<String>` | `None` | The edge id that stays highlighted regardless of hover — the host's selection. |
| `hover_dimming` | `bool` | `true` | Dim the edges that are neither hovered nor selected while one IS hovered. |
| `lod_thresholds` | `LodThresholds` | `LodThresholds::default()` | Zoom thresholds for level of detail. |
| `print_mode` | `bool` | `false` | Print mode: no gestures, a fixed paper box. |
| `print_paper` | `PrintPaper` | `PrintPaper::Auto` | Paper size for print mode (`auto` follows the viewport). |
| `tween_ms` | `f64` | `0.0` | Camera tween duration in ms (0 disables tweening). |
| `pinchable` | `bool` | `true` | Two-finger pinch-to-zoom on touch devices. |
| `respect_reduced_motion` | `bool` | `true` | Snap tweens when reduced motion is active. |
| `reduced_motion` | `bool` | `false` | Whether reduced motion is active (Vue: a `matchMedia` computed). |
| `pointer_scale` | `(f64, f64)` | `(1.0, 1.0)` | DPI scale provider: maps pointer coordinates to drawn coordinates for a canvas inside a CSS `zoom`/`transform: scale()` container. |
| `hovered_edge_id` | `Option<String>` | `None` | The controlled hovered edge id (Vue's `hoveredEdgeId` ref — see the header for why it cannot be the component's). |
| `instance_key` | `String` | `""` | The gesture registry key (Vue's per-mount closures). |
| `canvas_id` | `Option<String>` | `None` | The canvas element's DOM id, so the host can acquire the 2D context. |
| `children` | `Element` | `(empty)` | Default slot: the host draws node content in WORLD coordinates. |
| `overlay` | `Element` | `(empty)` | Overlay slot: screen-coordinate chrome (inspectors, rails, HUD). |
| `minimap_slot` | `Element` | `(empty)` | Minimap slot: the component owns where the map sits, the host owns what it shows. |
| `on_camera_change` | `Option<EventHandler<NodeCanvasCamera>>` | `None` | A gesture (or an imperative camera move) resolved to a new camera. |

<!-- api:end -->

## アクセシビリティ

- ルートは `ariaLabel` から `aria-label` を取る div ですが、ロールのない `div` は名前付きの領域ではありません。ラベルはたいてい無効です。キャンバスをページが必要とするランドマークで包んでください。
- 中の何もフォーカスできず、どちらの形式もキーボードのパンやズームを提供しません。マウス専用のサーフェスが正直な読み方で、キーボードの経路はホストの仕事です。
- `touch-action: none` は `pannable` か `zoomable` のとき、かつプリントモードの外でのみインラインで設定されます。ジェスチャを消費するサーフェスは指の下でページがスクロールするのを止め、プリントのサーフェスは決してそれをしません。
- 辺のヒットのストロークは `interactiveEdges` のあいだだけ存在し、フォーカスできない path 要素です。それらが開くコンテキストメニューはポインターとタッチ専用です。同じ操作への第 2 の経路を用意してください。
- `printMode` はジェスチャのサーフェスを取り除きますが、視覚的なペイロードは保ちます。これは「これを描画し、操作はしない」の正しい形です。

## 関連コンポーネント

- [Board](./board.md) — 箱の位置を代わりに決め、自前のカメラを所有する、ノードと辺の板。
