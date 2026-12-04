---
title: File Field ファイルフィールド
icon: file
component:
  layer: layer2
  group: fields
  order: 70
  vue: HkFileField
  rust: FileField
---

# File Field

`HkFileField` は目に見えるファイル入力フィールドです。キャプション、枠線付きのボックス、押すと何が起きるかを示すトリガー（ファイル追加のグリフとプレースホルダーまたは現在の選択）、何かを選んだあとのクリアボタン、ボックスの下のメッセージ行、そしてローカルモードでは独自の隠されたネイティブの `<input type="file">` からなります。ホストが裸のファイル入力を描画することはもうありません。

- `modelValue` は選ばれたファイルのリストなので、1 件だけ許す場合も多数（`multiple`）を許す場合もフィールドは同じです。各項目は `name` を持ち、リモートモードではリモートの `path` も持ちます。Vue の項目はローカルで選ばれたときブラウザの `File` も持ちます。
- このフィールドは選択に名前を付けるもので、運搬はしません。Vue は `File` オブジェクトを渡し、FileUpload（旧式、[File Upload (legacy)](./file-upload.md) を参照）は破線のクリック/ドロップゾーンを描き、操作者が入力もできるパスの文字列は [HkFilePickerField](./file-picker-field.md) のものです。
- リモートファイルシステム上のフォルダーツリーには、このフィールドのリモートモードが [HkFileBrowserDialog](./file-browser-dialog.md) 自体をマウントします。

## インポート

```tsx
import { HkFileField, type PickedFile } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FileField, FileFieldMode, PickedFile
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust の形式は通常の関数 `FileField(FileFieldProps { … })` です。`rsx!` の中ではどのプロップも省略でき、省略時のデフォルトは Vue と一致します。選択なし、`mode: FileFieldMode::Local`、`multiple: false` です。選択はどちら側でも制御され（Vue は `update:modelValue` を emit し、ミラーは `on_files` を呼びます）、トリガーの押下は別の経路で、Rust では `on_pick` です。`[D]` ヘッダーの差分が明言しているとおり、Vue は独自のピッカー（ネイティブ入力の `click()`、または内部でマウントしたダイアログ）を開きますが、ミラーにはそれができないので、Rust のトリガーは押下を報告するだけで、ホストが持つ任意のピッカーを開きます。

ローカルモード: ネイティブのピッカーと選択の要約

`local` モードでは、押すとフィールド自身の `<input type="file">`（コンポーネントがボックスの中に保持しています）の `click()` を呼びます。この入力は `tabindex="-1"` と `aria-hidden="true"` を備えるので、支援技術も Tab 順もそこに到達しません。目に見えるトリガーがその手段です。change が届くと、Vue は `input.files` をエントリ（`name`、`size`、`file`）に写像し、`multiple` でなければ最初の 1 件を残し、同じファイルを 2 度選んでも再び発火するように入力の値をリセットします。

トリガーのテキストは、何も選ばれていないあいだはプレースホルダーで、選ばれた後は簡潔な要約です。1 件ならその名前をそのまま、複数なら `first +N` です。`accept` はネイティブの入力にそのまま渡ります。ブラウザ自身のフィルターであり、コンポーネントは何も絞り込みません。

```hikari tsx
import { HkFileField, type PickedFile } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const picked = ref<PickedFile[]>([]);
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkFileField
      label="Contract"
      accept=".pdf,.docx"
      hint="PDF or Word, one file."
      modelValue={picked.value}
      onUpdate:modelValue={(value: PickedFile[]) => { picked.value = value; }}
    />
    <HkFileField
      label="Attachments"
      multiple
      placeholder="Choose one or more files…"
      modelValue={[
        { name: "invoice.csv" },
        { name: "contract.pdf" },
        { name: "notes.md" },
      ]}
      onUpdate:modelValue={() => {}}
    />
  </div>
);
```

```hikari rust
let picked = vec![
    PickedFile { name: "invoice.csv".to_string(), size: Some(4_096), ..Default::default() },
    PickedFile { name: "contract.pdf".to_string(), size: Some(820_000), ..Default::default() },
    PickedFile { name: "notes.md".to_string(), ..Default::default() },
];
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        FileField {
            id: Some("contract".to_string()),
            label: Some("Contract".to_string()),
            accept: Some(".pdf,.docx".to_string()),
            hint: Some("PDF or Word, one file.".to_string()),
        }
        FileField {
            model_value: picked,
            multiple: true,
            id: Some("attachments".to_string()),
            label: Some("Attachments".to_string()),
        }
    }
}
```

Rust のカードは静止したフレームです。何も実行されず、トリガーのテキストは現在のプロップのプレーンテキストにスタイルシートのスタイルを加えたものです。

左の空状態のフィールドは欠陥ではありません。静止したフレームには報告すべき change イベントがないからです。`[D]` ミラーではネイティブ入力の `change` が `File` のリストではなくブラウザの偽のパス文字列を報告します。`picked_files_from_change_value` が葉の名前を復元し（`C:\fakepath\a.csv` → `a.csv`、カンマで結合された項目は分割されます）、見えないサイズとパスは落とします。Vue は `input.files` を読み、両方を保ちます。

リモートのパス、状態、メッセージ行

`mode="remote"` は Vue で 3 つのことを変えます。トリガーが `aria-haspopup="dialog"` を帯び、プレースホルダーがリモート用の文言に切り替わり、押すと `quickLinks`、`initialPath`、`dialogTitle` で初期化された `adapter` 上の [HkFileBrowserDialog](./file-browser-dialog.md) が開きます。ダイアログの `confirm` が `{ name, path, size }` としてフィールドの新しい選択になり、外からのクリア（`[]` を書き込むフォームのリセット）もダイアログを閉じます。`adapter` のないリモートフィールドは意図的に不活性です。一覧できないダイアログを開かず、押しても何もしません。

`disabled` はボックスを淡くし、トリガーとネイティブ入力を無効にし、クリアボタンを取り除きます。`error` はボックスを赤くし、メッセージ行の `hint` を置き換えます。どちらも空文字列なら行はまったく描画されません。`required` はキャプションに `*` を加え、コントロールに `required` を公開します。

```hikari tsx
import { HkFileField } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkFileField
      label="Evidence"
      modelValue={[{ name: "/srv/data/receipt.pdf", path: "/srv/data/receipt.pdf", size: 204_800 }]}
      mode="remote"
      hint="Opens the remote browser."
      onUpdate:modelValue={() => {}}
    />
    <HkFileField label="Signed contract" required modelValue={[]} error="Attach the signed PDF before submitting." onUpdate:modelValue={() => {}} />
    <HkFileField label="Template" disabled placeholder="Set by the workspace" modelValue={[]} onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        FileField {
            model_value: vec![PickedFile {
                name: "/srv/data/receipt.pdf".to_string(),
                path: Some("/srv/data/receipt.pdf".to_string()),
                size: Some(204_800),
            }],
            mode: FileFieldMode::Remote,
            id: Some("evidence".to_string()),
            label: Some("Evidence".to_string()),
            hint: Some("Opens the remote browser.".to_string()),
        }
        FileField {
            id: Some("signed".to_string()),
            label: Some("Signed contract".to_string()),
            required: true,
            error: Some("Attach the signed PDF before submitting.".to_string()),
        }
        FileField {
            id: Some("template".to_string()),
            label: Some("Template".to_string()),
            disabled: true,
            placeholder: Some("Set by the workspace".to_string()),
        }
    }
}
```

インタラクション

Vue のカードは選択を `ref` に保ち、両方の経路に応答します。選ぶとエントリを書き戻し、クリアボタンは空のリストを emit します。フィールドの下の段落は同じ ref を素直に読んでいるだけなので、制御されたプロップが本当に唯一の状態であること、つまりコンポーネント自身は何も状態を持たないことがカードで示されます。

```hikari tsx
import { HkFileField, type PickedFile } from "@celestia-island/hikari";
import { ref } from "vue";

