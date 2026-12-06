---
title: アクションバー
icon: bolt
component:
  layer: layer3
  group: page-scaffold
  order: 430
  vue: HkActionBar
  rust: ActionBar
---

# ActionBar

`HkActionBar` はこのライブラリで最小のコンポーネントで、最も主張の少ないコンポーネントです。インラインの `gap` とデフォルトスロットを載せた**1 つの** `div.hk-action-bar` を描画するだけで、それ以外は何もしません。アクションの行に安定したクラスのフックと共有の間隔を持たせ、ホストごとにフレックスのコンテナを作り直さなくて済むようにするために存在します。中のボタンはホストのもので、その間の余白がこのコンポーネント唯一のプロップです。

Vue コンポーネントは全体で 15 行、Rust のミラーも `rsx!` のノード 1 つです。状態も emit も変種もスタイルシートもありません。それが要点です。このバーはシートを持たず CSS を追加しません。`hk-action-bar` はホストのスタイル向けのクラスのフックで、コンポーネントが示す視覚面の情報は `gap` だけです。

- 行の上に**ホバーで現れる**ボタンのバーは `HoverRevealAction`、カードのヘッダーに住むバーは `SectionCard` の `actions` スロットです。
- スロット、順序、レンダラーを備えたページレベルのアクションのまとまりは `useActionBar` と `ActionBarRenderer` です。コンポーザブルで駆動する体系であり、このコンテナではありません。
- キャンバスの上に浮かぶ 1 つのドックは `DockBar`、状態ランプのフッターは [ConnectionStatus](./connection-status.md) です。

## インポート

```tsx
import { HkActionBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ActionBarProps
use hikari_components::prelude::*; // rsx!, VNode
use hikari_components::theme::ActionBar; // the component fn itself
```

Vue 側はバレルから 2 つの綴りでコンポーネントをエクスポートしているので（`HkActionBar` と旧名の `HActionBar`）、どちらの名前でも型が通ります。扱いにくいのは Rust 側です。`ActionBar` は `theme::` の下にあり、クレートのルートでは**再エクスポートされていません**。そのため `use hikari_components::*` だけではコンポーネントブロックの名前がスコープに入りません。`rsx!` ブロックの中では、呼び出しの前にブロックレベルの `use` を 1 つ置くのが解決策で、このページのすべての例の Rust フェンスに書かれているとおりです。

```rust
use hikari_components::theme::ActionBar;
rsx! { ActionBar { gap: "0.75rem".to_string(), children: rsx! { } } }
```

`ActionBarProps` はプレリュードに**あります**ので、`theme::` の後ろにあるのは関数だけです。この非対称性はコンパイルの失敗というコストを払う前に知っておく価値があります。`use hikari_components::theme::ActionBar;` でコンポーネントは解決し、`ActionBarProps` はプレリュードから来続けます。（この worktree で検証済みです。上のフェンスの形は `docs_fences.py check-rust` でコンパイルでき、`theme::ActionBar { … }` をコンポーネントブロックとして書くとコンパイルできません。`rsx!` のタグは裸の識別子を取るからです。）

## バーとその間隔

`gap` は両側とも `String` で、既定値も同じ `"0.5rem"` です。要素のインラインスタイルに**そのまま**書き込まれ（`gap:{gap}`）、検証も単位の変換もありません。そのため `gap: "1.5rem"`、`gap: "12px"`、`gap: "var(--space-8)"` はすべて機能し（CSS カスタムプロパティは正しい gap の値です）、ブラウザが理解しない値は手書きの style 属性と同じようにブラウザに破棄されます。

このバーは自分で `display` を**設定しません**。コンポーネントのインラインスタイルは `gap` だけで、Vue のツリーにも同梱のミラーにも `hk-action-bar` のルールはありません。そのため要素は誰かがスタイルを当てるまで素のブロックで、ボタンが 2 つ入っていても既定のブロックレイアウトでは縦に積まれ、ホストのルール（またはバーを独自の装飾で包む利用側）があって初めて行になります。「バー」がコンポーネントだけで「行」を意味すると考えないでください。必要なら自分のクラスを追加してください。

```hikari tsx
import { HkActionBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };

export default () => (
  <div style={frame}>
    <HkActionBar>
      <HkButton variant="secondary">Cancel</HkButton>
      <HkButton variant="primary">Save</HkButton>
    </HkActionBar>
  </div>
);
```

```hikari rust
use hikari_components::theme::ActionBar;
rsx! {
    div { style: "width:420px",
        ActionBar {
            gap: "0.75rem".to_string(),
            children: rsx! {
                button { "Cancel" }
                button { "Save" }
            },
        }
    }
}
```

TSX のカードは本物のライブラリのボタンを使います。Rust のカードが素の `<button>` 要素を使うのは、このページがコンテナについてのものだからで、ミラーの例のマークアップもコンテナのレベルにとどまります。大事なのは共有される部分です。どちらのカードも `gap:0.75rem` をインラインに持つ 1 つの `.hk-action-bar` で、その中に子が 2 つあります。

