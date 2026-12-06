---
title: موافقة ملفات تعريف الارتباط
icon: cookie
component:
  layer: layer3
  group: onboarding-system
  order: 70
  vue: HkCookieConsent
  rust: CookieConsent
---

# CookieConsent موافقة ملفات تعريف الارتباط

`HkCookieConsent` هو إشعار الكوكيز الأصغر المطابق لـ GDPR: سطر نصّي صغير مع فعل قبول، يظهر مرة واحدة حتى يقبل الزائر، وبعد ذلك لا يبقى إلا رمز كوكي صغير جداً كعلامة إقرار. وهو اللافتة كلها — فلا حوار تفضيلات، ولا قائمة فئات، ولا محرّر سياسات.

`CookieConsent` هو نظير هذا الإشعار في Rust، لكنه **متحكَّم فيه**: فحيث تقرأ Vue `localStorage` وتخمّن المنطقة الزمنية، تأخذ صيغة Rust `visible` / `accepted` كخصائص، وتبلّغ عن كل اختيار عبر دالة استدعاء.

- استعن به حين يحتاج النشر إلى سطر موافقة لا أكثر. أما سطح إدارة الموافقة الفعلي — الفئات والمفاتيح ووثيقة سياسة محفوظة — فهو حوار المضيف نفسه؛ بل إن صيغة Rust تحجز فعلاً اسمه `customize` له.
- الإشعار ليس تنبيهاً عابراً ولا حواراً ولا منطقة لافتة في تخطيط الصفحة: إنه `span` مضمّن، والمضيف يقرّر أين يقعد.
- ظهور الإشعار يعتمد فعلاً على الوقت في جانب Vue — فهو يُقرَّر عند التركيب، من التخزين والمنطقة الزمنية — فاقرأ "بوابة أوروبا" أدناه قبل ربطه في تذييل صفحة.

## الاستيراد

```tsx
import { HkCookieConsent } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CookieConsent
use hikari_components::prelude::*; // CookieConsentProps, rsx!, VNode
```

`HkCookieConsent` **لا تأخذ أي خصائص إطلاقاً** وترسم من حالتها الخاصة. أما صيغة Rust فتأخذ الحالة نفسها كخصائص — `visible` و`accepted` و`text` وتجاوزات التسميات الثلاثة — زائد ثلاثة ردود نداء: `on_accept` و`on_reject` و`on_customize`.

## بوابة أوروبا، ومفتاح التخزين

تقرّر Vue كل شيء عند التركيب:

1. تقرأ `localStorage["hikari-cookies-accepted"]` وتعدّ السلسلة `"1"` بالضبط مقبولاً سلفاً؛
2. وإن لم يكن مقبولاً، تقرأ `Intl.DateTimeFormat().resolvedOptions().timeZone` وتُظهر الإشعار فقط حين يبدأ اسم المنطقة بـ `"Europe/"`؛
3. وعند القبول تكتب `"1"` إلى المفتاح نفسه، وتقلب علم القبول المحلي وتُخفي الإشعار.

وخارج `Europe/*` لا يُرسم شيء إطلاقاً، ولا يُكتب شيء. والمفتاح من نطاق hikari الخاص (`hikari-cookies-accepted`)؛ أما الأصل القديم في plana فكان يستخدم `plana-cookies-accepted`، فالمضيف المنتقل من الطبقة القديمة يبدأ غير قابلٍ للقبول مرة واحدة.

`[D]` صيغة Rust لا تفعل شيئاً من ذلك: يصل `visible` و`accepted` كخصائص، والمضيف يملك التخزين واختبار أوروبا وقرار السياسة. وهذا ما يجعل الإشعار قابلاً للرسم بلا متصفح. وللبوابة قاعدة ترتيب واحدة تستحق الاستيعاب — **القبول يتقدّم على الظهور**: فالمضيف الذي يترك `visible: true` بعد القبول يطوي الإشعار إلى العلامة على أي حال.

```hikari tsx
import { HkCookieConsent } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "8px" }}>
    <HkCookieConsent />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px",
        CookieConsent { visible: true }
        CookieConsent {
            visible: false,
            accepted: true,
        }
    }
}
```

بطاقة TSX صادقة بشأن البوابة: على جهاز لا تكون منطقته الزمنية من `Europe/*`، ومع مفتاح تخزين غير مضبوط، لا يرسم المكوّن المركَّب شيئاً. أما بطاقة Rust فترسم دائماً — الإشعار ثم رمز الإقرار — لأن الحالتين مُرِّرتا كخصائص.

## أنماط الرسم الثلاثة

للمكوّن ثلاثة مخارج بالضبط، تُختار من العلمين:

| النمط | الأعلام | المخرج |
| --- | --- | --- |
| مخفي | `visible: false`, `accepted: false` | لا شيء إطلاقاً |
| إشعار | `visible: true`, `accepted: false` | `span.s-cookie-consent` بالنص والأفعال |
| مقبول | `accepted: true` | رمز الكوكي وحده، بحجم 12px، باهت |

نمط الإشعار في Vue هو طفل نصّي واحد وزر واحد: نص الحزمة "This site uses cookies" وزر قبول مسمّى "OK". وكلاهما داخل `<span>` واحد، فيستطيع الإشعار أن يقعد في سطر تذييل أو شريط حالة دون أن يكسر التدفق — فهو ليس لافتة موضعية.

علامة القبول هي `svg.s-cookie-consent-icon`، مرسومة بـ `opacity: 0.5` بلون النجاح و`cursor: default`. وهي تُعلن الإقرار ولا تفعل شيئاً عند النقر عليها.

