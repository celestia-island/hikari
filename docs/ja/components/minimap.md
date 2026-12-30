---
title: ミニマップ
icon: map
component:
  layer: layer3
  group: media-viewer
  order: 632
  vue: HkMinimap
  rust: Minimap
  parent: image-viewer
---

# Minimap

- [ImageViewer](./image-viewer.md) ではセッション全体を通じてキャンバスの下のナビゲーターであり、ユーザーが隠せるように `collapsible` です。ビューアーはフィットでツールバーのみの形に落ちなくなりました（ユーザー指示 2026-12-30）。ツールバーのみの形態は今やホストの明示的なオプトインです。
- 同じカメラモデルを持つ任意のサーフェス（キャンバス、3D シーン、ボード）の上に単体でマウントし、`zoom` / `panX` / `panY` を渡して `zoomTo` / `reset` / `panDelta` を処理します。
- `imageSrc` もボックスもなく `toolbarOnly` でない場合、何も描画しません。語ることが何もないマップは描かれません。

## インポート

```tsx
import { HkMinimap, type MinimapBox, type MinimapRect } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Minimap, MinimapBox, MinimapRect, MinimapPoint
use hikari_components::prelude::*; // MinimapProps, MinimapZoomRequest, rsx!, VNode
```

Rust の形式はプレーンな関数 `Minimap(MinimapProps { … })` です。Vue ではボックスの型は `{ id, bounds: { x, y, w, h }, color }`、Rust では同じ形が `MinimapBox { id, bounds: MinimapRect, … }` で、ハブは `Option<MinimapPoint>` です。`content_bounds` とズームのガバナンスはいずれもデフォルトを持つので、空のコンポーネントブロックでも使えるツールバーが描画されます。

## マップ、ボックス、ビューポート矩形

描画されるマップは固定の 200×110 の viewBox です。表示するワールド矩形は、コンテンツを各軸で `max(content * 0.5, viewport * 0.3)` だけオーバーパンで膨らませたもので、`min(sx, sy)` でフィットさせ、短い方の軸で中央に置きます。このオーバーパンがあるからこそ、ビューポート矩形はマップから外れることなくコンテンツの縁を越えて動けます。`overpan` は、この膨らみを内容の広さに対する比率で表したものです。既定では `0.5` で、`0` は内容だけを表示します。それこそ画像ナビゲーターが望むことです（ビューポート矩形は画像の外へ出られないので、画像はカードの 4 分の 1 ではなくカード全体を埋めます）。ビューポート側の下限はこの比率に応じて変わります——ビューポートの 60% に `overpan` を掛けた値で、既定では 30% です。各ボックスは自身の色で不透明度 28% の角丸矩形、ハブはドロップシャドウ付きの小さな塗り円、ビューポートは不透明度 85% の破線の塗りなし矩形で、カメラから導出されます（`left = -panX / zoom` してから投影します）。

```hikari tsx
import { HkMinimap } from "@celestia-island/hikari";

export default () => (
  <HkMinimap
    boxes={[{ id: "floor", bounds: { x: 0, y: 0, w: 400, h: 300 }, color: "#4f7cff" }]}
    hubPos={{ x: 120, y: 120 }}
    zoom={2}
    panX={-100}
    panY={-60}
    viewportWidth={800}
    viewportHeight={600}
    contentBounds={{ x: 0, y: 0, w: 1200, h: 800 }}
    zoomPercent={200}
    showReset
    collapsible
  />
);
```

```hikari rust
rsx! {
    Minimap {
        boxes: vec![MinimapBox {
            id: "floor".to_string(),
            bounds: MinimapRect { x: 0.0, y: 0.0, w: 400.0, h: 300.0 },
            color: "#4f7cff".to_string(),
        }],
        hub_pos: Some(MinimapPoint { x: 120.0, y: 120.0 }),
        zoom: 2.0,
        pan_x: -100.0,
        pan_y: -60.0,
        viewport_width: 800.0,
        viewport_height: 600.0,
        content_bounds: MinimapRect { x: 0.0, y: 0.0, w: 1200.0, h: 800.0 },
        zoom_percent: 200.0,
        show_reset: true,
    }
}
```

