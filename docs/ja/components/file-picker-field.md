---
title: File Picker Field ファイルピッカーフィールド
icon: folder-open
component:
  layer: layer2
  group: fields
  order: 80
  vue: HkFilePickerField
  rust: FilePickerField
---

# File Picker Field

`HkFilePickerField` は [HkFileField](./file-field.md) のパス値を扱う兄弟です。フォルダーのバッジ、編集可能なテキスト入力、右端に固定された参照ボタンが 1 つの枠線付きボックスに収まり、上にキャプション、下にメッセージ行があります。ファイルフィールドが項目を返すのに対し、こちらは**パスの文字列**を保持し、操作者が手で入力することもできます。

- 値がペイロードではなく場所であるときに使います。ワークスペースのルート、エクスポート先のディレクトリ、設定ファイルのパスなどです。
- Vue 側ではこのフィールドが自分でピッカーを開くことはなく、あなたのバックエンドに開かせます。`backend` を通じて 3 つのバックエンドを指定できます。`hook`（ホストがパスを解決する）、`remote`（アダプター上の同梱の [HkFileBrowserDialog](./file-browser-dialog.md)）、`native`（ブラウザの FS Access のピッカー）です。デフォルトの `auto` は、存在するプロップから hook → remote → native の順に解決します。
- ファイルオブジェクトを伴う実際のファイル選択には [HkFileField](./file-field.md) を、ダイアログだけが必要なら [HkFileBrowserDialog](./file-browser-dialog.md) を使ってください。

## インポート

```tsx
import { HkFilePickerField } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FilePickerField
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust の形式は通常の関数 `FilePickerField(FilePickerFieldProps { … })` です。`rsx!` の中ではどのプロップも省略できます。`[D]` ミラーは 3 つのバックエンドを 1 つのリクエスト経路に畳み込みます。`backend` はまったくミラーされません。各バックエンドはこのホストにできないこと（ホストの promise を await する、非同期のアダプターをマウントする、FS Access API を呼ぶ）を必要とするからです。残るのは同じ DOM で、ホストが持つ任意のピッカーを開くよう求める押下です。`directory` は生き残ります。プレースホルダーの文言を選び、どの種類の対象を求めるのかをホストに伝えるからです。

ディレクトリの対象と、入力されるパス

`directory` はデフォルトで `true` で、2 つのことを決めます。プレースホルダーの文言（「Choose a folder…」か「Choose a file…」）と、Vue のリモートバックエンドではダイアログの `pickDirectory` です。入力自体は `spellcheck="false"` の自由なテキストで、打鍵のたびに値全体を emit します。`mono` はデフォルトで `true` で、ボックスにマーカー（`.hk-file-picker-box[data-mono]`）を公開するだけです。共有のスタイルシートがこれを等幅フォントに使い、パスはコードなので、オフにしない限り有効です。

```hikari tsx
import { HkFilePickerField } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const root = ref("/srv/data/atlas");
const cover = ref("cover.webp");
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkFilePickerField
      label="Data root"
      modelValue={root.value}
      hint="Projects are created under this folder."
      onUpdate:modelValue={(value: string) => { root.value = value; }}
    />
    <HkFilePickerField
      label="Cover image"
      modelValue={cover.value}
      directory={false}
      placeholder="Pick the tile art"
      onUpdate:modelValue={(value: string) => { cover.value = value; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        FilePickerField {
            model_value: "/srv/data/atlas".to_string(),
            id: Some("root-path".to_string()),
            label: Some("Data root".to_string()),
            hint: Some("Projects are created under this folder.".to_string()),
        }
        FilePickerField {
            model_value: "cover.webp".to_string(),
            directory: false,
            id: Some("cover-file".to_string()),
            label: Some("Cover image".to_string()),
            placeholder: Some("Pick the tile art".to_string()),
        }
    }
}
```

Rust のカードは静止したフレームです。どちらの入力も `model_value` を表示し、1 つ目はフォルダーの文言が有効で、2 つ目はカスタムのプレースホルダーがその文言より優先されます。参照ボタンに注目してください。ミラーは `on_browse` ハンドラーが配線されていないときにそれを無効にし、このフェンスのどちらのフィールドも配線していないので、両方とも無効で描画されます。それが文書化されたゲートで、ホストが開くものを持った時点でボタンが有効になります。

バックエンド、参照のゲート、ダイアログ

Vue では参照の押下が解決済みのバックエンドを実行します。`hook` は `pick()` を await し、返った文字列が真ならそれを書き戻します。`remote` は [HkFileBrowserDialog](./file-browser-dialog.md) を開き、確定した項目の `path` を書き込みます。`native` は `showDirectoryPicker` / `showOpenFilePicker` を呼び、ハンドルの葉の名前しか読めません。相対の対象には十分ですが絶対パスには使えないので、インストーラーは hook を使います。閉じられたネイティブのピッカーは黙って飲み込まれます。

参照ボタンは、フィールドが無効なとき、**または**解決されたバックエンドが動けないとき（`canBrowse`）に無効になります。`pick` のない hook と、`adapter` のないリモートバックエンドがこれにあたります。ミラーは「バックエンドがある」の代わりに `on_browse` を置いて、まったく同じゲートを保っています。

```hikari tsx
import { HkFilePickerField } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkFilePickerField
      label="Export folder"
      modelValue="/srv/exports/2026-12"
      directory
      onUpdate:modelValue={() => {}}
    />
    <HkFilePickerField
      label="Manifest"
      modelValue="auto"
      directory={false}
      error="Point at a real file before saving."
      onUpdate:modelValue={() => {}}
    />
    <HkFilePickerField label="Locked by policy" modelValue="/var/lib/atlas" disabled mono={false} onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        FilePickerField {
            model_value: "/srv/exports/2026-12".to_string(),
            id: Some("export-folder".to_string()),
            label: Some("Export folder".to_string()),
            on_browse: Some(EventHandler::new(|_: ()| {})),
        }
        FilePickerField {
            model_value: "auto".to_string(),
            directory: false,
            id: Some("manifest".to_string()),
            label: Some("Manifest".to_string()),
            error: Some("Point at a real file before saving.".to_string()),
        }
        FilePickerField {
            model_value: "/var/lib/atlas".to_string(),
            disabled: true,
            mono: false,
            id: Some("locked".to_string()),
            label: Some("Locked by policy".to_string()),
        }
    }
}
```

最初の Rust のフィールドだけが参照ボタンを有効で描画します。`on_browse` を持つ唯一のものだからです。他の 2 つは、ゲートが持つ 2 つの異なる理由（経路がない、フィールドが無効）で無効になっています。

インタラクション

入力も参照も同じプロップに行き着きます。Vue のカードはパスを `ref` に保ち、下の `pick` のフックが本物のホストのダイアログの代わりをするので、参照を押すとコンポーネント自身のダイアログを一切介さずにパスがフィールドへ直接書き込まれます。

```hikari tsx
import { HkFilePickerField } from "@celestia-island/hikari";
import { ref } from "vue";

