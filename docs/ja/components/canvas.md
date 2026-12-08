---
title: キャンバス
icon: brush
component:
  layer: layer3
  group: canvas-visualization
  order: 240
  vue: HkCanvas
  rust: Canvas
---

# Canvas

`HkCanvas`（Vue）と `Canvas`（Rust）は crate の境界をまたぐ同じコンポーネントです。クレートで最も薄いサーフェス——`width` と `height` 属性、任意の class と style を持つ単一の canvas 要素です。何も描画せず、コンテキストも所有せず、ループも回しません。ホストが `getContext("2d")` を呼んでよい箱です。これは旧式とのパリティを保つミラーです。Rust のページと Vue のページが同じ空の箱を描けるようにするために存在し、新しいサーフェスがこれを選ぶべきだからではありません。

- 内容の上にカメラが必要な新しいサーフェスは [NodeCanvas](./node-canvas.md) を使うべきです。その `canvas.hk-node-canvas-canvas` のレイヤーが、カメラ、辺のレイヤー、オーバーレイまで配線済みの同じ着想です。
- ファイル名が約束することは、それが提供するものより多いです。`basic/canvas.rs` の見出しは「Canvas component with requestAnimationFrame integration」ですが、prop も描画も `requestAnimationFrame` には一切触れません——両半分ともです。フレームのコールバックも、モードスイッチも、resize オブザーバーもなく、あるのは要素だけです。
- Rust のファイルが*確かに*定義していて一度も使わないのが `CanvasMode` 列挙（`Once` / `Loop`、既定 `Once`）です。それを運ぶ prop はなく、読むコードパスもないので、描画ツリーに何の影響も与えないエクスポート型です。Vue の半分はこの死んだ列挙を一切運びません。
- レンダラーが測れてホストがきれいに破棄できる全画面のマウントポイントが欲しいなら [BlankCanvas](./blank-canvas.md)、内容の上のカメラなら [NodeCanvas](./node-canvas.md) です。

## インポート

```tsx
import { HkCanvas } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Canvas
use hikari_components::prelude::*; // rsx!, VNode
```

両半分は同じ 4 つのフィールドを受け取ります。Rust の形はクレートのコンポーネントの中でも特殊で、props 構造体ではなくパラメータを**インライン**で宣言します。したがって import する `CanvasProps` は存在せず、`#[props(default)]` マーカーが `class` と `style` に空文字列の既定値を与えます。Vue の形は同じフィールドを `width`、`height`、`class`、`style` と綴り、`width` と `height` はそちらでも必須です。

## 要素と 2 つの必須サイズ

`width` と `height` は canvas の `width` / `height` **属性**として書かれます——CSS ボックスではなく、デバイスピクセルでの描画バッファのサイズです。CSS サイズの prop はないので、640px 幅のコンテナの中で 320×180 の属性で描かれた canvas は属性サイズのまま表示されます（シートが設定するのは `display: block` と小さな角丸と透明背景だけです）。2 つのサイズを変えたいホストは CSS サイズを `style` に書き、属性は実際に描くバッファの解像度に設定します。

```hikari tsx
import { HkCanvas } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = {
  display: "flex",
  gap: "16px",
  alignItems: "flex-start",
};

export default () => (
  <div style={row}>
    <HkCanvas width={160} height={100} style="background:#101418;border:1px solid #30363d" />
    <HkCanvas width={240} height={140} style="background:#161b22;border:1px solid #30363d" />
  </div>
);
```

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

## `class`、`style` とクラス結合ルール

`class` は単純に追記されるわけではありません。空なら要素はリテラルの `hk-canvas` を受け取り、空でなければ 2 つが空白で結合されます（`hk-canvas host-canvas`）。これは CSS の順序に効きます——あなたのクラスは常にライブラリのもの**より後**に来るので、等しい特異性ではあなたのルールが勝ち、`!important` は一切要りません。両半分とも同じルールを適用します（Vue では `props.class ? \`hk-canvas ${props.class}\` : "hk-canvas"`、Rust では同じ `format!`）。

