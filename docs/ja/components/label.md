---
title: Label ラベル
icon: type-outline
component:
  layer: layer1
  group: typography
  order: 50
  vue: HkLabel
  rust: Label
---

# Label

`HkLabel` は統一されたラベル / テキストのシェルです。1 つの `span.hk-label.hk-label-{size}` で、ラベルの位置を表示するすべてのコントロールが、その文言をここへ描きます。チェックボックスの行、ラジオの行、スイッチの行、そしてサインインフォーム下の同意文です。プレーンなテキストは `text` を通り、より豊かなもの（同意文の中のリンク、アイコン、混在した強調）はデフォルトスロットを通ります。どちらも同じシェルに入るので、素の「ログインを記憶する」と、クリックできるリンクを含む同意文は、同じフォント、サイズ、色で読めます。

- *フィールドの上*のキャプションはそのフィールド自身の `label` プロップです。[HkInput](./input.md)を参照してください。`HkLabel` は、すでにボックスを持つコントロールのテキストです。
- パネル全体の内容を名指すラベルは見出しであり、このシェルではありません。
- 閉じるためのチップは [Tag](./tag.md) です。このシェルは閉じる手段を持ちません。

## インポート

```tsx
import { HkLabel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Label, LabelSize
use hikari_components::prelude::*; // rsx!, VNode, empty_vnode
```

Rust の形式は通常の関数 `Label(LabelProps { … })` です。Vue 形式と同じく、`text` もスロットの内容も持たないときは何もレンダリングせず、両方があるときはスロットが `text` に勝ちます。

どちらの形式もクレートルートとプレリュードに属しているので、例はライブラリ自身の glob インポートでコンパイルでき、追加のインポート行は要りません。

## サイズ

`hk-label-sm` / `hk-label-md` / `hk-label-lg` が担う 3 段です。`sm` はスタイルシートの極小の段、`md`（デフォルト）は基本の段、`lg` は中間の段です。サイズはフォントサイズだけを変えます。行の高さとインクは基本ルールのままで、1 行に混在したサイズの行も共通のベースラインを保ちます。

```hikari tsx
import { HkLabel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkLabel text="Small label" size="sm" />
    <HkLabel text="Medium label" />
    <HkLabel text="Large label" size="lg" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px",
        Label { text: Some("Small label".to_string()),
            size: LabelSize::Sm
        }
        Label { text: Some("Medium label".to_string()) }
        Label { text: Some("Large label".to_string()),
            size: LabelSize::Lg
        }
    }
}
```

## テキストかスロットか

`text` はプレーンテキストの経路です。エスケープされてシェルの内側に書き込まれるので、マークアップの解析をせずに翻訳文字列やユーザー名を入れられます。デフォルトスロットはリッチな経路です。リンク、アイコン、強調の異なる複数の連なりなどです。どちらの場合もシェルはタイポグラフィを保ちます。ラベルのコンポーネントを 1 つ持つ意味はまさにそこにあります。

```hikari tsx
import { HkLabel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "8px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkLabel text="Remember login" />
    <HkLabel>
      I have read and agree to the <a href="#terms">User Agreement</a>
    </HkLabel>
    <HkLabel size="md">
      Prices include tax. <strong>Final amount</strong> is shown at checkout.
    </HkLabel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:420px",
        Label { text: Some("Remember login".to_string()) }
        Label {
            "I have read and agree to the "
            a { href: "#terms", "User Agreement" }
        }
        Label { size: LabelSize::Sm,
            "Prices include tax. "
            strong { "Final amount" }
            " is shown at checkout."
        }
    }
}
```

2 番目のブロックのリンクは、公認された唯一のリッチな要素です。スタイルシートはアンカーをプライマリのアクセント色で着色し、ホバーとフォーカスのときに下線を引くので、ホストの CSS なしで同意文のリンクが目に見えてインタラクティブになります。Rust では、スロットだけを持ち `text` を持たないブロックも、`empty_vnode()` 式の空判定を通じて同じ「どちらもない」チェックに掛かります。内容があればシェルはレンダリングします。

## 空の状態

`text` もスロットの内容もないとき、コンポーネントは**何も**レンダリングしません。Vue はそのレンダー関数から `null` を返し、Rust の写しは空の vnode を返します。これは意図的です。親が条件付きで（`v-if` のように）埋めるラベルのスロットは、空のボックスも、余計なマージンも、レイアウトが数えてしまう無名の `<span>` も残しません。

```hikari tsx
import { HkLabel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkLabel text="Visible" />
    <HkLabel />
    <HkLabel text="" />
    <HkLabel size="sm" />
    <span>kept on one line</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center",
        Label { text: Some("Visible".to_string()) }
        Label {}
        Label { text: Some(String::new()) }
        Label { size: LabelSize::Sm }
        span { "kept on one line" }
    }
}
```

空文字列はどちら側でも不在として扱われます（Vue は `!!props.text` を、写しは `!text.is_empty()` を判定します）ので、`text=""` と `text` がまったくない場合は同じように振る舞います。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `text` | `String` | `undefined` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

### Rust

**プロップ** — `Label`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `text` | `Option<String>` | `None` | Plain-text label; rendered as-is (escaped) inside the shell. |
| `size` | `LabelSize` | `LabelSize::Md` | — |
| `children` | `Element` | `(empty)` | Rich content (links/icons/emphasis) — wins over `text` when present (Vue: `hasSlot ? slots.default!() : props.text`). |

<!-- api:end -->

## アクセシビリティ

- シェルは `<span>` です。ラベル要素ではなく、フォーカスもできません。チェックボックスやスイッチをクリック可能にすることもなく、隣のコントロールと**関連付けられても**いません。テキストでラベル付けしなければならないコントロールには、シェルの周囲か隣に本物の `<label>`（またはシェルを指す自前の `aria-labelledby`）が必要です。デザインシステムのコントロールは、その配線を自身のコンポーネントの中で受け取ります。
- 表示されるテキストをコントロールの名前として保ってください。スクリーンリーダーはシェル内のテキストを文書順に読むので、同意文の中のリンクは到達できリンクとして読み上げられ、文の残りはテキストとして読まれます。
- シェルを見出しやランドマークのキャプションに使わないでください。見出しのロールを持たないので、ラベルだけで組んだページにはアウトラインがありません。本物の見出しを使い、タイポグラフィはページに従わせてください。
- サイズは見た目だけのものです。3 段はどれもそれぞれのサイズで読めるので、`sm` のラベルも完全な名前のままです。ただしタッチ面の `sm` の行は、それが名指すコントロールのタップ領域を小さくします。`sm` は小さなコントロールではなく、ゆとりのある行の高さと組み合わせてください。

## 関連コンポーネント

- [HkInput](./input.md) — キャプションが本物の `<label>` であるフィールド。このシェルがやらないこととの対比です。
- [HkIcon](./icon.md) — ラベルのスロットの中に乗るグリフ。
- [HkKbd](./kbd.md) — 同じ行の末尾に置かれるショートカットのヒント。
- [Tag](./tag.md) — ラベルのテキストではなくトークンのためのチップ。
