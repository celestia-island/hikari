---
title: フィルターチップ
icon: funnel-plus
component:
  layer: layer2
  group: tables-lists
  order: 150
  vue: HkFilterChip
  rust: FilterChip
---

# FilterChip

`HkFilterChip` はフィルターのファミリーのファセットの一員です。ポップオーバー（モバイルではボトムシート）を開くチップのトリガーで、その中に複数選択のピルグループ——あるカテゴリの選択肢がすべて 1 か所に——を保持します。チップ自身のテキストが選択を写すので、ページは何も開かずに自分のフィルターの状態を読めます。

- ページが少数の**列挙された**ファセットを並べてフィルターするときに使ってください。プロバイダー、ティア、リージョンなどで、それぞれが既知の値の集合であり、集合の中での選択は OR で結合します。自由形式の条件には [FilterTrigger](./filter-trigger.md) と [FilterPanel](./filter-panel.md) を、常に見えている行には [FilterBar](./filter-bar.md) を使ってください。
- チップは `toggle` ではありません。`toggle(value)` は**1 つ**の選択肢が反転したことを報告し、`all()` は全ピルを報告します。「すべて」がクリアを意味するか全部を選ぶことを意味するかは**ホスト**が決めます。選択された値はここで変わることはありません。`selected` が唯一の真実の源です。
- ピルグループ自体は [PillToggleGroup](./pill-toggle-group.md) です。このコンポーネントがトリガー、ラベルのミラー、ポップアップを足します。

## インポート

```tsx
import { HkFilterChip } from "@celestia-island/hikari";
import type { HkPillToggleGroupOption } from "@celestia-island/hikari/components/HkPillToggleGroup";
```

```rust
use hikari_components::*;          // FilterChip, FilterChipOption
use hikari_components::prelude::*; // FilterChipProps, rsx!, VNode, EventHandler
```

`HkPillToggleGroupOption` はルートのバレルのエクスポートでは**ありません**。パッケージのルートからの名前付きインポートは失敗し（`TS2305: Module '"@celestia-island/hikari"' has no exported member 'HkPillToggleGroupOption'`）、上のサブパスのインポートが解決する綴りです。Rust の形は `FilterChip(FilterChipProps { … })` で、その選択肢の型は `FilterChipOption`（`value`、`label`、`icon`、`trailing`）です。`rsx!` の中では `options`、`selected`、`hint`、3 つのグリフの継ぎ目、ハンドラーを省略でき、`label` と `all_label` は必須です。

## ラベルのミラーと全ピル

チップのテキストは、何も選ばれていなければ `allLabel`、そうでなければ選ばれたラベルを**正規の選択肢の順序**（クリックした順ではありません）でカンマで結合し、3 つで打ち切って ` +N` を付けたものです。12 個も選ばれたファセットがストリップを広げてはなりません。`chipText` はチップが別のことを言うホストのためにミラーを完全に上書きします（範囲の回廊なら「VI – ★」と読めます）。アクセシブル名も同じ規則に従い、選択がなければ `label` だけ、選択か上書きが関われば `label: chipText` となり、見えている状態が素のカテゴリ名に覆い隠されることは決してありません。 `icon` はトリガーを**アイコンアンカー**のボタンに切り替えます。折りたたまれたチップは、その文字の代わりにそのグリフ（組み立て済みの vnode、`h('svg', …)` など）を、ゴーストのツールバーボタン（ファミリーの 28px のアイコンの段）として描きます。選択状態はそのバリアント自身の `--on` の面に乗ります。`label` はアクセシブル名のままなので、ボタンが名前のないグリフとして読まれることは決してなく、選択のミラーは、目には見えなくなってもその名前には届きます。

先頭の「すべて」のピルは、ちょうど何も選ばれていないときに有効の色をまといます。「すべて」はアクションではなく状態です。押すと `all()` を emit し、それ自体では何も変えません。

