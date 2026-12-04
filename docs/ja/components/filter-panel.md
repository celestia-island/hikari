---
title: FilterPanel フィルターパネル
icon: sliders-vertical
component:
  layer: layer2
  group: tables-lists
  order: 120
  vue: HkFilterPanel
  rust: FilterPanel
---

# FilterPanel

`HkFilterPanel` はフィルターのアフォーダンスの中の条件行のリストであり、ライブラリが**フィルター条件のモデル**を定義する唯一の場所です。条件は `{ key, op, value }`——どのフィールド、どの演算子、どの文字列——で、フィールドは `{ key, label, kind, options?, operators?, placeholder? }` です。パネルは条件ごとに 1 行（`[field label | operator toggles | value control | remove]`）と、成長の動詞を 1 つ、「Add condition」を表示し、それが宣言されたフィールドの選択器を開きます。

- これは [FilterBar](./filter-bar.md) のポップオーバーと [FilterTrigger](./filter-trigger.md) のヘッダーボタンの対になる半分です。それらのコンポーネントが*面*を所有し、こちらが*条件*を所有します。バーのフィールドスロットやトリガーの背後に置くことが組成のすべてです。
- 選択肢が最初から分かっている単一のファセット（プロバイダーの一覧、ステータスの集合）には行はまったく要りません。それは [FilterChip](./filter-chip.md) です。キーワードは [SearchTrigger](./search-trigger.md) です。
- 意味論は純粋関数（`hkFieldMatches`、`hkConditionMatches`、`sanitizeNumberInput`）としてもエクスポートされます。ページはパネルが記述するのとまったく同じ規則で自分の行をフィルターでき、サーバーもそれを再発明するのではなく同じ規則に従わせられます。

## インポート

```tsx
import {
  HkFilterPanel,
  hkConditionMatches,
  hkFieldMatches,
  sanitizeNumberInput,
} from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef, HkFilterOperator, HkFilterState } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FilterPanel, FilterFieldDef, FilterFieldKind, FilterOperator,
                                   // FilterCondition, FilterState, FilterOption, AddMenuState
use hikari_components::prelude::*; // FilterPanelProps, rsx!, VNode, EventHandler
```

Rust の形は `FilterPanel(FilterPanelProps { … })` で、状態の型はどちらの側でも `FilterState = Vec<FilterCondition>` です。`rsx!` の中では `fields` と `model_value` だけが重要で、`disabled`、`label`、3 つの制御される状態のプロップ、3 つのハンドラーはすべて「閉じた / なし」がデフォルトです。

## 条件のモデル：種類ごとの演算子と、その組み合わせ方

フィールドの種類ごとに固定の演算子の集合があります。`text` → `approx` / `napprox`（含む / 含まない）、`number` → `lt` / `lte` / `eq` / `gte` / `gt`、`select` → `eq` / `ne`、`date` → `gte` / `lte` です。フィールドの `operators` がその集合を上書きし、`[]` による上書きは空のままです（`??` は `undefined` のときだけ落ちます）。したがって演算子をひとつも提供しないフィールドもありえます。

同じフィールドは**多くの**条件を持てます。状態はマップではなく順序付きの配列だからです。それらは 2 つのクラスで組み合わさります。*一致*のクラス（`approx`、`select` では `eq` も）は OR で結合するので、`≈banana` と `≈apple` はどちらかを含む行に一致します。それ以外の条件はそれぞれ個別に成立する必要があり（AND）、`≥10` と `≤50` が帯をなし、`≉draft` が除外します。空の値は完全に省かれ、空のリストはすべてに一致します。

