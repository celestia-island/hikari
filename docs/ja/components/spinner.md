---
title: Spinner スピナー
icon: loader
component:
  layer: layer1
  group: feedback
  order: 40
  vue: HkSpinner
  rust: Spinner
---

# Spinner

`HkSpinner` は小さな回転式のビジー表示です。5 つの名前付きサイズかピクセル指定の直径、円の隣に置く任意のキャプション、そして「この領域は読み込み中」という標準のブロックに変えるセンタリングモードを備えます。

- 待ち時間に測れる割合があるなら、それを示してください。[HkProgressBar](./progress-bar.md) や [HkProgressRing](./progress-ring.md) は「何かが動いている」だけではなく、あとどれくらいかを伝えます。
- 待ちが 1 つの領域ではなく面全体をブロックするなら、[HkLoadingVeil](./loading-veil.md) が自前のスピナーを載せた、暗くして操作不能にした背景を描きます。
- コンテンツの形があらかじめわかっているなら、回す代わりに [HkSkeleton](./skeleton.md) でその形をプレースホルダーにします。

## インポート

```tsx
import { HkSpinner, type SpinnerSize } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Spinner, SpinnerSize, SpinnerTone
use hikari_components::prelude::*; // rsx!, VNode
```

## サイズ

名前付きの 5 段階は `xs`、`sm`、`md`（デフォルト）、`lg`、`xl` です。数値を渡すとピクセル指定の直径として読まれ、名前付きクラスを上書きします（行内のグリフに大きさを揃えたいときに便利です）。どちらか一方しか出力されないため、数値がクラスより優先されます。

```hikari tsx
import { HkSpinner } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkSpinner size="xs" />
    <HkSpinner size="sm" />
    <HkSpinner />
    <HkSpinner size="lg" />
    <HkSpinner size="xl" />
    <HkSpinner size={28} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:20px;align-items:center",
        Spinner { size: SpinnerSize::Xs }
        Spinner { size: SpinnerSize::Sm }
        Spinner {}
        Spinner { size: SpinnerSize::Lg }
        Spinner { size: SpinnerSize::Xl }
        Spinner { size_px: Some(28.0) }
    }
}
```

## キャプションとトーン

`text` は円の隣に短いキャプションを置きます。何が起きているかを表す動詞で、ローカライズは呼び出し側で済ませておきます。`tone="current"` はスピナーを `currentcolor` で塗ります。塗りのあるボタンや色付きのバナーなど、スピナーのインクをその面の文字色に合わせたいときに使います。デフォルトの `primary` はテーマのプライマリ色のままです。

```hikari tsx
import { HkSpinner, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkSpinner text="Loading reports" />
    <HkSpinner size="sm" text="Syncing" tone="current" />
    <HkButton variant="primary" loading>
      Saving
    </HkButton>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:20px;align-items:center",
        Spinner { text: Some("Loading reports".to_string()) }
        Spinner { size: SpinnerSize::Sm, text: Some("Syncing".to_string()), tone: SpinnerTone::Current }
    }
}
```

## 領域内でのセンタリング

`center` はラッパーを共有のローディング状態の配置に切り替えます。最小高さの下限を持つ列レイアウトなので、本体をスピナーに差し替えたリストやパネルがつぶれることはありません。`minHeight` は狭いコンテナ用にその下限を上書きします（文字列はそのまま渡され、数値はピクセルとして読まれます）。効くのは `center` と組み合わせたときだけです。

```hikari tsx
import { HkSpinner } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkSpinner center text="Loading invoices" />
    <HkSpinner center minHeight="120px" text="Reloading the chart" />
    <HkSpinner center minHeight={64} size="sm" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        Spinner { center: true, text: Some("Loading invoices".to_string()) }
        Spinner { center: true, min_height: Some("120px".to_string()), text: Some("Reloading the chart".to_string()) }
        Spinner { center: true, min_height: Some("64px".to_string()), size: SpinnerSize::Sm }
    }
}
```

## アクセシビリティ

- スピナーは装飾です。円そのものはテキストもロールもラベルも持たないので、単独で「ビジー」を読み上げることはありません。
- 何をしているのかを隣に書いてください。`text` を渡すか、すでにビジー領域として読み上げられるコンテナの中にスピナーを置き、リクエストが実行中の間はその領域に `aria-busy` を付けてください。
- 長く続くスピナーには、ただのアニメーションではなく何が起きているかを述べるキャプションを添えてください。動きだけでは原因は伝わりません。
- モーション低減の設定への対応は呼び出し側ではなく CSS シートの役割です。それを制御するために独自のスピナーをもう 1 つ作らないでください。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `size` | <code>[String, Number] as PropType&lt;SpinnerSize &#124; number&gt;</code> | `"md"` | — |
| `text` | `String` | `undefined` | — |
| `center` | `Boolean` | `false` | — |
| `tone` | <code>String as PropType&lt;"primary" &#124; "current"&gt;</code> | `"primary"` | — |
| `minHeight` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | `undefined` | — |

### Rust

**プロップ** — `Spinner`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `size` | `SpinnerSize` | `SpinnerSize::Md` | Named size; emits the `hk-spinner-<size>` modifier class. |
| `size_px` | `Option<f64>` | `None` | Vue's numeric `size`: a px diameter override emitted as an inline `width`/`height` style (takes precedence over the named class). |
| `text` | `Option<String>` | `None` | Optional label rendered next to the circle (`hk-spinner-text`). |
| `center` | `bool` | `false` | Center the spinner on both axes inside its container (the shared loading-state placement contract: column layout, min-height floor). |
| `tone` | `SpinnerTone` | `SpinnerTone::Primary` | Ink: theme primary (default) or `currentcolor`. |
| `min_height` | `Option<String>` | `None` | The `--hk-loading-min-height` override; only meaningful with `center` (Vue: `minHeight`, string or px number). |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

<!-- api:end -->

## 関連コンポーネント

- [HkLoadingVeil](./loading-veil.md) — 自前のスピナーを載せた全画面のブロッキング待機です。
- [HkProgressBar](./progress-bar.md) — 割合のわかっている待機です。
- [HkProgressRing](./progress-ring.md) — 同じ割合を円弧で表したもの。
- [HkSkeleton](./skeleton.md) — 形のわかっているレイアウトのプレースホルダーです。
- [HkEmptyState](./empty-state.md) — 読み込みが何もなく終わったあとに領域が示すパネルです。
- [Button](./button.md) — 処理を確定している間スピナーを載せるテキストボタンです。
