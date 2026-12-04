---
title: ColorPicker カラーピッカー
icon: pipette
component:
  layer: layer1
  group: choice-controls
  order: 60
  vue: HkColorPicker
  rust: ColorPicker
---

# ColorPicker

`HkColorPicker` は、すでに色である値のための色スウォッチです。トリガーがその色と名前を示し、押すと小さなパネルが開きます。パネルには RGB 各チャネルごとの 1 つのスライダー、16 進数のフィールド、そして面が安全な帯を宣言しているときは、ホストが受け付ける色相の弧が並びます。色を報告するものであって、色を所有するものではないので、パネルはあなたの状態が保つ `r` / `g` / `b` のビューです。

- 固定パレットの 1 つとして来る色には、[HkRadio](./radio.md) の行か、自前のスウォッチグリッドのほうが適しています。ピッカーは名前付きの選択肢ではなく、自由な色のためのものです。
- 1 つの連続したトラック上の値（不透明度、ズームの水準）には [HkSlider](./slider.md) を使ってください。
- キャプションと検証の行を持つフォームフィールドで、このトリガーを包むのは [HkFormField](./form-field.md) です。

## インポート

```tsx
import { HkColorPicker } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ColorPicker, ColorPickerLayout, ColorHueClamp, ColorRgb
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon, EventHandler
```

Rust 形式は通常の関数 `ColorPicker(ColorPickerProps { … })` です。`rsx!` の中ではどのプロップも省略でき、省略したプロップはデフォルト値を取ります。Vue 形式は 3 つのチャネルを必須プロップとして受け取り（`r`、`g`、`b`）、`change` を発火します。Rust 形式は静止画なので、その例はフィールドが保持している色を渡します。

## 色とトリガーのレイアウト

色は 3 つのチャネルで、それぞれ `0..=255` です。それにスウォッチの下（または横）の `label` が加わります。`layout` はトリガーの読み方を決めます。`stack`（デフォルト）はスウォッチの上に中央寄せの名前を置き、色がいくつか並ぶダイアログに適しています。`row` は 18px のスウォッチを左に、名前をその右の 1 行に置き、省略記号で切り詰めます。名前をすべて読めるままにしつつ、密なグリッドが必要とする形です。

パネルは開閉式の表示で、スナップショットが示すのはトリガーだけです。次の節ではパネルを開いた状態を示します。

```hikari tsx
import { HkColorPicker } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "200px" };
const row: CSSProperties = { display: "grid", gap: "8px", maxWidth: "200px" };

export default () => (
  <div style={column}>
    <HkColorPicker r={18} g={52} b={86} label="Ink" />
    <HkColorPicker r={209} g={56} b={56} label="Signal" />
    <div style={row}>
      <HkColorPicker r={46} g={160} b={67} label="Surface accent" layout="row" />
      <HkColorPicker r={255} g={255} b={255} label="Paper" layout="row" />
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:200px",
        ColorPicker { r: 18, g: 52, b: 86, label: "Ink".to_string() }
        ColorPicker { r: 209, g: 56, b: 56, label: "Signal".to_string() }
        ColorPicker { r: 46, g: 160, b: 67, label: "Surface accent".to_string(), layout: ColorPickerLayout::Row }
        ColorPicker { r: 255, g: 255, b: 255, label: "Paper".to_string(), layout: ColorPickerLayout::Row }
    }
}
```

## パネル

開いたパネルは 4 つの部分からなる本体です。3 つのチャネルの行はそれぞれ、文字（`R` / `G` / `B`）、そのチャネルを両端でプレビューするグラデーションのトラック、現在のバイト値を運びます。トラックをドラッグするとそのチャネルが設定され、発火される値はすべて `0..=255` にクランプされます。16 進数の行は `#` のアフィックス付きの共有の [Input](./input.md) です。6 桁の 16 進数を入力するとパネルが色を発火し、それより短い間は 6 桁目が入るまで待ちます。帯——色相の弧と `S 20–80% · L 30–90%` のようなキャプション——は、ホストが `hueClamp` / `sRange` / `lRange` を渡したときに現れます。

