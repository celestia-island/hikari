---
title: SliderField 滑桿欄位
icon: move-horizontal
component:
  layer: layer2
  group: fields
  order: 110
  vue: HkSliderField
  rust: SliderField
---

# SliderField 滑桿欄位

`HkSliderField` 是裝框的表單滑桿：[HkSlider](./slider.md) 騎在一條帶框的列上，位於前導與尾端插槽之間。任一插槽取任意內容——值編輯器、下拉、徽章——而滑桿取它們留下的全部空間，所以這一列讀起來像一個控制項而不是裸軌道。

- 當滑桿需要在這一列裡有 context 時用它：夾著它的 `−` / `+` 對、釘在末端的數字讀數、左邊的即時徽章。
- 它純粹是通用的：它不知道值是什麼意思，而滑桿自己的行為也一項不改。關於軌道的一切——吸附網格、拖曳、方向鍵——記載於 [HkSlider](./slider.md)。
- 需要階梯式級距的值，由宿主以索引空間驅動（`min 0`、`max stops - 1`），尾端插槽攜帶人類標籤。
- 普通不裝框的軌道請用 [HkSlider](./slider.md)；用按鈕打字或微調的數字請用 [HkNumberInput](./number-input.md)。

## 匯入

```tsx
import { HkSliderField } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SliderField, SliderSize, Callback
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 形態是普通函式 `SliderField(SliderFieldProps { … })`。在 `rsx!` 裡每個 prop 都可以省略。與 Vue 兩個命名差異：值在鏡像上是 `value`（Vue 的 `modelValue` 是必填，而 Rust props 必須可 `Default` 建構，所以 `value` 預設 `0.0`），而 `update:modelValue` 變成 `on_input`，從內層滑桿轉發，與 Vue 轉發它的 emit 完全一樣。

## 這一列與它的兩個插槽

`#leading` 與 `#trailing` 渲染成 `.hk-slider-field-slot` 盒子，帶 `data-side="leading"` / `"trailing"`；插槽缺席時它的盒子也缺席（不是空盒子），而滑桿只是取更多空間。盒子擁有框線與內距；滑桿的根類別清單變成 `hk-slider hk-slider-field-slider`，所以樣式表能在列裡為軌道定尺寸而不碰滑桿自己的規則。

`size` 是滑桿的兩級尺度——`sm` 或 `md`（預設）——而以 `data-size` 落在內層軌道上。`showTicks` 每個停靠點畫一個點，`formatValue` 成為軌道的 `aria-valuetext`，而 `disabled` 標記群組（`is-disabled`）與軌道（`aria-disabled`、`tabindex="-1"`）。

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

Rust 卡片是靜止帧：滑塊停在 `42%` 與 `3/5`，刻度畫出，而沒有處理器執行。第二列的尾端盒持有靜態文字——上面的活版本保留 `ref` 並從它寫讀數。

## 值、步進與停用狀態

`min` / `max` 界定範圍（預設 0 與 100），`step` 是吸附網格：發出的值是 `min + n * step`，非正的步進回落到 `1`，而範圍外的值在繪出前被夾限。欄位自己不做值的數學——它把每個 prop 轉發給滑桿並把回來的原樣再發出——所以偏離網格的 `modelValue` 會畫在最近停靠點，而不是它被給的位置。

`disabled` 到達群組與內層軌道兩者。停用的欄位變暗，軌道離開 Tab 順序，而插槽保持可見（鎖住的值旁邊一個讀數通常就是重點）——請自己把 `disabled` 放在插槽裡的控制項上。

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

## 互動

這一列在 Vue 是受控的：`update:modelValue` 從內層滑桿原樣到來，所以寫入全歸宿主。下面的卡片把尾端讀數與它所讀的值配在一起——按壓、拖曳或在軌道上用方向鍵會移動兩者。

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

同一個迴圈的 Rust 一側是 `on_input`：它在拖曳期間持續觸發，與 Vue 完全一樣，而靜止帧永不執行它。Rust 宿主把 `value` 放在自己的狀態裡並把回報的數字寫回。

## 無障礙

- 這一列是 `role="group"`，從 `ariaLabel` 取名稱。`[D]` 鏡像保留 Vue 的雙重發出：名稱落在群組上並轉發給軌道，所以滑桿自己被播報為「Output volume, slider」，在同名的群組裡。Vue 完全一樣，所以這是一個名稱被聽到兩次，而不是丟了一個。
- 軌道是可聚焦控制項（`role="slider"`、`tabindex="0"`），帶從轉發 props 來的 `aria-valuemin` / `aria-valuemax` / `aria-valuenow`——一個 Tab 停靠點，而方向鍵 / Page Up / Page Down / Home / End 如 [HkSlider](./slider.md) 所記載運作。
- `formatValue` 是給螢幕閱讀器賦予值意義的方式：它成為 `aria-valuetext`，所以 `"Level 3"` 或 `"80 %"` 取代赤裸的數字。
- `disabled` 設 `aria-disabled="true"` 並把軌道移出 Tab 順序（`tabindex="-1"`）；群組保留名稱，所以這一列仍播報它是什麼。
- 你放在插槽裡的內容是你自己的標記——裸 `<span>42%</span>` 在滑桿之後被讀一次，而插槽裡的 input 需要自己的標籤。

## 相關元件

- [HkSlider](./slider.md) —— 這個欄位所包的不裝框軌道，帶完整鍵盤與步進契約。
- [HkNumberInput](./number-input.md) —— 帶步進欄的數值欄位，用於打字而不是拖曳的值。
- [HkFormField](./form-field.md) —— 圍繞單一控制項的說明與訊息包裝。
- [HkFilePickerField](./file-picker-field.md) —— 另一個把控制項與尾端動作配在一起的欄位。
- [HkImagePreview](./image-preview.md) —— 欄位家族另一個有狀態磚：插槽內容可以是預覽。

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
| `ariaLabel` | `String` | `undefined` | — |
| `formatValue` | `Function as PropType<(value: number) => string>` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `update:modelValue` | `number` |

### Rust

**屬性** — `SliderField`

| 屬性 | 類型 | 預設值 | 說明 |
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
- [HkFileField](./file-field.md) —— 欄位家族裡同樣雙面表面的兄弟頁。
- [HkFileBrowserDialog](./file-browser-dialog.md) —— 欄位家族裡同樣雙面表面的另一個兄弟頁。
