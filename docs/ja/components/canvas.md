---
title: キャンバス（旧）
icon: brush
component:
  layer: layer3
  group: canvas-visualization
  order: 240
  rust: Canvas
---

# Canvas（旧）

`Canvas` は Rust クレートで最も薄いラッパーです。`width` と `height` 属性、任意の class と style を持つ単一の canvas 要素です。何も描画せず、コンテキストも所有せず、ループも回しません。ホストが `getContext("2d")` を呼んでよい箱です。

このページは **旧来の移行用サーフェス** を扱います。`Canvas` はコンポーネントページができる前に Rust クレートへ定着したもので、**Vue の双子はありません**。`packages/vue/src` は `HkCanvas` を出荷しておらず、Vue のバレルからエクスポートされることもありません。Rust ホストが使い続けられるようにここで文書化しています。内容の上にカメラが必要な新しいサーフェスは [NodeCanvas](./node-canvas.md) を使うべきで、その `canvas.hk-node-canvas-canvas` のレイヤーが、カメラ、辺のレイヤー、オーバーレイまで配線済みの同じ着想です。

- ファイル名は中身より多くを約束します。`basic/canvas.rs` は「Canvas component with requestAnimationFrame integration」と見出しを付けていますが、プロップにも描画にも `requestAnimationFrame` はどこにも出てきません。フレームのコールバックも、モードの切り替えも、リサイズのオブザーバーもなく、あるのは要素だけです。
- ファイルが *定義するのに決して使わない* ものに `CanvasMode` の列挙（`Once` / `Loop`、既定は `Once`）があります。どのプロップもそれを運ばず、どのコード経路もそれを読まないので、描画ツリーに何の効果もないエクスポートされた型です。
- 目標が、レンダラーが測れてホストがきれいに片付けられる全面のマウントなら [BlankCanvas](./blank-canvas.md)、内容の上のカメラなら [NodeCanvas](./node-canvas.md) です。

## インポート

```rust
use hikari_components::*;          // Canvas
use hikari_components::prelude::*; // rsx!, VNode
```

`Canvas` はクレートのコンポーネントの中で珍しく、プロップ構造体ではなく **インラインで** パラメータを宣言します。インポートする `CanvasProps` はなく、`#[props(default)]` の印が `class` と `style` に空文字列の既定値を与えています。`rsx!` の中では他の要素と同じように呼びます。`Canvas { width: 320, height: 180 }` で、`width` と `height` が必須、`class` / `style` が任意です。

## 要素と、必須の 2 つのサイズ

`width` と `height` は `u32` で、canvas の `width` / `height` の **属性** として書かれます。CSS の箱ではなく、デバイスピクセルでの描画バッファのサイズです。CSS のサイズのプロップはないので、640px 幅のコンテナの中で 320×180 の属性で描画された canvas は、属性のサイズで表示されます（シートは `display: block`、小さな角丸、透明な背景を設定するだけです）。2 つのサイズを違えたいホストは、それを `style` に書き、属性には実際に描画するバッファの解像度を設定します。

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:flex-start",
        Canvas {
            width: Some(160),
            height: Some(100),
            style: "background:#101418;border:1px solid #30363d".to_string(),
        }
        Canvas {
            width: Some(240),
            height: Some(140),
            style: "background:#161b22;border:1px solid #30363d".to_string(),
        }
    }
}
```

## `class`、`style`、クラス結合の規則

`class` は単に追加されるのではありません。空なら要素は文字どおり `hk-canvas` を得て、空でなければ 2 つが空白で結合されます（`hk-canvas host-canvas`）。これは CSS の順序にとって重要で、あなたのクラスは常にライブラリのクラスの **あとに** 来るので、同じ特異性ならあなたの規則が `!important` なしで勝ちます。

`style` は空でなければそのまま要素に書かれ、空なら省かれます。ホストが背景、枠線、明示的な CSS サイズを加える方法がこれです。シート自身の規則は `display: block`、`border-radius: var(--radius-sm, 4px)`、`background-color: transparent` だけを寄与します。

```hikari rust
rsx! {
    Canvas {
        width: Some(200),
        height: Some(120),
        class: "host-canvas".to_string(),
        style: "width:100%;max-width:320px;background:#0d1117;border-radius:12px".to_string(),
    }
}
```

## サイズの決まったコンテナの中と、印刷で

要素は箱を `style` からだけ取ります。そのためホストが最もよく求める 2 つ、カードを満たす canvas と固定の描画面である canvas は、2 つの異なるスタイルです。前者は `width:100%` と `height` を設定します（描画バッファは CSS の箱に従わないので、バッファは属性のサイズのままで、ブラウザーがそれを拡大します）。後者は両方を設定し、属性をバッファの解像度として残します。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:360px",
        Canvas {
            width: Some(320),
            height: Some(160),
            style: "width:100%;background:#0d1117;border:1px solid #30363d;border-radius:8px".to_string(),
        }
        Canvas {
            width: Some(64),
            height: Some(64),
            class: "host-swatch".to_string(),
            style: "background:#1f6feb".to_string(),
        }
    }
}
```

