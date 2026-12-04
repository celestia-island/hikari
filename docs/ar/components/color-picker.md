---
title: ColorPicker منتقي اللون
icon: pipette
component:
  layer: layer1
  group: choice-controls
  order: 60
  vue: HkColorPicker
  rust: ColorPicker
---

# ColorPicker منتقي اللون

`HkColorPicker` رقعة لون لقيمة هي لون أصلاً: فالمشغّل يُظهر اللون واسمه، والضغط عليه يفتح لوحة صغيرة فيها منزلق واحد لكل قناة RGB، وحقل سداسي عشري، و — عندما يعلن السطح نطاقات آمنة — قوس الأصباغ التي سيقبلها المضيف. وهو يُبلِّغ بلون؛ ولا يملك لوناً، فاللوحة عرض على `r` / `g` / `b` تحفظها حالتك.

- واللون الذي يأتي كأحد لوحة ثابتة خيرٌ له صف من [HkRadio](./radio.md) أو شبكة رقع خاصة بك — فالمنتقي للون الحرّ، لا للاختيارات المسمّاة.
- ولقيمة على مسار متصل واحد (عتامة، أو مستوى تكبير)، استخدم [HkSlider](./slider.md).
- وحقل نموذج بتسمية وسطر تحقّق يغلّف هذا المشغّل هو [HkFormField](./form-field.md).

## الاستيراد

```tsx
import { HkColorPicker } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ColorPicker, ColorPickerLayout, ColorHueClamp, ColorRgb
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon, EventHandler
```

شكل Rust دالة عادية، `ColorPicker(ColorPickerProps { … })`. ويجوز داخل `rsx!` حذف كل خاصية، والخاصية المحذوفة تأخذ قيمتها الافتراضية. ويأخذ شكل Vue القنوات الثلاث كخصائص مطلوبة (`r`، و`g`، و`b`) ويُطلق `change`؛ وشكل Rust لقطة ساكنة، فأمثلته تمرّر اللون الذي يحمله الحقل.

## اللون وتخطيط المشغّل

اللون ثلاث قنوات، كل منها `0..=255`، بالإضافة إلى `label` تحت الرقعة (أو بجانبها). و`layout` تحدد كيف يُقرأ المشغّل: `stack` (الافتراضية) تضع الرقعة فوق اسم مُوسَّط، وهذا يناسب حواراً بقليل من الألوان؛ و`row` تضع رقعة 18px يساراً والاسم في سطر واحد يمينها، مقتطعاً بنقاط — وهو الشكل الذي تحتاجه شبكة كثيفة عندما يجب أن تبقى الأسماء الكاملة مقروءة.

واللوحة كشف: فالمشغّل وحده ما تُظهره اللقطة. والقسم التالي يُظهر اللوحة مفتوحة.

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

## اللوحة

اللوحة المفتوحة متن من أربعة أجزاء. فصفوف القنوات الثلاث يحمل كل منها الحرف (`R` / `G` / `B`)، ومساراً يعاين تدرّجه تلك القناة عند طرفيها، والبایت الحالي؛ وسحب المسار يضبط القناة وكل قيمة مُطلَقة تُقيَّد في `0..=255`. وصف الست عشري هو [Input](./input.md) المشترك بزائدة `#`: فاكتب ستة أرقام سداسية عشرية فتُطلق اللوحة اللون، وأي شيء أقصر ينتظر إلى أن يستقرّ الرقم السادس. وتظهر النطاقات — قوس صبغة وتعليق مثل `S 20–80% · L 30–90%` — عندما يمرّر المضيف `hueClamp` / `sRange` / `lRange`.

وفي Vue اللوحة منبثقة مرتكزة تحت المشغّل (ورقة سفلية على الهواتف)؛ وتُغلق بـ Escape، وبضغطة خارجها، وبـ `closeAll()` الخاصة بالتراكب. وفي Rust اللوحة كتلة سطرية و`open` خاصية، فالمضيف الذي يريدها مفتوحة في لقطة يمرّر `open: true` — وهكذا يُظهرها المثال أدناه.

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

## النطاقات الآمنة

المضيف الذي لا يطبع إلا شريحة من العجلة يستطيع أن يقول ذلك: فـ `hueClamp` تحبس الصبغة عند `center ± range` درجة (دائرياً)، و`sRange` / `lRange` نطاقا أمان للتشبّع والإضاءة في `0..1`. ولا ترفض اللوحة إدخالاً أبداً — بل تقيّد كل لون مُطلَق في تلك النطاقات قبل أن يراه المضيف، فتمريرة على المنزلقات لا تستطيع تسليم لون على مسار الحفظ تصحيحه. وترسم `hueClamp` القوس المسموح أيضاً، بمقبض عند موضع الصبغة الحالية فيه، وهذا ما يجعل التقييد مرئياً لا مفاجئاً. ولا يُرسم إلا التعليق عندما تُعطى نطاقات التشبّع والإضاءة بلا قوس صبغة.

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

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `r` | `Number` | — | ✓ |
| `g` | `Number` | — | ✓ |
| `b` | `Number` | — | ✓ |
| `label` | `String` | `""` | — |
| `layout` | <code>String as PropType&lt;"stack" &#124; "row"&gt;</code> | `"stack"` | — |
| `hueClamp` | `Object as PropType<HueClamp>` | `undefined` | — |
| `sRange` | `asPropType<[number, number]>(Array)` | `undefined` | — |
| `lRange` | `asPropType<[number, number]>(Array)` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `change` | `{ r: number; g: number; b: number }` |

### Rust

**الخصائص** — `ColorPicker`

| الخاصية | النوع | الافتراضي | الوصف |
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

## إمكانية الوصول

- المشغّل `<button type="button">` حقيقي وقابل للتركيز بذاته؛ وتسترجع الورقة مؤشر لوحة المفاتيح بحلقة التركيز المعتمدة، لأن الزر يزيل المخطط.
- وفي Vue تعيش دلالات الكشف في المنبثقة — فتُعلَن اللوحة حواراً باسم `label` الخاص بالمشغّل (أو "Pick a color" المترجم عندما تكون التسمية فارغة). فأعطِ كل منتقٍ تسمية، وإلا صار منتقيان على سطح واحد غير قابلين للتمييز.
- وفي شكل Rust يحمل المشغّل نفسه `aria-haspopup="dialog"`، و`aria-expanded`، و`aria-label` مبنياً من `label` مع الست عشري، فيُعلَن اللون الحالي حتى واللوحة مغلقة.
- ومنزلقات القنوات أسطح مؤشر بقراءة رقمية مرئية، لا أدوات `role="slider"` — فلا يستطيع مستخدم لوحة المفاتيح سحبها. والحقل الست عشري هو المسار المتاح إلى لون دقيق، ويحتاج الأرقام الستة كاملة قبل أن يُطلق.
- وتُعرض النطاقات الآمنة قوساً وتعليقاً (`S 20–80% · L 30–90%`)؛ والتعليق نص عادي، فيُقرأ مع اللوحة.

## المكوّنات ذات الصلة

- [HkRadio](./radio.md) — لون مسمّى من مجموعة ثابتة.
- [HkCheckbox](./checkbox.md) — مفاتيح مستقلة عدة على سطح واحد.
- [HkSlider](./slider.md) — قيمة متصلة واحدة بمسار مرئي.
- [HkInput](./input.md) — الحقل الذي يُبنى منه صف الست عشري.
- [HkFormField](./form-field.md) — تسمية وعنصر تحكم وسطر رسالة حول منتقٍ.
- [HkSelect](./select.md) — قيمة تُنتقى من قائمة لا تُركَّب.
