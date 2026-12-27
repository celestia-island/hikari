---
title: データテーブル
icon: table
component:
  layer: layer2
  group: tables-lists
  order: 35
  vue: HkDataTable
  rust: DataTable
---

# データテーブル

`HkDataTable` は型付きフィールドのグリッド — いわゆる Feishu/Airtable の形 — を [HkTable](./table.md) の **上に合成した** ものです。列はフィールドモデル（`HkDataField`：テキスト、数値、単一選択、複数選択、日付、真偽、ステータス、数式、リレーション）に由来し、行は安定した id を持つレコード、セルはフィールドキーで参照します。グリッド（列ヘッダーのリズム、セクション帯、スクロール登録、アクセシビリティ）は HkTable に残し、このコンポーネントがフィールド列ヘッダー（`header-<key>` スロット）、型付きセル描画（`cell-<key>` スロット）、ソート、編集、数式・リレーションの接合部を加えます。

Rust 側は Rust の `Table` の上に合成された **読み取り専用ミラー** です。型付きレコードを同じ型グリフの列ヘッダーで、ホストが渡した順に描画します。数式は決して評価せず（数式セルはホストが計算済みの値を表示します）、編集・ソート・検索・フィルタも持ちません — それらは Vue コンポーネントにあります。データ層は `HkDataTable.ops.ts` の純関数群です。Vue コンポーネントはソート・フィルタ・検索・型変換・数式投影の helper に加え、グループ化（`groupBy`）、ページネーション（`pageSize` / `page`）、列集計（`summaries`）、固定行高の仮想ウィンドウ（`virtual`）を接続します。CSV の helper だけがホスト側に残ります — インポート/エクスポートのツールバーはありません。

## はじめに
テーブルにはフィールドモデルとレコード一覧が必要です。編集は制御されます。`records` はホストが所有し、`update:records` を適用します（無視すればセルは古い値を保ちます）。

```hikari tsx
import { HkDataTable, type HkDataField, type HkDataRecord } from "@celestia-island/hikari";
import { ref } from "vue";

const fields: HkDataField[] = [
  { key: "name", label: "Name", type: "text" },
  { key: "size", label: "Size", type: "number" },
  { key: "ok", label: "OK", type: "boolean" },
  { key: "total", label: "Total", type: "formula", formula: "{{size}} * 2" },
];

const records = ref<HkDataRecord[]>([
  { id: "r1", cells: { name: "Ada", size: 2, ok: true } },
  { id: "r2", cells: { name: "Grace", size: 5, ok: false } },
]);

export default {
  setup() {
    return () => (
      <HkDataTable
        fields={fields}
        records={records.value}
        editable
        onUpdate:records={(next: HkDataRecord[]) => (records.value = next)}
      />
    );
  },
};
```

## 型付きフィールド

以下の 3 節は **Vue** コンポーネントの説明です。Rust ミラーは同じセルを描画しますが、編集・ソート・検索・フィルタの動作は持ちません — その境界は下の「Rust ミラー」を参照してください。

- `text` / `date` / `select` / `status` / `multi-select` はテキストとして描画。エディタはテキスト入力（複数選択はカンマで分割、select/status は trim）。
- `number` は数値を描画し数値入力で編集。解釈できない入力は 0 に化けず原文のまま残きます。
- `boolean` は真のときチェックを描画し、型変換された真偽値で編集します。
- `formula` は計算値を描画し、編集不可。
- `relation` はホストのフックまたは生の対象 id を描画します。`editable` ではプレーンテキストとして編集します（対象 id をカンマ区切り）— ピッカーが要るホストは自分の `cell-<key>` スロットを用意します。

フィールドには `width`（任意の CSS 長さ）と `align`（`"left" | "center" | "right"`）も付けられます。どちらもそのままテーブルの列モデルに渡るので、数値列を利用側のスタイルシートなしで細く右寄せにできます。`width` を省略した列は内容に合わせて自動サイズになります。

## ソート、検索、フィルタ

列ヘッダーごとにソート制御を持ち、昇順 → 降順 → 解除を巡回して `sort-change` を発します（並びスタックの主列を報告します）。どちらのソート prop も渡さない場合は単一列のままで、別の列を押すと現在の列を**置き換え**ます。

`defaultSort` は非制御のテーブルに `{ field, direction }` の優先順スタック（`index 0` が主列）を初期値として与え、複数列ソートに切り替えます。`multiSort` は制御形態（`v-model:multiSort`）で、配列はホストが所有し、切り替えは `update:multiSort` で通知されます。スタック全体が辞書順に効き、各ヘッダーはそれぞれ 昇順 → 降順 → 解除 を保ち、他の列を**消しません**。切り替えのたびに `sorts-change` がスタック全体を報告します。`search` はセル横断の部分一致、`filters` はフィールドキーから期待値への対応（select / status / boolean は完全一致、それ以外は大文字小文字を無視した部分一致）。すべて props で、コンポーネントはツールバーを持ちません。

