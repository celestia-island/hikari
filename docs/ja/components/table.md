---
title: テーブル
icon: table
component:
  layer: layer2
  group: tables-lists
  order: 10
  vue: HkTable
  rust: Table
---

# Table

`HkTable` はライブラリで唯一のデータグリッドであり、このグループの残りのすべてが乗る土台です。**列のリスト**でテーブルを記述し、**行**の配列を渡します。するとコンポーネントは `div.hk-table-host` → `div.hk-table-wrapper` → `table.hk-table` というシェルを描画し、列ヘッダーは先頭にちょうど 1 回だけ描かれ、ボディは平坦な `<tbody>` ひとつか、グループごとに 1 つずつの `<tbody>`（`sections` モード）になります。それ以外のすべて——チェックボックス列、ドラッググリップ列、末尾の ⋯ 列、クリックソート、インラインセル、空状態——は、この 2 つ組の上に載るオプトインのレイヤーです。

- セルが**編集可能**なグリッドは [HkEditableTable](./editable-table.md) です。これはこのコンポーネントにエディター、削除列、行ごとの検証を足したもので、下で説明するセルスロットを通して差し込みます。
- 列としてより行として読んだほうが自然なレコードの縦リストは [HkCardList](./card-list.md) です。長いリストの件数を数えるスクロールするピルは [HkScrollProgressDock](./scroll-progress-dock.md) です。
- 名簿の上に置くフィルターチップは [HkFilterBar](./filter-bar.md) です。このコンポーネントのマークアップにはフィルター行もページャーもありません。

## インポート

```tsx
import { HkTable, type HkTableRow, type HkTableSection, type HkRowManageGate } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Table, TableColumn, TableRow, TableSize, TableManageMode, SortDirection, SortConfig
use hikari_components::prelude::*; // TableProps, EventHandler, rsx!, VNode
```

Rust の形は通常の関数 `Table(TableProps { … })` で、制御された形の**同じコンポーネント**です。Vue がクロージャの ref に持つ 3 つの状態（`sortKey` / `sortDirection` / `selectedRowKeys`）はプロップ（`sort_column` / `sort_direction` / `selected_keys`）になり、すべての遷移はコールバックから出ていきます。`rsx!` の中では `columns` を除いてどのプロップも省略できます。`SortDirection`、`SortConfig`、`ColumnAlign` はクレートルートからのみ公開されます。プレリュードには**含まれない**ので、これらを名指しするホストはクレートルートからインポートします（上のインポートブロックを参照）。

## 列と行

Vue の列は `{ key, title }` に 7 つの任意フィールドを加えたもの（下の表）で、行の側はライブラリで最も素朴な形です。`rows` は任意のオブジェクトの配列（`HkTableRow = object` なのでインターフェースも使えます。そのインデックス参照はコンポーネントの仕事のままで、`Record<string, unknown>` が渡されるのは外へ出ていくペイロード（`update:selectedRows`、`manage`）だけです）。セルは `row[column.key]` として読み出され、**値はそのまま描画されます**。文字列や数値はそのまま表示され、それ以外は Vue の通常の子要素の規則に従います（`false` / `null` / `undefined` のセルは何も表示しません）。バッジ、チップ、ボタンといった構造化されたものを描画するには、`cell-<key>`スロットでその列を引き継いでください。ペイロードは `{ row, value, index }` で、`index` は現在のボディ内での**表示上の**インデックスです（グループ化モードではセクション内の位置）。

| フィールド | 動作 |
| --- | --- |
| `key` | セルが読み出す行のフィールド。スロット名（`cell-<key>`）でもソートキーでもある |
| `title` | ヘッダーに表示されるラベル |
| `headerLabel` | ヘッダーセルの `aria-label`。表示される `title`（またはなし）と併存する。文書化された用途は、表示ヘッダーを空のままにしたグリフ列や ⋯ 風の列に名前を与えること。テキストを描画することはなく、ソートにも加わらない |
| `width` | ヘッダーセルの `style="width: …"` にそのまま書き込まれる |
| `sortable` | テーブル全体の `sortable` がオフでも、この列のクリックソートを有効にする |
| `align` | `left` / `center` / `right`。ヘッダーとセルの両方にシートの `hk-text-*` ヘルパーを出力する |
| `copyable` | `false` にするとこの列がクリックコピーのレイヤーから外れる（コントロールだけの列、編集可能なプレビュー） |
| `singleLine` | 識別・名前列は 1 行のみ——`width` を超える部分は省略記号で切り詰められ、折り返しません——ホバー時の title には常に完全な値が入ります（切り詰めが不要なときも無害）。`width` と併せてクリップの境界を与えてください。Rust ミラーは列 `width` を完全な宣言（`"width:12rem"`——旧来のパススルー記法）で書いても受け付け、裸値に正規化します。 |
| `minWidth` | `singleLine` 列の下限（ヘッダーとセルの `min-width`）。短い値でも列の可読幅を保ちます |
| `sticky` | `"start"` / `"end"` はこの列を横スクロール領域の**論理**端に固定します（RTL ホストは自動で鏡像）。同じ端に連続する固定列は `width`（`px` 表記のみ）を累積します。`width` には列の最長内容以上の幅を指定してください。**両軸**でスクロールするホスト側のコンテナが必要です（「吸着ヘッダーと固定列」を参照） |

