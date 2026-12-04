---
title: SearchTrigger 検索トリガー
icon: search-check
component:
  layer: layer2
  group: tables-lists
  order: 140
  vue: HkSearchTrigger
  rust: SearchTrigger
---

# SearchTrigger

`HkSearchTrigger` はヘッダーの**検索**のアフォーダンスで、[FilterTrigger](./filter-trigger.md) のクロームとしての正確な twin です。クロームのアクションのはしごに乗るゴーストのアイコンボタン（広いとき ghost/32、狭いとき ghost/28）に Search のグリフ、1 フィールドのキーワードパネルをアンカーし、キーワードが有効な間は同じ緑の右下の点を付けます。したがって「このページはフィルターされている」と「このページは検索されている」がひと目で同じように読め、2 つのボタンは同じヘッダーの行に座ります。

- ページがテキストの名前空間（名簿、カタログ）を 1 つのキーワードで検索するときに使ってください。常に見えている検索フィールドには [SearchInput](./search-input.md) を直接使い、構造化された条件には [FilterTrigger](./filter-trigger.md) か [FilterPanel](./filter-panel.md) を使ってください。
- キーワードが何に一致するかは**ホストの仕事**で、各ページがそれを自分の列に写します。このコンポーネントが所有するのは 1 つのトリガー、1 つのパネル、1 つのキーワードです。
- キーワードのクリアは一級の扱いです。空のドラフトは即座に `""` をコミットし、クリアに別の動詞は決して必要ありません。

## インポート

```tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SearchTrigger
use hikari_components::prelude::*; // SearchTriggerProps, rsx!, VNode, EventHandler
```

Rust の形は `SearchTrigger(SearchTriggerProps { … })` です。キーワード（`model_value`）に `placeholder`、`label`、`debounce`、`min_length`、`placement`、`narrow`、そして自身の 3 つの制御されるプロップ（`open`、`draft`）とその書き手を受け取ります。`rsx!` の中ではすべてを省略できます。キーワードなし、プレースホルダーなし、`debounce` は 300、`min_length` は 1、`bottom-end` です。

## コミットのモデル：ドラフト、デバウンス、最小の長さ

パネルは**ローカルのドラフト**を保持し、3 つの端で `modelValue` にコミットします。入力中のデバウンス（デフォルト 300 ms、タイマーは `HkSearchInput` の内側にあります）、Enter での即時、そしてドラフトが空になったときの即時です。最後のものが重要です。デバウンスされたクリアでは、フィールドが空に見えた後も有効の点が残ってしまうからです。`minLength`（最小 1）より短い空でないドラフトはコミットされないので、パネルでの編集はコミットできるようになるまで自由なままです。空のドラフトは常に通ります。クリアは動詞であって問い合わせではないからです。有効なキーワードと同じドラフトは何もしません。

パネルを閉じるとドラフトがフラッシュされます（`commit(draft)`）。デバウンスの窓の中のキー入力もホストに届くのは、ポップオーバーが解体され、その解体が入力のタイマーを止めるからです。

```hikari tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };
const keyword = ref("atlas");

export default () => (
  <div style={frame}>
    <HkSearchTrigger
      modelValue={keyword.value}
      label="Search"
      placeholder="Search records…"
      onUpdate:modelValue={(next: string) => { keyword.value = next; }}
    />
    <p>{keyword.value === "" ? "No keyword" : `Keyword: ${keyword.value}`}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SearchTrigger {
            model_value: "atlas".to_string(),
            label: Some("Search".to_string()),
            placeholder: Some("Search records…".to_string()),
        }
    }
}
```

どちらのカードも有効なキーワード（「atlas」）と灯った点から始まります。TSX のトリガーを開いて入力してください。キーワードはデバウンスして更新され、Enter は即座にコミットし、フィールドを空にすると点はすぐに消えます。Rust のカードは閉じたトリガーのスナップショットで、パネルも入力もそこでは実行されません。

## 1 つの状態、2 つの形：Vue が ref に保つもの、Rust がプロップとして受け取るもの

