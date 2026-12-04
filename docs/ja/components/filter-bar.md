---
title: FilterBar フィルターバー
icon: list-filter
component:
  layer: layer2
  group: tables-lists
  order: 110
  vue: HkFilterBar
  rust: FilterBar
---

# FilterBar

`HkFilterBar` はリストとテーブルのページのための標準のフィルターストリップで、2 つの標準化された形を持ちます。`inline` は素の行——1 つの面、デフォルトスロットに整列したフィールドの行、そして有効なフィルターの件数と Reset の動詞を運ぶ末尾のアクション列——です。`popover` は畳まれた形——1 つのトリガーボタン（アイコン + ラベル + 件数）が同じフィールドをアンカーし、Apply/Reset のフッターを伴う——です。バーはクローム、件数、2 つの動詞を所有し、**フィールドはあなたのものです。**

- フィルターが*ページの主要な操作*である（密な台帳）ときは `inline` にし、ページを絞り込むだけのフィルターは `popover`——デフォルトの姿勢——にします。フィルターの帯がページを永続的に占めてはなりません。
- 2 つの隣人は反対の立場を取ります。[FilterTrigger](./filter-trigger.md) は同じパネルをヘッダーのアイコンボタンの背後に置き、[SearchTrigger](./search-trigger.md) はそれをキーワードについて行います。フィールドが常に見えているか 1 行の深さならこのバーを、ページが印の付いたアフォーダンスだけを見せるべきならトリガーを使ってください。
- このバーのパネルが、より狭い面の中で保持するであろう条件の行は [FilterPanel](./filter-panel.md) です。単一のファセットの複数選択をチップから開くには [FilterChip](./filter-chip.md) です。

## インポート

```tsx
import { HkFilterBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FilterBar, FilterBarMode
use hikari_components::prelude::*; // FilterBarProps, rsx!, VNode, EventHandler, MouseEvent
```

Rust の形は `FilterBar(FilterBarProps { … })` です。`mode` は `FilterBarMode::{Inline, Popover}`、`label` は `Option<String>` で `None` はローカライズされた「Filters」にフォールバックし、フィールドは `children` スロットです。`rsx!` の中ではすべてを省略でき、デフォルトのモードは `Inline`、フッターはデフォルトで有効です。

## インライン：1 行、件数、Reset の動詞

インラインの形は `role="search"` を描画し、`aria-label` は `label` から、あなたのコントロールを保持する `.hk-filter-bar-fields` というセルと、`.hk-filter-bar-actions` という列を持ちます。件数のチップ（`sm` のプライマリのバッジ）は**何かが有効な間だけ**描画されます。Reset ボタンはゴースト / スモールで、隠されるのではなく**0 のときは無効**になります。アフォーダンスはあった場所にそのまま残ります。Reset は `reset` を emit し、自分では何の状態も変えません。クリアが何を意味するかはあなたのフィールドが決めます。

```hikari tsx
import { HkFilterBar, HkSelect, HkInput } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "560px" };
const region = ref("eu");
const owner = ref("");

export default () => {
  const active = Number(region.value !== "all") + Number(owner.value !== "");
  return (
    <div style={frame}>
      <HkFilterBar
        label="Ledger filters"
        activeCount={active}
        onReset={() => { region.value = "all"; owner.value = ""; }}
      >
        <HkSelect
          label="Region"
          modelValue={region.value}
          onUpdate:modelValue={(value: string) => { region.value = value; }}
          options={[
            { value: "all", label: "All regions" },
            { value: "eu", label: "EU" },
            { value: "us", label: "US" },
          ]}
        />
        <HkInput
          label="Owner"
          placeholder="Owner"
          modelValue={owner.value}
          onUpdate:modelValue={(value: string) => { owner.value = value; }}
        />
      </HkFilterBar>
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "width:560px",
        FilterBar {
            label: Some("Ledger filters".to_string()),
            active_count: 1,
            children: rsx! {
                Input {
                    model_value: "eu".to_string(),
                    label: Some("Region".to_string()),
                    disabled: true,
                }
                Input {
                    model_value: String::new(),
                    placeholder: Some("Owner".to_string()),
                    label: Some("Owner".to_string()),
                    disabled: true,
                }
            }
        }
    }
}
```

上の 2 つのフィールドは無反応の代役です。このページはバーのクロームについてであり、Rust のカードは静的なスナップショットだからです。それらは TSX のカードが始まるコマを描きます。1 つのリージョン（EU）が選ばれ、所有者が空で、有効なカウンターが 1 です。生きたバーにするには本物のフィールドのコンポーネントに差し替えてください。

