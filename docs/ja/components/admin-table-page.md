---
title: 管理テーブルページ
icon: table-2
component:
  layer: layer3
  group: page-scaffold
  order: 390
  vue: HkAdminTablePage
  rust: AdminTablePage
---

# AdminTablePage

`HkAdminTablePage` は管理画面の一覧を載せる CRUD テーブルページの骨組みです。[PageHeader](./page-header.md)、任意のフィルター周り、読み込み中のスピナー、エラーアラート、空の状態、そして [Table](./table.md) からなり、本体の 3 つの状態はクロスフェードで入れ替わり、全体がページ自身のスクロール進捗ドックに包まれます。**スタイルシートは出荷しません**。純粋な構成であり、見た目は並べたプリミティブから得られます。

- ページが「作成・編集・ページ送りができる一覧」であるときに使います。骨組みが覆わないもの（フィルターのウィジェット、作成と編集のダイアログ、セルごとのレンダラー）はすべてスロットとして渡します。
- 学ぶ価値があるのはエラーのモデルです。`error` は**致命的**な失敗でテーブルを置き換えます。`staleError` は、更新に失敗した後も**画面に残っている行の上に出すバナー**で、失敗した再読み込みが利用者の手元にあったデータを隠すことはありません。2 つは構造上、同時には存在しません。
- ページではなく編集可能なグリッドなら [EditableTable](./editable-table.md)、列より行のほうが読みやすい一覧なら [MasterDetail](./master-detail.md) です。

## インポート

```tsx
import { HkAdminTablePage, type HTableColumn } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AdminTablePage, TableColumn, TableRow, TableReorder
use hikari_components::prelude::*; // AdminTablePageProps, rsx!, VNode
```

`HTableColumn` は `HkAdminTablePage.tsx` に置かれたインターフェースで、バレルの一部です。Rust 側はミラーされたテーブル自身の `TableColumn` / `TableRow` を取ります。`rsx!` の中ではどのプロップも省略できます。`rows` と `columns` が空の組なら空の状態を描画し、これが「まだデータがない」の文書化された形です。

## ヘッダー帯、フィルター、件数の読み取り

`title` は [PageHeader](./page-header.md) を描画し、`subtitle`、`icon`、`dense` をそこへ転送します。`title` が空でも `actions` スロットが埋まっていれば、ヘッダーは右寄せのアクション行だけに縮退します。そのためヘッダーのない骨組みにも作成ボタンの置き場所が残ります。どちらもなければ帯はまったく描画されません。

`countReadout`（既定は true）は「N in total」の読み取りをヘッダーのアクション行の**最も右**、ページ自身のアクションの後に置きます。ページ送りのある一覧の背後にあるサーバーの件数である `total` を優先し、なければ届いた行数にフォールバックします。さらに**0 のときは隠れる**ので、新しく作った一覧が自分の空の状態の隣で「0 in total」をちらつかせることはありません。件数を別の場所に描画するページは `false` にしてください。

`filter` スロットはヘッダーと本体の間、`div.hk-admin-table-page-filter` の中に置かれます。これはコンポーネントのクラスではなくホストに属するクラスなので、余白はホストが自分でスタイリングします。

```hikari tsx
import { HkAdminTablePage, HkSearchInput, type HTableColumn } from "@celestia-island/hikari";

const columns: HTableColumn[] = [
  { key: "name", title: "Model" },
  { key: "provider", title: "Provider" },
  { key: "quota", title: "Quota", align: "right" },
];

const rows = [
  { id: "opus", name: "opus", provider: "island", quota: "1.2M" },
  { id: "sonnet", name: "sonnet", provider: "island", quota: "3.4M" },
  { id: "haiku", name: "haiku", provider: "island", quota: "900k" },
];

export default () => (
  <HkAdminTablePage
    title="Models"
    subtitle="Registered and serving"
    columns={columns}
    rows={rows}
    total={128}
    v-slots={{
      actions: () => <button type="button">Create model</button>,
      filter: () => (
        <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
          <HkSearchInput placeholder="Filter by provider" />
        </div>
      ),
    }}
  />
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Model"),
    TableColumn::new("provider", "Provider"),
    TableColumn::new("quota", "Quota").align(ColumnAlign::Right),
];
let rows = vec![
    TableRow::new(vec!["opus", "island", "1.2M"]).key("opus"),
    TableRow::new(vec!["sonnet", "island", "3.4M"]).key("sonnet"),
    TableRow::new(vec!["haiku", "island", "900k"]).key("haiku"),
];
rsx! {
    AdminTablePage {
        title: "Models".to_string(),
        subtitle: Some("Registered and serving".to_string()),
        icon: None,
        dense: false,
        loading: false,
        error: None,
        stale_error: None,
        columns: columns,
        rows: rows,
        empty_title: String::new(),
        empty_description: None,
        draggable: false,
        manageable: false,
        actions: Some(rsx! { Button { variant: ButtonVariant::Primary, "Create model" } }),
        filter: Some(rsx! {
            div { style: "display:flex;gap:8px;margin-bottom:12px",
                SearchInput { placeholder: Some("Filter by provider".to_string()) }
            }
        }),
        body: None,
        empty_action: None,
        create_modal: None,
        edit_modal: None,
        on_reorder: None,
        on_manage: None,
    }
}
```

