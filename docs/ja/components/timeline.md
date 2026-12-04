---
title: Timeline タイムライン
icon: milestone
component:
  layer: layer2
  group: navigation
  order: 90
  vue: HkTimeline
  rust: Timeline
---

# Timeline

`HkTimeline` はデザインシステムのステップステッパーです。ステップを並べた行（または列）で、各ステップは 1 つの現在のキーに対して完了・アクティブ・保留のいずれかとなり、コネクターでつながれ、完了したステップは任意で選択できます。インジケーターは位置のマーカーを兼ね、すでに通過したステップにはチェックが、それ以外にはステップ番号が入ります。

- これは**ステップ**のステッパーであり、イベントのフィードではありません。固定された並びの進捗を示します。Rust のミラーのモジュール注記も、退役した `TimelineItem` のイベントフィードの外枠がこのステッパー面に置き換えられたことを記しており、日付付きのイベントリストを描いていた古い集約ページこそ、このコンポーネントが*ではない*形です。
- `HkTimeline` は `HkStepFlow` がホストするヘッダーでもあるので、入れ替わる本体を駆動するステッパーはここで手組みするのではなく [StepFlow](./step-flow.md) に属します。クレートの別の `Stepper` は別のステップバーで、独自の `hk-step*` クラス一族を持ち、`current` / `total` の組だけでステップごとの名前も持たず、このコンポーネントの 2 つ目の名前ではありません。
- ヘッダーはページコンテンツの上に置かれます。領域がスクロールする間も見え続けるコンテンツについては、固定の契約は [ScrollPin](./scroll-pin.md) です。

## インポート

```tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
```

