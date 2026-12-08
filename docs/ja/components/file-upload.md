---
title: ファイルアップロード
icon: upload
component:
  layer: layer2
  group: fields
  order: 100
  vue: HkFileUpload
  rust: FileUpload
---

# File Upload

`HkFileUpload`（Vue）と `FileUpload`（Rust）は同じコンポーネントです。透明なネイティブの `<input type="file">` を囲む破線のボックスで、アップロードのグリフ、1 行の文言、そして選ばれた名前の任意のリストを持ちます。ボックスがヒットの領域で、その下の入力がコントロールであり、どちらの半分も持つ挙動は change の経路だけです。押すとブラウザのピッカーが開き、報告される名前は入力の生の値がカンマで分割されたものとして返ります。どちらの半分も同じ 9 つのフィールドを取り、どちらも意図的にドロップを扱いません（「状態と、取り除かれたドロップ」を参照）。

- ボックスがフィールドのように振る舞う必要があるとき（キャプション、メッセージ行、クリアボタン、ピッカーの偽のパスから復元した葉の名前）は [HkFileField](./file-field.md) を手に取ってください。どちらの半分でも本物のフィールドの飾りで同じ入力を覆います。
- 値がファイルではなくパスの文字列なら [HkFilePickerField](./file-picker-field.md) を使ってください。
- ファイルがリモートのファイルシステムにあるなら [HkFileBrowserDialog](./file-browser-dialog.md) を使ってください。

## インポート

```tsx
import { HkFileUpload } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FileUpload, FileUploadStatus
use hikari_components::prelude::*; // FileUploadProps, rsx!, VNode, EventHandler
```

Rust の形は通常の関数 `FileUpload(FileUploadProps { … })` で、`rsx!` の中ではどのフィールドも省略できます。`id` も `label` もメッセージ行も取りません。ボックスの中の文言は `uploadText` / `upload_text` で、報告の経路は `onFiles` / `on_files` と、宣言はされているが使われない `onError` / `on_error` だけです。Vue のつづりは Rust のフィールドのキャメル形です。`maxSize`、`showPreview`、`uploadText`、`onFiles`、`onError` です。

## ボックス、ラッパー、文言

ボックスは `.hk-file-upload`（2px の破線の枠、2rem のパディング、中央寄せの内容）で、全幅を占める `.hk-file-upload-wrapper` の中にあります。`class` と `style` は破線のボックスではなくその **ラッパー** に着くので、ホストのスキンは子孫セレクターでボックスに届きます。中にはアップロードのグリフ、`uploadText` の行、そして `showPreview` がオンで名前が記録されているあいだは名前ごとに 1 つの `.hk-file-upload-file` の行があります。

`accept` はネイティブの入力にそのまま渡される素の文字列（デフォルトは空で、フィルターなしを意味します。どちらの半分にも検証はありません）、`multiple` は入力をそのまま渡します。`maxSize`（デフォルトは 10 MB）はどちらの半分にも宣言され、**決して比較されません**。どちらのコンポーネントもファイルを計測しないので、上限が必要なホストは自分の `onFiles` ハンドラーでそれを確かめます。

デフォルトの文言はクレート自身の英語のリテラル（`"Click or drag file to upload"`）で、どちらの側もカタログのキーではありません。したがって翻訳した `uploadText` を渡すのは呼び出し側の仕事で、その文がそもそもドラッグを約束すべきかも呼び出し側の判断です。

```hikari tsx
import { HkFileUpload } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkFileUpload accept=".csv,.json" multiple uploadText="Click or drag a CSV export" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        FileUpload {
            accept: ".csv,.json".to_string(),
            multiple: true,
            upload_text: "Click or drag a CSV export".to_string(),
        }
    }
}
```

カードは静止した 1 コマなので、プレビューのリストはありません。名前は change のハンドラーが記録するもので、スナップショットはそれを実行しないからです。

## change の経路とプレビューのリスト

透明な入力がボックスを覆います。絶対配置で `opacity: 0`、`cursor: pointer` で、その下の見える領域は `pointer-events: none` なので、ボックスのどこを押しても入力に当たり、ピッカーが開きます。値が届くと、どちらの半分も同じことをします。カンマで分割し、各部分をトリムし、空を落とし、リストを保存し、`onFiles` / `on_files` でそれを報告し、状態を `Success` に設定します。空の値はすぐに戻ります。何も記録されず、何も報告されません。

報告される文字列は入力の `value` に含まれていたものそのものです。ブラウザの偽のパス（一部のプラットフォームでは `C:\fakepath\…`、そうでないところではディレクトリの付いた名前）であり、葉の名前ではありません。名前だけが必要なホストはそれを解析すべきで、[HkFileField](./file-field.md) はその作業を代わりにやってくれます。

