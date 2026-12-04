---
title: LoadingVeil ローディングベール
icon: loader-pinwheel
component:
  layer: layer1
  group: feedback
  order: 50
  vue: HkLoadingVeil
  rust: LoadingVeil
---

# LoadingVeil

`HkLoadingVeil` はブロッキングの待機表示です。ビューポート全体を覆う、暗くぼかした背景の中央にスピナーと 1 行のテキストを置き、処理が終わるまであらゆるポインター操作を吸収します。

- リストやカード、フォームフィールドの内側のスピナーは [HkSpinner](./spinner.md) です。面の残りは使えるままなので、部分的な再読み込みにはそれが正しい振る舞いです。
- 回答やキャンセルボタン、フォーカストラップを必要とする待機はダイアログです。ベールはそのどれも持ちません。
- 測れる割合のある処理は、条件のないスピナーよりも [HkProgressBar](./progress-bar.md) や [HkProgressRing](./progress-ring.md) で示すほうがよく伝わります。

## インポート

```tsx
import { HkLoadingVeil } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // LoadingVeil
use hikari_components::prelude::*; // rsx!, VNode
```

## 描画とブロック

`active` だけで全体が決まります。これが `true` の間、ベールはトースト帯を含むすべての上に描画され、ポインターイベントをすべて吸収します。二度押しもスクロールもできず、下にあるものとは一切操作できません。`false` になるとベールはツリーから外れます。ユーザーが体験する 1 回の操作の間だけアクティブにしてください。リクエストより長く生き残るベールは、ページを閉じた窓に変えてしまいます。

```hikari tsx
import { HkLoadingVeil } from "@celestia-island/hikari";

export default () => <HkLoadingVeil active label="Opening the workspace" />;
```

```hikari rust
rsx! {
    LoadingVeil { active: true, label: "Opening the workspace".to_string() }
}
```

## ラベル

`label` はスピナーの下に置く 1 行で、ローカライズは呼び出し側で済ませておきます。「サインイン中」「エクスポートを準備中」のように操作を名指しすることが、意図のある待機と固まって見える待機を分けます。ラベルのないベールもアクセシブル名（「loading」）は持つので読み上げられますが、画面上で何が起きているかを説明するものは何もありません。

```hikari tsx
import { HkLoadingVeil } from "@celestia-island/hikari";

export default () => <HkLoadingVeil active label="Signing in" />;
```

```hikari rust
rsx! {
    LoadingVeil { active: true, label: "Signing in".to_string() }
}
```

## アクセシビリティ

- ルートは `aria-live="polite"` を持つ `status` ライブリージョンなので、ベールが現れたときにラベルが読み上げられます。スピナー自体は `aria-hidden` です。
- ベールはモーダルではありません。フォーカスをトラップせず、スクロールもロックせず、Escape でも閉じません。待機中に到達できてはいけないものは、呼び出し側が無効化するか取り除いてください。ベールが防ぐのはポインターだけです。
- ラベルは短く具体的にしてください。スクリーンリーダーの利用者が待機について聞くのは、このラベルだけです。
- 処理の終わりはどこか別の場所で知らせてください。ベールを外すことは目の見える利用者への合図ですが、支援技術の利用者がこのコンポーネントから受け取る合図は、ラベルがツリーから外れることだけです。

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `active` | `Boolean` | `false` | — |
| `label` | `String` | `""` | — |

### Rust

**プロップ** — `LoadingVeil`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `active` | `bool` | `false` | Paint + block while true. |
| `label` | `String` | `""` | One-line label under the spinner (already localized by the caller). |

<!-- api:end -->

## 関連コンポーネント

- [HkSpinner](./spinner.md) — 領域向けの非ブロッキングのビジー表示です。
- [HkProgressBar](./progress-bar.md) — どこまで進んだかを言える待機です。
- [HkSkeleton](./skeleton.md) — データより先にレイアウトがわかっているときのプレースホルダーの形です。
- [HkEmptyState](./empty-state.md) — 読み込みが空で完了したときに面が示すものです。
- [HkModal](./modal.md) — 本当にフォーカスと Escape を扱うダイアログです。
