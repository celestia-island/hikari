---
title: صفحة خطأ
icon: octagon-x
component:
  layer: layer3
  group: status-feedback
  order: 90
  vue: HkErrorLanding
  rust: ErrorLanding
---

# ErrorLanding صفحة خطأ

`HkErrorLanding` هي بطاقة الخطأ الوحيدة في العائلة. إنها ترسم أيقونة نبرة، ورمز الخطأ السلكي و/أو حالة HTTP حبّاتٍ، وعنواناً رئيسياً، ووصفاً، ولوح تفاصيل خام مفتوحاً دائماً، وصف إجراءات — إما كصفحة تملأ منفذ العرض (`variant="page"`، الافتراضية) أو كبطاقة مضمّنة في التدفق تملأ المنطقة التي التقطتها (`variant="inline"`).

- استخدم `page` لصفحة خطأ مستقلة أو استحواذ على مستوى المسار؛ واستخدم `inline` حين تسكن البطاقة داخل لوح — و[ErrorBoundary](./error-boundary.md) هو العميل المدمج.
- البطاقة للعرض وحده وللتركيب عن المسار: إنها لا تلمس أي موجّه، فيستطيع أن يركّبها في آنٍ طبقة فوق تطبيق SPA، وحوار، وصفحة خطأ مُصيَّرة على الخادم.
- كل ما يترجمه المضيف عادةً يصل مترجَماً مسبقاً (`title` و`description`)، والإجراءات المدمجة تستمدّ كلماتها من المضيف أيضاً؛ فالمكوّن لا يترجم إلا وسومه الخاصة.

و`ErrorLanding` هو نظير Rust، في وحدة `theme` الخاصة بالحزمة.

## الاستيراد

```tsx
import { HkErrorLanding, type HErrorTone, type HErrorLandingVariant } from "@celestia-island/hikari";
```

```rust
// The mirror lives in the crate's `theme` module, not at its root.
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingTone, ErrorLandingVariant};
```

استيراد Rust يجب أن يُسمّى: فقائمة `pub use theme::{ … }` في جذر الحزمة تسرد واجهة السمة لا هذه البطاقة، فيترك `use hikari_components::*` وحده `ErrorLanding` غير محلولة، ولا يُحلَّل `rsx! { theme::ErrorLanding { … } }` (فكتلة المكوّن في `rsx!` تأخذ معرّفاً لا مساراً). وقد فُحص الأمران أمام البوّابة. وكشقيقه، يأخذ النظير بنية خصائص، فيصيّره السياج `{ErrorLanding(ErrorLandingProps { … })}`.

## Page وinline، وإطار التفاصيل القائم

`variant` هي `"page"` (خلفية تملأ منفذ العرض — لصفحات الخطأ المستقلة والطبقات) أو `"inline"` (بلا خلفية؛ فالبطاقة تملأ ارتفاع منطقة مضيفها بدل منفذ العرض، فتنتمركز البطاقة نفسها داخل أي لوح التقطها).

و`fill` ذات معنى في `inline` وحدها، والمكوّن يفرض ذلك: تُضاف فئة `is-fill` حين تكون `fill` صحيحة **و**الصيغة inline، محاكاةً للاختبار المركّب في Vue. و`fill` تعيد إجلاس البطاقة منطقةً متقلّصة في لوح مرن ذي ارتفاع محدّد: تنمو في المساحة المتبقية وتضغط إطار تفاصيلها إلى حدّ أدنى، فبطاقة أطول من لوحها لا تدفع الصفحة إلى التمرير أبداً. وعلى المضيف أن يُوفي طرفه من هذا التعاقد بنسق البطاقة ابنَاً مرناً له ارتفاع محدّد.

لوح التفاصيل لا يتنفّس مع محتواه أبداً: إنه **إطار قائم ثابت** (الأكبر بين 9rem ونحو 20vh)، وطيّ عقدة JSON أو فتحها إنما يغيّر ما يُصيَّر داخله. والتتبّع الطويل يتمرّر داخل الإطار بدل أن يمدّ البطاقة. وهذا رجوع بقرار مقصود — فالإطار المحتضن لمحتواه كان يجعل بطاقة الخطأ كلها تنقز بين حالتي الطيّ على الهاتف.

