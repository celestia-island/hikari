---
title: Skeleton هيكل تحميل
icon: bone
component:
  layer: layer1
  group: feedback
  order: 60
  vue: HkSkeleton
  rust: Skeleton
---

# Skeleton هيكل تحميل

`HkSkeleton` هي كتلة العنصر النائب المتلألئة: شريط مستدير الحواف بالمقاس الصحيح يقف حيث سيكون المحتوى، فيحتفظ التخطيط بشكله بدل أن يقفز عندما تصل البيانات.

- وكومة صفوف كاملة بدرجة تباعد واحدة بينها هي [HkSkeletonList](./skeleton-list.md)، وهي في Vue وحدها وتركّب هذه الذرّة.
- والانتظار غير المسمّى — حفظ، أو دخول، أو تنقّل — هو [HkSpinner](./spinner.md)؛ فالهيكل لا معنى له إلا عندما يكون شكل الجواب معروفاً أصلاً.
- وبمجرد أن ينتهي التحميل بلا شيء فيه، يُستبدل العنصر النائب بـ [HkEmptyState](./empty-state.md)، لا بمنطقة فارغة.

## الاستيراد

```tsx
import { HkSkeleton, type SkeletonTone } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Skeleton, SkeletonTone
use hikari_components::prelude::*; // rsx!, VNode
```

## العرض والارتفاع والاستدارة

`width` و`height` أطوال CSS، فسطر نص على بطاقة بعرض `100%` وارتفاع `16px`، بينما الصورة الرمزية المعتادة مربّع باستدارة دائرية. وتضبط `radius` معالجة الزوايا — فمرّر `"50%"` لدائرة، أو أي رمز تعرفه الورقة. وتشغّل `animated` (مفعّلة افتراضياً) مسح التلألؤ؛ وإطفاؤها يعطي كتلة ساكنة، وهي الخيار الأهدأ لمنطقة تُعيد التحميل كثيراً.

```hikari tsx
import { HkSkeleton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkSkeleton height="20px" />
    <HkSkeleton width="60%" height="16px" />
    <HkSkeleton width="40px" height="40px" radius="50%" />
    <HkSkeleton height="16px" animated={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        Skeleton { height: "20px".to_string() }
        Skeleton { width: "60%".to_string(), height: "16px".to_string() }
        Skeleton { width: "40px".to_string(), height: "40px".to_string(), radius: "50%".to_string() }
        Skeleton { height: "16px".to_string(), animated: false }
    }
}
```

## النبرة

تختار `tone` حبر الكتلة: `primary` (الافتراضية) أو `muted`، الرمادي الأهدأ المستخدم عندما يجلس العنصر النائب على سطح مصبوغ أصلاً. وكلتا النبرتين تتلألآن؛ ولا يتغيّر إلا اللون في راحة.

```hikari tsx
import { HkSkeleton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const card: CSSProperties = {
  display: "grid",
  gap: "12px",
  padding: "16px",
  border: "1px solid #e4e4e7",
  borderRadius: "8px",
  background: "#fafafa",
};

export default () => (
  <div style={card}>
    <HkSkeleton height="16px" tone="muted" />
    <HkSkeleton height="16px" tone="muted" width="80%" />
    <HkSkeleton height="16px" width="50%" />
  </div>
);
```

```hikari rust
rsx! {
    div {
        style: "display:grid;gap:12px;padding:16px;border:1px solid #e4e4e7;border-radius:8px;background:#fafafa",
        Skeleton { height: "16px".to_string(), tone: SkeletonTone::Muted }
        Skeleton { height: "16px".to_string(), tone: SkeletonTone::Muted, width: "80%".to_string() }
        Skeleton { height: "16px".to_string(), width: "50%".to_string() }
    }
}
```

## الصفوف في نظير Rust

يحفظ نظير Rust راحة إضافية واحدة لا تملكها Vue: فـ `rows` ترسم N سطراً مكدَّساً داخل حاوية القائمة الخاصة بالورقة، وكل صف بعرض كامل إلا الأخير، فيأخذ 60% ليُقرأ الكتلة كالنص لا كشريط صلب. و`rows` بقيمة واحد (أو لا شيء) هي ذرّة Vue بعينها — انظر ملاحظة API أدناه، وفضّل [HkSkeletonList](./skeleton-list.md) على جانب Vue.

```hikari tsx
import { HkSkeleton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkSkeleton height="16px" />
    <HkSkeleton height="16px" />
    <HkSkeleton width="60%" height="16px" />
  </div>
);
```

## إمكانية الوصول

- كل كتلة `aria-hidden`: فالعنصر النائب زخرفة، ولا يجوز لقارئ الشاشة أن يعلن كومة من divs فارغة.
- فأعلن الانتظار على الحاوية بدلاً من ذلك — `aria-busy="true"` على المنطقة التي تُحمَّل، وتُمسح عند وصول البيانات.
- والتلألؤ حركة في ورقة الأنماط؛ ولا خاصية لإيقافها لكل نسخة غير `animated={false}`. فاعرض ذلك المتغيّر الساكن حيث تكون الحركة مشتّتة.
- وقايس الكتل بمقاسات المحتوى الحقيقي؛ فعنصر نائب يغيّر التخطيط عند التحميل أسوأ من عدمه.

```hikari rust
rsx! {
    Skeleton { rows: Some(3), height: "16px".to_string() }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `width` | `String` | `"100%"` | — |
| `height` | `String` | `"16px"` | — |
| `radius` | `String` | `"var(--hk-radius-sm, 4px)"` | — |
| `animated` | `Boolean` | `true` | — |
| `tone` | `String as PropType<SkeletonTone>` | `"primary"` | — |

### Rust

**الخصائص** — `Skeleton`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `width` | `String` | `"100%".to_string()` | Vue default `"100%"`. |
| `height` | `String` | `"16px".to_string()` | Vue default `"16px"`. |
| `radius` | `String` | `"var(--hk-radius-sm, 4px)".to_string()` | Vue default `"var(--hk-radius-sm, 4px)"`. |
| `animated` | `bool` | `true` | Shimmer sweep (`data-animated`; Vue default true, `false` omits the attribute entirely). |
| `tone` | `SkeletonTone` | `SkeletonTone::Primary` | Vue default `"primary"`. |
| `rows` | `Option<u32>` | `None` | Mirror-only rows convenience — `None` is the Vue atom (see the header delta). |

<!-- api:end -->

## المكوّنات ذات الصلة

- [HkSkeletonList](./skeleton-list.md) — كومة من هذه الكتل بفراغ واحد ونبرة واحدة.
- [HkSpinner](./spinner.md) — مؤشر انشغال لانتظار بلا شكل معروف.
- [HkEmptyState](./empty-state.md) — اللوحة لتحميل انتهى بلا شيء فيه.
- [HkProgressBar](./progress-bar.md) — انتظار قابل للقياس يُعرض كمسار.