最初の canvas はコンテナへ伸び、バッファは 320×160 のままなので、320×160 で描画するホストはくっきりした再描画ではなく少し柔らかい拡大を得ます。2 つ目は素の 64×64 のスウォッチです。どちらの場合もコンポーネントの中のコードを何も起動しません。リサイズのリスナーがないので、サイズの変化に伴う再描画はホストが所有します。

## なぜまだここにあるのか、代わりに何を使うか

- **コンテキストなし、ライフサイクルなし。** コンポーネントは `getContext` を決して呼ばず、`devicePixelRatio` を扱わず、リサイズに反応しません。それに描画するホストがそのすべてを所有します。要素の CSS サイズが変わったときのバッファのクリアも含みます。描画バッファは CSS の箱に従わないからです。
- **アクセシビリティの操作口なし。** 素の canvas は名前もフォールバックの内容もない画像として読み上げられます。`aria-label` のプロップも、フォールバックのテキストを入れる子もありません。
- **`CanvasMode` は死んでいます。** `Once` / `Loop` の区別は、このコンポーネントにはないフレームループを示唆します。それの上に組まないでください。

「空の canvas 要素」を超えるものには、[NodeCanvas](./node-canvas.md)（カメラ、辺、オーバーレイ、ミニマップ、文書化された LOD モデルを備え、canvas のレイヤーがすでに配置されています）か [BlankCanvas](./blank-canvas.md)（準備のゲート付きで測られたマウントなので、レンダラーが 0 × 0 の箱に対して初期化されることはありません）を優先してください。

<!-- api:start -->
## API

### Rust

**プロップ** — `Canvas`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `width` | `u32` | — | — |
| `height` | `u32` | — | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

<!-- api:end -->

## アクセシビリティ

- 要素は素の canvas で、ロールもアクセシブルな名前もフォールバックの内容もないので、スクリーンリーダーの利用者は canvas があると告げられて、それ以上のことは何もありません。コンポーネントは名前を加える方法を提供しません。ホストが包み、ラッパーにラベルを付ける必要があります。
- 中の何もフォーカスできず、キーボードの経路もありません。インタラクションのモデルがまったくないからです。
- バッファに描かれた情報を持つ図は支援技術からは見えません。代替のテキストはラッパーの中か脇にホストが用意する責任です。
- ビットマップの canvas は解像度に依存します。属性が本来のサイズを定義するので、伸ばすコンテナは、ホストがバッファをデバイスピクセルのサイズで描画しない限り、高 DPI のディスプレイでぼやけた画像を生みます。

## 関連コンポーネント

- [NodeCanvas](./node-canvas.md) — canvas のレイヤーを備えた、内容の上のカメラのサーフェス。空の要素を超えるものにはこれ。