## グループ、ページ、大きな表

`groupBy` はそのフィールドをキーにした帯の下へ行を置きます（**表示値**でグループ化 — 数式の結果、リレーションのテキスト。検索・フィルタ・ソートが読むのと同じ値です。帯のラベルはその値、初出順）。`pageSize` と `page`（`v-model:page`）はグリッドの下にページャーを描画します。ページはホストが所有し、`update:page` を受け取ります。`virtual` は `{ height, rowHeight, overscan }` を取り、正の height でテーブル自身が固定高さのスクロールポートになり、可視スライスだけを上下のスペーサー付きで描画します。`groupBy` が無効にするのはその**ウィンドウ**だけで、スクロールポートは残ります。グループ化したテーブルは同じ固定高さのビューポートを保ち、グループの全行を描画します（帯はその行と一緒にいる必要があるためです）。`scrollDock` はそのビューポートに [HkScrollProgressDock](./scroll-progress-dock.md) を載せ（ピルは読み込み済みの行数で数えます——折りたたまれたセクションが行を隠している間は可視行だけを数えます）、ドキュメントシェルのドックの下でもテーブル自身の部分木を引き受けます。`summaries` は数値フィールドをモードに割り当て、検索とフィルタを通ったすべての行（全ページ）に対してフッター行を描画します。`footer-<key>` スロットで 1 セルを上書きできます。 `collapsibleSections`、`collapsedSections`（`v-model:collapsedSections`）、`defaultCollapsedSections`、`sectionCells` は HkTable にそのまま転送され、`section` / `band-label` / `section-<key>` スロットも同様に透過します。`update:collapsedSections` と `section-toggle` は再発火されます。

```hikari tsx
import { HkDataTable, type HkDataField, type HkDataRecord } from "@celestia-island/hikari";
import { ref } from "vue";

const fields: HkDataField[] = [
  { key: "team", label: "Team", type: "text" },
  { key: "name", label: "Name", type: "text" },
  { key: "size", label: "Size", type: "number" },
];

const records = ref<HkDataRecord[]>([
  { id: "r1", cells: { team: "A", name: "Ada", size: 2 } },
  { id: "r2", cells: { team: "B", name: "Grace", size: 5 } },
  { id: "r3", cells: { team: "A", name: "Linus", size: 3 } },
]);
const page = ref(1);

export default {
  setup() {
    return () => (
      <HkDataTable
        fields={fields}
        records={records.value}
        pageSize={20}
        page={page.value}
        onUpdate:page={(next: number) => (page.value = next)}
        virtual={{ height: 320, rowHeight: 36 }}
        summaries={{ size: "sum" }}
      />
    );
  },
};
```

`rangeSelect` はグリッドを範囲ピッカーに変え、宿主が選択を自分の座標（例：`Sheet1!B2:D5` の表メモ）へ写像できるようにします。`{ mode }` を渡し、`mode` は `cells` / `rows` / `cols` / `any`。選択は `v-model:range` から `HkDataRange`（`{ r1, c1, r2, c2, kind }`、0 基・両端を含む・正規化済み）として**表示インデックス空間**で報告されます。行はソートとフィルタ後の全ページにわたる順序、列は `fields` の順序です。セルを押すと矩形を固定しドラッグで広げます。Shift+ヘッダー押下で列全体（通常のヘッダー押下はソートで、列選択のクリックはソートしません）、行頭ストリップを押すと行全体を選択します。Shift+セル押下は既存のアンカーから広げます。アンカーセルにフォーカスが移るので、矢印キーで移動、Shift+矢印でセル矩形を拡張、Escape で解除します。行と列はポインタで選択します。編集可能セルのダブルクリックは元の意味のままです。自身でソートやフィルタを行う宿主は選択を cleared にしてください。

`visible-range`（`{ r1, r2 }`、グローバル表示行）は、仮想ウィンドウが**新しい**行帯を表示したときに発火します。同じ帯内のスクロールでは発火せず、空ウィンドウでも発火しません。`rangeSelect` とは無関係で、大きなシートを必要に応じて取得するホストがその帯を先読みするために使います。

## 数式

`formula` フィールドは hikari-wasm-formula エンジンの式テキストを持ち、`useFormula` 経由で評価します。レコードは `evalFormulaBatch` でまとめて計算し、`toFormulaCells` でエンジンの値域に投影します（配列はカンマ結合、オブジェクトは空白）。エンジンエラーはセルを警告色にし、`code` / `detail` を title に載せます。

