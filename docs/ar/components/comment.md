---
title: Comment تعليق
icon: message-square
component:
  layer: layer1
  group: data-display
  order: 180
  rust: Comment
---

# Comment تعليق

`Comment` كتلة التعليق الخاصة بـ Rust وحدها: ترويسة تحمل صورة رمزية اختيارية، وكاتباً اختيارياً وطابعاً زمنياً اختيارياً، ومتناً نصياً، وصف إجراءات اختياري، وكتلة متداخلة اختيارية. وهي البطاقة التي تُرسم فيها رسالة واحدة من محادثة.

تصف هذه الصفحة **سطح نقل قديم**. فـ `Comment` أحد المكوّنات التي استقرّت في حزمة Rust قبل وجود صفحات المكوّنات، ولا نظير له في Vue في نظام التصميم — فـ `packages/vue/src` لا تشحن `HkComment`، ومن ثمّ لا يصدّره شيء في برميل Vue ولا مقابل لنظير ورقة الأنماط المشتركة الذي تصفه الصفحات الأخرى. والمكوّن موثَّق كي يظل مضيف Rust قادراً على استخدامه، وكي يكون لخلفه في النهاية عقد صريح ينقل منه؛ فاعتبر شكله مجمَّداً لا نمط البيت لواجهة تعليقات جديدة.

- الكتلة ساكنة: `content` نص، والأجزاء حوله (`actions`، `nested`) عناصر يبنيها المضيف، فأداة الطي أو مشغّل "load replies" من ترميز المضيف لا من المكوّن. وورقتها مكتوبة في عائلة متغيّرات `--hi-*` ولا شيء فيها يربطها بمزوّد مظهر: فعلى مضيف يوصل عائلة `--color-*` وحدها تحتفظ البطاقة بتخطيطها لكن لا تأخذ حبراً من المظهر المحيط.
- مقبض كاتب التعليق عادةً [HkCopyBadge](./copy-badge.md) في `actions`، والرقم المقتبس في المتن قد يكون [HkPrice](./price.md) أو [HkShareBar](./share-bar.md).
- العدّاد الحي بجانب محادثة (إجمالي ردود متدرّج مثلاً) هو [HkRollingNumber](./rolling-number.md)؛ وهذه الكتلة لا تحمل أرقاماً خاصة بها.

## الاستيراد

```rust
use hikari_components::*;          // Comment, CommentProps
use hikari_components::prelude::*; // rsx!, VNode
```

`Comment` دالة عادية، `Comment(CommentProps { … })`؛ وداخل `rsx!` يكون شكل العنصر `Comment { … }` ويجوز حذف كل خاصية. و`content` الحقل الوحيد الذي بلا قيمة افتراضية، و`Default` الخاص به سلسلة فارغة، فالمتن المحذوف يرسم صف محتوى فارغاً لا شيئاً.

## الكاتب والصورة الرمزية والطابع الزمني

`avatar` رابط صورة ويصير `<img>` بنص بديل ثابت "Avatar"؛ ولا يُرسم إلا حين يوجد. و`author` و`datetime` نصّان يتراكبان في عمود البيانات الوصفية — فالمكوّن لا يحلّل الطابع الزمني، فمرّره منسَّقاً ومحلياً أصلاً. وبلا صورة رمزية تعرض الترويسة عمود البيانات الوصفية وحده؛ وبلا كاتب ولا طابع زمني تكون الترويسة صفاً فارغاً، فمرّر واحداً منهما على الأقل.

```hikari rust
rsx! {
    Comment {
        avatar: Some("https://example.com/avatars/ada.png".to_string()),
        author: Some("Ada".to_string()),
        datetime: Some("2 hours ago".to_string()),
        content: "The export finished — the totals match the ledger.".to_string(),
    }
}
```

## المحتوى والإجراءات والتداخل

يُرسم `content` نصاً في صفه الخاص، ويلتف عند حدود الكلمات، ويحفظ فواصل الأسطر على `1.6`. و`actions` فتحة عنصر تُرسم تحت المتن — صف أزرار، أو شعار نسخ، أو رابط — و`nested` فتحة عنصر تُرسم تحتها داخل الكتلة، منزاحةً ومسطّرة على الحافة الابتدائية: ركّب هناك `Comment` ابنة واحدة لردّ بمستوى واحد. وما تحت ذلك من عمق ترميز المضيف، لا شأن المكوّن.

يُلحق `class` بقائمة أصناف الحاوية، ويُكتب `style` على الحاوية، فيستطيع المضيف تنسيق نسخة واحدة دون تفريع الورقة.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        Comment {
            avatar: Some("https://example.com/avatars/ada.png".to_string()),
            author: Some("Ada".to_string()),
            datetime: Some("2 hours ago".to_string()),
            content: "The export finished — the totals match the ledger.".to_string(),
            actions: Some(rsx! {
                button { "Reply" }
            }),
            nested: Some(rsx! {
                Comment {
                    author: Some("Grace".to_string()),
                    datetime: Some("1 hour ago".to_string()),
                    content: "Re-checked the third page, it agrees.".to_string(),
                }
            }),
        }
    }
}
```
<!-- api:start -->
## API

### Rust

**الخصائص** — `Comment`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `author` | `Option<String>` | `None` | — |
| `avatar` | `Option<String>` | `None` | — |
| `content` | `String` | `""` | — |
| `datetime` | `Option<String>` | `None` | — |
| `actions` | `Option<Element>` | `None` | — |
| `nested` | `Option<Element>` | `None` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

<!-- api:end -->

## إمكانية الوصول

- البنية بلا عناوين: فالكاتب `<span>` لا عنصر عنوان، فمحادثة تعليقات لا تضيف مدخلات إلى مخطّط الصفحة. وإن وجب أن تكون رسالة معلماً، فالمضيف يغلّفها.
- الصورة الرمزية `<img>` بنص بديل ثابت "Avatar" — لا تسمّي شيئاً. وحين تكون الصورة الرمزية الشيء الوحيد الذي يعرّف الكاتب، فضع الاسم في `author` كذلك.
- `actions` و`nested` حاويتان عاديتان: ترتيب التركيز والأسماء والأدوار كلها من العناصر التي يضعها المضيف بداخلهما.
- الطابع الزمني نص ساكن؛ ولا يعلن المكوّن تحديثات أبداً. ولإشعار "ردّ جديد"، ضع منطقة حيّة في المضيف لا هنا.
- لا شيء في الكتلة تفاعلي بذاته، فلا تضيف محطة إلى ترتيب Tab.

## المكوّنات ذات الصلة

- [HkCopyBadge](./copy-badge.md) — الوسم التفاعلي، وعادةً مقبض الكاتب في `actions`.
- [HkShareBar](./share-bar.md) — صف النِّسب، حين تقتبس رسالة توزيعاً.
- [HkPrice](./price.md) — رقم مالي مقتبس في المتن.
- [HkRollingNumber](./rolling-number.md) — رقم حي بجانب محادثة.
- [HkQrCode](./qr-code.md) — هدف مسح يُشارَك في رسالة.
