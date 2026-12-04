---
title: Slider スライダー
icon: sliders-horizontal
component:
  layer: layer1
  group: choice-controls
  order: 40
  vue: HkSlider
  rust: Slider
---

# Slider

`HkSlider` は設定やフォームのための範囲コントロールです。レール、常に表示されるつまみ、つまみまでの塗り、任意の目盛りのドットを持ち、値は `min` を基準にした `step` の格子に吸着します。レールをクリックするとつまみがそこへ跳び、ドラッグすると連続的に動きます。矢印キーは 1 段階、Page Up / Page Down は 4 段階、Home / End は端へ跳びます。制御専用で、`modelValue` を渡して `update:modelValue` を配線してください。

- 数値を入力するかボタンで刻むには [HkNumberInput](./number-input.md) を使ってください。
- 独自のキャプション行と検証メッセージを持つ数値には、このコントロールを [HkFormField](./form-field.md) で包んでください。
- 2 状態の設定には [HkSwitch](./switch.md) を使ってください。

## インポート

```tsx
import { HkSlider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Slider, SliderSize, Callback
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 形式は通常の関数 `Slider(SliderProps { … })` です。命名の違いが 2 つあります。Vue は値を `modelValue`（必須プロップ）と呼び、ミラーは `value: f64` と呼んで `0.0` をデフォルトにするのでプロップ構造体は `Default` で構築できます。そしてライブな emit `update:modelValue` は `on_input` になり、Vue とまったく同じくドラッグ中に連続して発火します。

## 値、範囲、ステップ

`min` と `max` が範囲を定め（デフォルトは 0 と 100）、`step` が吸着の格子です。発火される値は常に `min + n * step` です。正でない `step` は `1` にフォールバックします。渡された値も返される値も `[min, max]` にクランプされ吸着するので、格子から外れた `modelValue` は渡された位置ではなく最も近い目盛りに描かれます。Vue の例はライブです。つまみをドラッグすると読み取り値が従います。

```hikari tsx
import { HkSlider } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "320px" };
const volume = ref(60);
const opacity = ref(0.5);

export default () => (
  <div style={column}>
    <HkSlider
      modelValue={volume.value}
      onUpdate:modelValue={(value) => (volume.value = value)}
      min={0}
      max={100}
      step={5}
      ariaLabel="Volume"
    />
    <HkSlider
      modelValue={opacity.value}
      onUpdate:modelValue={(value) => (opacity.value = value)}
      min={0}
      max={1}
      step={0.1}
      ariaLabel="Opacity"
    />
    <span>{Math.round(volume.value)} % · opacity {opacity.value.toFixed(1)}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:20px;max-width:320px",
        Slider {
            value: 60.0,
            min: 0.0,
            max: 100.0,
            step: 5.0,
            aria_label: Some("Volume".to_string()),
        }
        Slider {
            value: 0.5,
            min: 0.0,
            max: 1.0,
            step: 0.1,
            aria_label: Some("Opacity".to_string()),
        }
    }
}
```

## 目盛り、サイズ、値のテキスト

`showTicks` は目盛りごとに 1 つのドットを描き、すでに越えた目盛りは有効として印を付けます。ドットが描かれるのは目盛りの数が読める範囲のときだけです。目盛りが 2 つ未満、または 32 を超えるときはレールが裸で描画されるので、ステップ 1 の 0〜100 の範囲はすっきりしたままです。`size` は `sm` または `md`（デフォルト）で、`lg` の段階はありません。`formatValue` は値の読み上げ形（`aria-valuetext`）を供給します。パーセントや単位が裸の数値の代わりに読み上げられるのはこれを通じてです。

Rust のミラーは同じフォーマッターを `format_value`、すなわち `Callback<f64, String>` として受け取ります。`Callback::new` が数値からその読み上げテキストへの 1 つの関数を包みます。

```hikari tsx
import { HkSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "320px" };
const percent = (value: number) => `${Math.round(value)}%`;

export default () => (
  <div style={column}>
    <HkSlider modelValue={30} step={10} showTicks ariaLabel="Small rail with ticks" size="sm" formatValue={percent} />
    <HkSlider modelValue={30} step={10} showTicks ariaLabel="Medium rail with ticks" formatValue={percent} />
    <HkSlider modelValue={30} ariaLabel="Too many stops, so no ticks" showTicks formatValue={percent} />
  </div>
);
```

```hikari rust
fn percent_text(value: f64) -> String {
    format!("{}%", value.round())
}