```hikari tsx
import {
  HkFilterPanel,
  hkFieldMatches,
} from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const fields: HkFilterFieldDef[] = [
  { key: "name", label: "Name", kind: "text" },
  { key: "amount", label: "Amount", kind: "number", placeholder: "0" },
  { key: "provider", label: "Provider", kind: "select", options: [
    { value: "deepseek", label: "DeepSeek" },
    { value: "openai", label: "OpenAI" },
  ] },
];
const state = ref<HkFilterCondition[]>([
  { key: "name", op: "approx", value: "banana" },
  { key: "name", op: "approx", value: "apple" },
  { key: "amount", op: "gte", value: "10" },
  { key: "amount", op: "lte", value: "50" },
]);

const sample = { name: "Apple juice", amount: "24" };
const text = fields[0];
const number = fields[1];

export default () => (
  <div style={frame}>
    <HkFilterPanel
      fields={fields}
      label="Ledger filters"
      modelValue={state.value}
      onUpdate:modelValue={(next: HkFilterCondition[]) => { state.value = next; }}
    />
    <p>{`${sample.name} matches text: ${hkFieldMatches(text.kind, state.value.filter((c) => c.key === "name"), sample.name)}`}</p>
    <p>{`${sample.amount} matches amount: ${hkFieldMatches(number.kind, state.value.filter((c) => c.key === "amount"), sample.amount)}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:420px",
        FilterPanel {
            label: Some("Ledger filters".to_string()),
            fields: vec![
                FilterFieldDef {
                    key: "name".to_string(),
                    label: "Name".to_string(),
                    kind: FilterFieldKind::Text,
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "amount".to_string(),
                    label: "Amount".to_string(),
                    kind: FilterFieldKind::Number,
                    placeholder: Some("0".to_string()),
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "provider".to_string(),
                    label: "Provider".to_string(),
                    kind: FilterFieldKind::Select,
                    options: vec![
                        FilterOption { value: "deepseek".to_string(), label: "DeepSeek".to_string() },
                        FilterOption { value: "openai".to_string(), label: "OpenAI".to_string() },
                    ],
                    ..Default::default()
                },
            ],
            model_value: vec![
                FilterCondition {
                    key: "name".to_string(),
                    op: FilterOperator::Approx,
                    value: "banana".to_string(),
                },
                FilterCondition {
                    key: "name".to_string(),
                    op: FilterOperator::Approx,
                    value: "apple".to_string(),
                },
                FilterCondition {
                    key: "amount".to_string(),
                    op: FilterOperator::Gte,
                    value: "10".to_string(),
                },
                FilterCondition {
                    key: "amount".to_string(),
                    op: FilterOperator::Lte,
                    value: "50".to_string(),
                },
            ],
        }
    }
}
```

どちらのカードも同じ 4 つの行を表示します。TSX のカードはさらに、各フィールドのサンプル行 1 つについて `field_matches` を出力します（「Apple juice」はテキストのクラスに当たり、「24」は帯の内側に収まります）。TSX のカードでの値の編集はライブで、コントロールは本物ですが、Rust の行は与えられた状態を描くだけです。

## 固定の行、選択器、未宣言のキー

パネルは**2 つの条件のクラス**を持ちます。`pinned` で宣言されたフィールドは先頭の恒久的な行として描画されます。フィールドごとに 1 行、常に表示、決して削除できません。クリアはその値のコントロール自身の「All」の項目です。固定のフィールドは選択器に決して現れません。それ以外のフィールドは「Add condition」の背後でオンデマンドに残り、そのメニューが追加可能なフィールドを並べます。パネルがすでに同一の空の条件で保持しているフィールドを選び直しても何も追加されません。

キーがもはや宣言されたフィールドに一致しない状態の項目（ライブの状態の下でページがフィールドを改名した場合）も依然として描画されます。生のキーを名乗る素の行で、削除はできるが編集はできません。レガシーの状態が黙って消えることは決してありません。

> **Rust の欠落。** `FilterFieldDef` には `pinned` フィールドがなく、Rust のパネルはすべての状態の項目を普通の削除可能な行として描画します。固定の帯は Vue 専用の形です。Rust 側では、常設のフィールドをその「All」の項目と同じ方法——値が空のセレクト条件——で表現してください。選ばれるまでは何もフィルターしません。

```hikari tsx
import { HkFilterPanel } from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };
const fields: HkFilterFieldDef[] = [
  { key: "scope", label: "Scope", kind: "select", pinned: true, options: [
    { value: "", label: "All scopes" },
    { value: "own", label: "Owned by me" },
    { value: "team", label: "My team" },
  ] },
  { key: "name", label: "Name", kind: "text" },
  { key: "created", label: "Created", kind: "date" },
];
const state = ref<HkFilterCondition[]>([{ key: "name", op: "approx", value: "atlas" }]);