Rust 形式には **`total` がなく**、件数の読み取りもありません。そのヘッダー帯はミラーされた `PageHeader` とアクションだけで、それで終わりです。ミラーを使うときに件数を描画するのはホストの仕事です。

## 本体の 3 世代と古いデータのバナー

本体は 5 つの分岐から 1 つを選び、クロスフェードのキーはそれらを 3 つの世代（`error` / `placeholder` / `content`）にまとめます。スピナーから空の状態へはデータの到着であり、アニメーションさせる価値のあるスロットの同一性の変化ではないからです。

| 条件 | 描画されるもの | クロスフェードのキー |
| --- | --- | --- |
| `error` が設定されている | メッセージを持つ `Alert` | `error` |
| `loading` かつ行が**ない** | 中央寄せの `Spinner` | `placeholder` |
| 行がない | 空の状態（`emptyTitle` / `emptyDescription` / `empty-action` スロット） | `placeholder` |
| `body` スロット | `div.hk-admin-table-page-body` の中のホスト独自の複合要素 | `content` |
| それ以外 | `Card`（余白なし）が包む `Table` | `content` |

`loading` が主導権を取るのは**行がない**ときだけです。画面にデータがある状態での更新はテーブルを保ち、代わりにその上へ `staleError` を出します。この 1 つの規則が、ポーリングのたびに空白になるコンソールと、読みやすいままのコンソールを分けます。

```hikari tsx
import { HkAdminTablePage, type HTableColumn } from "@celestia-island/hikari";

const columns: HTableColumn[] = [
  { key: "name", title: "Model" },
  { key: "provider", title: "Provider" },
];

const rows = [
  { id: "opus", name: "opus", provider: "island" },
  { id: "sonnet", name: "sonnet", provider: "island" },
];

export default () => (
  <div style={{ display: "grid", gap: "32px" }}>
    <HkAdminTablePage title="Loading, no rows yet" columns={columns} rows={[]} loading />
    <HkAdminTablePage
      title="Refresh failed, data still on screen"
      columns={columns}
      rows={rows}
      staleError="The last refresh failed; showing the previous result."
    />
    <HkAdminTablePage
      title="Hard failure"
      columns={columns}
      rows={rows}
      error="The roster could not be loaded."
    />
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Model"),
    TableColumn::new("provider", "Provider"),
];
let rows = vec![
    TableRow::new(vec!["opus", "island"]).key("opus"),
    TableRow::new(vec!["sonnet", "island"]).key("sonnet"),
];
rsx! {
    div { style: "display:grid;gap:32px",
        AdminTablePage {
            title: "Loading, no rows yet".to_string(),
            subtitle: None,
            icon: None,
            dense: false,
            loading: true,
            error: None,
            stale_error: None,
            columns: columns.clone(),
            rows: Vec::new(),
            empty_title: String::new(),
            empty_description: None,
            draggable: false,
            manageable: false,
            actions: None,
            filter: None,
            body: None,
            empty_action: None,
            create_modal: None,
            edit_modal: None,
            on_reorder: None,
            on_manage: None,
        }
        AdminTablePage {
            title: "Refresh failed, data still on screen".to_string(),
            subtitle: None,
            icon: None,
            dense: false,
            loading: false,
            error: None,
            stale_error: Some("The last refresh failed; showing the previous result.".to_string()),
            columns: columns.clone(),
            rows: rows.clone(),
            empty_title: String::new(),
            empty_description: None,
            draggable: false,
            manageable: false,
            actions: None,
            filter: None,
            body: None,
            empty_action: None,
            create_modal: None,
            edit_modal: None,
            on_reorder: None,
            on_manage: None,
        }
        // `error` wins the whole body: the stale banner never renders
        // beside it, because its precondition (rows on screen) is exactly
        // what this branch removes.
        AdminTablePage {
            title: "Hard failure".to_string(),
            subtitle: None,
            icon: None,
            dense: false,
            loading: false,
            error: Some("The roster could not be loaded.".to_string()),
            stale_error: None,
            columns: columns,
            rows: rows,
            empty_title: String::new(),
            empty_description: None,
            draggable: false,
            manageable: false,
            actions: None,
            filter: None,
            body: None,
            empty_action: None,
            create_modal: None,
            edit_modal: None,
            on_reorder: None,
            on_manage: None,
        }
    }
}
```

