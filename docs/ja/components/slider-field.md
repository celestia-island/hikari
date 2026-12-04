---
title: Slider Field スライダーフィールド
icon: move-horizontal
component:
  layer: layer2
  group: fields
  order: 110
  vue: HkSliderField
  rust: SliderField
---

# Slider Field

`HkSliderField` は箱入りのフォーム用スライダーです。[HkSlider](./slider.md) が、先頭と末尾のスロットのあいだの 1 本の枠線付きの行に乗ります。どちらのスロットも任意の内容（値のエディター、ドロップダウン、バッジ）を受け取り、スライダーはそれらが残した場所をすべて占めるので、行は裸のレールではなく 1 つのコントロールとして読めます。

- スライダーが行の中で文脈を必要とするときに使います。それを挟む `−` / `+` の組、末尾に固定した数値の読み出し、左側の生きたバッジなどです。
- 完全に汎用です。値が何を意味するのかを知らず、スライダー自身の挙動も何も変えません。レールに関するすべて（スナップのグリッド、ドラッグ、矢印キー）は [HkSlider](./slider.md) で文書化されています。
- 段階的な梯子が必要な値は、ホストがインデックスの空間（`min 0`、`max stops - 1`）で駆動し、末尾のスロットに人が読むラベルを載せます。
- 箱に入っていない素のレールには [HkSlider](./slider.md) を、ボタンで入力したり増減したりする数値には [HkNumberInput](./number-input.md) を使ってください。

## インポート

```tsx
import { HkSliderField } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SliderField, SliderSize, Callback
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust の形式は通常の関数 `SliderField(SliderFieldProps { … })` です。`rsx!` の中ではどのプロップも省略できます。Vue との命名の違いが 2 つあります。値はミラーでは `value` で（Vue では `modelValue` が必須ですが、Rust のプロップは `Default` で構築できねばならないので `value` のデフォルトは `0.0` です）、`update:modelValue` は `on_input` になります。内側のスライダーから、Vue がその emit を転送するのとまったく同じように転送されます。

行と 2 つのスロット

`#leading` と `#trailing` は `data-side="leading"` / `"trailing"` を持つ `.hk-slider-field-slot` のボックスとして描画されます。スロットがなければボックスも存在せず（空のボックスではありません）、スライダーが単により広い場所を取ります。枠線とパディングを所有するのはボックスです。スライダーのルートのクラスリストは `hk-slider hk-slider-field-slider` になるので、スタイルシートはスライダー自身の規則に触れずに行の中のレールの寸法を決められます。

`size` はスライダーの 2 段階の尺度（`sm` かデフォルトの `md`）で、内側のレールの `data-size` になります。`showTicks` は停止点ごとに 1 つの点を描き、`formatValue` はレールの `aria-valuetext` になり、`disabled` はグループ（`is-disabled`）とレール（`aria-disabled`、`tabindex="-1"`）を印付けます。

```hikari tsx
import { HkSliderField } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const volume = ref(42);
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkSliderField
      ariaLabel="Output volume"
      modelValue={volume.value}
      onUpdate:modelValue={(value: number) => { volume.value = value; }}
      v-slots={{ trailing: () => <span>{volume.value}%</span> }}
    />
    <HkSliderField
      ariaLabel="Quality steps"
      modelValue={3}
      min={0}
      max={5}
      step={1}
      showTicks
      size="sm"
      formatValue={(value: number) => `Level ${value}`}
      onUpdate:modelValue={() => {}}
      v-slots={{
        leading: () => <span>Low</span>,
        trailing: () => <span>High</span>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        SliderField {
            value: 42.0,
            aria_label: Some("Output volume".to_string()),
            trailing: Some(rsx! { span { "42%" } }),
        }
        SliderField {
            value: 3.0,
            min: 0.0,
            max: 5.0,
            step: 1.0,
            show_ticks: true,
            size: SliderSize::Sm,
            aria_label: Some("Quality steps".to_string()),
            format_value: Some(Callback::new(|value: f64| format!("Level {value}"))),
            leading: Some(rsx! { span { "Low" } }),
            trailing: Some(rsx! { span { "High" } }),
        }
    }
}
```

Rust のカードは静止したフレームです。つまみは `42%` と `3/5` にあり、ティックが描かれ、ハンドラーは実行されません。2 行目では末尾のボックスが静的なテキストを保持しています。上のライブ版は `ref` を保ち、そこから読み出しを書きます。

値、ステップ、無効状態

`min` / `max` は範囲を定め（デフォルトは 0 と 100）、`step` はスナップのグリッドです。emit される値は `min + n * step` で、正でない step は `1` にフォールバックし、範囲外の値は描画の前に切り詰められます。フィールド自身は値の計算を何も持たず、すべてのプロップをスライダーに転送し、返ってきたものをそのまま再 emit するので、グリッドから外れた `modelValue` は与えられた場所ではなく最も近い停止点に描かれます。

`disabled` はグループと内側のレールの両方に届きます。無効なフィールドは淡く表示され、レールは Tab 順から外れ、スロットは見えたままです（ロックされた値の隣の読み出しが要点であることが多いためです）。スロットの中に置いたコントロールには自分で `disabled` を付けてください。

