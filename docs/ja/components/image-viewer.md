---
title: イメージビューアー
icon: scan-eye
component:
  layer: layer3
  group: media-viewer
  order: 630
  vue: HkImageViewer
  rust: ImageViewer
---

# ImageViewer

- 概要とズームの外装は [Minimap](./minimap.md) で、画像が読み込まれるとすぐにキャンバスの下にマウントされ、ビューがフィットにある間は概要マップも表示され、ズームバーには非表示ボタンが付き、折りたたまれたカードは小さなマップボタンに縮まります。
- カメラモデル自体（フィット、ズームの下限、パンのクランプ、カーソル）は両側が共有する契約で、Rust のミラーはそれを純粋な関数としてエクスポートします。
- [HkImageLightbox](./image-lightbox.md) は全ウィンドウの場合にこのビューアーをホストし、[HkImagePreview](./image-preview.md) はそれを開くタイルです。

- ピクセルが重要で、コンテナが画像より小さいときに使います。スクリーンショット、スキャン、図、じっくり見る必要のある写真などです。
- 単にレイアウトに属する画像には `<img>` が適切な要素です。ビューアーはズームとパンで存在価値を稼ぎます。
- ビューアーの起動には船体のコストがかかります。計測、ジェスチャー、ミニマップです。サムネイルのグリッドがセルごとに 1 つマウントすべきではありません。

## インポート

```tsx
import { HkImageViewer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ImageViewer, image_viewer_fit_scale, image_viewer_center_pan
use hikari_components::prelude::*; // ImageViewerProps, rsx!, VNode
```

Vue では `src` が必須で、`alt` のデフォルトは `""` です。Rust の形式はプレーンな関数 `ImageViewer(ImageViewerProps { … })` で、ほとんどのミラーとは違い状態を所有しないため、カメラ全体をプロップとして受け取ります。

## カメラ：フィット、ズーム、パン

`fit = min(1, cw / iw, ch / ih)`（拡大は決して行いません）は、静止時のズームとズームの下限の両方であり、`MAX_ZOOM`（8）が上限です。パンは、ビューポートより大きい描画済みの画像が隙間を露わにしないようクランプされます（`viewport - drawn` から `0` の間で動けます）。収まる画像は中央に置かれます。静止状態はその中央寄せのフィットで、初期のフィット/中央配置は決してアニメーションしません。transform の滑りは、読み込みによる各配置が確定するまで武装されないままです。

Vue 自身のジェスチャーは次のとおりです。ホイールはカーソルを中心にズームし、ダブルクリックはフィットと `min(MAX_ZOOM, fit * 3)` の間をジャンプし、ドラッグはパンし、2 本指のタッチピンチは中点を中心にズームします。いずれも同じ 3 つのカメラの数値を書き込みます。

```hikari tsx
import { HkImageViewer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "520px" };

export default () => (
  <div style={column}>
    <div style={{ width: "520px", height: "320px" }}>
      <HkImageViewer src="https://example.com/screenshot.png" alt="Build dashboard" />
    </div>
    <div style={{ width: "260px", height: "160px" }}>
      <HkImageViewer src="https://example.com/scan.png" alt="Scanned page" />
    </div>
  </div>
);
```

```hikari rust
let fit = image_viewer_fit_scale(1600.0, 900.0, 520.0, 320.0, 0);
rsx! {
    div { style: "display:grid;gap:24px;width:520px",
        ImageViewer {
            src: "https://example.com/screenshot.png".to_string(),
            alt: "Build dashboard".to_string(),
            content_width: 1600.0,
            content_height: 900.0,
            viewport_width: 520.0,
            viewport_height: 320.0,
            loading: false,
            style: "width:520px;height:320px".to_string(),
        }
        ImageViewer {
            src: "https://example.com/scan.png".to_string(),
            alt: "Scanned page".to_string(),
            content_width: 1600.0,
            content_height: 900.0,
            viewport_width: 260.0,
            viewport_height: 160.0,
            loading: false,
            style: "width:260px;height:160px".to_string(),
        }
    }
}
```

`[D]` ミラーがカメラをプロップとして受け取るのは、状態を所有しないからです。`scale` は `Option<f64>` で、`None`（デフォルト）は「Vue の静止カメラ」、すなわちフィットの倍率を意味し、`Some(zoom)` は明示的な要求で、レンダリング時に `[fit, 8]` へクランプされます。`loading` は Vue の `loaded` の**反転**です。Rust のプロップは最初のレンダーについて嘘をつかずにデフォルトを `true` にできないからです。`loading: true`（デフォルト）が Vue の初期状態です。ビューポートと内容のボックスもプロップです。Vue は `clientWidth` と `naturalWidth` を測りますが、そのホストのコンポーネントにはそれができません。どちらか一方がゼロなら「不明」を意味し、`fit = 1` とクランプなしのパンにフォールバックします。

