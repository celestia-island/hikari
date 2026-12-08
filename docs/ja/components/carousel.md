---
title: カルーセル
icon: gallery-horizontal
component:
  layer: layer3
  group: canvas-visualization
  order: 250
  vue: HkCarousel
  rust: Carousel
---

# Carousel

`HkCarousel`（Vue）と `Carousel`（Rust）は crate の境界をまたぐ同じコンポーネントです。画像/コンテンツのスライダー——渡した子を載せて水平に並進するトラックと、丸い矢印ボタンのペア、ドットかラインのインジケーター、一時停止スイッチ付きの自動再生タイマーです。クレートで唯一のスライドショー部品であり、旧式とのパリティを保つミラーです。Rust のページと Vue のページが同じ帯を描けるようにするために存在し、新しいサーフェスがこれを選ぶべきだからではありません。

- スライドのモデルは「トラックの子、1 子 1 スライド」です。枚数は渡した子の数そのままで、コンポーネントはスライドに幅をまったく設定しません——トラックを満たさない子は `translateX` の計算を壊します。だからデータ駆動のギャラリーの土台には向きません。画像の配列を持つホストは帯を自前で描くほうが賢明です。
- 読み込みが遅い・壊れても耐える 1 枚の静止画は [ImagePreview](./image-preview.md)、ページの上に全画面で開く 1 枚は [ImageLightbox](./image-lightbox.md)、レーンに並ぶカードの帯は [Kanban](./kanban.md) です。
- 同じ旧メディア一族のオーディオとビデオの半分は [AudioPlayer (legacy)](./audio-player.md) と [VideoPlayer (legacy)](./video-player.md) です。

## インポート

```tsx
import { HkCarousel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Carousel, CarouselIndicatorPosition, CarouselIndicatorType
use hikari_components::prelude::*; // CarouselProps, rsx!, VNode
```

両半分とも同じ 8 フィールドの面を受け取ります。Rust の形は `Carousel(CarouselProps { … })` で——`rsx!` 内では要素形の `Carousel { … }`——子がスライドです。既定スロットなので、渡した子の数*が*枚数です。Vue の形は同じフィールドを `autoplay`、`showArrows`、`indicatorPosition`、`indicatorType`、`showPause`、`infinite`、`initialPaused` と綴り、スライドは既定スロットに入れます。

**[D]** ひとつの意図的なミラーの逸脱：Rust の半分は `VNode::Fragment` の子を数えるので、フラグメントでない 1 つの子（裸の要素やテキストノード）は 0 枚と数えられます。Vue の半分は既定スロットの子を数えます——ノードの種別を問わず、どの子も 1 スライドです。両半分に要素のリストを渡せば一致します。

## スライドとトラック

根は `div.hk-carousel`（relative、`overflow: hidden`、小さな角丸、コンテナの背景）で、その内の `div.hk-carousel-track` は flex の行で、インラインスタイルは `-100% × currentIndex` の `translateX` です。したがってトラックのどの子も、**その子自身がトラックを満たすなら** 1 スライド幅です。コンポーネントはスライドに幅を設定しないので、素朴な `<div>` の並びがカードの列ではなく全幅の塊になる罠はここにあります。各子に明示的な幅か `flex: 0 0 100%` を与えてください。

```hikari tsx
import { HkCarousel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "360px" };
const slide: CSSProperties = {
  flex: "0 0 100%",
  height: "140px",
  display: "grid",
  placeItems: "center",
  color: "#c9d1d9",
};

export default () => (
  <div style={frame}>
    <HkCarousel autoplay={0} showPause={false}>
      <div style={{ ...slide, background: "#1d232c" }}>Slide one</div>
      <div style={{ ...slide, background: "#161b22" }}>Slide two</div>
      <div style={{ ...slide, background: "#0d1117" }}>Slide three</div>
    </HkCarousel>
  </div>
);
```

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

`autoplay: 0` にするとタイマーは永久に武装せず、一時停止ボタンも描画されません（`show_pause && autoplay > 0 && total > 1`）。

## 矢印、インジケーター、一時停止スイッチ

