---
title: 3D ボード
icon: boxes
component:
  layer: layer3
  group: canvas-visualization
  order: 660
  vue: HkBoard3D
  rust: Board3D
---

# Board3D

`HkBoard3D` はファミリーの 3D シーンサーフェスです。キャンバスを持つコンテナ、オービット/ズーム/パンのあるワールドカメラ、ワールドにアンカーされた HTML のラベルチップ、任意のステレオスコピックなミニマップ、ページ自身の外装のためのオーバーレイレイヤーからなります。シーンのようなページはすべてこの上に作られます。

ボードはシーンの*手触り*（カメラのポリシー、オービットの窓、フィットと飛行の計算、ピッキング、テーマの同期）を所有し、ページが内容を所有します。2D のノードグラフに対する 3D シーンと同じ関係で、[Board](./board.md) に対して、本物の Three.js のレンダラーで「サーフェスがカメラを所有し、ページがオブジェクトを所有する」という同じ分割をします。

これは**複合**コンポーネントです。2 つの子にはそれぞれページがあります。

- [Minimap3D](./minimap-3d.md) — ボードが右下にドッキングする隅のステレオスコピックなミニマップです。
- [StarSystem](./star-system.md) — このボードの上に作られた、すぐ使える恒星/惑星/衛星のシーンです。

### 使うべきとき

- 内容が、動かせるカメラを通して見るワールド座標上のオブジェクトであるときに使います。3D のトポロジー、運用のシーン、モデルのビューアーなどです。
- 2D のノードグラフは [Board](./board.md) です。任意の DOM の上のカメラは [NodeCanvas](./node-canvas.md) です。ホストが所有するレンダラーのための素の全面キャンバスは [BlankCanvas](./blank-canvas.md) です。
- Rust クレートは WASI のターゲットです。計算のすべてとサーフェス（キャンバスのスロット、ラベルのレイヤー、制御された外装）は所有しますが、WebGL もシーンもピッキングもありません。2 つ目のセクションがその分割です。

ボードはページ内カードの角丸を自前で持ちます。ルートはテーマの `--radius-lg` から角丸を取り、自分のレイヤーを切り抜くので、ホストが角丸フレームで包む必要はありません。全幅（フルブリード）で使う場合はボード（Vue）か祖先要素に `--hk-surface-radius: 0` を設定します。Rust 形に style プロップはないため、ホストのクラスかラッパー経由で渡します。

## インポート

```tsx
import { HkBoard3D, BOARD3D_HELPERS_LAYER, BOARD3D_MAIN_LAYER, type Board3DEngine, type Board3DObjectDef } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Board3D, Board3dLabel, Board3dCameraPose, Board3dPointerPick
use hikari_components::prelude::*; // Board3DProps, rsx!, VNode, Element, EventHandler
```

Rust のコンポーネントはクレートのルートにあるプレーンな関数 `Board3D(Board3DProps { … })` とその値の型です。2 つのプロップはデフォルトがなく `Option` でもないため必須です。`minimap_slot`（ドックにマウントされる `Element`）と `children`（オーバーレイのレイヤー）です。どちらかを省くとコンパイルエラーになるので、ミニマップのないボードも何かを渡します。空のフラグメントか、1 行のプレースホルダーです。

Vue 側の 2 つのエクスポートはプロップではなくレイヤーの番号です。`BOARD3D_MAIN_LAYER` と `BOARD3D_HELPERS_LAYER` はボード自身が使うレンダーのレイヤーで、ホスト自身のヘルパーオブジェクトが同じ階層に参加できるようエクスポートされています。

## サーフェス、カメラ、2 つの側

Vue はマウント時に `THREE.WebGLRenderer`、`PerspectiveCamera`、`OrbitControls` を構築し、フレームループを回し、登録されたオブジェクトに対してレイキャストでピッキングし、GPU の寿命全体を所有します。`fov`、`initialPosition`、`initialTarget`、`minDistance`、`maxDistance`、`enablePan`、`transparentBackground` は**マウント後に静的**です。カメラは一度だけ構築されるので、どれかを変えるには再マウントが必要です。

