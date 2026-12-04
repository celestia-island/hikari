---
title: ShareBar 共有バー
icon: chart-gantt
component:
  layer: layer1
  group: data-display
  order: 150
  vue: HkShareBar
  rust: ShareBar
---

# ShareBar

`HkShareBar` は横の比率バーです。行のラベル、幅が `value / total` の塗りを持つトラック、そしてあらかじめ整形したテキストを渡さない限り生の値であるキャプションからなります。使用量のテーブル、クォータのパネル、その他の内訳リストの「Y のうち X」の行——「この行は全体のどれだけか」に答える形です。

- バーが描くのはパーセントだけです。ホストが保持している数値がすでに割合なら `percentOverride` がそれを直接設定し（0〜100）、そうでなければ `value / total` で、`total` が正でなければ 0 と読みます。
- ラベルとステータスを備えたバーとして描かれる上限のある量は [HkProgressBar](./progress-bar.md) です。共有バーは常に比較の 1 行です。
- 合計を持たない単一の数値は [HkRollingNumber](./rolling-number.md) か [HkPrice](./price.md) に入れるべきです。バーは隣のものと比べて読まれるために存在します。

## インポート

```tsx
import { HkShareBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ShareBar, ShareBarProps
use hikari_components::prelude::*; // rsx!, VNode
```

Vue 形式は非制御で無状態です。すべての数値は描画のたびにプロップから導かれるので、`value` が変われば単に塗りが再描画されます。Rust 形式も同じプロップから同じ形状を導きます。

## 合計に対する割合

`value` が分子、`total` が分母で、塗りの幅はクランプされたパーセントで端数は保たれます（`1 / 3` は `33%` ではなく `33.333…%` を塗ります）。シートが幅をトランジションするので、丸めた値では塗りとキャプションが目に見えてずれてしまうからです。キャプションは `toLocaleString()` を通した生の `value` なので、`8,231` のような桁区切りになります。

```hikari tsx
import { HkShareBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkShareBar label="glm-5.2" value={8231} total={20000} />
    <HkShareBar label="glm-5.3" value={5210} total={20000} />
    <HkShareBar label="other" value={6559} total={20000} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px;max-width:420px",
        ShareBar { label: "glm-5.2".to_string(), value: 8231.0, total: 20000.0 }
        ShareBar { label: "glm-5.3".to_string(), value: 5210.0, total: 20000.0 }
        ShareBar { label: "other".to_string(), value: 6559.0, total: 20000.0 }
    }
}
```

## キャプションと色

`caption` はあらかじめ整形したテキストで、生の数値より優先されます。`8,231` の代わりに `41%` を示す使用量のテーブルが必要とするものです。`color` はシートのプライマリの代わりに、任意の CSS の色で塗りを塗ります。テーマのインクを保つには省いてください。どちらも提示のためだけのもので、読み上げは常にラベルと小数 1 桁の割合を使います。

Rust のミラーはキャプションのフォールバックの数値を en-US の桁区切り形式で描画します。クレートには参照できるロケールのテーブルがないからです。ロケールのない Vue のホストも同じ数字を出力します。

```hikari tsx
import { HkShareBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkShareBar label="used" value={8231} total={20000} caption="41%" />
    <HkShareBar label="cached" value={1200} total={20000} caption="1,200" color="#16a34a" />
    <HkShareBar label="free" value={0} total={20000} caption="0%" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px;max-width:420px",
        ShareBar {
            label: "used".to_string(),
            value: 8231.0,
            total: 20000.0,
            caption: Some("41%".to_string()),
        }
        ShareBar {
            label: "cached".to_string(),
            value: 1200.0,
            total: 20000.0,
            caption: Some("1,200".to_string()),
            color: Some("#16a34a".to_string()),
        }
        ShareBar { label: "free".to_string(), value: 0.0, total: 20000.0, caption: Some("0%".to_string()) }
    }
}
```

## パーセントの上書き

`percentOverride` は割り算を完全に飛ばし、0〜100 にクランプされます。ホストがすでに割合（`41.2`）を持ち、生の `value` / `total` の組がバーが描くべき数値でないときに使ってください。負の値や 100 を超える上書きは、トラックの外に描くのではなくクランプされます。

Rust のミラーはバーをオプトインのコピー経路（`on_copy`）で拡張します。ハンドラーを渡すと行が起動可能な面になり、クリック、Enter、Space でバー自身のアクセシブルなテキストとともに発火します。Vue のバーはコピーのアフォーダンスを持たないので、このプロップに Vue の対はありません。

```hikari tsx
import { HkShareBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "10px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkShareBar label="quota" value={1} total={4} percentOverride={80} caption="80%" />
    <HkShareBar label="clamped" value={1} total={4} percentOverride={250} caption="100%" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:10px;max-width:420px",
        ShareBar {
            label: "quota".to_string(),
            value: 1.0,
            total: 4.0,
            percent_override: Some(80.0),
            caption: Some("80%".to_string()),
        }
        ShareBar {
            label: "clamped".to_string(),
            value: 1.0,
            total: 4.0,
            percent_override: Some(250.0),
            caption: Some("100%".to_string()),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `value` | `Number` | — | ✓ |
| `total` | `Number` | — | ✓ |
| `caption` | `String` | `undefined` | — |
| `percentOverride` | `Number` | `undefined` | — |
| `color` | `String` | `undefined` | — |

### Rust

**プロップ** — `ShareBar`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `label` | `String` | `""` | The row label (Vue: required `label`). |
| `value` | `f64` | `0.0` | The numerator (Vue: required `value`). |
| `total` | `f64` | `0.0` | The denominator (Vue: required `total`). |
| `caption` | `Option<String>` | `None` | Pre-formatted value text; defaults to the raw number. |
| `percent_override` | `Option<f64>` | `None` | 0–100 override for the bar width; defaults to `value / total`. |
| `color` | `Option<String>` | `None` | Bar fill colour (any CSS colour); defaults to the sheet's primary. |
| `on_copy` | `Option<EventHandler<String>>` | `None` | Clipboard path (see the file header): fires with the bar's accessible text. |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |

<!-- api:end -->

## アクセシビリティ

- ルートは `role="img"` で `aria-label="<label>: <share>%"` を持ち、小数 1 桁です（`glm-5.2: 41.2%`）。バーは 3 つのはぐれた span ではなく 1 つの数値として読み上げられます。
- 行のラベルは `title` を持つただのテキストなので、切り詰められたラベルもホバーで読めます。キャプションはくすんだ等幅数字のテキストです。
- 標準のノードの中でフォーカス可能なものはなく、イベントも発火しないので、バーは Tab 順に停止点を加えません。
- Rust の `on_copy` 拡張はロールを `button` に切り替え、`tabindex="0"` を加えます。そのとき行は Enter と Space に応え、発火するペイロードは `aria-label` と同じ文字列なので、コピーの契約が読み上げからずれることはありません。行を起動可能にするべき場所でだけ使ってください。
- 色は装飾です。割合はテキストにあり、塗りだけで伝えられることは決してありません。

## 関連コンポーネント

- [HkRollingNumber](./rolling-number.md) — 値が変わると数字が回転するライブの読み取り。
- [HkPrice](./price.md) — 1 つの金額。通貨の精度で整形されます。
- [HkProgressBar](./progress-bar.md) — 独自のステータスのセマンティクスを持つ、ラベル付きの上限のある量。
- [Comment](./comment.md) — 内訳の行の脇のテキストのためのコメントブロック。
