---
title: コラプス
icon: fold-vertical
component:
  layer: layer2
  group: trees
  order: 40
  vue: HkCollapse
  rust: Collapse
---

# Collapse

`HkCollapse`（Vue）と `Collapse`（Rust）は 2 つの半分を持つ 1 つのコンポーネントです。クリック可能なヘッダーの後ろに、ホストのコンテンツのブロックを折りたたんで隠す開閉部品です。1 回の呼び出しで `div.hk-collapse` → `div.hk-collapse-header`（テキストのシェブロンとそのコンテンツ）→ `div.hk-collapse-content` を描画し、その `max-height` と `opacity` が `0` / `1000px` と `0` / `1` のあいだでアニメーションします。どちらの半分も同じ 5 つのフィールドの面（`expanded`、`duration`、`animated`、`class`、`onExpand` / `on_expand`）を同じ子のコンテンツの周りに取り、どちらもそれに対して同じ 2 つの驚くべきことをします。children が 2 回描画されることと、開閉フラグが非公開であることです。これは旧式とのパリティを保つミラーです。Rust のページと Vue のページが同じ折りたたみを描けるようにするために存在し、新しいサーフェスがこれを選ぶべきだからではありません。

- 新しいサーフェスが手に取るべき開閉部品は [HkExpansionPanel](./expansion-panel.md) です。`aria-expanded` を持つ本物のボタンのヘッダー、制御された、あるいは seed された開閉状態、そして決してクリップしない `grid-template-rows` のアニメーションを備えます。
- JSON のペイロードを折りたたむのは [HkJsonTree](./json-tree.md) です。折りたたまれたブロックを 1 つ渡すのではなく、行ごとに自前の開閉を持ちます。
- 行が個別に開くツリーは [TreeNode](./tree-node.md) です。同じ時代の行レベルの開閉部品で、自前の矢印を持ちます。


## インポート

```tsx
import { HkCollapse } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Collapse, CollapseComponent
use hikari_components::prelude::*; // CollapseProps, rsx!, VNode, EventHandler
```

## ヘッダー、シェブロン、開閉フラグ

Vue ではヘッダーは `div` で、そのインラインスタイルがクリック可能に見せ（`cursor: pointer`、flex の行、8px のギャップ）、押下が内部の開閉シグナルを反転させてから、**新しい** 値を `onExpand` で報告します。Rust では折りたたみは**ネイティブ**です。コンポーネントは `<details class="hk-collapse" open?>` を描画し、ヘッダーは `<summary class="hk-collapse-header">` に乗ります（W289、JSON ツリーと同じ決定）。したがって静的な `render_to_html()` 出出力を埋め込むホスト（ドキュメントページを含む）は、ランタイムなしでキーボードも含めて折りたためます。`summary` 自身の `onclick` はネイティブのトグルと併走し、それを決して止めません。ランタイムホストは引き続き `on_expand(!expanded)` を受けて制御されたフレームを再描画し、静的な埋め込みはハンドラーを捨ててブラウザーに折りたたませます。シェブロンは `span.hk-collapse-arrow` の中の文字どおりのテキスト `"›"` で、閉じているあいだは `0deg`、開いているあいだは `90deg` に回転します（Vue：`duration` に基づくインライン transform、Rust：シートの `details[open]` ルール）。

開閉フラグは Vue では非公開（`ref(props.expanded)`、一度だけ seed され、読み戻されない）で、Rust ではネイティブです（`expanded` が `open` 属性を seed し、ユーザーの押下でブラウザーが反転させます。その後プロップを読み戻すものは何もありません）。したがってホストは初期状態を設定できますが、外からグループを閉じることも、コールバック以外でユーザーが何をしたかを知ることも、複数のグループを同期させることもできません。アコーディオンを求める親は状態を自分で所有し、このコンポーネントは使いません。

`animated: false` はトランジションの文字列を取り除きますが、開閉の **違い** は取り除きません。高さと不透明度はなお切り替わり、ただ即座に切り替わるだけです。

```hikari tsx
import { HkCollapse } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkCollapse expanded>Deployment settings</HkCollapse>
    <HkCollapse>Worker pool</HkCollapse>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, "Deployment settings" }
        Collapse { "Worker pool" }
    }
}
```

