---
title: 矢印
icon: arrow-right
component:
  layer: layer1
  group: typography
  order: 80
  rust: Arrow
---

# Arrow

`Arrow` は Rust 専用の方向インジケーターです。1 つのグリフ（lucide のシェブロンのマーク）を、方向クラスで回転させる span の中に置くので、折りたたみのキャレット、展開のキャレット、「進む」のマークは、4 つの `transform` 値を持つ同じコンポーネントになります。状態もイベントも持ちません。グリフであって、開閉の仕組みではありません。

このページは**Rust クレートのネイティブコンポーネント（ミラー以前のオリジナル）**を扱います。`Arrow` はコンポーネントページができる前に Rust クレートで生まれ、今日でも生きたコンポーネントの中に組み込まれています。生きている `Menu` はサブメニュータイトルのキャレットとしてこれを描き、`TreeNodeArrow` — ツリーノードの開閉キャレット — はその上の薄い殻です。デザインシステムに Vue の双子はありません。`packages/vue/src` は `HkArrow` を出荷しておらず、Vue のバレルからエクスポートされることもないので、他のページが説明している共有スタイルシートのミラーにもここには対応物がありません。このコンポーネントが文書化されているのは、そうした呼び出し側と Rust ホストが使い続けられるようにするためです。その形は凍結されたものとして扱い、新しい面で新しいインジケーターの家のパターンとは見なさないでください。

- 最も近い置き換えは、ホスト自身が回転させるアイコンのグリフです。`Icon` を通した `MdiIcon::ArrowRight`（または `MdiIcon::ChevronRight`）に、回転を `style` で担うラッパーを組み合わせます。
- グリフはどの方向でも 1 つのシェブロンです。`Direction` は描かれるマークを決して変えず、ラッパーに適用される回転だけを変えます。`Right` は `0deg`、`Down` は `90deg`、`Up` は `-90deg`、`Left` は `180deg` です。したがってここではシェブロンと矢印は 2 つの見た目ではありません。
- ツリーのノードの子を切り替えるシェブロンは、そのツリーの仕事であり、この原子の仕事ではありません。原子は展開の状態もクリックハンドラーも持ちません。

## インポート

```rust
use hikari_components::*;          // Arrow, ArrowDirection
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

`Arrow` は通常の関数 `Arrow(ArrowProps { … })` です。`rsx!` の中では要素形式 `Arrow { … }` になり、どのプロップも省略できます。子は持ちません。子として渡されたものはレンダリングされません。

## 方向

`direction` は `Right`（デフォルト）、`Down`、`Up`、`Left` のいずれかで、ラッパーの span 上の回転クラスが担います。基本のマークが右を向いているので、`Right` が回転なしの場合で、残りの 3 つは同じグリフを 4 分の 1、マイナスの 4 分の 1、半分だけ回したものです。

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:8px",
        span { "Collapsed" }
        Arrow { direction: ArrowDirection::Right, size: 16 }
        span { "Expanded" }
        Arrow { direction: ArrowDirection::Down, size: 16 }
        Arrow { direction: ArrowDirection::Up, size: 16 }
        Arrow { direction: ArrowDirection::Left, size: 16 }
    }
}
```

## サイズ

`size` は `u32` で、デフォルトは `16` です。`14`、`16`、`20` だけが専用のサイズクラスを持ちますが、**他のどの数値でもグリフの大きさは変わります**（アイコンはその画素数で描かれます）が、ラッパーの span には幅や高さのクラスが付かないので、占めるボックスがマークと一致しなくなります。任意の数値ではなく 3 つの段のいずれかを渡し、そうできない場合はレイアウトを確認してください。

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:12px",
        Arrow { direction: ArrowDirection::Right, size: 14 }
        Arrow { direction: ArrowDirection::Right, size: 16 }
        Arrow { direction: ArrowDirection::Right, size: 20 }
    }
}
```

## 装飾と逃げ道

マークは装飾で、スタイルシートにはまさにそのためのユーティリティがあります。`hk-hidden` は `display: none` を設定し、ホストがブロックをアンマウントせずに矢印を落とす方法です。`class` はコンポーネント自身の方向とサイズのクラスの後に追加されるので、同じ詳細度のホストのルールが回転を上書きできます。

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:12px",
        Arrow { direction: ArrowDirection::Right, size: 16 }
        Arrow { direction: ArrowDirection::Right, size: 16, class: "hk-hidden".to_string() }
    }
}
```

<!-- api:start -->
## API

### Rust

**プロップ** — `Arrow`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `direction` | `ArrowDirection` | `ArrowDirection::Right` | — |
| `size` | `u32` | `16` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## アクセシビリティ

- マークは装飾です。グリフは span の中のアイコンで、コンポーネントは `aria-hidden` も `role` もラベルも設定しません。矢印が読者に何が起きるかを伝える唯一のもの（開閉のキャレット、「次へ」の合図）であるときは、傍らのテキストに意味を入れるか、矢印を隠してコントロールにラベルを付けてください。
- span はインタラクティブではなく、フォーカスもできません。タブ順に停止点を加えず、クリックの対象にもなりません。何かを切り替えるコントロールはホストのボタンで、矢印はその装飾です。
- 回転は CSS の `transform` です。スタイルシートはそのトランジションを出荷しておらず（かつて存在したものは意図的にコメントアウトされています。マークの周りのグロー効果がそれをアニメーションさせないようにするためです）、方向の変更は即座に行われるので、`prefers-reduced-motion` で配慮すべきものはありません。
- サイズはグリフにそのまま渡されるので、`14` を大きく下回る `size` はマークを快適な対象より小さく縮めます。矢印が支持要素なら、3 つの名前付きの段のいずれかに保ってください。

## 関連コンポーネント

- [HkQuote](./quote.md) — 引用文のブロック。そのアクセントバーが、システムのもう 1 つのインラインの方向の印です。
- [HkKbd](./kbd.md) — キーキャップの原子。矢印と組み合わせるショートカットに使います。
