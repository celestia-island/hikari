---
title: Image イメージ
icon: image-upscale
component:
  layer: layer1
  group: typography
  order: 100
  rust: Image
---

# Image

`Image` は Rust 専用の画像の原子です。`fit` と幅 / 高さの組で大きさが決まる `<img>` を、画像自身のロードイベントが届くまでローディングのプレースホルダーを載せる相対配置のボックスで包んだものです。素の画像であって、ビューアーではありません。ズームもライトボックスもカメラもありません。

このページは**旧式の移行用サーフェス**を扱います。`Image` はコンポーネントページができる前に Rust クレートへ定着したコンポーネントのひとつで、デザインシステムに Vue の双子はありません。`packages/vue/src` は `HkImage` を出荷しておらず、Vue のバレルからエクスポートされることもないので、他のページが説明している共有スタイルシートのミラーにもここには対応物がありません。Rust ホストが使い続けられるように、また将来の置き換えが移行元として明示的な契約を持てるように、ここで文書化しています。その形は凍結されたものとして扱い、新しい画像の家のパターンとは見なさないでください。

- 最も近い置き換えはネイティブの `<img>` 要素です。`img { src: "…", alt: "…", style: "width:120px;height:80px;object-fit:cover" }` が、サイズが決まったあとにこのコンポーネントが描くもののすべてです。
- プレースホルダーは要素が与えてくれない唯一のものです。きらめくボックスとアイコンのブロックはこのコンポーネント自身のもので、画像がロードを報告するまでのあいだ常にマウントされます。スナップショットは `load` を発火させないので、サーバーレンダリングされた `Image` はブラウザがハイドレートするまでこの姿です。
- ライトボックス、失敗時の再試行、キャプションを必要とする画像は別の仕事であり、この原子はそのどれも出荷しません。

## インポート

```rust
use hikari_components::*;          // Image, ImageFit, ImagePlaceholder
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

`Image` は通常の関数 `Image(ImageProps { … })` です。`rsx!` の中では要素形式 `Image { … }` になります。**`src` と `alt` はどちらも必須**です。どちらにもデフォルトがなく、`alt` の上の `#[props(default = …)]` はこのカーネルでは効かないので、生成されるプロップスの構造体はそれらを `Option<String>` として保持し、コンポーネントはそれぞれをアンラップします。`src: Some("…".to_string())` と `alt: "…".to_string()` という、まさにその 2 つの形を渡してください。さもないと最初のレンダーが「`src` is required but was not provided」でパニックします。素の文字列リテラル（`src: "x"`）はコンパイルエラーであり、実行時のデフォルトではありません。

## フィットとサイズ

`fit` は `Cover` がデフォルトで、`object-fit` にそのまま書き込まれるので、enum の 5 つのバリアントが 5 つの CSS キーワード（`contain`、`cover`、`fill`、`none`、`scale-down`）になります。`width`、`height`、`max_width` はインラインスタイルに変わる画素の数値で、ボックスは `width`/`height` を鏡写しにして、プレースホルダーが画像と同じ領域を覆うようにします。`responsive` はそれらを `width: 100%` と `height: auto` で上書きします。

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:flex-start",
        Image {
            src: Some("https://example.com/photos/harbour.png".to_string()),
            alt: "A harbour at dusk".to_string(),
            width: Some(120),
            height: Some(80),
        }
        Image {
            src: Some("https://example.com/photos/ridge.png".to_string()),
            alt: "A ridge line".to_string(),
            width: Some(120),
            height: Some(80),
            fit: ImageFit::Contain,
        }
    }
}
```

## ローディングのプレースホルダー

`placeholder` は、ロードされていないあいだ画像の上に何を描くかを選びます。`Skeleton`（デフォルト、きらめくボックス）、`Icon`（48px の画像グリフを載せたサーフェスのブロック）、`None` です。`show_loading` は描かれる 2 つを制御し、`show_loading: false` なら `placeholder` が何を言っていてもプレースホルダーは一切ありません。プレースホルダーはロード*エラーの*あともマウントされたままなので、壊れた URL は画像なしのグリフではなくきらめきを見せます。

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:flex-start",
        Image {
            src: Some("https://example.com/photos/skeleton.png".to_string()),
            alt: "Shimmer placeholder".to_string(),
            width: Some(120),
            height: Some(80),
        }
        Image {
            src: Some("https://example.com/photos/icon.png".to_string()),
            alt: "Icon placeholder".to_string(),
            width: Some(120),
            height: Some(80),
            placeholder: ImagePlaceholder::Icon,
        }
        Image {
            src: Some("https://example.com/photos/plain.png".to_string()),
            alt: "No placeholder".to_string(),
            width: Some(120),
            height: Some(80),
            placeholder: ImagePlaceholder::None,
        }
    }
}
```

## レスポンシブと逃げ道

`responsive` はボックスと画像の両方に `width: 100%; height: auto` を設定し、画像をその列いっぱいに広げる方法です。`max_width` は依然として適用されるので、2 つを併せれば上限付きの流動的な画像になります。`class` は `hk-image` の後に追加され、それ以外の効果はありません。ボックスのクラスは固定です。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Image {
            src: Some("https://example.com/photos/wide.png".to_string()),
            alt: "A wide picture".to_string(),
            max_width: Some(320),
            responsive: true,
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**プロップ** — `Image`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `src` | `String` | — | — |
| `alt` | `String` | `"Image".to_string()` | — |
| `fit` | `ImageFit` | `ImageFit::Cover` | — |
| `width` | `Option<u32>` | `None` | — |
| `height` | `Option<u32>` | `None` | — |
| `max_width` | `Option<u32>` | `None` | — |
| `responsive` | `bool` | `false` | — |
| `placeholder` | `ImagePlaceholder` | `ImagePlaceholder::Skeleton` | — |
| `show_loading` | `bool` | `true` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## アクセシビリティ

- `alt` が必須なのがこの契約の良い半分で、それを*何に設定するか*は呼び出し側の判断です。空の `alt` は画像を装飾的と印付けしますが、コンポーネントはその属性が意味を運んでいないことを書き手に告げる方法を持ちません。
- プレースホルダーは支援技術から隠されません。アイコンのブロックはラベルのないグリフを描き、きらめきは空のボックスなので、読者は画像の読み込み中にそれらを未知の内容として出会います。それが問題になる箇所では `show_loading: false` を渡してください。
- ソースがない、または壊れているときも、エラーを告げるのではなくプレースホルダーを保ちます。画像が決して届かないことを読者に伝えるものはありません。
- ブロックの中でインタラクティブなもの、フォーカス可能なものはないので、タブ順に停止点を加えません。クリックできる画像はホストのラッパーです。
- 画像は `width` と `height` が言うとおりの大きさでレンダリングされ、`loading` 属性はありません。画像の多い長いページはそれらを一度にすべて取得します。ブロックは自分のボックスを確保するので、画像が届いたときにレイアウトは跳ねません。

## 関連コンポーネント

- [Typography](./typography.md) — テキストの原子。画像の脇に必要なキャプションに使います。
- [Link](./link.md) — アンカーの原子。画像がホストの包むリンクの対象であるときに使います。
- [HkQuote](./quote.md) — 引用文のブロック。画像がロードできず、ホストがその理由を述べるときに使います。
