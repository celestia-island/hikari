---
title: FilterTrigger フィルタートリガー
icon: funnel
component:
  layer: layer2
  group: tables-lists
  order: 130
  vue: HkFilterTrigger
  rust: FilterTrigger
---

# FilterTrigger

`HkFilterTrigger` はヘッダーのフィルターのアフォーダンスです。クロームのアクションのはしごに乗るゴーストのアイコンボタン（広い画面では ghost/32、狭いときは ghost/28）で、デスクトップではポップオーバーの中に、モバイルではボトムシートの中に [FilterPanel](./filter-panel.md) をアンカーし、いずれかの条件が値を持つ間は右下に緑の点を付けます。これは [FilterBar](./filter-bar.md) の畳まれた兄弟です。同じパネル、同じ状態ですが、誰かが求めるまではページは印の付いたボタン 1 つだけを表示します。

- フィルターがページの帯を占めるべきでないときに使ってください。ヘッダーのアクションの行、検索のアフォーダンスの隣です。フィールドがページの主要な操作であるときは [FilterBar](./filter-bar.md) を使ってください。
- その twin は [SearchTrigger](./search-trigger.md) です。同じクロームの段、同じ角の点、同じ 1 パネルの操作で、違いはグリフ 1 つだけです。ページは通常どちらも持ち、ヘッダーのアクションの行に並べて、フィルターが検索より前に来ます。
- 適用の意味論は意図的です。**デスクトップに確定ボタンはありません**（編集はライブにコミットされ、パネルは外側をクリックすると閉じます）。**モバイルにはちょうど 1 つの確定ボタン**があり、シートを閉じます。キャンセルはなく、条件のクリアはパネルを開き直してその値を空にすることです。

## インポート

```tsx
import { HkFilterTrigger } from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FilterTrigger, FilterFieldDef, FilterFieldKind, FilterCondition, FilterOperator, AddMenuState
use hikari_components::prelude::*; // FilterTriggerProps, rsx!, VNode, EventHandler
```

Rust の形は `FilterTrigger(FilterTriggerProps { … })` です。パネルのプロップ（`fields`、`model_value`、`disabled`、`label`）に自身のもの（`placement`、`narrow`、`open`）を加えて受け取り、パネルの 3 組の制御される状態（`add_menu_open` / `add_highlight` / `open_row` とそれらのハンドラー）をそのまま透過させます。`rsx!` の中では 2 つのパネルの入力以外のどのプロップも省略でき、それらは空がデフォルトです。

## 有効の点、クロームのはしご、パネル

点は、少なくとも 1 つの条件が空でない値を持つとき、まさにそのときだけ点きます。ページがもはや宣言していないフィールドの条件も含むので、古い状態でも「このページはフィルターされている」と読めます。これは動詞ではなく印です。角のバッジの点の形（`success` の色調、右下、1px のオフセット）に住み、`aria-hidden` で、何も横取りしません。

ボタンの段は共有のクロームのはしご（広いとき `ghost/32`、狭いとき `ghost/28`。検索と設定のボタンと同じ段）なので、ヘッダーの塊は 1 行として読めます。Rust の `narrow` プロップが自分の側で変えるのはその段だけで、他は何も変えません。ミラーは `narrow` をクロームの段**と**モバイルの確定フッターの両方に使いますが、Vue はそれを `useBreakpoint()` から導出します。

```hikari tsx
import { HkFilterTrigger } from "@celestia-island/hikari";
import type { HkFilterCondition, HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const fields: HkFilterFieldDef[] = [
  { key: "name", label: "Name", kind: "text" },
  { key: "amount", label: "Amount", kind: "number" },
];
const state = ref<HkFilterCondition[]>([{ key: "name", op: "approx", value: "atlas" }]);

export default () => (
  <div style={frame}>
    <HkFilterTrigger
      fields={fields}
      label="Filters"
      modelValue={state.value}
      onUpdate:modelValue={(next: HkFilterCondition[]) => { state.value = next; }}
    />
    <p>{`${state.value.filter((c) => c.value !== "").length} filter(s) active`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        FilterTrigger {
            label: Some("Filters".to_string()),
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
            ],
            model_value: vec![FilterCondition {
                key: "name".to_string(),
                op: FilterOperator::Approx,
                value: "atlas".to_string(),
            }],
        }
    }
}
```

