---
title: ColorPicker 顏色選擇器
icon: pipette
component:
  layer: layer1
  group: choice-controls
  order: 60
  vue: HkColorPicker
  rust: ColorPicker
---

# ColorPicker 顏色選擇器

`HkColorPicker` 是給「值本身已經是一個顏色」的色塊：觸發器顯示顏色與它的名稱，按下它會開一個小面板，每個 RGB 通道一個滑桿、一個十六進位欄位，以及——當表面宣告了安全帶時——宿主會接受的色相弧。它回報顏色；它不擁有顏色，所以面板是你的狀態所持有的 `r` / `g` / `b` 的視圖。

- 以固定調色板之一送達的顏色，用一排 [HkRadio](./radio.md) 或你自己的色塊格更好——選擇器是給自由顏色，不是給具名選擇。
- 單一連續軌道上的值（不透明度、縮放級），請用 [HkSlider](./slider.md)。
- 帶說明與驗證行、包住這個觸發器的表單欄位，是 [HkFormField](./form-field.md)。

## 匯入

```tsx
import { HkColorPicker } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ColorPicker, ColorPickerLayout, ColorHueClamp, ColorRgb
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon, EventHandler
```

Rust 形態是普通函式 `ColorPicker(ColorPickerProps { … })`。在 `rsx!` 裡每個 prop 都可以省略，省略的 prop 取預設值。Vue 形態把三個通道當成必填 props（`r`、`g`、`b`）並發出 `change`；Rust 形態是靜止的，所以它的範例傳入欄位所持有的顏色。

## 顏色與觸發器版面

顏色是三個通道，每個 `0..=255`，加上色塊下方（或旁邊）的 `label`。`layout` 決定觸發器怎麼讀：`stack`（預設）把色塊放在置中名稱之上，適合只有幾種顏色的對話框；`row` 把 18px 色塊放在左邊、名稱放在右邊的一行並以省略號裁切——那是密集網格在全名仍需可讀時所需的形狀。

面板是展開控制：快照顯示的就是觸發器本身。下一節展示開啟的面板。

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

## 面板

展開的面板是四部分組成的內容體。三個通道列各帶字母（`R` / `G` / `B`）、一條以兩端預覽該通道的軌道，以及當前的位元組值；拖曳軌道會設定該通道，而每個發出的值都被夾限進 `0..=255`。十六進位列是帶 `#` 附件的共用 [Input](./input.md)：輸入六位十六進位就發出顏色，短於這個就等第六位落下。當宿主傳 `hueClamp` / `sRange` / `lRange` 時，會出現色帶——一條色相弧與一段像 `S 20–80% · L 30–90%` 的說明。

在 Vue 裡面板是錨在觸發器下方的彈出層（手機上是底部底板）；它在 Escape、外部按壓，以及覆蓋層自己的 `closeAll()` 時關閉。在 Rust 裡面板是行內區塊，`open` 是 prop，所以想在靜止畫面裡讓它開著的宿主傳 `open: true`——下面的範例就是這樣展示它的。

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

## 安全帶

只印出色環某一段的宿主可以說出來：`hueClamp` 把色相鎖在 `center ± range` 度（環狀），而 `sRange` / `lRange` 是 `0..1` 的飽和度與明度安全帶。面板從不拒絕輸入——它把每個發出的顏色夾限進那些帶之後才交給宿主，所以滑過滑桿不可能送出保存路徑得去修正的顏色。`hueClamp` 也會畫出允許的弧，並以一個手柄標出當前色相在其中的位置，這正是讓限制可見而不是令人意外的東西。只給飽和度與明度帶而沒有色相弧時，只畫說明。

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

**屬性**

| 名稱 | 類型 | 預設值 | 必填 |
| --- | --- | --- | --- |
| `r` | `Number` | — | ✓ |
| `g` | `Number` | — | ✓ |
| `b` | `Number` | — | ✓ |
| `label` | `String` | `""` | — |
| `layout` | <code>String as PropType&lt;"stack" &#124; "row"&gt;</code> | `"stack"` | — |
| `hueClamp` | `Object as PropType<HueClamp>` | `undefined` | — |
| `sRange` | `asPropType<[number, number]>(Array)` | `undefined` | — |
| `lRange` | `asPropType<[number, number]>(Array)` | `undefined` | — |

**事件**

| 事件 | 負載 |
| --- | --- |
| `change` | `{ r: number; g: number; b: number }` |

### Rust

**屬性** — `ColorPicker`

| 屬性 | 類型 | 預設值 | 說明 |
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

## 無障礙

- 觸發器是真正的 `<button type="button">`，本身就可聚焦；因為按鈕移除了外框，樣式表以屋規格的焦點環恢復鍵盤指示。
- 在 Vue 裡展開語意住在彈出層——面板被宣告成對話框，名稱是觸發器的 `label`（標籤為空時是本地化的「Pick a color」）。請給每個選擇器一個 `label`，否則同一表面上的兩個選擇器無法分辨。
- 在 Rust 形態裡觸發器本身帶 `aria-haspopup="dialog"`、`aria-expanded`，以及由 `label` 加十六進位建出的 `aria-label`，所以即使面板關著，當前顏色也會被播報。
- 通道滑桿是有可見數值讀數的指標表面，不是 `role="slider"` 元件——鍵盤使用者拖不動它們。十六進位欄位是通往精確顏色的可及路徑，而它需要完整的六位才會發出。
- 安全帶以一條弧與一段說明（`S 20–80% · L 30–90%`）呈現；說明是純文字，所以隨面板一起被讀出。

## 相關元件

- [HkRadio](./radio.md) —— 固定集合中的具名顏色。
- [HkCheckbox](./checkbox.md) —— 同一表面上的數個獨立開關。
- [HkSlider](./slider.md) —— 帶可見軌道的一個連續值。
- [HkInput](./input.md) —— 十六進位列所建的欄位。
- [HkFormField](./form-field.md) —— 選擇器周圍的說明、控制項與訊息行。
- [HkSelect](./select.md) —— 從清單中選而不是組出來的值。