rsx! {
    div { style: "display:grid;gap:20px;max-width:320px",
        Slider {
            value: 30.0,
            step: 10.0,
            show_ticks: true,
            size: SliderSize::Sm,
            aria_label: Some("Small rail with ticks".to_string()),
            format_value: Some(Callback::new(percent_text)),
        }
        Slider {
            value: 30.0,
            step: 10.0,
            show_ticks: true,
            aria_label: Some("Medium rail with ticks".to_string()),
            format_value: Some(Callback::new(percent_text)),
        }
        Slider {
            value: 30.0,
            aria_label: Some("Too many stops, so no ticks".to_string()),
            show_ticks: true,
            format_value: Some(Callback::new(percent_text)),
        }
    }
}
```

## 縦向き、無効化、ドラッグの追跡

`vertical` はレールを立てます。値は下から上へ昇り、つまみと目盛りは `left` ではなく `top` に乗り、塗りの広がりは `height` になり、ルートは `aria-orientation="vertical"` を公開します。高さはホストが決めます。コントロールに固有の高さはないので、例はステージを与えています。`disabled` はレールを暗くし、Tab 順から外し、ポインタとキーボードの両方を沈黙させます。

Rust のミラーはドラッグをルート要素自身のマウスイベントで追跡します。トラックから外れるドラッグはポインタが戻るまで発火を止め、外での離しはボタンの状態から回復されるので、後のホバーが値を書き込むことはありません。Vue は代わりに移動と離しのリスナーを window に付けるので、そちらでは要素を越えてもドラッグが追跡され続けます。

```hikari tsx
import { HkSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "flex-end" };
const stage: CSSProperties = {
  height: "160px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  width: "80px",
  border: "1px dashed #a1a1aa",
  borderRadius: "8px",
};

export default () => (
  <div style={row}>
    <div style={stage}>
      <HkSlider modelValue={40} vertical ariaLabel="Vertical level" showTicks step={25} />
    </div>
    <HkSlider modelValue={70} disabled ariaLabel="Locked by the plan" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-end",
        div { style: "height:160px;display:flex;align-items:center;justify-content:center;width:80px;border:1px dashed #a1a1aa;border-radius:8px",
            Slider {
                value: 40.0,
                vertical: true,
                show_ticks: true,
                step: 25.0,
                aria_label: Some("Vertical level".to_string()),
            }
        }
        Slider {
            value: 70.0,
            disabled: true,
            aria_label: Some("Locked by the plan".to_string()),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**プロップ**

| 名前 | 型 | デフォルト | 必須 |
| --- | --- | --- | --- |
| `modelValue` | `Number` | — | ✓ |
| `min` | `Number` | `0` | — |
| `max` | `Number` | `100` | — |
| `step` | `Number` | `1` | — |
| `disabled` | `Boolean` | `false` | — |
| `showTicks` | `Boolean` | `false` | — |
| `size` | <code>String as () =&gt; "sm" &#124; "md"</code> | `"md"` | — |
| `vertical` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `formatValue` | `Function as PropType<(value: number) => string>` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `number` |

### Rust

**プロップ** — `Slider`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | Controlled value (Vue: `modelValue`, required there; `0.0` here because Rust props need a `Default`). |
| `min` | `f64` | `0.0` | — |
| `max` | `f64` | `100.0` | — |
| `step` | `f64` | `1.0` | Snap step; non-positive values fall back to `1` (Vue's `safeStep`). |
| `disabled` | `bool` | `false` | — |
| `show_ticks` | `bool` | `false` | Render one tick dot per stop (Vue: `showTicks`). |
| `size` | `SliderSize` | `SliderSize::Md` | — |
| `vertical` | `bool` | `false` | Stand the rail upright (Vue: `vertical`, default `false`): values climb bottom→top, the thumb and ticks ride `top`, the fill's extent is `height`, the root announces `aria-orientation="vertical"` and the pointer maps off the track's bottom edge. |
| `aria_label` | `Option<String>` | `None` | `aria-label` (Vue: `ariaLabel`); omitted when `None`. |
| `format_value` | `Option<Callback<f64, String>>` | `None` | `aria-valuetext` formatter (Vue: `formatValue`). |
| `on_input` | `Option<EventHandler<f64>>` | `None` | Emitted with the snapped value while interacting (Vue: `update:modelValue`, emitted continuously like Vue's drag/keyboard path). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`. |
| `style` | `String` | `""` | — |

<!-- api:end -->

## アクセシビリティ

- ルートは `aria-valuemin`、`aria-valuemax`、`aria-valuenow`、`aria-valuetext` を持つ `<div role="slider">` なので、現在の値はフォーカス時と変更ごとに読み上げられます。
- `aria-valuetext` は `formatValue` がなければ数値自身の描画です。生の数値がユーザーの聞くものと違うとき（パーセント、単位、単語）は常に渡してください。
- `ariaLabel` を渡してください。コントロールは自前の表示キャプションを持たないので、そうしなければロールと値だけで読み上げられてしまいます。
- ルートはフォーカス可能で（`tabindex="0"`、無効時は `-1`）、矢印、Page Up / Page Down、Home / End がすべて動かします。`aria-orientation="vertical"` は縦モードでのみ設定され、そこでもキーボードは変わりません。Up と Right はどちらも値を上げます。
- `formatValue` は読み上げ用の値にだけ呼ばれます。発火される数値を変えることは決してありません。

## 関連コンポーネント

- [HkFormField](./form-field.md) — ラベルの行を必要とするコントロールのための、キャプションとメッセージの殻。
- [HkNumberInput](./number-input.md) — 同じスカラーを、ドラッグではなく入力または刻みで扱うもの。
- [HkSwitch](./switch.md) — 2 状態の設定。
- [HkCheckbox](./checkbox.md) — 独立したオン / オフの選択肢。
