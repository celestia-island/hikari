---
title: レートタグ
icon: activity
component:
  layer: layer1
  group: data-display
  order: 115
  vue: HkRateTag
  rust: RateTag
---

# RateTag

`HkRateTag` は転送レートの読み取り部品です。1 行の横並びで、明るい `formatBytes` の数値（IEC バイト尺度 —— B / KiB / MiB / GiB、タブラー数字）に、控えめな「/s」単位セグメントを続けて `1.2 MiB/s` のように示します。フォームのフィールドではなく汎用の業務パーツです。ホストはテーブルやドック、ステータス行で行ごとのレートをコンパクトに描画し、数値は prop に応じて实时に変わります。

- 値はその桁の純粋な `formatBytes` の結果です。「毎秒」は控えめな `/s` 単位セグメントが担います。
- 非有限または負の入力は確定値 `0 B` を描画します。`0 B/s` の 3 セグメントは必ず描かれ、空の状態は呼び出し側が所有します。
- この読み取りはシェルレスです。パディング・背景・角丸は外側のチップが所有します。ローディングドックでは `HkTag size="sm"` です。

## インポート

```tsx
import { HkRateTag } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // RateTag
use hikari_components::prelude::*; // rsx!, VNode
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `bytesPerSecond` | `Number as PropType<number>` | — | ✓ |

### Rust

**プロップ** — `RateTag`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `bytes_per_second` | `f64` | `0.0` | Bytes per second; non-finite / negative renders the deterministic "0 B" value. |

<!-- api:end -->

## 用法——ローディングドックの速度チップ

最初の消費者はワークスペースのローディングドックです。ダウンロード行は読み取りを行の右端、`HkTag size="sm"` チップの中に置きます。ラベル文が省略記号で縮んでも、すべての行で速度が同じ視覚アドレスに読めます。

```hikari tsx
import { HkRateTag, HkTag } from "@celestia-island/hikari";

export default () => (
  <HkTag size="sm" class="s-loading-dock__speed" aria-hidden="true">
    <HkRateTag bytesPerSecond={1258291.2} />
  </HkTag>
);
```