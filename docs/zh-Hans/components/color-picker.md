---
title: ColorPicker 颜色选择器
icon: pipette
component:
  layer: layer1
  group: choice-controls
  order: 60
  vue: HkColorPicker
  rust: ColorPicker
---

# ColorPicker 颜色选择器

`HkColorPicker` 是给"本身就是颜色"的值用的色块：触发按钮显示颜色与它的名字，按下后展开一个小面板，里面每个 RGB 通道各一条滑条、一个十六进制输入框，以及——当表面声明了安全区间时——宿主会接受的那段色相弧。它只报告颜色，不持有颜色：面板是你用 `r` / `g` / `b` 存着的那份状态的一个视图。

- 只能从固定调色板里选的场合，用一排 [HkRadio](./radio.md) 或自己的色块网格更好——选择器是给自由颜色的，不是给有名字的选项的。
- 沿一条连续轨道取值（不透明度、缩放级别）用 [HkSlider](./slider.md)。
- 需要标题与校验行的表单字段，用它包住这个触发按钮，见 [HkFormField](./form-field.md)。

## 导入

```tsx
import { HkColorPicker } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ColorPicker, ColorPickerLayout, ColorHueClamp, ColorRgb
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon, EventHandler
```

Rust 一侧是普通函数 `ColorPicker(ColorPickerProps { … })`。在 `rsx!` 里每个 prop 都可以省略——省略即取默认值。Vue 一侧把三个通道作为必填 prop（`r`、`g`、`b`）并发出 `change`；Rust 一侧是静态快照，所以示例直接传入字段当时持有的颜色。

## 颜色与触发按钮布局

一个颜色就是三个通道，各取 `0..=255`，再加上 `label`——它落在色块之下（或之侧）。`layout` 决定触发按钮怎么读：`stack`（默认）把色块放在居中的名字之上，适合只有几种颜色的对话框；`row` 把 18px 的色块放在左侧、名字单行排在右侧，超出用省略号裁剪——密集网格既要放得下，又要让完整名字可读时就用它。

面板是一个展开层：快照里只拍到触发按钮。下一节展示面板展开的样子。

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

展开后的面板由四部分组成。三条通道行各自带字母（`R` / `G` / `B`）、一条用两端极值预览该通道的轨道，以及当前的字节值；拖动轨道即设置该通道，发出的每个值都会被夹进 `0..=255`。十六进制行是共用的 [Input](./input.md)，前面带一个 `#` 附加物：敲满六位十六进制数面板就发出颜色，不足六位就等第六位落下。当宿主传入 `hueClamp` / `sRange` / `lRange` 时，还会多出色带——一段色相弧加一行诸如 `S 20–80% · L 30–90%` 的说明。

在 Vue 里面板是锚在触发按钮之下的弹出层（手机上改为底部面板）；按 Escape、在外部按一下、或叠加层的 `closeAll()` 都会把它收起。Rust 里面板是内联块，`open` 是 prop，所以想让它在静态页里展开的宿主直接传 `open: true`——下面那个示例就是这样展示的。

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

## 安全区间

只能印出色轮一段区间的宿主可以把它说出来：`hueClamp` 把色相锁定在 `center ± range` 度（首尾相接），`sRange` / `lRange` 是 `0..1` 的饱和度与明度安全区间。面板从不拒绝输入——它把发出的每个颜色先夹进这些区间再交给宿主，所以滑条上的一次拖动不可能送出保存路径还得再纠正的颜色。`hueClamp` 还会把允许的弧画出来，并在当前色相所处的位置放一个滑块，约束因此是看得见的而不是事后才发现的。只给饱和度与明度区间、不给色相弧时，只画那行说明。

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

**属性**

| 名称 | 类型 | 默认值 | 必填 |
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

| 事件 | 载荷 |
| --- | --- |
| `change` | `{ r: number; g: number; b: number }` |

### Rust

**属性** — `ColorPicker`

| 属性 | 类型 | 默认值 | 说明 |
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

## 无障碍

- 触发按钮是真的 `<button type="button">`，本身可聚焦；按钮去掉了 outline，样式表用本家族的焦点环把键盘指示补回来。
- Vue 里展开语义由弹出层承担——面板按对话框播报，名字取自触发按钮的 `label`（`label` 为空时回退到本地化的 "Pick a color"）。请给每个选择器都写 `label`，否则同一个表面上的两个选择器无法区分。
- Rust 形态里触发按钮自己带 `aria-haspopup="dialog"`、`aria-expanded`，以及由 `label` 加十六进制值拼出的 `aria-label`，所以面板收起时当前颜色也能被读出。
- 通道滑条是带可见数字读数的指针控件，不是 `role="slider"` 控件——键盘用户没法拖动它们。精确取色的无障碍路径是十六进制输入框，它要满六位才发出值。
- 安全区间以弧线加一行说明（`S 20–80% · L 30–90%`）呈现；说明是纯文本，会随面板一起被读出来。

## 相关组件

- [HkRadio](./radio.md) — 从固定集合里挑一个有名字的颜色。
- [HkCheckbox](./checkbox.md) — 同一表面上多个互不相关的开关。
- [HkSlider](./slider.md) — 一条可见轨道上的连续取值。
- [HkInput](./input.md) — 十六进制行就是由它构成的字段。
- [HkFormField](./form-field.md) — 选择器外面的标题、控件与信息行。
- [HkSelect](./select.md) — 从列表里选，而不是由用户组出来的值。
