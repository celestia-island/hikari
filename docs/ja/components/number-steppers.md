---
title: NumberSteppers 数値ステッパー
icon: chevrons-up-down
component:
  layer: layer1
  group: text-inputs
  order: 140
  rust: NumberSteppers
---

# NumberSteppers

`NumberSteppers` は、hikari の数値フィールドが末尾の端に描画する共通の 2 ボタンのステップ列です。上向きと下向きのシェブロンが 1 つのスタックに収まり、フィールドと同じサイズになります。状態を持たず、値はホストが所有し、出力はステップの意図だけです。

- 数値フィールドを自作していて、クレート自身の数値フィールドと同じアフォーダンスが欲しいときに自分でマウントしてください。
- 両方のボタンは Tab 順から外れています（`tabindex="-1"`）。キーボードのユーザーはフィールドのネイティブな矢印キーでステップし、この列はポインター向けのアフォーダンスです。
- このコンポーネントの Vue ソースはパッケージのバレルからエクスポートされずに出荷されているため、このページは Rust の形だけを扱います。

## インポート

```rust
use hikari_components::*;          // NumberSteppers, NumberInputSize, NumberStepperDirection
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust の形は通常の関数 `NumberSteppers(NumberSteppersProps { … })` です。`rsx!` の中ではどのプロップも省略でき、省略したプロップはデフォルト値を取ります。

## サイズ

`size` はスタックのルートに修飾子として乗り、数値フィールド自身の段階と一致します。`NumberInputSize::Small`、`Medium`（デフォルト）、`Large` です。シェブロンは常に 14px で描画され、ボタンのボックスはシートのサイズごとの規則が決めます。

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { size: NumberInputSize::Small }
            span { "Small" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { size: NumberInputSize::Medium }
            span { "Medium" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { size: NumberInputSize::Large }
            span { "Large" }
        }
    }
}
```

## 範囲

`can_up` と `can_down`（どちらもデフォルトは `true`）は、その方向にまだ余地があるかを示します。範囲外になった方向はボタンが無効として描画され、押しても何も発行しません。列の `disabled` は両方をグレーにします。各方向は自分の範囲だけを読みます。

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { can_up: false }
            span { "At the maximum" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { can_down: false }
            span { "At the minimum" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { disabled: true }
            span { "Disabled" }
        }
    }
}
```

## ステップと押しっぱなしの周期

`on_step` は `NumberStepperDirection`（`Up` か `Down`）を伴って、クリックごとに 1 度発火します。押しっぱなしが 300 ms の待機を越えると、列は 50 ms ごとに繰り返します。繰り返しの段階に達した押しっぱなしは離したときのクリックを飲み込むので、押しっぱなしの実行は刻んだのと同じ回数のステップを届け、余分な 1 回は生じません。押しっぱなしは、その方向の範囲が途中で死んだ瞬間にも終わります。押しっぱなしを準備するのは主ボタンだけで、ボタンから離れるとキャンセルされます。

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers { on_step: Some(EventHandler::new(|_direction: NumberStepperDirection| {})) }
            span { "Emits up / down" }
        }
        div { style: "display:flex;flex-direction:column;gap:4px;align-items:center;font-size:12px",
            NumberSteppers {
                size: NumberInputSize::Large,
                on_step: Some(EventHandler::new(|_direction: NumberStepperDirection| {})),
            }
            span { "Large, emits up / down" }
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**プロップ** — `NumberSteppers`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `can_up` | `bool` | `true` | Vue: `canUp`, default `true`. |
| `can_down` | `bool` | `true` | Vue: `canDown`, default `true`. |
| `disabled` | `bool` | `false` | — |
| `size` | `NumberInputSize` | `NumberInputSize::Medium` | Size step (`hk-number-input-steppers-{size}`), Vue default `md`. |
| `on_step` | `Option<EventHandler<NumberStepperDirection>>` | `None` | Vue: the `step` emit — once per click, once per repeat tick. |
| `class` | `String` | `""` | Vue attribute fallthrough, appended after the fixed class family. |

<!-- api:end -->

## 補足

- 列は制御されます。値を持たず、値のクランプもしません。ホストが値を数え、その方向にまだ余地があるかを決め（`can_up` / `can_down` がそれです）、再レンダリングします。
- 2 つのボタンは Rust のミラーで自分に名前を付けます（`aria-label="Increase"` / `"Decrease"`）。グリフは `aria-hidden` のままです。これは Vue の形に対する文書化された改善で、Vue の 2 つのボタンはラベルがなく（lucide の svg は `aria-hidden`）、スクリーンリーダーはそこで名前のないボタンを 2 つ読み上げます。
- 1 度に 1 つの押しっぱなしだけが生きています。ポインターは 1 つのボタンを握るだけだからです。ステップの繰り返しフラグは両方向で共有され、Vue の形のインスタンスごとのフラグと同じです。
- タイマー操作のないホストには周期が単純に存在しません。クリックは 1 度ステップするので、アフォーダンスはぶら下がるのではなくクリック限定に劣化します。
- このコンポーネントの Vue ソースはパッケージのバレルからエクスポートされずに出荷されているため、このページには Vue のタブはありません。

## アクセシビリティ

- ボタンは明示的なアクセシブル名を持つ `<button type="button">` なので、スクリーンリーダーは名前のないボタン 2 つではなく、目的を読み上げます。
- 両方のボタンは `tabindex="-1"` を持ちます。キーボードの経路はフィールド自身の Up/Down 矢印で、どのホストもこれを本物の数値のセマンティクスとして保っています。
- 範囲の端にある方向はネイティブの `disabled` 属性として描画されるので、支援技術は押下が黙って捨てられるのではなく行き止まりを読み取ります。

## 関連コンポーネント

- [NumberInput](./number-input.md) — ステップ列がすでにマウントされた、枠付きの数値フィールドです。
- [Input](./input.md) — 汎用のテキストフィールドと数値モードです。
- [PasswordSurface](./password-surface.md) — 末尾のアフォーダンスを持つもう 1 つのフィールド面です。