Vue ではパネルはトリガーの下に固定されたポップオーバー（スマートフォンではボトムシート）です。Escape、外部の押下、オーバーレイ自身の `closeAll()` で閉じます。Rust ではパネルは `open` をプロップとするインラインのブロックなので、静止画の中で開いた状態にしたいホストは `open: true` を渡します。下の例はこうしてそれを示しています。

```hikari tsx
import { defineComponent, ref, type VNode } from "vue";
import { HkColorPicker } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "260px" };

export default defineComponent({
  setup() {
    const ink = ref({ r: 18, g: 52, b: 86 });

    // The trigger is the only disclosure control the component exposes, so a
    // still takes its opened state by pressing that button after mount.
    const openOnMount = (vnode: VNode) => {
      const root = vnode.el as HTMLElement | null;
      const trigger = root?.querySelector(".hk-color-picker-swatch-btn");
      (trigger as HTMLButtonElement | null)?.click();
    };

    return () => (
      <div style={column}>
        <HkColorPicker
          r={ink.value.r}
          g={ink.value.g}
          b={ink.value.b}
          label="Line colour"
          onChange={(next: { r: number; g: number; b: number }) => {
            ink.value = next;
          }}
          onVnodeMounted={openOnMount}
        />
      </div>
    );
  },
});
```

```hikari rust
// `open` is a prop here, so the panel shows without a press.
let ink = use_signal(|| ColorRgb { r: 18, g: 52, b: 86 });
let ink_open = use_signal(|| true);
let ink_sink = ink.clone();
let ink_open_sink = ink_open.clone();
rsx! {
    ColorPicker {
        r: ink.read().r,
        g: ink.read().g,
        b: ink.read().b,
        label: "Line colour".to_string(),
        open: ink_open.read(),
        on_open_change: Some(event_handler(move |open: bool| ink_open_sink.set(open))),
        // Every value the panel produces, already band-clamped: the host
        // stores it and hands it back through r / g / b.
        on_change: Some(event_handler(move |next: ColorRgb| ink_sink.set(next))),
    }
}
```

## 安全な帯

色相環の一部だけを出力するホストはそう宣言できます。`hueClamp` は色相を `center ± range` 度にロックし（循環）、`sRange` / `lRange` は `0..1` での彩度と明度の安全な帯です。パネルは入力を拒否することは決してありません。発火される色はすべて、ホストが見る前にこれらの帯へクランプされるので、スライダーを横切るスワイプが、保存経路で訂正しなければならない色を届けることはできません。`hueClamp` は許される弧も描き、そこに現在の色相の位置のつまみを置きます。制限を驚きではなく目に見えるものにするのはこれです。彩度と明度の帯だけが与えられ色相の弧がないときは、キャプションだけが描かれます。

```hikari tsx
import { HkColorPicker } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "200px" };

export default () => (
  <div style={column}>
    <HkColorPicker r={46} g={160} b={67} label="Foliage" />
    <HkColorPicker
      r={46}
      g={160}
      b={67}
      label="Foliage, safe band"
      hueClamp={{ center: 120, range: 40 }}
      sRange={[0.2, 0.8]}
      lRange={[0.3, 0.9]}
      onChange={(next: { r: number; g: number; b: number }) => {
        console.log("safe colour", next);
      }}
    />
  </div>
);
```

