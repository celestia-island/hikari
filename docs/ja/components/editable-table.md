---
title: 編集可能テーブル
icon: table-properties
component:
  layer: layer2
  group: tables-lists
  order: 20
  vue: HkEditableTable
---

# Editable Table

`HkEditableTable` は [HkTable](./table.md) の**上に組成された**インライン編集のシェルです。グリッド、ヘッダーのリズム、行のホバー、セクションのバンド、スクロールの登録、そして構造とアクセシビリティに関するあらゆる判断はその 1 つのコンポーネントに残り、このシェルはその上に編集可能なレイヤー——どのスロットがセルを描くか、削除のアフォーダンスをどこに置くか、無効な行ごとに 1 行の検証行、グリッド下の行追加バンド——を足します。したがって `HkTable` の内部への変更は、編集可能グリッドをフォークすることなく、そのまま届きます。

**Vue 専用**です。Rust の twin はないため、このページに `hikari rust` のフェンスはありません。ミラーのファミリーはグリッドの 2 つ目の実装を持たず、編集可能な Rust ホストはエディターを自前のセルに組み込むか、[Table](./table.md) を読み取り専用で使います。

完全に**制御**されています。シェルが `rows` を変更することも、行のオブジェクトを変更することも決してありません。シェルは意図（`add`、`remove(row, index)`）を emit し、ホストがそれを自分のリアクティブな配列に適用します。検証はレンダリングのたびにシェルが呼ぶ純粋関数です。これによってアンドゥのスタック、サーバードラフト、未保存変更のガードが可能になり、セルの編集が、シェルは場所とアクセシビリティの配線だけを与えるところの、*あなたの*データへ emit する*あなたの*エディターになるのです。

- 行が読み取り専用で、用途が閲覧や一括選択なら [HkTable](./table.md) を直接使ってください。このシェルが意図的に再公開しない機能（ソート、ドラッグ、選択）もそちらにあります。
- 各レコードが列のグリッドとしてより、タイトル / サブタイトル / 末尾のコントロールからなる行として読んだほうがよいなら [HkCardList](./card-list.md) を使ってください。
- ここでの追加 / 削除のアフォーダンスは素のアイコンボタンです。ページレベルの「作成」アクションは、ページのクロームに置く [HkButton](./button.md) に属します。

## インポート

```tsx
import {
  HkEditableTable,
  type HkEditableColumn,
  type HkEditableCellSlotProps,
  type HkEditableRowErrorSlotProps,
} from "@celestia-island/hikari";
```

## 列、行、スロットの契約

列の形は `HkTable` の形を削って写したものです。`key`、`title`、そして任意で `width`、`align`、`headerLabel`（グリフ列のためのスクリーンリーダー専用の名前）です。ソート、ドラッグ、選択のフラグは再公開されません。シェルはそれらを転送しないからです。

グリッドのセルは**スロットの組**から来ます。列のキーごとに 1 組です。

- `cell-<key>` — その列の**表示**。省略すると、シェルは `HkTable` に `row[key]` をテキストとして描かせます。
- `edit-<key>` — **エディター**。ホストが所有する任意の要素（自前の入力、自前のセレクト、素の `contenteditable`）です。エディターは**テーブルが有効な間**は表示スロットに優先します。`disabled` が設定されるとシェルは表示スロットに戻るので、`disabled` のフラグ 1 つで、ホストがスロットを差し替えることなくグリッド全体を読める読み取り専用グリッドにできます。
- `row-error` — 無効な行のためのメッセージ行。

どちらのセルスロットも同じペイロード `{ row, value, index, error, errorId, disabled }` を受け取ります。`index` は 0 始まりの**表示上の**位置（シェルが自前の行の参照に使うのと同じインデックス）、`error` はその行のメッセージか `null`、`errorId` は描画されたエラー行の id です。行が正常なら `null` になるので、エディターは読むものがあるときだけ `aria-describedby` に束ねます。

`rowKey` は必須です。グリッドのキーとエラー行のための行の同一性だからです。`rowKey` のフィールドが欠けている行は、`HkTable` と同じく表示インデックスにフォールバックします。