```hikari tsx
import { HkCookieConsent } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <p>Footer line above the notice:</p>
    <HkCookieConsent />
    <p>Footer line below the notice.</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        p { "Footer line above the notice:" }
        CookieConsent { visible: true, text: Some("This site uses cookies".to_string()) }
        p { "Footer line below the notice." }
    }
}
```

## القبول والرفض والتخصيص

تشحن Vue **فعلاً واحداً**: القبول. أما صيغة Rust فتشحن ثلاثة، لأن لافتة موافقة بلا مسار رفض ليست — جدلاً — لافتة موافقة:

- `accept` يُرسم دائماً؛
- `reject` يُرسم دائماً؛
- `customize` يُرسم **فقط** حين يكون `on_customize` موصولاً — فزر غير موصول سيكون ميتاً.

والثلاثة ترتدي الصنف نفسه `.s-cookie-consent-ok` (والورقة تعرّف صوت إجراء نصّي واحداً بالضبط: خلفية شفافة، وحبر رئيسي، وخط نصف غامق)، ويُفرَّق بينها بـ `data-action` (`accept` / `reject` / `customize`). ولا يُبتكر صنف جديد للأفعال الإضافية — فزر رفض بلا نمط سيكون عنصر تحكّم غير مرئي. وترتيب الرسم: الرفض، ثم القبول، ثم التخصيص.

كل تسمية ونص الإشعار يعودان افتراضياً إلى حزمة الحزمة البرمجية ويمكن تجاوزهما لكل خاصية. ومضيف Rust الذي يريد تدفّق *تفضيلات* يوصّل `on_customize`، ويفتح حواره الخاص، ويكتب النتيجة في `accepted` / `visible` بنفسه — لأن النظير لا يحفظ أي حالة.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:32rem",
        CookieConsent {
            visible: true,
            accept_label: Some("Accept all".to_string()),
            reject_label: Some("Reject all".to_string()),
        }
        CookieConsent {
            visible: true,
            customize_label: Some("Preferences".to_string()),
            on_customize: Some(event_handler(move |()| {})),
        }
        CookieConsent {
            visible: true,
            accepted: true,
        }
    }
}
```
<!-- api:start -->
## API

### Vue

### Rust

**الخصائص** — `CookieConsent`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `visible` | `bool` | `false` | The notice is on stage (Vue: the local `show` ref, promoted to a prop). |
| `accepted` | `bool` | `false` | The visitor already chose (Vue: the local `accepted` ref; the host persists it). |
| `text` | `Option<String>` | `None` | Notice copy override; unset keeps the bundle's text. |
| `accept_label` | `Option<String>` | `None` | Accept verb label override (Vue's default is "OK"). |
| `reject_label` | `Option<String>` | `None` | Reject verb label override (wave addition, see the header). |
| `customize_label` | `Option<String>` | `None` | Customize verb label override (rendered only when `on_customize` is wired). |
| `on_accept` | `Option<EventHandler<()>>` | `None` | The visitor consented. |
| `on_reject` | `Option<EventHandler<()>>` | `None` | The visitor refused the optional categories. |
| `on_customize` | `Option<EventHandler<()>>` | `None` | The visitor asked for the preferences surface (host-side dialog). |

<!-- api:end -->

أول إشعارين لا يختلفان إلا بفعل التخصيص؛ والثالث هو البطاقة نفسها في نمط القبول، وهذا بالضبط شكل مسار الانهيار ثم العودة (القبول يتغلّب على `visible: true` متقادم).

## إمكانية الوصول

- نمط الإشعار نصّ يتبعه عناصر `<button type="button">` حقيقية: فالأفعال قابلة للوصول بلوحة المفاتيح بترتيب القراءة، وتحمل تسميتها المرئية كاسمها الذي تقرؤه التقنيات المساعدة. وأزرار Rust تضبط `type="button"` صراحةً، فالإشعار المركَّب داخل `<form>` لا يصير مُرسِلاً عرضياً أبداً.
- **لا منطقة حيّة ولا دور لافتة**. يظهر الإشعار حين يركّبه المضيف، ولا تصل إليه قارئة الشاشة إلا بالتنقّل إليه. والمضيف الذي عليه الإعلان عنه ينبغي أن يركّبه داخل منطقة حيّة مهذّبة خاصة به.
- علامة القبول رمز SVG بـ `aria-hidden="true"`، فيفقد مستخدم قارئة الشاشة الإشعار كلّه بعد القبول — فلا نصّ "تم قبول الكوكيز" في أي مكان.
- لون الإشعار `rgb(var(--color-muted))` عند `--text-2xs` (0.625rem): أصغر درجة في سلّم الأحجام، بحبر باهت. إنه حاشية قانونية، لا شيء يُتوقّع من الزائر قراءته بنظرة خاطفة.
- حلقة التركيز على زر القبول صريحة (`outline: 2px solid`، بإزاحة 2px)؛ وفعلا الرفض والتخصيص يتشاركان الصنف ومن ثمّ الحلقة.
- لا شيء يحصر التركيز ولا شيء يحوِّل الحوار، فلا يمنع الإشعار الصفحة أبداً — يستطيع الزائر تجاهله ومواصلة عمله.

## المكوّنات ذات الصلة

- [AuthScreen](./auth-screen.md) — هيكل صفحة المصادقة، الذي يحمل تذييله سطور الالتزام في النشر بالطريقة نفسها.
- [Alert](./alert.md) — مكوّن الرسالة المضمّنة، حين يحتاج الإشعار إلى أيقونة ونبرة.