ミラーの行はオブジェクトではなく**位置で対応する文字列セル**です。`TableRow::new(vec!["Ada", "36"])` は列のリストとインデックスで対応し、短い行は末尾のセルを空のまま残すだけです。Vue が行に持つフィールド向けのビルダーが 2 つあります。`.key("…")` が Vue の `rowKey` の値で、`.manage(TableManageMode::Disabled)` が、後述の行アクションの節で切り替える行ごとの判定です。

```hikari tsx
import { HkTable, HkBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };

const columns = [
  { key: "name", title: "Service", width: "40%" },
  { key: "owner", title: "Owner" },
  { key: "latency", title: "p95 (ms)", align: "right" as const, width: "96px" },
  { key: "state", title: "State", headerLabel: "Deployment state", width: "120px" },
];

const rows = [
  { name: "edge-proxy", owner: "ada", latency: 42, state: "healthy" },
  { name: "billing", owner: "grace", latency: 128, state: "degraded" },
  { name: "search", owner: "linus", latency: 87, state: "healthy" },
];

export default () => (
  <div style={frame}>
    <HkTable columns={columns} rows={rows} bordered hover>
      {{
        "cell-state": ({ value }: { value: unknown }) => (
          <HkBadge variant={value === "healthy" ? "default" : "success"}>{String(value)}</HkBadge>
        ),
      }}
    </HkTable>
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn { width: Some("40%".to_string()), ..TableColumn::new("name", "Service") },
    TableColumn::new("owner", "Owner"),
    TableColumn::new("latency", "p95 (ms)").align(ColumnAlign::Right).width("96px"),
    TableColumn::new("state", "Deployment state").width("120px"),
];
let rows = vec![
    TableRow::new(vec!["edge-proxy", "ada", "42", "healthy"]),
    TableRow::new(vec!["billing", "grace", "128", "degraded"]),
    TableRow::new(vec!["search", "linus", "87", "healthy"]),
];

rsx! {
    div { style: "width:520px",
        Table { columns, rows, bordered: true, hover: true }
    }
}
```

`state` 列はどちらの形でもテキストセルです。Rust 側にはこの波ではセルごとのスロットがないため、TSX のカードがバッジを描くところでミラーは `healthy` / `degraded` と表示します。これが 2 つの形の間で最大の違いであり、スタイルの差ではなく構造の差です。ミラーが描く構造化された内容は、自分で描くグリフ（チェックボックスのチェック、ソートのシェブロン、ドラッググリップ、⋯ トリガー）だけです。

## 選択

`selectable` は先頭に 40px のチェックボックス列を足します。**ヘッダー**のチェックボックスは表示中のすべての行をまとめて選択・解除し、行のチェックボックスは 1 つのキーを切り替えます。Vue はこの状態をローカルの `Set` に保ち、`update:selectedRows`（キーではなく行）で報告します。自分で駆動したいホストは自前の配列を保ち、結果を渡し戻します。行の同一性は、そのフィールドが非 null なら `rowKey` のフィールド値、そうでなければ表示インデックスです。したがってキーのないテーブルは、順序が変わるたびに行を*識別し直し*ます。これが問題になるのはソートが有効になった瞬間です。

使うべきバインディングは `v-model:selectedRows` です。`HkTable` は `update:selectedRows` を emit し、自前の `selectedRows` プロップは宣言していません。型が通るのは `v-model` の形だけであり、素の `selectedRows` / `onUpdate:selectedRows` の組をコンポーネントに渡すと `TS2322` になります。

```hikari tsx
import { HkTable } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };
const selected = ref<Record<string, unknown>[]>([]);

const columns = [
  { key: "name", title: "Bucket" },
  { key: "region", title: "Region" },
];

const rows: Record<string, unknown>[] = [
  { id: "b-1", name: "assets", region: "eu-west-1" },
  { id: "b-2", name: "backups", region: "eu-central-1" },
  { id: "b-3", name: "logs", region: "us-east-1" },
];

export default () => (
  <div style={frame}>
    <HkTable
      columns={columns}
      rows={rows}
      rowKey="id"
      selectable
      bordered
      v-model:selectedRows={selected.value}
    />
    <p>{selected.value.length} of {rows.length} selected</p>
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Bucket"),
    TableColumn::new("region", "Region"),
];

// Keys are the CONTROLLED selection; here they start with two rows ticked.
let rows = vec![
    TableRow::new(vec!["assets", "eu-west-1"]).key("b-1"),
    TableRow::new(vec!["backups", "eu-central-1"]).key("b-2"),
    TableRow::new(vec!["logs", "us-east-1"]).key("b-3"),
];
let selected_keys = vec!["b-1".to_string(), "b-2".to_string()];

rsx! {
    div { style: "width:480px",
        Table { columns, rows, selectable: true, bordered: true, selected_keys }
    }
}
```

