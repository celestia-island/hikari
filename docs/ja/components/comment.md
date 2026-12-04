---
title: Comment コメント
icon: message-square
component:
  layer: layer1
  group: data-display
  order: 180
  rust: Comment
---

# Comment

`Comment` は Rust 専用のコメントブロックです。任意のアバター、任意の著者名、任意のタイムスタンプを載せるヘッダー、本文テキスト、任意のアクション行、任意の入れ子ブロックからなります。スレッドの 1 メッセージを描くためのカードです。

このページは**旧式の移行用サーフェス**を扱います。`Comment` はコンポーネントページができる前に Rust クレートへ定着したコンポーネントのひとつで、デザインシステムに Vue の双子はありません。`packages/vue/src` は `HkComment` を出荷しておらず、Vue のバレルからエクスポートされることもないので、他のページが説明している共有スタイルシートのミラーにもここには対応物がありません。Rust ホストが使い続けられるように、また将来の置き換えが移行元として明示的な契約を持てるように、ここで文書化しています。その形は凍結されたものとして扱い、新しいコメント UI の標準パターンとは見なさないでください。

- ブロックは静止したものです。`content` はテキストで、その周りの部分（`actions`、`nested`）はホストが組み立てる要素です。折りたたみコントロールや「返信を読み込む」トリガーはコンポーネントではなくホストのマークアップです。スタイルシートは `--hi-*` 変数ファミリーで書かれており、ここにはテーマプロバイダーと結び付けるものはありません。`--color-*` ファミリーだけを配線したホストでは、カードはレイアウトを保ちますが周囲のテーマからインクを受け取りません。
- コメントの著者ハンドルは通常 `actions` の中の [HkCopyBadge](./copy-badge.md) で、本文で引用される数値は [HkPrice](./price.md) や [HkShareBar](./share-bar.md) にできます。
- スレッド脇のライブな件数（返信数のローリング表示など）は [HkRollingNumber](./rolling-number.md) です。このブロック自体は数値を持ちません。

## インポート

```rust
use hikari_components::*;          // Comment, CommentProps
use hikari_components::prelude::*; // rsx!, VNode
```

`Comment` は通常の関数 `Comment(CommentProps { … })` で、`rsx!` の中では要素形式 `Comment { … }` になり、どのプロップも省略できます。デフォルトのないフィールドは `content` だけで、それ自体の `Default` は空文字列なので、本文を省略すると何も描かないのではなく空のコンテンツ行が描画されます。

## 著者、アバター、タイムスタンプ

`avatar` は画像の URL で、固定の alt テキスト「Avatar」を持つ `<img>` になります。指定したときだけ描画されます。`author` と `datetime` はメタ列に縦に積まれる 2 つのテキストスパンです。コンポーネントはタイムスタンプを解析しないので、整形済み・ローカライズ済みの形で渡してください。アバターがなければヘッダーはメタ列だけになり、著者もタイムスタンプもなければ空の行になるので、2 つのうち少なくとも 1 つは渡してください。

```hikari rust
rsx! {
    Comment {
        avatar: Some("https://example.com/avatars/ada.png".to_string()),
        author: Some("Ada".to_string()),
        datetime: Some("2 hours ago".to_string()),
        content: "The export finished — the totals match the ledger.".to_string(),
    }
}
```

## 本文、アクション、入れ子

`content` は自前の行にテキストとして描画され、単語境界で折り返し、改行は `1.6` の行送りを保ちます。`actions` は本文の下に描画される要素スロット（ボタンの行、コピーバッジ、リンクなど）で、`nested` はそのさらに下、ブロックの内側に描画される要素スロットです。インデントされ、インライン方向の開始端に罫線が引かれます。1 段階だけの返信には `Comment` を 1 つ子として置いてください。それより深い入れ子はコンポーネントではなくホストのマークアップです。

`class` はコンテナのクラスリストに追加され、`style` はコンテナに書き込まれるので、スタイルシートを分岐させずにホストが 1 つのインスタンスだけをテーマ付けできます。

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Comment {
            avatar: Some("https://example.com/avatars/ada.png".to_string()),
            author: Some("Ada".to_string()),
            datetime: Some("2 hours ago".to_string()),
            content: "The export finished — the totals match the ledger.".to_string(),
            actions: Some(rsx! {
                button { "Reply" }
            }),
            nested: Some(rsx! {
                Comment {
                    author: Some("Grace".to_string()),
                    datetime: Some("1 hour ago".to_string()),
                    content: "Re-checked the third page, it agrees.".to_string(),
                }
            }),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**プロップ** — `Comment`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `author` | `Option<String>` | `None` | — |
| `avatar` | `Option<String>` | `None` | — |
| `content` | `String` | `""` | — |
| `datetime` | `Option<String>` | `None` | — |
| `actions` | `Option<Element>` | `None` | — |
| `nested` | `Option<Element>` | `None` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

<!-- api:end -->

## アクセシビリティ

- 構造に見出しはありません。著者は見出しではなく `<span>` なので、コメントのスレッドがページのアウトラインに項目を足すことはありません。メッセージをランドマークにする必要があるなら、ホストが包みます。
- アバターは固定 alt テキスト「Avatar」を持つ `<img>` で、何も名付けません。著者を識別する唯一の材料がアバターなら、`author` にも名前を入れてください。
- `actions` と `nested` はただのコンテナです。フォーカス順、名前、ロールはすべてホストがその中に置く要素から決まります。
- タイムスタンプは静止したテキストで、コンポーネントが更新を通知することはありません。「新しい返信」の告知が要るなら、ライブリージョンはここではなくホストに置いてください。
- ブロック内に単体でインタラクティブなものはないので、タブ順に停止点を加えることはありません。

## 関連コンポーネント

- [HkCopyBadge](./copy-badge.md) — インタラクティブなタグ。多くの場合 `actions` に入る著者ハンドルです。
- [HkShareBar](./share-bar.md) — 比率の行。メッセージが内訳を引用するときに使います。
- [HkPrice](./price.md) — 本文で引用される金額。
- [HkRollingNumber](./rolling-number.md) — スレッド脇のライブな数値。
- [HkQrCode](./qr-code.md) — メッセージで共有されるスキャン対象。