## 読み込み、カーソル、回転

`<img>` はすぐにマウントされ、自身の `load` が発火するまで `.is-loading` を持ちます。その間はスピナーが上に載ります。画像領域のインラインカーソルは手でスタイル指定されるのではなく導出されます。フィットでは `zoom-in`、ズーム後は `grab`、ドラッグ中は `grabbing` です。`alt` のテキストはそのまま転送されるので、ギャラリーの上のビューアーは各フレームにそれぞれの説明を与えます。

```hikari tsx
import { HkImageViewer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "400px", height: "300px" };

export default () => (
  <div style={frame}>
    <HkImageViewer src="https://example.com/diagram.svg" alt="Deployment topology" />
  </div>
);
```

```hikari rust
let fit = image_viewer_fit_scale(2400.0, 1200.0, 400.0, 300.0, 0);
let zoomed = image_viewer_clamp_scale(fit * 2.0, fit);
let (pan_x, pan_y) = image_viewer_clamp_pan(
    2400.0 * zoomed,
    1200.0 * zoomed,
    400.0,
    300.0,
    0.0,
    0.0,
);
rsx! {
    ImageViewer {
        src: "https://example.com/diagram.svg".to_string(),
        alt: "Deployment topology".to_string(),
        content_width: 2400.0,
        content_height: 1200.0,
        viewport_width: 400.0,
        viewport_height: 300.0,
        scale: Some(zoomed),
        offset_x: pan_x,
        offset_y: pan_y,
        loading: false,
        style: "width:400px;height:300px".to_string(),
    }
}
```

Rust の組は `setZoom` + `clampPan` がするのと同じ方法でカメラを計算するので、フレームは恣意的なオフセットではなく、クランプされた角を基準にした 2× のビューを表示します。`rotation_turns` は Rust 側の拡張です。`0`（デフォルト）は Vue の transform 文字列をバイト単位でそのまま生成し、ゼロでない 90° の回転は描画された画像**と**フィット/パンのボックスを一緒に回転させます。EXIF タグ付きの写真や向きの切り替えが必要とするのはこれです。Vue に回転のプロップはありません。

## ホストのコントロールとミニマップ

Vue ではビューアーは画像が読み込まれるとすぐにキャンバスの下に [Minimap](./minimap.md) を描画し、カメラと内容の境界を渡します。カードはセッション全体を通じて完全な姿のまま——フィットでも概要マップが表示され、破線のビューポート矩形は単にサムネイル全体を覆うだけです（ユーザー指示 2026-12-30、以前のフィット時ツールバーのみの形態に代わるもの——ユーザーはナビゲーターの常駐を望み、既定で折りたたまれることは望まなかった）——そして `collapsible` であり、ズームバーのインライン末尾の席がそれを隠し、折りたたまれた状態はそれを戻す小さなマップボタンです。ビューアーはミニマップに `overpan={0}` を渡します。画像ナビゲーターが画像の外側の空間を必要とすることは決してありません——パンは画像に拘束されているので、ビューポート矩形がその外へ出ることもありません——そして、かつてのコンテンツ半分分のオーバーパンがなければ、サムネイルは 200×110 のカードの 4 分の 1 ではなくカード全体を埋めます。

Rust のミラーはミニマップ自体を組み立てません。その配線は Vue のものであり、状態を持たないコンポーネントでは取れないライブの計測でコンテナを読むからです。代わりに `controls` スロットを公開します。ホストは好きなナビゲーターを同じ場所にマウントします。ホストが必要とするカメラの計算はエクスポートされます（`image_viewer_wheel_scale`、`image_viewer_anchor_pan`、`image_viewer_double_click_target`、`image_viewer_transform`）。これでホストはジェスチャーを実装し、数値を戻すことができます。

```hikari tsx
import { HkImageViewer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px", height: "360px" };

export default () => (
  <div style={frame}>
    <HkImageViewer src="https://example.com/blueprint.png" alt="Floor plan" />
  </div>
);
```

```hikari rust
rsx! {
    ImageViewer {
        src: "https://example.com/blueprint.png".to_string(),
        alt: "Floor plan".to_string(),
        content_width: 1920.0,
        content_height: 1080.0,
        viewport_width: 520.0,
        viewport_height: 360.0,
        loading: false,
        style: "width:520px;height:360px".to_string(),
        controls: Some(rsx! {
            Minimap {
                zoom_percent: 100.0,
                toolbar_only: true,
                show_reset: true,
            }
        }),
    }
}
```