Vue は 3 つのものをコンポーネントの内側に保ちます。`open`、`draft`、そして（ポップオーバーを介して）フォーカスです。Rust の形は `open` と `draft` をプロップとして受け取り、`on_open_change`、`on_draft_change`、`on_value_change` で報告します。**開く端での種まき**（パネルが開いたとき `draft := model_value`）と入力の**フォーカスの掴み**はホストの仕事です。ミラーには watcher も要素のハンドルもないからです。コミットのゲートは純粋関数 `search_trigger_commit_value(value, min_length, model_value, disabled)` としてエクスポートされ、すべての書き手——入力の search イベント、即時のクリア、Apply のフラッシュ——がそれを通ります。

Rust では**デバウンスもホストのもの**です。ミラーされた `SearchInput` は、このランタイムではレンダリングにスコープされたタイマーが再レンダリングを生き延びないと文書化しているため、`debounce` は受け取られますが無効で、`onsearch` は Enter でだけ発火します。300 ms の窓が欲しい Rust のホストは自分でそれをスケジュールし、経過したらコミットのゲートを呼びます。

`narrow` のコマは 1 つの確定ボタン（「Apply」）を足し、それが**ドラフトをフラッシュしてから閉じます**。Vue の close ハンドラーが使うのと同じ順序です。

```hikari tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkSearchTrigger modelValue="" label="Search" onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        div { style: "display:flex;gap:48px;align-items:flex-start",
            SearchTrigger {
                label: Some("Search".to_string()),
                open: true,
                draft: "atlas".to_string(),
                placement: PopoverPlacement::TopEnd,
            }
            SearchTrigger {
                label: Some("Search".to_string()),
                open: true,
                draft: "atlas".to_string(),
                narrow: true,
                placement: PopoverPlacement::TopEnd,
            }
        }
    }
}
```

2 つの Rust のトリガーは、それぞれの足場で開いたパネルです。広いほうは素の入力、狭いほうは Apply のフッターで、どちらもパネルが枠の中に収まるようアンカーの上に座ります。Rust の形は `open: true` でしかパネルを開きません。スナップショットはクリックできません。

## 2 つの読み取りの状態

トリガーには、読み手が区別する必要のある顔がちょうど 2 つあります。キーワードがない状態と、キーワードがコミットされた状態です。キーワードの*中身*はクロームに何も現れません。点が唯一の信号なので、状態こそが重要で、スナップショットはどちらも描けます。

```hikari tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkSearchTrigger modelValue="" label="Search" onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        div { style: "display:grid;gap:16px",
            SearchTrigger {
                label: Some("Search".to_string()),
            }
            SearchTrigger {
                model_value: "atlas".to_string(),
                label: Some("Search".to_string()),
            }
        }
    }
}
```

1 つのカードは誰かが入力しない限りキーワードのコミットを示せないので、Rust の列は両方の状態を並べて運びます。素のトリガーと、「atlas」がコミットされて点が灯ったトリガーです。TSX のカードは素のほうを表示します。開いて入力し、Enter を押せば同じ 2 つ目のコマに到達します。

## 無効、配置、ページのもう 1 つのアフォーダンス

`disabled` はトリガーと入力を無効にし、コミットの経路も無効にします（Rust のゲートは無効なコンポーネントに `None` を返すので、クリアさえも発火できません）。`placement` はどちらの側でもデフォルトが `bottom-end` です。Rust のレイヤーはトリガーの `position: relative` に対するインラインの幾何で、計測も自動のフリップもビューポートのクランプも**外側クリックでの閉じ方**もありません。閉じるのはホストで、閉じるときは Vue の解体が行うのと同じ最後のキー入力のフラッシュを得るために、まず `search_trigger_commit_value(draft, …)` を実行しなければなりません。狭い足場では、Vue がポップオーバーのランタイムから得るモバイルのボトムシートの見せ方がどうなるかもホストが決めなければなりません。

```hikari tsx
import { HkSearchTrigger } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkSearchTrigger modelValue="" label="Search" disabled onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SearchTrigger {
            model_value: "atlas".to_string(),
            label: Some("Search".to_string()),
            disabled: true,
        }
    }
}
```

