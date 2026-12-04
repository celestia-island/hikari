---
title: Collapse (legacy) コラプス
icon: fold-vertical
component:
  layer: layer2
  group: trees
  order: 40
  rust: Collapse
---

# コラプス（旧）

`Collapse` は旧来の移行用サーフェスで、Rust 専用の開閉部品です。クリック可能なヘッダーの後ろにホストのコンテンツのブロックを折りたたんで隠します。1 回の呼び出しで `div.hk-collapse` → `div.hk-collapse-header`（テキストのシェブロンとヘッダースロット）→ `div.hk-collapse-content`（`max-height` と `opacity` が `0` と `1000px` / `0` と `1` のあいだでアニメーションする）を描画します。`packages/vue/src` にはこの名前のものは何もありません。

- **コンテンツが 2 回現れます。** `children` 要素はヘッダーと本文の *両方* に描画されます。ソースはそうなっており、これがこのコンポーネントの上に新しいサーフェスを組まない主な理由です。使う前に下の「同じ子が 2 度」を読んでください。
- 新しいサーフェスは、[JsonTree](./json-tree.md) 自身の折りたたみ（JSON ペイロード）、[TreeNode](./tree-node.md) の開いている行、あるいはホスト内の素の `v-if` / `if` で折りたたみます。Vue ライブラリではホストが `<Transition>` を書いて折りたたみます。
- 1 つのパネルに複数の折りたたみグループを並べるのは、ここではホストのパターンでありコンポーネントではありません。これは 1 つのグループで、アコーディオンの連携もアイコンも `aria-expanded` もありません。

## インポート

```rust
use hikari_components::*;          // Collapse, CollapseComponent
use hikari_components::prelude::*; // CollapseProps, rsx!, VNode
```

`Collapse` は通常の関数 `Collapse(CollapseProps { … })` です。`children` を除くすべてのプロップに既定値があるので、`rsx!` の中では children だけが必ず渡すものになります。`expanded` の既定は `false`、`duration` は `200`（ミリ秒）、`animated` は `true`、`class` は `""`、`on_expand` は `None` です。`CollapseProps` はプレリュードにありますが、`CollapseComponent`（スタイルシートのハンドル）は入っておらず、ページが必要とすることはまずありません。

## ヘッダー、シェブロン、開閉フラグ

ヘッダーは `div` で、クリック可能に見せるハードコードされたインラインスタイル（`cursor: pointer`、flex 行、8px のギャップ）と、内部の開閉シグナルを反転させてから **新しい** 値を `on_expand: Option<EventHandler<bool>>` で報告する `onclick` を持ちます。シェブロンは `span.hk-collapse-arrow` の中の文字どおりの `"›"` テキストで、閉じているときは `0deg`、開いているときは `90deg` にインラインの `transform` で回転し、回転の時間は `duration` から取ります。

開閉フラグは非公開です。`expanded` がシグナルを初期化し（`use_signal(() => props.expanded)`）、読み戻すものは何もありません。したがってホストは **初期** 状態を設定できますが、外からグループを閉じることも、`on_expand` 以外でユーザーの操作を知ることも、複数のグループを同期させることもできません。

`animated: false` はトランジション文字列を取り除きますが、開閉の **違い** は取り除きません。高さと不透明度はなお切り替わり、ただ即座に切り替わるだけです。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, "Deployment settings" }
        Collapse { "Worker pool" }
    }
}
```

スナップショットは静止画です。`expanded: true` は開いた状態を描画し、押下ハンドラーは一度も実行されません。

## 同じ子が 2 度

`props.children` はヘッダースロット（`span.hk-collapse-header-content`）**および** 本文（`div.hk-collapse-inner`）にクローンされます。単一のテキスト子なら偶然まともに読めます（同じ語句がヘッダーのタイトルとして現れ、また本文として現れる）が、構造を持つコンテンツではブロックが複製されます。すべてのコントロールが 2 つ、すべての見出しが 2 つ、id の集合も 2 組です。このコンポーネントには独立したヘッダー用プロップがないので、ホストは「ここにタイトル、そこに本文」と渡すことができません。

折りたたみとあわせて読むと、ヘッダーが本文とともに伸び縮みすることも意味します。閉じたグループはそのコンテンツをタイトルとして表示するのです。`Collapse` を使っているページを引き継いだなら、その回りを継ぎ足すのではなく、ホスト側のヘッダーとごく普通の条件付き本文に置き換えることを想定してください。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse {
            expanded: true,
            class: "host-collapse".to_string(),
            div { style: "display:grid;gap:4px",
                span { "Replicas" }
                span { "3" }
            }
        }
    }
}
```

