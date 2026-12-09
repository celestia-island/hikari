---
title: ユーザーガイド
icon: graduation-cap
component:
  layer: layer3
  group: onboarding-system
  order: 350
  vue: HkUserGuide
  rust: UserGuide
---

# UserGuide

Vue の `HkUserGuide` と Rust の `UserGuide` は、クレート境界の両側にある同じコンポーネントです。ガイド付きツアーのオーバーレイ — 画面全体を暗くする層と、スクリプト化されたオンボーディングの現在のステップを見せる 1 枚のツールチップカードで、タイトル、カウンター、説明、Skip ボタン、戻る / 次へナビゲーション、進捗ドットの列を備えます。プロップの表面は両半分で同じ 9 フィールド（`steps`、`current`、`visible`、`showProgress` / `show_progress`、`skippable`、`class`、`onStepChange` / `on_step_change`、`onFinish` / `on_finish`、`onSkip` / `on_skip`）で、カードは両側とも完全に制御されます。自分では決して進まず、ボタンは呼び戻しだけをします。

- アンカリングは何もありません。`GuideStep.target` は構造体に載っているものの描画では**決して読まれません**。そのためカードは隅に `position: fixed` で置かれ、`placement` は矢印の装飾がどちら側に座るかだけを切り替えます。要素を指し示す必要のあるツアーは、ホスト自身のポップオーバーとステップ一覧の組み合わせです。
- 図版付きのステップの連なりは [StepGuide](./step-guide.md) の担当です。本物の `<ol>` の意味論、コンテナクエリのレイアウト、完了チェックリストを備えており、どちらの側でも描画できます。

## インポート

```tsx
import { HkUserGuide } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // UserGuide, GuideStep, GuidePlacement
use hikari_components::prelude::*; // UserGuideProps, EventHandler, rsx!, VNode
```

`UserGuide` は通常の関数 `UserGuide(UserGuideProps { … })` です。`GuideStep` と `GuidePlacement` はクレートのルートから入手できます（`display::user_guide` が両方を再エクスポートしており、`pub use display::*` が持ち上げます）。`UserGuideProps` はプレリュードにあります。`rsx!` の中ではどのプロップも省略でき、既定の描画は**何も表示しません**。`visible` の既定値は `true` ですが `steps` は空が既定で、空のリストは空の vnode を返します。

Rust の形は通常の関数 `UserGuide(UserGuideProps { … })` で、`GuideStep` と `GuidePlacement` はクレートルートから来ます。`rsx!` の中ではすべてのプロップを省略でき、既定の描画は **まったくの何でもありません** — `visible` の既定は `true` ですが `steps` の既定は空で、空のリストは空の vnode を返します。Vue の形は同じフィールドを Vue のつづりで受けます。`steps` は `{ target, title, description, placement }` オブジェクトの配列で、配置名は小文字（`"top"` / `"bottom"` / `"left"` / `"right"`）、3 つの報告は関数プロップ（`onStepChange`、`onFinish`、`onSkip`。Rust は `Option<EventHandler<_>>` を読みます）、そして `showProgress` は `show_progress` の camel 形です。

## ステップ、現在のインデックス、丸め

ステップは `{ target, title, description, placement }` です。描画されるのは `title` と `description` だけで、`target` は効力がなく、`placement`（`top` / `bottom` / `left` / `right`）は配置クラスを選ぶだけです。

`current` は素の `usize` で、使用前に最後のステップへ**丸められます**。3 ステップあるときに `99` を渡すと 3 番目になります。この丸めが唯一の保護で、エラーも警告もありません。そのためインデックスを持つホストが「最後のステップ」と「範囲外」を区別したいなら、自分で丸める必要があります。

```hikari tsx
import { HkUserGuide } from "@celestia-island/hikari";
import type { HkUserGuideStep } from "@celestia-island/hikari";

const steps: HkUserGuideStep[] = [
  { target: "sidebar", title: "Your sidebar", description: "Every project lives here.", placement: "right" },
  { target: "toolbar", title: "The toolbar", description: "Create, filter and search.", placement: "bottom" },
  { target: "footer", title: "The footer", description: "Instance status and the build number.", placement: "top" },
];

export default () => <HkUserGuide steps={steps} current={1} />;
```

```hikari rust
let steps = vec![
    GuideStep {
        target: "sidebar".to_string(),
        title: "Your sidebar".to_string(),
        description: "Every project lives here.".to_string(),
        placement: GuidePlacement::Right,
    },
    GuideStep {
        target: "toolbar".to_string(),
        title: "The toolbar".to_string(),
        description: "Create, filter and search.".to_string(),
        placement: GuidePlacement::Bottom,
    },
    GuideStep {
        target: "footer".to_string(),
        title: "The footer".to_string(),
        description: "Instance status and the build number.".to_string(),
        placement: GuidePlacement::Top,
    },
];
rsx! {
    UserGuide { steps, current: 1 }
}
```

## Skip、Next、Finish と制御されたインデックス