```hikari tsx
import { HkFilterChip } from "@celestia-island/hikari";
import type { HkPillToggleGroupOption } from "@celestia-island/hikari/components/HkPillToggleGroup";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const options: HkPillToggleGroupOption[] = [
  { value: "deepseek", label: "DeepSeek" },
  { value: "openai", label: "OpenAI" },
  { value: "anthropic", label: "Anthropic" },
  { value: "google", label: "Google" },
];
const open = ref(false);
const selected = ref(new Set(["deepseek", "openai", "anthropic", "google"]));

function toggle(value: string) {
  const next = new Set(selected.value);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  selected.value = next;
}

export default () => (
  <div style={frame}>
    <HkFilterChip
      label="Provider"
      allLabel="All providers"
      options={options}
      selected={selected.value}
      open={open.value}
      onUpdate:open={(value: boolean) => { open.value = value; }}
      onToggle={(value: string) => { toggle(value); }}
      onAll={() => { selected.value = new Set(); }}
    />
    <p>{`Selected: ${selected.value.size}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:420px",
        FilterChip {
            label: "Provider".to_string(),
            all_label: "All providers".to_string(),
            options: vec![
                FilterChipOption {
                    value: "deepseek".to_string(),
                    label: "DeepSeek".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "openai".to_string(),
                    label: "OpenAI".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "anthropic".to_string(),
                    label: "Anthropic".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "google".to_string(),
                    label: "Google".to_string(),
                    ..Default::default()
                },
            ],
            selected: vec![
                "deepseek".to_string(),
                "openai".to_string(),
                "anthropic".to_string(),
                "google".to_string(),
            ],
        }
    }
}
```

4 つすべてが選ばれているので、どちらのカードも **DeepSeek, OpenAI, Anthropic +1** と読み、チップは有効の顔をまといます。TSX のカードでチップを押すとピルグループが開きます。Rust のカードは閉じたスナップショットで、そこではポップオーバーは開きません。

## ポップアップ、ヒント、ホストの継ぎ目

ポップアップの中では、すべてのピルは `aria-pressed` を持つ `role` なしのボタンです（グループは `label` で名付けられた `role="group"`）。各ピルは先頭のグリフ（`icon`）と末尾のグリフ（選択肢ごとに `trailing`、全ピルには `allTrailing`）を運べます。`hint` はグループの下に 1 行を追加します。ファセットの意味論（「複数選択」「ほかをクリアする」）はコンポーネントではなく、ホストが語る物語です。`chipText` は前述のとおりミラーを上書きします。

ホストの継ぎ目は、このコンポーネントの仕事ではないストリップレベルの関心事のためにあります。並び順 / 方向の矢印（トリガーには `renderChipTrailing`、各ピルには `renderPillTrailing(value)`）、ポップアップの内容の内側の余白（`padding`、デフォルトは `lg`。ポップアップはメニューの声ではなく内容を保持するからです）、そして自前の閉じ方を所有するバー向けの外側クリックでの閉じ（`closeOnBackdrop`）です。

```hikari tsx
import { HkFilterChip } from "@celestia-island/hikari";
import type { HkPillToggleGroupOption } from "@celestia-island/hikari/components/HkPillToggleGroup";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const options: HkPillToggleGroupOption[] = [
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "quarter", label: "This quarter" },
];
const open = ref(true);
const selected = ref(new Set(["month"]));

