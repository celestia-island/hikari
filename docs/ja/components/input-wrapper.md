---
title: InputWrapper インプットラッパー
icon: text-wrap
component:
  layer: layer1
  group: text-inputs
  order: 150
  rust: InputWrapper
---

# InputWrapper

`InputWrapper` は旧式の移行用サーフェスです。呼び出し側自身の input 要素を、アイコンのアフォーダンスからなる左と右のクラスターの間に配置する、枠付きのフィールドシェルです。値もラベルも検証状態も所有せず、ボックスと 2 つの側面クラスター、そして bus の状態に追従するハイライトを描くだけです。これらは既存ページのために残された旧式の移行用サーフェスです。新しいコードでは [Input](./input.md) を優先してください。そのボックス、キャプション、ヒント、エラー行、アフィックススロットが、現在のシートで同じ領域をカバーします。

- すでにこの方法でフィールドを組み立てているページを移行する間は、これを使ってください。ラッパーは任意の `input` 要素と、アイコンボタンや素のグリフの任意の組み合わせを左右どちらかに受け取ります。
- 今日なら作るであろうフィールドには [Input](./input.md) を、数値フィールドには同じ末尾のステップ列を備える [NumberInput](./number-input.md) を使ってください。
- ハイライトは状態機械ではなくプリセットの束です。`glow`、`glow_blur`、`glow_intensity`、`glow_color` は描画時に固定されます。

## インポート

```rust
use hikari_components::*;          // InputWrapper, InputWrapperItem, InputWrapperSize, GlowBlur, GlowColor, GlowIntensity
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, Icon, MdiIcon
```

Rust の形は通常の関数 `InputWrapper(InputWrapperProps { … })` です。`rsx!` の中ではどのプロップも省略でき、省略したプロップはデフォルト値を取ります。以下の例では、このページで示したインポートを省略しています。

## サイズと状態

`size` はボックスの段階を決め（`InputWrapperSize::Small`、`Medium`（デフォルト）、`Large`）、それに伴ってグリフボタンのボックスも決めます。24、32、40 ピクセルです。`disabled` はラッパーの無効マーカーを加え、暗くし、内側のすべてのグリフボタンを無効にします。

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:12px;max-width:28rem",
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Small", style: "border:none;background:transparent;outline:none;width:100%" } }),
            size: InputWrapperSize::Small,
        }
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Medium", style: "border:none;background:transparent;outline:none;width:100%" } }),
        }
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Large", style: "border:none;background:transparent;outline:none;width:100%" } }),
            size: InputWrapperSize::Large,
        }
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Account)],
            input: Some(rsx! { input { placeholder: "Disabled", disabled: true, style: "border:none;background:transparent;outline:none;width:100%" } }),
            disabled: true,
        }
    }
}
```

## 側面のクラスター

`left` と `right` は `InputWrapperItem` のリストです。各要素は次のいずれかです。

- `InputWrapperItem::icon(icon)` — 素のグリフ表示で、常にデフォルトのハイライトを持つ無効なアイコンボタンとして描画されます。
- `InputWrapperItem::button(icon, on_click)` — 生きたアイコンボタンです。`button_with_color` はインクを加え、`button_disabled` は死んだ状態で描画します。
- `InputWrapperItem::custom(element)` — テキストのプレフィックスやバッジなど、自分自身の任意のノードです。

要素は順序を保ち、クラスターは中身があるときだけ描画されます。

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:12px;max-width:28rem",
        InputWrapper {
            left: vec![InputWrapperItem::icon(MdiIcon::Magnify)],
            right: vec![
                InputWrapperItem::button(MdiIcon::Close, EventHandler::new(|_event: MouseEvent| {})),
                InputWrapperItem::custom(rsx! { span { class: "host-badge", "3" } }),
            ],
            input: Some(rsx! { input { placeholder: "With affordances", style: "border:none;background:transparent;outline:none;width:100%" } }),
        }
        InputWrapper {
            left: vec![InputWrapperItem::custom(rsx! { span { class: "host-prefix", "$" } })],
            right: vec![
                InputWrapperItem::button_with_color(MdiIcon::Check, EventHandler::new(|_event: MouseEvent| {}), "var(--hi-color-success-fg)".to_string()),
                InputWrapperItem::button_disabled(MdiIcon::ArrowRight),
            ],
            input: Some(rsx! { input { placeholder: "Amount", style: "border:none;background:transparent;outline:none;width:100%" } }),
        }
    }
}
```