```hikari rust
// The same colour with the same bands; only the emitted colour is clamped,
// the trigger keeps painting what the host passes, so the two stages below
// look alike by design.
rsx! {
    div { style: "display:grid;gap:16px;max-width:200px",
        ColorPicker { r: 46, g: 160, b: 67, label: "Foliage".to_string() }
        ColorPicker {
            r: 46,
            g: 160,
            b: 67,
            label: "Foliage, safe band".to_string(),
            hue_clamp: Some(ColorHueClamp {
                center: 120.0,
                range: 40.0,
            }),
            s_range: Some((0.2, 0.8)),
            l_range: Some((0.3, 0.9)),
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
| `r` | `Number` | — | ✓ |
| `g` | `Number` | — | ✓ |
| `b` | `Number` | — | ✓ |
| `label` | `String` | `""` | — |
| `layout` | <code>String as PropType&lt;"stack" &#124; "row"&gt;</code> | `"stack"` | — |
| `hueClamp` | `Object as PropType<HueClamp>` | `undefined` | — |
| `sRange` | `asPropType<[number, number]>(Array)` | `undefined` | — |
| `lRange` | `asPropType<[number, number]>(Array)` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `change` | `{ r: number; g: number; b: number }` |

### Rust

**プロップ** — `ColorPicker`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `r` | `u8` | `0` | Red channel (Vue marks it required; a Rust prop needs a `Default`). |
| `g` | `u8` | `0` | Green channel. |
| `b` | `u8` | `0` | Blue channel. |
| `label` | `String` | `""` | Trigger label (Vue: `label`, default `""`). |
| `layout` | `ColorPickerLayout` | `ColorPickerLayout::Stack` | — |
| `hue_clamp` | `Option<ColorHueClamp>` | `None` | Optional physical-color clamp: hue locked to `center ± range` degrees. |
| `s_range` | `Option<(f64, f64)>` | `None` | Optional saturation safe band, `0..=1`. |
| `l_range` | `Option<(f64, f64)>` | `None` | Optional lightness safe band, `0..=1`. |
| `open` | `bool` | `false` | The panel's disclosure state (Vue owns this internally; the mirror is controlled — see the header delta). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the requested disclosure state when the trigger is pressed. |
| `on_change` | `Option<EventHandler<ColorRgb>>` | `None` | Vue's `change`: every value the panel produces, already band-clamped. |
| `class` | `String` | `""` | Host classes, appended to the root. |
| `style` | `String` | `""` | Host style, applied to the root. |

<!-- api:end -->

## アクセシビリティ

- トリガーは本物の `<button type="button">` で、それ自体がフォーカス可能です。ボタンがアウトラインを外すので、スタイルシートは家のフォーカスリングでキーボード用のインジケーターを戻します。
- Vue では開閉のセマンティクスはポップオーバーにあります。パネルは、トリガーの `label` を名前として（ラベルが空ならローカライズされた「Pick a color」を）持つダイアログとして読み上げられます。すべてのピッカーに `label` を与えてください。そうしなければ、1 つの面にある 2 つのピッカーは見分けが付きません。
- Rust 形式ではトリガー自身が `aria-haspopup="dialog"`、`aria-expanded`、`label` と 16 進数から組み立てた `aria-label` を運ぶので、パネルが閉じていても現在の色が読み上げられます。
- チャネルのスライダーは、数値の読み取りが目に見えるポインタ用の面であり、`role="slider"` のウィジェットではありません。キーボードユーザーはそれらをドラッグできません。正確な色へのアクセシブルな経路は 16 進数のフィールドで、発火するには 6 桁すべてが必要です。
- 安全な帯は弧とキャプション（`S 20–80% · L 30–90%`）として示されます。キャプションはただのテキストなので、パネルと一緒に読み上げられます。

## 関連コンポーネント

- [HkRadio](./radio.md) — 固定の集合からの名前付きの色。
- [HkCheckbox](./checkbox.md) — 1 つの面にある複数の独立したスイッチ。
- [HkSlider](./slider.md) — 目に見えるトラックを持つ 1 つの連続した値。
- [HkInput](./input.md) — 16 進数の行の土台になるフィールド。
- [HkFormField](./form-field.md) — ピッカーの周りのキャプション、コントロール、メッセージ行。
- [HkSelect](./select.md) — 組み立てるのではなくリストから選ぶ値。
