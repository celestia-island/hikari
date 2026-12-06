---
title: カルーセル（旧）
icon: gallery-horizontal
component:
  layer: layer3
  group: canvas-visualization
  order: 250
  rust: Carousel
---

# カルーセル（旧）

`Carousel` は Rust クレートの画像や内容のスライダーです。渡した子を横にスクロールするトラック、一対の矢印ボタン、インジケーターのドットか線、そして任意の自動再生タイマーと一時停止の切り替えからなります。クレートで唯一のスライドショーのコンポーネントです。

このページは **旧来の移行用サーフェス** を扱います。`Carousel` はコンポーネントページができる前に Rust クレートへ定着したもので、**Vue の双子はありません**。`packages/vue/src` は `HkCarousel` を出荷しておらず、Vue のバレルからエクスポートされることもありません。Rust ホストが使い続けられるように、また置き換えが移行元として明示的な契約を持てるように、ここで文書化しています。その形は凍結されたものとして扱い、新しいスライドショーの標準パターンとは見なさないでください。

- スライドのモデルは「トラックの子、1 つが 1 スライド」です。`total` はフラグメントの子の数であり、要素でない子（テキストノード、入れ子のフラグメント）は数を壊します。そのためデータ駆動のギャラリーの土台としては不適切です。画像の配列を持つホストは、ストリップ自体を描画するほうがよいでしょう。
- 遅い読み込みや壊れた読み込みを生き延びる必要のある静止画像 1 枚は [ImagePreview](./image-preview.md)、ページの上に全画面で開く静止画像は [ImageLightbox](./image-lightbox.md) です。レーンに並ぶカードのストリップは [Kanban](./kanban.md) です。
- 同じ旧来のメディアファミリーのオーディオとビデオの半分は [AudioPlayer (legacy)](./audio-player.md) と [VideoPlayer (legacy)](./video-player.md) です。

## インポート

```rust
use hikari_components::*;          // Carousel, CarouselIndicatorPosition, CarouselIndicatorType
use hikari_components::prelude::*; // CarouselProps, rsx!, VNode
```

`Carousel` は通常の関数 `Carousel(CarouselProps { … })` で、`rsx!` の中では要素形式 `Carousel { … }` になります。子がスライド（デフォルトスロット）なので、渡す子の数がそのままスライドの数です。

## スライドとトラック

ルートは `div.hk-carousel`（relative、`overflow: hidden`、小さな角丸、コンテナの背景）で、その中の `div.hk-carousel-track` は flex の行で、インラインスタイルは `-100% × currentIndex` の `translateX` です。したがってトラックの各子は、**子自身がトラックを満たせば** スライド 1 つ分の幅です。コンポーネントはスライドに幅を設定しないので、素朴な `<div>` のリストがカードの行ではなく全面幅のブロックの積み重ねになるのはこの罠です。各子に明示的な幅か `flex: 0 0 100%` を与えてください。

```hikari rust
rsx! {
    div { style: "max-width:360px",
        Carousel {
            autoplay: 0,
            show_pause: false,
            div { style: "height:140px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Slide one" }
            div { style: "height:140px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Slide two" }
            div { style: "height:140px;background:#0d1117;color:#c9d1d9;display:grid;place-items:center", "Slide three" }
        }
    }
}
```

`autoplay: 0` のときタイマーは決して仕掛からないので、一時停止ボタンも描画されません（`show_pause && autoplay > 0 && total > 1`）。

## 矢印、インジケーター、一時停止の切り替え

`show_arrows`（既定 `true`）は絶対配置の丸いボタン 2 つ、`‹` と `›` を描画します。直径 40px、両側から 16px 内側に入り、垂直方向は中央です。スライドが 1 つ以下のときはどちらも `disabled` です。`indicator_type` は `Dots`（下から 16px に中央寄せした 8px のドットの列）、`Line`（幅いっぱいの 4px の帯）、`Hidden` を選びます。`indicator_position` は `Bottom` / `Top` / `Left` / `Right` を指名しますが、シートに実際に届くのは bottom と top だけです。left と right はインジケーターを非表示に潰します。インジケーターのクラスはドットの列か下の線であり、位置の切り替えに垂直方向のケースの CSS がないからです。