## 行、キー、並べ替え、行アクションの列

`rowKey`（既定は `"id"`）は、テーブルが行の識別に使うフィールドを指定します。ミラーされたテーブルにはそのようなプロップがありません。Rust の行はキーを自分で持つ（`TableRow::key`）からです。この違いを除けば、両側とも同じ 3 つの挙動をテーブルに転送します。

- `draggable` は左端のグリップ列を追加し、`reorder(from, to)`（`rows` への平坦なインデックス）を発火します。骨組みはそれをそのまま再発火します。
- `manageable` は末尾の ⋯ 列を追加します。Vue は真偽値**または**行ごとの判定関数（`HkRowManageGate`）を受け付けます。Rust は真偽値を取り、行ごとの判定は `TableRow::manage` に乗ります。関数プロップを `PartialEq` なプロップのフィールドにはできないからです。イベントも異なり、Vue は `(row, opener)` を、Rust は解決済みの行キーを渡します。
- `cell-<key>` スロットがテーブルに渡るのは Vue だけです。ミラーされたテーブルは**テキストセル**を描画するので、Rust のページにはセルごとのスロットがありません。独自の複合要素が必要なら `body` スロットが逃げ道です。

### 進捗ドック

`progressDock`（既定は true）はページ自身の `HkScrollProgressDock` を本体のクロスフェードの周りにマウントし、テーブルがそれに対して自己登録し、ピルがスクロールするビューポートの上に浮かぶようにします。ドックのゲートはすべてそうであるように、これはセットアップ時に**一度だけ**解決されます。静的に設定し、変えたいときは再マウントで切り替えてください。Rust ミラーにはドックがまったくありません。