どちらのカードも閉じたトリガーを点の灯った状態で表示します。TSX のカードはクリックで本物のポップオーバーを開き、Rust のカードは `open` プロップが言うことだけを描画します。ポップオーバー / パネルはここでは状態であって、インタラクションではありません。

## 1 つの制御された `open`、2 つの足場

Vue は `open` をローカルの ref に保ち、同じ真偽値をそのポップオーバーに渡します。Rust の形は `open` をプロップとして受け取り `on_open_change` を emit するので、ホストは 1 つの真偽値をトリガーとレイヤーの両方に配線します。パネル自身の制御された状態はそのまま乗ります（`on_value_change` が状態の書き込みで、デスクトップとまったく同じくライブに発火します）。

`open` のコマは形状係数によって変わります。狭い足場ではレイヤーが単一のプライマリの「Apply」ボタンを持つフッターを運び、Apply がシートを閉じます。編集はすでにコミットされています。広い足場にはフッターがまったくありません。

```hikari tsx
import { HkFilterTrigger } from "@celestia-island/hikari";
import type { HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const fields: HkFilterFieldDef[] = [
  { key: "name", label: "Name", kind: "text" },
  { key: "amount", label: "Amount", kind: "number" },
];

export default () => (
  <div style={frame}>
    <HkFilterTrigger fields={fields} label="Filters" modelValue={[]} onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        div { style: "display:flex;gap:48px;align-items:flex-start",
            FilterTrigger {
                label: Some("Filters".to_string()),
                fields: vec![
                    FilterFieldDef {
                        key: "name".to_string(),
                        label: "Name".to_string(),
                        kind: FilterFieldKind::Text,
                        ..Default::default()
                    },
                ],
                model_value: Vec::new(),
                open: true,
            }
            FilterTrigger {
                label: Some("Filters".to_string()),
                fields: vec![
                    FilterFieldDef {
                        key: "name".to_string(),
                        label: "Name".to_string(),
                        kind: FilterFieldKind::Text,
                        ..Default::default()
                    },
                ],
                model_value: Vec::new(),
                open: true,
                narrow: true,
                placement: PopoverPlacement::TopEnd,
            }
        }
    }
}
```

2 つの Rust のトリガーは、それぞれの足場で同じパネルを開いたものです。左は広いほう（フッターなし）、右は `narrow`（ghost/28 のボタンに Apply のフッター）で、開いたパネルが枠の中に収まるようアンカーの上に置かれています。TSX のカードは閉じた状態で始まります。漏斗を押すと広いほうの開いたコマが見えます。足場がいつ狭くなるかを知っているのは Vue のランタイムだけなので、モバイルのフッターはプロップなしでそこに現れます。これが、TSX のカードをデスクトップのプレビューで見せられない唯一の形です。

`aboveChrome` は Vue 専用のプロップです（`isNative()` のホストが転送します）。パネルをウィンドウのキャプションの帯の上に持ち上げます。Rust のレイヤーはトリガー自身の `position: relative` に対して `filter_popup_layer_style` で配置される絶対配置の本体なので、キャプションの帯を認識せず、そうしたプロップも取りません。

## 無効、配置、ホストが所有するもの

`disabled` はトリガーのボタン、Apply のフッターのボタン、パネルの中のすべてのコントロール（パネル自身も `disabled` になります）に届きます。状態がいまだに有効ならトリガーは点を保ちます。フィルターされたページにある無効のフィルターボタンも、ページがフィルターされていることは依然として示すべきです。

`placement` はアンカーの関係です（どちらの側でもデフォルトは `bottom-end`）。Rust のレイヤーはインラインの幾何で、計測も自動のフリップもビューポートのクランプも外側クリックでの閉じ方もありません。閉じるのはホストの仕事（外側のクリック、Escape、ルートの変更）で、トリガーが下の帯にあるときは `Top*` の配置を渡します。Vue はそのすべてをポップオーバーのランタイムから得ます。

```hikari tsx
import { HkFilterTrigger } from "@celestia-island/hikari";
import type { HkFilterFieldDef } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const fields: HkFilterFieldDef[] = [{ key: "name", label: "Name", kind: "text" }];

export default () => (
  <div style={frame}>
    <HkFilterTrigger fields={fields} label="Filters" modelValue={[]} disabled onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        FilterTrigger {
            label: Some("Filters".to_string()),
            fields: vec![
                FilterFieldDef {
                    key: "name".to_string(),
                    label: "Name".to_string(),
                    kind: FilterFieldKind::Text,
                    ..Default::default()
                },
            ],
            model_value: vec![FilterCondition {
                key: "name".to_string(),
                op: FilterOperator::Approx,
                value: "atlas".to_string(),
            }],
            disabled: true,
        }
    }
}
```

