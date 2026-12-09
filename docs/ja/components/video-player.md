---
title: ビデオプレーヤー
icon: video
component:
  layer: layer3
  group: media-viewer
  order: 170
  vue: HkVideoPlayer
  rust: VideoPlayer
---

# ビデオプレーヤー

Vue の `HkVideoPlayer` と Rust の `VideoPlayer` は、クレート境界の両側にある同じコンポーネントです。ネイティブの HTML5 video 要素を包む枠線と影のあるカードで、動画は黒い下地の上に全幅で置かれ、その下にブラウザー自身のコントロールが付きます。再生操作のうちライブラリのものは何もありません。プロップの表面は両半分で同じ 8 フィールド（`src`、`poster`、`autoplay`、`controls`、`loop_`、`muted`、`class`、`style`）です。

- ファイル自身のヘッダーもページと同じことを述べています。これはネイティブ要素を平坦かつ最小限に包むもので、カスタムのコントロールはホストかサードパーティのプレーヤーに属します。チャプターマーク付きのスクラバー、ピクチャーインピクチャーの切り替え、画質のラダーが必要なページでは、素の video 要素を囲むホストの作業です。
- 読み込みとエラーの状態を内蔵した静止画像は [ImagePreview](./image-preview.md)、ページの上に全画面で開く静止画像は [ImageLightbox](./image-lightbox.md) です。どちらもメディアを再生しません。
- 同じ旧来の対のオーディオ側は [オーディオプレーヤー](./audio-player.md) です。

## インポート

```tsx
import { HkVideoPlayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // VideoPlayer
use hikari_components::prelude::*; // VideoPlayerProps, rsx!, VNode
```

`VideoPlayer` は通常の関数 `VideoPlayer(VideoPlayerProps { … })` で、`rsx!` の中では要素形式 `VideoPlayer { … }` になります。`#[define_props]` はすべてのフィールドに既定値を与えます（`src` は空文字列。下の API 表のとおり）。要素形式ではどのフィールドも省略できますが、`src` がなければ再生する媒体がないため、ホストは必ず明示的に渡します。

Rust の形は通常の関数 `VideoPlayer(VideoPlayerProps { … })` で、`#[define_props]` によりすべてのフィールドに既定値があり（`src` は空文字列）、要素形式ではフィールドを省略できます。ホストは `src` を必ず明示的に渡します。Vue の形は同じフィールドを Vue のつづりで受けます。`poster` は両半分で素の文字列です（Rust のフィールドはオプションではなく `String` で、既定の空文字列でも属性は書かれ、ほとんどのブラウザーはそれを「ポスターなし」と読みます）。そして `loop_` は両半分で末尾アンダースコアを保ちます。`loop` は Rust のキーワードで、Vue が同じつづりを運ぶことで 2 つのプロップ名がひとつのままになります。

## 枠と動画

ルートは `div.hk-video-player` 1 つで、動画がその唯一の子です。シートはルートにコンテナの背景、1px の枠線、8px の角丸、`overflow: hidden`（動画の角が枠に合わせて切り取られるように）、そして柔らかなドロップシャドウを与えます。動画は `width: 100%`、`display: block` で `#000` の上に描画されるので、左右にレターボックスが入ったクリップは、中にフィルムストリップが入った 1 本の暗い帯として読まれます。アスペクト比のプロップはありません。要素はファイル自身の比率を取るので、同じ列に 16:9 と 4:3 のクリップを置くと高さが変わります。

```hikari tsx
import { HkVideoPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "480px" };

export default () => (
  <div style={frame}>
    <HkVideoPlayer
      src="https://example.com/video/product-tour.mp4"
      poster="https://example.com/video/product-tour.jpg"
    />
  </div>
);
```

```hikari rust
rsx! {
    VideoPlayer {
        src: "https://example.com/video/product-tour.mp4".to_string(),
        poster: "https://example.com/video/product-tour.jpg".to_string(),
    }
}
```

## 再生フラグ

4 つのフラグはそのままネイティブの属性に載ります。`autoplay`（`false`）、`controls`（`true`）、`muted`（`false`）、`loop_`（`false`。末尾のアンダースコアが Rust のキーワードを識別子から遠ざけ、それが給餌する属性は `loop` です）。`controls: false` ではサーフェスはポスターか最初のフレームだけを表示します。コンポーネントは自前の再生の手がかりを描画しないので、ポスターのないファイルでコントロールを切ると静止画像のように見えます。

`muted` はオーディオよりもここで重要です。`autoplay` の動画はブラウザーがミュートのとき（またはユーザーが再生を許可したとき）にしか再生されません。実用的な自動再生の組は `autoplay` と `muted` で、ユーザーがネイティブのコントロールからミュートを解除します。