`[D]` Rust のマップは、`display: contents` のホスト上で `dangerous_inner_html` を通して描画される 1 つの信頼済みマークアップ文字列です。ホストのスタックは HTML 名前空間で要素を作るため、`rsx!` の `svg { … }` の子は決して描画されないからです。そのマークアップに入る消費者側の文字列（`color`、`imageSrc`）はすべて属性エスケープされ、数値はパーセントラベルで Rust の `100.0` ではなく `100` を保つ同じヘルパーで整形されます。

## 画像の背景とツールバーのみの形

`imageSrc` はマップを画像ナビゲーターに変えます。画像が `imageBounds`（なければ `contentBounds`）を満たし、ボックスはその上に描画されます。これがビューアーが使う形であり、`imageSrc` が設定されていればボックスがなくてもマップが描画される理由でもあります。画像自体がコンテンツだからです。

`toolbarOnly` はマップを落としてズームバーを保ちます。存在するのはただ 1 つの状況のためです。静止時にビューポート矩形が有益な情報を語らず、それでもユーザーにズームのコントロールを差し出す義務があるホストのためです。ビューアーは以前はフィットのズームでこれを選んでいましたが、2026-12-30 以降は代わりにカード全体を常駐させ `collapsible` のままにするので、この形態はホストの明示的な選択です。

```hikari tsx
import { HkMinimap } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "24px", width: "520px" }}>
    <HkMinimap
      imageSrc="https://example.com/floor-plan.png"
      imageBounds={{ x: 0, y: 0, w: 1920, h: 1080 }}
      zoom={1.5}
      panX={-200}
      panY={-120}
      viewportWidth={520}
      viewportHeight={360}
      contentBounds={{ x: 0, y: 0, w: 1920, h: 1080 }}
      zoomPercent={150}
      minZoomPercent={30}
      maxZoomPercent={800}
      showReset
    />
    <HkMinimap toolbarOnly zoomPercent={100} minZoomPercent={30} maxZoomPercent={800} showReset />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:520px",
        Minimap {
            image_src: Some("https://example.com/floor-plan.png".to_string()),
            image_bounds: Some(MinimapRect { x: 0.0, y: 0.0, w: 1920.0, h: 1080.0 }),
            zoom: 1.5,
            pan_x: -200.0,
            pan_y: -120.0,
            viewport_width: 520.0,
            viewport_height: 360.0,
            content_bounds: MinimapRect { x: 0.0, y: 0.0, w: 1920.0, h: 1080.0 },
            zoom_percent: 150.0,
            min_zoom_percent: 30.0,
            max_zoom_percent: 800.0,
            show_reset: true,
        }
        Minimap {
            toolbar_only: true,
            zoom_percent: 100.0,
            min_zoom_percent: 30.0,
            max_zoom_percent: 800.0,
            show_reset: true,
        }
    }
}
```

上のガバナンスは 30%〜800% のカメラで、`MAX_ZOOM` が 8 でフィットの倍率が小さいビューアーが必要とするものです。デフォルトの範囲は 5% 刻みの 50%〜200% のカメラで、より広いネイティブ範囲を持つホストは 3 つとも上書きします。

## ズームバーとそのスライダー

バーは三つの席に分かれます。インライン先頭にリセットのボタン（プロップが許すとき）、中央にパーセントのラベルを挟んで ± のズーム対が一つのまとまりとして、インライン末尾に折りたたみのボタン（プロップが許すとき）が並びます。`zoomStepPercent` はボタンの刻みで、`[minZoomPercent, maxZoomPercent]` にクランプされます。ボタンは範囲の端で `canZoomIn` / `canZoomOut` を通じて自身を無効にします。ホストはカメラの下限が動的なときにこれを計算します。

