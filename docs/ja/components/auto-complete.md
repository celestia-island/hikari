---
title: AutoComplete オートコンプリート
icon: whole-word
component:
  layer: layer1
  group: text-inputs
  order: 170
  rust: AutoComplete
---

# AutoComplete

`AutoComplete` は旧式の移行用サーフェスです。フィールドにフォーカスしている間に開く、候補のドロップダウン付きのテキストフィールドです。ホストが値を戻してくるたびに自分のオプションをプレフィックスで絞り込み、すべての選択を 1 つのコールバックで報告します。これらは既存ページのために残された旧式の移行用サーフェスです。新しいコードでは [Input](./input.md) と、ホスト自身が描画する候補リストを優先してください。クレートはいまや、ポップアップを固定のドロップダウンではなくホストの判断とするフィールドのプリミティブを出荷しています。

- すでにこの形を使っているページを移行する間は、これを使ってください。制御された値、素の文字列のリスト、「ユーザーが何かを選んだ」ための 1 つのコールバックです。
- 選択のセマンティクスは意図的に単純です。コールバックは選択時だけでなくキー入力でも発火するので、ホストはそれを「値が変わった」と扱い、必要なら外部で絞り込むこともできます。
- オプションは小文字化した値全体のプレフィックスで照合されるので、空のフィールドはすべてのオプションを並べます。

## インポート

```rust
use hikari_components::*;          // AutoComplete
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust の形は通常の関数 `AutoComplete(AutoCompleteProps { … })` です。`rsx!` の中ではどのプロップも省略でき、省略したプロップはデフォルト値を取ります。以下の例では、このページで示したインポートを省略しています。

## 値、オプション、プレースホルダー

`value` はフィールドのテキストで、`options` は候補のプールです。どちらも必須プロップで、フィールドは制御されます。ホストは `on_select` が報告するものを保存し、それを渡し戻します。可視の候補は、現在の値がプレフィックスになっているオプション（大文字小文字を区別せず）で、値が空の間はすべてのオプションが並びます。ドロップダウンはフィールドが開いていて候補がある間だけ存在します。

スナップショットではドロップダウンを開けません。フィールドは閉じた状態で始まり、フォーカス、キー入力、選択だけがそれを開けます。そのため例は静止した状態を示しています。

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px;max-width:28rem",
        AutoComplete {
            value: "".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string(), "Python".to_string(), "Go".to_string()],
            placeholder: "Pick a language".to_string(),
        }
        AutoComplete {
            value: "Ru".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string(), "Python".to_string(), "Go".to_string()],
            placeholder: "Pick a language".to_string(),
        }
        AutoComplete {
            value: "".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string()],
            placeholder: "Disabled".to_string(),
            disabled: true,
        }
    }
}
```

## クリア

`allow_clear` は、フィールドにテキストがあり有効な間だけ末尾の端に小さなクリアボタンを描画します。押すと同じコールバックで空文字列を報告し、ドロップダウンを閉じます。デフォルトではオフです。

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:24px;max-width:28rem",
        AutoComplete {
            value: "Rust".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string(), "Python".to_string()],
            placeholder: "With a clear button".to_string(),
            allow_clear: true,
        }
        AutoComplete {
            value: "".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string(), "Python".to_string()],
            placeholder: "No clear button".to_string(),
        }
    }
}
```

## 値の報告

`on_select` が唯一のチャネルです。キー入力のたびにフィールドの値全体で発火し、クリック、強調されたオプションでの Enter、またはクリアボタン（空文字列として）では選ばれたオプションで発火します。`class` はドロップダウン自身のクラスに追記され、`style` はラッパーの配置規則より先に書き込まれます。

```hikari rust
rsx! {
    div { style: "max-width:28rem",
        AutoComplete {
            value: "Ru".to_string(),
            options: vec!["Ruby".to_string(), "Rust".to_string(), "Ruff".to_string()],
            placeholder: "Language".to_string(),
            allow_clear: true,
            on_select: EventHandler::new(|_value: String| {}),
            class: "host-dropdown".to_string(),
            style: "max-width:20rem;".to_string(),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**プロップ** — `AutoComplete`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `value` | `String` | `""` | — |
| `options` | `Vec<String>` | `[]` | — |
| `on_select` | `EventHandler<String>` | <code>EventHandler::new(&#124;_: String&#124; {})</code> | — |
| `placeholder` | `String` | `""` | — |
| `disabled` | `bool` | `false` | — |
| `allow_clear` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

<!-- api:end -->

## 補足

- フィールドは制御されます。表示する値を保存することは決してなく、ホストがあらゆる報告を `value` を通じて渡し戻さなければなりません。それまでは input はユーザーが打った内容を保ちます。スナップショットは常に種として渡した `value` を示します。
- `on_select` は「ユーザーが選択を終えた」ではなく「このフィールドが今持つべき値」です。キー入力も報告します。明確な選択のシグナルが必要なホストは、報告された値をオプションリストと比べるか、ドロップダウンが閉じるのを監視してください。
- キーボード操作：Down と Up は可視の候補を循環して強調を移し、Enter は強調されたものを選び、Escape はドロップダウンを閉じます。Enter 以外は値を編集しません。
- ドロップダウンは現在の値が絞り込んだのと同じオプションを並べ、フォーカスを外すこと、Escape、あらゆる選択で閉じます。
- オプションはコンポーネントが描画されたときの値から 1 度だけ絞り込まれるので、ドロップダウンはフィールドにある生のテキストではなく、ホストが渡し戻した値に追従します。
- `style` はラッパー自身の `position: relative` 規則に連結されるため、そこで同じプロパティを設定すると置き換えではなく重複になります。

## アクセシビリティ

- フィールドは `placeholder` だけを持つ素の `<input type="text">` です。可視またはプログラム上のラベルを自分で付けてください。プレースホルダーはアクセシブル名ではありません。
- ドロップダウンはコンボボックスとしてフィールドに配線されていません。`role="listbox"` も `aria-expanded` も `aria-activedescendant` もないので、キーボードの強調はスクリーンリーダーには見えません。キーボードでの選択はポインター利用者向けの便利さとして扱ってください。
- クリアボタンは独自のアクセシブル名を持ちません。フィールドを空にする唯一の手段になる場合は、ホストが別の経路も用意してください。
- オプションは素のテキストです。それを説明するものはほかにないので、短く曖昧さのないものにしてください。

## 関連コンポーネント

- [Input](./input.md) — キャプション、ヒント、エラー行、アフィックススロットを備えた現在のテキストフィールドです。
- [Search](./search.md) — 候補のドロップダウンとポータルで配置されたパネルを備えた検索フィールドです。
- [SearchInput](./search-input.md) — クロームなしの検索フィールドです。
