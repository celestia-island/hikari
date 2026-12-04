---
title: StepFlow ステップフロー
icon: flag
component:
  layer: layer2
  group: navigation
  order: 80
  vue: HkStepFlow
  rust: StepFlow
---

# StepFlow

`HkStepFlow` は複数ステップのフォームやウィザード本体のコンテナです。現在のステップに結び付いた任意のステップヘッダーと、その下で 1 つのステップの内容を次の内容へと方向を意識したスライドで入れ替える舞台からなります。ヘッダーは `HkTimeline` のステッパーそのものなので、「今どこにいるか」の行と「そこへ戻る」機能は、少し違う 2 つ目のコンポーネントではなく、アプリの他の場所が使うのと同じコンポーネントから来ます。

- ヘッダーだけが欲しいとき（読み取り専用の進捗行や、本体の付かない選択可能なステッパー）は [HkTimeline](./timeline.md) を使ってください。
- ステップのモデルをまったく持たずに入れ替わる 2 つのコンテンツは `HkCrossfade` です。このコンポーネントは、入れ替えと並行してヘッダーを導出し、舞台に載せ、アニメーションもする側です。
- たまたまステップを持つ設定ダイアログは、入れ替えを再実装するのではなくこのコンポーネントを合成してください。フローがシートの内側にあるときは設定系のサーフェスが探す場所です。

## インポート

```tsx
import { HkStepFlow, type StepFlowSlotProps } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StepFlow, StepFlowProps, StepFlowSwap, TimelineStep, TimelineCollapse
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust の形は通常の関数 `StepFlow(StepFlowProps { … })` です。すべてのプロップに Rust の既定値があるので、`rsx!` の中では何も必須ではありません。`steps` と `current_key` が必須なのは Vue 側だけです（ここでは `[]` と `""`）。`collapse` の既定は `auto` で、本体の振り付けはホストが駆動します（最後の節を参照）。

## ヘッダーと舞台

`steps` は順序どおりのフロー（`key`、`label`、任意の `disabled`）で、`current_key` は舞台に載っているステップを指します。ヘッダーはその組から各ステップの状態を `HkTimeline` とまったく同じに導出します。現在のステップより前は完了、現在のステップはアクティブで `aria-current="step"` を持ち、残りは保留です。`timeline_clickable` は完了したステップを選択可能にし、選択を `update:modelValue` で報告します。これが利用者が以前のステップへ戻る道です。

`hide_timeline` はヘッダーを落として舞台だけを残します。ステップの名前が別の場所にあるフロー向けです。`collapse` はそのままヘッダーへ転送されます。ただしヘッダーが 3 セルのコンパクトな窓の形を取るのは `collapse` が `always` のときだけです。`auto` にはフローが行わない計測が必要だからです。

`direction` がスライドを駆動します。前進は新しい本体を先頭側から、後退は末尾側からスライドインさせます。TSX ではコンポーネント自身のインデックス履歴からこれを導出しますが、Rust のミラーでは渡すプロップです。導出には `step_flow_direction_from_keys` を呼んでください。

```hikari tsx
import { HkStepFlow } from "@celestia-island/hikari";
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
import type { CSSProperties } from "vue";

const steps: TimelineStep[] = [
  { key: "account", label: "Account" },
  { key: "profile", label: "Profile" },
  { key: "review", label: "Review" },
];

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "520px" };