export default () => (
  <div style={frame}>
    <HkFilterChip
      label="Range"
      allLabel="All time"
      options={options}
      selected={selected.value}
      open={open.value}
      hint="Out-of-range requests stay visible."
      chipText="This month"
      onUpdate:open={(value: boolean) => { open.value = value; }}
      onToggle={(value: string) => { selected.value = new Set(value === "" ? [] : [value]); }}
      onAll={() => { selected.value = new Set(); }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        FilterChip {
            label: "Range".to_string(),
            all_label: "All time".to_string(),
            options: vec![
                FilterChipOption {
                    value: "week".to_string(),
                    label: "This week".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "month".to_string(),
                    label: "This month".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "quarter".to_string(),
                    label: "This quarter".to_string(),
                    ..Default::default()
                },
            ],
            selected: vec!["month".to_string()],
            chip_text: Some("This month".to_string()),
            hint: Some("Out-of-range requests stay visible.".to_string()),
            open: true,
        }
    }
}
```

ここではチップのテキストは明示的な上書き `This month` で、ヒントの行がピルの下に座ります。どちらのカードもこの**開いた**コマを示します。TSX のカードは `open` の ref が true から始まるからで、Rust のカードはスナップショットが開く唯一の方法が `open: true` だからです。TSX のチップを閉じると、同じ上書きのテキストを持つ畳まれたトリガーが見えます。

## 単一選択のファセット、Rust の欠落、色調

**単一**選択として振る舞わなければならないファセットはホストの規則であり、コンポーネントの規則ではありません。`onToggle` を読み、`selected` をその 1 つの値だけで組み直してください（上の例がそうしています）。ピルグループは構造上、複数選択です。

> **Rust の欠落。** ミラーには 4 つあります。ここに挙げるのは Vue 側だけのプロップと継ぎ目であり、こちら側の取りこぼしではありません。`selected` は `Set` ではなく `Vec<String>` です（契約が必要とするのはメンバーシップだけであり、Vec ならプロップを比較可能に保てます）。`icon` はグループが解決するコンポーネントや名前ではなく `Element` のスロットです。**アイコンアンカーのモードもありません** — トリガーは常にテキストを描き、こちら側の `icon` はピルの先頭のグリフ（`FilterChipOption::icon`）を指します。そして**色調の経路がありません**。Vue の `options[].tone` / `data-tone`（レーンごとの色相の淡い色）に対応物がないので、ミラーは `data-active` だけを emit します。ベンダー化されたシートの色調の規則は、Rust の形では誤りなのではなく無効です。

Rust にはモバイルのボトムシートの分岐もありません。`sheetOnMobile` は Vue がポップオーバーのランタイムから得る見せ方で、ミラーはアンカーされたレイヤーを保ち、形状係数はホストが決めます。

```hikari tsx
import { HkFilterChip } from "@celestia-island/hikari";
import type { HkPillToggleGroupOption } from "@celestia-island/hikari/components/HkPillToggleGroup";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const options: HkPillToggleGroupOption[] = [
  { value: "free", label: "Free" },
  { value: "pro", label: "Pro" },
];
const open = ref(false);
const selected = ref(new Set<string>());

