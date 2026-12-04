---
title: Grid グリッド
icon: grid-3x3
component:
  layer: layer2
  group: scroll-layout
  order: 120
  rust: Grid
  rust_parts: [Row, Col]
---

# Grid

`Grid` は Rust 専用の列のシステムです。`columns` 個の等しいトラックからなる CSS グリッドで、その子はそれぞれスパン（と任意でオフセット）を主張する `Col` です。`Row` は同じファミリーのフレックスの対応物——隙間、配置、揃えを持つ折り返すフレックスの行——で、`Col` はそのグリッドなしでは意味をなさないので、2 つをここでまとめて文書化します。

このページは**旧式の移行用サーフェス**を扱います。このファミリーはコンポーネントページが存在する前に Rust クレートへ定着し、`packages/vue/src` は `HkGrid` / `HkRow` / `HkCol` を出荷していないので、Vue の twin も共有スタイルシートのミラーもありません。新しい作業では、ホスト自身のマークアップの素の CSS グリッドか flexbox がこれを置き換えます。このコンポーネントの実質的な面は、インラインの `grid-template-columns` 1 つと列ごとのインラインの `grid-column` だけで、それは CSS が直接行えます。列ではなくレスポンシブな最大幅のラッパーが必要なら `Container` です。

- ページの骨組み全体はホストの関心事で、旧式のフレームは [Layout](./layout.md) です。
- 縦のリズムとブロックの間の隙間は `Space`、ブロックの間の罫線は [Divider](./divider.md) です。
- グリッドをたまたま含む見出し付きのコンテンツのブロックは `Section` です。

## インポート

```rust
use hikari_components::*;          // Grid, Row, Col
use hikari_components::prelude::*; // rsx!, VNode
```

いずれも通常の関数です。`Grid(GridProps { … })`、`Col(ColProps { … })`、`Row(RowProps { … })`。3 つすべてで `children` が必須のフィールドで、3 つのプロップの構造体はどれもプレリュードで再エクスポートされません。いずれかを名指しする必要のあるホストは `hikari_components` 自体から取ります。`rsx!` の中では必須のスロットのフィールド以外のどのプロップも省略でき、そのフィールドはこのファミリーでは名指ししなければならない（後述）ので、すべての例がそれを明示的に渡しています。

## Grid と Col

`Grid` は `grid-template-columns: repeat({columns}, minmax(0, 1fr))` をインラインで書き、`columns` のデフォルトは 12 です。`gap` は閉じた集合から段を選び——`sm`（0.5rem）、`md`（1rem、デフォルト）、`lg`（1.5rem）——それ以外は `md` にフォールバックします。長い内容がトラックを押し広げることはありません。`minmax(0, 1fr)` によってトラックは内容の幅より縮められるからです。

`Col` は `span` から `grid-column: span N` をインラインで書き、`offset` が設定されているときは `grid-column: {offset + 1} / span N` を書きます。オフセットは飛ばすトラックの数で、シートの `.hk-col` は `min-width: 0` を足すだけです。`span` は省略すると 12 がデフォルトなので、素の `Col` は行全体を取ります。

## children スロットの名指し

このファミリーでは子は文字どおり `children` という名前のフィールドで届き、3 つのコンポーネントすべてで `children: Some(rsx! { … })` と綴ります。`Grid`、`Col`、`Row` で同じ形です。素の `Grid { Col { … } }` はコンパイルされません。マクロはブロックのノードを素のノードとしてスロットに渡しますが、スロットは `Option<VNode>` を期待するからです（`E0308: expected Option<VNode>, found VNode`）。フィールドを完全に省略すると、描画時に `` `children` is required but was not provided `` でパニックします。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;text-align:left;max-width:460px",
        Grid { columns: 12, gap: "lg".to_string(), children: Some(rsx! {
            Col { span: Some(4), children: Some(rsx! { p { "Four of twelve" } }) }
            Col { span: Some(8), children: Some(rsx! { p { "Eight of twelve" } }) }
            Col { span: Some(6), children: Some(rsx! { p { "Six of twelve" } }) }
            Col { span: Some(6), children: Some(rsx! { p { "Six of twelve" } }) }
        }) }
    }
}
```

## オフセットと Row

`offset` は列が始まる前のトラックを飛ばし、空の詰め物の列なしに列を末尾の端へ押しやる手段です。12 トラックのグリッドで `span: 4, offset: 4` は 5 番目のトラックから始まり 4 つに広がります。

`Row` はフレックスの兄弟です。`gap` は同じ `sm` / `md` / `lg` の段を読み（デフォルトは `md`）、`wrap` のデフォルトは `true`、`justify` は `start`（デフォルト）、`center`、`end`、`between`、`around` を取り、`align` は `start`、`end`、`stretch`、`center`（デフォルト）を取ります。`rtl` はこのインスタンスのためにテーマのレイアウトの方向を上書きし、行を `row-reverse` に反転させます。コンポーネントが書くインラインのスタイルが先に来て、`style` プロップが最後に追加されるので、ホストは気に入らなかった宣言を上書きできます。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;text-align:left;max-width:460px",
        Grid { columns: 12, gap: "md".to_string(), children: Some(rsx! {
            Col { span: Some(4), children: Some(rsx! { p { "Four columns" } }) }
            Col { span: Some(4), offset: Some(4), children: Some(rsx! { p { "Pushed right" } }) }
        }) }
        Row {
            gap: "sm".to_string(),
            justify: "between".to_string(),
            children: Some(rsx! {
                p { "Left" }
                p { "Right" }
            }),
        }
    }
}
```