export default () => (
  <div style={frame}>
    <HkFilterPanel
      fields={fields}
      modelValue={state.value}
      onUpdate:modelValue={(next: HkFilterCondition[]) => { state.value = next; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:460px",
        FilterPanel {
            fields: vec![
                FilterFieldDef {
                    key: "scope".to_string(),
                    label: "Scope".to_string(),
                    kind: FilterFieldKind::Select,
                    options: vec![
                        FilterOption { value: "own".to_string(), label: "Owned by me".to_string() },
                        FilterOption { value: "team".to_string(), label: "My team".to_string() },
                    ],
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "name".to_string(),
                    label: "Name".to_string(),
                    kind: FilterFieldKind::Text,
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "created".to_string(),
                    label: "Created".to_string(),
                    kind: FilterFieldKind::Date,
                    ..Default::default()
                },
            ],
            model_value: vec![
                FilterCondition {
                    key: "scope".to_string(),
                    op: FilterOperator::Eq,
                    value: String::new(),
                },
                FilterCondition {
                    key: "name".to_string(),
                    op: FilterOperator::Approx,
                    value: "atlas".to_string(),
                },
            ],
        }
    }
}
```

TSX のカードは固定の帯を 2 つのオンデマンドの行の上に表示します。Rust のカードは同じ 2 つの条件の行を再現し、スコープは普通の行として、その空の値がローカライズされた「All」の項目として描画されます。目に見える違いは、固定の行に削除の動詞がないことと、その位置が固定されていることで、Vue 専用の形です。

## 制御された状態：Vue が ref に保つもの、Rust がプロップとして受け取るもの

Vue は 3 つの一時的なものをローカルの ref に保ちます。選択器（`addMenuOpen`、`addHighlight`）と、各行自身のポップアップのコントロール（`open`）です。Rust のミラーは 3 つすべてをプロップとして受け取り（`add_menu_open`、`add_highlight: i32`（`-1` = なし）、`open_row: Option<u32>`）、`on_add_menu_change`、`on_open_row_change`、`on_value_change` を外に出します。1 つのホストの配線がパネル全体を駆動し、ミラーは何も記憶しません。Vue の `watch(fields)` による調停は純粋関数 `add_menu_reconciled`（空のメニューでは選択器を閉じ、範囲外のハイライトを丸め込む）になり、キーボードのモデルは `add_menu_key`（矢印は折り返してハイライトを移し、Enter / Space で確定、Escape は 1 つのレイヤーを閉じてバブルを止める）です。

**スナップショットはポップオーバーのレイヤーを走らせられません。** Rust の選択器はパネルの絶対配置された*兄弟*として描画されます（Vue は自前のものをテレポートし、どちらも静的なプレビューでは実行されません）。そのため下の例は `add_menu_open: true` と `add_highlight: 1` を渡して、開いた選択器を静的に描きます。TSX の側では選択器は本物のポップオーバーです。「Add condition」を押すと同じコマが見えます。

```hikari tsx
import { HkFilterPanel } from "@celestia-island/hikari";
import type { HkFilterFieldDef } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const fields: HkFilterFieldDef[] = [
  { key: "name", label: "Name", kind: "text" },
  { key: "amount", label: "Amount", kind: "number" },
  { key: "created", label: "Created", kind: "date" },
];

export default () => (
  <div style={frame}>
    <HkFilterPanel fields={fields} modelValue={[]} onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:420px",
        FilterPanel {
            fields: vec![
                FilterFieldDef {
                    key: "name".to_string(),
                    label: "Name".to_string(),
                    kind: FilterFieldKind::Text,
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "amount".to_string(),
                    label: "Amount".to_string(),
                    kind: FilterFieldKind::Number,
                    ..Default::default()
                },
                FilterFieldDef {
                    key: "created".to_string(),
                    label: "Created".to_string(),
                    kind: FilterFieldKind::Date,
                    ..Default::default()
                },
            ],
            model_value: Vec::new(),
            add_menu_open: true,
            add_highlight: 1,
        }
    }
}
```

Rust のカードは空のパネルを、選択器を開き 2 つ目のフィールドをハイライトした状態で描きます。TSX のカードは選択器を閉じた空の状態で始まり、クリックで開きます。もう 1 つの Rust 専用の状態は、一度に 1 つの行のポップアップです。`open_row: Some(0)` は最初の行の値のコントロールを開きますが、Vue では各行が自前の ref を持てます。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `fields` | `Array as PropType<HkFilterFieldDef[]>` | — | ✓ |
| `modelValue` | `Array as PropType<HkFilterState>` | `() => []` | — |
| `disabled` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `HkFilterState` |

### Rust

**プロップ** — `FilterPanel`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `fields` | `Vec<FilterFieldDef>` | `[]` | The page's declared fields (Vue: `fields`, required). |
| `model_value` | `FilterState` | `Default::default()` | The visible row list — the single source of truth (Vue: `modelValue`). |
| `disabled` | `bool` | `false` | — |
| `label` | `Option<String>` | `None` | Panel aria-label (Vue: `label`, defaulting to the localized "Filters"). |
| `add_menu_open` | `bool` | `false` | The add-condition chooser's visibility (Vue: the local `addMenuOpen`). |
| `add_highlight` | `i32` | `-1` | The chooser's highlighted row (Vue: the local `addHighlight`). |
| `open_row` | `Option<u32>` | `None` | The row whose popup control is open (Vue: each row control's local `open`; the mirror carries one index — see the header delta). |
| `on_value_change` | `Option<EventHandler<FilterState>>` | `None` | Fires with the next state (Vue: `update:modelValue`). |
| `on_add_menu_change` | `Option<EventHandler<AddMenuState>>` | `None` | Fires with the next chooser state (Vue: the `addMenuOpen` / `addHighlight` ref writes). |
| `on_open_row_change` | `Option<EventHandler<Option<u32>>>` | `None` | Fires with the row whose popup should open (`None` = close them all). |

<!-- api:end -->

## アクセシビリティ

- パネルのルートは `label`（`aria-label`）——「Ledger filters」——で名付けられ、シートが読む `data-active` / `data-empty` のマーカーを持ちます。どちらも読み上げられません。
- 各行の演算子の列は「`<field label> — <panel label>`」と名付けられた `role="group"` なので、演算子のグリフはそのフィールドとともに読まれます。各演算子は本物のボタンで、選ばれたものは `aria-pressed` を持ち、`aria-label` と対応する `title` もあります。ラベルは実際の操作（「contains」「at least」）であり、グリフの名前であることは決してありません。
- `[D]` Rust 側では、`select` フィールドの正確な組は **equals / not equals**（= / ≠）として描画され名付けられますが、Vue はあいまいな組のグリフと語（≈「fuzzy match」）に差し替えます。`condition_matches` と一致するのは一致（tairitsu）の形であり、Vue の文言は基準ではなく逸脱として扱ってください。
- 削除の動詞は `aria-label` / `title` が「Remove condition」のボタンです。同じフィールドに複数の条件を描画するなら、行のコンテキストにフィールド名を足してください（「Remove condition: Name, contains banana」）。デフォルトのラベルは兄弟を区別しないからです。
- 成長の動詞は `aria-haspopup="menu"` で、ライブな `aria-expanded` と `data-state` を持ちます。その選択器は「Choose a field to add」と名付けられた `role="menuitem"` のボタンからなる `role="menu"` です。フォーカスはトリガーに残り、矢印がハイライトを移します。自前の選択器を描画するなら、ホストがこの巡回パターンを写さなければなりません。
- 固定の行は削除の動詞を持たないので、ユーザーはそのフィールドを落とせません。行の値のコントロールが唯一の動詞です。状態が自明でなければ、ラベルやヒントでそう述べてください。
- 未宣言のキーの行は無反応です。照らし合わせて編集する宣言がないので、演算子のボタンもコントロールも `disabled` です。それでも削除はできます。

## 関連コンポーネント

- [FilterBar](./filter-bar.md) — このパネルをインラインまたはポップオーバーでホストするストリップ。
- [FilterTrigger](./filter-trigger.md) — これをダイアログとしてホストするヘッダーのボタン。
- [FilterChip](./filter-chip.md) — 既知の 1 つの選択肢の集合のための、ファセットの代替。
- [SearchTrigger](./search-trigger.md) — フィルターのボタンの隣に座る、キーワードの twin。