`[D]` Rust のミラーにはそれが何もありません。そのキャンバスは**スロット**です。ホストが `canvas_id` で要素を取得し、独自のコンテキストを開き、シーンと内容とレイキャストを保ちます。その代わりにミラーはすべての決定を純粋な関数としてエクスポートします。`board3d_resolved_pose`（両方のクランプを適用）、`board3d_orbit_window` と `board3d_orbit_elevation_window`（正規化された窓）、飛行のポーズ（`board3d_fly_pose`、`board3d_focus_pose`、`board3d_frame_pose`、`board3d_topdown_pose`）、ピックの変換（`board3d_pointer_ndc`）、クリッピングの式（`board3d_clipping_planes`）です。これでホストは Vue のカメラをバイト単位で再現できます。

`ready` はミニマップのドックをゲートするもので、`failed` はサーフェスをフォールバックのスロット（またはローカライズされたノート）に入れ替え、`error` はホストが捕まえたメッセージを運びます。Vue の `ready(engine)` の emit と `error` の emit には直接の対応物がありません。手渡すべきエンジンのハンドルがないからです。

```hikari tsx
import { HkBoard3D, type Board3DEngine } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };

export default () => (
  <div style={stage}>
    <HkBoard3D
      onReady={(engine: Board3DEngine) => { void engine; }}
      initialPosition={[22, 16, 26]}
      transparentBackground
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:480px;height:280px",
        Board3D {
            width: 480.0,
            height: 280.0,
            transparent_background: true,
            minimap_slot: rsx! { span { "" } },
        }
    }
}
```

## オービットの窓、ラベル、オーバーレイ

カメラの距離の窓は `minDistance` / `maxDistance`（デフォルトは 2 … 600）で、逆順の窓は正規化されます。仰角の窓はシーンの `+Y` 軸からの度での `minPolarAngle` / `maxPolarAngle` で、デフォルトは 0…180° の球全体です。**同じ値は仰角を固定し、方位角だけをオービットの軸として残します**。地球儀のピッカーが必要とするターンテーブルで、逆順の窓も同じように正規化されます。ボードが `interactive` でない間は、Rust 側では両方の窓が全範囲に緩みます。外部から駆動されるカメラと争ってはならないからです。

ラベルはワールドにアンカーされたチップです。ホストが `label` の要素と `labelOffset` を持つオブジェクトを登録し、ボードは ID ごとに `CSS2DObject` を保つので、再登録はチップを積み上げずに置き換えます。Rust 側ではラベルはデータとして届きます。`Board3dLabel { id, text, anchor, offset, class }` で、同じ計算で投影されます。アンカーが視錐台を外れるチップは、削除されるのではなく `display:none` になります。

オーバーレイのレイヤーはデフォルトスロットです。ページ自身の外装がキャンバスの上に重ねられ、スタイルシートが子をポインタのイベントに再参加させます。`[D]` Rust のドックはクラスのないプレーンなコンテナです。ホストのミニマップの内容をマウントするだけで何も加えません。Vue の `HkMinimap3D` のルートがすでに `hk-minimap hk-minimap3d` のクラスを運んでおり、同じクラスのラッパーは Vue が決して生成しない DOM を生むからです。

```hikari tsx
import { HkBoard3D } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };
const chrome: CSSProperties = { position: "absolute", inset: "0 0 auto 0", padding: "8px" };

export default () => (
  <div style={stage}>
    <HkBoard3D interactive={false} minimap={false} minPolarAngle={60} maxPolarAngle={60}>
      <div style={chrome}>Turntable: elevation locked at 60°.</div>
    </HkBoard3D>
  </div>
);
```