export default () => (
  <div style={column}>
    <HkTimeline steps={steps} currentKey="profile" clickable />
    <HkStepFlow steps={steps} modelValue="profile" />
  </div>
);
```

```hikari rust
let steps = vec![
    TimelineStep { key: "account".to_string(), label: "Account".to_string(), ..Default::default() },
    TimelineStep { key: "profile".to_string(), label: "Profile".to_string(), ..Default::default() },
    TimelineStep { key: "review".to_string(), label: "Review".to_string(), ..Default::default() },
];
rsx! {
    StepFlow {
        steps: steps,
        current_key: "profile".to_string(),
        timeline_clickable: true,
        div { style: "display:grid;gap:8px;max-width:320px",
            span { "Name the workspace and pick its region." }
        }
    }
}
```

TSX の半分は、それがホストする素の [HkTimeline](./timeline.md) の脇にフローを示します。同じ 3 つのステップ、同じ現在のキーなので、フローが描くヘッダーがアプリの他の場所が使うステッパーそのものであることが目に見えます。Rust の半分は 2 番目のステップにあるフローで、`timeline_clickable` が設定されているので完了したヘッダーのステップがボタンの契約を取ります。TSX でその脇にある素の `HkTimeline` は、フローが描くのと同じヘッダーです。

## 入れ替え：スライド、そしてモーフ

ステップの変更は 2 つの連続した窓として再生されます。**スライド**の窓では古い本体が滑り出し、新しい本体が入ってきて、どちらもヘッダーを一緒に動かし、ホストのシートの高さは凍結を求められます。**モーフ**の窓では古いノードが再利用され、シートには新しい高さが渡されるので、折りたたみがあればそれが単独で流れます。2 つの窓が別なのは意図的です。単一の同時アニメーションはスマートフォンの GPU を追い越し、領域全体の閃光として見えていました。

舞台の `data-direction` は `forward` か `back` で、本体のクラスが遷移を段取りします（スライド中、入ってくる本体に `hk-stepflow-enter-from`、出ていく本体に `hk-stepflow-leave-to`）。モーション低減時とスタイルシートのないホストでは即座に落ち着き、スライドも、生き残るタイマーもありません。

**[D]** Rust のミラーはその振り付けの純粋な状態機械で、Vue のタイマー、計測、ref はどれも持ちません。入れ替え全体を 1 つの値として受け取ります。`swap`（`Some(StepFlowSwap::slide(leaving_key))` がスライドの窓を開き、`settle()` がモーフの窓へ進み、`None` がアイドル）で、退出する本体は `leaving_children` から描画します。それを決めるヘルパーはエクスポートされています。`step_flow_begin_swap`、`step_flow_direction_from_keys`、`step_flow_bodies`、`step_flow_body_classes` で、`step_flow_is_complete` / `step_flow_completed_count` はホストが描くどの完了手段にも「フローは終わったか」の答えを与えます。**[D]** `data-body-id` は Vue の単調増加するマウントカウンターですが、ミラーにはマウントの同一性がないので、代わりに本体の舞台順序（退出する本体が `0`、現在の本体が `1`）を運びます。**[D]** 計測した高さの差分を持つ `hk-stepflow-swap` カスタムイベントに Rust の対応物はありません。計測もシートもホストが所有します。

```hikari tsx
import { HkStepFlow } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
import type { CSSProperties } from "vue";

const steps: TimelineStep[] = [
  { key: "account", label: "Account" },
  { key: "profile", label: "Profile" },
  { key: "review", label: "Review" },
];

const rule: CSSProperties = { maxWidth: "520px" };

