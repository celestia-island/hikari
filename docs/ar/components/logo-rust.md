---
title: شعار (Rust)
icon: gem
component:
  layer: layer1
  group: typography
  order: 30
  rust: Logo
---

# Logo (Rust) شعار (Rust)

`Logo` مكوّن أصيل في crate الخاص بـ Rust (الأصل الذي سبق النظير): أول شعار في crate Rust، وهو `<img class="hk-logo">` عادي بارتفاع ثابت وعرض أقصى و`object-fit: contain`. يأخذ رابط الصورة كخاصيته الوحيدة المطلوبة ويضع حولها صندوق `contain` ليتّسع الصندوق نفسه لعلامة كلامية عريضة وأيقونة مربّعة معاً. وهو يُبقي صفحات Rust القائمة قابلة للبناء؛ أما الشيفرة الجديدة فينبغي أن تفضّل نظير علامة Vue، `theme::logo::Logo`، الموثّق في [Logo](./logo.md).

- الاثنان **ليسا** نظيرين أحدهما للآخر رغم الاسم المشترك. هذا المكوّن يملك اسم `Logo` في جذر الحزمة ويُصيّر `<img>` واحداً؛ أما الشعار المُجهَّز بـ instrumentation فهو `theme::logo::Logo`، الذي يُصيّر صورة *أو* وجهاً بديلاً داخل مرساة أو div، بأحجام مسمّاة وحدث نقر ورمز بديل. فاسم واحد في وحدتين يعني مكوّنين مختلفين — وعلى غير المعتاد في هذا الـ crate، *القديم* هو من حصل على الاسم القصير.
- استعمله أثناء ترحيل صفحة Rust تُصيّر هذا الشكل بالفعل، وانتقل إلى `theme::logo::Logo` حين تحتاج تلك الصفحة علامة الترويسة/شاشة البدء: أحجام مسمّاة، ووجه الحروف الأولية أو الرمز، ورابط `href`.
- الشعار في واجهة Vue هو [HkLogo](./logo.md) — وهذا المكوّن لا صيغة Vue خاصة به.

## الاستيراد

```rust
use hikari_components::*;          // the crate root: `Logo` here is THIS component
use hikari_components::prelude::*; // rsx!, VNode
use hikari_components::basic::image::{Logo as LegacyLogo, LogoProps as LegacyLogoProps};
```

الصيغة في Rust دالة عادية هي `Logo(LogoProps { … })`. وفي كتلة الاستيراد تلك أمران حاملان للحمولة، وكلاهما أُثبت بترجمة السياجات:

- `use hikari_components::*;` تجلب هذا `Logo` بالفعل. لكن السياج يستورد التمهيد استيراداً شاملاً أيضاً، و`LogoProps` الخاصة بنظير *theme* تصل عبر إعادة تصدير theme في التمهيد، فيبلّغ بلوك `Logo { … }` عادي بـ `` error[E0659]: `LogoProps` is ambiguous ``. والاستيراد الصريح `LogoProps as LegacyLogoProps` يحسم الأمر.
- يركّب ماكرو rsx اسم الخصائص من كتابة وسم المكوّن (`LegacyLogo` → `LegacyLogoProps`) ولا يتبع الاسم المستعار عودةً إلى الأصل، فتُسمّي النماذج **الاسمين** معاً وتكتب `LegacyLogo { … }`.

## الارتفاع والعرض الأقصى

`height` ارتفاع الصندوق بالبكسلات (الافتراضي 40) و`max_width` سقفه (الافتراضي 160)؛ وتُضبط الصورة على `width: auto` مع `object-fit: contain`، فتُحدّ العلامة الكلامية العريضة بالعرض والعلامة الطويلة بالارتفاع. والاثنان أعداد لا أطوال CSS — فالمضيف الذي يحتاج صندوقاً بـ 2rem يطلب `32`.

ويُكتب الحقلان في الستايل المضمّن بلا شرط، فبلوك يحذفهما يحصل على صندوق 40×0 (`max-width: 0`) لا يرسم شيئاً، لا على صورة بحجمها الطبيعي. وفي النموذج أدناه يسمّي كل بلوك القيمتين اللتين يحتاجهما.

```hikari rust
use hikari_components::basic::image::{Logo as LegacyLogo, LogoProps as LegacyLogoProps};
rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        LegacyLogo { src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            height: 32,
            max_width: 32
        }
        LegacyLogo {
            src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 32'%3E%3Crect width='120' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            height: 40
        }
        LegacyLogo {
            src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 32'%3E%3Crect width='120' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            height: 48,
            max_width: 120
        }
    }
}
```

تستعمل النماذج صور `data:` مضمّنة فلا تحتاج الصفحة إلى أصل خارجي، ولهذا أيضاً تكون السياجات واصفة لنفسها: فحرفية الرابط نفسها تظهر في كل بلوك.

