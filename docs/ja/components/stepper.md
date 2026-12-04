---
title: Stepper ステッパー
icon: footprints
component:
  layer: layer2
  group: navigation
  order: 100
  rust: Stepper
  rust_parts: [Steps]
---

# Stepper

`Stepper` は Rust 専用のステップバーです。`total` 個の番号付きの円がコネクター線でつながれ、各ステップの状態は `current` から導出されます。それより前のステップは完了、`current` のステップはアクティブ、残りはこれからです。これはカウントであってリストではありません。バーはラベルも説明もボタンも自分では描画しません。

このページは**旧式の移行用サーフェス**を扱います。`Stepper` はコンポーネントページができる前に Rust クレートへ定着したコンポーネントで、`packages/vue/src` は `HkStepper` を出荷していません。最も近い Vue のコンポーネントは `HkStepFlow` で、素のバーではなくウィザード全体（ステップリストとアニメーションする本体の入れ替え）を持ちます。`Stepper` の形は凍結されたものとして扱ってください。進捗表示だけが必要な新しいサーフェスは番号付きの行を自分で描くか、ウィザードが必要なら Vue のステップフローを使ってください。

- 非推奨の兄弟 `Steps` もここで文書化します。`current`、`steps` リストの長さ、方向を `Stepper` へ転送し、それ以外はすべて捨てる薄い別名です。下の「Steps、非推奨の別名」で扱います。
- `Stepper` は進捗の読み出しです。各ステップの内容はホスト自身のマークアップで、通常はバーの横の `Section` かカードです。
- 塗られたトラックを持つ比率は `ProgressBar`、並びの中の位置ではない 1 ステップの状態は `Badge` に属します。

## インポート

```rust
use hikari_components::*;          // Stepper, StepperDirection
use hikari_components::prelude::*; // StepperProps, rsx!, VNode
```

`Stepper` は通常の関数 `Stepper(StepperProps { … })` です。`rsx!` の中ではどのプロップも省略できます。`current` の既定は `0`、`total` は `5`、`direction` は `StepperDirection::Horizontal`、`class` は `""` です。`StepperProps` はプレリュードにありますが、`StepperDirection` はないので、enum を名指しするホストは `hikari_components` から取ります。もっとも `rsx!` の中に書く enum 値にはインポートがまったく要りません。別名も同じ分かれ方をします。`StepsProps` はプレリュードにあり、`StepData` / `StepStatus` / `StepsDirection` はありません。

## 水平バー

既定の方向ではステップをフレックスの行に並べます。各ステップは 1 始まりの番号を持つ `div.hk-step-number` を運び、最後以外のすべてのステップの後ろにコネクターが描かれます。`current: 0` と既定の `total` では、1 つ目の円がアクティブで残り 4 つが保留です。

```hikari rust
rsx! {
    Stepper { current: 0, total: 5 }
}
```

## 現在のステップと状態の名前

`current` は `total` 個のステップへの 0 始まりのインデックスです。コンポーネントのクラス名は画面とは逆向きに読みます。`current` より前のステップが `hk-step-pending`、`current` のステップが `hk-step-active`、その後のステップが `hk-step-finished` です。アクティブな円は、ビルダーのバンドル（`stepper.scss`、枠線付きのプライマリの円）でもコンパイル済みのスタイルレジストリ（`stepper.rs`、塗りつぶしのプライマリの円）でも強調されたものです。他の 2 つの色調はより控えめなので、円が現在のステップのどちら側にあるかを言うのはクラス名だけです。

`total` 以上のインデックスはどのステップにも一致しないので、5 ステップで `current: 9` のバーは `current: 5` のものと同じに見えます。何もアクティブでなく、すべての円が後の状態です。値を渡す前にクランプしてください。

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:480px",
        Stepper { current: 2, total: 5 }
        Stepper { current: 4, total: 5 }
    }
}
```

## 垂直バーとホストのクラス

`direction: StepperDirection::Vertical` はバーを列に切り替え、各ステップに全幅の行を与え、コネクターを 2 つの円の間の線ではなく、直前の円から下へ伸びる位置指定の罫線として描きます。`class` はコンポーネント自身のクラスの後ろに追加されるので、ホストはスタイルシートを分岐させずに 1 つのインスタンスの対象を変えられます。`style` プロップはありません。

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        Stepper { current: 1, total: 4 }
        Stepper {
            current: 1,
            total: 4,
            direction: StepperDirection::Vertical,
            class: "host-stepper".to_string(),
        }
    }
}
```