ラベルはボタンで、バーから上向きにスライダーのポップを開きます。`zoomTo` は `source` を運びます。± のボタンには `"step"`（消費者が方向付きで適用できる**相対的な** 1 段の要求）、ポップには `"slider"`（消費者がその値に到達し、決して越えてはいけない**絶対的な**ターゲット）です。スライダー自体は min/max だけで制限されます。ボタンをゲートする端点は意図的にスライダーをゲートしないので、動的な下限を持つホストは自身の `zoomTo` ハンドラーの中でクランプします。

```hikari tsx
import { HkMinimap } from "@celestia-island/hikari";
import { ref } from "vue";

const zoom = ref(100);
const log = ref("—");

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "320px" }}>
    <HkMinimap
      toolbarOnly
      zoomPercent={zoom.value}
      zoomStepPercent={10}
      minZoomPercent={50}
      maxZoomPercent={200}
      showReset
      onZoomTo={(percent: number, source?: "slider" | "step") => {
        zoom.value = percent;
        log.value = `${source ?? "slider"} → ${percent}%`;
      }}
      onReset={() => { zoom.value = 100; log.value = "reset"; }}
    />
    <p style={{ margin: 0, fontSize: "13px" }}>{log.value}</p>
  </div>
);
```

```hikari rust
rsx! {
    Minimap {
        toolbar_only: true,
        zoom_percent: 110.0,
        zoom_step_percent: 10.0,
        min_zoom_percent: 50.0,
        max_zoom_percent: 200.0,
        show_reset: true,
        on_zoom_to: Some(event_handler(move |request: MinimapZoomRequest| {
            let _ = (request.percent, request.source);
        })),
        on_reset: Some(event_handler(move |_event: MouseEvent| {})),
        on_collapsed_change: Some(event_handler(move |_collapsed: bool| {})),
    }
}
```

`[D]` Vue は `zoomTo(percent, source)` を emit し、ミラーは 2 つを 1 つの `MinimapZoomRequest { percent, source }`（`MinimapZoomSource::{Step, Slider}`）にまとめます。スライダーのポップは Rust では**制御**されます（`slider_open` + `on_slider_open_change`）。クレートにはドキュメントレベルのリスナーの継ぎ目がないからです。Vue はポップが開いている間 `document` にキャプチャフェーズの `pointerdown` / `keydown` リスナーを設置し、ラベルがそれをトグルし、実際のマップのドラッグがそれを閉じます。ミラーはトグルとドラッグによる閉じを保ちますが、Escape と外側のクリックはホストに任せます。