## Rust ミラー

読み取り専用の Rust `DataTable` は Rust の `Table` の上に合成されます。型付きレコード、同じ型グリフの列ヘッダー、渡された順に描画します。数式セルはホストが計算済みの値を表示し、リレーションセルは id を連結します（メンバーがなければダッシュ）；ブール値はローカライズされた語を出力します。この側に編集・ソート・検索・フィルタはありません — レコードを渡す前に並べてください。

```hikari rust
let fields = vec![
    DataTableField::new("name", DataTableFieldType::Text).label("Name"),
    DataTableField::new("size", DataTableFieldType::Number).label("Size"),
    DataTableField::new("rel", DataTableFieldType::Relation).label("Rel"),
];
let records = vec![
    DataTableRecord::new("r1")
        .cell("name", DataCellValue::Text("Ada".into()))
        .cell("size", DataCellValue::Number(36.0)),
    DataTableRecord::new("r2")
        .cell("name", DataCellValue::Text("Grace".into()))
        .cell("rel", DataCellValue::List(vec!["t1".into(), "t2".into()])),
];
rsx! {
    DataTable {
        fields: fields,
        records: records,
        caption: None,
        size: TableSize::Medium,
        bordered: false,
        striped: false,
        hover: false,
        sticky_header: false,
        empty_text: String::new(),
        copy_cells: false,
        class: String::new(),
    }
}
```

## リレーション

リレーションセルは対象レコードの id だけを保持します。コンポーネントは他の表を決して解決しません。`relationDisplay(field, value)` を渡し、ホストが自身で検索します。なしでは生の id をカンマ結合します。

## 編集

完全に **制御された** コンポーネントです。セルをダブルクリック（またはフォーカスして Enter / F2）、Enter または blur で確定、Escape でキャンセル。エディタは開いた瞬間にフォーカスを取得します。Enter と Escape はエディタが消費するため、テーブルを囲むホストのフォームは送信されず、外側のダイアログも閉じません。コンポーネントは `update:records`（新しい配列）と `cell-change` を発し、ホストの配列を決して変更しません — `update:records` を無視するホストは古い値を保持します。コピーは浅いです：変更されたレコードとその `cells` は新しいオブジェクト、他のレコードは参照のまま、ネストされた配列は共有されます。

## 範囲選択

`rangeSelect` はグリッドを範囲ピッカーに変え、宿主が選択を自分の座標（例：`Sheet1!B2:D5` の表メモ）へ写像できるようにします。`{ mode }` を渡し、`mode` は `cells` / `rows` / `cols` / `any`。選択は `v-model:range` から `HkDataRange`（`{ r1, c1, r2, c2, kind }`、0 基・両端を含む・正規化済み）として**表示インデックス空間**で報告されます。行はソートとフィルタ後の全ページにわたる順序、列は `fields` の順序です。宿主はテーブルがどうページ分割・ウィンドウ化したかを気にせずシート範囲やレコード id 一覧へ写像できます。セルを押すと矩形を固定しドラッグで広げます。Shift+ヘッダー押下で列全体（通常のヘッダー押下はソートのまま）、行頭ストリップを押すと行全体を選択します。Shift+セル押下は既存のアンカーから広げます。矢印キーでアンカーを移動、Shift+矢印で拡張、Escape で解除します。編集可能セルのダブルクリックは元の意味のままです。仮想ウィンドウが動くと

## スロットとペイロード

利用側の `header-<key>` スロットは既定のソート制御を置き換え、`{ col, colIndex, canSort, field, sortKey, sortDirection, sortIndex, sorts, toggleSort }` を受け取ります — これは **このテーブル** のライブなソート状態です（ここでは HkTable 自身のソートを決して有効にしません）。`sortKey` / `sortDirection` はその列自身の状態を語り、`sorts` は優先順スタック全体、`sortIndex` はその 0 始まりの位置です（その列が無効なら -1）。利用側の `cell-<key>` スロットは HkTable の `{ row, value, index }` を受け取ります。`row` はレコードの cells に内部キー `__id`（行の識別）を加えたものです。したがって `__id` という名前のフィールドは予約され、上書きされます。レコード id は一意かつ空であってはなりません — それらが行キーです。`colIndex` は `fields` 内のインデックスです。 利用側の `footer-<key>` スロットは 1 つの集計セルを上書きします（ペイロード `{ col, colIndex }`）。HkTable と同様、**いずれか**のフッタースロットがあればフッター行は描画されます（`summaries` の有無によらず）。

## アクセシビリティ