セルはスロットとして与えられ、スロット関数は列をオブジェクトのキーとして受け取るので、名前は引用符付きのキーとして書きます。`v-slots={{ "edit-name": … }}`。ある列に `cell-<key>` も `edit-<key>` もなければ、その列は `HkTable` 自身のテキストセルのままです。

```hikari tsx
import {
  HkEditableTable,
  HkInput,
  type HkEditableCellSlotProps,
  type HkEditableColumn,
} from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

interface Tier {
  id: string;
  name: string;
  price: string;
}

const frame: CSSProperties = { width: "560px" };

const columns: HkEditableColumn[] = [
  { key: "name", title: "Plan" },
  { key: "price", title: "Unit price", align: "right", width: "180px" },
];

const rows = ref<Tier[]>([
  { id: "t-1", name: "Standard", price: "49" },
  { id: "t-2", name: "", price: "12" },
]);

function update(id: string, key: "name" | "price", next: string) {
  rows.value = rows.value.map((row) => (row.id === id ? { ...row, [key]: next } : row));
}

const editor = (key: "name" | "price") =>
  ({ row, value, errorId, disabled }: HkEditableCellSlotProps) => (
    <HkInput
      modelValue={String(value ?? "")}
      disabled={disabled}
      aria-describedby={errorId ?? undefined}
      onUpdate:modelValue={(next: string) => update(String(row.id), key, next)}
    />
  );

const validate = (row: Record<string, unknown>) => {
  const name = String(row.name ?? "").trim();
  const price = String(row.price ?? "").trim();
  if (!name) return "A plan needs a name.";
  if (!price) return "The unit price is required.";
  return null;
};

export default () => (
  <div style={frame}>
    <HkEditableTable
      columns={columns}
      rows={rows.value}
      rowKey="id"
      validate={validate}
      canAdd
      canRemove={() => rows.value.length > 1}
      onAdd={() => {
        rows.value = [...rows.value, { id: `t-${rows.value.length + 1}`, name: "", price: "" }];
      }}
      onRemove={(row: Record<string, unknown>) => {
        rows.value = rows.value.filter((entry) => entry.id !== row.id);
      }}
      v-slots={{ "edit-name": editor("name"), "edit-price": editor("price") }}
    />
  </div>
);
```

このカードから読み取る価値のある細部が 2 つあります。2 行目は空の名前で始まるため、誰も触る**前に**そのメッセージ行がグリッドの下に出ています。既存の行の必須フィールドは最初の描画から無効であり、だからこそデフォルトの行はその行に名前を付けます（「Row 2: …」）。そして `canRemove` は行が 1 つになると `false` を返すので、最後の行のゴミ箱ボタンは消えるのではなく無効として描画されます。

## 検証行と読み取り専用スイッチ

`validate(row, rows)` は**レンダリングのたびに、行ごとに**呼ばれ、変更をまたいでキャッシュされることはありません。ネストしたフィールドをその場で変更するホスト（`row.email` への `v-model`）でも新しいメッセージを受け取ります。真実は配列の同一性だからです。`null`、空文字列、文字列以外の戻り値は正常とみなされ、それ以外はすべて無効です。

シェルが所有するのはメッセージが*どこ*へ行き、*どの* id をまとうかであって、文言ではありません。無効な行はそれぞれグリッド下の丁寧なライブリージョン内に 1 つの `<li>` を持ち、行の同一性でキー付けされ、セルに `errorId` として渡した id が付きます。デフォルトのテキストはローカライズされた「Row N: message」（1 始まりなので最初の行は「Row 1」）で、`row-error` スロットがそれをホスト自身の文言に置き換えます。削除ボタンのラッパーもその行の `data-row-invalid` を持つので、スタイルシートが末尾のセルを淡く塗れます。グリッド自体には無効な行の塗りはありません。

`disabled` はグリッド全体のための 1 つのスイッチです。すべてのエディタースロットが表示スロットに戻り、削除ボタンと追加バンドは無反応になり、ルートは `data-disabled` を持ちます。スロットを差し替える必要は何もありません。

