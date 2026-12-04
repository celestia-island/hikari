---
title: Skeleton スケルトン
icon: bone
component:
  layer: layer1
  group: feedback
  order: 60
  vue: HkSkeleton
  rust: Skeleton
---

# Skeleton

`HkSkeleton` は光沢が走るプレースホルダーブロックです。コンテンツが入るべき場所に適切なサイズの角丸バーを置くことで、データが届いたときにレイアウトが飛び跳ねずに形を保ちます。

- 行を 1 段の間隔で積み重ねたもの全体は [HkSkeletonList](./skeleton-list.md) です。Vue 専用で、このアトムを組み合わせて作られています。
- 対象の名付けようがない待機（保存、サインイン、画面遷移など）は [HkSpinner](./spinner.md) です。スケルトンは、答えの形がすでにわかっている場合にだけ意味があります。
- 読み込みが中身なしで終わったら、プレースホルダーは空の領域ではなく [HkEmptyState](./empty-state.md) に置き換えてください。

## インポート

```tsx
import { HkSkeleton, type SkeletonTone } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Skeleton, SkeletonTone
use hikari_components::prelude::*; // rsx!, VNode
```

## 幅、高さ、角丸

`width` と `height` は CSS の長さです。カード上のテキスト 1 行なら幅 `100%` に高さ `16px`、典型的なアバターなら円形の角丸を持つ正方形になります。`radius` は角の処理を決め、円にするには `"50%"` を渡すか、シートが知っている任意のトークンを渡します。`animated`（デフォルトでオン）は光沢のスイープを実行します。オフにすると静止したブロックになり、頻繁に再読み込みされる領域にはこちらのほうが落ち着きます。

```hikari tsx
import { HkSkeleton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkSkeleton height="20px" />
    <HkSkeleton width="60%" height="16px" />
    <HkSkeleton width="40px" height="40px" radius="50%" />
    <HkSkeleton height="16px" animated={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        Skeleton { height: "20px".to_string() }
        Skeleton { width: "60%".to_string(), height: "16px".to_string() }
        Skeleton { width: "40px".to_string(), height: "40px".to_string(), radius: "50%".to_string() }
        Skeleton { height: "16px".to_string(), animated: false }
    }
}
```

## トーン

`tone` はブロックのインクを選び、`primary`（デフォルト）か `muted` のいずれかです。`muted` は、プレースホルダーがすでに色付きの面の上に載るときに使う落ち着いたグレーです。どちらのトーンも光沢が走り、変わるのは静止時の色だけです。

```hikari tsx
import { HkSkeleton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const card: CSSProperties = {
  display: "grid",
  gap: "12px",
  padding: "16px",
  border: "1px solid #e4e4e7",
  borderRadius: "8px",
  background: "#fafafa",
};

export default () => (
  <div style={card}>
    <HkSkeleton height="16px" tone="muted" />
    <HkSkeleton height="16px" tone="muted" width="80%" />
    <HkSkeleton height="16px" width="50%" />
  </div>
);
```

```hikari rust
rsx! {
    div {
        style: "display:grid;gap:12px;padding:16px;border:1px solid #e4e4e7;border-radius:8px;background:#fafafa",
        Skeleton { height: "16px".to_string(), tone: SkeletonTone::Muted }
        Skeleton { height: "16px".to_string(), tone: SkeletonTone::Muted, width: "80%".to_string() }
        Skeleton { height: "16px".to_string(), width: "50%".to_string() }
    }
}
```

## Rust ミラーの rows

Rust のミラーには Vue にない便利さが 1 つ残っています。`rows` を指定すると、シート自身のリストコンテナの中に N 本の行を積んで描画し、最後の行以外はすべて全幅、最後の行は 60% の幅になります。こうすることで、ブロックが塗りつぶしのバーではなくテキストとして読めます。`rows` が 1（または未指定）なら Vue のアトムとまったく同じです（後述の API の注意を参照し、Vue 側では [HkSkeletonList](./skeleton-list.md) を優先してください）。

```hikari tsx
import { HkSkeleton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkSkeleton height="16px" />
    <HkSkeleton height="16px" />
    <HkSkeleton width="60%" height="16px" />
  </div>
);
```

```hikari rust
rsx! {
    Skeleton { rows: Some(3), height: "16px".to_string() }
}
```

## アクセシビリティ

- すべてのブロックは `aria-hidden` です。プレースホルダーは装飾であり、スクリーンリーダーは空の div の山を読み上げてはいけません。
- 代わりにコンテナ側で待機を知らせてください。読み込み中の領域に `aria-busy="true"` を付け、データが届いたら外します。
- 光沢はスタイルシートのアニメーションです。インスタンスごとに止めるプロップは `animated={false}` 以外にありません。動きが気を散らす場所ではその静止版を提供してください。
- ブロックのサイズは実際のコンテンツの寸法に合わせてください。読み込み時にレイアウトを変えてしまうプレースホルダーは、プレースホルダーがないより悪いです。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `width` | `String` | `"100%"` | — |
| `height` | `String` | `"16px"` | — |
| `radius` | `String` | `"var(--hk-radius-sm, 4px)"` | — |
| `animated` | `Boolean` | `true` | — |
| `tone` | `String as PropType<SkeletonTone>` | `"primary"` | — |

### Rust

**プロップ** — `Skeleton`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `width` | `String` | `"100%".to_string()` | Vue default `"100%"`. |
| `height` | `String` | `"16px".to_string()` | Vue default `"16px"`. |
| `radius` | `String` | `"var(--hk-radius-sm, 4px)".to_string()` | Vue default `"var(--hk-radius-sm, 4px)"`. |
| `animated` | `bool` | `true` | Shimmer sweep (`data-animated`; Vue default true, `false` omits the attribute entirely). |
| `tone` | `SkeletonTone` | `SkeletonTone::Primary` | Vue default `"primary"`. |
| `rows` | `Option<u32>` | `None` | Mirror-only rows convenience — `None` is the Vue atom (see the header delta). |

<!-- api:end -->

## 関連コンポーネント

- [HkSkeletonList](./skeleton-list.md) — これらのブロックを同じ間隔と同じトーンで積み重ねたものです。
- [HkSpinner](./spinner.md) — 形のわからない待機のためのビジー表示です。
- [HkEmptyState](./empty-state.md) — 中身のない読み込みが終わったときのパネルです。
- [HkProgressBar](./progress-bar.md) — 測れる待機をトラックで示すものです。