`show_arrows`（既定 `true`）は絶対配置の丸いボタン 2 つ、`‹` と `›`、40px 角、両側から 16px 内側・垂直中央に描きます。スライドが 1 枚以下のときは両方 `disabled` です。`indicator_type` は `Dots`（底から 16px 上の、中央揃えの 8px ボタンの列）、`Line`（4px の全幅バー——その中にドットの列が*まだ入ります*。帯のコンテナは 1 回しか作られず、両半分ともドットはその中へ広げられるからです）、`Hidden` を選びます。`indicator_position` は `Bottom` / `Top` / `Left` / `Right` を指名しますが、シートに実際に届くのは bottom と top だけです。left と right は帯を `hk-carousel-indicators-hidden` に折りたたみます。インジケーターのクラスはドットの列か底のラインで、位置のスイッチに縦配置の CSS がないからです。

ドットは `aria-label="Slide {n}"` を持つ本物の button 要素で、スライドが 1 枚以下なら `disabled`、アクティブなものは `hk-carousel-dot-active` を帯びます。各ドットの押下はインデックスを直接書きます。ローカリゼーションのsplitがひとつ：Vue の半分は帯のコピーをカタログから読み（`hikari::carousel.slideLabel`、`hikari::carousel.play`、`hikari::carousel.pause`）、名前はページの言語に従います。Rust の半分は英語のリテラルを書きます。矢印の字形は裸の `‹` / `›` テキストで、両半分ともアクセス可能な名前を持ちません。

```hikari tsx
import { HkCarousel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "360px" };
const slide: CSSProperties = {
  flex: "0 0 100%",
  height: "120px",
  display: "grid",
  placeItems: "center",
  color: "#c9d1d9",
};

export default () => (
  <div style={column}>
    <HkCarousel autoplay={0} showPause={false}>
      <div style={{ ...slide, background: "#1d232c" }}>Dots</div>
      <div style={{ ...slide, background: "#161b22" }}>Second</div>
    </HkCarousel>
    <HkCarousel autoplay={0} showPause={false} showArrows={false} indicatorType="line">
      <div style={{ ...slide, background: "#1d232c" }}>Line, no arrows</div>
      <div style={{ ...slide, background: "#161b22" }}>Second</div>
    </HkCarousel>
  </div>
);
```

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

`autoplay` は**ミリ秒の間隔**です（既定 `5000`、`0` はタイマーを、それとともに一時停止ボタンも無効にします）。タイマーは両半分とも**ワンショット**です。各武装は `autoplay` ミリ秒後に 1 度発火し、**1 枚**進めて、自分では二度と再武装しません——一時停止と解除の 1 循環がもう 1 度武装します。Rust 側では武装するエフェクトが自動追跡するのは一時停止フラグだけ（間隔と枚数はそちらでは捕獲されたコピー）です。Vue のミラーは 3 つすべてを監視するので、間隔や枚数が変わっても再武装します——両半分の間で文書化された差異です。一時停止は武装済みの発火を**キャンセルしません**。Rust のエフェクトにはクリーンアップがなく（タイムアウトのハンドルは棄てられる）、一時停止前に武装した発火はその後に着地してさらに 1 枚進み、それからカルーセルは静かになります。Vue のミラーはこの挙動を意図的に保ちます。そのほかの再武装点（新しい間隔、新しい枚数、解除）は先に残ったタイマーを棄てるので、飛行中の発火は常に高々 1 つです。

`infinite` は発火が終端で何をするかを決めます。`infinite` があれば次のインデックスは折り返し、なければ最後のスライドで止まります——それでも武装済みの発火は起きるので、再武装を繰り返しても無操作が積み重なるだけです。ループしないギャラリーは `autoplay: 0` にしてください。矢印ボタンは両半分とも `infinite` にかかわらず両端で折り返します。

`initial_paused` は一時停止フラグを播種します。一時停止ボタン（`show_pause && autoplay > 0 && total > 1` のときだけ現れます）はそれを切り替え、再生と一時停止の字形を交換し、`aria-label` に "Play" / "Pause"（Vue は上のカタログキー、Rust はリテラル）を持ちます。

