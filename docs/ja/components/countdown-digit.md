---
title: カウントダウン数字
icon: timer
component:
  layer: layer1
  group: data-display
  order: 120
  vue: HkCountdownDigit
  rust: CountdownDigit
---

# CountdownDigit

`HkCountdownDigit` は単一のローリング・カウントダウンセル（`5s`、`4s`、`3s`）です。出て行く数字を上へめくって遠ざけ、入ってくる数字を下から滑り込ませます。変化のたびにフリップの組が作り直され、2 つのキーフレームがゼロから再開するので、ロールは再描画ではなく秒針の刻みとして読めます。自己完結しており、2 つのキーフレームはコンポーネント自身のインライン `<style>` 要素に乗っているので、スタイルシートをインポートせずにどこでもこの数字が動きます。

- これは*セル*であって時計ではありません。`HH:MM:SS` の完全なカウントダウンは、このセルを桁ごとに並べた行で、それぞれが自分の値で動きます。最後のセル以外には `unit={null}` を渡すと、単位が繰り返されず行全体が一つの長さとして読めます。
- 末尾の `s` 単位は 0.75em、不透明度 60% で描かれるので、セルは数字と競合せずに時間の長さとして読めます。
- 残り時間を感じるのではなく正確に読ませたいときは、横に素のテキスト表示を置いてください。ロールは、ホストがすでに知っている数の上に乗っている装飾です。

## インポート

```tsx
import { HkCountdownDigit } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CountdownDigit
use hikari_components::prelude::*; // rsx!, VNode
```

## 静止した段階

セルは `String(value)` を描画します。整数、素の小数、`0` のいずれかです。下の Vue の例はライブで、5 から 1 秒ごとにカウントダウンし、変化のたびにロールします。Rust のフェンスは同じ値を静止した行として描画します。スナップショットは 1 フレームだけを捉え、0.3 秒のフリップを運べないからです。その中の各セルは停止時の数字を示します。

```hikari tsx
import { onUnmounted, ref } from "vue";
import { HkCountdownDigit } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const remaining = ref(5);
const timer = setInterval(() => {
  remaining.value = remaining.value > 0 ? remaining.value - 1 : 0;
}, 1000);
onUnmounted(() => clearInterval(timer));

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", fontSize: "28px" };

export default () => (
  <div style={row}>
    <HkCountdownDigit value={remaining.value} />
    <span>until the next retry</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:12px;font-size:28px",
        CountdownDigit { value: 5.0, instance_key: "step-5".to_string() }
        CountdownDigit { value: 4.0, instance_key: "step-4".to_string() }
        CountdownDigit { value: 3.0, instance_key: "step-3".to_string() }
        CountdownDigit { value: 0.0, instance_key: "step-0".to_string() }
    }
}
```

## ロールの 1 フレーム

フレームは 2 つの組です。出て行く切片（`hk-flip-out`、上へ外へアニメーション）と、入ってくる切片（`hk-flip-in`、`1ch` の窓の中で絶対配置され、下からアニメーション）です。最初の描画では値を自分自身と組にするので何も動きません。変化では前のラベルを外へ運び出し、スロットの世代を上げます。同じ値の繰り返しは何もしません。Rust ミラーはその世代でスロットのキーを取ります。Vue の `:key` の更新を、キー付きの子の差分で表現したものです。

Rust ではフリップの記憶が `instance_key` でキー付けされたスレッド単位のレジストリに住んでいます。ミラーにはインスタンスごとのコンポーネント状態がないからです。1 つの画面に 2 桁あれば、2 つの異なるキーが要ります。下の Vue の例はライブで（値を変えるとロールが再開します）、Rust のフェンスは値を一意なキーで描画し、ゲートは 1 回しか描画しないので、停止時のフレームが表示されます。

```hikari tsx
import { ref } from "vue";
import { HkCountdownDigit, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const step = ref(3);
const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", fontSize: "28px" };

export default () => (
  <div style={row}>
    <HkCountdownDigit value={step.value} />
    <HkButton onClick={() => { step.value = step.value > 0 ? step.value - 1 : 3; }}>Next</HkButton>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:12px;font-size:28px",
        CountdownDigit { value: 3.0, instance_key: "retry-cell".to_string() }
        span { style: "font-size:0.5em", "Every change restarts the roll." }
    }
}
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `value` | `Number` | `0` | — |
| `unit` | <code>String as PropType&lt;string &#124; null&gt;</code> | `"s"` | — |

### Rust

**プロップ** — `CountdownDigit`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | The countdown value (Vue: `value`, Number, default 0). |
| `instance_key` | `String` | `""` | Mirror-only: instance identity for the flip registry (see the header state note). |

<!-- api:end -->

## アクセシビリティ

- セルはテキストの `span` で、数字と `s` 単位の両方がその順に読まれます。支援技術から隠されているものはなく、丁寧に通知されるものもありません。セルはライブリージョンを宣言しません。
- 毎秒刻むカウントダウンをライブリージョンで包むと、スクリーンリーダーがあふれます。代わりに*期限*（セルの外の一文）や粗いマイルストーンを通知し、ローリングするセルは静かな視覚フィードバックのままにしてください。
- フリップはアニメーションだけです。アニメーションを止める利用者（`prefers-reduced-motion`）にも停止時の数字が見え、それはモーションが終わるのと同じ値です。
- ミラーはスレッドの寿命までフリップの記憶を保持し、アンマウント用のフックがありません。再マウントされたインスタンスは新しいスロットではなく既存のスロットを再利用します。これは読み手には見えませんが、1 画面の 2 つのセルが `instance_key` を共有してはならない理由です。

## 関連コンポーネント

- [HkDateTag](./date-tag.md) — 動き続ける長さではなく、アクティブなロケールで整形した固定の時点。
- [HkStatusPill](./status-pill.md) — 残り秒数よりサービスの状態が重要なとき、カウントダウンの隣に置くコンパクトな表示。
- [HkSpinner](./spinner.md) — カウントダウンする数がないときの、終わりの見えない待機インジケーター。
