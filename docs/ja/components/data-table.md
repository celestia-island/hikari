---
title: データテーブル
icon: table
component:
  layer: layer2
  group: tables-lists
  order: 30
  vue: HkDataTable
---

# データテーブル

`HkDataTable` は型付きフィールドのグリッド — いわゆる Feishu/Airtable の形 — を [HkTable](./table.md) の **上に合成した** ものです。列はフィールドモデル（`HkDataField`：テキスト、数値、単一選択、複数選択、日付、真偽、ステータス、数式、リレーション）に由来し、行は安定した id を持つレコード、セルはフィールドキーで参照します。グリッド（列ヘッダーのリズム、セクション帯、スクロール登録、アクセシビリティ）は HkTable に残し、このコンポーネントがフィールド列ヘッダー（`header-<key>` スロット）、型付きセル描画（`cell-<key>` スロット）、ソート、編集、数式・リレーションの接合部を加えます。

**Vue 専用** です — Rust の双子はないため、このページに `hikari rust` フェンスはありません。データ層は `HkDataTable.ops.ts` の純関数群（ソート、フィルタ、検索、型変換、CSV、グループ、ページネーション、集計、仮想化ウィンドウ、リレーション helper）で、コンポーネントはその薄い殻です。

### 型付きフィールド

- `text` / `date` / `select` / `status` / `multi-select` はテキストとして描画。エディタはテキスト入力（複数選択はカンマで分割、select/status は trim）。
- `number` は数値を描画し数値入力で編集。解釈できない入力は 0 に化けず原文のまま残きます。
- `boolean` は真のときチェックを描画し、型変換された真偽値で編集します。
- `formula` は計算値を描画し、編集不可。
- `relation` はホストのフックまたは生の対象 id を描画します。`editable` ではプレーンテキストとして編集します（対象 id をカンマ区切り）— ピッカーが要るホストは自分の `cell-<key>` スロットを用意します。

### ソート、検索、フィルタ

列ヘッダーごとにソート制御を持ち、昇順 → 降順 → 解除を巡回して `sort-change` を発します。`search` はセル横断の部分一致、`filters` はフィールドキーから期待値への対応（select / status / boolean は完全一致、それ以外は大文字小文字を無視した部分一致）。どちらも props で、コンポーネントはツールバーを持ちません。

### 数式

`formula` フィールドは hikari-wasm-formula エンジンの式テキストを持ち、`useFormula` 経由で評価します。レコードは `evalFormulaBatch` でまとめて計算し、`toFormulaCells` でエンジンの値域に投影します（配列はカンマ結合、オブジェクトは空白）。エンジンエラーはセルを警告色にし、`code` / `detail` を title に載せます。

### リレーション

リレーションセルは対象レコードの id だけを保持します。コンポーネントは他の表を決して解決しません。`relationDisplay(field, value)` を渡し、ホストが自身で検索します。なしでは生の id をカンマ結合します。

### 編集

完全に **制御された** コンポーネントです。セルをダブルクリック、Enter または blur で確定、Escape でキャンセル。コンポーネントは `update:records`（新しい配列）と `cell-change` を発し、ホストの配列を決して変更しません — `update:records` を無視するホストは古い値を保持します。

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

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:records` | `HkDataRecord[]` |
| `cell-change` | `{ record: HkDataRecord; field: HkDataField; value: unknown }` |
| `sort-change` | <code>{ field: string &#124; null; direction: "asc" &#124; "desc" }</code> |

<!-- api:end -->
