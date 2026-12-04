---
title: Image صورة
icon: image-upscale
component:
  layer: layer1
  group: typography
  order: 100
  rust: Image
---

# Image صورة

`Image` هو ذرة الصورة الخاصة بـ Rust وحدها: عنصر `<img>` يُنمّى بواسطة `fit` وبزوج عرض/ارتفاع، مغلَّفاً في صندوق ذي موضع نسبي يحمل عنصر تركيب التحميل حتى تصل حادثة التحميل الخاصة بالصورة. وهي الصورة العادية لا عارض: بلا تكبير، ولا عارض ملء الشاشة، ولا كاميرا.

توثّق هذه الصفحة **سطح هجرة قديماً**. فـ `Image` أحد المكوّنات التي استقرّت في حزمة Rust قبل أن توجد صفحات المكوّنات، ونظام التصميم لا توأم في Vue لها — فـ `packages/vue/src` لا تشحن `HkImage`، فلا شيء في برميل تصدير Vue يصدّرها، ونظير ملف الأنماط المشترك الذي تصفه الصفحات الأخرى لا مقابل له هنا. ووُثّق المكوّن ليستمرّ مضيف Rust في استخدامه وليكون للبديل المنتظر عقد صريح يهاجر منه؛ فاعتبر شكله مجمّداً، لا النمط المعتمد للصور الجديدة.

- أقرب بديل هو عنصر `<img>` الأصلي: `img { src: "…", alt: "…", style: "width:120px;height:80px;object-fit:cover" }` هو كل ما يرسمه هذا المكوّن بمجرد منحه حجماً.
- عنصر التركيب هو الشيء الوحيد الذي لا يمنحك إياه العنصر: فالصندوق المتلألئ وكتلة الأيقونة خاصان بهذا المكوّن، ويُركَّبان كلما لم تُبلّغ الصورة عن تحميل — وهذا، لأن المقتطف لا يُطلق `load` أبداً، هو شكل `Image` المُرسَلة من الخادم حتى يرويها المتصفح.
- الصورة التي تحتاج إلى عارض ملء الشاشة أو إعادة محاولة عند الفشل أو عنونة هي عمل آخر، وهذه الذرة لا تشحن أياً منها.

## الاستيراد

```rust
use hikari_components::*;          // Image, ImageFit, ImagePlaceholder
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

`Image` دالة عادية، `Image(ImageProps { … })`؛ وداخل `rsx!` تكون صيغة العنصر `Image { … }`. **كل من `src` و`alt` مطلوب**: لا قيمة افتراضية لأيّهما، و`#[props(default = …)]` فوق `alt` خامل في هذه النواة، فبُنية الخصائص المولَّدة تحملهما كـ `Option<String>` والمكوّن يفكّ تغليف كلٍّ منهما. مرّر `src: Some("…".to_string())` و`alt: "…".to_string()` — بهذين الشكلين بالضبط — وإلا فشل الرسم الأول (panic) مع "`src` is required but was not provided". والنص الحرفي العاري (`src: "x"`) خطأ ترجمة، لا قيمة افتراضية وقت التشغيل.

## الملاءمة والحجم