```hikari tsx
import { HkErrorLanding } from "@celestia-island/hikari";

export default () => (
  <div style={{ height: "420px", overflow: "hidden", border: "1px solid #ccc", borderRadius: "8px" }}>
    <HkErrorLanding
      variant="inline"
      title="This page could not be loaded"
      description="The route answered with a malformed payload. Nothing was changed on your side."
      code="invalid_payload"
      status={422}
      copyText={"invalid_payload\n\nThe route answered with a malformed payload."}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingVariant};
rsx! {
    div { style: "height:420px;overflow:hidden;border:1px solid #ccc;border-radius:8px",
        {ErrorLanding(ErrorLandingProps {
            variant: ErrorLandingVariant::Inline,
            title: "This page could not be loaded".to_string(),
            description: "The route answered with a malformed payload. Nothing was changed on your side.".to_string(),
            code: "invalid_payload".to_string(),
            status: Some(422),
            copy_text: "invalid_payload\n\nThe route answered with a malformed payload.".to_string(),
            ..Default::default()
        })}
    }
}
```

صيغة `page` مؤطَّرة هنا بقصد: فهي تملك منفذ العرض كله، ونسخة غير مؤطَّرة في مسرح مستند سترسم على الصفحة كلها.

## النبرات والحبّات وإجراء النسخ

`tone` هي `"error"` (الافتراضية) أو `"warning"` أو `"info"`. وهي توجّه الأيقونة (`TriangleAlert` للخطأ والتحذير، و`Info` للمعلومات)، وصنف الجذر `is-{tone}`، و— وهذا هو الجزء السهل تفويته — **صيغة شعار حبّة الرمز**، فيتكلّم الحبّة والأيقونة وطلاء البطاقة بالخطورة نفسها دائماً.

تُصيَّر `code` شعاراً أحادي المسافة `sm` يحمل صنف الصفحة الخاص `__code`؛ وتُصيَّر `status` شعاراً أحادي المسافة باهتاً يقرأ `HTTP {status}`. ويجوز غياب كل منهما؛ وحين يغيب كلاهما لا صف بيانات وصفية البتة. والسلسلة الفارغة في `code` تعدّ غائبة — فتُحذف الحبّة ولا تُصيَّر فارغة أبداً.

إجراء النسخ المدمج هو المعيار في التصميم: مرّر `copyText` (معلومات الخطأ الكاملة التي يريدها المضيف في الحافظة) فتضع البطاقة زر "نسخ تفاصيل الخطأ" **أول** إجراء، يساراً لكل ما تصيّره فتحة `actions`. و`copyText` الفارغة تعطّله. تشغّل Vue مسار الحافظة المشترك مع التنبيه العابر، ولا ينقلب نص الزر إلى "Copied" أبداً — فالتنبيه العابر هو التغذية الراجعة الوحيدة. و`copyLabel` تجاوز الصياغة.

`[D]` نظير Rust لا حافظة لديه: الزر يُطلق `on_copy`، ويؤدي المضيف الكتابة ويملك كل تغذية راجعة، ويبقى الوسم والرمز ثابتين لأنه لا حالة "منسوخ" تُماثَل.

```hikari tsx
import { HkErrorLanding } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={stack}>
    <div style={{ height: "260px", overflow: "hidden" }}>
      <HkErrorLanding variant="inline" tone="info" title="Signed out" description="Your session ended in another tab." code="session_ended" />
    </div>
    <div style={{ height: "260px", overflow: "hidden" }}>
      <HkErrorLanding variant="inline" tone="warning" title="Quota almost spent" description="This workspace has used 92% of its monthly quota." status={429} copyText="HTTP 429 quota" />
    </div>
  </div>
);
```

```hikari rust
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingTone, ErrorLandingVariant};
rsx! {
    div { style: "display:grid;gap:16px",
        div { style: "height:260px;overflow:hidden",
            {ErrorLanding(ErrorLandingProps {
                variant: ErrorLandingVariant::Inline,
                tone: ErrorLandingTone::Info,
                title: "Signed out".to_string(),
                description: "Your session ended in another tab.".to_string(),
                code: "session_ended".to_string(),
                ..Default::default()
            })}
        }
        div { style: "height:260px;overflow:hidden",
            {ErrorLanding(ErrorLandingProps {
                variant: ErrorLandingVariant::Inline,
                tone: ErrorLandingTone::Warning,
                title: "Quota almost spent".to_string(),
                description: "This workspace has used 92% of its monthly quota.".to_string(),
                status: Some(429),
                copy_text: "HTTP 429 quota".to_string(),
                ..Default::default()
            })}
        }
    }
}
```