ミラーが渡すのは行ではなく**キー**（`on_selected_change: Option<EventHandler<Vec<String>>>`）で、Vue が決して描かない状態を 1 つ描画します。表示中の行の*一部*だけがチェックされているとき、ヘッダーの入力は `aria-checked="mixed"` を持ちますが、Vue は 2 値のチェックボックスを描きます。`selected_keys` に残った古いキーでヘッダーの切り替えを反転させることもできません。ミラーは三者択の状態を問うのであって、「集合のサイズが行数と同じか」を問うのではありません。

## ソート

クリックソートは**三者択**で、要点は 3 回目のクリックにあります。昇順 → 降順 → 未ソートと進み、最後はホストが渡した順序に戻ります。新しい列は常に昇順から始まり、同時にソートされる列は 1 つだけです。列がクリックを受け付けるのは、テーブル全体の `sortable` がオン**または**その列自身の `sortable` が true のときです。ソート中のヘッダーは `ChevronUp` グリフをまとい、降順では半回転します。

ソートは*導出*されるもので、Vue が配列を並べ替えることはありません。比較器は生のセル値を読みます。数値は数値として比較され、文字列は辞書順で比較され、異種の値は JavaScript 自身の `<` / `>` の型変換を経て比較されます。そのため数値を保持する数値列は数値としてソートされ、同じ列が数値の**文字列**を保持すればテキストとしてソートされます。セルが欠けている（`null` / `undefined`）場合は**どちらの方向でも最下部**に沈みます。null の分岐が方向の乗数より先に実行されるからです。

```hikari tsx
import { HkTable } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "440px" };

const columns = [
  { key: "name", title: "Package", sortable: true },
  { key: "downloads", title: "Downloads", sortable: true, align: "right" as const },
  { key: "updated", title: "Updated" },
];

const rows = [
  { name: "tairitsu-vdom", downloads: 1204, updated: "2026-11-30" },
  { name: "hikari-components", downloads: 96, updated: "2026-12-01" },
  { name: "hikari-palette", downloads: 311, updated: "2026-11-14" },
];

export default () => (
  <div style={frame}>
    <HkTable columns={columns} rows={rows} striped />
    <HkTable columns={columns} rows={rows} striped sortable />
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Package").sortable(true),
    TableColumn::new("downloads", "Downloads").sortable(true).align(ColumnAlign::Right),
    TableColumn::new("updated", "Updated"),
];
let rows = vec![
    TableRow::new(vec!["tairitsu-vdom", "1204", "2026-11-30"]),
    TableRow::new(vec!["hikari-components", "96", "2026-12-01"]),
    TableRow::new(vec!["hikari-palette", "311", "2026-11-14"]),
];

rsx! {
    div { style: "width:440px",
        // No sort active: the host's own order.
        Table { columns: columns.clone(), rows: rows.clone(), striped: true }
        // Same table, descending on "downloads" handed in as CONTROLLED state.
        Table {
            columns,
            rows,
            striped: true,
            sort_column: "downloads".to_string(),
            sort_direction: SortDirection::Descending,
        }
    }
}
```

ミラーの `sort_column` + `sort_direction` は**制御され**、クリックハンドラーは次の `SortConfig` を `on_sort_change` に渡します。これは三者択のサイクルが*生み出すはずの*値（`table_next_sort`）であり、コンポーネントが保持している状態ではありません。その下に文書化された相違が 1 つあります。Rust の行は文字列なので、ミラーの比較器は両方のセルをまず数値として解析し、それで駄目なときだけテキスト順にフォールバックします。上のサンプルではそのためミラーの降順が `1204, 311, 96` になります。一方、セルが本物の数値である Vue の形も同じ 3 行を同じようにソートします。2 つの形が分かれるのは、列が数値に見える**文字列**を保持するときだけで、そこでは Vue がテキストとして比較し、ミラーが数値として比較します。

## グループ化されたボディ（sections）

`sections` は `rows` を `{ key, label, rows }` グループのリストに置き換え、ボディは**セクションごとに 1 つの `<tbody>`** になります。各セクションはバンド行（`<th scope="rowgroup">`、すべての列にまたがる `colspan`）で始まります。列ヘッダーは依然として先頭に 1 回だけ描かれます。ソートは各セクション*内*で走り、セクション自体を並べ替えることはありません。選択はテーブル全体に及び（ヘッダーのチェックボックスはすべてのセクションに届きます）、ドラッグによる並べ替えは押した行の属するセクションに限定されます。空のセクションはバンドを保ちます。それがこのモードの要点です。すべてのセクションが空のときも、末尾の「データなし」の行はバンドの下に描画されます。

セクションの `key` は一意でなければなりません。セクションボディの Vue キーであり、ドラッグエンジンが制限されたストリップを解決する手段でもあるからです。