```hikari tsx
import {
  HkEditableTable,
  HkInput,
  type HkEditableCellSlotProps,
  type HkEditableColumn,
} from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "560px" };

const columns: HkEditableColumn[] = [
  { key: "key", title: "Environment variable" },
  { key: "value", title: "Value" },
];

const rows = [
  { id: "v-1", key: "DATABASE_URL", value: "" },
  { id: "v-2", key: "LOG_LEVEL", value: "debug" },
];

const validate = (row: Record<string, unknown>) =>
  String(row.value ?? "").trim() ? null : `${String(row.key)} has no value.`;

const readOnlyEditor = ({ value, errorId }: HkEditableCellSlotProps) => (
  <HkInput modelValue={String(value ?? "")} disabled aria-describedby={errorId ?? undefined} />
);

export default () => (
  <div style={frame}>
    <HkEditableTable
      columns={columns}
      rows={rows}
      rowKey="id"
      validate={validate}
      disabled
      canRemove={() => true}
      canAdd
      v-slots={{
        "edit-key": readOnlyEditor,
        "edit-value": readOnlyEditor,
        "row-error": ({ index, error }: { index: number; error: string }) => (
          <span>{`Line ${index + 1}: ${error}`}</span>
        ),
      }}
    />
  </div>
);
```

そのグリッドは端から端まで無効ですが、読み手が必要とするものはすべて表示しています。エディターは無効状態で描画され、`DATABASE_URL` は自分の検証行を告知し（`row-error` スロットで書き換えられています）、追加バンドと削除ボタンは存在するが無反応です。ここでの行の形に注意してください。`value` はホストが通常編集するセルなので、エディターの隣に表示スロットを置いてください。`cell-value` のないグリッドは*いつでも* `row[key]` を素の HkTable のテキストにフォールバックし、そのフォールバックは表示スロットが加えた書式をすべて捨ててしまいます。

## 追加、削除、末尾の列

`canAdd` はグリッドの下に標準の追加動詞を描画します — 24px ghost のプラスアイコンボタン(アクセシブルな名前は addLabel 由来)、押すとペイロードなしで `add` を emit し、ホストが自前のドラフト行を追加します。`canRemove` は**行ごとのゲート**です。これを渡すだけで合成の末尾列（幅 48px、右揃え、スクリーンリーダー専用の「Row actions」ラベルがヘッダー）が描画され、各行にはゴーストのゴミ箱ボタンが付きます。ただしゲートがその行について `false` を返した場合を除きます。削除ボタンはテーブル全体が無効な間は無効になり、伝播を止めるので `HkTable` のコピーレイヤーと行ハンドラーは押下を見ません。そして描画された行を添えて `remove(row, index)` を emit します。ホストはインデックスを信じるのではなく、同一性でフィルターできます。

`addLabel`、`emptyText`、`caption` とデフォルトの文字列は、ライブラリの i18n テーブル（`hikari::editableTable.*`）を通してローカライズされます。`emptyText` を渡すのは、グリッドが「まだ行がありません」より具体的なことを言うための手段です。

3 つ目のサンプルはシェル自身のライフサイクルも示します。空のグリッドはヘッダーを保つので、空状態は空白の面ではなくセルになります。

```hikari tsx
import {
  HkEditableTable,
  HkInput,
  type HkEditableCellSlotProps,
  type HkEditableColumn,
} from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

interface CustomField {
  id: string;
  label: string;
  hint: string;
}

const frame: CSSProperties = { width: "520px" };

const columns: HkEditableColumn[] = [
  { key: "label", title: "Field" },
  { key: "hint", title: "Hint" },
];

const rows = ref<CustomField[]>([]);

function update(id: string, key: "label" | "hint", next: string) {
  rows.value = rows.value.map((row) => (row.id === id ? { ...row, [key]: next } : row));
}

const editor = (key: "label" | "hint") =>
  ({ row, value, errorId, disabled }: HkEditableCellSlotProps) => (
    <HkInput
      modelValue={String(value ?? "")}
      disabled={disabled}
      aria-describedby={errorId ?? undefined}
      onUpdate:modelValue={(next: string) => update(String(row.id), key, next)}
    />
  );

const validate = (row: Record<string, unknown>) =>
  String(row.label ?? "").trim() ? null : "Give the field a label.";

export default () => (
  <div style={frame}>
    <HkEditableTable
      columns={columns}
      rows={rows.value}
      rowKey="id"
      caption="Custom form fields"
      emptyText="No custom field yet"
      canAdd
      validate={validate}
      onAdd={() => {
        rows.value = [...rows.value, { id: `f-${rows.value.length + 1}`, label: "", hint: "" }];
      }}
      onRemove={(row: Record<string, unknown>) => {
        rows.value = rows.value.filter((entry) => entry.id !== row.id);
      }}
      v-slots={{ "edit-label": editor("label"), "edit-hint": editor("hint") }}
    />
  </div>
);
```