ソート制御の名前はローカライズされ、状態を反映します（昇順 / 降順）。複数列ソートでは有効なヘッダーがそれぞれ自分の向きを名乗り、優先順位の番号グリフは装飾です。真のブールセルはアイコンと非表示テキストです。編集可能なセルはフォーカス可能で、キーボードからエディタを開けます。エディタには名前があります。数式エラーは警告グリフで表示され、セルの title に `code: detail` が入ります（ホバーのみ）。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `fields` | `Array as PropType<HkDataField[]>` | — | ✓ |
| `records` | `Array as PropType<readonly HkDataRecord[]>` | `() => []` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `bordered` | `Boolean` | `false` | — |
| `striped` | `Boolean` | `false` | — |
| `hover` | `Boolean` | `false` | — |
| `stickyHeader` | `Boolean` | `false` | — |
| `editable` | `Boolean` | `false` | — |
| `search` | `String` | `""` | — |
| `filters` | `Object as PropType<HkDataFilter>` | `() => ({})` | — |
| `emptyText` | `String` | `undefined` | — |
| `relationDisplay` | `Function as PropType<(field: HkDataField, value: unknown) => string>` | `undefined` | — |
| `caption` | `String` | `undefined` | — |
| `copyCells` | `Boolean` | `false` | — |
| `groupBy` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `collapsibleSections` | `Boolean` | `false` | — |
| `collapsedSections` | `Array as PropType<readonly string[]>` | `undefined` | — |
| `defaultCollapsedSections` | `Array as PropType<readonly string[]>` | `undefined` | — |
| `sectionCells` | `Boolean` | `false` | — |
| `pageSize` | `Number` | `0` | — |
| `page` | `Number` | `1` | — |
| `virtual` | `Object as PropType<{ height: number; rowHeight: number; overscan?: number }>` | `undefined` | — |
| `summaries` | `Object as PropType<Record<string, HkDataSummaryMode>>` | `undefined` | — |
| `multiSort` | `Array as PropType<HkDataSort[]>` | `undefined` | — |
| `defaultSort` | `Array as PropType<HkDataSort[]>` | `undefined` | — |
| `scrollDock` | `Boolean` | `false` | — |
| `rangeSelect` | <code>Object as PropType&lt;{ mode: "cells" &#124; "rows" &#124; "cols" &#124; "any" }&gt;</code> | `undefined` | — |
| `range` | <code>Object as PropType&lt;HkDataRange &#124; null&gt;</code> | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:records` | `HkDataRecord[]` |
| `cell-change` | `{ record: HkDataRecord; field: HkDataField; value: unknown }` |
| `sort-change` | <code>{ field: string &#124; null; direction: "asc" &#124; "desc" }</code> |
| `update:multiSort` | `HkDataSort[]` |
| `sorts-change` | `HkDataSort[]` |
| `update:page` | `number` |
| `update:collapsedSections` | `string[]` |
| `section-toggle` | `{ key: string; collapsed: boolean }` |
| `update:range` | <code>HkDataRange &#124; null</code> |
| `visible-range` | `{ r1: number; r2: number }` |

### Rust

**プロップ** — `DataTable`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `fields` | `Vec<DataTableField>` | `[]` | The typed field model; order is column order (Vue: required `fields`). |
| `records` | `Vec<DataTableRecord>` | `[]` | The records, rendered in the order given (Vue: `records`; a Vue host searches / filters / sorts BEFORE handing them over, and so must a Rust one — this mirror has no sort of its own). |
| `caption` | `Option<String>` | `None` | Accessible caption (Vue: `caption`). |
| `size` | `TableSize` | `TableSize::Medium` | Size step (`hk-table-{size}`). |
| `bordered` | `bool` | `false` | Draw cell borders (Vue: `bordered`). |
| `striped` | `bool` | `false` | Alternate row backgrounds (Vue: `striped`). |
| `hover` | `bool` | `false` | Highlight the row under the pointer (Vue: `hover`). |
| `sticky_header` | `bool` | `false` | Pin the header row to the top of the scrolling container the HOST supplies (Vue: `stickyHeader`; see `TableProps::sticky_header`). |
| `copy_cells` | `bool` | `false` | Vue's copy layer switch (Vue: `copyCells`, default `false` here and in Vue). |
| `empty_text` | `String` | `""` | Empty-state text; `""` falls back to the table's own "No data" (Vue: `emptyText`). |
| `class` | `String` | `""` | Appended to the table host (Vue merges a consumer class onto the root). |

<!-- api:end -->

## 既知の制限
- CSV の helper はツールバーではなくデータ層にあります。インポート/エクスポートはホストが配線します。単一列テーブルの「全空レコード」は往復できません（テキスト上は空行と区別できません）。