## Steps、非推奨の別名

`Steps` はかつて、ステップごとの独自データ（`StepData`）、独自の方向 enum（`StepsDirection`）、独自の `StepStatus` を持つ、2 つ目の独立したステップバーの実装でした。今では薄い別名です。`Stepper` を組み立て、`current`、`total: steps.len()`、方向、`class` を渡し、**カウントによるバーが表現できないすべてを無視します**。各エントリーの `title`、`description`、`icon`、`status`、そして `StepsProps` 自身の `style` と `on_change` です。したがって `Steps` で描いたバーは、そのリストの長さを持つ `Stepper` と同じ描画です。ページが望むラベルはバーの横に置くべきものです。

別名そのものとその 2 つの型はどちらも `#[deprecated]` の注記を持ちます。`#[component]` マクロは関数のシグネチャーだけを再出力するので、`Steps` 自身の注記は rustc に届きません。利用者が見る警告は、非推奨の `StepsProps` / `StepData` / `StepsDirection` の型から来るもので、呼び出しのたびにそれらを組み立てる必要があります。ソースに書かれた削除の条件は、4 つの項目を参照するものがなくなったらそれらを消す、というものです。

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:480px",
        Stepper { current: 1, total: 3 }
        Steps {
            current: 1,
            steps: vec![
                StepData {
                    title: "Draft".to_string(),
                    description: None,
                    icon: None,
                    status: StepStatus::default(),
                    class: String::new(),
                },
                StepData {
                    title: "Review".to_string(),
                    description: None,
                    icon: None,
                    status: StepStatus::default(),
                    class: String::new(),
                },
                StepData {
                    title: "Publish".to_string(),
                    description: None,
                    icon: None,
                    status: StepStatus::default(),
                    class: String::new(),
                },
            ],
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**プロップ** — `Stepper`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `current` | `usize` | `0` | — |
| `total` | `usize` | `5` | — |
| `direction` | `StepperDirection` | `StepperDirection::Horizontal` | — |
| `class` | `String` | `""` | — |


**プロップ** — `Steps`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `current` | `usize` | `0` | — |
| `direction` | `StepsDirection` | `StepsDirection::Horizontal` | — |
| `steps` | `Vec<StepData>` | `[]` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `on_change` | `Option<Callback<usize, ()>>` | `None` | — |

<!-- api:end -->

## アクセシビリティ

- バーは素の `div` の連なりです。リストもグループのロールも名前もありません。スクリーンリーダーはステップ番号をどれが現在かを示さないばらばらのテキスト（「1」「2」…）として読み上げるので、位置はホスト自身のテキストで述べる必要があります。バーの横に「Step 2 of 5: Review」のような行を置くのがポータブルな修正です。
- バーの中にフォーカスできるものもクリックできるものもないので、Tab 順に停止点を加えず、ステップへのキーボードの道も与えません。ステップ間の移動はホストのコンテンツであり、ホストの関心事です。
- 状態を運ぶのは `hk-step-*` のクラス名と円の色調だけで、完了とこれからを区別するアイコンも視覚的に隠されたラベルもないので、色が唯一のチャネルです。付随する文章を明示的にして、色合いに頼らないでください。
- `Steps` は `Stepper` が描くのとまったく同じバーを描画するので、上のすべての点を継承します。受け取るステップごとの `title` / `status` は決して表示されないため、意味を運ぶこともできません。

## 関連コンポーネント

- `HkStepFlow` — Vue のウィザードで、ステップリストとステップ間で入れ替わる本体です。
- `ProgressBar` — 1 本の塗られたトラックが番号付きの行より多くを語るときの、比率の読み出しです。
- `Section` — 通常はバーの横でステップの内容を収めるブロックです。
- [Layout](./layout.md) — ステップバーがフォームページの見出しになる場合の、旧式のページ枠です。