```hikari rust
let labels = vec![
    Board3dLabel {
        id: "gate".to_string(),
        text: "Gate".to_string(),
        anchor: [0.0, 0.0, 0.0],
        offset: [0.0, 0.0, 0.0],
        class: String::new(),
    },
];
rsx! {
    div { style: "width:480px;height:280px",
        Board3D {
            width: 480.0,
            height: 280.0,
            labels: labels,
            minimap_slot: rsx! { span { "" } },
            children: rsx! { div { "Overlay chrome" } },
        }
    }
}
```

## ピッキング、ホバー、ミニマップのドック

Vue はピッキングを所有します。`lastHover` を保ち、ホバー時とクリック時にレイキャストし、4 px のマンハッタン距離の押下からリリースまでの遊びを適用してつかみがクリックにならないようにし、登録された ID 付きで `objectClick` / `objectHover` を emit します。つかみは進行中のカメラの飛行をキャンセルします。

`[D]` Rust のミラーはレイキャストできないので、代わりに**探査**を emit します。`on_pick` は `Board3dPointerPick { client_x, client_y, ndc }` を運び、`ndc` はホストが `canvas_rect` を供給したときにだけ存在します（Vue はバウンディング矩形をライブに読みます）。`on_pointer_move` と `on_pointer_leave` も同じ種類の事実を運び、`on_label_click` はチップの起動を報告します。ホストの ID に対する子からルートへの解決は `board3d_pick_resolve` です。すべて**マウスファミリー**（`mousedown` / `mouseup` / `mousemove`、一定のポインタ ID）にバインドされるので、タッチスクリーンは `mousemove` のシーケンスを生まずタッチのオービットは使えません。キャンバスの外にドラッグされた押下はリリースを失い、それはルート自身の `mouseup` がキャンセルします。

ミニマップは右下にドッキングし、ボードが ready になると [Minimap3D](./minimap-3d.md) をマウントします。`minimapCollapsible` は折りたたみのアフォーダンスを与え、`minimapDefaultCollapsed` は折りたたんでマウントし（レンダラーは最初の展開時に遅延して初期化するので、マウント時に折りたたまれたマップが GL のサーフェスを作ることはありません）、`minimapDefaultMode` はステレオスコピックなマップかナビゲーションの球を選びます。`[D]` Rust 側ではそれら 3 つはホストが自分のミニマップの内容へ転送する設定です。`minimap_collapsible`、`minimap_default_collapsed`、`minimap_default_mode` は DOM の属性にまったく届きません。

```hikari tsx
import { HkBoard3D, HkMinimap3D } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = { width: "480px", height: "280px", position: "relative" };

export default () => (
  <div style={stage}>
    <HkBoard3D minimap minimapCollapsible minimapDefaultMode="gizmo" hoverBox={false} />
  </div>
);
```

