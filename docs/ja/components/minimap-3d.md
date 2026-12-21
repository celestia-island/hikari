---
title: 3D ミニマップ
icon: map-pinned
component:
  layer: layer3
  group: canvas-visualization
  order: 661
  parent: board-3d
  vue: HkMinimap3D
  rust: Minimap3D
---

# Minimap3D

`HkMinimap3D` は [Board3D](./board-3d.md) の隅のステレオスコピックなミニマップです。シーンの小さな 2 つ目のビューで、メインカメラのグリフ、ビュープレーンの枠、オブジェクトごとのマーカーを表示し、ズームバー、スライダーのポップ、折りたたみのアフォーダンスを備えます。board-3d の複合に属し、ボードによってデフォルトでマウントされます。

カードには 2 つのモードがあり、それらは別の道具です。`mode="map"` は上で述べたレンダラーです。`mode="gizmo"` は**ビューのコントローラー**で、メインカメラのポーズだけから SVG で描かれたナビゲーションの球に、視野の列を加えたもので、2 つ目の GL コンテキストが生き続けることはありません。バーのトグルがいつでも両者を切り替えます。

### 使うべきとき

- 自分でマウントすることはまれです。[Board3D](./board-3d.md) が `ready` で `failed` でないときに右下にドッキングし、自身の `minimap` プロップでゲートします。
- ノードグラフの上の 2D のミニマップは、親ファミリーの別のコンポーネント、[Board](./board.md) の下の `Minimap` です。
- Rust のミラーはカードの外装とコントローラーの計算を所有し、マップのカメラ、マーカーのメッシュ、GL のサーフェスはホストのものです（3 つ目のセクションを参照）。

## インポート

```tsx
import { HkMinimap3D, type Board3DEngine } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Minimap3D, Minimap3DMode, Minimap3DCamera, Minimap3DBallRect
use hikari_components::prelude::*; // Minimap3DProps, rsx!, VNode, Element, EventHandler
```

`HkMinimap3D` は必須の `engine`（[Board3D](./board-3d.md) が `ready` から emit する `Board3DEngine`）を取り、他に必須のものはありません。その要件は本物です。セットアップは `engine.camera`、`engine.controls`、`engine.objects()` をすぐに読むので、プレースホルダーのオブジェクトはマウント時に例外を投げます。カードを求めるホストはボードをマウントし、emit されたエンジンを下へ渡します。Vue のコンポーネントにエンジンを持たない形はありません。Rust のミラーはエンジンをまったく取りません。レンダラー、シーングラフ、コントロール、GL のサーフェスはホストの状態なので、マップのカメラは代わりに制御されたプロップとして届きます。

`collapsible` はズームバーに最小化ボタンを加えます。`defaultCollapsed` は折りたたまれたマップアイコンの状態で直接マウントし、その場合レンダラーは最初の展開時に遅延して初期化されるので、マウント時に折りたたまれたマップは GL のサーフェスをまったく作りません。`defaultMode` は開始のモードを選びます。 `zoomControls`（既定 `true`）はバーに − / パーセント / + の三つを残す。主ビューが透視 3D カメラである利用者はこれを切る——パーセントはマップカメラ自身の自動フィット半径であり、主カメラのズームには決して連動しない。リセット、モード切替、折りたたみボタンは両モードで残る。

```hikari tsx
import { HkBoard3D, type Board3DEngine } from "@celestia-island/hikari";
import { shallowRef } from "vue";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const engine = shallowRef<Board3DEngine | null>(null);

export default () => (
  <div style={stage}>
    <HkBoard3D
      minimap
      minimapCollapsible
      onReady={(next: Board3DEngine) => { engine.value = next; }}
    />
  </div>
);
```

## マップモード：ズームのラダー、スライダー、リセット

ズームのラダーは 50% から 250% まで 15% 刻みで、100% が「すべてが収まる」を意味し、大きいほど近づきます。`zoomPercent` はその範囲にクランプされ、非有限の値は 100 として読まれます。バーは三つの席に分かれます。インライン先頭にリセットとモードのボタン、中央にパーセントのラベルを挟んで縮小/拡大の対が一つのまとまりとして、インライン末尾に折りたたみのボタンが並びます。パーセントのラベルを押すとスライダーのポップが開き、その両端はラダーの境界でラベル付けされ、スライダーはファミリーの残りが使うのと同じ sm のスライダーです。 `zoomControls={false}` にすると、パーセントのラベルと縮小・拡大の対がバーから離れる。リセット・モード切替・折りたたみのボタンは残る。