Rust の組は **[Minimap](./minimap.md)** のミラーを `controls` スロットにマウントします。Rust の双子を持つ唯一のナビゲーターで、Vue の構成を再現するためにホストがするのと同じことです。`[D]` ポインタの扱いは 1 か所で異なり、そこは知っておく価値があります。ミラーは実際の `pointerdown` / `pointermove` / `pointerup` / `pointercancel` の連鎖をバインドし、型付きイベントを転送しますが、キャンバスの**外**でのリリースにはそこに `pointerup` がありません（コンポーネント側のキャプチャがないため）。そのため `buttons == 0` を報告する最初の `pointermove` から復帰しますが、それはホストが `dragging: true` を保っている間に限られます。この契約がその復帰を可能にします。

**スナップショットの制約。** Rust のフェンスは渡された静止カメラを描画します。`<img>` は transform とカーソルとともに存在し、`loading: false` になればスピナーはなく、スナップショットの中でジェスチャーのハンドラーは決して実行されません。

## オーバーレイ：画像空間に描画する

`overlay` スロットは、ホストが**画像自身のピクセル座標で**描画する場所です——選択ハンドル、ストローク、マーカー——カメラを再実装する必要はありません。ラッパーは `<img>` と**まったく同じ**変換に乗り（1 つの計算済み文字列：同じパン、同じズーム、同じ武装済みグライド）、スロットが描くものはすべて、注釈対象のピクセルをあらゆるジェスチャーで追跡します。スロットは `{ width, height, zoom }` を受け取ります：自然サイズが座標系、`zoom` はカメラ倍率—— chrome は `1 / zoom` で寸法を決めれば、ハンドルとストロークは画面上で一定に保たれます。

```hikari tsx
import { HkImageViewer, type HkImageViewerOverlaySlotProps } from "@celestia-island/hikari";

// A frame drawn around a region of interest, in image pixels.
export default () => (
  <HkImageViewer src="https://example.com/scan.png" alt="Scanned page">
    {{ overlay: ({ width, height }: HkImageViewerOverlaySlotProps) => (
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%" style="display: block">
        <rect x={120} y={80} width={300} height={200} fill="none" stroke="#e11d48" stroke-width={4} />
      </svg>
    ) }}
  </HkImageViewer>
);
```

ポインタ契約：ラッパーは**ポインタに対して透過**です。未描画領域上のポインタは画像に届き、これまでどおりパンします。スロットの内容は `pointer-events: auto` でオプトインし、オプトインした内容に降りたポインタは**ビューアをパンさせず、ビューアに捕獲もされません**（内容が領域を返す場合は除きます——下記を参照）——そのジェスチャーはコンシューマーのものです——ホイールズーム、ダブルクリックズーム、二本指ピンチはどこからでも引き続き使えます（描画中のコンシューマーは 2 番目の `pointerdown` を見て自身のストロークを取り消せます）。オーバーレイは画像の読み込みが済んでから初めてマウントされ（寸法のない座標系は存在しない）、`src` が変わると新しい画像が解決されるまで外れます。

 ラッパーはオプトインされたポインタを**キャプチャフェーズ**で追跡するため、コンシューマーは自分のコンテンツで伝播を止められます——飲み込まれた `pointerup` がゴーストフィンガーを残すことはありません——また、コンシューマー自身が取得して解放したキャプチャはそれ自身のものです：ビューアは自分がキャプチャしていないポインタを retire することは決してありません。スロットはカメラがレンダリングされるたびに呼び出し直されます（パン / ズームの各フレームで新しい props が渡ります）。描画状態はスロットのクロージャではなく子コンポーネントかスロットの外に置いてください。また、ストロークを取り消すコンシューマーが待つ 2 番目の `pointerdown` はビューアのコンテナ以上からは見え、指がコンシューマー自身の要素に降りたときはその要素からも見えます。イベントパス上にない要素（指が当たらなかったスロット内容）からは見えません。

オプトインした内容は領域を**ビューアーに返す**こともできます。`data-hk-viewer-pan` を持つ要素（またはラッパーまでの祖先）です。そこに降りたポインタは、画像に降りたのとまったく同じようにパンし、キャプチャされます——手がそれをつかむのです——一方でコンシューマーにはバブリングする押下は引き続き届きます（それに合わせて選択を解除できます）。ラッパーは画像自身のカーソルを身に着けている（フィットでは `zoom-in`、ズーム時は `grab`、パン中は `grabbing`）ので、カーソルを継承させるスロット内容は同じ表面として読めます。[ImageAnnotator](./image-annotator.md) の `select` ツールは、この方法で自分の空き領域を印します。

`[D]` オーバーレイは Vue のみです：Rust ミラーにはまだ対応するスロットがなく、ミラーの `controls` 面はミニマップの席であって描画レイヤーではありません。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `alt` | `String` | `""` | — |