const picked = ref<PickedFile[]>([{ name: "old-invoice.csv" }]);

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "360px" }}>
    <HkFileField
      label="Receipt"
      modelValue={picked.value}
      hint="Press the field to pick, the ✕ to clear."
      onUpdate:modelValue={(value: PickedFile[]) => { picked.value = value; }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>
      Selected: {picked.value.length === 0 ? "nothing" : picked.value.map((file) => file.name).join(", ")}
    </p>
  </div>
);
```

Rust の経路も同じ形です。`on_files` が次の選択（ネイティブの change、またはクリアボタンからの空のリスト）を受け取り、`on_pick` が押下を受け取ります。静止したフレームはどちらも実行しないので、Rust のホストは `model_value` を真実として読み、コールバックを自分の状態へ書き戻します。書き込めるのは 2 つのうち 1 つだけです。ミラーは何も保存しないので、コールバックを無視するホストは古い選択を永遠に表示し続けます。

トリガーを配線する前に知っておく価値のあるソース側の欠陥があります。ミラーのクリアボタンは共有の `IconButton` で、これ自身の `<button>` を描画し、`hk-file-clear` クラスはその内側の要素に渡されます。したがってクリアの手段は、Vue が描くボックスの兄弟のボタンではなく、包まれた形（`span.hk-icon-button-icon > .hk-file-clear`）で届きます。自前の `.hk-file-box > .hk-file-clear` の規則はそれに一致しません。

2 つ目の、より小さなものもあります。現状のマーカーが素の真偽値ではなく属性の**値**として書き込まれます。レンダラーがキーを値のスロットに書き込むので、マークアップは Vue が値を伴わない `data-filled` を書くところで `data-filled="data-filled"` と読まれます。存在セレクター（`[data-filled]`）はどちらでも一致しますが、特定の値を前提にした規則は一致しません。

## アクセシビリティ

- キャプションはトリガーに束縛された本物の `<label>` です。Vue は `id` が省略されたとき `useId()` で id を生成するので、`label` と `for` はそのまま機能します。`[D]` ミラーは `id` を渡したときにだけ `for` を書き込みます。キャプションとトリガーをプログラム的に束縛する必要があるときは、必ず `id` を渡してください。
- トリガーは自身のテキスト（プレースホルダーまたは選択の要約）で名付けられた `<button type="button">` なので、目に見える文言がアクセシブル名になります。`aria-haspopup="dialog"` はリモートモードでのみ emit され、そこでは押すと本当にダイアログが開きます。
- ネイティブの入力は 2 つ目のターゲットではありません。`tabindex="-1"` と `aria-hidden="true"` が Tab 順からもアクセシビリティツリーからも外します。キーボードのユーザーはトリガーとクリアボタンに到達し、どちらも普通のボタンです。
- クリアボタンは i18n キー `hikari::filePicker.fieldClear`（「Clear selection」）で名付けられた `HkIconButton` です。何かが選ばれており、フィールドが有効なあいだだけ存在します。
- `error` はボックスの下の目に見えるテキストで、ライブリージョンではありません。通知が再描画を越えて残る必要があるなら独自の `aria-describedby` と組み合わせ、要件が通知されるようにフィールドには `required` を残してください。

## 関連コンポーネント

- [HkFilePickerField](./file-picker-field.md) — パスの文字列を扱う兄弟で、入力されたパスの周りに同じ飾りを持ちます。
- [HkFileBrowserDialog](./file-browser-dialog.md) — このフィールドがリモートモードでマウントするリモートのブラウザーです。
- [File Upload (legacy)](./file-upload.md) — 旧式の Rust の破線ドロップゾーンです。新しいコードではこのフィールドを優先してください。
- [HkImagePreview](./image-preview.md) — 選ばれたファイルがその場でプレビューすべき画像であるときに使います。
- [HkInput](./input.md) — 同じキャプションとメッセージ行を持つプレーンテキストのフィールドです。
- [HkSliderField](./slider-field.md) — フィールドファミリーのもう 1 つの箱入りの行です。ファイルのトリガーの代わりに生きたスライダーを持ちます。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `modelValue` | `Array as () => PickedFile[]` | `() => []` | — |
| `mode` | <code>String as () =&gt; "local" &#124; "remote"</code> | `"local"` | — |
| `multiple` | `Boolean` | `false` | — |
| `accept` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `required` | `Boolean` | `false` | — |
| `name` | `String` | `undefined` | — |
| `id` | `String` | `undefined` | — |
| `adapter` | `Object as () => RemoteFsAdapter` | `undefined` | — |
| `quickLinks` | `Array as () => FileQuickLink[]` | `() => []` | — |
| `initialPath` | `String` | `"/"` | — |
| `dialogTitle` | `String` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `PickedFile[]` |

### Rust

**プロップ** — `FileField`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `model_value` | `Vec<PickedFile>` | `[]` | The current selection (Vue: `modelValue`, default `[]`). |
| `mode` | `FileFieldMode` | `FileFieldMode::Local` | Which picker the trigger requests (see the header delta). |
| `multiple` | `bool` | `false` | Multi-selection toggle (also the native input's `multiple`). |
| `accept` | `Option<String>` | `None` | Native accept string (`.csv,.json`); omitted when unset. |
| `label` | `Option<String>` | `None` | Caption above the box (Vue: `label`). |
| `placeholder` | `Option<String>` | `None` | Trigger copy while empty; falls back to the localized default. |
| `hint` | `Option<String>` | `None` | Secondary message line, shown only without an error. |
| `error` | `Option<String>` | `None` | Error ink + message line; wins over `hint`. |
| `disabled` | `bool` | `false` | — |
| `required` | `bool` | `false` | Appends the `*` marker to the caption. |
| `name` | `Option<String>` | `None` | `name` for the internal native input (local mode). |
| `id` | `Option<String>` | `None` | Trigger id and the caption's `for` target (Vue generates one). |
| `on_files` | `Option<EventHandler<Vec<PickedFile>>>` | `None` | Fires with the new selection — a pick, a drop, a native change, or an empty vec for the clear button (Vue: `update:modelValue`). |
| `on_pick` | `Option<EventHandler<()>>` | `None` | Fires on a trigger press: the host opens its picker / mounts the browser dialog (see the header delta; Vue opens one internally). |

<!-- api:end -->