無効のトリガー：ボタンは `disabled` を持ち、中のパネルは無反応で、有効な状態なら点は灯ったままです。Rust のカードはまさにそれを示します（無効で、点は灯っています）。TSX のカードは何も有効でない状態で無効です。TSX のカードで押しても何も開きません。無効の契約はそれだけです。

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
| `placement` | `String as PropType<PopupPlacement>` | `"bottom-end"` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `HkFilterState` |

### Rust

**プロップ** — `FilterTrigger`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `fields` | `Vec<FilterFieldDef>` | `[]` | The page's declared fields (Vue: `fields`, required). |
| `model_value` | `FilterState` | `Default::default()` | The condition state — the panel edits it live (Vue: `modelValue`). |
| `disabled` | `bool` | `false` | — |
| `label` | `Option<String>` | `None` | Accessible name / sheet title (Vue default: the localized "Filters"). |
| `placement` | `PopoverPlacement` | `PopoverPlacement::BottomEnd` | Layer placement against the trigger (Vue default `"bottom-end"`). |
| `narrow` | `bool` | `false` | Vue's `useBreakpoint().isMobile` stand-in: the host passes `platform::inner_width() < 768`. |
| `open` | `bool` | `false` | — |
| `add_menu_open` | `bool` | `false` | The panel's add-condition chooser (Vue: the panel's own `addMenuOpen`). |
| `add_highlight` | `i32` | `-1` | The chooser's highlighted row (Vue: the panel's `addHighlight`). |
| `open_row` | `Option<u32>` | `None` | The panel row whose popup control is open (see `FilterPanel`). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: the local `open` writes). |
| `on_value_change` | `Option<EventHandler<FilterState>>` | `None` | Fires with the next condition state (Vue: `update:modelValue`). |
| `on_add_menu_change` | `Option<EventHandler<AddMenuState>>` | `None` | Fires with the next chooser state (the panel's pass-through). |
| `on_open_row_change` | `Option<EventHandler<Option<u32>>>` | `None` | Fires with the panel row whose popup should open (the pass-through). |

<!-- api:end -->

## アクセシビリティ

- トリガーは `label`（「Filters」）でラベル付けされた本物のボタンで、`aria-haspopup="dialog"` とライブな `aria-expanded` を持ちます。ページに複数のフィルターの面があるなら、何をフィルターするかを言う名前を渡してください。
- 有効の点は `aria-hidden` の装飾です。ページのどこかで述べていない限り、アクセシビリティツリーの中で「フィルターが有効」と言うものは何もありません。トリガーのラベルに有効数のヒントを置くか、リスト自身の「M 件中 N 件を表示中」の行を使います。
- ヘッダーのアクションの行は固定の順序を保ちます。作成のアクション、次にフィルターのボタン、次に検索のアフォーダンスです。これによって 2 つの入口がページ間で場所を入れ替えることはありません。その順序はこのコンポーネントではなくページのクロームに属します。
- デスクトップではパネルは外側のクリックで閉じ、ライブにコミットします。読み上げるべき確定ボタンはありません。モバイルでは単一の Apply ボタンが閉じる動詞です。キャンセルボタンを足さないでください。それがないことがデザインです。
- パネル自体は [FilterPanel](./filter-panel.md) で、そのページのアクセシビリティの契約（ラベル付きの演算子のグループ、押下の状態、選択器のメニューのパターン）を備えます。
- Rust のレイヤーにはフォーカスの管理がありません。ホストは開いたときにフォーカスをパネルへ移し、閉じたときにトリガーへ戻し、Escape で閉じなければなりません。

## 関連コンポーネント

- [SearchTrigger](./search-trigger.md) — twin のアフォーダンス。同じクロームの段、同じ点で、条件の代わりにキーワードのパネルです。
- [FilterPanel](./filter-panel.md) — このトリガーが表示する条件の行。
- [FilterBar](./filter-bar.md) — フィルターが独自の行に値するときの、常に見えているストリップ。
- [FilterChip](./filter-chip.md) — 単一のファセットのチップトリガー。ヘッダーのアクションの隣のファセットのストリップ向けです。