`collapsibleSections` は各帯を開閉コントロール（`aria-expanded` と装飾的なシェブロンを備えた本物の `<button>`）にします：`collapsedSections`（`v-model:collapsedSections`）に列挙された、または `defaultCollapsedSections` で種付けされたセクションは帯を残したまま行を隠し、選択と `reorder` が使う平坦インデックス空間（セクションのオフセットを含む）は変わらないままです。`update:collapsedSections` は新しい折りたたみキー一覧全体を、`section-toggle` は `{ key, collapsed }` を運びます。`sectionCells` は帯を、単一の `colspan` ヘッダーセルではなく列ヘッダーに揃った 1 列 1 セルとして描画します：最初のデータ列が開閉コントロール＋ラベルを担い、自身の `section-<key>` スロットがそのセルを引き継ぐ場合は例外です。各 `section-<key>` スロットは `{ section, index, col, collapsed, toggle }` を受け取ります——列ごとの集計を置く席です。帯のラベル内容は `band-label` スロット（ペイロード `{ section, index, collapsed }`）が開閉コントロール内で置き換えます；`section` スロットは帯モードでは帯全体を（ペイロード `{ section, index, collapsed, toggle }`）、`sectionCells` モードでは最初の帯セルを引き受けます（ペイロードには `col` も載り、その列に `section-<key>` スロットもある場合はそちらが優先です）。折りたたまれたセクションが行を隠している間、スクロール進行ピルの分母は可視行数です。`band-label` の内容は句レベルに留めてください——セクションが折りたたみ可のときは開閉ボタンの上に乗ります。

```hikari tsx
import { HkTable, type HkTableSection } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "480px" };

const columns = [
  { key: "name", title: "Target", sortable: true },
  { key: "latency", title: "Latency", align: "right" as const, width: "96px" },
];

const sections: HkTableSection[] = [
  {
    key: "healthy",
    label: "Reachable",
    rows: [
      { name: "edge-proxy", latency: 42 },
      { name: "search", latency: 87 },
    ],
  },
  {
    key: "unreachable",
    label: "Unreachable",
    rows: [],
  },
];

export default () => (
  <div style={frame}>
    <HkTable columns={columns} sections={sections} sortable bordered />
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Target").sortable(true),
    TableColumn::new("latency", "Latency").align(ColumnAlign::Right).width("96px"),
];
// The mirror renders ONE body: the groups are the host's bands, expressed as
// plain rows inside the flat list (or as several tables).
let rows = vec![
    TableRow::new(vec!["edge-proxy", "42"]),
    TableRow::new(vec!["search", "87"]),
];

rsx! {
    div { style: "width:480px",
        Table { columns, rows, sortable: true, bordered: true }
    }
}
```

`sections` は Vue 専用です。ミラーはこれを省いており、その理由はソースのヘッダーに記録されています。この波ではバンドの描画を引き継いでおらず、セクションで制限された*ポインター*のストリップだけがセクションごとの DOM 状態を必要としたはずで、キーボード側はすでに平坦なインデックスを出力しているからです。バンドが必要な Rust ページは代わりに複数の `Table`（またはホストのマークアップ）を描画してください。上の平坦なサンプルは、2 つのバンドを欠いた、行の正直なミラーです。

## 行アクション、ドラッググリップ、コピーセル

`manageable` は末尾に 36px の列を足し、行ごとに 1 つの ⋯ トリガー（トリガーモードの `HkRowActions`）を置きます。押すと `manage(row, opener)` を emit します。opener の要素があるのは、ホストのメニューが閉じるときにフォーカスを戻せるようにするためです。このプロップは**ゲート**も受け取ります。関数として `true`（トリガーを描画）、`false`（空のセル。名簿の慣例で、アクションのない行には ⋯ を出さず、死んだボタンにもしません）、または `"disabled"`（アフォーダンスは見えたままだが押下を受け付けない。読み取り専用の行向け）を返します。

`draggable` は先頭にグリップ列を足し、そのハンドルは `span[role="button"]` です。意図的に `<button>` ではありません。ボタンへの押下はアクティベーションであり、並べ替えエンジンはそれをドラッグとして読まなければならないからです。キーボード経路は一級の扱いです。フォーカスされたハンドルは ArrowUp / ArrowDown を受け取り、**`rows` へのインデックス**付きで `reorder(from, to)` を emit します（タグ入力の `moveTo` の意味論で、その項目が対象の位置を占め、その間のすべてが 1 つずれる）。列のソートが有効な間、並べ替えは**無効**です。ハンドルは暗く描画され、押下を拒否し、キーボード側の twin も失います。2 つのインデックスでは、導出された配置の中の移動を記述できないからです。ドラッグを取り戻すには、ソート中のヘッダーを 3 回目にクリックします（未ソートに戻る）。

`copyCells`（デフォルトは**オン**）は 2026-10-18 の「セルは文章ではない」契約です。セルの素のテキストをクリックすると、ライブラリのトースト付きクリップボード経路でコピーされ、テーブル上のドラッグによる範囲選択は無効になります（`data-copy-cells` が選択不可のスタイルをスコープします）。コピーされるのは**テキストの葉**だけです。チップを包むレイアウトのラッパーをクリックしても、配下すべてのテキストを巻き取るのではなく何も起きません。インタラクティブな子孫（ボタン、リンク、入力、`[data-no-copy]`）は自分のクリックを保ちます。