ドットは本物の button 要素で、`aria-label="Slide {n}"` を帯び、スライドが 1 つ以下のときは `disabled`、アクティブなものが `hk-carousel-dot-active` を得ます。各ドットの押下はインデックスを直接書き込みます。

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;max-width:360px",
        Carousel {
            autoplay: 0,
            show_pause: false,
            indicator_type: CarouselIndicatorType::Dots,
            div { style: "height:120px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Dots" }
            div { style: "height:120px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Second" }
        }
        Carousel {
            autoplay: 0,
            show_pause: false,
            show_arrows: false,
            indicator_type: CarouselIndicatorType::Line,
            div { style: "height:120px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Line, no arrows" }
            div { style: "height:120px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Second" }
        }
    }
}
```

## 自動再生、`infinite`、`initial_paused`

`autoplay` は **ミリ秒の間隔** です（既定 `5000`、`0` で無効）。タイマーは `use_effect` を通して再設定されるワンショットの `set_timeout` で、各ティックは `autoplay` ミリ秒後に発火し、効果は間隔、一時停止のフラグ、スライドの数のどれかが変わったときだけ再実行されます。**インデックスが変わっても再実行されない** ので、タイマーは一度だけ仕掛けられ、それが進めるスライドはその時点でのインデックスです。

`infinite` は終端で何が起きるかを決めます。`infinite` なら次のインデックスが折り返し、なければ最後のスライドで止まります。ただしタイマーは再設定を続けるので、自動再生で infinite でないカルーセルは、終端に達してからも永久に時計を占め続けます。ループしないギャラリーには `autoplay: 0` を設定してください。

`initial_paused` は一時停止のフラグを初期化します。一時停止ボタン（`show_pause && autoplay > 0 && total > 1` のときだけ表示）はそれを切り替え、再生と一時停止のグリフを `aria-label` の「Play」/「Pause」とともに入れ替えます。

```hikari rust
rsx! {
    div { style: "max-width:360px",
        Carousel {
            autoplay: 4000,
            infinite: true,
            initial_paused: true,
            indicator_type: CarouselIndicatorType::Line,
            div { style: "height:130px;background:#1d232c;color:#c9d1d9;display:grid;place-items:center", "Paused at start" }
            div { style: "height:130px;background:#161b22;color:#c9d1d9;display:grid;place-items:center", "Second" }
        }
    }
}
```

スナップショットは一時停止の状態を示します。一時停止ボタンは再生のグリフと「Play」のラベルを帯びます。スナップショットはタイマーを決して実行しないので、間隔が何であれ止まっているスライドは最初のものです。

## ソースの注記 — 移行が引き継いではいけないもの

- **スライドに幅がありません。** トラックはあなたの子からなる flex の行で、コンポーネントはどれにもスライドの幅を割り当てません。トラックを満たさない子は `translateX` の計算とずれてしまいます。ギャラリーを包むのではなく自分で組むべき最大の理由がこれです。
- **`indicator_position` は一部が効きません。** `Top` と `Bottom` はどちらも同じドットの列のクラス一覧に写像され、`Left` / `Right` はインジケーターを `hk-carousel-indicators-hidden` に潰します。シートに垂直方向のインジケーターの規則がないからです。
- **`show_slider` 風の追加はここにはありません** が、相当する欠落はあります。カルーセルに `class` や `style` のプロップがないので、ホストは祖先セレクターなしにルートのサイズやテーマを変えられません。
- **タイマーは終端に関係なく再設定されます。** `infinite` がないと、インデックスは最後のスライドで進むのを止めますが、タイムアウトは予約され続けます。

<!-- api:start -->
## API

### Rust

**プロップ** — `Carousel`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `children` | `Element` | `(empty)` | — |
| `autoplay` | `u64` | `5000` | — |
| `show_arrows` | `bool` | `true` | — |
| `indicator_position` | `CarouselIndicatorPosition` | `CarouselIndicatorPosition::Bottom` | — |
| `indicator_type` | `CarouselIndicatorType` | `CarouselIndicatorType::Dots` | — |
| `show_pause` | `bool` | `true` | — |
| `infinite` | `bool` | `false` | — |
| `initial_paused` | `bool` | `false` | — |

<!-- api:end -->

## アクセシビリティ

- 矢印はグリフ（`‹` / `›`）だけを運び、`aria-label` がありません。そのためスクリーンリーダーはそれらを「button」と 2 回読み上げます。ドットには名前（「Slide 1」「Slide 2」）があるので、ドットの列がより使いやすいコントロールになります。
- `role="region"` も `aria-roledescription="carousel"` もライブ領域もありません。スライドを変えても何も読み上げられず、ストリップを見ていなかったユーザーは動いたことを知りません。
- 自動再生はモーションと内容の変化の源で、モーション低減の設定を尊重せず、ホバーやフォーカスで自動的に止まることもありません。`initial_paused: true`（または `autoplay: 0`）を渡すのが、ホストが自前の一時停止を配線するまでの唯一安全な既定です。
- 各スライドはあなたが描画したものです。画像なら本物の alt テキストを付けてください。カルーセルは何も加えません。
- スライドの内容は画面に出ているかどうかにかかわらず DOM にあります（トラックは平行移動しているのであって、フィルタリングしていません）。そのためスクリーンリーダーはすべてのスライドを読み、タブ順もそのすべてを歩きます。

## 関連コンポーネント

- [ImagePreview](./image-preview.md) — 読み込み、エラー、再試行の状態を持つ単一画像のタイル。ストリップではなく 1 枚の絵向けです。