```hikari tsx
import { HkFileUpload } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "420px" };
const readout: CSSProperties = { margin: 0, fontSize: "12px", opacity: 0.7 };

export default {
  setup() {
    const reported = ref<string[]>([]);

    return () => (
      <div style={frame}>
        <HkFileUpload
          multiple
          onFiles={(files: string[]) => {
            reported.value = files;
          }}
        />
        <p style={readout}>Reported: {reported.value.length}</p>
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:420px",
        FileUpload {
            multiple: true,
            on_files: Some(EventHandler::new(|files: Vec<String>| {
                let _ = files;
            })),
        }
        p { style: "margin:0;font-size:12px;opacity:0.7", "Reported: 0" }
    }
}
```

Rust の半分はスナップショットなので、ハンドラーは宣言されて一度も呼ばれません。Vue の半分はライブで、ファイルが選ばれると読み出しの値が動きます。

## 状態と、取り除かれたドロップ

`FileUploadStatus` には 5 つの変種、`Idle`（デフォルト）、`Dragging`、`Uploading`、`Success`、`Error` があり、それぞれがボックスの修飾クラス（`.hk-file-upload-dragging`、`-uploading`、`-success`、`-error`）に対応します。どちらのコンポーネントも書き込むのはそのうち 1 つだけで、空でない change が `Success` を設定します。`Dragging`、`Uploading`、`Error`、`onError` / `on_error` は宣言だけされた面で、**どのコード経路も書き込みません** — しかも状態を受け取る prop もありません。フラグは両半分でプライベートなので、ホストが宣言された表面からこれらの状態を動かすことは一切できません。変種と修飾クラスは安定した形を保つために残っています。何かが設定するまでは到達不能として扱ってください。

ドロップの半分はどちらの半分にも意図的にありません。その理由は知っておく価値があります。文言はいまもそれを約束しているからです。かつてボックスは `dragover` / `dragleave` / `drop` を束縛していましたが、ブラウザのグルーはすべての `drag*` イベントを汎用の経路に流し、そのペイロードには型の文字列しか載りません。型付きのハンドラーは決して実行されず、ドロップされた名前の唯一の源である `DataTransfer.files` はその経路にまったく載っていません。ハイライトだけを復活させることは却下されました。果たせないドロップを誘うゾーンは、コンポーネントが満たせないアフォーダンスを宣伝することになり、ドロップを受け入れるならブラウザ自身のデフォルト（ドロップされたファイルへの移動）を飲み込んで、ユーザーのファイルを黙って捨てることになるからです。ファイルの選択はなお動きます。入力の `change` イベントは型付きの経路だからです。

```hikari tsx
import { HkFileUpload } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkFileUpload showPreview={false} uploadText="Choose the signed pages" />
    <HkFileUpload uploadText="Attach the manifest" showPreview />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        FileUpload {
            upload_text: "Choose the signed pages".to_string(),
            show_preview: false,
        }
        FileUpload {
            upload_text: "Attach the manifest".to_string(),
            show_preview: true,
        }
    }
}
```

`showPreview: false` ではボックスはグリフと 1 行だけを保ちます。リストをコンポーネントの外に置くときの形です。

## アクセシビリティ

- ネイティブの `<input type="file">` がインタラクティブな要素です。`opacity: 0` でボックスを覆うので、Tab と Enter、Space でブラウザ自身のファイルピッカーの意味論とともに到達できます。
- どちらの半分のマークアップにも `label` 要素もキャプションも `aria-label` もありません。見える文言は入力の外側の `<p>` なので、支援技術はそのコントロールの **名前を得ません**。ボックスは自前の見える `<label for>` か `aria-label` と組にしてください。
- 覆われた領域は `pointer-events: none` で、押下を入力に保ちます。したがってグリフとテキストは別々のターゲットではありません。
- グリフは装飾です。Vue の半分はそれに `aria-hidden="true"` を付け、Rust の半分は同じクラスとサイズをラベルなしで `Icon` に渡します。プレビューの行はリストの意味論を持たない素の `div` です。
- デフォルトの文言は、コンポーネントが扱わないドロップを約束しています。これは挙動の問題であると同時に言葉の問題でもあります。その約束が重要なら独自の `uploadText` を渡してください。
- エラー、ヒント、処理中のアナウンスはありません。`onError`、`Uploading`、`Error` の変種は到達不能で、`aria-live` を書き込むものもありません。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `multiple` | `Boolean` | `false` | — |
| `accept` | `String` | `""` | — |
| `maxSize` | `Number` | `10485760` | — |
| `showPreview` | `Boolean` | `true` | — |
| `uploadText` | `String` | `"Click or drag file to upload"` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `onFiles` | `Function as PropType<(files: string[]) => void>` | `undefined` | — |
| `onError` | `Function as PropType<(message: string) => void>` | `undefined` | — |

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

## 関連コンポーネント

- [HkFileField](./file-field.md) — キャプション、メッセージ行、クリアボタンを備えた同じ入力です。
- [HkFilePickerField](./file-picker-field.md) — 値がファイルではなくパスであるときのものです。
- [HkFileBrowserDialog](./file-browser-dialog.md) — ファイルがリモートのファイルシステムにあるときのものです。
- [HkInput](./input.md) — 何もアップロードしないときの、プレーンテキストのフィールドです。
