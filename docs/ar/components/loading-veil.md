---
title: LoadingVeil حجاب التحميل
icon: loader-pinwheel
component:
  layer: layer1
  group: feedback
  order: 50
  vue: HkLoadingVeil
  rust: LoadingVeil
---

# LoadingVeil حجاب التحميل

`HkLoadingVeil` هو الانتظار الحاجب: خلفية معتَّمة ضبابية فوق منفذ العرض كله، بمؤشر انشغال وسطر نص واحد في الوسط، تبتلع كل حدث مؤشر إلى أن ينتهي العمل.

- والمؤشر داخل قائمة أو بطاقة أو حقل نموذج هو [HkSpinner](./spinner.md) — فيبقى بقية السطح قابلاً للاستعمال، وهو السلوك الصحيح لإعادة تحميل جزئية.
- والانتظار الذي يحتاج جواباً أو زر إلغاء أو فخّ تركيز حوارٌ؛ والحجاب لا يملك شيئاً من ذلك.
- والعمل بكسر قابل للقياس يُقرأ أفضل بـ [HkProgressBar](./progress-bar.md) أو [HkProgressRing](./progress-ring.md) من مؤشر غير محدَّد.

## الاستيراد

```tsx
import { HkLoadingVeil } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // LoadingVeil
use hikari_components::prelude::*; // rsx!, VNode
```

## الرسم والحجب

`active` هي كل التحكم: فما دامت `true` يرسم الحجاب فوق كل شيء، بما في ذلك نطاق التنبيهات، ويبتلع كل أحداث المؤشر — لا نقرات مزدوجة، ولا تمرير، ولا تفاعل مع أي شيء تحته. وعندما تصير `false` يغادر الحجاب الشجرة. فأبقه مفعّلاً فقط لمدى عملية واحدة تواجه المستخدم: فالحجاب الذي يعيش أطول من طلبه يحوّل الصفحة إلى نافذة مقفلة.

```hikari tsx
import { HkLoadingVeil } from "@celestia-island/hikari";

export default () => <HkLoadingVeil active label="Opening the workspace" />;
```

```hikari rust
rsx! {
    LoadingVeil { active: true, label: "Opening the workspace".to_string() }
}
```

## التسمية

`label` هي السطر الوحيد تحت المؤشر، مترجم من المستدعي أصلاً. وتسمية العملية — "Signing in"، "Preparing the export" — هي ما يفصل انتظاراً يبدو هادفاً عن انتظار يبدو معلّقاً. وبلا تسمية يحمل الحجاب اسمه الذي يمكن الوصول إليه ("loading") فيبقى قابلاً للإعلان، لكن لا شيء على الشاشة يشرح ما يحدث.

```hikari tsx
import { HkLoadingVeil } from "@celestia-island/hikari";

export default () => <HkLoadingVeil active label="Signing in" />;
```

```hikari rust
rsx! {
    LoadingVeil { active: true, label: "Signing in".to_string() }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `active` | `Boolean` | `false` | — |
| `label` | `String` | `""` | — |

### Rust

**الخصائص** — `LoadingVeil`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `active` | `bool` | `false` | Paint + block while true. |
| `label` | `String` | `""` | One-line label under the spinner (already localized by the caller). |

<!-- api:end -->

## إمكانية الوصول

- الجذر منطقة حيّة `status` مع `aria-live="polite"`، فتُعلَن التسمية عند ظهور الحجاب — والمؤشر نفسه `aria-hidden`.
- والحجاب ليس حواراً: فلا يحبس التركيز، ولا يقفل التمرير، ولا يُغلق بـ Escape. وكل ما يجب ألا يُوصل إليه ما دام الانتظار جارياً على المستدعي تعطيله أو إزالته؛ فالحجاب لا يحجب إلا المؤشر.
- وأبقِ التسمية قصيرة ومحدَّدة. فهي الشيء الوحيد الذي يسمعه مستخدم قارئ الشاشة عن الانتظار.
- وأعلن نهاية العمل في مكان آخر — فمسح الحجاب هو ما يخبر المبصرين، لكن مغادرة التسمية للشجرة هو الحدث الوحيد الذي يحصل عليه مستخدم التقنيات المساعِدة من هذا المكوّن.

## المكوّنات ذات الصلة

- [HkSpinner](./spinner.md) — المؤشر غير الحاجب لمنطقة.
- [HkProgressBar](./progress-bar.md) — انتظار يستطيع أن يقول كم تقدّم.
- [HkSkeleton](./skeleton.md) — أشكال نائبة عندما يكون التخطيط معروفاً قبل البيانات.
- [HkEmptyState](./empty-state.md) — ما يُظهره السطح عندما يكتمل التحميل فارغاً.
- [HkModal](./modal.md) — حوار يملك التركيز وEscape فعلاً.
