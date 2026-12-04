---
title: Slider 滑桿
icon: sliders-horizontal
component:
  layer: layer1
  group: choice-controls
  order: 40
  vue: HkSlider
  rust: Slider
---

# Slider 滑桿

`HkSlider` 是設定與表單用的範圍控制項：一條軌道、一個常駐滑塊、到滑塊為止的填充與選填刻度點，值吸附到以 `min` 為錨的 `step` 網格。點軌道讓滑塊跳到那裡，拖曳讓它連續移動；方向鍵步進，Page Up / Page Down 步進四倍，Home / End 跳到兩端。它只能受控——傳 `modelValue` 並接 `update:modelValue`。

- 用按鈕打字或微調的數字，請用 [HkNumberInput](./number-input.md)。
- 帶自己說明行與驗證訊息的數字，請把這個控制項包進 [HkFormField](./form-field.md)。
- 兩態設定請用 [HkSwitch](./switch.md)。

## 匯入

```tsx
import { HkSlider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Slider, SliderSize, Callback
use hikari_components::prelude::*; // rsx!, VNode
```

Rust 形態是普通函式 `Slider(SliderProps { … })`。兩個命名差異：Vue 把值叫作 `modelValue`（必填 prop），鏡像把它叫作 `value: f64`，預設 `0.0` 好讓 props 結構保持可 `Default` 建構；而即時 emit `update:modelValue` 變成 `on_input`，在拖曳期間持續觸發，與 Vue 完全一樣。

## 值、邊界與步進

`min` 與 `max` 界定範圍（預設 0 與 100），而 `step` 是吸附網格——發出的值永遠是 `min + n * step`。非正的 `step` 回落到 `1`。傳入的值與回報回來的值都被夾限進 `[min, max]` 並吸附，所以偏離網格的 `modelValue` 會畫在最近停靠點而不是它被給的位置。Vue 範例是活的：拖滑塊，讀數就跟著。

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

## 刻度、尺寸與值文字

`showTicks` 每個停靠點畫一個點，已跨過的停靠點標為作用中。點只在停靠點數可讀時畫——少於兩個、或多於三十二個，軌道就裸畫，所以 step 1 的 0–100 範圍保持乾淨。`size` 是 `sm` 或 `md`（預設）；沒有 `lg` 級。`formatValue` 提供值的口述形式（`aria-valuetext`），那是百分比或單位被播報而不是赤裸數字的方式。

Rust 鏡像取同樣的格式化器為 `format_value`，一個 `Callback<f64, String>`：`Callback::new` 包一個從數字到其口述文字的函式。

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

## 垂直、停用與拖曳追蹤

`vertical` 把軌道立起來：值由下往上爬，滑塊與刻度騎在 `top` 而不是 `left`，填充的延伸變成 `height`，而根宣告 `aria-orientation="vertical"`。高度由宿主給——這個控制項沒有內在高度——所以範例給它一個舞台。`disabled` 讓軌道變暗、移出 Tab 順序，並讓指標與鍵盤都沉默。

Rust 鏡像經由根元素自己的滑鼠事件追蹤拖曳：離開軌道的拖曳停止發出直到指標回來，而外面的釋放從按鈕狀態復原，所以後來的懸停永不寫值。Vue 反而把移動與釋放監聽器掛到視窗上，那就是為什麼那裡的拖曳能持續追蹤到元素之外。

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

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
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

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `number` |

### Rust

**屬性** — `Slider`

| 屬性 | 類型 | 預設值 | 說明 |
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

## 無障礙

- 根是 `<div role="slider">`，帶 `aria-valuemin`、`aria-valuemax`、`aria-valuenow` 與 `aria-valuetext`，所以當前值在聚焦與每次變更時被讀出。
- `aria-valuetext` 是數字自己的呈現，除非給了 `formatValue`；只要原始數字不是使用者聽到的東西（百分比、單位、一個詞），就請傳一個。
- 請傳 `ariaLabel`：這個控制項沒有自己的可見說明，否則只會被它的角色與值播報。
- 根可聚焦（`tabindex="0"`，停用時 `-1`），而方向鍵、Page Up / Page Down 與 Home / End 都會移動它；`aria-orientation="vertical"` 只在垂直模式設定，而鍵盤在那裡不變——Up 與 Right 都增加。
- `formatValue` 只為口述值呼叫；它永不改變被發出的數字。

## 相關元件

- [HkFormField](./form-field.md) —— 需要標籤行的控制項所用的說明與訊息外殼。
- [HkNumberInput](./number-input.md) —— 同一個純量用打字或步進而不是拖曳。
- [HkSwitch](./switch.md) —— 兩態設定。
- [HkCheckbox](./checkbox.md) —— 獨立開關選擇。