export default () => (
  <div style={frame}>
    <HkFilterChip
      label="Tier"
      allLabel="All tiers"
      options={options}
      selected={selected.value}
      open={open.value}
      padding="sm"
      onUpdate:open={(value: boolean) => { open.value = value; }}
      onToggle={(value: string) => { selected.value = new Set([value]); }}
      onAll={() => { selected.value = new Set(); }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        FilterChip {
            label: "Tier".to_string(),
            all_label: "All tiers".to_string(),
            options: vec![
                FilterChipOption {
                    value: "free".to_string(),
                    label: "Free".to_string(),
                    ..Default::default()
                },
                FilterChipOption {
                    value: "pro".to_string(),
                    label: "Pro".to_string(),
                    ..Default::default()
                },
            ],
            selected: Vec::new(),
        }
    }
}
```

何も選ばれていません。チップは静止した顔で「All tiers」と読み、中の全ピルが色付きのほうになります。Rust のカードは `padding` を運びません。内側の余白は Vue のポップオーバーの関心事で、ミラーの本体はシート自身のボックスです。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `allLabel` | `String` | — | ✓ |
| `options` | `Array as PropType<HkPillToggleGroupOption[]>` | `() => []` | — |
| `selected` | `Object as PropType<Set<string>>` | `() => new Set<string>()` | — |
| `open` | `Boolean` | `false` | — |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom-start"` | — |
| `hint` | `String` | `undefined` | — |
| `chipText` | `String` | `undefined` | — |
| `padding` | `String as PropType<HkPad>` | `"lg"` | — |
| `closeOnBackdrop` | `Boolean` | `true` | — |
| `renderChipTrailing` | <code>Function as PropType&lt;() =&gt; VNode &#124; undefined&gt;</code> | `undefined` | — |
| `renderPillTrailing` | <code>Function as PropType&lt;(value: string &#124; null) =&gt; VNode &#124; undefined&gt;</code> | `undefined` | — |
| `icon` | <code>[Object, Function] as PropType&lt;VNode &#124; object&gt;</code> | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:open` | `boolean` |
| `toggle` | `string` |
| `all` | — |

### Rust

**プロップ** — `FilterChip`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `label` | `String` | `""` | Popup title + the trigger's accessible name (the category). |
| `all_label` | `String` | `""` | Chip text with nothing picked, and the all-pill's label. |
| `options` | `Vec<FilterChipOption>` | `[]` | Facet values in canonical display order (also the chip-label order). |
| `selected` | `Vec<String>` | `[]` | The picked values — single source of truth, never mutated here. |
| `open` | `bool` | `false` | Popup visibility (Vue: the `open` prop + `update:open` emit). |
| `placement` | `PopoverPlacement` | `PopoverPlacement::BottomStart` | Layer placement against the anchor (Vue default `"bottom-start"`). |
| `hint` | `Option<String>` | `None` | Bottom hint line below the pill group. |
| `chip_text` | `Option<String>` | `None` | Chip-label override (Vue: `chipText`) — for hosts whose chip text is not the picked-label list (a range corridor). |
| `trailing` | `Option<Element>` | `None` | Trigger-suffix glyph (Vue: `renderChipTrailing()`) — the seat for the host's direction arrow; rendered UNWRAPPED after the text span, carrying its own classes. |
| `all_trailing` | `Option<Element>` | `None` | All-pill suffix glyph (Vue: `renderPillTrailing(null)`). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:open`). |
| `on_toggle` | `Option<EventHandler<String>>` | `None` | Fires with the toggled option value (Vue: `toggle`). |
| `on_all` | `Option<EventHandler<()>>` | `None` | Fires when the all-pill is activated (Vue: `all`). |

<!-- api:end -->

## アクセシビリティ

- トリガーは `aria-haspopup="dialog"` とライブな `aria-expanded` を持つ本物のボタンです。そのアクセシブル名（`label` だけ、または `label: chipText`）は、選択が関わったときに目が見るテキストを常に含むので、状態がカテゴリ名に覆い隠されることはありません。`title` は素のカテゴリを運び、長いチップが必要とするツールチップになります。
- トリガーはカーソルを**描画しません**。開閉は `aria-expanded` で読み上げられるので、その属性は省略可能な装飾ではありません。開閉の状態が見た目だけで伝わるようにチップをスタイル付けしないでください。
- ピルグループは `label` で名付けられた `role="group"` です。すべてのピルは `aria-pressed` を持つトグルボタンで、全ピルも同じグループの一部なので、その押下の状態（「すべてが表示されている」）は選択肢と同じ語彙で述べられます。
- ヒントの行はグループの下の普通のテキストで、ロールを持ちません。ファセットの意味論（複数選択、ほかをクリアする）が要になるなら、`hint` かグループのコンテキストで述べて、スクリーンリーダーのユーザーが聞けるようにしてください。
- Rust のレイヤーにはフォーカスの管理も外側クリックでの閉じ方もありません。ホストが開き（`open` を書く）、最初のピルにフォーカスし、Escape か外側のクリックで閉じ、フォーカスをチップへ戻します。

## 関連コンポーネント

- [PillToggleGroup](./pill-toggle-group.md) — このポップアップが包む複数選択。
- [FilterBar](./filter-bar.md) — これらのチップが座るストリップ。
- [FilterTrigger](./filter-trigger.md) — 既知の選択肢の集合ではないフィルターのための、構造化された条件の代替。
- [FilterPanel](./filter-panel.md) — 1 つのファセットでは足りないときの、トリガーの背後にある条件の行。
- [SearchTrigger](./search-trigger.md) — これらのチップとヘッダーを共有するキーワードのアフォーダンス。