ミラーは列のフラグ（`copyable`、`align`、`width`、`sortable`、`singleLine`、`minWidth`）と `data-copy-cell` / `title` のマーカーを忠実に引き継ぎますが、`copy_cells` のスイッチは**デフォルトが `false`** です。この波では Rust 側にクリップボードのランタイムが配線されていないためです。`True` にすると Vue のアフォーダンス（選択不可のセルと `title` のヒント）がホストに与えられ、実際のコピー動作はホストのものになります。`cell-<key>` スロットにも対応物はなく、ミラーされたのは `empty` スロットだけです。

ミラーの ⋯ トリガーはミラー版の `IconButton`（ghost、サイズ 28、`DotsHorizontal`）で、`HkRowActions` が描くのと同じボタンです。`on_manage` は行オブジェクトと opener ではなく、解決済みの行の**キー**をホストに渡します。**ポインター**のドラッグエンジン（持ち上がったゴーストの複製、隣接行の FLIP シフト、ストリップのライブ計測）はミラーされていません。インスタンスごとの ref とレイアウト計測に依存しており、このフレームワークではここで表現できないからです。そのため Rust のグリップ列はキーボード側だけです。Vue のゲート（行ごとの*関数*）もプロップのフィールドにはできないため、判定は行の側へ移りました。

## 空状態とキャプション

空状態はすべての列にまたがる 1 行（`colspan` = 列数 + 任意の選択 / ドラッグ / 管理列）で、表示する行がないときにボディが描く唯一の行です。ソートで 0 件になったテーブルやフィルターで 0 件になったテーブルも、ヘッダーは表示し続けます。`empty` スロットがテキストを上書きします。`emptyText` のデフォルトは `""` で、空文字列はローカライズされた「データなし」の文字列に落ちるため、デフォルトが空のセルになることはありません。

`caption` はスクリーンリーダー専用の `<caption>` を描画します。近くに見出しがないホストでテーブルの名前を置くのに適した場所で、目に見えるタイトルではありません。

```hikari tsx
import { HkTable } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "460px" };

const columns = [
  { key: "name", title: "Bucket" },
  { key: "region", title: "Region" },
];

export default () => (
  <div style={frame}>
    <HkTable columns={columns} rows={[]} bordered caption="Buckets in the tenant" />
    <HkTable columns={columns} rows={[]} bordered copyCells={false}>
      {{ empty: () => <p>No bucket yet — create one to start uploading.</p> }}
    </HkTable>
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Bucket"),
    TableColumn::new("region", "Region"),
];

rsx! {
    div { style: "display:grid;gap:16px;width:460px",
        Table {
            columns: columns.clone(),
            bordered: true,
            caption: Some("Buckets in the tenant".to_string()),
        }
        Table {
            columns,
            bordered: true,
            empty: Some(rsx! { p { "No bucket yet — create one to start uploading." } }),
        }
    }
}
```

## サイズ、密度、ホストのスクロール

`size` は密度の段（`sm` / `md` / `lg`、デフォルト `md`）を選び、唯一の寸法のノブです。`table.hk-table` のルートに `hk-table-{size}` を書き込み、行の高さ、セルの余白、フォントの段はシートが各段について所有します。`bordered` はグリッド線と外枠を描き、`striped` は交互の行を淡く塗り、`hover` は行のウォッシュを足します。3 つは独立した真偽値で、同梱の `HkTable.scss` は両方の形がコンパイルするシートなので、同じフラグを持つ Vue のテーブルと Rust のテーブルは同じ見た目になります。

水平スクローラーはホストではなくコンポーネントに属します。ルートは `div.hk-table-host` で、`overflow-x: auto` を持つ唯一の要素はその中の `div.hk-table-wrapper` です。だからこそ幅の広いテーブルはページを引き伸ばさず、自分の端でスクロールします。ページ送りは別のコンポーネントです。2 つの固定はコンポーネント側にあります。`stickyHeader` は表頭行をスクロール祖先の上端に留め、列の `sticky: "start" | "end"` はその列を論理端に固定します（上の固定の節を参照）。

```hikari tsx
import { HkTable } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "420px" };
const columns = [
  { key: "name", title: "Column" },
  { key: "state", title: "State" },
];
const rows = [
  { name: "A value that is wider than the frame the host gave the table", state: "ok" },
  { name: "Short", state: "ok" },
];

export default () => (
  <div style={frame}>
    <HkTable columns={columns} rows={rows} size="sm" bordered />
    <HkTable columns={columns} rows={rows} size="md" striped hover total={2} />
  </div>
);
```

