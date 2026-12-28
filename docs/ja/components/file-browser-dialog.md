---
title: ファイルブラウザーダイアログ
icon: folder-search
component:
  layer: layer2
  group: fields
  order: 90
  vue: HkFilePicker
  rust: FileBrowserDialog
---

# File Browser Dialog

`HkFileBrowserDialog` はファイルピッカーファミリーのリモート側の半分です。`RemoteFsAdapter` の背後のファイルシステムを閲覧する幅広のダイアログで、パスのコピーボタン付きのパンくずのパスバー、クイックリンクのチップ、ファイル管理の操作を並べたツールバー、リスト/グリッドのレイアウト切り替え、拡張子の種類のフィルター、そしてキャンセル / 確定の footer を備えます。データ源はアダプターだけであり、内部で偽装されるものはありません。

- 値が**リモート**のパスであるときに使います。サーバー側のディレクトリツリー、オブジェクトストアの一覧、別マシンの共有などで、操作者は入力するのではなくそこへ移動しなければなりません。
- 通常は手でマウントしません。[HkFileField](./file-field.md) がリモートモードでマウントし、[HkFilePickerField](./file-picker-field.md) が `remote` バックエンドとしてマウントします。トリガーが別の場所にあるときや、フィールドに包まずにダイアログの `confirm` のペイロードが欲しいときに直接マウントしてください。
- 実際の `File` オブジェクトのローカルなブラウザーピッカーには [HkFileField](./file-field.md) を使ってください。ダイアログの Rust の形式は下で文書化しており、読んで選ぶだけの面です。

## インポート

```tsx
import { HkFileBrowserDialog, type RemoteFsAdapter, type RemoteFileEntry } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FileBrowserDialog, FileBrowserLayout, FileBrowserGridSize, FileQuickLink,
                                   // RemoteFileEntry, RemoteEntryKind, PickedFile
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust の形式は通常の関数 `FileBrowserDialog(FileBrowserDialogProps { … })` です。`rsx!` の中ではどのプロップも省略でき、閉じた状態のデフォルトでは何も描画しません。`[D]` ファミリーで最大の差分がここにあります。**アダプターはなくなり**、ホストが一覧を供給します。Vue は `RemoteFsAdapter` を取り、自身の状態で `adapter.list(path)` を await します。tairitsu はホストの promise を await できないので、一覧は取得の状態（`loading`、`load_error`）とともに `entries` として届き、Vue の内部状態（`currentPath`、`selected`、`viewMode`、`filterExt`）はそれぞれ制御されたプロップになり、`on_navigate`、`on_selection_change`、`on_view_mode_change`、`on_filter_change` を通じて報告されます。したがって Vue の open ウォッチャーによるセッションのリセットもホストの仕事になります。ミラーがプロップをリセットすることはありません。

閲覧: パスバー、クイックリンク、レイアウト、そしてピック自体

アダプターの契約は必須の 1 つのメソッド `list(path)` で、正規化された `path` とその `entries` を返します。`mkdir` / `rename` / `copy` / `move` は任意で、対応するハンドラーが存在するまで各ツールバーの操作は無効のままなので、読み取り専用のホストは読み取り専用のブラウザーになります。項目はディレクトリが先、次に名前順で並びます。ディレクトリの行はそこへ移動し、ファイルの行はそれを選択します（`multiple` では切り替え、単一選択では 2 度目のクリックで解除されます）。ファイルのダブルクリックはそれを単独で確定して閉じ、複数選択のモードでも同じです。

`pickDirectory` はダイアログ全体をフォルダーの選択器に変えます。行は移動だけを行い、確定は現在一覧にあるディレクトリを返し、その葉の名前が表示名になります（`/` は `/` のままです）。`accept` は種類のフィルターの初期値を与え、その拡張子がフィルターの選択肢になり、ファイルは選ばれた拡張子で終わらねばなりませんが、ディレクトリは常に通ります。`quickLinks` はワンクリックで移動するブックマークのチップで、パスバーのコピーボタンは現在のパスをトースト付きでクリップボードに書き込みます。

```hikari tsx
import { HkFileBrowserDialog, type RemoteFsAdapter } from "@celestia-island/hikari";
import { ref } from "vue";

const files = [
  { name: "reports", kind: "dir" as const },
  { name: "contract.pdf", kind: "file" as const, size: 820_000 },
];