export default () => (
  <div style={rule}>
    <HkStepFlow steps={steps} modelValue="review" />
  </div>
);
```

```hikari rust
let steps = vec![
    TimelineStep { key: "account".to_string(), label: "Account".to_string(), ..Default::default() },
    TimelineStep { key: "profile".to_string(), label: "Profile".to_string(), ..Default::default() },
    TimelineStep { key: "review".to_string(), label: "Review".to_string(), ..Default::default() },
];
rsx! {
    StepFlow {
        steps: steps,
        current_key: "review".to_string(),
        direction: StepFlowDirection::Back,
        swap: Some(StepFlowSwap::slide("profile")),
        leaving_children: Some(rsx! {
            div { style: "padding:12px;background:#eef2f7;border-radius:8px", "Profile" }
        }),
        div { style: "padding:12px;background:#eef2f7;border-radius:8px", "Review" }
    }
}
```

Rust の半分はスライドの途中なので、舞台に両方の本体を示します。退出する方が先で、`hk-stepflow-leave-to` で段取りされています。TSX の半分には相当するプロップがありません。Vue は 2 つの本体を自分でマウントして退役させ、窓を閉じる計測とタイマーも伴うので、その舞台は静止時しか観察されません。このページに入れ替えのインタラクションデモがないのも同じ理由です。見せる価値のある状態はすべて遷移中のフレームで、それはまさに Rust のプロップが制御するものです。

## スティッキーヘッダーとホストの負担

`sticky_header` はヘッダーをスクロールホストの上端に固定し、スクロールピンの契約に乗ります。ヘッダーは `hk-scroll-pin`、`data-side="top"`、`data-strategy` として `bleed`（既定）か `offset` を取ります。Vue は最も近いスクロールホストが `data-pad-cover` を宣言していれば自ら `offset` を選びますが、**[D]** Rust のミラーはその選択を制御プロップ `sticky_strategy` として受け取ります。

**[D]** スクロールピンのスタイルシート自体はこのウェーブではミラーされていないので、Rust のヘッダーはマーカーを出しますが、ホストがそのレイヤーを出荷しない限りピンは端に接したまま振る舞います。**[D]** フォーカスの扱いもホストに残ります。Vue は最初のアニメーションフレームの前に退出する本体のフォーカス中のフィールドをブラーし（フォーカスされた入力が Android のオートフィルのパネルをスライド全体にわたって点滅させました）、変更を駆動したタイムラインのステップへのフォーカスは意図的に保ちますが、それには `document.activeElement` とライブな DOM の走査が必要で、ミラーはそこまで手を伸ばしません。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `steps` | `Array as PropType<TimelineStep[]>` | — | ✓ |
| `modelValue` | `String` | — | ✓ |
| `hideTimeline` | `Boolean` | `false` | — |
| `timelineClickable` | `Boolean` | `false` | — |
| `stickyHeader` | `Boolean` | `false` | — |
| `collapse` | `String as PropType<TimelineCollapse>` | `"auto"` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**プロップ** — `StepFlow`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `steps` | `Vec<TimelineStep>` | `[]` | The flow's steps, in order (Vue: required `steps`). |
| `current_key` | `String` | `""` | The step currently on stage (Vue: required `modelValue`). |
| `hide_timeline` | `bool` | `false` | Vue: `hideTimeline` — render the bodies without the header. |
| `timeline_clickable` | `bool` | `false` | Vue: `timelineClickable` — completed header steps become selectable. |
| `sticky_header` | `bool` | `false` | Vue: `stickyHeader` — pin the header to the scroll host's top. |
| `collapse` | `TimelineCollapse` | `TimelineCollapse::Auto` | Vue: `collapse`, forwarded to the header timeline (default `auto`). |
| `sticky_strategy` | `StepFlowPinStrategy` | `StepFlowPinStrategy::Bleed` | Vue's `pinStrategy` ref, as a controlled prop (see the file header). |
| `direction` | `StepFlowDirection` | `StepFlowDirection::Forward` | Direction of the last navigation (Vue: its own `direction` ref; derive it with `step_flow_direction_from_keys`). |
| `swap` | `Option<StepFlowSwap>` | `None` | The swap in flight (Vue: `swap` + `swapPhase`); `None` is `idle`. |
| `leaving_children` | `Option<Element>` | `None` | Body content for the step sliding out — Vue's keyed slot of the leaving step. |
| `children` | `Element` | `(empty)` | Body content for the current step — Vue's keyed slot of `modelValue`. |
| `on_change` | `Option<EventHandler<String>>` | `None` | Fired when the header timeline selects a completed step (Vue: `emit ("update:modelValue", key)`). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |

<!-- api:end -->

## アクセシビリティ

- ヘッダーは本物の `HkTimeline` です。アクティブなステップは `aria-current="step"` を持ち、`timeline_clickable` が設定されているときは、有効なすべてのステップが `tabindex="0"` を持つ `role="button"` となり、クリックだけでなく Enter と Space にも応答します。まだ完了していないステップは Tab 順から外れるので、キーボードの道は利用者が戻ってよいステップだけをたどります。
- ステップの本体は素の `<div>` で、独自のランドマークを持ちません。変更時に本体が再マウントされるので、フローが支援技術にとって重要なら変更を自分でアナウンスしてください。ヘッダーの `aria-current` は動きますが、「4 つ中の 2 番目のステップ」を自動でアナウンスするものは何もありません。
- Enter の範囲を本体に限定しない限り、フローを Enter で送信するフォームにしないでください。タイムラインのステップはボタンなので、そこで不用意な Enter を押すと送信ではなく遷移してしまいます。
- 入れ替えは本体からフォーカスを奪います。Vue は最初のアニメーションフレームの前に、退出する本体のフォーカス中のフィールドをブラーするので、ステップの内側で入力していたキーボードの利用者は、遷移のときにそのフィールドを失います。確定はフィールド内の Enter に頼らず本体自身のボタンの中で行い、フローが続くときはフォーカスを（新しいステップの最初のフィールドへ）意識して移してください。モーション低減時はスライドが除かれ入れ替えは即座に落ち着くので、そのブラーだけが遷移の残りになります。
- 本体が再マウントされるステップは新しい部分木です。プログラムでそこへフォーカスを戻すなら、スライド中ではなく入れ替えが落ち着いた後に行ってください。

## 関連コンポーネント

- [HkTimeline](./timeline.md) — このコンポーネントがホストするヘッダーで、入れ替える本体がないときに選ぶべきものです。
- `HkCrossfade` — ステップのモデルなしで 2 つのビューが入れ替わるときに使う、その場でのディゾルブです。
- [ScrollPin](./scroll-pin.md) — `sticky_header` が乗る余白の契約です。
- [SectionCard](./section-card.md) — ステップフローが通常その上に載る、タイトル付きのパネルです。
