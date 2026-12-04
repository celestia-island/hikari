---
title: Spinner مؤشر الانشغال
icon: loader
component:
  layer: layer1
  group: feedback
  order: 40
  vue: HkSpinner
  rust: Spinner
---

# Spinner مؤشر الانشغال

`HkSpinner` هو مؤشر الانشغال الدوّار الصغير: خمسة أحجام مسمّاة أو قطر صريح بالبكسل، وتعليق اختياري بجانب الدائرة، ونمط توسيط يحوّله إلى كتلة "هذه المنطقة تُحمَّل" المعتادة.

- عندما يكون للانتظار كسر قابل للقياس، فأظهره: فـ [HkProgressBar](./progress-bar.md) أو [HkProgressRing](./progress-ring.md) يخبر المستخدم كم بقي لا أن شيئاً يدور فقط.
- وعندما يحجب الانتظار السطح كله لا منطقة واحدة، يرسم [HkLoadingVeil](./loading-veil.md) خلفية معتَّمة غير تفاعلية بمؤشرها الخاص.
- وعندما يكون شكل المحتوى معروفاً أصلاً، فـ [HkSkeleton](./skeleton.md) تنوب عن ذلك الشكل بدل أن تدور.

## الاستيراد

```tsx
import { HkSpinner, type SpinnerSize } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Spinner, SpinnerSize, SpinnerTone
use hikari_components::prelude::*; // rsx!, VNode
```

## الأحجام

الدرجات المسمّاة الخمس هي `xs`، و`sm`، و`md` (الافتراضية)، و`lg`، و`xl`. والرقم يُقرأ قطراً بالبكسل ويتجاوز الصنف المسمّى — وهو مفيد لمطابقة رمز في صف — والرقم يفوز على الصنف لأنه لا يُصدر إلا واحد من الاثنين.

```hikari tsx
import { HkSpinner } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkSpinner size="xs" />
    <HkSpinner size="sm" />
    <HkSpinner />
    <HkSpinner size="lg" />
    <HkSpinner size="xl" />
    <HkSpinner size={28} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:20px;align-items:center",
        Spinner { size: SpinnerSize::Xs }
        Spinner { size: SpinnerSize::Sm }
        Spinner {}
        Spinner { size: SpinnerSize::Lg }
        Spinner { size: SpinnerSize::Xl }
        Spinner { size_px: Some(28.0) }
    }
}
```

## التعليق والنبرة

تضع `text` تعليقاً قصيراً بجانب الدائرة — فعل ما يحدث، مترجماً أصلاً من المستدعي. و`tone="current"` ترسم المؤشر بـ `currentcolor`، وهو ما تريده داخل زر ممتلئ أو شريط ملوّن أو أي سطح يجب أن يطابق المؤشر حبره؛ والافتراضية `primary` تحتفظ بلون السمة الأساسي.

```hikari tsx
import { HkSpinner, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkSpinner text="Loading reports" />
    <HkSpinner size="sm" text="Syncing" tone="current" />
    <HkButton variant="primary" loading>
      Saving
    </HkButton>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:20px;align-items:center",
        Spinner { text: Some("Loading reports".to_string()) }
        Spinner { size: SpinnerSize::Sm, text: Some("Syncing".to_string()), tone: SpinnerTone::Current }
    }
}
```

## التوسيط في منطقة

تحوّل `center` الغلاف إلى الموضع المشترك لحالة التحميل: تخطيط عمود بأرضية ارتفاع دنيا، فالقائمة أو اللوحة التي تبدّل متنها بمؤشر لا تنكمش. وتتجاوز `minHeight` تلك الأرضية للحاويات الضيّقة — فالسلسلة تُمرَّر كما هي، والرقم يُقرأ بكسلات — ولا تهمّ إلا مع `center`.

```hikari tsx
import { HkSpinner } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkSpinner center text="Loading invoices" />
    <HkSpinner center minHeight="120px" text="Reloading the chart" />
    <HkSpinner center minHeight={64} size="sm" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        Spinner { center: true, text: Some("Loading invoices".to_string()) }
        Spinner { center: true, min_height: Some("120px".to_string()), text: Some("Reloading the chart".to_string()) }
        Spinner { center: true, min_height: Some("64px".to_string()), size: SpinnerSize::Sm }
    }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `size` | <code>[String, Number] as PropType&lt;SpinnerSize &#124; number&gt;</code> | `"md"` | — |
| `text` | `String` | `undefined` | — |
| `center` | `Boolean` | `false` | — |
| `tone` | <code>String as PropType&lt;"primary" &#124; "current"&gt;</code> | `"primary"` | — |
| `minHeight` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | `undefined` | — |

### Rust

**الخصائص** — `Spinner`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `size` | `SpinnerSize` | `SpinnerSize::Md` | Named size; emits the `hk-spinner-<size>` modifier class. |
| `size_px` | `Option<f64>` | `None` | Vue's numeric `size`: a px diameter override emitted as an inline `width`/`height` style (takes precedence over the named class). |
| `text` | `Option<String>` | `None` | Optional label rendered next to the circle (`hk-spinner-text`). |
| `center` | `bool` | `false` | Center the spinner on both axes inside its container (the shared loading-state placement contract: column layout, min-height floor). |
| `tone` | `SpinnerTone` | `SpinnerTone::Primary` | Ink: theme primary (default) or `currentcolor`. |
| `min_height` | `Option<String>` | `None` | The `--hk-loading-min-height` override; only meaningful with `center` (Vue: `minHeight`, string or px number). |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

<!-- api:end -->

## إمكانية الوصول

- المؤشر زخرفي: فالدائرة نفسها لا تحمل نصاً ولا دوراً ولا تسمية، فلا تعلن "مشغول" بذاتها أبداً.
- فسمِّ العمل بجانبه — مرّر `text`، أو ضع المؤشر في حاوية تُعلَن أصلاً كمنطقة مشغولة، واضبط `aria-busy` على المنطقة ما دام الطلب جارياً.
- واقرن مؤشراً بطيئاً بتعليق يقول ما يحدث لا بحركة عارية، لأن الحركة وحدها لا تنقل سبباً.
- وتحت تفضيلات الحركة المخفَّفة فالحركة شأن ورقة CSS لا المستدعي: فلا تبنِ مؤشراً ثانياً خاصاً بك لتتحكم فيها.

## المكوّنات ذات الصلة

- [HkLoadingVeil](./loading-veil.md) — انتظار حاجب يملأ الشاشة بمؤشره الخاص.
- [HkProgressBar](./progress-bar.md) — انتظار بكسر معروف.
- [HkProgressRing](./progress-ring.md) — الكسر نفسه كقوس دائري.
- [HkSkeleton](./skeleton.md) — أشكال نائبة لتخطيط معروف.
- [HkEmptyState](./empty-state.md) — اللوحة التي تعرضها المنطقة عندما ينتهي التحميل بلا شيء.
- [Button](./button.md) — زر نصي يحمل مؤشراً وهو يثبّت.