```hikari rust
let columns = vec![
    TableColumn::new("name", "Column"),
    TableColumn::new("state", "State"),
];
let rows = vec![
    TableRow::new(vec!["A value that is wider than the frame the host gave the table", "ok"]),
    TableRow::new(vec!["Short", "ok"]),
];

rsx! {
    div { style: "display:grid;gap:16px;width:420px",
        Table { columns: columns.clone(), rows: rows.clone(), size: TableSize::Small, bordered: true }
        Table { columns, rows, size: TableSize::Medium, striped: true, hover: true }
    }
}
```

2 つのカードは密度のフラグだけが異なり、長い先頭セルによってどちらでもラッパー自身のスクロールが見えるようになります。420px の枠は決して広がりません。2 つ目のテーブルの `total` は Vue 専用の統合で、これを囲むスクロール進捗ドックの下でのみ意味を持ちます（後述）。

### 吸着ヘッダーと固定列（2026-12-19 ユーザー裁定）

2 つの固定は、ホストのスタイルシートが各自で写すのではなく**コンポーネント側**にあります。`stickyHeader` はヘッダー行をスクロール祖先の上端に留め、列の `sticky: "start" | "end"` はその列を**論理**端（`inset-inline-start` / `inset-inline-end`）に固定します（RTL ホストは自動で鏡像）。同じ端に連続する固定列は `width`（`px` 表記のみ）を**累積**するので、複数列の識別ブロックはまとめて固定されます。`end` 端の並びは逆順（最初の列が右端）。固定セルの背景は不透明かつ `border-box` で、その代償として行のホバー／縞模様は表示されません。

**どちらの固定も、ホストが両軸でスクロールするコンテナを用意することが前提です**（`HkScrollContainer axis="both"`、`overflow: auto` のパネル、ページ）。コンポーネント自身のラッパーは横方向にしかスクロールせず、高さは常に表と同じなので、そこに `top: 0` で留めても決して動きません。sticky ヘッダー付きの表はラッパーのスクロール役をその祖先に譲ります（`:has(> .hk-table-sticky-header)` のとき `overflow-x: visible`）。横向きも縦向きもホストのコンテナが担います。そのような祖先がなければこのスイッチは no-op です（横向きスクロールも同時に失われます）。また `sticky` には、その列の最も広い内容以上の `px` の `width` を与えてください。そうしないと同じ端の後続列が前の列に重なります。

### スパン行（2026-12-19 ユーザー裁定）

比較表の「適用外」行や航空要約行のように、列モデルに収まらない行があります。行オブジェクトにエクスポート定数 `HkTableRowSpanField`（値 `true`）を付けると**スパン行**になります。`sticky: "start"` の identity 列はすべて通常どおり描画され（凍結ブロックは他の行と同様に整列・固定）、残りは 1 つの `colspan` セルに折りたたまれ、内容は `span-row` スロット（ペイロード `{ row, index }`）から供給されます。

スパン行は**不活性**です：選択・ドラッグ並べ替え・クリックコピーには参加しません。`selectable` / `draggable` / `manageable` が有効でも、これらの先頭セルは**空**で描画され、列の整列を保ちつつ操作を約束しません。Rust ミラーは今のところスパン行を carried しません（`sections` と同じ Vue-only delta）。

### 列ヘッダーのカスタマイズ（2026-12-20 ユーザー裁定）

合成する利用側は、テーブルが知りようのないヘッダーセルを必要とすることがあります（フィールド型アイコン、列メニュー、必須マーカー）。`header-<key>` スロットは**ラベルだけ**を引き受けます。`<th>`、そのクラス、スティッキー内側オフセット、ソートの挙動はテーブル側に残るため、その列は固定もソートもされたまま、利用側は必要なものを描けます。

ペイロードは `{ col, colIndex, canSort, sortKey, sortDirection, toggleSort }`。`toggleSort()` はテーブル自身のソートを実行し、`canSort` が偽なら無効です。`sortKey` / `sortDirection` は**テーブル**のライブなソート状態なので、列ごとのインジケータは `sortKey` と `col.key` を比較し、一致するときだけ `sortDirection` を読みます。`colIndex` は **列** の番号で、DOM のセル位置ではありません（選択・ドラッグ・行操作のユーティリティ列がデータ列より前に来ることがあります）。

スロット**内**のコントロールへの押下はそのコントロールの動作であり、ソートにバブルしません（コピー層がセル内容に適用するのと同じ規則）。クリックを自前で扱いたいコントロール以外の内容は `data-no-copy` を付ければ同様にソートへ吸われません。

