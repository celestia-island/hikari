---
title: DateTag 日付タグ
icon: calendar
component:
  layer: layer1
  group: data-display
  order: 110
  vue: HkDateTag
  rust: DateTag
---

# DateTag

`HkDateTag` はロケールを意識した日付ピルです。1 行の横並びで、暦の数字が*アクティブな*ロケールの書き順で並びます。中国語なら年が先の `2024/10/06`、英語なら年が後の `10/06/2024`、ドイツ語とロシア語なら日が先の `06.10.2024` となり、区切りもそのロケール自身の文字区切りでつながります。このピルはフォームのフィールドではなく汎用の業務パーツです。ホストはテーブルやカードで行ごとの日付をコンパクトに描画し、ロケールが変われば行の順序もその場で組み替わります。

- `time` を付けると 4 番目の控えめなセグメントが、空の区切りのあとに時刻を運びます。
- 空の、または解析できない `value` では、子のないピルの殻だけが描画されます。空の状態は呼び出し側が所有します。
- ユーザーが日付を*選ぶ*必要があるとき、これはそのコントロールではありません。日付入力がその流れを担い、このピルは保存された値を表示するだけです。

## インポート

```tsx
import { HkDateTag } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // DateTag
use hikari_components::prelude::*; // rsx!, VNode
```

## ロケールの順序と区切り

セグメントの順序と 2 つの区切りは、`Intl.DateTimeFormat(locale, { year: "numeric", month: "2-digit", day: "2-digit" })` が生み出すものです。Vue は描画のたびにプラットフォームのフォーマッターに問い合わせるので、ホストの `setLocale` で行の順序が変わります。Rust ミラーは同じ 9 言語のレイアウトを表として持ち、描画のたびに i18n コンテキストからアクティブな言語を読みます。

月と日はゼロ詰めされ、年は決してゼロ詰めされません。年のセグメントと任意の時刻セグメントは控えめな文脈のインクで読み、月と日の数字は本文のインクを担います。

```hikari tsx
import { HkDateTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkDateTag value="2024-10-06" />
    <HkDateTag value={1728172800000} />
    <HkDateTag value={new Date(2024, 9, 6)} />
    <HkDateTag value="not-a-date" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        DateTag { value: Some("2024-10-06".to_string()) }
        DateTag { value: Some("1728172800000".to_string()) }
        DateTag { value: Some("2024-1-6".to_string()) }
        DateTag { value: Some("not-a-date".to_string()) }
    }
}
```

Rust 側の `value` は文字列形のみです。素の `YYYY-M-D`、任意の `THH:MM[:SS]`（`T` の代わりに空白でも可）、または小数の epoch **ミリ**秒の文字列で、秒は決して受け付けません。epoch の値は UTC として読まれます。このクレートはタイムゾーンデータベースを持たないからです。Vue は同じ瞬間をホストのローカルタイムゾーンで描画します。ミラーはゼロ詰めのない `2024-1-6` も許容します。Vue の `Date` パーサーはこれを拒んで空のピルにしてしまいます。範囲外の日付（`2026-02-31`）はどちらの形式でも何にも解析されません。ミラーは正規化するコンストラクタに 3 月へ繰り上げさせるのではなく、暦を検証します。

## 時刻のセグメント

`time` は控えめな時刻セグメント（時と分の 2 桁）を追加します。Vue では `seconds` が同じセグメントを `hour:minute:second` に広げ、`time` がオフのときは何もしません。Rust ミラーは `HH:mm` の形しか持ちません。

```hikari tsx
import { HkDateTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkDateTag value="2024-10-06T09:05:00" time />
    <HkDateTag value="2024-10-06T09:05:59" time seconds />
    <HkDateTag value="2024-10-06" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;flex-wrap:wrap",
        DateTag { value: Some("2024-10-06T09:05:00".to_string()), time: true }
        DateTag { value: Some("2024-10-06T09:05:59".to_string()), time: true }
        DateTag { value: Some("2024-10-06".to_string()) }
    }
}
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `value` | <code>[String, Number, Date] as PropType&lt;string &#124; number &#124; Date&gt;</code> | — | ✓ |
| `time` | `Boolean` | `false` | — |
| `seconds` | `Boolean` | `false` | — |

### Rust

**プロップ** — `DateTag`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `value` | `Option<String>` | `None` | The date to render — `YYYY-M-D`, `YYYY-M-DTHH:MM[:SS]` or a decimal epoch-MILLISECONDS string (Vue: <code>Date &#124; number &#124; string</code>, required). |
| `time` | `bool` | `false` | Append the muted time segment (Vue default `false`). |
| `class` | `String` | `""` | Appended to the root span, after `hk-date-tag`. |

<!-- api:end -->

## アクセシビリティ

- ピルは 1 つのインライン要素のテキストなので、スクリーンリーダーは数字と区切りを現れる順に読みます。目の見える読み手が見る順と同じです。
- 区切りは隠された記号ではなく控えめなインクです。テキストに残り、そのロケールの句読点として読み続けられます。
- 時刻セグメントが意図的に控えめなのは、行を走査したときにまず日付に目が行くようにするためです。テキストであることに変わりはないので、読み上げもされます。
- 空のピルはテキストをまったく描画しません。日付がないことが重要な場合は、通知のない空白のピルを残すのではなく、呼び出し側自身のプレースホルダー（[HkEmptyState](./empty-state.md) の行や「—」）を描画してください。

## 関連コンポーネント

- [HkStatusPill](./status-pill.md) — もう 1 つのコンパクトなインライン表示。日付ではなく健全性の状態を示します。
- [HkCountdownDigit](./countdown-digit.md) — 瞬間ではなく残り秒数のための、動く時計。
- [HkEmptyState](./empty-state.md) — 日付がないときに呼び出し側が担う空の扱い。