このカードは完全に制御されます。自分で先へ進むことは決してありません。主なボタンはコールバックを呼ぶだけで、それ以外のことはしません。

- **Next / Finish** は最後以外のステップで `on_step_change(current + 1)` を、最後のステップでは `on_finish(())` を呼びます。ラベルは「Finish」に切り替わり、最後のステップでは末尾のシェブロンが消えます。
- **Back** は `on_step_change(current - 1)` を呼び、最初のステップでは描画されません。
- **Skip** は `skippable`（既定は `true`）のときに描画され、無条件に `on_skip(())` を呼びます。ガイドを隠すことはしません。`visible` を切り替えたりアンマウントしたりするのはホストの反応です。

### 2 つのフラグが切り替えるもの

`show_progress`（既定は `true`）は 2 つのことをします。タイトルの隣にカウンター（`1 / 3`）を追加し、ドットの行を描画します。ドットはステップが 1 つより多いときだけ現れます。`visible: false` または空の `steps` は空の vnode を返すので、「隠れている」状態と「まだ作られていない」状態は同じ DOM になります。

3 つのボタンのラベルは prop ではない唯一のコピーで、両半分の満たし方が違います。Vue はカタログキー `hikari::userGuide.skip` / `next` / `finish` を読むので、ラベルはページのロケールに従います。Rust は英語のリテラル `"Skip"` / `"Next"` / `"Finish"` を書きます。Rust 側を合わせたいなら、ホストが作ったカードで独自のフッターを渡してください。

```hikari tsx
import { ref } from "vue";
import { HkUserGuide } from "@celestia-island/hikari";
import type { HkUserGuideStep } from "@celestia-island/hikari";

const steps: HkUserGuideStep[] = [
  { target: "sidebar", title: "Your sidebar", description: "Every project lives here.", placement: "right" },
  { target: "toolbar", title: "The toolbar", description: "Create, filter and search.", placement: "bottom" },
];

export default () => {
  const index = ref(0);
  const visible = ref(true);
  return (
    <HkUserGuide
      steps={steps}
      current={index.value}
      visible={visible.value}
      showProgress
      skippable
      onStepChange={(next: number) => {
        index.value = next;
      }}
      onFinish={() => {
        index.value = 0;
      }}
      onSkip={() => {
        visible.value = false;
      }}
    />
  );
};
```

```hikari rust
let steps = vec![
    GuideStep {
        target: "sidebar".to_string(),
        title: "Your sidebar".to_string(),
        description: "Every project lives here.".to_string(),
        placement: GuidePlacement::Right,
    },
    GuideStep {
        target: "toolbar".to_string(),
        title: "The toolbar".to_string(),
        description: "Create, filter and search.".to_string(),
        placement: GuidePlacement::Bottom,
    },
];
// A controlled tour: the host owns the index and the visibility, and the
// component only reports what the reader pressed. Both closures get their
// own clone of the signal — one per `on_*` prop.
let step_index = use_signal(|| 0_usize);
let visible = use_signal(|| true);
let step_sink = step_index.clone();
let finish_sink = step_index.clone();
let skip_sink = visible.clone();
rsx! {
    UserGuide {
        steps,
        current: step_index.read(),
        visible: visible.read(),
        show_progress: true,
        skippable: true,
        on_step_change: Some(event_handler(move |next: usize| step_sink.set(next))),
        on_finish: Some(event_handler(move |_unit: ()| finish_sink.set(0))),
        on_skip: Some(event_handler(move |_unit: ()| skip_sink.set(false))),
    }
}
```

## ミラーが実際に描画するものと、既知の不具合

出力されるマークアップは、2 つの子を持つ 1 つのフラグメントです。空の `div.hk-user-guide-overlay` と、配置クラスを運ぶカード `div.hk-user-guide-container` です。オーバーレイは `pointer-events: none` でハンドラーも持たないので、ページ上の何も暗くせず、クリックも飲み込みません。単なる装飾です。 両半分は今や同じベンダードミラーシート（`HkUserGuide.scss`）をコンパイルするので、描画はひとつのソースから来ます。カードのフェードイン（`hi-user-guide-fade-in`、300ms）もそのシートに乗って両側に届きます。

このコンポーネントの 4 つの点は、機能ではなく不具合としてここに記録されています。移行するページがそれらに依存して作られては困るからです。

- **配置クラスのリストが余分な空白で終わります（Rust 半分）。** `ClassesBuilder` は `class` が `""` のときも積むので、Rust のカードは末尾に空白の付いた `class="hk-user-guide-container hk-user-guide-placement-right "` で描画されます。DOM 上は無害ですが、ホストは class 属性を厳密に一致させられません。Vue 半分は空の `class` を追加せず落とします。
- **`GuidePlacement` は Rust 側で食い違う。** `GuideStep` の手書き `Default` 実装は `Bottom`、列挙型の derive 既定値は `Top` を返します。`#[define_props]` はこの食い違いに加担しません。`steps` の既定値は空の `Vec` で、ステップを構築することはありません。どちらの既定値が効くかは、ホストがその値をどう組み立てるかだけで決まります。`GuideStep::default()` は下を指し、直接の `GuidePlacement::default()` は上を指します。Vue のステップ型には placement の既定値がまったくなく、各ステップの `placement` は必須です。
- **`target` は死んだ重り。** 公開構造体にあり、アンカーとして文書化されていますが、どちらの半分のコード経路も読みません。アンカリングはホストの仕事です。
- **Rust のラベルはハードコードされた英語。** `"Skip"` / `"Next"` / `"Finish"` は Rust コンポーネントのどこにも i18n キーがありません。Vue 半分は `hikari::userGuide.skip` / `next` / `finish` を読むので、ラベルはそちらでローカライズされ、クレートではされません。