const path = ref("/srv/data/atlas");

const pick = (): Promise<string | null> =>
  Promise.resolve("/srv/data/atlas/_incoming");

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "420px" }}>
    <HkFilePickerField
      label="Destination"
      modelValue={path.value}
      backend="hook"
      pick={pick}
      onUpdate:modelValue={(value: string) => { path.value = value; }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>Value: {path.value || "empty"}</p>
  </div>
);
```

Rust の経路も同じ 2 つの書き込みです。`oninput` がフィールドのテキスト全体を運び、`on_browse` が押下を報告し、ホストが自分のピッカーを開いて答えを `model_value` を通じて書き戻します。ミラーの内部でパスを保持するものはありません。

## アクセシビリティ

- キャプションは入力を指す本物の `<label>` です。Vue は `id` が省略されたとき `useId()` で id を生成します。`[D]` ミラーは `id` を渡したときにだけ `for` を書くので、キャプションをプログラム的に束縛する必要があるときは必ず渡してください。
- フォルダーのバッジは `aria-hidden="true"` の装飾です。キャプションとプレースホルダーがすでに言っていることを繰り返すだけであり、フィールドの名前は依然としてラベルから来ます。
- 参照ボタンはクレート標準のボタン（ghost、small）で、i18n の文言 `hikari::filePicker.browse`（「Browse…」）を描画します。入力のすぐ後の Tab 順にあるキーボードで到達できるコントロールであり、無効な状態はピッカーが使えないことをスクリーンリーダーのユーザーに伝えます。
- `error` と `hint` は 1 つの段落のクラスを共有し、エラーの変種が `data-error` を帯びます。どちらもライブリージョンではないので、変化時にメッセージを通知する必要があるなら独自の `aria-describedby` を配線してください。
- 入力は `spellcheck="false"` を保ち、語ではないパスにブラウザが赤線を引くのを止めます。

## 関連コンポーネント

- [HkFileField](./file-field.md) — 項目を扱う兄弟で、パスの文字列ではなくファイルオブジェクトを使います。
- [HkFileBrowserDialog](./file-browser-dialog.md) — `remote` バックエンドがマウントするリモート閲覧の面です。
- [File Upload (legacy)](./file-upload.md) — ネイティブのファイル入力の周りの、旧式の Rust の破線ドロップゾーンです。
- [HkInput](./input.md) — バッジも参照ボタンも不要なときのプレーンテキストのフィールドです。
- [HkSliderField](./slider-field.md) — 中に生きたコントロールを持つ箱入りの行で、パスではなく数値の値向けです。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `backend` | `String as () => FilePickerBackend` | `"auto"` | — |
| `directory` | `Boolean` | `true` | — |
| `pick` | `Function as PropType<FilePickerHook>` | `undefined` | — |
| `adapter` | `Object as () => RemoteFsAdapter` | `undefined` | — |
| `quickLinks` | `Array as () => FileQuickLink[]` | `() => []` | — |
| `initialPath` | `String` | `"/"` | — |
| `dialogTitle` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `mono` | `Boolean` | `true` | — |
| `id` | `String` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**プロップ** — `FilePickerField`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | The current path (Vue: `modelValue`, default `""`). |
| `directory` | `bool` | `true` | Directory target (Vue default `true`): picks the placeholder copy and is the host's `pick_directory` hint for its own dialog. |
| `label` | `Option<String>` | `None` | Caption above the box (Vue: `label`). |
| `placeholder` | `Option<String>` | `None` | Input placeholder; falls back to the localized default. |
| `hint` | `Option<String>` | `None` | Secondary message line, shown only without an error. |
| `error` | `Option<String>` | `None` | Error ink + message line; wins over `hint`. |
| `disabled` | `bool` | `false` | — |
| `mono` | `bool` | `true` | Render the path in the mono face (Vue: `mono`, default `true`). |
| `id` | `Option<String>` | `None` | Input id and the caption's `for` target (Vue generates one). |
| `oninput` | `Option<EventHandler<String>>` | `None` | Fires with the new path text as the operator types (Vue: `update:modelValue`, which reads `target.value` — the convention the crate's other field mirrors use). |
| `on_browse` | `Option<EventHandler<()>>` | `None` | Fires on a Browse press: the host opens its picker / mounts the browser dialog (see the header delta). |

<!-- api:end -->
- [HkSliderField](./slider-field.md) — 同じ両面の面を持つ、フィールドファミリーの兄弟ページです。