リセットボタンはズームの三点セットではなくコントロールです。両モードと `zoomControls={false}` でバーに残ります。地平線を水平に戻し（ロール 0°）、ボードがマウント時に持っていたレンズを復元し（コントローラーの 10°–120° ラダーの外にあっても、クランプはホストの `applyCameraConfig` が担います）、スライダーのポップを閉じ、ズームのラダーを 100% に戻し、マップの視線を再シードして、最後にホストの `onReset` を呼びます。マウント時のレンズが (0°, 180°) の外にある場合は意味のある復元ができないため、既定の 45° にフォールバックします。読み取り専用のボード（`controls.enabled === false`）は決して書き込まれませんが、ホストのコールバックは実行されます。SCADA 3D は拾版時にそこでカメラの fit を接続します。

マップのカメラはメインカメラの周りの球の上をオービットし、最初のフレームですでに有用な角度を見せるよう初期化されます。ドラッグがそれを掃引し、再フィットは 300 ms にスロットルされるので、動くシーンが毎フレーム再フィットすることはありません。メインカメラのグリフとビュープレーンの枠はヘルパーのレイヤーに乗るので、マーカーはシーンに対して解決されつつ、グリフは上で読みやすく保たれます。

`[D]` Rust 側では**ホイールがラダーを刻みません**。イベントは型付きで本物の `deltaY` を運びますが、バインディングはページのスクロールを止め、ジェスチャーをボードに渡さないためだけに存在します。ホストは `zoom_percent` と `on_zoom_to` を通じてズームを駆動し、ボタンとスライダーは依然としてそれを刻みます。`[D]` リセットのボタンは Vue の 3 つの事実を 3 つの呼び出しで報告します。`on_reset`、`on_zoom_to(100)`、`on_slider_open_change(false)` です。

```hikari tsx
import { HkBoard3D, type Board3DEngine } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };

export default () => (
  <div style={stage}>
    <HkBoard3D
      minimap
      minimapDefaultCollapsed
      onReady={(engine: Board3DEngine) => { void engine; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:320px",
        Minimap3D {
            canvas: None,
            zoom_percent: 100.0,
            collapsible: true,
        }
    }
}
```

## ギズモモード：ナビゲーションの球と視野の列

コントローラーは、リング、輪郭、3 つの軸、6 つのハンドル（軸の端ごとに 1 つで、奥から手前へ描かれます）を持つ球に、ロールの点を加えたものです。ハンドルは `role="button"` で `aria-disabled` とアクセシブル名を持ち、リングは地平線のロールのためのドラッグのサーフェスです。ボードが実際には飛べない軸端 —— 極の窓がそのビューに届かない場合、たとえば回転式の地球儀に極のビューがないような場合です —— は `data-reachable="false"` を持ち、暗くなり、タブ順から外れ、無効として告知されます。生きているように見えて何もしないコントロールは壊れて見えるので、カードはそのシーンにどんなビューがあるかを明示します。200×110 の同じ描画面に、球を挟んで 2 本の弧が互いを映します。視野の弧は行末側（その列はレンズを度で読みます）、ロールの弧は行頭側（その列は地平線のロールを読みます）です。どちらも `role="slider"` のレールで、値の列とキーボードの契約と絶対ドラッグを持ちます。バーの形は両モードで同じになりました。コントローラーの以前のロールの 3 点はなくなり、モードのボタンは「Show minimap」になります。

ロールの弧は −180° から +180° までの絶対の梯子で、角度をそのまま名指します。押すかドラッグすると、その起きたフレームで直接ロールを設定します（コントローラーは `applyCameraConfig` を通じてホスト自身のコントロールの更新を駆動するので、要求時に描画するホストも次の無関係な変更を待たずにすぐ再描画します）。キーボードは 1° / 4° 刻みで、両端は Home / End、そして ±180° の継ぎ目の読み取りはユーザーが歩いた符号を保ちます。それらは同じポーズだからです。`steerable` は球が反映するもので、ボードが操舵を受け付けないとき、コントローラーは読み取り専用に劣化します。ジェスチャーもリングのつかむ領域もなく、両方の弧が無効になります。

`[D]` 操舵は**報告されるだけで、決して実行されません**。Vue はボード自身の `OrbitControls`、`camera.up`、エンジンの飛行をその場で変更しますが、ミラーはコントロールの呼び出しが取るのと同じ解決済みの数値を emit します。`rotateLeft` / `rotateUp` には `on_steer`、ホイールには `on_dolly`、`applyCameraConfig` には `on_fov`、軸の端のタップには `on_axis_view`、リングと段には `on_roll` / `on_roll_to` です。ホストは極の窓を保ち、軸のビューに到達できるかどうかを決めます。ミラーには読める極の窓がないため、その問いは立てられません。操舵可能なボードで **`on_axis_view` ハンドラーが配線されている**とき、描く軸端すべてが `data-reachable="true"`、そうでなければ六つとも `false` です —— タップは `on_axis_view` で報告し、決めるのはホストです。同じブール値が `tabindex` / `aria-disabled` も駆動します。スナップを自前で持つ Vue ホストは `engine.axisView(axis, sign)` を定義します。このフックがあると六つの軸端すべてを引き継ぎます。コントローラーは地平線を水平にし、スナップの飛行は発行せずに押下を引き渡し（すべての押下が行う飛行キャンセルの `flyTo(..., 0)` だけは走ります）、すべての軸端を到達可能として印を付けます。問いはホストが引き受けたからです（飛行のために自前の極の窓を広げるランタイムは、窓だけが到達不能と言うビューへスナップできます）。