`show_progress` を `false` にすると、「1 / 3」のカウンターがドットと一緒に消えます。2 つで 1 つのスイッチであり、2 つではありません。

```hikari tsx
import { HkUserGuide } from "@celestia-island/hikari";
import type { HkUserGuideStep } from "@celestia-island/hikari";

const steps: HkUserGuideStep[] = [
  { target: "canvas", title: "Start here", description: "Draw your first region.", placement: "top" },
  { target: "canvas", title: "Then refine", description: "Drag any edge to reshape it.", placement: "top" },
];

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkUserGuide steps={steps} current={0} showProgress={false} />
    <HkUserGuide steps={steps} current={5} skippable={false} class="host-guide" />
  </div>
);
```

```hikari rust
let steps = vec![
    GuideStep {
        target: "canvas".to_string(),
        title: "Start here".to_string(),
        description: "Draw your first region.".to_string(),
        placement: GuidePlacement::Top,
    },
    GuideStep {
        target: "canvas".to_string(),
        title: "Then refine".to_string(),
        description: "Drag any edge to reshape it.".to_string(),
        placement: GuidePlacement::Top,
    },
];
rsx! {
    div { style: "display:grid;gap:12px",
        UserGuide { steps: steps.clone(), current: 0, show_progress: false }
        UserGuide { steps, current: 5, skippable: false, class: "host-guide".to_string() }
    }
}
```

2 枚目のカードは丸めと呼び出し側のクラスを同時に見せています。`current: 5` は最後のステップ（「Then refine」「Finish」、シェブロンなし）を描画し、`skippable: false` は Skip ボタンを外し、ホストのクラスは配置クラスの後ろに追加されます。末尾の空白もそのままです。 ただしその末尾空白は Rust 半分の話で、Vue 半分は空のクラスを落とします。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `steps` | `Array as PropType<HkUserGuideStep[]>` | — | ✓ |
| `current` | `Number` | `0` | — |
| `visible` | `Boolean` | `true` | — |
| `showProgress` | `Boolean` | `true` | — |
| `skippable` | `Boolean` | `true` | — |
| `class` | `String` | `""` | — |
| `onStepChange` | `Function as PropType<(step: number) => void>` | `undefined` | — |
| `onFinish` | `Function as PropType<() => void>` | `undefined` | — |
| `onSkip` | `Function as PropType<() => void>` | `undefined` | — |

### Rust

**プロップ** — `UserGuide`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `steps` | `Vec<GuideStep>` | `[]` | — |
| `current` | `usize` | `0` | — |
| `visible` | `bool` | `true` | — |
| `show_progress` | `bool` | `true` | — |
| `skippable` | `bool` | `true` | — |
| `class` | `String` | `""` | — |
| `on_step_change` | `Option<EventHandler<usize>>` | `None` | — |
| `on_finish` | `Option<EventHandler<()>>` | `None` | — |
| `on_skip` | `Option<EventHandler<()>>` | `None` | — |

<!-- api:end -->

## アクセシビリティ

- カードには **role もアクセシブル名もなく**、内部の要素はまとめて読み上げられません。オーバーレイは素の `div`、タイトルは `span`、説明は `div` です。カードに到達したスクリーンリーダーは、3 つの無関係なテキストの連なりを読み上げます。
- フォーカスを閉じ込めるものも、表示されたときにフォーカスをカードへ移すものもないので、キーボード利用者がカードへ到達できないことがあります。またオーバーレイが `pointer-events: none` なので下のページは完全に操作可能なままで、ツアーとして望ましいのとは正反対です。
- Skip / Next / Finish は可視テキストを持つ本物の `<button>` 要素なので、操作可能なのはこの部分だけです。最初のステップでは Skip と Next だけ、最後のステップでは Skip と Finish だけになります。 ラベルは Vue 半分では `hikari::userGuide` のキーでローカライズされ、Rust 半分では英語のままです。
- 進捗ドットはラベルも `aria-current` もない装飾用の `div` なので、読者はそこから「3 つのうち 2 番目」を読み取れません。スクリーンリーダーが聞ける進捗の手がかりは、テキストのカウンター（`show_progress`）だけです。

## 関連コンポーネント

- [StepGuide](./step-guide.md) — 置き換えとなるコンポーネントです。本物のリストの意味論と任意の完了チェックリストを備えた図版付きのステップカードで、両側で描画されます。