## التفاصيل والإجراءات وتعاقد الوسم

الفتحة الافتراضية **هي** لوح التفاصيل الخام: حين يوفّرها المضيف تصيّر البطاقة الإطار القائم بوسم "Raw error details" فوق محتوى الفتحة. ومن غير الفتحة لا كتلة تفاصيل البتة. والمضيفون يصيّرون هناك عادةً [JsonTree](./json-tree.md).

تُصيَّر فتحة `actions` بعد زر النسخ المدمج، داخل صف يكون `aria-live="polite"`. ويظهر الصف حين توجد الفتحة **أو** تكون `copyText` غير فارغة، فبطاقة النسخ وحدها تحصل على صفها. وتُصيَّر فتحة `brand` في أعلى البطاقة تماماً، فوق الأيقونة، بلا غلاف خاص بها.

ثمة ثلاثة وسوم للمكوّن نفسه تُترجَم من الحزمة: العنوان الرئيسي الافتراضي ("Something went wrong" حين تكون `title` فارغة — اختبار صدق القيمة، فـ`title: ""` يعود إلى الافتراضي)، ووسم التفاصيل، ووسم زر النسخ. وكل ما عدا ذلك — بما فيه `description` — يؤخذ كما كُتب.

`[D]` ثمة اختلافان في النظير جديران بالمعرفة قبل التنسيق: مجموعة الأيقونات المضغوطة لا تحوي رمز `Braces` ولا `Copy` من lucide، فوسم التفاصيل يركب `MdiIcon::Code` وزر النسخ يركب `MdiIcon::ContentCopy`؛ وشريط التمرير المتراكب الذي تربطه بطاقة Vue بلوح التفاصيل على المحورين لا نظير له في Rust — فاللوح يتمرّر مع ذلك (`overflow: auto` من الورقة)، والمفقود هو الإبهام المرسوم وحده.