```hikari tsx
import { HkBoard3D, type Board3DEngine } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };

export default () => (
  <div style={stage}>
    <HkBoard3D
      minimap
      minimapDefaultMode="gizmo"
      onReady={(engine: Board3DEngine) => { void engine; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:320px",
        Minimap3D {
            canvas: None,
            mode: Minimap3DMode::Gizmo,
            steerable: true,
            roll_deg: 0.0,
        }
    }
}
```

## 折りたたみ、外装の契約、ホスト所有のサーフェス

折りたたむとカードの場所に小さなマップアイコンのボタンが描画され、押すと展開します。バーはドラッグの進行中は自身を隠し、ズームの外装は自身のジェスチャーに印を付けるので、バーへの押下がオービットを武装させることはありません。

`[D]` 3D の API はすべてホスト所有で、1 つ 1 つがそうなります。2 つ目の `PerspectiveCamera`（fov 48、near 0.1、far 10000）、ヘルパーレイヤーのグリフ、ビュープレーンの枠、オブジェクトごとのマーカーのメッシュとその色、`addPostRender` / `removePostRender`、そしてアンマウント時の `dispose()` + `forceContextLoss()` です。ミラーは、ホストがキャンバスを注入しないときに Vue の素の `canvas.hk-minimap3d-canvas` の外装を同じ `width`/`height` 属性で描画するので、クラスで要素を解決するホストもそれを見つけられます。

`[D]` ラベルは出所が違うだけで文言は違わずません。Vue は `zoomToolbar.*` のリテラルをハードコードし、ミラーは `components.hk.minimap3d.*` と `components.hk.zoomToolbar.resetView` を `t()` で読み、同じ語をフォールバックにするので、英語の DOM は同一です。`[D]` Rust 側にはドキュメントレベルのポップの閉じもポインタのキャプチャもありません。スライダーのポップの Escape と外側のクリックはホストのもので、カードを離れるドラッグはポインタが戻るまで止まります。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:320px",
        Minimap3D { canvas: None, collapsed: true, collapsible: true }
        Minimap3D { canvas: None, slider_open: true, zoom_percent: 115.0 }
    }
}
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `engine` | `Object as PropType<Minimap3DEngine>` | — | ✓ |
| `collapsible` | `Boolean` | `false` | — |
| `defaultCollapsed` | `Boolean` | `false` | — |
| `defaultMode` | `String as PropType<Minimap3DMode>` | `"map"` | — |
| `zoomControls` | `Boolean` | `true` | — |
| `onReset` | `Function as PropType<() => void>` | `undefined` | — |

### Rust