```rust
use hikari_components::*;          // Timeline, TimelineProps, TimelineStep, TimelineOrientation
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust の形は通常の関数 `Timeline(TimelineProps { … })` です。`rsx!` の中ではどのプロップも省略でき、そのとき `current_key` は空文字列となり、どのステップにも一致しないので全ステップが保留になります。`currentKey` が何も指さないときの Vue と同じ形です。

上の TSX のインポートの 2 行は対称でないので、注記する価値があります。`HkTimeline` はパッケージのルートから再エクスポートされていますが、ステップの型はそうではありません。バレルがエクスポートするのはコンポーネントの `default` バインディングだけなので、`TimelineStep`（および `TimelineCollapse`）はコンポーネント自身のモジュールパス `@celestia-island/hikari/components/HkTimeline` から取り、これはパッケージの `./components/*` サブパスエクスポートがカバーしています。ルートレベルの `import type { TimelineStep } from "@celestia-island/hikari"` は `vue-tsc` で `TS2305: Module '"@celestia-island/hikari"' has no exported member 'TimelineStep'.` として失敗します。

## 現在のキーからの状態

すべての状態は `current_key` だけから導出されます。それより前のステップは `completed` でインジケーターにチェックを描き、それ自身のステップは `active` で `aria-current="step"` を持ち、それより後は `pending` で 1 始まりの番号を描きます。`data-last` が付くのは最後のステップだけであり、それ以外の各ステップは後ろにコネクターを持ちます。

`orientation` は同じステッパーを列に変えます。`horizontal`（既定）か `vertical` で、コネクターは軸に従います。

```hikari tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
import type { CSSProperties } from "vue";

const steps: TimelineStep[] = [
  { key: "draft", label: "Draft" },
  { key: "review", label: "Review" },
  { key: "publish", label: "Publish" },
];

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "560px" };

export default () => (
  <div style={column}>
    <HkTimeline steps={steps} currentKey="review" />
    <HkTimeline steps={steps} currentKey="review" orientation="vertical" />
  </div>
);
```

```hikari rust
let steps = vec![
    TimelineStep { key: "draft".to_string(), label: "Draft".to_string(), ..Default::default() },
    TimelineStep { key: "review".to_string(), label: "Review".to_string(), ..Default::default() },
    TimelineStep { key: "publish".to_string(), label: "Publish".to_string(), ..Default::default() },
];
rsx! {
    div { style: "display:grid;gap:24px;max-width:560px",
        Timeline { steps: steps.clone(), current_key: "review".to_string() }
        Timeline {
            steps: steps,
            current_key: "review".to_string(),
            orientation: TimelineOrientation::Vertical
        }
    }
}
```

## クリック可能なステップ

`clickable` を付けると、無効でない完了済みのステップが操作可能になります。`data-clickable`、`role="button"`、`tabindex="0"` を取り、クリックされたとき、または Enter / Space が押されたときに自分のキーを報告します。それ以外に待ち受けるものはありません。アクティブなステップと保留のステップはハンドラーをまったく取らないので、ステッパーは利用者がすでに済ませた作業へ後退することしかできません。クリック可能でないステッパーではどのステップも操作可能ではないので、Tab の停止点をまったく追加しません。

`disabled` はステップを隠すことなくその道から外すものです。下のサンプルにはまだ訪れてはいけない `Archive` ステップがあるので、フローの中で読めつつクリック不可のままです。Rust の半分は同じステッパーで、スナップショットはハンドラーを発火しないためキーボード向けの属性が入った状態です。

```hikari tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";

const steps: TimelineStep[] = [
  { key: "draft", label: "Draft" },
  { key: "review", label: "Review" },
  { key: "publish", label: "Publish" },
  { key: "archive", label: "Archive", disabled: true },
];

export default () => <HkTimeline steps={steps} currentKey="publish" clickable />;
```

```hikari rust
let steps = vec![
    TimelineStep { key: "draft".to_string(), label: "Draft".to_string(), ..Default::default() },
    TimelineStep { key: "review".to_string(), label: "Review".to_string(), ..Default::default() },
    TimelineStep { key: "publish".to_string(), label: "Publish".to_string(), ..Default::default() },
    TimelineStep {
        key: "archive".to_string(),
        label: "Archive".to_string(),
        disabled: true,
        ..Default::default()
    },
];
rsx! {
    Timeline { steps: steps, current_key: "publish".to_string(), clickable: true }
}
```

## コンパクトな窓と、2 つの形の違い

`collapse` は行がホストに収まらないときにステッパーがどうするかを決めます。`always` はコンパクトな窓の形（前・現在・次の 3 つを固定のセルとして描画し、ステップをまだ隠している側ではリンクのオーバーレイがフェードアウトします）を、`never` は常に全行を描画し、`auto` はまず計測します。窓は示せる数より多いステップでしか意味がありません。3 ステップのタイムラインはそれ自体が窓で、`collapse` が何と言おうと全表示モードのままです。

**[D]** `auto` は 2 つの形が共有できない唯一の列です。Vue は行の自然な幅を画面外の `max-content` 複製と `ResizeObserver` で計測し、再び展開する前に 16px のヒステリシスを置きます。Rust のミラーは何も計測しません。`collapsed` はホストが報告する**制御プロップ**なので、`auto` が窓を有効にするのはホストがそう言ってからです。**[D]** `nav_dir`（コンパクトな窓がワイプしてくる方向）も同様にインデックス履歴ではなくプロップで、`None` は `data-dir` を不在のままにするので、初回描画では何もアニメーションしません。これはまさに Vue の契約です。**[D]** `TimelineStep::icon` はどちらの型にも存在しますが、どちらのレンダラーも描画しません。型の一致のためだけに運ばれています。

```hikari tsx
import { HkTimeline } from "@celestia-island/hikari";
import type { TimelineStep } from "@celestia-island/hikari/components/HkTimeline";
import type { CSSProperties } from "vue";

const steps: TimelineStep[] = [
  { key: "one", label: "Start" },
  { key: "two", label: "Build" },
  { key: "three", label: "Review" },
  { key: "four", label: "Ship" },
  { key: "five", label: "Done" },
];
const narrow: CSSProperties = { width: "260px" };

export default () => (
  <div style={narrow}>
    <HkTimeline steps={steps} currentKey="three" collapse="always" />
  </div>
);
```

```hikari rust
let steps = vec![
    TimelineStep { key: "one".to_string(), label: "Start".to_string(), ..Default::default() },
    TimelineStep { key: "two".to_string(), label: "Build".to_string(), ..Default::default() },
    TimelineStep { key: "three".to_string(), label: "Review".to_string(), ..Default::default() },
    TimelineStep { key: "four".to_string(), label: "Ship".to_string(), ..Default::default() },
    TimelineStep { key: "five".to_string(), label: "Done".to_string(), ..Default::default() },
];
rsx! {
    div { style: "width:260px",
        Timeline {
            steps: steps,
            current_key: "three".to_string(),
            collapse: TimelineCollapse::Always,
            nav_dir: Some(TimelineNavDir::Forward)
        }
    }
}
```

`collapse="always"` は窓のポータブルな形です。計測が要らないので、ホストが `collapsed` を報告しなくても 2 つのサンプルが一致します。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `steps` | `Array as PropType<TimelineStep[]>` | — | ✓ |
| `currentKey` | `String` | — | ✓ |
| `orientation` | <code>String as PropType&lt;"horizontal" &#124; "vertical"&gt;</code> | `"horizontal"` | — |
| `clickable` | `Boolean` | `false` | — |
| `collapse` | `String as PropType<TimelineCollapse>` | `"auto"` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `select` | `string` |

### Rust

**プロップ** — `Timeline`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `steps` | `Vec<TimelineStep>` | `[]` | The steps, in flow order (required upstream; empty renders no steps). |
| `current_key` | `String` | `""` | Key of the current step (required upstream; `""` matches nothing). |
| `orientation` | `TimelineOrientation` | `TimelineOrientation::Horizontal` | — |
| `clickable` | `bool` | `false` | Completed steps become selectable (`data-clickable`, `role="button"`). |
| `collapse` | `TimelineCollapse` | `TimelineCollapse::Auto` | — |
| `collapsed` | `bool` | `false` | Host-reported overflow: Vue computes this from a `ResizeObserver` + offscreen `max-content` probes; the mirror takes it as a controlled prop (see the file header's state contract). |
| `nav_dir` | `Option<TimelineNavDir>` | `None` | Direction of the last step change (Vue derives it from its own index history); `None` keeps `data-dir` absent, so nothing animates. |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |
| `on_select` | `Option<EventHandler<String>>` | `None` | Fired with the step key when a completed, enabled step is activated (Vue: `select`). |

<!-- api:end -->

## アクセシビリティ

- アクティブなステップは `aria-current="step"` を持ち、これによってスクリーンリーダーの利用者はすべてのラベルを読まずにフローの中の自分の位置を把握できます。
- インジケーターは `aria-hidden="true"` で、中の番号やチェックは装飾です。ステップのアクセシブル名はラベルのテキストなので、ステップは位置ではなく中身で名付けてください。
- クリック可能なステッパーでは完了したステップが `role="button"`、`tabindex="0"`、Enter / Space の扱いを取ります。選択できないステップは Tab 順に入らないので、純粋に情報だけのステッパーはキーボードの停止点をまったく追加しません。
- `disabled` のステップはリストに残り、読めるままです。隠されるのではなく不活性なので、フローの形はゲートを越えて残ります。
- コンパクトな窓ではリンクのオーバーレイが `aria-hidden="true"` で、3 つのセルは同じ状態と同じ `aria-current` のマーカーを保つので、縮小表示はセマンティクスを失いません。画面にないステップが省略されるだけです。

## 関連コンポーネント

- [HkStepFlow](./step-flow.md) — ステップ間で入れ替わる本体のヘッダーとしてのステッパーです。
- [Stepper](./stepper.md) — クレートのもう 1 つのステップバー。`current` / `total` の組の上の番号付きボックスで、ステップごとの名前も選択もありません。
- `HkCrossfade` — ステップのモデルを持たないビューを入れ替えるための、その場でのディゾルブです。
- [ScrollPin](./scroll-pin.md) — スクロール領域の上にヘッダーを固定します。
- [SectionCard](./section-card.md) — 設定ページでステッパーが通常その上に載る、タイトル付きのパネルです。
