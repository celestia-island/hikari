---
title: Typography طباعة
icon: case-sensitive
component:
  layer: layer1
  group: typography
  order: 70
  rust: Typography
---

# Typography طباعة

`Typography` هي ذرّة النص الخاصة بـ Rust وحدها: زوج أصناف واحد (`hk-typography` مع درجة `hi-typography-{variant}`) يغلّف أبناءه، بأحد عشر متغيّراً تغطّي العناوين، ونص المتن، وتعليقاً، وشيفرة سطرية، ونصاً خفيضاً، وسطراً علوياً. وهو المكان الوحيد الذي يسمّي فيه الـ crate سلم أحجام حروف، فيمدّ مضيف Rust الذي يرسم نثراً يده إليه بدل كتابة قائمة أصناف يدوياً.

توثّق هذه الصفحة **سطح ترحيل قديم**. `Typography` أحد المكوّنات التي استقرّت في crate الخاص بـ Rust قبل وجود صفحات المكوّنات، وليس لنظام التصميم نظير في Vue — فـ `packages/vue/src` لا يشحن `HkTypography`، ومن ثمّ لا يصدّر شيء في barrel الخاص بـ Vue واحداً، ولا نظير هنا لنظير ورقة الأنماط المشتركة الذي تصفه الصفحات الأخرى. ويُوثَّق المكوّن ليبقى بمقدور مضيف Rust استخدامه، وليكون للبديل المقبل عقدٌ صريح يهاجر منه؛ فاعتبرها هيئته مجمَّدة، لا النمط المعتمد لنثر جديد.

- أقرب بديل هو التنضيد العادي في نثر المضيف نفسه: فاضبط الحرف الأساسي للمستند مرة واحدة ودع الترميز الحقيقي يحمل البنية، بدل رشّ غلاف نصي فوق كل سطر.
- لا يختلف بين المتغيّرات إلا ترميز العنصر وقائمة الأصناف؛ أما سلم الحروف نفسه فيأتي من عائلة المتغيّرات `--hi-*` (أساس `1rem`، ودرجات `0.75rem`–`1.25rem` بالإضافة إلى `1.5rem` لأحجام العرض، و`1.5rem`–`1.875rem` لأكبر عنوانين)، ولا شيء هنا يربط الكتلة بمزوّد سمة: فعلى مضيف لا يوصل إلا عائلة `--color-*` يحتفظ النص بحجمه لكنه لا يأخذ حبراً من السمة المحيطة.
- غطاء المفتاح ليس متغيّراً نصياً: فذلك [HkKbd](./kbd.md). والمقطع المقتبس من النثر هو [HkQuote](./quote.md).

## الاستيراد

```rust
use hikari_components::*;          // Typography, TextVariant
use hikari_components::prelude::*; // rsx!, VNode
```

`Typography` دالة عادية، `Typography(TypographyProps { … })`؛ وداخل `rsx!` يكون شكل العنصر `Typography { … }` ويجوز حذف `variant` و`class` و`style`. والفتحة الافتراضية هي حقل `children`، وليس له قيمة افتراضية خاصة به — فكتلة بلا أبناء ترسم عنصراً فارغاً.

## سلم الحروف

كل متغيّر صنف واحد، والأصناف لا تختلف إلا في الحجم والوزن وارتفاع السطر. فـ `Body` الدرجة الأساسية؛ و`H1` … `H6` تنحدر في السلم مع حصول الثلاثة الأولى على هامش سفلي؛ و`Muted` و`Caption` الدرجتان الهادئتان؛ و`Overline` تضيف تباعد حروف وتحوّل نصها إلى أحرف كبيرة؛ و`Code` تنتقل إلى عائلة الخط الأحادي وترسم حبّة سطرية هادئة.

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:420px",
        Typography { variant: TextVariant::H1, "Quarterly review" }
        Typography { variant: TextVariant::H4, "Region totals" }
        Typography { variant: TextVariant::Body, "The figures below are drawn from the same export." }
        Typography { variant: TextVariant::Muted, "Updated a moment ago" }
    }
}
```

## الترميز وشكل النثر

يتبع الترميز المتغيّر لا المستدعي: فـ `Code` ترسم عنصر `<code>`، ومتغيّرات العناوين الستة ترسم `<div>`؛ وكل ما عدا ذلك يرسم `<span>`. وهذا يعني أن أي متغيّر لا يُنتج عنصر عنوان — فـ `H1` *حجم* عنوان، لا دوره. وحين تحتاج كتلة أن تكون عنواناً حقيقياً لمخطط الصفحة، ضع كتلة `Typography` داخل عنصر العنوان الذي يكتبه المضيف، فتبقى البنية وسلم الحروف قرارين منفصلين.

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:420px",
        Typography { variant: TextVariant::Overline, "Release notes" }
        Typography { variant: TextVariant::H2, "Export finished" }
        Typography { variant: TextVariant::Body, "Run the import again with the same ledger." }
        Typography { variant: TextVariant::Code, "cargo build --offline" }
    }
}
```

## المتغيّرات ومخرج النجاة

كل متغيّر يقترن بـ `class` و`style`: فتُلحَق `class` بعد صنفي المكوّن نفسه، وتُكتب `style` على العنصر نفسه، فيستطيع المضيف تعديل كتلة واحدة دون تفريع الورقة. والزوج هو الطريق المقصود للوصول إلى حجم لا يقدّمه السلم.

```hikari rust
rsx! {
    div { style: "display:grid;gap:6px;max-width:420px",
        Typography { variant: TextVariant::Caption, "Seeded from the nightly job" }
        Typography { class: "host-lede".to_string(), variant: TextVariant::Body, "A paragraph the host wants slightly larger than body copy." }
    }
}
```

<!-- api:start -->
## API

### Rust

**الخصائص** — `Typography`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `variant` | `TextVariant` | `TextVariant::Body` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## إمكانية الوصول

- لا تضيف الكتلة دوراً ولا اسماً خاصاً بها: فما يعلنه قارئ الشاشة هو ما يقوله الترميز والنص، والسلم بصري وحده.
- ترسم `H1` … `H6` عنصر `<div>`، فلا تضيف هدفاً قابلاً للتركيز ولا مدخلاً في المخطط. ودلالات العنوان تأتي من العنصر الذي يكتبه المضيف حول الكتلة؛ فصفحة تستخدم هذه المتغيّرات *بدلاً من* عناوين حقيقية تُقرأ كسلسلة نصية غير متمايزة.
- `Code` عنصر `<code>`، فالتقنيات المساعِدة تعلنه شيفرة أصلاً؛ مرّر النص الحرفي كابن ودع الورقة ترسم الحبّة — فالمكوّن لا يضيف `aria-label`.
- تختلف `caption` و`muted` و`overline` عن `Body` في اللون والحجم فقط. وعندما يحمل التمييز معنى (سطر تحذير، أو درجة مطلوبة في السلم)، فقل ذلك في النص أيضاً؛ فحبر الورقة ليس مؤشراً دلالياً.
- `style` و`class` هما المقرضان الوحيدان: والمضيف الذي يتجاوز الحجم خارج السلم ينبغي أن يتحقّق أيضاً من تباين الناتج، لأن الحبر ما زال يأتي من خانة النص في السمة.

## المكوّنات ذات الصلة

- [HkQuote](./quote.md) — كتلة النثر المقتبس بشريط لوني، لمقطع له ما يقوله.
- [HkKbd](./kbd.md) — ذرّة غطاء المفتاح، لاختصار مذكور في النثر.
- [Comment](./comment.md) — كتلة التعليق، التي تضبط هذه الذرّة متنَها.