**プロップ** — `Minimap3D`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `canvas` | `Option<Element>` | `None` | The HOST's render canvas (see the header). |
| `collapsed` | `bool` | `false` | The folded state (Vue: the local `collapsed` ref seeded by `defaultCollapsed`); controlled here. |
| `collapsible` | `bool` | `false` | Grow the minimize button in the zoom bar (Vue: `collapsible`). |
| `slider_open` | `bool` | `false` | Whether the slider pop is open (Vue's local `sliderOpen`); controlled here (see the header). |
| `zoom_percent` | `f64` | `MINIMAP_3D_DEFAULT_ZOOM_PERCENT (100.0)` | The map ladder's current rung (Vue's local `zoomPercent` ref). |
| `theta` | `f64` | `0.0` | The map eye's azimuth on the sphere centred on the main camera (Vue's local `theta`; seed it with `minimap_3d_seed_angles`). |
| `phi` | `f64` | `MINIMAP_3D_DEFAULT_POLAR (1.1)` | The map eye's polar angle (Vue's local `phi`, seeded at `1.1`). |
| `on_zoom_to` | `Option<EventHandler<f64>>` | `None` | Zoom request with an already clamped percent (Vue: the wheel / ± / slider writes into `zoomPercent`). |
| `on_orbit` | `Option<EventHandler<(f64, f64)>>` | `None` | Orbit request with the running `(theta, phi)` (Vue: the drag mutation). |
| `on_reset` | `Option<EventHandler<MouseEvent>>` | `None` | Reset intent (user ruling 2026-12-20: the button is a control in BOTH modes). |
| `on_collapsed_change` | `Option<EventHandler<bool>>` | `None` | Collapse intent (Vue's `toggleCollapsed`). |
| `on_slider_open_change` | `Option<EventHandler<bool>>` | `None` | Slider-pop open/close intent (Vue's local `sliderOpen` writes). |
| `mode` | `Minimap3DMode` | `Minimap3DMode::Map` | Which form the card is in (Vue's local `mode` ref, seeded by `defaultMode`); controlled here — echo `on_mode_change` back. |
| `on_mode_change` | `Option<EventHandler<Minimap3DMode>>` | `None` | Mode-switch intent with the mode being switched TO (Vue's `toggleMode`). |
| `camera` | `Minimap3DCamera` | `Default::default()` | The main camera's pose — the controller draws the ball and the FOV read-out from it (Vue reads `engine.camera` every frame). |
| `steerable` | `bool` | `true` | Whether the board accepts steering (Vue: `controls.enabled !== false`). |
| `roll_deg` | `f64` | `0.0` | The horizon roll in degrees, as the bar prints it. |
| `ball_rect` | `Option<Minimap3DBallRect>` | `None` | The navigation ball's client rect, so a press maps into ball units (Vue: `ballRef.getBoundingClientRect()`). |
| `on_steer` | `Option<EventHandler<(f64, f64)>>` | `None` | A ball drag, in CSS px (Vue: `controls.rotateLeft` / `rotateUp` via `minimap_3d_gizmo_orbit_angles`). |
| `on_roll` | `Option<EventHandler<f64>>` | `None` | A ring drag's swept angle in degrees, already wrapped (Vue: `rollBy`). |
| `on_roll_to` | `Option<EventHandler<f64>>` | `None` | An absolute roll target, already clamped to the ladder (Vue: the roll arc's `pickRoll`). |
| `on_axis_view` | `Option<EventHandler<(u8, i8)>>` | `None` | An axis-end tap: <code>(axis 0&#124;1&#124;2, sign ±1)</code>. |
| `on_fov` | `Option<EventHandler<f64>>` | `None` | A clamped field-of-view target (Vue: `applyCameraConfig({ fov })`). |
| `on_dolly` | `Option<EventHandler<GizmoDollyRequest>>` | `None` | A wheel dolly request (Vue: `controls.dollyIn` / `dollyOut`). |
| `on_cancel_flight` | `Option<EventHandler<()>>` | `None` | The engine's tween cancel, fired once per press (Vue: `cancelFlight` — `flyTo(current pose, 0)`). |

<!-- api:end -->

## アクセシビリティ

- バーのすべてのボタンはアクセシブル名と対応する `title` を運び、モードのボタンはクリックがもたらすものに応じて「Show view controller」または「Show minimap」と読みます。リセットボタンは「Reset view」のまま、マップ専用のズームコントロールは「Zoom out」/「Zoom in」/「Zoom level」のまま残り、コントローラーの 2 本の弧はそれぞれのスライダー名（「Roll」「Field of view」）を持ちます。
- パーセントのラベルは `aria-haspopup="dialog"` とスライダーのポップを追跡する `aria-expanded` を持つボタンなので、ポップはどこからともなく現れるのではなく開示として通知されます。
- スライダーのポップの両端の目盛のラベルは `aria-hidden` です。スライダー自身が値と範囲を運ぶからです。それらは視覚的な文脈にすぎません。
- 折りたたまれた状態は「Show minimap」と名付けられた単一のボタンです。その状態にはちょうど 1 つのコントロールがあり、それが 1 つのことをします。
- ナビゲーションの球はハンドルごとに `role="button"`、`tabindex`、`aria-disabled` を出し、軸の端が支援技術に公開されます。`[D]` Rust 側ではそれらは**キーボードで起動できません**。球は 1 つの信頼済みマークアップ文字列として届くので、ノードごとのキーのリスナーを取り付けられません。ハンドルの遊びの中で押して離すと `on_axis_view` が発火します。キーボードの同等性を求めるホストは、自ら再 emit する SVG のキー処理を所有します。
- 概要のパン、球のドラッグ、リングのドラッグはどちらの側でもキーボードの等価物のないドラッグのジェスチャーです。バーのボタンがキーボードで到達できる部分集合で、名前を運ぶのはそのためです。
- カードはより大きなポインタの道具の中のポインタの道具です。ボード自体がフォーカスできないので、ホストがボードのオーバーレイに独自のコントロールを提供しない限り、ここにあるものはポインタなしでは到達できません。

## 関連コンポーネント

- [Board3D](./board-3d.md) — このミニマップが属するシーンサーフェスで、デフォルトでこれをドッキングするコンポーネントです。