## نصّ البديل وأصناف المضيف

تُكتب `alt` في الصورة حرفياً. ولا تصل `#[props(default = "Logo")]` الخاصة بها إلى موقع نداء أبداً: فماكرو `#[component]` يعيد كتابة معاملات `String` إلى حقول `Option<String>`، فتُصيّر `alt` المحذوفة `alt=""` وتُعلَن العلامة كلا شيء — والصورة ذات alt الفارغة زخرفية. فمرّر اسماً صريحاً كلما كانت للعلامة دلالة. و`class` تُلحَق بعد صنف المكوّن نفسه، وهو مخرج الطوارئ لهامش لمرة واحدة أو خطّاف مضيف؛ والأنماط مضمّنة، فلا يستطيع المضيف إعادة تلوين الصندوق بصنف خاص به.

```hikari rust
use hikari_components::basic::image::{Logo as LegacyLogo, LogoProps as LegacyLogoProps};
rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        LegacyLogo { src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 32'%3E%3Crect width='120' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            alt: "Celestia".to_string(),
            height: 40
        }
        LegacyLogo {
            src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 32'%3E%3Crect width='120' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            alt: "Celestia".to_string(),
            class: "host-logo".to_string(),
            height: 40,
            max_width: 120
        }
    }
}
```
<!-- api:start -->
## API

### Rust

**الخصائص** — `Logo`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `src` | `String` | — | — |
| `alt` | `String` | `"Logo".to_string()` | — |
| `height` | `u32` | `40` | — |
| `max_width` | `u32` | `160` | — |
| `class` | `String` | `""` | — |

<!-- api:end -->

**اختلاف بين اسمَي `Logo`.** هذا الجدول هو مكوّن جذر الحزمة، وهو ما يُحسَم إليه `component.rust: Logo` في الصفحة. أما نظير theme فمجموعة حقوله مختلفة — `src: Option<String>` و`alt` و`size: LogoSize` و`href` و`onclick` — وهي مدرجة في [Logo](./logo.md).

## ملاحظات

- `height` و`max_width` من نوع `u32` بالبكسلات لا `Option`، فلا سبيل إلى قول «الحجم الطبيعي»: فأصغر قيمة مفيدة هي ما يناسب ارتفاع صفّ السياق. وتمرير `0` قانوني ويطوي الصندوق.
- `src` مطلوبة ولا يُفحَص مخططها — على خلاف نظير theme الذي يمرّر `href` عبر قائمة السماح في المكتبة. وقيمة `src` القادمة من حمولة خادم تقع على المضيف التحقّق منها.
- الصندوق مضمّن الستايل (`height`، و`max-width`، و`width:auto`، و`object-fit:contain`)، فورقة أنماط مضيف تريد نمط ملاءمة مختلفاً عليها تجاوز أنماط مضمّنة لا قاعدة.
- علامة Vue [HkLogo](./logo.md) هي الصيغة المفضّلة للأسطح الجديدة: أحجام مسمّاة لا بكسلات، ووجه بديل حين تغيب الصورة، ورابط `href` بقائمة سماح، وحدث `click`.
- يُبلَغ نظير theme باسم [`theme::logo::Logo`](./logo.md)؛ وهو المكوّن الذي يُختار حين يجب أن تبدو العلامة كعلامة مكتبة Vue.

## إمكانية الوصول

- العلامة `<img>` واحد اسمه `alt`. والقيمة الافتراضية المعلنة `"Logo"` لا تنجو من ماكرو المكوّن (انظر الملاحظة على `alt` أعلاه)، فـ `alt` المحذوفة تُصيّر alt فارغة وتسقط العلامة من شجرة إمكانية الوصول. فمرّر اسم المنتج كلما كان الشعار هو الشيء الوحيد الذي يسمّي ما ينظر إليه المستخدم.
- الصورة التي يفشل تحميل رابطها تعرض واجهة الصورة المعطوبة في المتصفح بحجم الصندوق؛ ولا شيء هنا يوفّر وجهاً بديلاً، وهو أحد أسباب وجود نظير theme.
- العنصر غير قابل للتركيز ولا يحمل دوراً يتجاوز دور الصورة نفسه، وهذا صحيح لعلامة تجارية زخرفية لكنه يعني أن الشعار القابل للنقر على المضيف لفّه في رابط أو زر حقيقي.

## المكوّنات ذات الصلة

- [Logo](./logo.md) — نظير علامة Vue؛ الشعار المفضّل للصفحات الجديدة، ويُبلَغ إليه بـ `theme::logo::Logo`.
- [HkIcon](./icon.md) — رمز واحد بالاسم، للعلامات التي ليست العلامة التجارية.
- [HkAvatar](./avatar.md) — فتحة الصورة التي تملك فعلاً وجهاً بديلاً.
