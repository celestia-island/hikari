---
title: RollingNumber 回転数字
icon: binary
component:
  layer: layer1
  group: data-display
  order: 130
  vue: HkRollingNumber
  rust: RollingNumber
---

# RollingNumber

`HkRollingNumber` は値を文字ごとに 1 つのセルとして描画し、数字が変わると古い数字が上へ滑り出し、新しい数字が滑り込みます。純粋な CSS キーフレームで、カウンターも依存関係もありません。ユーザーが見ている間に動く数値——ライブのトークン件数、タイマー、クレジット残高——の読み取りです。変わった ASCII の数字以外はすべてその場の普通の文字のままなので、`1,234.56` は区切り文字を保ち、実際に動いた数字だけが回転します。

- 値は数字ではなく文字に切られます。長さが変わるとセルのリストが作り直され、何もアニメーションしません。変わった `,`、`.`、`-` はその場で入れ替わります。回転するのは `/^[0-9]$/` だけです。
- 決して変わらない数値はただのテキストです。桁をそろえて列に並べる必要のある数値は [HkPrice](./price.md) の `tabular-nums` です。
- アニメーションは装飾です。`prefers-reduced-motion` の下では回転が切られ、新しい数字は静止したまま現れます。終わりの状態は同じです。

## インポート

```tsx
import { HkRollingNumber } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // RollingNumber
use hikari_components::prelude::*; // rsx!, VNode
```

Vue 形式は制御されます。`value`（`number | string`、必須）を渡し、数値が変わったら再描画してください。Rust 形式は同じ文字単位の状態機械を静止画にしたもので、渡された値を描画するので、下の例は静的な読み取りを示します。

## 文字とセル

すべての文字はそれぞれ独自のセルなので、コンポーネントが数字の位置を推測することは決してありません。金額の数値は桁区切りのカンマと小数点を普通のセルとして保ち、時計はコロンを保ち、パーセントは記号を保ちます。回転できるセルは数字だけです。

```hikari tsx
import { HkRollingNumber } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", fontSize: "28px", fontWeight: "600" };

export default () => (
  <div style={column}>
    <HkRollingNumber value="1,234.56" />
    <HkRollingNumber value="99.9%" />
    <HkRollingNumber value="04:59" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;font-size:28px;font-weight:600",
        RollingNumber { value: "1,234.56".to_string() }
        RollingNumber { value: "99.9%".to_string() }
        RollingNumber { value: "04:59".to_string() }
    }
}
```

## 何が回転するか

アニメーションを決める規則は 2 つで、どちらも文字の切り分けから来ます。文字数が変わった場合——`9` から `10`、`99` から `100`——セルのリストが作り直され、何もアニメーションしません。「同じ」数字を保持していると言える位置がないからです。文字数が同じなら、文字が変わった位置はすべて古い数字と新しい数字を運ぶ回転スロットになり、変わらない位置は静止したままです。

その後、回転が確定します。キーフレームは `forwards` で宣言されているので、静止した DOM はいま確定したセルが置くはずの場所に新しい数字をすでに示しており、次の描画はただの文字のセルを出力します。350ms のフォールバックが、`animationend` が決して発火しない回転を確定させます。グローバルのアニメーションスイッチがキーフレームを 0% に留めるので、これがなければ古い数字が永遠に見えたままになります。

アニメーションは静止したスナップショットには届かないので、下の Rust の例は確定済みの読み取りを描画します。ブラウザでは同じ 2 つの数値が、異なるところで回転するはずです。

```hikari tsx
import { HkRollingNumber } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "32px", alignItems: "baseline", fontSize: "24px" };

export default () => (
  <div style={row}>
    <HkRollingNumber value="128" />
    <HkRollingNumber value="129" />
    <HkRollingNumber value="1,000" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:32px;align-items:baseline;font-size:24px",
        RollingNumber { value: "128".to_string() }
        RollingNumber { value: "129".to_string() }
        RollingNumber { value: "1,000".to_string() }
    }
}
```

## インスタンスキー

Rust のミラーは各セルの前の文字を描画の外で追跡し、`instance_key` でキーを付けます。キーがなければすべてのキーなしインスタンスが 1 つのスロットを共有するので、異なる値を描画する 2 つの回転数字が、回転の間にお互いの前の数字を一瞬示すことがあります。それが起こりうるときは数値ごとに異なるキーを渡してください。キーはミラー専用です。Vue の状態はコンポーネントのインスタンスごとにあり、プロップを必要としません。

```hikari tsx
import { HkRollingNumber } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", fontSize: "20px" };

export default () => (
  <div style={column}>
    <HkRollingNumber value="8,231" />
    <HkRollingNumber value="16,462" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;font-size:20px",
        RollingNumber {
            value: "8,231".to_string(),
            instance_key: Some("tokens-in".to_string()),
        }
        RollingNumber {
            value: "16,462".to_string(),
            instance_key: Some("tokens-out".to_string()),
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
| `value` | <code>[Number, String] as PropType&lt;number &#124; string&gt;</code> | — | ✓ |

### Rust

**プロップ** — `RollingNumber`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `value` | `String` | `""` | The rendered text (Vue: `value`, <code>number &#124; string</code>, required there; `""` here because Rust props need a `Default`). |
| `instance_key` | `Option<String>` | `None` | Registry slot for the previous-character tracking (mirror-only; see the header's state note). |
| `class` | `String` | `""` | Host class appended last (Vue attribute fallthrough). |

<!-- api:end -->

## アクセシビリティ

- ルートは数字をテキストとして持つただの `<span>` なので、支援技術は値を 1 つの文字列（`1,234.56`）として読み、文字ごとに 1 回ずつ通知することはありません。DOM の中でフォーカス可能なものはなく、コンポーネントはイベントを発火しません。
- 回転は装飾だけです。アニメーションが明かす状態は DOM に存在せず、確定したセルは回転が終わるのと同じ文字を運びます。
- `prefers-reduced-motion: reduce` はキーフレームを切ります。確定の経路は同じなので、どちらでも新しい数字は画面にあります。
- 数値には周囲のテキスト（キャプション、テーブルのヘッダー）でラベルを与えてください。コンポーネント自身は何も名指ししません。

## 関連コンポーネント

- [HkPrice](./price.md) — 金額表示のアトム。等幅数字と任意の参照レート換算付きです。
- [HkShareBar](./share-bar.md) — 「Y のうち X」の内訳のための比率バー。
- [Comment](./comment.md) — 数値の周りのテキストのためのスレッド型コメントブロック。
- [HkProgressBar](./progress-bar.md) — 数字ではなくバーとして描かれる、上限のある比率。
- [HkSpinner](./spinner.md) — 数値がまだ何も示せないときの、不確定な「まだ処理中」のインジケーター。
