---
title: وسم (Rust)
icon: tag
component:
  layer: layer1
  group: data-display
  order: 50
  rust: Tag
---

# Tag (Rust) وسم (Rust)

`Tag` مكوّن أصيل في crate الخاص بـ Rust (الأصل الذي سبق النظير): الحبّة الأصلية في crate الخاص بـ Rust، وهي `<span>` تجلب أصنافها من أدوات `TagClass` في اللوحة وترسم `<button>` عارياً برمز إغلاق 12px عند ضبط `closable`. وهو يُبقي صفحات Rust القائمة قابلة للبناء؛ والكود الجديد ينبغي أن يفضّل حبّة Vue، [HkTag](./tag.md).

- والاثنان **ليسا نظيرَي بعضهما**، رغم الاسم المشترك. فـ `HkTag` مكوّن Vue وحده بورقة أنماطه وزر أيقونة معتاد 16px لعلامته ×؛ و`Tag` هذا المكوّن في Rust بأصناف مشتقّة من `hi-*` وزر إغلاق مخصّص. فالاسم نفسه في اللغتين يعني مكوّنين مختلفين.
- فامدد يدك إليه أثناء ترحيل صفحة Rust ترسم هذا الشكل أصلاً، وبدّل إلى قواعد حبّة Vue عندما تنمو لتلك الصفحة واجهة Vue.
- والتسمية الثابتة التي لا تُزال أبداً هي [Badge](./badge.md) — عائلة النبرة نفسها، بلا أداة إغلاق.

## الاستيراد

```rust
use hikari_components::*;          // Tag, TagVariant
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, MouseEvent, Icon, MdiIcon
```

شكل Rust دالة عادية، `Tag(TagProps { … })`. وداخل `rsx!` للنبرة وعلم الإغلاق والصنف والنمط قيم افتراضية جميعاً، والأمثلة أدناه تضبط النبرة صراحةً على كل حبّة — والقيمة الافتراضية للمكوّن `TagVariant::Default`.

## المتغيّرات

ست نبرات: `Default`، و`Primary`، و`Success`، و`Warning`، و`Danger` و`Info`، مسقَطة على متغيّرات `TagClass` في اللوحة. وقائمة الأصناف تجلب أدوات التخطيط أيضاً — inline-flex، والتوسيط، وفراغاً صغيراً — فالحبّة تركيب من عنصر واحد والمضيف لا يحتاج إلى إضافة أصناف.

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Tag { variant: TagVariant::Default, "Default" }
        Tag { variant: TagVariant::Primary, "Primary" }
        Tag { variant: TagVariant::Success, "Success" }
        Tag { variant: TagVariant::Warning, "Warning" }
        Tag { variant: TagVariant::Danger, "Danger" }
        Tag { variant: TagVariant::Info, "Info" }
    }
}
```

## رمز بادئ وأصناف المضيف

محتوى الحبّة الفتحة الافتراضية، فالرمز ابن آخر ببساطة — و`Icon` في الـ crate نفسه عند 12px يجلس قبل النص. و`class` تُلحق بعد أصناف المكوّن، و`style` تستقرّ على `<span>` نفسها؛ وكلتاهما مخارج احتياطية لمضيف يحتاج صبغة أو تباعداً لمرة واحدة بلا مكوّن جديد.

```hikari rust
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Tag { variant: TagVariant::Primary,
            Icon { icon: MdiIcon::Star, size: 12, class: String::new(), color: String::new() }
            "Starred"
        }
        Tag {
            variant: TagVariant::Info,
            class: "host-tag".to_string(),
            style: "border-radius:9999px".to_string(),
            "Pill"
        }
    }
}
```

## قابل للإغلاق

`closable` تُلحق `<button class="hk-tag-close hk-icon-button-16">` تحمل رمز `MdiIcon::Close` في الـ crate. لا يحمل الرمز أبعاداً خاصة به: الزر هو رتبة زر الأيقونة القياسية بحجم 16px، فيأتي الصندوق والرمز معاً من سلّم تلك العائلة (`--hi-icon-button-icon-size: var(--hi-icon-size-xs)`، أي 12px اليوم) ويتحركان مع السمة التي تعيد ضبطه. والزر بلا نص وبلا اسم يمكن الوصول إليه، و`Tag` لا يوفّر خاصية لمنحه واحداً — فالإغلاق الذي يرسمه زر رمز عارٍ. والضغط يستدعي `on_close`؛ والحبّة لا تزيل نفسها، فالمضيف يملك القائمة.

ويُستنسخ المعالج قبل أن ينتقل إلى الإغلاق، لأن الإغلاق `Fn` والحقل مستعار داخله — واللقطة لا تستطيع ضغط الزر، فالعيّنة تُظهر التوصيل وحده.

```hikari rust
let on_close_sink = use_signal(|| 0_u32);
let on_close_handler = on_close_sink.clone();
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        Tag {
            variant: TagVariant::Danger,
            closable: true,
            on_close: Some(event_handler(move |_event: MouseEvent| on_close_sink.set(on_close_handler.read() + 1))),
            "project-atlas"
        }
        Tag { variant: TagVariant::Default, closable: true, "static" }
    }
}
```
<!-- api:start -->
## API

### Rust

**الخصائص** — `Tag`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `variant` | `TagVariant` | `TagVariant::Default` | — |
| `closable` | `bool` | `false` | — |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `children` | `Element` | `(empty)` | — |

<!-- api:end -->

## ملاحظات

- رمز الإغلاق ترسمه `Icon` في الـ crate وليس معلَّماً `aria-hidden`؛ والزر الذي يجلس فيه بلا اسم أيضاً. فاعتبر × للمؤشر وحده عملياً، وأعطِ الصف المحيط مسار لوحة مفاتيح للإجراء نفسه.
- وأصناف الحبّة تأتي من بانية أدوات اللوحة لا من ورقة أنماط مكوّن، فسمة تتجاوز قواعد `.hk-tag*` قد لا تبلغها كما تبلغ حبّة Vue.
- و`style` تُكتب في `<span>` حرفياً وتغلب القواعد المشتقّة من الأصناف حيث تغلب الأنماط السطرية طبيعياً فقط — فالمضيف الذي يحتاج إعادة تلوين الحبّة يكتب خصائص اللون لا قاعدة كاملة.
- وحبّة Vue [HkTag](./tag.md) الكتابة المفضّلة للأسطح الجديدة: فهي تشحن زر أيقونة × معتاداً، و`closeLabel`، ودرجة `hk-tag-<size>` التي لا يملكها هذا المكوّن.

## إمكانية الوصول

- الحبّة `<span>` وغير قابلة للتركيز؛ ولا يُوصل إلا إلى زر الإغلاق، وهو `<button>` حقيقي، فينشّطه Enter وSpace.
- وزر الإغلاق بلا اسم يمكن الوصول إليه. فيُعلَن زراً بلا اسم، فلا يستطيع مستخدم قارئ الشاشة معرفة أي حبّة يخصّ؛ فإن كانت الإزالة تهمّ، فأظهرها خارج الحبّة.
- والنبرة بصرية فقط — والنص يحمل المعنى.

## المكوّنات ذات الصلة

- [HkTag](./tag.md) — حبّة Vue بالاسم نفسه؛ الكتابة المفضّلة، وليست نظيراً لهذا المكوّن.
- [Badge](./badge.md) — التسمية الثابتة المرموزة بالنبرة.
- [HkCornerBadge](./corner-badge.md) — علامة مرساة بزاوية عنصر آخر.