```hikari tsx
import { HkAdminTablePage, type HTableColumn } from "@celestia-island/hikari";
import { ref } from "vue";

const columns: HTableColumn[] = [
  { key: "name", title: "Queue" },
  { key: "lag", title: "Lag (s)", align: "right" },
];

const order = ref([
  { id: "ingest", name: "ingest", lag: 2 },
  { id: "render", name: "render", lag: 11 },
  { id: "export", name: "export", lag: 0 },
]);

export default () => (
  <HkAdminTablePage
    title="Queues"
    columns={columns}
    rows={order.value}
    draggable
    onReorder={(from: number, to: number) => {
      const next = [...(order.value ?? [])];
      const [moved] = next.splice(from, 1);
      if (moved) next.splice(to, 0, moved);
      order.value = next;
    }}
    v-slots={{
      "cell-lag": ({ value }: { value: unknown }) => (
        <span style={{ fontVariantNumeric: "tabular-nums" }}>{String(value)}</span>
      ),
    }}
  />
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Queue"),
    TableColumn::new("lag", "Lag (s)").align(ColumnAlign::Right),
];
let rows = vec![
    TableRow::new(vec!["ingest", "2"]).key("ingest"),
    TableRow::new(vec!["render", "11"]).key("render"),
    TableRow::new(vec!["export", "0"]).key("export"),
];
rsx! {
    AdminTablePage {
        title: "Queues".to_string(),
        subtitle: None,
        icon: None,
        dense: false,
        loading: false,
        error: None,
        stale_error: None,
        columns: columns,
        rows: rows,
        empty_title: String::new(),
        empty_description: None,
        draggable: true,
        manageable: true,
        actions: None,
        filter: None,
        body: None,
        empty_action: None,
        create_modal: None,
        edit_modal: None,
        on_reorder: None,
        on_manage: None,
    }
}
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `dense` | `Boolean` | `false` | — |
| `loading` | `Boolean` | `false` | — |
| `error` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `staleError` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `rows` | `Array as PropType<readonly HkTableRow[]>` | — | ✓ |
| `columns` | `Array as PropType<HTableColumn[]>` | — | ✓ |
| `rowKey` | `String` | `"id"` | — |
| `emptyTitle` | `String` | `""` | — |
| `emptyDescription` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `draggable` | `Boolean` | `false` | — |
| `manageable` | `[Boolean, Function] as PropType<HkRowManageGate>` | `false` | — |
| `total` | `Number` | `undefined` | — |
| `countReadout` | `Boolean` | `true` | — |
| `progressDock` | `Boolean` | `true` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `reorder` | `number, number` |
| `manage` | `Record<string, unknown>, HTMLElement` |

### Rust

**プロップ** — `AdminTablePage`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `title` | `String` | `""` | The page title; empty hides the page header (see `AdminTablePageProps::actions`). |
| `subtitle` | `Option<String>` | `None` | Secondary line under the title (forwarded to `PageHeader`). |
| `icon` | `Option<Element>` | `None` | Leading glyph node inside `span.hk-page-header-icon` (Vue: the `icon` Component prop). |
| `dense` | `bool` | `false` | Compact page header (`hk-page-header-dense`). |
| `loading` | `bool` | `false` | A fetch is in flight. |
| `error` | `Option<String>` | `None` | The hard failure: replaces the table entirely. |
| `stale_error` | `Option<String>` | `None` | A refresh failed while rows are still on screen: a banner ABOVE them. |
| `rows` | `Vec<TableRow>` | `[]` | The rows (see the header delta: the mirrored table's positional shape). |
| `columns` | `Vec<TableColumn>` | `[]` | The columns. |
| `empty_title` | `String` | `""` | The empty state's heading; `""` falls back to the i18n default. |
| `empty_description` | `Option<String>` | `None` | The empty state's supporting copy. |
| `draggable` | `bool` | `false` | Left grip column with drag-to-reorder (forwarded to the table). |
| `manageable` | `bool` | `false` | Trailing row-actions column (the per-row verdict rides `TableRow::manage`). |
| `actions` | `Option<Element>` | `None` | Page header actions (e.g. a "Create" button). |
| `filter` | `Option<Element>` | `None` | Filter chrome (HkFilterBar) between the header and the table. |
| `body` | `Option<Element>` | `None` | Replaces the default table card wholesale (card-list rosters, multi-table compounds); the loading / error / empty generations still come from the scaffold. |
| `empty_action` | `Option<Element>` | `None` | Action inside the empty state (Retry, …). |
| `create_modal` | `Option<Element>` | `None` | Create dialog, rendered after the table. |
| `edit_modal` | `Option<Element>` | `None` | Edit dialog, rendered after the table. |
| `on_reorder` | `Option<EventHandler<TableReorder>>` | `None` | Fires with Vue's `reorder(from, to)` payload. |
| `on_manage` | `Option<EventHandler<String>>` | `None` | Fires with the resolved row key when a ⋯ trigger is pressed (Vue: `manage(row, opener)`). |

<!-- api:end -->

## アクセシビリティ

- ページのヘッダーはミラー／インスタンス化された [PageHeader](./page-header.md) を通じた `h1` なので、骨組みはページに最上位の見出しをちょうど 1 つ与えます。タイトルのない骨組みが既定の形ではなくアクション行専用なのは、そのためです。
- 本体の 3 世代はクロスフェードで入れ替わり、どれもライブリージョンではありません。フォーカスが別の場所にある間に読み込みが終わっても、**それは読み上げられません**。到着をアナウンスする必要があるホストは、その隣に自前の `role="status"` の内容を置いてください。
- エラーと古いデータのアラートは `HkAlert` / `Alert` を通じて描画されます。可視テキストを持つので、それ自体が到達可能にするチャネルです。バナーへのフォーカス移動はありません。
- 空の状態（`HkEmptyState`、`boxed`）は解決された `emptyTitle`（なければローカライズされた「No data」）と `emptyDescription` を持ちます。そこから抜け出す唯一の道は `empty-action` スロットのアクションなので、本物のボタン（Retry、Create など）を渡してください。
- テーブル自体は [Table](./table.md) です。列見出しの意味論、クリックでの並べ替えのトグル、行アクションのトリガーはすべてそのコンポーネントの契約であり、骨組みはそれらを追加も上書きもしません。

## 関連コンポーネント

- [Table](./table.md) — 既定の本体が包むグリッドであり、列・選択・並べ替えの挙動を調べる場所です。