const adapter: RemoteFsAdapter = {
  list: async (path: string) => ({ path, entries: files }),
};

const open = ref(true);

export default () => (
  <HkFileBrowserDialog
    modelValue={open.value}
    adapter={adapter}
    title="Attach a document"
    accept=".pdf,.csv"
    multiple
    onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    onConfirm={() => {}}
  />
);
```

```hikari rust
let entries = vec![
    RemoteFileEntry { name: "reports".to_string(), kind: RemoteEntryKind::Dir, ..Default::default() },
    RemoteFileEntry { name: "contract.pdf".to_string(), kind: RemoteEntryKind::File, size: Some(820_000), ..Default::default() },
];
rsx! {
    FileBrowserDialog {
        open: true,
        title: Some("Attach a document".to_string()),
        current_path: "/srv/data".to_string(),
        entries: entries,
        multiple: true,
        accept: Some(".csv,.pdf".to_string()),
        selected: vec!["contract.pdf".to_string()],
    }
}
```

どちらのカードも静止画です。Vue のものは描画時に実際にアダプターを通じて一覧を取り、Rust のものは渡された一覧を `contract.pdf` がすでに選択された状態で描き、何も実行しません。スナップショットは行のハンドラーを実行しないからです。Rust のスナップショットの種類のフィルターは、`All`、`.csv`、`.pdf` を持つネイティブの `<select>` です。

Rust の部分集合: 読んで選ぶ、ホスト駆動

ミラーは閲覧の面（パンくず、チップ、ツールバー、行またはタイル、スピナー、再試行付きのエラーの帯、空のヒント、footer）を保ち、ファイル管理の操作を落とします。切り取り、コピー、貼り付け、名前の変更はそれぞれ、非同期のアダプターの変更と準備の状態（クリップボードの項目、インラインの名前変更のプロンプトとその検証）を必要とするためです。項目の領域は読み取り専用のままで、常に使える更新の操作だけが残ります。種類のフィルターは同じフィルターの箱の中のネイティブの `<select>` に劣化します。ミラーされた `Select` はさらに 2 つの制御されたプロップを必要とするからです。パスのコピーはクリップボードを書かなくなり、`on_copy_path` を通じてパスを報告し、あなたのホスト（とそのトースト）が決めます。

`formatModified` もローカライズできません。Vue はエポックミリ秒を `formatDateTime` で描画し、ミラーはあなたの文字列をそのまま通すので、表示用の文字列を渡してください。トーストなしの飾りからの取り消しはミラーされた [HkModal](./modal.md) に乗ります。✕、オーバーレイ、Escape はすべて `on_close` に行き着き、`on_close` が配線されていないときは枠がまったく閉じられません。

```hikari rust
let entries = vec![
    RemoteFileEntry { name: "reports".to_string(), kind: RemoteEntryKind::Dir, ..Default::default() },
    RemoteFileEntry { name: "contract.pdf".to_string(), kind: RemoteEntryKind::File, size: Some(820_000), ..Default::default() },
];
rsx! {
    FileBrowserDialog {
        open: true,
        pick_directory: true,
        title: Some("Choose the export folder".to_string()),
        current_path: "/srv/exports/2026-12".to_string(),
        entries: entries,
        quick_links: vec![FileQuickLink { label: "Exports".to_string(), path: "/srv/exports".to_string() }],
    }
}
```

ここでは footer の文言がフォルダー用（「Choose this folder」）に切り替わり、確定ボタンは何も選択されていない状態で有効になります。一覧にあるフォルダーが答えだからです。最初のカードの確定は、代わりに `selected` プロップによって有効になります。

インタラクション

ダイアログは Vue でも完全に制御されています。`modelValue` が唯一の開閉状態で、✕、オーバーレイ、Escape、キャンセルはいずれも 1 つの `update:modelValue` の経路を通じて `false` を emit します。確定は `{ name, path, size }` の項目とともに `confirm` を emit し、自分自身を閉じます。フォルダーのピックは 1 つの項目を emit します。

```hikari tsx
import { HkFileBrowserDialog, type RemoteFsAdapter } from "@celestia-island/hikari";
import { ref } from "vue";