`fit` افتراضياً `Cover` ويُكتب مباشرةً في `object-fit`، فمتغيّرات التعدّد الخمسة هي كلمات CSS الخمس (`contain`، و`cover`، و`fill`، و`none`، و`scale-down`)؛ و`width` و`height` و`max_width` أرقام بكسلات تُحوَّل إلى النمط المضمّن، والصندوق يحاكي `width`/`height` ليغطي عنصر التركيب المساحة نفسها التي تغطيها الصورة. و`responsive` يتجاوزها بـ `width: 100%` و`height: auto`.

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:flex-start",
        Image {
            src: Some("https://example.com/photos/harbour.png".to_string()),
            alt: "A harbour at dusk".to_string(),
            width: Some(120),
            height: Some(80),
        }
        Image {
            src: Some("https://example.com/photos/ridge.png".to_string()),
            alt: "A ridge line".to_string(),
            width: Some(120),
            height: Some(80),
            fit: ImageFit::Contain,
        }
    }
}
```

## عنصر تركيب التحميل

`placeholder` يختار ما يُرسم فوق الصورة ما دامت غير محمَّلة: `Skeleton` (الافتراضي، صندوق متلألئ)، أو `Icon` (كتلة سطح بمحرف صورة بحجم 48px)، أو `None`. و`show_loading` يتحكم في المرسومين معاً — فمع `show_loading: false` لا يوجد عنصر تركيب على الإطلاق، أيّاً قال `placeholder`. وعنصر التركيب يبقى مركَّباً بعد *خطأ* التحميل أيضاً، فمسار معطوب يُظهر التلألؤ لا محرف صورة معطوبة.

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:flex-start",
        Image {
            src: Some("https://example.com/photos/skeleton.png".to_string()),
            alt: "Shimmer placeholder".to_string(),
            width: Some(120),
            height: Some(80),
        }
        Image {
            src: Some("https://example.com/photos/icon.png".to_string()),
            alt: "Icon placeholder".to_string(),
            width: Some(120),
            height: Some(80),
            placeholder: ImagePlaceholder::Icon,
        }
        Image {
            src: Some("https://example.com/photos/plain.png".to_string()),
            alt: "No placeholder".to_string(),
            width: Some(120),
            height: Some(80),
            placeholder: ImagePlaceholder::None,
        }
    }
}
```

## التجاوب ومخرج النجاة

`responsive` يضبط `width: 100%; height: auto` على الصندوق والصورة معاً، وهي سبيل جعل الصورة تملأ عمودها؛ و`max_width` يظل سارياً، فالزوجان معاً صورة سائلة بسقف. ويُلحق `class` بعد `hk-image` وليست له أي أثر آخر — فصنف الصندوق ثابت.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:320px",
        Image {
            src: Some("https://example.com/photos/wide.png".to_string()),
            alt: "A wide picture".to_string(),
            max_width: Some(320),
            responsive: true,
        }
    }
}
```
<!-- api:start -->
## API

### Rust

**الخصائص** — `Image`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `src` | `String` | — | — |
| `alt` | `String` | `"Image".to_string()` | — |
| `fit` | `ImageFit` | `ImageFit::Cover` | — |
| `width` | `Option<u32>` | `None` | — |
| `height` | `Option<u32>` | `None` | — |
| `max_width` | `Option<u32>` | `None` | — |
| `responsive` | `bool` | `false` | — |
| `placeholder` | `ImagePlaceholder` | `ImagePlaceholder::Skeleton` | — |
| `show_loading` | `bool` | `true` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

## إمكانية الوصول

- `alt` مطلوبة، وهذا هو النصف الجيد من العقد؛ أما *ما تُضبط عليه* فقرار المتصل. فـ `alt` الفارغ يعلّم الصورة زخرفية، ولا سبيل للمكوّن إلى إخبار المؤلف بأن السمة لا تحمل معنى.
- عنصر التركيب غير مخفي عن التقنية المساعدة: فكتلة الأيقونة ترسم محرفاً بلا تسمية، والتلألؤ صندوق فارغ، فيصادفهما القارئ كمحتوى مجهول ما دامت الصورة تُحمَّل. مرّر `show_loading: false` حيث يهمّ ذلك.
- المصدر المفقود أو المعطوب يُبقي عنصر التركيب بدل أن يعلن خطأً: لا شيء يخبر القارئ بأن الصورة لن تصل أبداً.
- لا شيء في الكتلة تفاعلي أو قابل للتركيز، فلا تضيف محطة إلى ترتيب Tab؛ والصورة القابلة للنقر هي غلاف المضيف.
- تُرسم الصورة بـ `width` و`height` كما هما، بلا سمة `loading`: فصفحة طويلة من الصور تجلبها كلها دفعة واحدة، والكتلة تحجز صندوقها فلا يقفز التخطيط حين تصل.

## المكوّنات ذات الصلة

- [Typography](./typography.md) — ذرة النص، للعنونة التي تحتاجها الصورة بجانبها.
- [Link](./link.md) — ذرة الرابط، حين تكون الصورة هدفاً لرابط يغلّفها المضيف.
- [HkQuote](./quote.md) — كتلة النثر المقتبس، حين تتعذّر الصورة ويقول المضيف لماذا.
