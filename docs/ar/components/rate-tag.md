---
title: وسم السرعة
icon: activity
component:
  layer: layer1
  group: data-display
  order: 115
  vue: HkRateTag
  rust: RateTag
---

# RateTag

`HkRateTag` هو قارئ لمعدل النقل: سطر أفقي واحد يحمل رقم `formatBytes` الساطع (مقياس IEC — B / KiB / MiB / GiB، أرقام جدولية) يتبعه زوج الوحدة «/s» بخافت — مثل `1.2 MiB/s`. إنه جزء عمل عام وليس حقلاً لنموذج: يستضيفه المضيفون لعرض المعدلات المدمجة لكل صف في الجداول والأرصفة الذاكرة وصفوف الحالة، والرقم يتبع الخاصية مباشرة.

- القيمة هي نتيجة `formatBytes` الصافية للمقدار — «لكل ثانية» تحملها مقاطع الوحدة الخافتة.
- الإدخال غير المحدود أو السالب يرسم القيمة الحتمية `0 B`؛ خط `0 B/s` الكامل يرسم دائماً — حالة الفراغ يملكها المستدعي.
- القارئ بلا غلاف: الحشو والخلفية والنصف قطر يملكها الشريحة المغلفة — في الرصيف إنها `HkTag size="sm"`.

## الاستيراد

```tsx
import { HkRateTag } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // RateTag
use hikari_components::prelude::*; // rsx!, VNode
```

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `bytesPerSecond` | `Number as PropType<number>` | — | ✓ |

### Rust

**الخصائص** — `RateTag`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `bytes_per_second` | `f64` | `0.0` | Bytes per second; non-finite / negative renders the deterministic "0 B" value. |

<!-- api:end -->

## الاستخدام — شريحة السرعة في رصيف التحميل

المستهلك الأول هو رصيف تحميل مساحة العمل: صفوف التنزيل تضع القراءة في الطرف الأيمن من الصف داخل شريحة `HkTag size="sm"`، بحيث تُقرأ سرعة كل صف في العنوان البصري نفسه.

```hikari tsx
import { HkRateTag, HkTag } from "@celestia-island/hikari";

export default () => (
  <HkTag size="sm" class="s-loading-dock__speed" aria-hidden="true">
    <HkRateTag bytesPerSecond={1258291.2} />
  </HkTag>
);
```