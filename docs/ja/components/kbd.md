---
title: Kbd キーボードキー
icon: keyboard
component:
  layer: layer1
  group: typography
  order: 40
  vue: HkKbd
  rust: Kbd
---

# Kbd

`HkKbd` はキーボードショートカットをレンダリングします。文字列 `Ctrl+K` は、キーごとに 1 つの `<span>` を持ち、そのあいだに `+` のセパレーターを置いた `<kbd>` になります。ホストは各キーキャップとセパレーターを個別にスタイルできます。ライブラリで**スタイルシートを一切持たない**唯一のコンポーネントです。`.hk-kbd`、`.hk-kbd-{size}`、`.hk-kbd-sep`、`.hk-kbd-key` はセマンティックなフックで、クローム（枠線、角丸、背景、キーキャップの影）はホストのものです。

- コマンド行の末尾にあるショートカットのヒントはこのコンポーネントです。行そのものはナビゲーションのクロームで、タイポグラフィのコンポーネントではありません。
- キーを表す単一のグリフは `aria-hidden` を付けた [HkIcon](./icon.md) で、このコンポーネントと同じ可視性モデルです。
- キーではなくトークンを名指すタグ状のチップは [Tag](./tag.md) です。

## インポート

```tsx
import { HkKbd } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Kbd, KbdSize
use hikari_components::prelude::*; // rsx!, VNode
```

Rust の形式は通常の関数 `Kbd(KbdProps { … })` で、同じツリーをレンダリングします。`aria-hidden="true"` を持つ `kbd.hk-kbd.hk-kbd-{size}`、キーごとに 1 つの span、最初のキー以外のすべてのキーの前に `span.hk-kbd-sep`、キーごとに `span.hk-kbd-key` です。Vue 形式と同じく空のスタイルシートを出荷するので、キーキャップの見た目にはどちらもホストの CSS が必要です。

どちらの形式もクレートルートとプレリュードに属しているので、例はライブラリ自身の glob インポートでコンパイルでき、追加のインポート行は要りません。

## サイズ

`sm` と `md`（デフォルト）の 2 段です。これらはクラスにすぎません。`HkKbd` にはサイズを結び付けるスタイルシートがないので、`hk-kbd-sm` と `hk-kbd-md` が、ホストが自身のサイズルールを起点にする 2 つのフックです。

```hikari tsx
import { HkKbd } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkKbd keys="Ctrl+K" size="sm" />
    <HkKbd keys="Ctrl+K" />
    <HkKbd keys="Ctrl+Shift+K" size="sm" />
    <HkKbd keys="Ctrl+Shift+K" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;flex-wrap:wrap",
        Kbd { keys: "Ctrl+K".to_string(),
            size: KbdSize::Sm
        }
        Kbd { keys: "Ctrl+K".to_string() }
        Kbd { keys: "Ctrl+Shift+K".to_string(),
            size: KbdSize::Sm
        }
        Kbd { keys: "Ctrl+Shift+K".to_string() }
    }
}
```

## 分割とセパレーター

`keys` は `+` で分割され、各断片は前後の空白が取り除かれるので、`"Ctrl+K"` と `"Ctrl + K"` は同じ（2 つのキーとして）レンダリングされますが、`"Ctrl+Shift+K"` は 3 つになります。空の断片は保持されます。`"A++B"` は `A` と `B` のあいだに空のキーキャップをレンダリングするので、ショートカット文字列に紛れ込んだ二重の `+` は黙って飲み込まれるのではなく見える形になります。セパレーターはコンポーネントが（`+` を `span.hk-kbd-sep` の中に）描くもので、`keys` に打ち込むものではありません。

```hikari tsx
import { HkKbd } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", justifyItems: "start" };

export default () => (
  <div style={column}>
    <HkKbd keys="Ctrl+K" />
    <HkKbd keys="Ctrl + K" />
    <HkKbd keys="Ctrl+Shift+K" />
    <HkKbd keys="Esc" />
    <HkKbd keys="Cmd+Space" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;justify-items:start",
        Kbd { keys: "Ctrl+K".to_string() }
        Kbd { keys: "Ctrl + K".to_string() }
        Kbd { keys: "Ctrl+Shift+K".to_string() }
        Kbd { keys: "Esc".to_string() }
        Kbd { keys: "Cmd+Space".to_string() }
    }
}
```

最初の 2 つのブロックはバイト単位では異なりますが、同じツリーをレンダリングします。前後の空白を取り除くおかげで、設定ファイルや翻訳カタログから来るショートカット文字列をそのまま渡しても安全なのです。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `keys` | `String` | — | ✓ |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |

### Rust

**プロップ** — `Kbd`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `keys` | `String` | `""` | The shortcut, `+`-separated (Vue: `keys`, required). |
| `size` | `KbdSize` | `KbdSize::Md` | — |

<!-- api:end -->

## アクセシビリティ

- `<kbd>` 全体が `aria-hidden="true"` です。ショートカットは、周囲の UI がすでに言っていることを繰り返す**視覚的な**アフォーダンスとして扱われます。アクセシブル名がコマンドであるメニュー行や、テキストがジェスチャーを名指すツールチップがそれです。`HkKbd` に何かを読み上げさせることは期待しないでください。
- 支援技術から隠されているため、必須のキー操作の*唯一の*コピーをこのコンポーネントに置くのは誤りです。キーボードだけの経路が何かを行う唯一の方法なら、キーキャップだけに示すのではなく、テキスト（またはコントロールのアクセシブルな説明）でも述べてください。
- 中にフォーカス可能なものはありません。キーは span で、コンポーネントはハンドラーを取りません。操作可能でなければならない「このキーを押す」アフォーダンスはボタンであり、そのラベルでショートカットに触れることができます。
- 前後の空白の除去はレンダリング上の便宜であり、正規化ではありません。同じジェスチャーの 2 つの綴りが 2 つの画面で違って見えないよう、`keys` は 1 つの正準な順序（`Ctrl+Shift+K` のように修飾キーを先に）に保ってください。

## 関連コンポーネント

- [HkIcon](./icon.md) — 単一のグリフ。同じく `aria-hidden` と相性がよく、同じくデフォルトではスタイルを持ちません。
- [Label](./label.md) — ショートカットが末尾に置かれる行のための共有テキストシェル。
- [Tag](./tag.md) — キー入力ではなくトークン、フィルター、テーマキーワードのためのチップ。
