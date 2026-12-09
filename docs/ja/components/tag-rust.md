---
title: タグ（Rust 版）
icon: tag
component:
  layer: layer1
  group: data-display
  order: 50
  rust: Tag
---

# Tag (Rust)

`Tag` はRust クレートのネイティブコンポーネント（ミラー以前のオリジナル）です。Rust クレートの元々のチップで、パレットの `TagClass` ユーティリティからクラスを引く `<span>` であり、`closable` が設定されると 12px の閉じるグリフを持つ裸の `<button>` を描画します。既存の Rust ページをビルドし続けられるようにするもので、新しいコードは Vue のチップ [HkTag](./tag.md) を優先すべきです。

- 名前を共有しているにもかかわらず、両者は互いのミラーでは**ありません**。`HkTag` は独自のスタイルシートと × のための標準の 16px アイコンボタンを持つ Vue 専用のコンポーネントで、`Tag` は `hi-*` 由来のクラスと特注の閉じるボタンを持つこの Rust コンポーネントです。2 つの言語で同じ名前は 2 つの異なるコンポーネントを意味します。
- すでにこの形を描画している Rust ページを移行する間はこれを使い、そのページが Vue の面を持つようになったら Vue チップの文法に切り替えてください。
- 決して退けられない静的なラベルは [Badge](./badge.md) です。同じ色調のファミリーで、閉じるアフォーダンスがありません。

## インポート

```rust
use hikari_components::*;          // Tag, TagVariant
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, MouseEvent, Icon, MdiIcon
```

Rust 形式は通常の関数 `Tag(TagProps { … })` です。`rsx!` の中では色調、閉じるフラグ、クラス、スタイルのすべてにデフォルト値があり、下の例はどのチップでも色調を明示的に設定しています。コンポーネント自身のデフォルトは `TagVariant::Default` です。

## バリアント

6 つの色調——`Default`、`Primary`、`Success`、`Warning`、`Danger`、`Info`——がパレットの `TagClass` のバリアントに対応付けられます。クラスリストはレイアウトのユーティリティ——inline-flex、中央寄せ、小さな間隔——も持ってくるので、チップは 1 要素の合成になり、ホストがクラスを足す必要はありません。

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Tag { variant: TagVariant::Default, "Default" }
        Tag { variant: TagVariant::Primary, "Primary" }
        Tag { variant: TagVariant::Success, "Success" }
        Tag { variant: TagVariant::Warning, "Warning" }
        Tag { variant: TagVariant::Danger, "Danger" }
        Tag { variant: TagVariant::Info, "Info" }
    }
}
```

## 先頭グリフとホストのクラス

チップの中身はデフォルトスロットなので、グリフはただの別の子です。クレート自身の `Icon` を 12px でテキストの前に置きます。`class` はコンポーネント自身のクラスの後に追加され、`style` は同じ `<span>` に載ります。どちらも、新しいコンポーネントを作らずに一度きりの色や間隔を必要とするホストのための脱出口です。

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Tag { variant: TagVariant::Primary,
            Icon { icon: MdiIcon::Star, size: 12, class: String::new(), color: String::new() }
            "Starred"
        }
        Tag {
            variant: TagVariant::Info,
            class: "host-tag".to_string(),
            style: "border-radius:9999px".to_string(),
            "Pill"
        }
    }
}
```

## 閉じられる

`closable` は、クレートの `MdiIcon::Close` グリフを持つ `<button class="hk-tag-close hk-icon-button-16">` を追加します。グリフ自体はサイズを持ちません。この操作は標準の 16px アイコンボタン段なので、枠もグリフもそのファミリーのラダー（`--hi-icon-button-icon-size: var(--hi-icon-size-xs)`、現行 12px）から決まり、ラダーを引き直すテーマに追従します。ボタンにはテキストもアクセシブル名もなく、`Tag` には名前を与えるプロップがありません。描画される閉じるものは裸のグリフボタンです。押すと `on_close` が呼ばれ、チップは自分を取り除かないので、リストはホストが所有します。

ハンドラーはクロージャへ移動する前に複製されます。クロージャは `Fn` でフィールドはその中で借用されるからです。スナップショットはボタンを押せないので、サンプルは配線だけを示します。

```hikari rust
let on_close_sink = use_signal(|| 0_u32);
let on_close_handler = on_close_sink.clone();
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Tag {
            variant: TagVariant::Danger,
            closable: true,
            on_close: Some(event_handler(move |_event: MouseEvent| on_close_sink.set(on_close_handler.read() + 1))),
            "project-atlas"
        }
        Tag { variant: TagVariant::Default, closable: true, "static" }
    }
}
```

<!-- api:start -->
## API

### Rust

**プロップ** — `Tag`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `variant` | `TagVariant` | `TagVariant::Default` | — |
| `closable` | `bool` | `false` | — |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## 注意

- 閉じるグリフはクレートの `Icon` で描かれ、`aria-hidden` が付けられていません。それを載せているボタンも名前を運びません。実際には × をポインタ専用として扱い、周囲の行に同じアクションへのキーボードの経路を用意してください。
- チップのクラスはコンポーネントのスタイルシートではなくパレットのユーティリティビルダーから来るので、`.hk-tag*` の規則を上書きするテーマは、Vue チップに届くようにはここへ届かないかもしれません。
- `style` は `<span>` にそのまま書き込まれ、インラインスタイルが自然に勝つところでだけクラス由来の規則に勝ちます。チップの色を塗り直す必要のあるホストは、規則全体ではなく色のプロパティを書いてください。
- Vue チップの [HkTag](./tag.md) が新しい面の推奨の綴りです。標準のアイコンボタンの ×、`closeLabel`、そしてこのコンポーネントが持たない `hk-tag-<size>` の段を出荷しています。

## アクセシビリティ

- チップは `<span>` でフォーカスできません。到達できるのは閉じるボタンだけで、それは本物の `<button>` なので、Enter と Space で動作します。
- 閉じるボタンにはアクセシブル名がありません。名前のないボタンとして読み上げられるので、スクリーンリーダーのユーザーはどのチップに属するのか区別できません。削除が重要なら、チップの外でそれを示してください。
- 色調は視覚的なものだけです。意味はテキストが運びます。

## 関連コンポーネント

- [HkTag](./tag.md) — 同じ名前の Vue のチップ。推奨の綴りで、このコンポーネントのミラーではありません。
- [Badge](./badge.md) — 静的な色調コード付きのラベル。
- [HkCornerBadge](./corner-badge.md) — 別の要素の角に固定される印。