## ただ 1 つのプロップと、その通過の規則

`gap` は両側とも宣言している唯一のプロップです。Rust では `children: Element` の既定値がないため、これを省略すると空のバーではなくパニックになります。そのメッセージは `children` と繋がる形で出力され、` rather than rendering an empty bar. On the Vue side the default slot is optional and an empty slot renders an empty ` という断片と対になるものです。そこまでが ` is required but was not provided ` に相当します。` ` だけの間隔もその一部です。Vue 側では任意スロットのため、`gap` の付いた空の `.hk-action-bar` が高さ 0 の行として描画されるだけで無害です。

他の何も宣言していないので、**それ以外のすべての属性が通過します**。`class`、`id`、`role`、`aria-label`、`data-*`、イベントリスナーはどれも加工されずにルートの div に届きます。これがこのコンポーネントの意図された逃げ道です。バーは意図的にスタイルシートを出荷しないので、テーマ付けと命名はホストの仕事であり、通過が唯一のチャネルです。

```hikari tsx
import { HkActionBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "420px" };

export default () => (
  <div style={frame}>
    <HkActionBar gap="0.25rem" aria-label="Dialog actions">
      <HkButton variant="ghost" size="sm">Later</HkButton>
      <HkButton variant="primary" size="sm">Confirm</HkButton>
    </HkActionBar>
    <HkActionBar gap="1.5rem">
      <HkButton variant="secondary">Discard</HkButton>
      <HkButton variant="secondary">Duplicate</HkButton>
      <HkButton variant="primary">Publish</HkButton>
    </HkActionBar>
  </div>
);
```

```hikari rust
use hikari_components::theme::ActionBar;
rsx! {
    div { style: "display:grid;gap:12px;width:420px",
        ActionBar {
            gap: "0.25rem".to_string(),
            children: rsx! {
                button { "Later" }
                button { "Confirm" }
            },
        }
        ActionBar {
            gap: "1.5rem".to_string(),
            children: rsx! {
                button { "Discard" }
                button { "Duplicate" }
                button { "Publish" }
            },
        }
    }
}
```

**[D]** 1 枚目のカードの `aria-label` は Vue 専用です。Vue は宣言していない `aria-label` を通常のフォールスルーでルートに書き込むので、バーに名前を付けられます。しかし `role` は型の意味では未宣言ではありません。`vue-tsc` は `<HkActionBar role="group">` を `TS2322 ... Property 'role' does not exist on type ... HkActionBar` で拒否します。JSX のコンポーネント型が受け入れるのは宣言済みのプロップだけだからです。実行時には属性は DOM に届きますが、型チェックが TSX で書くことを許しません。そのため名前付きのグループは、両側ともコンポーネントの外（ラッパーの `div`）で `role` を適用する必要があります。ミラーが宣言するのは `gap` / `children` だけで、`class` も `style` も属性の束もありません。そのため Rust のホストはコンポーネントを通じてバーに名前もクラスも付けられません。Rust のページでグループのランドマークが必要なら、`role` と `aria-label` を持つ `div` でバーを包んでください。内側のバーは変わりません。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `gap` | `String` | `"0.5rem"` | — |

### Rust

**プロップ** — `ActionBar`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `gap` | `String` | `"0.5rem".to_string()` | Row gutter between the slotted actions (Vue default `"0.5rem"`). |
| `children` | `Element` | `(empty)` | The actions themselves (Vue: the default slot). |

<!-- api:end -->

## アクセシビリティ

- バーは素の `<div>` です。role もランドマークもタブの停止点も、独自の名前もありません。フォーカスの順序は中のボタンの順序そのままなので、4 つのアクションのバーは 4 つの停止点で、それ以外は何もありません。
- 名前を付けるのはホストの動きです。`role` は TSX のコンポーネントに設定できません（「ただ 1 つのプロップと、その通過の規則」を参照）。バーを `div role="group" aria-label="Dialog actions"` で包むか、`aria-label` だけを渡してバーに名前はあるがグループではない状態を受け入れてください。Rust 側では通過がないので、ラッパーが唯一の道です。
- コンポーネントの中に視覚的に隠されたもの、装飾、読み上げられるものはありません。アイコンもテキストもライブリージョンもありません。フォーカスがバーに入ったときにスクリーンリーダーが言うことは、すべて子が言っていることです。
- キーボードでの操作は完全に子のものです。バーはフォーカスを閉じ込めず、矢印キーのナビゲーションも追加せず、ロービング tabindex も管理しません。タブの停止点を 1 つにし矢印キーで移動するツールバーは、その挙動を自分で持ち込む必要があります。
- `gap` のインラインスタイルは表示のためだけのもので、支援技術にとっての意味は持ちません。

## 関連コンポーネント

- [ConnectionStatus](./connection-status.md) — この層にあるもう 1 つの `theme::` のコンテナで、アクションの行ではなくステータスピルを構成するフッターの帯です。
