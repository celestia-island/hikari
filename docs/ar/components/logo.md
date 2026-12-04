---
title: Logo شعار
icon: gem
component:
  layer: layer1
  group: typography
  order: 20
  vue: HkLogo
  rust: Logo
---

# Logo شعار

`HkLogo` علامة العلامة التجارية: فتحة مربّعة مستديرة الزوايا تعرض إمّا صورة (`src`) أو وجهاً بديلاً — الحرف الأول من `alt`، أو مربّعاً مملوءاً بلون النغمة يحمل رمز الطبقات الخاص بالـ crate حين تكون `alt` فارغة. وحجمها درجة مسمّاة (`xs` … `xl`) لا عدد بكسلات أبداً، فيمكن لترويسة وشاشة بدء وتذييل أن تشترك في علامة واحدة بثلاثة أحجام دون ثلاثة أصول صور.

- الرمز الخامس في شريط أدوات أو قائمة هو [HkIcon](./icon.md)؛ أما الشعار فهو العلامة الوحيدة التي تدلّ على المنتج نفسه.
- الشعار الذي ينقل إلى الصفحة الرئيسية هو `href`: فيصبح الجذر `<a>` ويحتفظ بالصندوق نفسه.
- صفحات Rust فيها **مكوّنان** اسمهما `Logo`. وهذه الصفحة نظير علامة Vue، ويُبلَغ إليها بـ `theme::logo::Logo` — وهو ما يوضّحه النموذج أدناه باستيراد مسمّى. أما `Logo` في جذر الحزمة فمكوّن صور أقدم غير مرتبط، وهو موثّق في [Logo (legacy)](./logo-legacy.md)؛ والاثنان **ليسا** نظيرين أحدهما للآخر.

## الاستيراد

```tsx
import { HkLogo } from "@celestia-island/hikari";
```

```rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, MouseEvent
```

نظير Rust هو `theme::logo::Logo`، والبلوغ إليه من غلاف التوثيق يحتاج استيراداً مسمّى واحداً. والسبب: أن الغلاف يستورد جذر الحزمة والتمهيد استيراداً شاملاً، وكلاهما يحمل `LogoProps` — فالجذرية تخصّ [Logo (legacy)](./logo-legacy.md) (`basic::image`)، والتمهيدية تخصّ النظير. ومن ثمّ يبلّغ `Logo { … }` وحده فوق تلك الاستيرادات الشاملة بـ `` error[E0659]: `LogoProps` is ambiguous ``؛ أما `theme::Logo { … }` داخل rsx فيفشل على نحو مختلف، لأن الماكرو لا يقبل إلا معرّفاً مجرّداً.

والحلّ استيراد مسمّى، يحسم الالتباس ويُرضي الماكرو (فهو يركّب `<Tag>Props` من كتابة الوسم — `Logo` → `LogoProps` — فيجد المسمّى):

```rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, MouseEvent
```

كل مثال Rust أدناه يفتتح بذلك السطر. والتطبيق الذي يستورد الأسماء لا الاستيرادات الشاملة لا يرى التعارض أبداً.

أما التطبيق الذي لا يستورد جذر الحزمة استيراداً شاملاً فالمكوّن عنده هو:

```rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};
```

الصيغة في Rust دالة عادية هي `Logo(LogoProps { … })`؛ و`LogoSize` تحمل الدرجات الخمس وليست في التمهيد.

## الأحجام

تُسقَط خمس درجات على سجل `sizeMap`: `xs` = 1.25rem، و`sm` = 1.625rem، و`md` = 2rem (الافتراضي)، و`lg` = 3.5rem، و`xl` = 5rem. والدرجة تضبط عرض الصندوق الداخلي *وارتفاعه*؛ ويحتفظ الوجه البديل بالمربّع نفسه، فالنموذج الذي يبدّل صورة بوجه الحروف الأولية لا يعيد التخطيط أبداً.

خطوة الحسم في Vue هي `sizeMap[size] ?? sizeMap.md`، فرمز مجهول (بما في ذلك النصّ الفارغ) يُحسَم إلى `md` لا إلى طول ناقص. ويحمل نظير Rust السجل نفسه باسم `LOGO_SIZE_MAP` والحاجز `??` نفسه في `logo_size_from_str`، زائد تعدّد `LogoSize` المطبوعة (`Xs` و`Sm` و`Md` و`Lg` و`Xl`) للمستدعين الذين يفضّلون الصيغة الزمنية للتصريف.

```hikari tsx
import { HkLogo } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkLogo size="xs" alt="Celestia" />
    <HkLogo size="sm" alt="Celestia" />
    <HkLogo size="md" alt="Celestia" />
    <HkLogo size="lg" alt="Celestia" />
    <HkLogo size="xl" alt="Celestia" />
  </div>
);
```