スロットはラベルのインライン包装を置き換えます。ブロックレベルのルートはテーブル自身のソート矢印を 2 行目へ押し出し得て、スロット内のテキストはヘッダーの uppercase / nowrap / `user-select: none` を継承します。アイコンのみのヘッダーは `Column.headerLabel` を設定してください — スロットは `<th>` の唯一のテキスト名を消すため、可及名は `aria-label` が担います（両方あるときは可視のスロットテキストに優先します）。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `columns` | `Array as PropType<Column[]>` | — | ✓ |
| `rows` | `Array as PropType<readonly HkTableRow[]>` | `() => []` | — |
| `sections` | `Array as PropType<HkTableSection[]>` | `undefined` | — |
| `collapsibleSections` | `Boolean` | `false` | — |
| `collapsedSections` | `Array as PropType<readonly string[]>` | `undefined` | — |
| `defaultCollapsedSections` | `Array as PropType<readonly string[]>` | `undefined` | — |
| `sectionCells` | `Boolean` | `false` | — |
| `headerless` | `Boolean` | `false` | — |
| `rowKey` | `String` | `undefined` | — |
| `caption` | `String` | `undefined` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `bordered` | `Boolean` | `false` | — |
| `striped` | `Boolean` | `false` | — |
| `hover` | `Boolean` | `false` | — |
| `sortable` | `Boolean` | `false` | — |
| `selectable` | `Boolean` | `false` | — |
| `draggable` | `Boolean` | `false` | — |
| `copyCells` | `Boolean` | `true` | — |
| `cellState` | <code>Function as PropType&lt;(rowIndex: number, colIndex: number) =&gt; { class?: string[]; data?: Record&lt;string, string&gt;; col?: number } &#124; null&gt;</code> | `undefined` | — |
| `manageable` | `[Boolean, Function] as PropType<HkRowManageGate>` | `false` | — |
| `emptyText` | `String` | `""` | — |
| `total` | `Number` | `undefined` | — |
| `stickyHeader` | `Boolean` | `false` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:selectedRows` | `Record<string, unknown>[]` |
| `reorder` | `number, number` |
| `manage` | `Record<string, unknown>, HTMLElement` |
| `update:collapsedSections` | `string[]` |
| `section-toggle` | `{ key: string; collapsed: boolean }` |

### Rust

**プロップ** — `Table`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `columns` | `Vec<TableColumn>` | `[]` | Column definitions (Vue: required `columns`). |
| `rows` | `Vec<TableRow>` | `[]` | Row data (Vue: `rows` defaults to `[]` and is unused when `sections` is set; this mirror has no sections — see the header delta). |
| `caption` | `Option<String>` | `None` | Accessible caption, rendered as `caption.hk-table-sr-only`. |
| `size` | `TableSize` | `TableSize::Medium` | Size step (`hk-table-{size}`). |
| `bordered` | `bool` | `false` | — |
| `striped` | `bool` | `false` | — |
| `hover` | `bool` | `false` | Vue's `hover` (the legacy prop was named `hoverable`). |
| `sortable` | `bool` | `false` | Every column is click-to-sort (a column's own `sortable` also arms it). |
| `selectable` | `bool` | `false` | Render the leading checkbox column. |
| `draggable` | `bool` | `false` | Render the leading drag grip column (keyboard reorder only — see the header delta). |
| `copy_cells` | `bool` | `false` | Vue's copy layer switch; FALSE here because no clipboard runtime is wired (see the header delta). |
| `sticky_header` | `bool` | `false` | Pin the header row to the top of the scrolling container the HOST supplies (Vue: `stickyHeader`; 2026-12-19 user ruling — sticky belongs UPSTREAM). |
| `headerless` | `bool` | `false` | Suppress the column-header row entirely (Vue: `headerless`; 2026-12-24 chest key:value meta tables): the table renders as a plain label/value list. |
| `manageable` | `bool` | `false` | Render the trailing row-actions column (the per-row verdict rides `TableRow::manage`). |
| `empty_text` | `String` | `""` | Empty-state text; `""` falls back to `hikari::table.noData` ("No data"), exactly Vue's <code>emptyText &#124;&#124; t(…)</code>. |
| `empty` | `Option<Element>` | `None` | The empty SLOT: wins over `empty_text` (Vue: `slots.empty`). |
| `sort_column` | `String` | `""` | Controlled sort key (Vue: local `sortKey`); `""` is "unsorted". |
| `sort_direction` | `SortDirection` | `SortDirection::None` | Controlled sort direction (Vue: local `sortDirection`). |
| `selected_keys` | `Vec<String>` | `[]` | Controlled selected row keys (Vue: local `selectedRowKeys`). |
| `on_sort_change` | `Option<EventHandler<SortConfig>>` | `None` | Fires with the next sort state; the host owns `sort_column` / `sort_direction`. |
| `on_selected_change` | `Option<EventHandler<Vec<String>>>` | `None` | Fires with the next selected key set (Vue: `update:selectedRows`). |
| `on_reorder` | `Option<EventHandler<TableReorder>>` | `None` | Fires with Vue's `reorder(from, to)` payload. |
| `on_manage` | `Option<EventHandler<String>>` | `None` | Fires with the resolved row key when a ⋯ trigger is pressed (Vue: `manage(row, opener)`). |
| `class` | `String` | `""` | Appended to `div.hk-table-host` (Vue merges a consumer class onto the component root). |

<!-- api:end -->

上の生成された表では示せないことが 3 つあります。プロップの宣言ではないからです。

- **スロット。** `cell-<key>`、`header-<key>`（ペイロード `{ col, colIndex, canSort, sortKey, sortDirection, toggleSort }`）, `span-row`（ペイロード `{ row, index }`）、`section`（ペイロード `{ section, index, collapsed, toggle }`）、`empty` がこのコンポーネントの Vue スロットです。子のオブジェクト（`{{ "cell-state": … , empty: () => … }}`）として渡し、決してプロップとして渡さないでください。どれも props の表には現れません。 `footer-<key>` スロットはその列のフッターセルを描画します（ペイロード `{ col, colIndex }`）。フッタースロットが 1 つでもあれば、テーブルは `<tfoot>` 行を描画します（他のセルは空）。 `band-label` スロット（ペイロード `{ section, index, collapsed }`）は開閉コントロールのラベルに名前を付けます；`section-<key>` スロット（ペイロード `{ section, index, col, collapsed, toggle }`、`<key>` = 列キー）は `sectionCells` モードで帯セルを1つ埋めます。
- **列のフィールド。** `Column` インターフェース（`key`、`title`、`headerLabel`、`width`、`sortable`、`align`、`copyable`、`singleLine`、`minWidth`）は `columns` の要素の型です。表に並ぶのはプロップであって、その要素の形ではありません。その形は上の「`Columns and rows`」の節にあります。
- **`selectedRows` プロップはない。** コンポーネントが `emits` に宣言しているのは `update:selectedRows` だけなので、サポートされるバインディングは `v-model:selectedRows` です。素の `selectedRows` / `onUpdate:selectedRows` の組は `TS2322` で型チェックに失敗します（このページ自身の例で検証済み）。

## アクセシビリティ

- テーブルは `<thead>` / `<tbody>` を備えた本物の `<table>` なので、列ヘッダーは列ごとに読み上げられます。`caption` は `<caption>`（スクリーンリーダー専用のスタイル）になり、ホストのページに見出しがないテーブルの名前として意図されています。
- ソート可能なヘッダーは、どちらの形でも `aria-sort` を持たないクリック可能な `<th>` です。現在の方向はグリフ（`ChevronUp`、降順では回転）と `hk-table-header-sorted` クラスが担います。変更について何も読み上げられません。ヘッダーはボタンではなく、押下状態もありません。そのためサーバー側でソートするテーブルは、シェブロンに頼るのではなくテキスト（キャプションの行、ステータス行）で順序を報告すべきです。
- 選択のチェックボックスは `<label>` の中のネイティブな入力なので、ヘッダーのチェックボックスも行のチェックボックスも他のチェックボックスと同じように到達・切り替えできます。ミラーは部分状態のために `aria-checked="mixed"` を足しますが、Vue のヘッダーのチェックボックスは 2 値なので、部分選択はそこでは未チェックとして読まれます。
- グリフだけの列は `headerLabel` からアクセシブル名を得ます（Vue のみ。ミラーの `TableColumn` にそのフィールドはないため、そこでは空のタイトルは本当に名前のないヘッダーになります）。⋯ 列のヘッダーはどちらの形でも `sr-only` の「Row actions」スパンで、ドラッグ列のヘッダーは `aria-hidden` です。
- ドラッグハンドルはフォーカス可能（`tabindex="0"`、`role="button"`）で、行の最初のセルから「Reorder …」と名付けられ、`aria-keyshortcuts="ArrowUp ArrowDown"` を告知します。ソートが有効な間は `aria-disabled` になり、ポインターもキーも拒否します。無効状態が黙ってではなく告知されるようになっているのです。
- クリックコピーはどちらの形でも拡張機能で、それを有効にするフラグが必要です。Vue は `copyCells` をデフォルトでオンにし、コピーするセルを `pointer` カーソルとローカライズされた `title` のヒントで示します。ミラーの `copy_cells` はデフォルトが**オフ**（クリップボードのランタイムが配線されていない）なので、Rust のテーブルはホストが設定するまで何もコピーしません。設定すると `data-copy-cells`、セルのマーカー、`title` のヒントが、Vue が使うのと同じ述語で現れます。インタラクティブな子孫はどちらの形でも自分のアクティベーションを保つので、コピー対象のセルの中のボタンはボタンのままです。
- ラッパーは `overflow-x: auto` のボックスです。それ自体がフォーカス可能なスクロール領域ではないので、キーボードでのスクロールは Tab の停止点ではなくフォーカスされたセルを通って届きます。Vue の形のオーバーレイのスクロールバーは、その上に乗るポインタードラッグ用のクロームです。

## 関連コンポーネント

- [HkEditableTable](./editable-table.md) — このコンポーネントにエディター、削除列、検証行を足したもの。
- [HkCardList](./card-list.md) — 同じレコードを列ではなくリスト行として、アイコンチップと末尾のレーン付きで。
- [HkScrollProgressDock](./scroll-progress-dock.md) — このテーブルが登録するビューポートのピルと、その `total` の分母。
- [HkFilterBar](./filter-bar.md) — 名簿をテーブルに届く前に絞り込むチップの行。
- [HkRowActions](./row-actions.md) — 管理列が描く ⋯ トリガー。トリガーモードとメニューモードがあります。