const tree: Record<string, { name: string; kind: "file" | "dir"; size?: number }[]> = {
  "/": [{ name: "srv", kind: "dir" }],
  "/srv": [{ name: "exports", kind: "dir" }, { name: "contract.pdf", kind: "file", size: 820_000 }],
  "/srv/exports": [{ name: "2026-12", kind: "dir" }],
  "/srv/exports/2026-12": [{ name: "atlas.zip", kind: "file", size: 12_000_000 }],
};

const adapter: RemoteFsAdapter = {
  list: async (path: string) => ({ path, entries: tree[path] ?? [] }),
};

const open = ref(true);
const picked = ref("nothing yet");

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button type="button" onClick={() => { open.value = true; }}>Open browser</button>
    <p style={{ margin: 0, fontSize: "12px" }}>Picked: {picked.value}</p>
    <HkFileBrowserDialog
      modelValue={open.value}
      adapter={adapter}
      title="Attach a document"
      initialPath="/srv"
      accept=".pdf,.zip"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onConfirm={(files) => { picked.value = files.map((file) => file.path).join(", "); }}
    />
  </div>
);
```

そのループの Rust 側は、渡されたプロップそのものです。`current_path`、`entries`、`selected`、`loading`、`load_error` はホストの状態で、`on_navigate` / `on_selection_change` / `on_confirm` で書き戻されます。静止したフレームはそれらのどれも実行しないので、カードは渡した状態を示します。

## アクセシビリティ

- ダイアログはミラーされた `Modal` の枠です。`role="dialog"`、`aria-modal="true"` を持ち、アクセシブル名は `title` からローカライズされた「Browse files」/「Browse folders」にフォールバックします。Vue はさらに Tab を閉じ込め、開くとフォーカスを移し、閉じると復元します。`[D]` Rust の枠はフォーカス管理を備えていないので、ホストが自分でフォーカスを置き、復元する必要があります。
- パスバーは `<nav aria-label="Current path">` で、その祖先はボタン、現在のセグメントは `<span data-current>` です。パスのコピーボタンは「Copy path」と名付けられています。
- ファイルの各行は `aria-pressed` を持つ本物のボタンなので、スクリーンリーダーは選択の状態を通知します。列の見出しは `aria-hidden="true"` で、値は各行とともに運ばれます。
- Vue ではツールバーの操作は `aria-label` 付きのボタン（`title` はマウスのユーザー向けに名前を写しています）で、レイアウトの切り替えはアイコン専用の `role="radiogroup"` で、各項目は `aria-checked` を持ちホバーツールチップで名前を担います。`[D]` Rust のツールバーが運ぶのは更新だけで、その種類のフィルターは「All」とラベル付けされたネイティブの `<select>` です。`HkSelect` ではなく素のフォームのコントロールです。
- 名前変更のプロンプトは Enter と Escape を飲み込み、モーダルの Escape で閉じる処理に届きません。このプロンプトを持つのは Vue だけで、Rust のダイアログはファイル管理の操作をミラーしないからです。
- 読み込みの失敗は再試行ボタン付きの `role="alert"` の帯です。ダイアログがフォーカスの移動なしに自分を通知する唯一の場所です。

## 関連コンポーネント

- [HkFileField](./file-field.md) — リモートモードでこのダイアログをマウントする、項目を扱うフィールドです。
- [HkFilePickerField](./file-picker-field.md) — `remote` バックエンドがこのダイアログをマウントする、パスのフィールドです。
- [File Upload](./file-upload.md) — 対象がローカルのファイルであるときの、両半分にある素の破線ピッカーボックスです。
- [HkModal](./modal.md) — 両方の実装がこの面を中に入れるウィンドウの枠です。
- [HkInput](./input.md) — 閲覧を必要としないパス用のプレーンテキストのフィールドです。
- [HkSliderField](./slider-field.md) — ダイアログへの入力が数値の設定であるときの、フィールドファミリーの箱入りの行です。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `adapter` | `Object as PropType<RemoteFsAdapter>` | — | ✓ |
| `multiple` | `Boolean` | `false` | — |
| `accept` | `String` | `undefined` | — |
| `initialPath` | `String` | `"/"` | — |
| `quickLinks` | `Array as PropType<FileQuickLink[]>` | `() => []` | — |
| `pickDirectory` | `Boolean` | `false` | — |
| `confirmLabel` | `String` | `undefined` | — |
| `cancelLabel` | `String` | `undefined` | — |
| `viewMode` | `String as PropType<FilePickerViewMode>` | `undefined` | — |
| `defaultViewMode` | `String as PropType<FilePickerViewMode>` | `"list"` | — |
| `gridSize` | `String as PropType<FilePickerGridSize>` | `undefined` | — |
| `defaultGridSize` | `String as PropType<FilePickerGridSize>` | `FILE_PICKER_DEFAULT_GRID_SIZE` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `boolean` |
| `confirm` | `ConfirmedFile[]` |
| `update:viewMode` | `FilePickerViewMode` |
| `update:gridSize` | `FilePickerGridSize` |

### Rust

**プロップ** — `FileBrowserDialog`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`, required). |
| `title` | `Option<String>` | `None` | Header title; falls back to the localized default. |
| `current_path` | `String` | `"/".to_string()` | The directory currently listed (Vue: internal `currentPath`, seeded by `initialPath`). |
| `entries` | `Vec<RemoteFileEntry>` | `[]` | The listing, fetched by the host (see the header delta on the adapter). |
| `loading` | `bool` | `false` | Busy flag while the host fetches (Vue: `loading`). |
| `load_error` | `Option<String>` | `None` | Last lister failure message; `None`/empty = healthy (Vue: `loadError`). |
| `selected` | `Vec<String>` | `[]` | Selected entry NAMES (Vue: internal `Set`); directories never select. |
| `multiple` | `bool` | `false` | Allow multi-selection (a file click toggles instead of replacing). |
| `accept` | `Option<String>` | `None` | Native accept string driving the type filter (`.csv,.json`). |
| `filter_ext` | `String` | `""` | Active type filter: `""` = All, otherwise an extension (`.csv`). |
| `view_mode` | `FileBrowserLayout` | `FileBrowserLayout::List` | Entries layout (Vue: `viewMode` — the controlled list/grid switch). |
| `default_view_mode` | `FileBrowserLayout` | `FileBrowserLayout::List` | &#91;carrier&#93; Vue's uncontrolled starting layout (Vue: `defaultViewMode`, default `list`). |
| `grid_size` | `Option<FileBrowserGridSize>` | `None` | &#91;carrier&#93; Vue's controlled grid-size ladder stop (Vue: `gridSize`, default `undefined`). |
| `default_grid_size` | `FileBrowserGridSize` | `FileBrowserGridSize::Medium` | &#91;carrier&#93; Vue's uncontrolled starting grid-size stop (Vue: `defaultGridSize`, default `medium`). |
| `quick_links` | `Vec<FileQuickLink>` | `[]` | Bookmark chips above the toolbar. |
| `pick_directory` | `bool` | `false` | Directory-picking mode: confirm chooses the folder currently listed (entries only navigate) instead of selecting files. |
| `confirm_label` | `Option<String>` | `None` | — |
| `cancel_label` | `Option<String>` | `None` | — |
| `footer_form` | `Option<Element>` | `None` | Extra form fields rendered ABOVE the footer action buttons (Vue: the `#footerForm` slot). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user asks to close (✕ / overlay / Esc / Cancel, and after a confirm). |
| `on_navigate` | `Option<EventHandler<String>>` | `None` | Fired with the requested directory (breadcrumb, chip, or a directory row click). |
| `on_selection_change` | `Option<EventHandler<Vec<String>>>` | `None` | Fired with the whole next selection (a file click). |
| `on_filter_change` | `Option<EventHandler<String>>` | `None` | Fired with the chosen extension filter (or `""` for All). |
| `on_view_mode_change` | `Option<EventHandler<FileBrowserLayout>>` | `None` | Fired with the requested layout. |
| `on_refresh` | `Option<EventHandler<()>>` | `None` | Fired on a Refresh press: the host re-lists the current path. |
| `on_copy_path` | `Option<EventHandler<String>>` | `None` | Fired with the path to copy (the mirror writes no clipboard). |
| `on_confirm` | `Option<EventHandler<Vec<PickedFile>>>` | `None` | Fired with the confirmed files (Vue: the `confirm` emit). |

<!-- api:end -->
- [HkSliderField](./slider-field.md) — 同じ両面の面を持つ、フィールドファミリーの兄弟ページです。