折りたたみも Rust 側では制御されます。Vue の `collapsed` は非制御の形では `undefined` で（コンポーネントがフラグを所有します）、ミラーは `collapsed` をプロップとして受け取り、意図を `on_collapsed_change` で報告します。折りたたむと Vue と同様にポップも閉じます。

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:320px",
        Minimap {
            boxes: vec![MinimapBox {
                id: "layer".to_string(),
                bounds: MinimapRect { x: 0.0, y: 0.0, w: 400.0, h: 300.0 },
                color: "#4f7cff".to_string(),
            }],
            collapsible: true,
            slider_open: true,
            zoom_percent: 125.0,
            min_zoom_percent: 50.0,
            max_zoom_percent: 200.0,
        }
        Minimap { collapsible: true, collapsed: true }
    }
}
```

上の 2 つ目のマップは折りたたみ時のアフォーダンスです。カードがあった場所に小さな半透明のマップアイコンのボタンが置かれ、その押下は `on_collapsed_change` で `false` を報告するので、ホストは再び展開できます。

**スナップショットの制約。** Rust のフェンスは渡された状態のための静止した外装（マップ、バー、そして `slider_open` が設定されていればポップ）を描画し、ハンドラーは実行されません。そのためスナップショットは進行中のドラッグや、押下に応じてホストが開いたポップを表示することはありません。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `boxes` | `Array as PropType<MinimapBox[]>` | `() => []` | — |
| `hubPos` | <code>Object as PropType&lt;{ x: number; y: number } &#124; null&gt;</code> | `null` | — |
| `imageSrc` | `String` | `undefined` | — |
| `imageBounds` | <code>Object as PropType&lt;MinimapRect &#124; undefined&gt;</code> | `undefined` | — |
| `zoom` | `Number` | `1` | — |
| `panX` | `Number` | `0` | — |
| `panY` | `Number` | `0` | — |
| `viewportWidth` | `Number` | `800` | — |
| `viewportHeight` | `Number` | `600` | — |
| `contentBounds` | `Object as PropType<MinimapRect>` | `() => ({ x: 0, y: 0, w: 1200, h: 800 })` | — |
| `overpan` | `Number` | `0.5` | — |
| `zoomPercent` | `Number` | `100` | — |
| `canZoomIn` | `Boolean` | `true` | — |
| `canZoomOut` | `Boolean` | `true` | — |
| `zoomStepPercent` | `Number` | `5` | — |
| `minZoomPercent` | `Number` | `50` | — |
| `maxZoomPercent` | `Number` | `200` | — |
| `showReset` | `Boolean` | `false` | — |
| `toolbarOnly` | `Boolean` | `false` | — |
| `collapsible` | `Boolean` | `false` | — |
| `collapsed` | `Boolean` | `undefined` | — |
| `onZoomTo` | <code>Function as PropType&lt;(percent: number, source?: "slider" &#124; "step") =&gt; void&gt;</code> | `undefined` | — |
| `onReset` | `Function as PropType<() => void>` | `undefined` | — |
| `onPanDelta` | `Function as PropType<(dx: number, dy: number) => void>` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:collapsed` | `boolean` |
| `zoomTo` | <code>number, "slider" &#124; "step"</code> |
| `reset` | — |
| `panDelta` | `number, number` |

### Rust