`style` は空でなければそのまま要素に書かれ、空なら省略されます。ホストが背景や境界や明示的な CSS サイズを足すのはこの方法です。シート自身のルール——両半分とも同じ vendored な `HkCanvas.scss` ミラーからコンパイルされます——が提供するのは `display: block`、`border-radius: var(--radius-sm, 4px)`、`background-color: transparent` だけです。

```hikari tsx
import { HkCanvas } from "@celestia-island/hikari";

export default () => (
  <HkCanvas
    width={200}
    height={120}
    class="host-canvas"
    style="width:100%;max-width:320px;background:#0d1117;border-radius:12px"
  />
);
```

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

## サイズ指定コンテナの中、そして印刷で

要素はボックスを `style` だけから受け取ります。だからホストが最もよく欲しい 2 つのもの——カードを埋める canvas と、固定の描画面としての canvas——は 2 つの別のスタイルになります。前者は `width:100%` と `height` を設定します（描画バッファは CSS ボックスに追従しないので、バッファは属性サイズのまま、ブラウザが拡大縮小します）。後者は両方を設定し、属性をそのバッファ解像度のままにします。

```hikari tsx
import { HkCanvas } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkCanvas
      width={320}
      height={160}
      style="width:100%;background:#0d1117;border:1px solid #30363d;border-radius:8px"
    />
    <HkCanvas width={64} height={64} class="host-swatch" style="background:#1f6feb" />
  </div>
);
```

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

最初の canvas はコンテナに引き伸ばされ、バッファは 320×160 のままです。320×160 で描くホストは鮮明な再描画ではなくわずかにぼやけた拡大を受け取ります。2 つ目はただの 64×64 のスウォッチです。どちらのケースもコンポーネント内部のどのコードも実行しません——両半分ともです。resize リスナーはないので、サイズ変更時の再描画はホストの所有物です。

## なぜまだここにあり、何を代わりに使うか

- **コンテキストなし、ライフサイクルなし。** どちらの半分も `getContext` を呼ばず、`devicePixelRatio` を扱わず、resize に反応しません。そこに描くホストがそのすべてを所有します——要素の CSS サイズが変わったときのバッファのクリアを含めて。描画バッファは CSS ボックスに追従しないからです。
- **アクセシビリティの設備なし。** 素の canvas は名前も代替コンテンツもない画像として読み上げられます。`aria-label` prop はなく、代替テキストを入れられる children もありません。
- **`CanvasMode` は死んでいます。** `Once` / `Loop` の区別は、このコンポーネントが持っていないフレームループを示唆します。その上に築いてはいけません。

「空の canvas 要素」を超えるものには [NodeCanvas](./node-canvas.md)（カメラ、辺、オーバーレイ、ミニマップ、文書化された LOD モデル、canvas レイヤーは配置済み）か [BlankCanvas](./blank-canvas.md)（レンダラーが 0 × 0 の箱に対して初期化しない、ready ゲート付きの測定されたマウント）を選んでください。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `width` | `Number` | — | ✓ |
| `height` | `Number` | — | ✓ |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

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

- 要素は素の canvas です。role も、アクセス可能な名前も、代替コンテンツもなく、スクリーンリーダーのユーザーは canvas があること以外何も知らされません。名前を足す手段はコンポーネントが提供しないので、ホストが包んでラベルを付けなければなりません。
- 中にフォーカス可能なものはなく、キーボード経路もありません。そもそもインタラクションモデルがないからです。
- バッファに描かれた情報的なグラフィックは支援技術には見えません。テキストの代替はホストの責任で、中か隣に置きます。
- ビットマップの canvas は解像度依存です。属性が固有サイズを定義するので、コンテナが引き伸ばすと、ホスト自身がデバイスピクセルサイズでバッファを描かない限り、高 DPI ディスプレイではぼやけた画像になります。

## 関連コンポーネント

- [NodeCanvas](./node-canvas.md) — canvas レイヤーを持つ、内容の上のカメラ式サーフェス。空の要素を超えるすべてに。
- [BlankCanvas](./blank-canvas.md) — ready ゲート付きの、測定された全画面マウント。