## ポップオーバー：畳まれた形とそのフッター

畳まれた形は `label` でラベル付けされたセカンダリ / スモールのボタン（フィルターのグリフと件数のチップを内側に持つ）を包み、フィールドを保持する `.hk-filter-bar-panel` を開き、`showFooter` がオンの間は Apply/Reset のフッターを開きます。Apply の動詞はパネルを閉じ、**その後に** `apply` を emit します。その順序は意図的（`open = false`、次に `emit("apply")`）で、`apply` で再取得するホストはすでに閉じた後です。フッターの中の Reset は、インラインの形と同じ `reset` を emit します。フッターを切るのは、フィールドが自分でライブにコミットするときだけにしてください。

ポップオーバー自身の開いた状態は Vue のものです（閉じた状態で始まり、Vue の `update:modelValue` が駆動します）。Rust の形は `open` を制御されたプロップとして受け取り、`on_open_change` を外に出します。**スナップショットはポップオーバーを開けません**。そのため下の Rust の例は `open: true` を渡して開いたコマを静的に描画します。それは状態であって、インタラクションではありません。

```hikari tsx
import { HkFilterBar, HkSelect } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const tier = ref("all");

export default () => (
  <div style={frame}>
    <HkFilterBar
      mode="popover"
      label="Filters"
      activeCount={tier.value === "all" ? 0 : 1}
      onApply={() => { void tier.value; }}
      onReset={() => { tier.value = "all"; }}
    >
      <HkSelect
        label="Tier"
        modelValue={tier.value}
        onUpdate:modelValue={(value: string) => { tier.value = value; }}
        options={[
          { value: "all", label: "All tiers" },
          { value: "pro", label: "Pro" },
          { value: "free", label: "Free" },
        ]}
      />
    </HkFilterBar>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px;display:grid;gap:16px",
        FilterBar {
            mode: FilterBarMode::Popover,
            label: Some("Filters".to_string()),
            children: rsx! {
                Input {
                    model_value: "All tiers".to_string(),
                    label: Some("Tier".to_string()),
                    disabled: true,
                }
            }
        }
        FilterBar {
            mode: FilterBarMode::Popover,
            label: Some("Filters".to_string()),
            active_count: 1,
            open: true,
            children: rsx! {
                Input {
                    model_value: "Pro".to_string(),
                    label: Some("Tier".to_string()),
                    disabled: true,
                }
            }
        }
    }
}
```

1 つ目の Rust のバーは畳まれたコマです（`aria-expanded="false"`、DOM にパネルはありません）。2 つ目は開いたものです。パネル、フィールド、フッターがあります。TSX のカードは畳まれた状態で始まります。トリガーを押すと同じ開いたコマが見え、Apply で閉じます。「開いている」を TSX のプロップとして書く方法はありません。Vue がその ref を所有しているからです。

**[D]** Vue では、トリガーの件数チップとパネルはトリガー自身のポップオーバーを共有します。Rust にはポップオーバーのランタイムがまったくありません。パネルは `filter_popup_layer_style` によって、バー自身の `position: relative` のルートに対して絶対配置されるので、Rust のバーの `placement` は `PopoverPlacement` を取り、計測もフリップもビューポートのクランプもなしにレイヤーをインラインで配置します。Vue の `placement` は本物の popper に届きます。bottom-start のパネルでは画面上の位置は同じですが、仕組みが違い、スクロールやクリップをする祖先の中でのアンカーは異なることがあります。

## 無効、件数の契約、動詞の順序

`disabled` は 3 か所に届きます。Reset の動詞（常に）、フッターの Apply の動詞、そしてポップオーバーのトリガーです。あなたのフィールドを無効にすることは決してありません。それはあなたのコントロールであり、バーはそれらにとって「無効」が何を意味するかを知りようがないからです。件数は**あなたが与える数**（`activeCount`）です。バーはフィールドを検査しないので、`3` と表示するバーは 3 つの条件が生きていると言っており、それを正直に保つのはあなたの仕事です。

件数の規則はフィルターのファミリー全体で共有されます。[FilterTrigger](./filter-trigger.md) は代わりに 0 でない件数を角の点に変え、[FilterPanel](./filter-panel.md) は空でない条件の値を数え、[FilterChip](./filter-chip.md) は選択を数えます。印が一致するよう、ページごとに 1 つの数え方の規則を選んでください。

