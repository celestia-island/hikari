---
title: Quote 引用
icon: quote
component:
  layer: layer1
  group: typography
  order: 60
  vue: HkQuote
---

# Quote

`HkQuote` は Markdown の引用ブロック風の情報ブロックです。インライン方向の開始端にトーンの色の縦のアクセントバーを置き、その脇にメッセージを引用文として組み、その下に任意のアクション行を置きます。何かを見せるのではなく何かを伝えたいサーフェスのための家の文法であり、カードのクロームを意図的に持ちません。アイコンなし、背景なし、角丸なし、影なしです。縦のバー*そのものが*見た目です。

- メッセージではない地の文の一節は、そのまま組んでください。引用はトーンを伴う言明であって、タイポグラフィの変種ではありません。
- 地の文の中のキーキャップは [HkKbd](./kbd.md) で、インラインの方向の印は [Arrow](./arrow.md) 風のグリフです。どちらも引用ではありません。
- 引用は空状態のカードではありません。イラストも塗りも持ちません。メッセージで本文を満たす必要があるときは `fit="fill"` を渡し、クロームを増やすのではなくブロックをホストの中で中央に置いてください。

## インポート

```tsx
import { HkQuote } from "@celestia-island/hikari";
```

`HkQuote` は自前の状態を持ちません。`title` は先頭の行、`description` は続く文、デフォルトスロットはさらなる本文の内容、`action` スロットは静かなボタンの行です。デフォルトで `role="note"` の領域で、宣言していないプロップ（`role`、`class`、`aria-*`）はルート要素にフォールスルーします。

## タイトルと説明

`title` は引用された言明そのものです。太字のプライマリのインクで、段落ごとに 1 行です。`description` は、それが何を意味するか、次にどこへ行くかを語る、控えめで小さな続きの文です。どちらも空でないときだけレンダリングされるので、1 行の引用は description のない `title` になり、どちらのテキストも空の行を残しません。

デフォルトスロットは両方の下、同じ本文の列に置かれ、2 つのプロップでは表せないリンク、短いリスト、拡大した図などのために使います。

```hikari tsx
import { HkQuote } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkQuote
      title="This panel has no content yet"
      description="Configure the data source, or let the agent generate a first draft."
    />
    <HkQuote title="Saved a moment ago" />
  </div>
);
```

## トーン

`tone` はバーの色だけを選びます。`primary`（デフォルト）、`neutral`、`danger`、`warning`、`success` がそれぞれ 1 つの家の色トークンに対応し、テキストはどのトーンでも標準のプライマリとセカンダリのスロットを保ちます。したがってトーンはメッセージの重みについての主張であり、再設計ではありません。

エラーメッセージについて言えば、コンポーネント自身のデフォルトのロール `note` は受動的な領域であり、告知ではありません。`role` は宣言されたプロップではないので、メッセージが現れたときに読み上げられねばならない呼び出し側は、属性として `role="alert"` を渡し、Vue のフォールスルーがレンダリングされたデフォルトに勝ちます。TSX ではその属性に型がないため、`vue-tsc` は `<HkQuote role="alert" …>` を TS2322 で拒否します。告知が必要な Vue のホストは、代わりに `h(HkQuote, { …, role: "alert" })` を通すか、ラッパーのテンプレートでコンポーネントをレンダリングしてください。

```hikari tsx
import { HkQuote } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkQuote tone="primary" title="A first draft is ready to review." />
    <HkQuote tone="neutral" title="Nothing changed in this run." />
    <HkQuote tone="warning" title="The export is older than the ledger." description="Re-run the export before publishing." />
    <HkQuote tone="danger" title="The import could not be read." description="Check the file header and try again." />
    <HkQuote tone="success" title="Import finished." />
  </div>
);
```

## フィットとアクション

`fit` は外側のボックスがどう振る舞うかを決め、ブロックがどう見えるかは決して決めません。`fill`（デフォルト）はボックスをホストの全幅と全高に広げ、引用ブロックをその中で中央に置きます。これは「空のパネル本文」のケースです。`page` はブロックを独立した行に保ち、広い画面では快適な行長に収めて水平方向に中央に置きます。コンテンツの列の中に置く独立した注意書きのためのものです。

`action` スロットは、地の文の下に静かなボタンの折り返し行（「パネルを編集」や「再試行」）をレンダリングします。本文の兄弟なので、ボックスの中の詰まった間隔ではなく、マーク自身の間隔を保ちます。

```hikari tsx
import { HkButton, HkQuote } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const host: CSSProperties = { display: "grid", gap: "24px" };
const panel: CSSProperties = { height: "180px", border: "1px dashed #c8c8c8" };

export default () => (
  <div style={host}>
    <div style={panel}>
      <HkQuote
        fit="fill"
        title="No chart yet"
        description="Pick a metric and the panel draws itself."
      />
    </div>
    <HkQuote
      fit="page"
      tone="warning"
      title="The export is older than the ledger."
      v-slots={{
        action: () => (
          <>
            <HkButton size="sm" onClick={() => {}}>
              Re-run export
            </HkButton>
            <HkButton size="sm" variant="ghost" onClick={() => {}}>
              Dismiss
            </HkButton>
          </>
        ),
      }}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |
| `description` | `String` | `undefined` | — |
| `tone` | `String as PropType<HkQuoteTone>` | `"primary"` | — |
| `fit` | <code>String as PropType&lt;"page" &#124; "fill"&gt;</code> | `"fill"` | — |

<!-- api:end -->

## アクセシビリティ

- ルートは `role="note"` の領域なので、引用は本文のテキストではなく脇の注記として到達できます。`note` はライブ領域ではないので、割り込みが要るメッセージは呼び出し側で `role="alert"` を渡す必要があります（Tones を参照。この属性に TSX の型はありません）。
- アクセントのバーは装飾で、どのトーンも標準のテキストのインクを保つので、色だけがメッセージを伝える唯一の手段になることはありません。重みは `title` で述べてください。
- バーは書字方向に沿って読まれ（`border-inline-start`）、引用は左に固定される代わりに周囲の `dir` に従います。
- `fit` はレイアウトだけを変えます。フォーカス可能な要素は追加されず、`action` スロットを持たない引用はタブ順に停止点を持ちません。
- アクション行は呼び出し側自身のマークアップなので、そのボタンの名前、ロール、フォーカスリングはボタン側の仕事です。`HkQuote` はそれらに間隔を空けるだけです。

## 関連コンポーネント

- [HkKbd](./kbd.md) — キーキャップの原子。引用されたメッセージの中で名指されるショートカットに使います。
- [Typography](./typography.md) — 引用が載せることになる地の文を組む Rust のテキスト原子。
- [Comment](./comment.md) — 著者とタイムスタンプを持つスレッドのメッセージのためのコメントブロック。