どちらのグループも静止したコマです。`expanded: true` が開いた状態を seed し、スナップショットでは押下が一度も実行されません。Rust のスナップショットはネイティブの `<details>` なので、読者が summary を押せばブラウザー内で*実際に*折りたたまれます。それは**双方向**で、どちらの初期状態からでも成り立ちます：開いたグループは閉じ、デフォルトで閉じたグループは開いて中身が見えるようになります（閉じた見た目はフリーズしたインライン style ではなく sheet に置かれているので、ブラウザー自身の toggle で十分です）。読者が触れるまで、コマはコマのままです。

## children は 2 回

`children`（Vue ではデフォルトスロット）はヘッダーのスロット（`span.hk-collapse-header-content`）**および** 本文（`div.hk-collapse-inner`）に描画されます。単一のテキストの子なら偶然まともに読めます。同じ語句がヘッダーのタイトルとして現れ、また本文として現れるのです。構造を持つコンテンツではブロックが複製されます。すべてのコントロールが 2 つ、すべての見出しが 2 つ、id の集合も 2 組です。しかもヘッダーが本文とともに伸び縮みするので、閉じたグループは自分の本文のテキストをタイトルとして掲げることになります。

どちらの半分にも独立したヘッダー用のプロップがないので、ホストは「ここにタイトル、そこに本文」と渡すことができません。ミラーはこの形を意図的に保ちます。変えれば `HkCollapse` は `Collapse` とは別のコンポーネントになってしまい、パリティこそがこのサーフェスの要点だからです。

```hikari tsx
import { HkCollapse } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };
const rows: CSSProperties = { display: "grid", gap: "4px" };

export default () => (
  <div style={column}>
    <HkCollapse class="host-collapse" expanded>
      <div style={rows}>
        <span>Replicas</span>
        <span>3</span>
      </div>
    </HkCollapse>
  </div>
);
```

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

カードは複製をはっきり示しています。2 行のブロックがヘッダーとして一度、本文としてもう一度現れます。

## タイミング、クランプ、2 つのシート

`max-height` がアニメーションのチャネルで、開いているときはどちらの半分でも `1000px` にハードコードされています。それより高いコンテンツは切り取られ、それよりずっと低いコンテンツはトランジションの大半のあいだ見えません。高さが `1000px` 全体をアニメーションするあいだ、目に見える仕事をしているのは不透明度のランプだからです。`duration` は高さのトランジション、不透明度のトランジション、シェブロンの回転をまとめて動かします。イージングのプロップはなく、どちらの半分も `ease-in-out` をハードコードしています。

両半分は同じシートをコンパイルします。Rust 側の `styles()` は `HkCollapse.scss` のベンダードミラー — Vue 側がインポートするそのシートそのもの — を消費するので、ヘッダーのパディングもシェブロンのサイズもその他の数値もすべて構造的に同一です。かつてレガシーの静的シート `styles/components/collapse.scss` は 3 つ目の、異なる数値（`8px 12px` のパディング、ホバーとアクティブのウォッシュ、16px のシェブロン）のコピーを描いていましたが、この配線とともに退役しました。どちらのシートにも collapsed クラスの規則はありません。閉じた見た目は完全に、共有の `.hk-collapse-content { opacity: 0 }` の基本規則とインラインの `max-height: 0` から来ているので、2 つの状態クラスは対称ではなく、何かを変えるのは開いたほうだけです。

`class` は外側の `hk-collapse` のルートに着きます。Vue は空でなければ追加し、Rust は空でもリテラルの空白をはさんで組み込みます。そのためホストのスキンはどちらの側でも子孫セレクターで内側に入り込まねばなりません。

```hikari tsx
import { HkCollapse } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkCollapse expanded>Default fold</HkCollapse>
    <HkCollapse expanded duration={600}>Slow fold</HkCollapse>
    <HkCollapse expanded animated={false}>No transition</HkCollapse>
    <HkCollapse expanded duration={0}>Instant fold</HkCollapse>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, "Default fold" }
        Collapse { expanded: true, duration: 600, "Slow fold" }
        Collapse { expanded: true, animated: false, "No transition" }
        Collapse { expanded: true, duration: 0, "Instant fold" }
    }
}
```

`animated: false` と `duration: 0` は静止したコマでは同じに見え、ブラウザでは別の振る舞いをします。前者はトランジションを完全に落とし、後者は長さゼロのトランジションを通してアニメーションします。

## 新しい開閉部品ではなくミラー