```hikari tsx
import { HkFilterBar, HkInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "520px" };

export default () => (
  <div style={frame}>
    <HkFilterBar label="Filters" activeCount={0} disabled onReset={() => {}} onApply={() => {}}>
      <HkInput label="Owner" placeholder="Owner" modelValue="" onUpdate:modelValue={() => {}} />
    </HkFilterBar>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:520px;display:grid;gap:16px",
        FilterBar {
            label: Some("Filters".to_string()),
            active_count: 0,
            disabled: true,
            children: rsx! {
                input { placeholder: "Owner" }
            }
        }
        FilterBar {
            mode: FilterBarMode::Popover,
            label: Some("Filters".to_string()),
            active_count: 0,
            disabled: true,
            open: true,
            children: rsx! {
                input { placeholder: "Owner" }
            }
        }
    }
}
```

有効なフィルターが 0 のとき、インラインの Reset は無効になり（消えるのではなく）、件数のチップはまったく描画されず、ポップオーバーのトリガーは `disabled` を持ちます。開いた Rust のバーは同じトリガーの状態を示し、フッターの 2 つの動詞も無効です。Rust のバーの `class` はルートに追加され、Vue の側は素のフォールスルークラスを受け取ります。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `mode` | <code>String as PropType&lt;"inline" &#124; "popover"&gt;</code> | `"inline"` | — |
| `activeCount` | `Number` | `0` | — |
| `label` | `String` | `undefined` | — |
| `showFooter` | `Boolean` | `true` | — |
| `disabled` | `Boolean` | `false` | — |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom-start"` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `apply` | — |
| `reset` | — |

### Rust

**プロップ** — `FilterBar`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `mode` | `FilterBarMode` | `FilterBarMode::Inline` | Which standardized shape renders (Vue default `"inline"`). |
| `active_count` | `u32` | `0` | How many filters are currently active (drives the count badge). |
| `label` | `Option<String>` | `None` | Accessible name / trigger text (Vue default: the localized "Filters"). |
| `show_footer` | `bool` | `true` | popover mode: render the Apply/Reset footer. |
| `disabled` | `bool` | `false` | — |
| `placement` | `PopoverPlacement` | `PopoverPlacement::BottomStart` | Layer placement against the trigger (Vue default `"bottom-start"`). |
| `open` | `bool` | `false` | popover mode: the panel's visibility (Vue: the local `open` ref). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: the local `open` writes). |
| `on_apply` | `Option<EventHandler<()>>` | `None` | The Apply verb in the footer (Vue: the `apply` emit). |
| `on_reset` | `Option<EventHandler<()>>` | `None` | The reset verb (inline actions column / popover footer; Vue: `reset`). |
| `children` | `Element` | `(empty)` | The consumer's own field controls (Vue: the default slot). |

<!-- api:end -->

## アクセシビリティ

- インラインの形は**検索のランドマーク**です。`label` で名付けられた `role="search"` です。汎用的な「Filters」ではなく、何をフィルターしているかを言うラベル（「Ledger filters」）を渡して、ランドマークの一覧を辿れるようにしてください。
- ポップオーバーのトリガーは `label` でラベル付けされた本物のボタンで、`aria-haspopup="dialog"` とライブな `aria-expanded` を持つので、開閉の状態が常に述べられます。Rust の形でも同じ属性がボタンに乗ります。どちらの側にも `aria-controls` はありません（パネルに安定した id がないため）。パネルに名前が必要なら、ラベル付きの見出しを与えてください。
- 件数のチップはトリガーかアクション列の中のテキスト（`2`）です。独自のラベルを持たないので、数字だけでは曖昧なときはボタンの `label` に「2 filters active」と述べてください。
- Reset の動詞は 0 のときに隠されるのではなく `disabled` になります。現れて消えるコントロールは、灰色になるコントロールより見つけにくいからです。アクション列を手で組む場合もその振る舞いを保ってください。
- Apply/Reset のフッターはポップオーバーの形だけに属します。インラインの形にフッターはないので、ライブにコミットするインラインのバーに余分な動詞は要りません。
- バーの中のフィールドはあなたのものです。ラベルを付け（ライブラリの入力の `ariaLabel`）、フィールドの DOM の順序を、望む読み上げ順に保ってください。

## 関連コンポーネント

- [FilterTrigger](./filter-trigger.md) — 同じパネルをヘッダーのアイコンボタンの背後に。件数の代わりに角の点を持ちます。
- [FilterPanel](./filter-panel.md) — インラインのバーがフィールドのスロットに保持できる条件の行。
- [FilterChip](./filter-chip.md) — 単一のファセットのチップトリガー。バーの隣のファセットのストリップ向けです。
- [SearchTrigger](./search-trigger.md) — トリガーのキーワードの twin。検索もするページ向けです。
- [Table](./table.md) — このバーが絞り込む名簿。