**プロップ** — `Minimap`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `boxes` | `Vec<MinimapBox>` | `[]` | The content blocks to draw (Vue: `boxes`, default `[]`). |
| `hub_pos` | `Option<MinimapPoint>` | `None` | The hub marker (Vue: `hubPos`, default `null`). |
| `image_src` | `Option<String>` | `None` | Optional background image source (Vue: `imageSrc`); when set the map renders even with no boxes (image-navigator form). |
| `image_bounds` | `Option<MinimapRect>` | `None` | The background image's world rect (Vue: `imageBounds`, falling back to `MinimapProps::content_bounds` like `imageBounds ?? contentBounds`). |
| `zoom` | `f64` | `1.0` | The main surface's camera scale (`translate(panX, panY) scale(zoom)`). |
| `pan_x` | `f64` | `0.0` | The main surface's camera pan, inline axis. |
| `pan_y` | `f64` | `0.0` | The main surface's camera pan, block axis. |
| `viewport_width` | `f64` | `800.0` | The viewport's width in px (Vue measures it; the host passes it). |
| `viewport_height` | `f64` | `600.0` | The viewport's height in px. |
| `content_bounds` | `MinimapRect` | `MINIMAP_DEFAULT_CONTENT_BOUNDS (MinimapRect { x: 0.0, y: 0.0, w: 1200.0, h: 800.0, })` | The pannable content's world rect (Vue: `contentBounds`). |
| `overpan` | `f64` | `MINIMAP_DEFAULT_OVERPAN (MINIMAP_OVERPAN_CONTENT_RATIO)` | Overpan around the content on every side, as a fraction of the content's extent (Vue: `overpan`, default 0.5 — half the content again on each side, floored at 60% of the viewport's extent times the same fraction, i.e. 30% at the default). |
| `zoom_percent` | `f64` | `MINIMAP_DEFAULT_ZOOM_PERCENT (100.0)` | The zoom bar's current percent (Vue: `zoomPercent`). |
| `can_zoom_in` | `bool` | `true` | Extra zoom-in allowance (Vue: `canZoomIn`). |
| `can_zoom_out` | `bool` | `true` | Extra zoom-out allowance (Vue: `canZoomOut`). |
| `zoom_step_percent` | `f64` | `MINIMAP_ZOOM_STEP_PERCENT (5.0)` | The zoom bar's fixed step (Vue: `zoomStepPercent`). |
| `min_zoom_percent` | `f64` | `MINIMAP_MIN_ZOOM_PERCENT (50.0)` | The zoom bar's floor (Vue: `minZoomPercent`). |
| `max_zoom_percent` | `f64` | `MINIMAP_MAX_ZOOM_PERCENT (200.0)` | The zoom bar's ceiling (Vue: `maxZoomPercent`). |
| `show_reset` | `bool` | `false` | Render the reset button (Vue: `showReset`). |
| `toolbar_only` | `bool` | `false` | Render the zoom bar alone, with no overview map (Vue: `toolbarOnly`). |
| `collapsible` | `bool` | `false` | Render the minimize button (Vue: `collapsible`). |
| `collapsed` | `bool` | `false` | The collapsed state (Vue: `collapsed`; controlled here, see the header) — the card folds into the semi-transparent map-icon button. |
| `slider_open` | `bool` | `false` | Whether the slider pop is open (Vue's internal `sliderOpen`; controlled here, see the header). |
| `on_zoom_to` | `Option<EventHandler<MinimapZoomRequest>>` | `None` | Zoom request — a clamped percent plus the gesture source (Vue: `zoomTo`). |
| `on_reset` | `Option<EventHandler<MouseEvent>>` | `None` | Reset intent (Vue: `reset`). |
| `on_pan_delta` | `Option<EventHandler<(f64, f64)>>` | `None` | Pan request in world px (Vue: `panDelta`). |
| `on_collapsed_change` | `Option<EventHandler<bool>>` | `None` | Collapse intent (Vue: `update:collapsed`). |
| `on_slider_open_change` | `Option<EventHandler<bool>>` | `None` | Slider-pop open/close intent (Vue's local `sliderOpen` writes). |

<!-- api:end -->

## アクセシビリティ

- ズームバーはネイティブの `<button>` 要素の行で、それぞれローカライズ済みの `aria-label`（「Zoom out」「Zoom in」「Reset view」「Hide minimap」）で名付けられています。グリフは `aria-hidden` の装飾です。
- パーセントのラベルは `aria-haspopup="dialog"` と `aria-expanded` を持つボタンなので、スクリーンリーダーはそれが何かを開くこと、そしてその何かが開いているかどうかを知ります。ポップのスライダーはズームレベルを値とする通常のスライダーです。
- ステップのボタンは範囲の端で自身を無効にします。ネイティブの `disabled` なので、その状態の間は Tab 順から外れます。リセットのボタンは提供されないとき、無効ではなく存在しません。それは「リセットするものが何もない」正直な形です。
- マップ自体は装飾です。`svg` はロールもタイトルも代替テキストも持たず、中の図形には到達できません。カメラの本当の状態はラベルの中のパーセントで、スクリーンリーダーのユーザーが聞く唯一の数値です。
- 折りたたみ時のアフォーダンスは「Show minimap」と名付けられた単一のボタンで、表示内容はマップのグリフであり `aria-hidden` です。ラベルが名前のすべてで、グリフがテキストとして読まれることはありません。
- Rust のミラーではポインタ経路はどちらもマウス専用です。カードは `mousedown` / `mousemove` / `mouseup` をバインドするのでタッチではドラッグが発生せず、カードを離れるドラッグはポインタが戻るまで emit を止めます（カード自身の `mouseup` と `buttons == 0` のガードは引き続きそれを終わらせます）。ズームのボタンはどちらの側でもキーボードで到達できる経路で、パンはホストのサーフェス上にとどまります。

## 関連コンポーネント

- [ImageViewer](./image-viewer.md) — このマップがナビゲートするビューアーであり、両方が前提とするカメラモデルです。