### Rust

**プロップ** — `ImageViewer`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `src` | `String` | `""` | Image URL (Vue: `src`, required there; Rust props must be `Default`-constructible, so an empty string is the "unset" value). |
| `alt` | `String` | `""` | Alternate text (Vue default `""`). |
| `scale` | `Option<f64>` | `None` | Camera zoom (Vue's `zoom`). |
| `offset_x` | `f64` | `0.0` | Camera pan X in container px (Vue's `panX`), clamped at render time. |
| `offset_y` | `f64` | `0.0` | Camera pan Y in container px (Vue's `panY`), clamped at render time. |
| `rotation_turns` | `u8` | `0` | Quarter turns of host-side rotation (&#91;D&#93; extension; `0` = Vue). |
| `loading` | `bool` | `true` | Vue's `!loaded`: render the spinner, fade the image in and report "not zoomed" while the load is pending. |
| `animatable` | `bool` | `false` | Vue's `.is-animatable`: arm the transform glide (see the header &#91;D&#93;). |
| `dragging` | `bool` | `false` | Vue's `dragging` flag. |
| `content_width` | `f64` | `0.0` | Natural image width in px (Vue: `naturalWidth`). |
| `content_height` | `f64` | `0.0` | Natural image height in px (Vue: `naturalHeight`). |
| `viewport_width` | `f64` | `0.0` | Container width in px (Vue: `clientWidth`). |
| `viewport_height` | `f64` | `0.0` | Container height in px (Vue: `clientHeight`). |
| `class` | `String` | `""` | Host class appended after `hk-image-viewer`. |
| `style` | `String` | `""` | Host style attribute (Vue attribute fallthrough; omitted when empty). |
| `controls` | `Option<Element>` | `None` | Host control surface (&#91;D&#93; stand-in for Vue's `HkMinimap`), rendered inside the canvas once the load has settled. |
| `on_load` | `Option<EventHandler<()>>` | `None` | The image finished loading (Vue's `load` handler) — the host flips `loading` from here. |
| `on_error` | `Option<EventHandler<()>>` | `None` | The image failed (Vue surfaces no error UI; see the header). |
| `on_wheel` | `Option<EventHandler<WheelEvent>>` | `None` | Wheel pass-through (Vue: `passive:false` + `preventDefault` + zoom). |
| `on_pointer_down` | `Option<EventHandler<PointerEvent>>` | `None` | Pointerdown pass-through (Vue: registers the pointer + captures it). |
| `on_pointer_move` | `Option<EventHandler<PointerEvent>>` | `None` | Pointermove pass-through (Vue: panned / pinch frames). |
| `on_pointer_up` | `Option<EventHandler<PointerEvent>>` | `None` | Pointerup pass-through (Vue: retires the pointer). |
| `on_pointer_cancel` | `Option<EventHandler<PointerEvent>>` | `None` | Pointercancel pass-through (Vue: retires the pointer). |
| `on_lost_pointer_capture` | `Option<EventHandler<PointerEvent>>` | `None` | Capture-loss pass-through. |
| `on_double_click` | `Option<EventHandler<MouseEvent>>` | `None` | Double-click pass-through (Vue: `setZoom` to `image_viewer_double_click_target`, anchored at the pointer). |

<!-- api:end -->

## アクセシビリティ

- `<img>` は `alt` をそのまま運ぶので、ビューアーのアクセシブルな内容はホストが書いた説明そのものです。空の `alt` はそれを装飾にします。画像を他の場所ですでに名付けているライトボックスの中では正しい判断です。
- キャンバスはフォーカス可能ではなく、ジェスチャーはポインタ駆動です。キーボードユーザーはパンもズームもできません。キーボードで到達できるズームの経路はミニマップのボタン（[Minimap](./minimap.md)）です。キーボードによるパンが必要なホストは自前のコントロールを追加しなければなりません。
- 読み込みのスピナーにはテキストラベルがありません。まだピクセルのない画像が通知されるのは正直な状態であり、エラーもまた別個のサーフェスとして描画されません。`error` ハンドラーが失敗を報告し、何を表示するかはホストが決めます。
- 導出されたカーソルは視覚的な手がかりにすぎません。何かのアクセシブル名になることは決してないので、ジェスチャーについてスクリーンリーダーが読むものが変わることはありません。
- ズームは視覚とミニマップのパーセント表示で表現されます。キャンバス自体に `aria-valuenow` はないので、スクリーンリーダーのユーザーはズームレベルを画像からではなくナビゲーターのラベルから知ります。

## 関連コンポーネント

- [Minimap](./minimap.md) — このビューアーがキャンバスの下にマウントする概要とズームの外装で、Rust のホストが自分でスロットに入れられる唯一のナビゲーターです。
