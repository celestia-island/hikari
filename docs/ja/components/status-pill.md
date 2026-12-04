---
title: StatusPill ステータスピル
icon: activity
component:
  layer: layer1
  group: data-display
  order: 90
  vue: HkStatusPill
  rust: StatusPill
---

# StatusPill

`HkStatusPill` は、稼働状態を持つもの——ハブの接続、エッジノード、ステーション——のためのコンパクトなヘルスインジケーターです。1 つのピルが色付きのドット、その隣の任意の単語、任意の往復レイテンシー、任意のバージョンを運び、それ以外は何も運びません。だからこそヘッダー、テーブルのセル、ノードのリストの中にインラインで置けます。

- ピルが答えるのは「上がっているか、どれくらい遠いか」です。ヘルスがタイトル、ステータス行、末尾のアクションを必要とするとき、その行は [HkStatusRow](./status-row.md) です。
- 礼儀正しく通知されるべき状態はピルの `role="status"` に入れるべきです。件数やバッジにすぎない状態は、ここではなくラベルに入れるべきです。
- ドットだけではスクリーンリーダーに何も伝わりません。状態が重要ならピルに `label` を与えてください。

## インポート

```tsx
import { HkStatusPill } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StatusPill, StatusPillState
use hikari_components::prelude::*; // rsx!, VNode
```

## 状態

4 つの状態があり、デフォルトは `unknown` です。`ok`（ライブのドットが脈打ちます）、`warn`、`error`、`unknown` です。状態はルート上の純粋な CSS の修飾子で、ピルは自前の状態を持ちません。ドットの色、脈動、動きを減らす設定からの除外はすべてクラスから従います。

```hikari tsx
import { HkStatusPill } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkStatusPill state="ok" label="hub" />
    <HkStatusPill state="warn" label="edge-2" />
    <HkStatusPill state="error" label="edge-3" />
    <HkStatusPill state="unknown" label="station-7" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-wrap:wrap;gap:12px;align-items:center",
        StatusPill { state: StatusPillState::Ok, label: "hub".to_string() }
        StatusPill { state: StatusPillState::Warn, label: "edge-2".to_string() }
        StatusPill { state: StatusPillState::Error, label: "edge-3".to_string() }
        StatusPill { state: StatusPillState::Unknown, label: "station-7".to_string() }
    }
}
```

## レイテンシーとバージョンの読み取り

`latencyMs` は `ms` 単位を付けて往復の数値を追加し、`version` はサービスのバージョンを追加します。どちらも存在することに条件付けられています。レイテンシー `0` は実際の測定値であり描画されますが、レイテンシーがなければ何も描画されません。空の `label` や `version` も span を描画しません。

単位は i18n のテーブルから来ます（Vue のキー `hikari::statusPill.ms`、Rust のキー `components.hk.statusPill.ms`）。どちらも先頭に空白を持つので、数値と単位は 1 つの span を共有します。

```hikari tsx
import { HkStatusPill } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkStatusPill state="ok" label="online" latencyMs={34} version="0.2.0" />
    <HkStatusPill state="warn" label="degraded" latencyMs={180} />
    <HkStatusPill state="error" label="offline" />
    <HkStatusPill state="unknown" latencyMs={0} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-wrap:wrap;gap:12px;align-items:center",
        StatusPill {
            state: StatusPillState::Ok,
            label: "online".to_string(),
            latency_ms: Some(34.0),
            version: "0.2.0".to_string(),
        }
        StatusPill {
            state: StatusPillState::Warn,
            label: "degraded".to_string(),
            latency_ms: Some(180.0),
        }
        StatusPill { state: StatusPillState::Error, label: "offline".to_string() }
        StatusPill { latency_ms: Some(0.0) }
    }
}
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `state` | `String as PropType<PillState>` | `"unknown"` | — |
| `label` | `String` | `""` | — |
| `latencyMs` | `Number` | `undefined` | — |
| `version` | `String` | `undefined` | — |

### Rust

**プロップ** — `StatusPill`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `state` | `StatusPillState` | `StatusPillState::Unknown` | The health state (Vue default `unknown`). |
| `label` | `String` | `""` | Text beside the dot (Vue default `""`; empty renders no label span). |
| `latency_ms` | `Option<f64>` | `None` | Round-trip latency in milliseconds; `None` = unknown (Vue: `undefined`). |
| `version` | `String` | `""` | Service version string; empty = unknown (Vue: `undefined`). |

<!-- api:end -->

## アクセシビリティ

- ルートは `role="status"` を持つ `span` なので、状態の変化は装飾ではなくリビングリージョンの更新として通知されます。
- ドットは `aria-hidden="true"` です。アクセシブルなコンテンツはラベル、レイテンシー、バージョンのテキストで、この順です。
- ラベルのないピルはこれらの読み取りを通じてしか何かを通知しません。状態そのものがスクリーンリーダーのユーザーにとって重要なら `label` を渡してください。ドットの色は彼らには利用できません。
- `ok` の脈動はアニメーションだけです。動きを減らすメディアクエリがそれを止め、状態は静的なドットとラベルとして読めるままです。

## 関連コンポーネント

- [HkStatusRow](./status-row.md) — 完全なステータスカードの行。レール、チップ、タイトルとステータス行、任意のアクション。
- [HkIconChip](./icon-chip.md) — 行やカードの内側で使われる装飾的な先頭グリフ。
- [HkTagDotRow](./tag-dot-row.md) — 同じコンパクトでインラインな発想を、読み取りではなくトグルコントロールにしたもの。
