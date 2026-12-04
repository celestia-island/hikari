---
title: Search 検索
icon: text-search
component:
  layer: layer1
  group: text-inputs
  order: 180
  rust: Search
---

# Search

`Search` は旧式の移行用サーフェスです。先頭に拡大鏡、末尾にアクション、渡されたクエリに対する候補のドロップダウンを備えた、枠付きの検索フィールドです。自分のテキストを所有し、候補を部分文字列で絞り込み、ドロップダウンをポータルから開くので、パネルがフィールドのコンテナで切り取られることはありません。これらは既存ページのために残された旧式の移行用サーフェスです。新しいコードでは [SearchInput](./search-input.md) を優先してください。候補パネルをホストに任せる、クロームなしの検索フィールドです。

- すでにこの形を使っているページを移行する間は、これを使ってください。自分の候補リストを絞り込み、フォーカス時にポータルのパネルを開く検索ボックスです。
- フィールドは非制御で、入力された内容を保存します。またキー入力はすべて `on_search` に報告されるので、ホストは外部で絞り込むこともできます。
- 普通の検索ボックスなら、[SearchInput](./search-input.md) が同じ先頭グリフとクリアのアフォーダンスをドロップダウンなしで出荷しています。

## インポート

```rust
use hikari_components::*;          // Search
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust の形は通常の関数 `Search(SearchProps { … })` です。`rsx!` の中では、3 つの必須プロップ（`value`、`placeholder`、`suggestions`）以外はどのプロップも省略できます。以下の例では、このページで示したインポートを省略しています。

## 値、プレースホルダー、候補

`value` はフィールドの初期値で、`placeholder` は空の間のラベル、`suggestions` はクエリのプールです。候補は、フィールドが現在保持している内容に対して大文字小文字を区別せず部分文字列で絞り込まれます。フィールドが空の間はドロップダウンは閉じたままで、プールはまったく示されません。スナップショットではドロップダウンを開けません（フォーカス時に開きます）。そのため例は静止したフィールドを示しています。

```hikari rust
let entries = use_signal(Vec::new);
provide_context(crate::portal::PortalContext {
    entries: entries.inner().clone(),
    add_entry: Callback::new(|_entry: crate::portal::PortalEntry| {}),
    remove_entry: Callback::new(|_id: String| {}),
    clear_all: Callback::new(|_unit: ()| {}),
});
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px;max-width:28rem",
        Search {
            value: "".to_string(),
            placeholder: "Search documents".to_string(),
            suggestions: vec!["Rust".to_string(), "Ruby".to_string(), "Python".to_string()],
        }
        Search {
            value: "ru".to_string(),
            placeholder: "Search documents".to_string(),
            suggestions: vec!["Rust".to_string(), "Ruby".to_string(), "Python".to_string()],
        }
        Search {
            value: "".to_string(),
            placeholder: "Disabled".to_string(),
            suggestions: vec!["Rust".to_string(), "Ruby".to_string()],
            disabled: true,
        }
    }
}
```

## 末尾のアクション：クリア、送信、ローディング

末尾のスロットは常にちょうど 1 つのコントロールを保持します。フィールドにテキストがあり有効な間はクリアボタン（`allow_clear`、デフォルトでオン）で、フィールドが空のときは値を `on_search` に報告する送信の矢印です。`loading` が設定されている間はスピナーのグリフになり、どちらのアクションも退きます。`allow_clear` をオフにすると、空でないフィールドも送信の矢印を保ちます。

```hikari rust
let entries = use_signal(Vec::new);
provide_context(crate::portal::PortalContext {
    entries: entries.inner().clone(),
    add_entry: Callback::new(|_entry: crate::portal::PortalEntry| {}),
    remove_entry: Callback::new(|_id: String| {}),
    clear_all: Callback::new(|_unit: ()| {}),
});
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px;max-width:28rem",
        Search {
            value: "rust".to_string(),
            placeholder: "Search documents".to_string(),
            suggestions: vec!["Rust".to_string()],
        }
        Search {
            value: "python".to_string(),
            placeholder: "Tap the arrow to submit".to_string(),
            suggestions: vec!["Rust".to_string()],
            allow_clear: false,
        }
        Search {
            value: "rust".to_string(),
            placeholder: "Loading".to_string(),
            suggestions: vec!["Rust".to_string()],
            loading: true,
        }
    }
}
```

## クエリと選択の報告

`on_search` はキー入力のたびにフィールドの値全体で、送信の矢印で、そしてドロップダウンで候補をクリックしたときは選ばれた候補で発火します。`on_suggestion_click` はその直前に同じ候補で発火し、`on_clear` はクリアボタンがフィールドを空にしたときに発火します。`glow` はフィールドのハイライトを切り替え（デフォルトでオン）、`class` / `style` は外側のラッパーに載ります。

このページの例は、ドロップダウンが必要とするポータルの面をツリーより前に組み立てています。`Search` は祖先からポータルのコンテキストを読むので、それを持たない素の `Search` はパニックします。実際のホストは代わりにページ全体をポータルプロバイダーで包みます。以下のスニペットは、スナップショットのための最小の代用品です。

```hikari rust
let entries = use_signal(Vec::new);
provide_context(crate::portal::PortalContext {
    entries: entries.inner().clone(),
    add_entry: Callback::new(|_entry: crate::portal::PortalEntry| {}),
    remove_entry: Callback::new(|_id: String| {}),
    clear_all: Callback::new(|_unit: ()| {}),
});
rsx! {
    div { style: "max-width:28rem",
        Search {
            value: "ru".to_string(),
            placeholder: "Search documents".to_string(),
            suggestions: vec!["Rust".to_string(), "Ruby".to_string(), "Python".to_string()],
            on_search: EventHandler::new(|_query: String| {}),
            on_clear: Some(EventHandler::new(|_unit: ()| {})),
            on_suggestion_click: Some(EventHandler::new(|_suggestion: String| {})),
            allow_clear: true,
            glow: false,
            class: "host-search".to_string(),
            style: "max-width:20rem".to_string(),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**プロップ** — `Search`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `value` | `String` | `""` | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `bool` | `false` | — |
| `loading` | `bool` | `false` | — |
| `allow_clear` | `bool` | `true` | — |
| `suggestions` | `Vec<String>` | `[]` | — |
| `on_search` | `EventHandler<String>` | <code>EventHandler::new(&#124;_&#124; {})</code> | — |
| `on_clear` | `Option<EventHandler<()>>` | `None` | — |
| `on_suggestion_click` | `Option<EventHandler<String>>` | `None` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `glow` | `bool` | `true` | — |

<!-- api:end -->

## 補足

- フィールドは非制御です。`value` から初期化し、その後は自分のテキストを保持します。ホストが `value` を変えてもカーソルは戻りません。フィールドは `on_search` から読み、`value` は初期値として扱ってください。
- ドロップダウンはフィールドの下に配置されたポータルのエントリーなので、フィールド自身のオーバーフローを逃れます。`Search` はツリーの上にポータルのコンテキストを必要とし、なければパニックします。ドロップダウンは Escape（フィールドにフォーカスがある間）、候補の選択、クリアボタンで閉じます。
- 候補を選ぶとフィールドがその候補に設定され、続いて `on_suggestion_click`（指定されていれば）と `on_search` に報告されます。
- 候補はフィールドにテキストがある間だけ提示されるので、空のフィールドは何も開きません。空の状態のアクションは送信の矢印です。
- `glow` はフィールドのラッパーが持つハイライトのプリセットを切り替えます。そのプリセットのぼかし、強さ、色はプロップではなくこのコンポーネントで固定されています。

## アクセシビリティ

- フィールドは `<input type="search">` です。プラットフォーム自身の検索のセマンティクスを持ち、`placeholder` が唯一のラベルなので、ページには可視のラベルか独自の `aria-label` を与えてください。
- 末尾のクリアと送信のコントロールは `aria-label` のないアイコンボタンです。スクリーンリーダーの利用者はグリフからそれらを見分けられません。アクションが重要なときは、可視のクロームでも同じことを示してください。
- キーボード：Escape はフィールドにフォーカスがある間、候補のドロップダウンを閉じます。Enter はブラウザ自身のもので、コンポーネントは横取りしません。
- ドロップダウンはリストボックスのロールを持たないので、実際にはその候補はポインター専用です。重要なものには同等の可視の経路を用意してください。

## 関連コンポーネント

- [SearchInput](./search-input.md) — クロームなしの検索フィールドで、先頭グリフ、クリアのアフォーダンス、ドロップダウンなしです。
- [AutoComplete](./auto-complete.md) — ドロップダウンがポータルではなくインラインの候補フィールドです。
- [Input](./input.md) — キャプション、ヒント、エラー行を備えた汎用のテキストフィールドです。
