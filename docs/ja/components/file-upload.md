---
title: File Upload (legacy) ファイルアップロード（旧）
icon: upload
component:
  layer: layer2
  group: fields
  order: 100
  rust: FileUpload
---

# File Upload (legacy)

`FileUpload` は旧式の Rust の面です。透明なネイティブの `<input type="file">` を囲む破線のドロップボックスで、大きなアップロードのグリフ、1 行の文言、選ばれた名前の任意のリストを持ちます。既存の Rust のページがビルドし続けられるように残してあります。新しいコードは、Vue の対応物とフィールドの飾りを一式備えた [HkFileField](./file-field.md) を使うべきです。

- すでにこの形を描いている Rust のページを移行しているあいだだけ使ってください。新しい面では [HkFileField](./file-field.md) を使ってください。キャプション、メッセージ行、クリアボタン、同じ隠されたネイティブ入力を備え、挙動がどちら側でも文書化されています。
- **Vue の対応物はありません**。Vue のバレルに `HkFileUpload` は存在しないので、このページにはライブな TSX の例も、Rust のコンポーネントと比べる Vue の半分もありません。
- その手段は「Click or drag file to upload」と書いていますが、今日実際に動くのはクリックの半分だけです。下のドロップに関する注記を参照してください。
- ファイルではなくパスの文字列が必要なら [HkFilePickerField](./file-picker-field.md) を使ってください。

## インポート

```rust
use hikari_components::*;          // FileUpload, FileUploadStatus
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

このコンポーネントは通常の関数 `FileUpload(FileUploadProps { … })` で、`rsx!` の中ではどのフィールドも省略できます。`id` も `label` もメッセージ行も取りません。ボックスの中の文言は `upload_text` で、報告の経路は `on_files` と `on_error` だけです。

ボックス、文言、プレビューのリスト

ボックスは `.hk-file-upload`（2px の破線の枠、2rem のパディング、中央寄せの内容）で、全幅を占める `.hk-file-upload-wrapper` の中にあります。`class` と `style` はボックスではなくそのラッパーに付加されます。内容はサイズ 32 の `Icon { MdiIcon::Upload }`、`upload_text` の行、そして `show_preview` がオンでファイルが記録されているあいだは名前ごとに 1 つの `.hk-file-upload-file` の行です。

`accept` はネイティブ入力上の素の文字列（デフォルトは空なのでフィルターなし）で、`multiple` は入力をそのまま渡し、`max_size`（デフォルト 10 MB）はプロップに宣言されているものの決して読まれません。コンポーネントのどこもサイズを比べないからです。プレビューの名前は、入力の `change` の値に含まれていたものをカンマで分割したそのままです。

```hikari rust
rsx! {
    div { style: "max-width:420px",
        FileUpload {
            accept: ".csv,.json".to_string(),
            multiple: true,
            show_preview: true,
            upload_text: "Click or drag a CSV export".to_string(),
        }
    }
}
```

カードは静止したフレームなのでプレビューのリストがありません。名前は change のハンドラーが記録するもので、スナップショットはそれを実行しないからです。カードが示しているのは文言が作り出すキャッチコピーです。

状態の列挙型と報告の経路

`FileUploadStatus` には 5 つの変種（`Idle`（デフォルト）、`Dragging`、`Uploading`、`Success`、`Error`）があり、それぞれがボックスの修飾クラス（`.hk-file-upload-dragging`、`-uploading`、`-success`、`-error`）に対応します。コンポーネント自身が到達するのはそのうち 1 つだけで、空でない change が `Success` を設定します。`Uploading`、`Error`、資産の `on_error` は宣言だけされた面で、どのコード経路も書き込みません。何かが設定するまでは到達不能として扱ってください。

`[D]` **ドロップの半分はこのホストで意図的に取り除かれています。** かつてこのゾーンは `dragover` / `dragleave` / `drop` を束縛していましたが、ブラウザのグルーがすべての `drag*` イベントを汎用の経路に流し、そのペイロードには型の文字列しか載らないため、型付きのハンドラーは決して実行されませんでした。ドロップされた名前の唯一の源である `DataTransfer.files` もその経路にはありません。取り除くのが判断でした。果たせないドロップを誘うハイライトはコンポーネントが満たせない手段を宣伝することになり、ブラウザのデフォルト（ドロップされたファイルへ移動する）のほうがまだ正直です。だからこそ `FileUploadStatus::Dragging` と `.hk-file-upload-dragging` の規則は到達不能であり、デフォルトの文言が今も「Click or drag file to upload」と言っているのです。

報告の経路は 1 つの `ChangeEvent` です。値はカンマで分割され、トリムされて絞り込まれ、プレビューのリストが保存されるのと同じタイミングで `Vec<String>` として `on_files` に渡されます。値が空の change はすぐに戻ります。何も記録されず、何も報告されません。

```hikari rust
rsx! {
    div { style: "max-width:420px",
        FileUpload {
            upload_text: "Attach the signed pages".to_string(),
            multiple: true,
            show_preview: false,
        }
    }
}
```

`show_preview: false` ではボックスはグリフと 1 行だけを保ちます。独自のリストをコンポーネントの外に置くときの形です。

インタラクションと置き換え

このページで示せるインタラクティブなものはありません。このコンポーネントには Vue の半分が**なく**、Rust のスナップショットは何も実行しないので、ここに TSX のフェンスを置いてもコンパイル対象がありません。知っておくべき挙動は `change` の経路です。操作者がボックスを押すと（透明な入力がそれを覆っています）、ブラウザがピッカーを開き、change の値が偽のパスとして届き、コンポーネントは葉の名前ではなくその生の文字列を報告します。`[D]` [HkFileField](./file-field.md) は同じ領域をよりよくカバーします。偽のパスから葉の名前を復元し（`picked_files_from_change_value`）、キャプションとメッセージ行を描き、クリアボタンと選択の要約を提供し、Vue でもミラーされています。

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        FileUpload {
            upload_text: "Legacy zone".to_string(),
        }
        FileField {
            id: Some("replacement".to_string()),
            label: Some("Replacement".to_string()),
            hint: Some("The mirrored field: caption, message line, clear button.".to_string()),
            accept: Some(".csv,.json".to_string()),
        }
    }
}
```