```hikari tsx
import { HkVideoPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "520px" };

export default () => (
  <div style={column}>
    <HkVideoPlayer
      src="https://example.com/video/ambient-loop.mp4"
      autoplay
      muted
      loop_
    />
    <HkVideoPlayer
      src="https://example.com/video/poster-only.mp4"
      poster="https://example.com/video/poster-only.jpg"
      controls={false}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:520px",
        VideoPlayer {
            src: "https://example.com/video/ambient-loop.mp4".to_string(),
            autoplay: true,
            muted: true,
            loop_: true,
        }
        VideoPlayer {
            src: "https://example.com/video/poster-only.mp4".to_string(),
            poster: "https://example.com/video/poster-only.jpg".to_string(),
            controls: false,
        }
    }
}
```

## コンテナの逃げ道と、シートの範囲

`class` は `hk-video-player` のあとに追加され、`style` はコンテナに書き込まれるので、ホストはシートを分岐させずに幅の上限を設けたり、ラッパー経由で枠に固定のアスペクト比を与えたり、独自のマージンを加えたりできます。シートにはさらに WebKit 専用の規則が 2 つあり、ネイティブのコントロールパネル（`::-webkit-media-controls-panel`）と 2 つの時間表示の色を `--hi-color-bg-elevated` と `--hi-color-text-primary` で塗り替えます。Firefox と、これらの擬似要素が公開される前の Safari では、コントロールはブラウザー自身の色のままで、塗り替えは単に効きません。

```hikari tsx
import { HkVideoPlayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "flex-start", flexWrap: "wrap" as const };

export default () => (
  <div style={row}>
    <HkVideoPlayer src="https://example.com/video/clip-a.mp4" class="host-video" style="max-width:240px" />
    <HkVideoPlayer src="https://example.com/video/clip-b.mp4" style="max-width:240px;border-radius:16px" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap",
        VideoPlayer {
            src: "https://example.com/video/clip-a.mp4".to_string(),
            class: "host-video".to_string(),
            style: "max-width:240px".to_string(),
        }
        VideoPlayer {
            src: "https://example.com/video/clip-b.mp4".to_string(),
            style: "max-width:240px;border-radius:16px".to_string(),
        }
    }
}
```

## 知っておくべきソースの不具合

- **「no video support」の注記はテキストではありません。** 描画は video 要素の中に `// Your browser does not support the video tag.` というコメントを持ちますが、これは何も描画しません。古いブラウザーで読者が目にするはずのフォールバックの文言が、マークアップではなくソースのコメントになっているのです。そのフォールバックが必要ならホストが書きます。
- **`title` はプロップではなく、アクセシブルな名前もありません。** コンポーネントはラベルのチャネルを一切公開しないので、動画のアクセシブルな名前はホストのラッパーの `aria-label` から来ます。要素自体はブラウザーによって名前のない「video」として読み上げられます。
- **`poster` は `Option<String>` ではなく `String` です。** 既定の空文字列でも属性は書かれる（`poster=""`）ので、ほとんどのブラウザーは「ポスターなし」と扱いますが、描画されたマークアップを読むホストには、属性がないのではなく空の属性が見えます。両半分は同じ振る舞いです。そのフォールバックが重要なら、ホストが書きます。Vue 半分は同じ理由で、このフィールドを素の文字列として写します。

これらは特徴ではなく不具合です。置き換え先に持ち込まないでください。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `poster` | `String` | `""` | — |
| `autoplay` | `Boolean` | `false` | — |
| `controls` | `Boolean` | `true` | — |
| `loop_` | `Boolean` | `false` | — |
| `muted` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

### Rust

**プロップ** — `VideoPlayer`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `src` | `String` | `""` | — |
| `poster` | `String` | `String::default()` | — |
| `autoplay` | `bool` | `false` | — |
| `controls` | `bool` | `true` | — |
| `loop_` | `bool` | `false` | — |
| `muted` | `bool` | `false` | — |
| `class` | `String` | `String::default()` | — |
| `style` | `String` | `String::default()` | — |

<!-- api:end -->

## アクセシビリティ

- トランスポートはブラウザーのものです。`controls` はキーボードで操作でき、読み上げられ、ローカライズされたウィジェットを与え、このコンポーネントはラベルも、キャプションのトラックも、文字起こしも加えません。キャプションは `<track>` の子として書く必要がありますが、このコンポーネントは子を受け取りません。
- `controls: false` では動画はフォーカスできず、キーボードから再生を始める方法もありません。その組み合わせが適切なのは装飾的な `autoplay` + `muted` のループだけです。
- `autoplay` + `muted` のループは「予期しない音を出さない」という期待を満たします。音付きの `autoplay` はブラウザーにブロックされ、ブロックされないとしてもその期待に反します。ループするアニメーションも動き続けるモーションなので、ホストのレベルでユーザーのモーション低減設定を守ってください。コンポーネントにそのスイッチはありません。
- 枠はロールを持たないただの div なので、ランドマークを加えません。したがってクリップのギャラリーは、ホストが与えない限りグループ化されません。

## 関連コンポーネント

- [オーディオプレーヤー](./audio-player.md) — 同じ旧来メディアペアの音声半分で、同じ方法で作られています。