## サイズ、タイミング、スタイルシート

`max-height` がアニメーションのチャネルで、開いているときは **`1000px` にハードコード** されています。それより高いコンテンツは切り取られ、それよりずっと低いコンテンツはトランジションの大半のあいだ見えません。高さが `1000px` 全体を animate するあいだ、見える仕事をしているのは不透明度のランプだからです。`duration` は高さのトランジション、不透明度のトランジション、シェブロンの回転のすべてを動かします。イージングのプロップはありません（インラインスタイルは `ease-in-out` を使います）。

スタイルシートが 2 つあり、その数値は異なります。コンポーネント自身の `CollapseComponent::styles()` は 0.5rem の行パディングと、`0.2s` で回転する小さな矢印を書きます。一方、クレートが実際にインポートするレジストリのシート（`styles/components/collapse.scss`、`styles/index.scss` 経由）は `8px 12px` のパディング、ホバーのウォッシュ付きの 16px の矢印、そして同じ `0.2s` を書きます。クラス名の一覧はシートが使う以上を語ります。コンポーネントは閉じた状態に `hk-collapse-collapsed` を、開いた状態に `hk-collapse-expanded` を出しますが、**どちらのシートにも collapsed クラスの規則はありません**。閉じた見た目は共有の `.hk-collapse-content { max-height: 0; opacity: 0 }` 基本規則から完全に来ているので、2 つの状態クラスは対称ではなく、何かを変えるのは開いたほうだけです。`class` は外側の `hk-collapse` にだけ追加される（空でもリテラルの空白をはさんで `hk-collapse <class>` として描画される）ので、ホストのスキンは子孫セレクターで内側に入り込む必要があります。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, duration: 0, "Instant fold" }
        Collapse { expanded: true, animated: false, duration: 200, "No transition" }
        Collapse { expanded: true, duration: 600, "Slow fold" }
    }
}
```

<!-- api:start -->
## API

### Rust

**プロップ** — `Collapse`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `expanded` | `bool` | `false` | — |
| `duration` | `u64` | `200` | — |
| `animated` | `bool` | `true` | — |
| `class` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |
| `on_expand` | `Option<EventHandler<bool>>` | `None` | — |

<!-- api:end -->

## アクセシビリティ

- **ヘッダーは `div` です。** `<button>` でも `<summary>` でもないので、フォーカス可能ではなく、ロールもなく、キーボードからはまったく操作できません。グループを折りたたむ唯一の方法はポインターによる押下です。
- 開いた状態をアナウンスするものは何もありません。`aria-expanded` も `aria-controls` もなく、シェブロンはラベルのない素の span の中のテキスト `›` です。そのためページを移動するスクリーンリーダーはどのグループが開いているか分からず、回転したグリフははぐれた句読点として読み上げられます。
- 閉じているときもコンテンツはアクセシビリティツリーから **隠されません**。CSS で `max-height: 0` と `opacity: 0` を与えられるだけで、どちらも要素を DOM に、したがって読み上げ順に残します。閉じたグループのコンテンツはなお（上記の複製により 2 回）読み上げられ、その中のフォーカス可能なコントロールは見えないのに Tab で到達できます。これはトレードオフではなく、本物の不具合です。
- children はヘッダーにも描画されるので、閉じたグループは本文のテキストをヘッダーのラベルとして読み上げます。
- `duration: 0` や `animated: false` のグループもポインター専用のコントロールのままです。キーボード経路の欠如はタイミングの問題ではありません。

## 関連コンポーネント

- [TreeNode](./tree-node.md) — 自前の矢印を持つ旧来のノード。同じ開閉の着想を行に適用したものです。
- [JsonTree](./json-tree.md) — サポート対象の折りたたみビューアー。本物の `role="tree"` ルートを持ちます。
- [Tree](./tree.md) — サポート対象のツリー。別の開閉コンポーネントなしで開閉を担います。
- [DragDropTree](./drag-drop-tree.md) — このグループにあるもう 1 つの旧来のツリーサーフェス。