```hikari tsx
import { HkCarousel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { maxWidth: "360px" };
const slide: CSSProperties = {
  flex: "0 0 100%",
  height: "130px",
  display: "grid",
  placeItems: "center",
  color: "#c9d1d9",
};

export default () => (
  <div style={frame}>
    <HkCarousel autoplay={4000} infinite initialPaused indicatorType="line">
      <div style={{ ...slide, background: "#1d232c" }}>Paused at start</div>
      <div style={{ ...slide, background: "#161b22" }}>Second</div>
    </HkCarousel>
  </div>
);
```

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

スナップショットが示すのは一時停止状態です。一時停止ボタンは再生の字形と "Play" のラベルを帯びます。スナップショットはタイマーを回さないので、間隔が何であれ、止まっているスライドは最初の 1 枚です。

## ソース注記：移行が引き継いではいけないもの

- **スライドに幅がない。** トラックは子の flex 行で、コンポーネントはどの子にもスライド幅を与えません。トラックを満たさない子は `translateX` の計算からずれます。ギャラリーを包むのではなく自作する最大の理由です。
- **`indicator_position` は部分的に不活性。** `Top` も `Bottom` も同じドット列のクラスリストへ写り、`Left` / `Right` は帯を `hk-carousel-indicators-hidden` へ折りたたみます。シートに縦インジケーターの規則がないからです。
- **武装 1 回につき 1 発。** 自動再生タイマーは武装ごとにちょうど 1 枚進み、一時停止の切り替えによってしか再武装しません——区間ループではありません——しかも一時停止は武装済みの発火をキャンセルしません。一時停止前に武装した発火は 1 枚遅れて着地します。連続した自動再生が欲しいページは本物のタイマーを所有し、インデックスを駆動します（このミラーの矢印とドットが書き込み経路です）。
- **カルーセルに `class` や `style` の prop がない**：ホストは祖先セレクターなしには根の寸法や主題を変えられません。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `autoplay` | `Number` | `5000` | — |
| `showArrows` | `Boolean` | `true` | — |
| `indicatorPosition` | `String as PropType<HkCarouselIndicatorPosition>` | `"bottom"` | — |
| `indicatorType` | `String as PropType<HkCarouselIndicatorType>` | `"dots"` | — |
| `showPause` | `Boolean` | `true` | — |
| `infinite` | `Boolean` | `false` | — |
| `initialPaused` | `Boolean` | `false` | — |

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

- 矢印は字形（`‹` / `›`）だけを帯び、`aria-label` を持ちません（両半分とも）。スクリーンリーダーは「ボタン」と 2 度読み上げます。ドットには名前（"Slide 1"、"Slide 2"——Vue ではローカライズ、Rust では英語リテラル）があり、それがドット列のほうが使いやすい理由です。
- `role="region"` も `aria-roledescription="carousel"` もライブリージョンもありません。スライドが変わっても何も告げず、帯を見ていなかったユーザーは動いたことを知りません。
- 自動再生は動きとコンテンツ変化の源で、reduced-motion の設定を尊重せず、ホバーやフォーカスでの自動一時停止もありません。ホストが自前の一時停止を配線するまで、`initial_paused: true`（または `autoplay: 0`）が唯一の安全な既定です——そして武装 1 回につき 1 発のタイマーでは、連続した動きにはそもそもホスト駆動のループが要ります。
- 各スライドはあなたが描いたものそのものです。画像なら本物の alt テキストを与えてください。カルーセルは何も足しません。
- スライドの内容は画面に見えていようとなかろうと DOM の中にあります（トラックは平行移動であってフィルタではありません）。スクリーンリーダーは全スライドを読み、タブ順はすべてを歩きます。

## 関連コンポーネント

- [ImagePreview](./image-preview.md) — 読み込み・エラー・再試行の状態を持つ 1 枚の静止画タイル。帯ではなく 1 枚に。
- [ImageLightbox](./image-lightbox.md) — ページの上に開く 1 枚の全画面ビューアー。