カードの 2 つ目のボックスは置き換え先を並べたものです。文書化されたフィールドの下に同じ隠されたネイティブ入力があります。

## アクセシビリティ

- ネイティブの `<input type="file">` がインタラクティブな要素です。`opacity: 0` でボックスを覆うよう絶対配置されているので、Tab と Enter、Space でブラウザ自身のファイルピッカーの意味論とともに到達できます。マークアップには `label` 要素もキャプションも `aria-label` もありません。目に見える文言は入力の外側の `<p>` であり、支援技術はそこから名前を得ません。
- 入力が覆う領域は `pointer-events: none` でクリックを入力に保つので、グリフとテキストは別々のターゲットではありません。
- アップロードのグリフはテキストの代替を持たない `Icon` で、プレビューの行はリストの意味論を持たない素の `div` です。
- 文言はコンポーネントが処理しないドロップを約束しており、これは挙動の問題であると同時に言葉の問題でもあります。その約束が重要なら独自の `upload_text` を渡してください。
- エラー、ヒント、処理中の通知はありません。`on_error`、`Uploading`、`Error` は到達不能で、`aria-live` を書くものもありません。

## 関連コンポーネント

- [HkFileField](./file-field.md) — 置き換え先です。ミラーされ、キャプションとメッセージ行とクリアボタンを備えます。
- [HkFilePickerField](./file-picker-field.md) — 値がファイルではなくパスであるとき。
- [HkFileBrowserDialog](./file-browser-dialog.md) — ファイルがリモートのファイルシステムにあるとき。
- [HkInput](./input.md) — 何もアップロードしないときのプレーンテキストのフィールドです。

<!-- api:start -->
## API

### Rust

**プロップ** — `FileUpload`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `multiple` | `bool` | `false` | — |
| `accept` | `String` | `""` | — |
| `max_size` | `usize` | `10485760` | — |
| `show_preview` | `bool` | `true` | — |
| `upload_text` | `String` | `"Click or drag file to upload".to_string()` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `on_files` | `Option<EventHandler<Vec<String>>>` | `None` | — |
| `on_error` | `Option<EventHandler<String>>` | `None` | — |

<!-- api:end -->