```hikari rust
use hikari_components::*;

rsx! {
    div { style: "width:480px;height:280px",
        Board3D {
            width: 480.0,
            height: 280.0,
            ready: true,
            minimap_slot: rsx! { Minimap3D { canvas: None } },
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `interactive` | `Boolean` | `true` | — |
| `minimap` | `Boolean` | `true` | — |
| `minimapCollapsible` | `Boolean` | `false` | — |
| `minimapDefaultCollapsed` | `Boolean` | `false` | — |
| `minimapDefaultMode` | `String as PropType<Minimap3DMode>` | `"map"` | — |
| `zoomControls` | `Boolean` | `true` | — |
| `fov` | `Number` | `45` | — |
| `initialPosition` | `asPropType<[number, number, number]>(Array)` | `() => [22, 16, 26]` | — |
| `initialTarget` | `asPropType<[number, number, number]>(Array)` | `() => [0, 0, 0]` | — |
| `minDistance` | `Number` | `2` | — |
| `maxDistance` | `Number` | `600` | — |
| `enablePan` | `Boolean` | `true` | — |
| `minPolarAngle` | `Number` | `0` | — |
| `maxPolarAngle` | `Number` | `180` | — |
| `lighting` | `Object as PropType<LightingRigOptions>` | `() => ({})` | — |
| `autoClipping` | `Boolean` | `false` | — |
| `hoverBox` | `Boolean` | `true` | — |
| `transparentBackground` | `Boolean` | `false` | — |
| `paused` | `Boolean` | `false` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `ready` | `Board3DEngine` |
| `objectClick` | `string` |
| `objectHover` | <code>string &#124; null</code> |
| `error` | `string` |

### Rust

**プロップ** — `Board3D`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `class` | `String` | `""` | Extra classes the HOST composer carries onto the root (Vue: attr fallthrough onto the single root; Rust: rendered after the root classes). |
| `interactive` | `bool` | `true` | Wire the orbit/zoom/pan gestures and the interactive distance window (Vue: `interactive`). |
| `minimap` | `bool` | `true` | Dock the minimap in the corner (Vue: `minimap`). |
| `minimap_collapsible` | `bool` | `false` | Give the minimap the collapse affordance (Vue: `minimapCollapsible`). |
| `minimap_default_collapsed` | `bool` | `false` | Mount the minimap already folded (Vue: `minimapDefaultCollapsed`). |
| `minimap_default_mode` | `Minimap3DMode` | `Minimap3DMode::Map` | Which form the minimap mounts in (Vue: `minimapDefaultMode` — `"map"` or `"gizmo"`, the navigation controller). |
| `fov` | `f64` | `BOARD3D_DEFAULT_FOV (45.0)` | Vertical field of view in degrees; a degenerate value falls back to 45 (Vue's `init()` guard). |
| `camera_position` | `[f64; 3]` | `BOARD3D_DEFAULT_POSITION` | The controlled eye (Vue: `initialPosition` — static after mount there, because OrbitControls owns the live value). |
| `camera_target` | `[f64; 3]` | `BOARD3D_DEFAULT_TARGET` | The controlled orbit pivot (Vue: `initialTarget` / `controls.target`). |
| `min_distance` | `f64` | `BOARD3D_DEFAULT_MIN_DISTANCE (2.0)` | Orbit distance window (Vue: `minDistance` / `maxDistance`; a reversed window is normalised). |
| `max_distance` | `f64` | `BOARD3D_DEFAULT_MAX_DISTANCE (600.0)` | — |
| `min_polar_angle` | `f64` | `BOARD3D_DEFAULT_MIN_POLAR_ANGLE (0.0)` | Orbit elevation window in DEGREES from the scene's +Y axis (OrbitControls' polar angle; Vue: `minPolarAngle` / `maxPolarAngle`, default the full 0…180° sphere). |
| `max_polar_angle` | `f64` | `BOARD3D_DEFAULT_MAX_POLAR_ANGLE (180.0)` | — |
| `enable_pan` | `bool` | `true` | Wire two-finger / right-drag panning (Vue: `enablePan`). |
| `auto_clipping` | `bool` | `false` | Keep the near/far planes clipped to the framed extent (Vue: `autoClipping`; the formula is `board3d_clipping_planes`). |
| `hover_box` | `bool` | `true` | Wrap the hovered object in the 8-corner frame (Vue: `hoverBox`). |
| `transparent_background` | `bool` | `false` | Clear the canvas to transparent so the page's backdrop shows through (Vue: `transparentBackground`, mirrored as the root's inline `background: transparent`). |
| `paused` | `bool` | `false` | Freeze the frame loop (Vue: `paused`). |
| `ready` | `bool` | `false` | The host has attached its renderer (Vue: `engineRef.value`). |
| `failed` | `bool` | `false` | No WebGL (or the host's renderer never came up) — the board renders the fallback slot / note instead of the live surface (Vue: `failed`). |
| `error` | `Option<String>` | `None` | The failure message the host caught (Vue: the `error` emit payload). |
| `unavailable_text` | `Option<String>` | `None` | Override for the localized fallback note (Vue: `t("hikari::board3d.unavailable", …)`). |
| `width` | `f64` | `0.0` | Canvas WIDTH in CSS px (Vue: `ResizeObserver` on the container; the mirror cannot measure, so the host passes it). |
| `height` | `f64` | `0.0` | Canvas HEIGHT in CSS px (see `width`). |
| `canvas_rect` | `Option<Board3dCanvasRect>` | `None` | The canvas box in drawn pixels, for the pick probe's NDC conversion (Vue: `getBoundingClientRect()` at pick time). |
| `canvas_id` | `Option<String>` | `None` | The canvas element's DOM id, so the host can acquire the element and open its own context on it. |
| `labels` | `Vec<Board3dLabel>` | `[]` | World-anchored label chips (Vue: `setObject({ label, labelOffset })`). |
| `hover_id` | `Option<String>` | `None` | The controlled hovered id (Vue: `lastHover`). |
| `selection_id` | `Option<String>` | `None` | The controlled selected id (Vue: `engine.setSelection(id)`). |
| `instance_key` | `String` | `""` | The host's pointer delegate key (Vue's per-mount closure). |
| `fallback` | `Option<Element>` | `None` | Fallback slot (Vue: `slots.fallback`). |
| `minimap_slot` | `Element` | `(empty)` | Minimap slot: the mirror owns the DOCK (a plain classless container — see the header's composition delta), the host owns the map (Vue mounts `HkMinimap3D` here; the mirrored card is `scene::minimap_3d`). |
| `children` | `Element` | `(empty)` | Default slot: the page's own chrome, laid over the canvas (Vue: the `.hk-board3d-overlay` layer). |
| `on_pick` | `Option<EventHandler<Board3dPointerPick>>` | `None` | A click landed on the board: Vue raycasts here and emits `objectClick` with the registered id; the mirror hands the host the probe. |
| `on_pointer_move` | `Option<EventHandler<Board3dPointerPick>>` | `None` | The pointer moved over the board (Vue: `hoverDirty` → next-frame pick). |
| `on_pointer_leave` | `Option<EventHandler<()>>` | `None` | The pointer left the BOARD (the container, not the canvas — so moving onto a label chip does not drop the hover). |
| `on_label_click` | `Option<EventHandler<String>>` | `None` | A label chip was activated (Vue: the chip's own `click` listener). |

<!-- api:end -->

## アクセシビリティ

- ボードはどちらの側でも**ロールもアクセシブル名も tabindex も持たない**視覚的なサーフェスです。`canvas` を含む `div` です。スクリーンリーダーのユーザーはラベルのチップにテキストとして到達できますが、3D シーンが存在するという通知は得られず、キーボードユーザーはフォーカスできません。
- ラベルのチップがアクセシブルな内容です。Vue はホスト自身の要素を取り付け（意味論はホストが決めます）、Rust のミラーは `text` をホストの `class` を運ぶ `div` に投影します。登録された要素に本物のテキストを、アフォーダンスであるときは本物のロールを与えてください。ボードが加えるのは `hk-board3d-label` だけです。
- カメラのインタラクション（オービット、ズーム、パン、ピッキング）はどちらの側でもポインタ専用で、Rust 側はさらにマウスファミリー専用なので、タッチやキーボードのユーザーはカメラへの経路を持ちません。それを必要とするホストはオーバーレイのスロットに独自のコントロールを描画すべきです。
- フォールバックのノート（「3D is unavailable on this device」）は `div` の中のプレーンなテキストで、ライブリージョンではありません。マウント後に `failed` を切り替えるホストは、その変更を自分で通知すべきです。
- ミニマップもポインタの道具です。そのボタンはアクセシブル名を運びますが、概要のパンとナビゲーションの球のドラッグはドラッグのジェスチャーです。[Minimap3D](./minimap-3d.md) を参照してください。
- Vue のテーマの同期は document の要素の `MutationObserver` を通じて行われるので、ホストが何もしなくてもシーンはライト/ダークの切り替えに従います。Rust 側は解決された色をホストから受け取り、そこがホスト自身のテーマのリスナーの居場所です。

## 関連コンポーネント

- [Minimap3D](./minimap-3d.md) — このボードがドッキングする隅のミニマップで、ズームバー、スライダーのポップ、ナビゲーションの球を備えます。
