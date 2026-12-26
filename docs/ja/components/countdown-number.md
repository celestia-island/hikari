---
title: カウントダウン数値
icon: hash
component:
  layer: layer1
  group: data-display
  order: 125
  vue: HkCountdownNumber
---

# CountdownNumber

`HkCountdownNumber` は、すでに整形済みの数値文字列 — `147`、`1.2k`、`9.8s`、`15`、`12,345` — をフリップセルの列として描画します。各数字は `1ch` のオドメーターセルになり、その他の文字（`k`、`.`、`s`、`,`、`:`、`%`、空白）は静的テキストのままです。数値の value はそのまま文字列化され、コンポーネント側で整形はしません。

- 値が変わると、文字が変わった数字セルだけがフリップします。使うのは [HkCountdownDigit](./countdown-digit.md) と同じ `hk-flip-out` / `hk-flip-in` キーフレームです（旧数字が上へ抜け、新数字が下から入る、300 ms）。再フリップのたびにセルを再キーするので、キーフレームは 0% からやり直しになります。
- 文字列の長さが変わると列全体を再構築します — 桁を位置で無理に揃えないため、`99` から `100` は古い桁のずれた再利用ではなく新しい1行になります。
- 太さとサイズは周囲のテキストを継承します。太字の上書きも固定 em サイズも持ちません。数字セルは等幅数字、`1ch` セル、`1em` 行高、オーバーフロー切り取りを使います。
- `[D]` Vue 専用: このコンポーネントの Rust ミラーはありません。

## インポート

```tsx
import { HkCountdownNumber } from "@celestia-island/hikari";
```

## 静止した段階

初回描画では数字ごとに1セル、区切り文字ごとに1つの静的 span が並び、何もフリップしません。下の例は 800 ms ごとに1つ進む整形済みの小数値で、変わった数字だけが回ります。

```hikari tsx
import { onUnmounted, ref } from "vue";
import { HkCountdownNumber } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const processed = ref(147);
const timer = setInterval(() => {
  processed.value = processed.value > 0 ? processed.value - 1 : 147;
}, 800);
onUnmounted(() => clearInterval(timer));

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", fontSize: "28px" };

export default () => (
  <div style={row}>
    <HkCountdownNumber value={processed.value} label={`${processed.value} rows processed`} />
    <span>rows processed</span>
  </div>
);
```

## ロールの 1 フレーム

フリップの1フレームは、変わった数字セルの中の1組です。出ていく数字（`hk-flip-out`、上へ抜ける）と入ってくる数字（`hk-flip-in`、`1ch` の窓の中で絶対配置され、下から入る）。変わらない数字セルは DOM ノードを保ったままアニメーションしません。同じ値なら何もしません。文字列の長さが変わると、代わりにすべてのセルが静止状態で再構築されます。

下の例はタスクログの統計ストリップが持つ同じ長さの整形済み時間を順に切り替えます。そのため変わった数字だけがフリップし、区切り文字と末尾の単位は動きません。文字列の長さが変われば、代わりに列全体が再構築されます。

```hikari tsx
import { ref } from "vue";
import { HkCountdownNumber, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const samples = ["9.1s", "9.2s", "9.3s", "9.4s"];
const index = ref(0);
const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", fontSize: "28px" };

export default () => (
  <div style={row}>
    <HkCountdownNumber value={samples[index.value]} />
    <HkButton onClick={() => { index.value = (index.value + 1) % samples.length; }}>Next</HkButton>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `value` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | — | ✓ |
| `label` | `String` | `undefined` | — |

<!-- api:end -->

## アクセシビリティ

- ルートは `role="img"` を持つ `span` で、アクセシブル名を持ちます。`label` が渡されればそれ、なければ現在の値そのものの文字列（`12,345`）です。
- すべての数字セルは `aria-hidden="true"` です。フリップ中は同じセルに旧数字と新数字が同時に入るため、支援技術は両方の数字ではなくルート上の1つの名前だけを読むべきです。
- 整形済み文字列だけでは文脈が足りない場合は `label` を渡してください（例: `147` ではなく `147 rows processed`）。スクリーンリーダーが読み上げるのはこのラベルだけです。
- 200 ms から 1 s ごとに更新される読み取り値はライブリージョンで包まないでください。マイルストーンや周囲の文を読み上げ、回る数字は静かな視覚フィードバックに留めます。
- フリップは単なるアニメーションです。アニメーションが停止しているとき（`prefers-reduced-motion` または `html[data-css-animations="0"]`）、セルごとの cronBus フォールバックが値の変化から 350 ms 後に新しい数字へ落とすので、古い数字は残りません。

## 関連コンポーネント

- [HkCountdownDigit](./countdown-digit.md) — 末尾単位付きの単一カウントダウンセル。
- [HkRollingNumber](./rolling-number.md) — 100 ms のスライドロールを備えた文字単位の読み取り値。
- [HkStatusPill](./status-pill.md) — ライブなサービス状態が数字より重要なときのコンパクトな読み取り値。