```hikari rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};

rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        Logo { alt: "Celestia".to_string(), size: LogoSize::Xs }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Sm }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Md }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Lg }
        Logo { alt: "Celestia".to_string(), size: LogoSize::Xl }
    }
}
```

## صورة أو وجه بديل

مع `src` تكون العلامة `<img class="hk-logo-img">` بحجم `size`، وتُكتب `alt` حرفياً. وبدونها — و`src` الفارغة تُعدّ غائبة، تماماً كفحص الصدق في Vue — تكون العلامة `<div class="hk-logo-placeholder">` مملوءاً باللون الأساسي من لوحة الألوان: فيُظهر الحرف الأول من `alt` مرفوعاً إلى حروف كبيرة، أو رمز الطبقات حين لا توجد `alt`.

ويستنسخ نظير Rust ذلك التفرّع بايتاً ببايت (`has_src` هي `src` غير فارغة، فـ `None` و`Some("")` كلتاهما تأخذان الوجه البديل)، بما في ذلك رمز JSX المضمّن الذي يُصدره عبر `dangerous_inner_html` على مضيف `display:contents` حتى لا يحصل الـ SVG على صندوق إضافي.

```hikari tsx
import { HkLogo } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center", flexWrap: "wrap" };
const mark: CSSProperties = { width: "3.5rem", height: "3.5rem" };

export default () => (
  <div style={row}>
    <HkLogo size="lg" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E" alt="Celestia" />
    <HkLogo size="lg" alt="Celestia" />
    <HkLogo size="lg" />
    <HkLogo size="lg" alt="celestia" />
  </div>
);
```

```hikari rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};

rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        Logo {
            size: LogoSize::Lg,
            src: Some("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%237aa2f7'/%3E%3C/svg%3E".to_string()),
            alt: "Celestia".to_string(),
        }
        Logo { size: LogoSize::Lg, alt: "Celestia".to_string() }
        Logo { size: LogoSize::Lg }
        Logo { size: LogoSize::Lg, alt: "celestia".to_string() }
    }
}
```

يستعمل النموذج صورة `data:` مضمّنة فلا تحتاج الصفحة إلى أصل خارجي. ويُظهر الآخران التفرّع الذي يحمل الاسم: فالحرف الأول هو أول محرف مرفوعاً إلى حرف كبير (`"celestia"` → `C`)، وحين تغيب `alt` تماماً يرتدّ الوجه البديل إلى الكلمة الموطّنة «Logo» اسماً له يُنطق به.

## رابط

يجعل `href` العنصر الخارجي `<a class="hk-logo">` بدلاً من `<div class="hk-logo">`؛ والصندوق والعلامة وحدث النقر متطابقة في الحالتين، وهذا يجعل شعار ترويسة ينقل إلى الصفحة الرئيسية تغييراً من سطر واحد. ويمرّ `href` عبر قائمة السماح نفسها للمخططات التي تستعملها بقية المكتبة (`safeHref`): فـ `http(s)` و`mailto` و`tel` ومسار نسبي إلى الجذر وفقرة و`./` / `../` تمرّ دون تغيير، وأي شيء آخر — لا سيما `javascript:` — يُحيَّد إلى `#`، فيبقى المرساة قابلاً للنقر لكنه خامل. ويعيد نظير Rust استعمال النسخة المدقّقة من القائمة نفسها (`layout::nav_item::safe_href`) بدلاً من نسخة ثانية من القواعد.

```hikari tsx
import { HkLogo } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkLogo size="md" alt="Celestia" href="https://celestia.world" />
    <HkLogo size="md" alt="Celestia" href="/" onClick={() => {}} />
    <HkLogo size="md" alt="Celestia" />
  </div>
);
```

```hikari rust
use hikari_components::theme::logo::{Logo, LogoProps, LogoSize};

rsx! {
    div { style: "display:flex;gap:20px;align-items:center;flex-wrap:wrap",
        Logo { size: LogoSize::Md, alt: "Celestia".to_string(), href: Some("https://celestia.world".to_string()) }
        Logo { size: LogoSize::Md, alt: "Celestia".to_string(), href: Some("/".to_string()) }
        Logo { size: LogoSize::Md, alt: "Celestia".to_string() }
    }
}
```

## التفاعل

تُطلق العلامة `click` عند الضغط في أي مكان من الصندوق، سواء أكان رابطاً أم لا. ومع `href` تتبع الضغطة المرساة أيضاً، فالمضيف الذي يعترضها يجب أن ينادي `preventDefault` على الحدث الذي تُطلقه. ويُبلّغ نظير Rust عن الضغطة نفسها عبر `onclick` ولا يحفظ أي حالة خاصة به.