```hikari tsx
import { HkErrorLanding, HkButton, HkJsonTree } from "@celestia-island/hikari";

export default () => (
  <div style={{ height: "420px", overflow: "hidden" }}>
    <HkErrorLanding
      variant="inline"
      title="The export failed"
      description="Two of nine pages could not be rendered."
      code="partial_export"
      copyText={"partial_export\n\nTwo of nine pages could not be rendered.\n\npage 3: timeout\npage 7: malformed table"}
      v-slots={{
        default: () => (
          <HkJsonTree
            ariaLabel="export error details"
            value={{ code: "partial_export", pages: [3, 7] }}
          />
        ),
        actions: () => <HkButton size="sm" variant="secondary">Retry export</HkButton>,
      }}
    />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ErrorLanding, ErrorLandingProps, ErrorLandingVariant};
rsx! {
    div { style: "height:420px;overflow:hidden",
        {ErrorLanding(ErrorLandingProps {
            variant: ErrorLandingVariant::Inline,
            title: "The export failed".to_string(),
            description: "Two of nine pages could not be rendered.".to_string(),
            code: "partial_export".to_string(),
            copy_text: "partial_export\n\nTwo of nine pages could not be rendered.".to_string(),
            children: Some(rsx! {
                JsonTree {
                    aria_label: Some("export error details".to_string()),
                }
            }),
            actions: Some(rsx! {
                Button { size: ButtonSize::Sm, variant: ButtonVariant::Secondary, "Retry export" }
            }),
            ..Default::default()
        })}
    }
}
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `title` | `String` | `""` | — |
| `description` | `String` | `""` | — |
| `code` | `String` | `""` | — |
| `status` | `Number` | `undefined` | — |
| `copyText` | `String` | `""` | — |
| `copyLabel` | `String` | `""` | — |
| `tone` | `String as PropType<HErrorTone>` | `"error"` | — |
| `variant` | `String as PropType<HErrorLandingVariant>` | `"page"` | — |
| `fill` | `Boolean` | `false` | — |

### Rust

**الخصائص** — `ErrorLanding`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Pre-translated headline; empty falls back to the bundle default. |
| `description` | `String` | `""` | Pre-translated secondary text; newlines render as line breaks (the sheet's `white-space: pre-line`). |
| `code` | `String` | `""` | Wire error code chip (e.g. `unknown_provider`); empty omits the chip. |
| `status` | `Option<i32>` | `None` | HTTP status chip (e.g. 400); `None` omits the chip. |
| `copy_text` | `String` | `""` | Full error info the built-in copy action hands to the host (empty disables the action). |
| `copy_label` | `String` | `""` | Wording override for the built-in copy button; empty uses the bundle. |
| `tone` | `ErrorLandingTone` | `ErrorLandingTone::Error` | Visual severity (Vue default `error`). |
| `variant` | `ErrorLandingVariant` | `ErrorLandingVariant::Page` | Layout variant (Vue default `page`). |
| `fill` | `bool` | `false` | Fill seating — grow into a definite-height flex pane and let the details frame compress (inline variant only, like Vue). |
| `brand` | `Option<Element>` | `None` | Brand slot content, rendered at the card's top edge. |
| `children` | `Option<Element>` | `None` | The raw-details slot (Vue: the default slot — hosts render a JSON tree there). |
| `actions` | `Option<Element>` | `None` | Host action buttons, seated AFTER the built-in copy action. |
| `on_copy` | `Option<EventHandler<()>>` | `None` | The built-in copy verb — the host performs the actual clipboard write AND owns all copy feedback (see the header deltas). |

<!-- api:end -->

## إمكانية الوصول

- العنوان الرئيسي `h1`. وصيغة `inline` هي التي تنتهي عادةً متداخلة في صفحة لها `h1` من قبل، فتُضيف هناك عنواناً أعلى ثانياً — تفقّد المخطّط حين تجلس البطاقة داخل لوح.
- أيقونة النبرة داخل `div` يحمل `aria-hidden="true"`، فتحمل الخطورة فئة `is-{tone}` ولون الحبّة لا وسم — فيسمع مستخدم قارئ الشاشة نص الرمز لا كلمة "error".
- حبّات الرمز والحالة شعارات، أي نصّ؛ وسمة `data-mono` أحادية المسافة للعرض. ولا `aria-live` عليها، فتغيّر الحالة في بطاقة مركَّبة سابقاً لا يُعلَن.
- صف الإجراءات `aria-live="polite"`، وهذا ما يجعل تأكيد النسخ أو إجراءً مضافاً حديثاً مُعلَناً. لاحظ أن وسم زر النسخ نفسه لا يتغيّر أبداً؛ والإعلان، إن وُجد، هو تنبيه المضيف العابر.
- الوصف المكتوب بأسطر جديدة تصيّره الورقة بـ`white-space: pre-line`، فيحفظ تشخيص متعدد الأسطر فواصل أسطره على الشاشة؛ وتبقى التقنيات المساعدة تقرأه كتلة نصّ واحدة.
- لوح التفاصيل منطقة تمرير ثابتة الارتفاع بلا `tabindex`: فمستخدم لوحة المفاتيح يبلغ محتواه فقط عبر العناصر القابلة للتركيز في المحتوى نفسه، ومستخدم بلا فأرة لا يستطيع تمرير تتبّع لا يحوي مثل هذه العناصر. والوسم فوقه `aria-hidden`، فلا اسم معلَن للوح نفسه.
- تربط Vue شريط التمرير المتراكب الخاص بالعائلة باللوح على المحورين. أما بطاقة Rust فتتمرّر بلا إبهام مرسوم: سلوك اللوح في لوحة المفاتيح وقارئ الشاشة هو نفسه، والمفقود هو الأداة المرئية وحدها.

## المكوّنات ذات الصلة

- [ErrorBoundary](./error-boundary.md) — حارس الانهيار المضمّن الذي يصيّر هذه البطاقة في صيغتها inline.
- [ErrorReportingOverlay](./error-reporting-overlay.md) — الاستحواذ على منفذ العرض كله المبني على هذه البطاقة.
- [JsonTree](./json-tree.md) — المحتوى المعتاد للوح التفاصيل الخام.
- [Badge](./badge.md) — الشعار الذي يُصيَّر به الرمز والحالة.