Vue ライブラリにはかつて `HCollapse` があり、それは取り除かれました。そのシートと `max-height` のアニメーションは基準に届かず、バレルはいまもそう述べる墓標のコメントを抱えています。あわせて、古いつづりは戻ってこないという判断もそこにあります。したがって `HkCollapse` はそのコンポーネントの復活ではありません。Rust の `Collapse` をフィールドごとに写したもので、旧式とのパリティのためのサーフェスであり、**`HCollapse` の別名はありません**。開閉部品を求めるページは [HkExpansionPanel](./expansion-panel.md) を開くべきです。`aria-expanded` を持つ `<button>` のヘッダー、見当で決めた `max-height` ではなくグリッドのトラックでアニメーションする本文、末尾のアクションのスロット、そして補足の行を備えます。

例は 2 つを並べたものです。どちらも折りたたまれたグループですが、アナウンスされ、キーボードで操作でき、背の高いコンテンツでも安全なのは 2 つ目だけです。

```hikari tsx
import { HkCollapse, HkExpansionPanel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkCollapse expanded>Worker pool</HkCollapse>
    <HkExpansionPanel title="Worker pool" subtitle="Four workers, two spare" defaultOpen>
      <p style="margin:0">Scaling is capped at six workers per queue.</p>
    </HkExpansionPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Collapse { expanded: true, "Worker pool" }
        ExpansionPanel {
            open: true,
            title: "Worker pool".to_string(),
            subtitle: Some("Four workers, two spare".to_string()),
            p { style: "margin:0", "Scaling is capped at six workers per queue." }
        }
    }
}
```

## アクセシビリティ

- **Vue ではヘッダーは `div` です**。`<button>` ではなく、フォーカス可能ではなく、ロールもなく、キーボードからはまったく操作できません。グループを折りたたむ唯一の方法はポインターによる押下です。**Rust ではヘッダーはネイティブの `<summary>` です**。フォーカス可能で、Enter / Space で操作でき、ブラウザーは `<details>` 要素自身のセマンティクスから開いた状態をアナウンスします（ミラーも summary に `aria-expanded` を持ち、`expanded` から seed されます。静的な埋め込みではユーザーの折りたたみでこの属性は再同期されません。ネイティブの disclosure のアナウンスが権威です）。
- Vue では開いた状態をアナウンスするものは何もありません。`aria-expanded` も `aria-controls` もありません。シェブロンはラベルのない素の span の中のテキスト `›` なので、スクリーンリーダーはどのグループが開いているか分からず、グリフをはぐれた句読点として読み上げます。Rust では閉じた `<details>` が本文をネイティブに隠すので、下記の「閉じたグループがアナウンスされる / 見えないのにフォーカス可能」という不具合は Vue のみです。
- Vue では閉じた本文はアクセシビリティツリーから **隠されません**。`max-height: 0` と `opacity: 0` を与えられるだけなので、閉じたグループのコンテンツはなお（上記の複製により 2 回）アナウンスされ、その中のフォーカス可能なコントロールは見えないまま Tab で到達できます。これはトレードオフではなく、不具合です。Rust では閉じた `<details>` 要素がそのコンテンツをネイティブに隠すので、この不具合はそこでは起こりません。
- children はヘッダーにも描画されるので、閉じたグループは本文のテキストをヘッダーのラベルとしてアナウンスします。
- `duration: 0` と `animated: false` はこのどれも変えません。キーボードの経路の欠如はタイミングの問題ではありません。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `expanded` | `Boolean` | `false` | — |
| `duration` | `Number` | `200` | — |
| `animated` | `Boolean` | `true` | — |
| `class` | `String` | `""` | — |
| `onExpand` | `Function as PropType<(expanded: boolean) => void>` | `undefined` | — |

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

## 関連コンポーネント

- [HkExpansionPanel](./expansion-panel.md) — 新しいサーフェスが使うべき開閉部品です。
- [HkJsonTree](./json-tree.md) — サポート対象の折りたたみビューアーで、本物の `role="tree"` のルートを持ちます。
- [TreeNode](./tree-node.md) — 自前の矢印を持つ旧式の行の開閉部品です。
- [HkTree](./tree.md) — サポート対象のツリーで、別の開閉コンポーネントなしに開閉を所有します。
- [HkSectionCard](./section-card.md) — 折りたたまない、タイトル付きのセクションです。