```hikari tsx
import { ref } from "vue";
import { HkLogo } from "@celestia-island/hikari";

export default () => {
  const presses = ref(0);
  return (
    <HkLogo
      size="lg"
      alt="Celestia"
      href="/"
      onClick={(event: MouseEvent) => {
        event.preventDefault();
        presses.value += 1;
      }}
    />
  );
};
```
<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `src` | `String` | `undefined` | — |
| `alt` | `String` | `""` | — |
| `size` | <code>String as PropType&lt;"xs" &#124; "sm" &#124; "md" &#124; "lg" &#124; "xl"&gt;</code> | `"md"` | — |
| `href` | `String` | `undefined` | — |

**الأحداث**

| الحدث | الحمولة |
| --- | --- |
| `click` | `MouseEvent` |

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

النموذج يكبت الانتقال ليبقى العدّ في الصفحة: فضغط العلامة يزيده بدلاً من مغادرة المستند. وهذا القسم بلا سياج Rust بالتصميم — فالعدّاد تفاعل، واللقطة الساكنة لا تستطيع تشغيله.

**اختلاف بين الصيغتين.** اقرأ هذا قبل أن تثق بجدول Rust أعلاه. `Logo` هو الاسم الوحيد في الحزمة المشترك، و`component_api` يحسم `component.rust: Logo` الخاص بالصفحة إلى مكوّن جذر الحزمة في `basic/image.rs` — أي [Logo (legacy)](./logo-legacy.md) الأقدم. فسرد الجدول حقول ذلك المكوّن (`src: String` و`alt` و`height` و`max_width` و`class`)، لا حقول النظير.

أما نظير `theme::logo` الذي توثّقه هذه الصفحة فيأخذ بنية مختلفة:

| Prop | Type | Default |
| --- | --- | --- |
| `src` | `Option<String>` | `None` — `None` أو نصّ فارغ يُصيّر الوجه البديل |
| `alt` | `String` | `""` — صورة `alt`، ونصّ الوجه البديل ومصدر الحرف الأول |
| `size` | `LogoSize` | `LogoSize::Md` — `Xs` و`Sm` و`Md` و`Lg` و`Xl` |
| `href` | `Option<String>` | `None` — يمرّ عبر `safeHref` |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` — يعيد إطلاق ضغطة المضيف |

تلك الحقول الخمسة هي ما توثّقه ترويسة النظير نفسه وما تبنيها اختباراته الوحدية؛ وسياجات هذه الصفحة لا تستطيع اختبارها (انظر [Import](#import))، فالترياق مقتبس من `packages/components/src/theme/logo.rs` لا مولَّداً. و[Logo (legacy)](./logo-legacy.md) هي الصفحة التي تملك قائمة الحقول المولَّدة أعلاه.

## إمكانية الوصول

- مع صورة، اسم العلامة هو `alt`. أبقِه قصيراً — اسم المنتج أو الموقع، لا جملة — لأن المرساة المحيطة به ترث ذلك النصّ اسماً لرابطها.
- بدون صورة، يحمل الوجه البديل `role="img"` و`aria-label` تكون `alt` حين تُعطى والارتداد الموطّن «Logo» وإلا. فـ `alt` الفارغة ما تزال تسمّي العلامة؛ ولا تجعلها زخرفية. ولإخفاء شعار نموذج من شجرة إمكانية الوصول لا تُصيّر الشعار أصلاً.
- يُظهر وجه الحرف الأول محرفاً واحداً مرفوعاً إلى حرف كبير بينما يبقى الاسم هو `alt` كاملة — فيقرأ قارئ الشاشة «Celestia» لا «C» أبداً.
- الصيغة الرابطة `<a>`، فهي في ترتيب Tab وتمنحها الورقة إطار `:focus-visible` بحلقتين. أما صيغة `<div>` فغير قابلة للتركيز؛ والشعار غير الرابط لا ينبغي أن يكون أثاثاً قابلاً للنقر، فلا تضع عليه معالج `click` كأنه زر. وإن وجب أن تكون العلامة زراً فلفّها في `<button>` حقيقي وسمِّ ذلك الزر.
- قيمة `href` تفشل مغلقة إلى `#` — فالمخطط العدائي أو الخاطئ يحوّل العلامة إلى مرساة خاملة لا تذهب إلى أي مكان، وهذا هو الفشل المقصود لقيمة لا يستطيع المكوّن الوثوق بها.

## المكوّنات ذات الصلة

- [Logo (legacy)](./logo-legacy.md) — `Logo` في جذر الحزمة: مكوّن صور أقدم يشترك في اسم هذه الصفحة في Rust وليس نظيراً لها.
- [HkIcon](./icon.md) — أساس الرموز لكل علامة ليست العلامة التجارية.
- [HkAvatar](./avatar.md) — صورة الهوية بفكرة الوجه البديل نفسها، بحجم مناسب لشخص.
- [EmptyState](./empty-state.md) — حيث تجلس العلامة عادةً فوق الدعوة.