## レスポンシブなスパン

`span_md` と `span_lg` は `md:col-span-*` / `lg:col-span-*` のユーティリティクラスを満たし、ブレークポイントはシート自身のものです。`md` は 768px から、`lg` は 1024px からです。`span_sm` は宣言されていますがスタイルシートの対応物がありません。`sm:col-span-*` の規則はなく何もそれを読まないので、省略しても画面上は何も変わりません。基底のクラスの背後にはブレークポイントが**ありません**。`.col-responsive` は `grid-column: span 12` で、コンポーネントはさらに `grid-column: span N` もインラインで書くので、768px 未満のビューポートでも列は 12 ではなく自分の基底のスパンに広がります。真のモバイルファーストの積み重ねが必要なホストは、インラインの宣言を自分で設定するか自前のクラスを使います。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;text-align:left;max-width:460px",
        Grid { columns: 12, gap: "sm".to_string(), children: Some(rsx! {
            Col { span: Some(4), span_md: Some(6), span_lg: Some(3), children: Some(rsx! { p { "Responsive" } }) }
            Col { span: Some(4), span_md: Some(6), span_lg: Some(9), children: Some(rsx! { p { "Responsive" } }) }
        }) }
    }
}
```

<!-- api:start -->
## API

### Rust

**プロップ** — `Grid`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `columns` | `u8` | `12` | — |
| `gap` | `String` | `"md".to_string()` | — |
| `class` | `String` | `""` | — |


**プロップ** — `Row`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `gap` | `String` | `"md".to_string()` | — |
| `wrap` | `bool` | `true` | — |
| `justify` | `String` | `"start".to_string()` | — |
| `align` | `String` | `"center".to_string()` | — |
| `rtl` | `Option<bool>` | `None` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |


**プロップ** — `Col`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `children` | `Element` | — | — |
| `span` | `Option<u8>` | `None` | — |
| `span_sm` | `Option<u8>` | `None` | — |
| `span_md` | `Option<u8>` | `None` | — |
| `span_lg` | `Option<u8>` | `None` | — |
| `offset` | `Option<u8>` | `None` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## アクセシビリティ

- `Grid`、`Col`、`Row` はロールもランドマークも名前もない素の `div` を描画します。読み上げとタブの順序はホストが書いた DOM の順で、`offset` や反転した `Row` による視覚的な並べ替えはそれを変えません。キーボードやスクリーンリーダーのユーザーにとって意味のある DOM の順を保ってください。
- 折り返し（`Row.wrap`、デフォルト）は狭いビューポートで項目を視覚的に並べ替えることがあります。リフローを読み上げるものは何もないので、ラベルとそのコントロールを折り返しをまたいで分断しないでください。
- ここにはフォーカスの管理もキーボードの処理もありません。フォーカスの停止点は中身から来ます。
- `Grid` はトラックのリストをインラインで書くので、ホストのスタイルシートがインラインの宣言を上書きしない限り、それにブレークポイントを足すことはできません。

## 関連コンポーネント

- [Layout](./layout.md) — 本体の行がアサイドとメインの領域を持つ、旧式のページのフレーム。
- `Container` — ページの内容のためのレスポンシブな最大幅のラッパー。
- `Space` — グリッドの行の間の縦のリズムのための、積み重ね / 隙間の基本要素。
- [Divider](./divider.md) — リージョンが隙間ではなく見える端を必要とするときの罫線。