## ハイライト

デフォルトではボックスはホストのデフォルトのハイライトをまとっています（`glow: true`）。`glow: false` にするとそれが外れ、枠だけのボックスが残ります。それ以外の場合は `glow_blur`、`glow_intensity`、`glow_color` がプリセットを選びます。`class` と `style` は固定のクラスファミリーのあとに、ボックス自体に載ります。

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:12px;max-width:28rem",
        InputWrapper {
            input: Some(rsx! { input { placeholder: "No highlight", style: "border:none;background:transparent;outline:none;width:100%" } }),
            glow: false,
        }
        InputWrapper {
            input: Some(rsx! { input { placeholder: "Primary, heavy", style: "border:none;background:transparent;outline:none;width:100%" } }),
            glow_blur: GlowBlur::Heavy,
            glow_color: GlowColor::Primary,
            glow_intensity: GlowIntensity::Bright,
        }
        InputWrapper {
            input: Some(rsx! { input { placeholder: "Ghost, light", style: "border:none;background:transparent;outline:none;width:100%" } }),
            glow_blur: GlowBlur::Light,
            glow_color: GlowColor::Ghost,
            glow_intensity: GlowIntensity::Soft,
            style: "max-width:24rem".to_string(),
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**プロップ** — `InputWrapper`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `left` | `Vec<InputWrapperItem>` | `[]` | — |
| `right` | `Vec<InputWrapperItem>` | `[]` | — |
| `input` | `Option<Element>` | `None` | — |
| `size` | `InputWrapperSize` | `InputWrapperSize::Medium` | — |
| `disabled` | `bool` | `false` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `glow` | `bool` | `true` | — |
| `glow_blur` | `GlowBlur` | `GlowBlur::Medium` | — |
| `glow_intensity` | `GlowIntensity` | `GlowIntensity::Soft` | — |
| `glow_color` | `GlowColor` | `GlowColor::Ghost` | — |

<!-- api:end -->

## 補足

- ラッパーはシェルであり、フィールドではありません。値を持たず、変更も発行せず、何も検証しません。フィールドが示す状態は、`input` として渡した要素の中に置かなければなりません。
- すべての要素はアイコンボタンとして描画されます。`icon` の要素も含み、こちらは表示専用のグリフとして読めるように常に無効です。
- `disabled` は伝播します。ラッパー自身に印を付け、描画するグリフボタンのそれぞれを無効にします。あなたが渡した `input` 要素を無効にするかはあなたの判断です。
- `custom` の要素はそのまま挿入され、ラッパーのボタンのセマンティクスにもサイズ設定にも関与しません。
- 例は独自のスタイルなしの `<input>` を渡しています。ラッパーはあなたが渡した要素のスタイルを整えません。

## アクセシビリティ

- ラッパーは独自のセマンティクスを加えません。フィールドのアクセシブル名は、渡す要素かラッパーの外のキャプションから来なければなりません。
- アイコンボタンには名前が必要です。この面はグリフボタンを `aria-label` なしで描画するので、スクリーンリーダーに頼るホストは、アクションを明示的なラベル付きの `custom` 要素で包むか、[Input](./input.md) のアフィックススロットに移ってください。
- `icon` の要素は無効なボタンです。ボタンのロールを持つ装飾なので、意味を持たせないでください。本当に非インタラクティブなグリフには `custom` 要素を優先してください。
- ラッパーの `disabled` はボックスを暗くしますが、グリフボタンにしか届きません。渡した `input` は、あなたが無効にしないかぎり自分の有効状態を保ちます。

## 関連コンポーネント

- [Input](./input.md) — 現在のテキストフィールドで、ボックス、キャプション、ヒント、エラー行、アフィックススロットを備えます。
- [NumberInput](./number-input.md) — 末尾のステップ列を持つ数値フィールドです。
- [SearchInput](./search-input.md) — クロームなしの検索フィールドです。