空のカードにもヘッダーとキャプションがあります。追加バンドを押すとドラフト行が置かれ、その空のラベルがすぐに検証行を立ち上げます。また `canRemove` のゲートがなければグリッドには末尾列がまったくないので、削除のアフォーダンスはデフォルトではなくオプトインです。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `columns` | `Array as PropType<HkEditableColumn[]>` | — | ✓ |
| `rows` | `Array as PropType<Record<string, unknown>[]>` | `() => [] as Record<string, unknown>[]` | — |
| `rowKey` | `String` | — | ✓ |
| `validate` | <code>Function as PropType&lt; (row: Record&lt;string, unknown&gt;, rows: Record&lt;string, unknown&gt;[]) =&gt; string &#124; null &gt;</code> | `undefined` | — |
| `canAdd` | `Boolean` | `false` | — |
| `canRemove` | `Function as PropType<(row: Record<string, unknown>) => boolean>` | `undefined` | — |
| `addLabel` | `String` | `undefined` | — |
| `emptyText` | `String` | `undefined` | — |
| `caption` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `add` | — |
| `remove` | `Record<string, unknown>, number` |

<!-- api:end -->

## アクセシビリティ

- グリッドは `HkTable` なので、そのセマンティクスはテーブルのものです。`<thead>` を 1 つ持つ本物の `<table>`、列ごとの列ヘッダー、そしてテーブルの名前としてのスクリーンリーダー専用の `caption` です。空のグリッドもヘッダー行と「行なし」のセルを描画し、シェルはそのセルを HkTable 自身のデフォルトではなく `emptyText` で埋めます。
- 無効な行のメッセージはグリッド下の `aria-live="polite"` リージョン内の `<li>` で、それぞれがセルスロットに `errorId` として渡された生成 id を持ちます。その id をエディターの `aria-describedby` に束ねれば、スクリーンリーダーのユーザーはフィールドを離れた後だけでなく、フィールドと一緒にメッセージを聞けます。正常な行では id は `null` なので、条件付きで束ねてください。
- 末尾の削除ボタンのアクセシブル名は「`Remove row` + 1 始まりの行番号」で、末尾列のヘッダーセルは `aria-label` として「Row actions」を持ちます（表示テキストはなし）。削除のアフォーダンスは両方向で名付けられています。
- 追加動詞は標準の 24px ghost プラスアイコンボタンで、`addLabel`（デフォルトはローカライズされた「Add row」）でラベル付けされます。したがってグリッドの後に自然な Tab 順で到達でき、自分が追加する行を告知します。
- `disabled` は見た目だけの状態ではありません。エディターは消え（表示スロットが引き継ぎ）、削除ボタンはネイティブの `disabled` 属性を持って Tab 順から外れ、追加ボタンも同様です。1 つの行について「まだ編集可能ではない」を表すためにグリッドを無効にしないでください。代わりにその行自身のエディターの状態を使ってください。

## 関連コンポーネント

- [HkTable](./table.md) — このシェルが組成するグリッド。ソート、ドラッグ、選択、行アクションはそちらにあります。
- [HkInput](./input.md) — ほとんどのセルが使うエディター。独自の label / hint / error の配線を備えます。
- [HkButton](./button.md) — 追加バンドではない、ページレベルの作成アクション。
- [HkCardList](./card-list.md) — 列より行として読んだほうがよいレコードのための行形の代替。