```hikari tsx
import { HkSliderField } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkSliderField
      ariaLabel="Opacity"
      modelValue={80}
      min={0}
      max={100}
      step={10}
      showTicks
      formatValue={(value: number) => `${value} %`}
      onUpdate:modelValue={() => {}}
    />
    <HkSliderField
      ariaLabel="Expiry (days)"
      modelValue={30}
      min={1}
      max={365}
      disabled
      onUpdate:modelValue={() => {}}
      v-slots={{ trailing: () => <span>Locked by policy</span> }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        SliderField {
            value: 80.0,
            min: 0.0,
            max: 100.0,
            step: 10.0,
            show_ticks: true,
            aria_label: Some("Opacity".to_string()),
            format_value: Some(Callback::new(|value: f64| format!("{value} %"))),
        }
        SliderField {
            value: 30.0,
            min: 1.0,
            max: 365.0,
            disabled: true,
            aria_label: Some("Expiry (days)".to_string()),
            trailing: Some(rsx! { span { "Locked by policy" } }),
        }
    }
}
```

インタラクション

行は Vue では制御されています。`update:modelValue` は内側のスライダーからそのまま来るので、書き込みはすべてホストが行います。下のカードは末尾の読み出しを、それが読んでいる値と組み合わせています。レールを押す、ドラッグする、矢印キーで動かすと、両方が動きます。

```hikari tsx
import { HkSliderField } from "@celestia-island/hikari";
import { ref } from "vue";

const zoom = ref(50);

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "420px" }}>
    <HkSliderField
      ariaLabel="Zoom"
      modelValue={zoom.value}
      min={50}
      max={200}
      step={10}
      showTicks
      formatValue={(value: number) => `${value} %`}
      onUpdate:modelValue={(value: number) => { zoom.value = value; }}
      v-slots={{ leading: () => <span>1×</span>, trailing: () => <span>{zoom.value} %</span> }}
    />
  </div>
);
```

同じループの Rust 側は `on_input` です。Vue とまったく同じくドラッグ中も連続して発火し、静止したフレームはそれを実行しません。Rust のホストは `value` を自分の状態に保ち、報告された数値を書き戻します。

## アクセシビリティ

- 行は `role="group"` で、名前は `ariaLabel` から取ります。`[D]` ミラーは Vue の二重の付与を保ちます。名前はグループに載り、レールにも転送されるので、スライダー自身は同じ名前のグループの中で「Output volume, slider」として通知されます。Vue もまったく同じなので、これは名前を失うのではなく、1 つの名前を 2 度聞くことになります。
- レールがフォーカス可能なコントロールです（`role="slider"`、`tabindex="0"`）。`aria-valuemin` / `aria-valuemax` / `aria-valuenow` は転送されたプロップから来るので、Tab の停止点は 1 つで、矢印キーと Page Up / Page Down / Home / End は [HkSlider](./slider.md) で文書化されているとおりに働きます。
- `formatValue` はスクリーンリーダーに値の意味を与える手段です。`aria-valuetext` になるので、`"Level 3"` や `"80 %"` が素の数値を置き換えます。
- `disabled` は `aria-disabled="true"` を設定し、レールを Tab 順から外します（`tabindex="-1"`）。グループは名前を保つので、行はそれが何であるかを依然として通知します。
- スロットに置く内容はあなた自身のマークアップです。裸の `<span>42%</span>` はスライダーのすぐ後で 1 度だけ読まれ、スロットの中の入力には独自のラベルが必要です。

## 関連コンポーネント

- [HkSlider](./slider.md) — このフィールドが包む箱なしのレールで、キーボードとステップの契約のすべてを持ちます。
- [HkNumberInput](./number-input.md) — ステッパーの列を持つ数値のフィールドで、ドラッグするのではなく入力する値向けです。
- [HkFormField](./form-field.md) — 単一のコントロールの周りのキャプションとメッセージのラッパーです。
- [HkFilePickerField](./file-picker-field.md) — コントロールと末尾のアクションを組み合わせるもう 1 つのフィールドです。
- [HkImagePreview](./image-preview.md) — フィールドファミリーのもう 1 つの状態を持つタイルで、スロットの内容をプレビューにできます。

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
| `ariaLabel` | `String` | `undefined` | — |
| `formatValue` | `Function as PropType<(value: number) => string>` | `undefined` | — |

**イベント**

| イベント | ペイロード |
| --- | --- |
| `update:modelValue` | `number` |

### Rust

**プロップ** — `SliderField`

| プロップ | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | Controlled value (Vue: `modelValue`, required there; `0.0` here so the props stay `Default`-constructible). |
| `min` | `f64` | `0.0` | — |
| `max` | `f64` | `100.0` | — |
| `step` | `f64` | `1.0` | Snap step — every emitted value lands on the `min + n * step` grid. |
| `disabled` | `bool` | `false` | — |
| `show_ticks` | `bool` | `false` | Render one tick dot per stop (Vue: `showTicks`). |
| `size` | `SliderSize` | `SliderSize::Md` | Slider size step, passed straight to the inner slider (Vue: <code>"sm" &#124; "md"</code>, default `md`). |
| `aria_label` | `Option<String>` | `None` | `role="group"` / slider accessible name (Vue: `ariaLabel`); the mirror keeps Vue's double emission (group + slider). |
| `format_value` | `Option<Callback<f64, String>>` | `None` | `aria-valuetext` formatter, forwarded to the slider (Vue: `formatValue`). |
| `leading` | `Option<Element>` | `None` | Vue: the `#leading` slot. |
| `trailing` | `Option<Element>` | `None` | Vue: the `#trailing` slot. |
| `on_input` | `Option<EventHandler<f64>>` | `None` | Vue: `update:modelValue`, forwarded from the inner slider. |
| `class` | `String` | `""` | Host class appended last (Vue attribute fallthrough). |
| `style` | `String` | `""` | Host style attribute (Vue attribute fallthrough). |

<!-- api:end -->
- [HkFileField](./file-field.md) — 同じ両面の面を持つ、フィールドファミリーの兄弟ページです。
- [HkFileBrowserDialog](./file-browser-dialog.md) — 同じ両面の面を持つ、フィールドファミリーの兄弟ページです。