Rust のカードは有効なキーワードを持つ無効のトリガーです。ページは依然として検索されているので点は灯ったままで、押してももう開くこともコミットすることもできません。TSX のカードはキーワードなしで無効です。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `placeholder` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |
| `debounce` | `Number` | `300` | — |
| `minLength` | `Number` | `1` | — |
| `placement` | `String as PropType<PopupPlacement>` | `"bottom-end"` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**プロップ** — `SearchTrigger`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | The ACTIVE keyword ("" = none). |
| `placeholder` | `Option<String>` | `None` | Input placeholder; `None` falls back to the search input's own localized "Search…" (Vue: `placeholder`). |
| `disabled` | `bool` | `false` | — |
| `label` | `Option<String>` | `None` | Accessible name / panel title; defaults to the localized "Search" — the same word the icon says (Vue: `label`). |
| `debounce` | `f64` | `300.0` | Commit debounce while typing, in ms (Vue default 300; ACCEPTED AND INERT — the host owns the window, see the header deltas). |
| `min_length` | `u32` | `1` | Drafts shorter than this do not commit (Vue default 1). |
| `placement` | `PopoverPlacement` | `PopoverPlacement::BottomEnd` | Layer placement against the trigger (Vue default `"bottom-end"`). |
| `narrow` | `bool` | `false` | Vue's `useBreakpoint().isMobile` stand-in: the host passes `platform::inner_width() < 768`. |
| `open` | `bool` | `false` | Panel visibility. |
| `draft` | `String` | `""` | The LOCAL draft inside the panel (seeded from `model_value` on the opening edge — the host's write). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: the local `open` writes). |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | Fires with the next ACTIVE keyword (Vue: `update:modelValue`). |
| `on_draft_change` | `Option<EventHandler<String>>` | `None` | Fires with the panel draft's new text (the Rust-side writer for Vue's local `draft` ref). |

<!-- api:end -->

## アクセシビリティ

- トリガーは `label`（「Search」）で名付けられた本物のボタンで、`aria-haspopup="dialog"` とライブな `aria-expanded` を持ちます。デフォルトの名前はアイコンが意味するのと同じ語で、それが要点です。アイコンとアクセシブル名が一致するからです。
- 有効の点は `aria-hidden` の装飾です。キーワードの存在がスクリーンリーダーのユーザーにとって重要なら、別の場所で述べてください。結果の件数の行や、ページ上のラベル付きの「clear search」のコントロールです。
- パネルの中の入力は `SearchInput` 自身の契約で名付けられます。ローカライズされた「Search…」のプレースホルダーと、独自の `aria-label` を持つクリアボタン（デフォルトは「Clear search」、`clearAriaLabel` / `clear_aria_label` で上書き）です。プレースホルダーは名前ではないので、パネルがページで唯一の検索フィールドであるときは名前を与えてください。見えるキャプションか、ホスト自身のラッパーを通したフィールドの `aria-label` です。
- Enter でのコミットはこのコンポーネントのどこでも読み上げられません。検索結果のリストは丁寧なライブリージョン（「12 results for atlas」）を運び、キーボードのユーザーがフィールドを離れずに何が起きたかを知れるようにすべきです。
- クリアは設計上即時です。最後の文字を消したユーザーは、確定の段を挟まずにフィルターされていないページを取り戻します。確定のダイアログを足すのではなく、ページの空状態でそう述べてください。
- Rust のレイヤーにはフォーカスの管理がありません。ホストは `open` が true になったときに入力へフォーカスし、閉じたときにトリガーへ戻します。

## 関連コンポーネント

- [FilterTrigger](./filter-trigger.md) — twin のアフォーダンス。同じクロームの段、同じ点で、キーワードの代わりに条件の行です。
- [FilterBar](./filter-bar.md) — ページが両方の面を持つときの、標準のフィルターストリップ。
- [FilterChip](./filter-chip.md) — 既知の 1 つの選択肢の集合でフィルターするための、ファセットのチップ。
- [SearchInput](./search-input.md) — 検索ボックスが常に見えているべきときの、素のフィールド。
