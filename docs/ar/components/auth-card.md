---
title: بطاقة المصادقة
icon: id-card-lanyard
component:
  layer: layer3
  group: auth-identity
  order: 10
  vue: HkAuthCard
  rust: AuthCard
---

# AuthCard بطاقة المصادقة

`HkAuthCard` هو الصدَف الذي يُرسم فيه كل سطح تسجيل دخول في Celestia: ترويسة موسّطة (شعار اختياري، والعنوان، وعنوان فرعي اختياري) فوق متن نموذج في عمود، وشريط تذييل اختياري للصفوف التي تجلس تحت النموذج — تذكّرني، والموافقة على بروتوكول، ورابط "إنشاء حساب". وهو يملك إطار البطاقة والانتقال السلس للارتفاع، لا أي حقل أبداً.

و`AuthCard` هو نظير Rust لذلك الصدَف، في `hikari_components::auth` (يُبلغ من جذر الـ crate، على خلاف نظائر `theme::`).

- استعمله حين يكون السطح *هو* نموذجاً: تسجيل الدخول، والتسجيل، وإعداد التشغيل الأول. أما شاشة بلا نموذج — شاشة تتابع، أو تبادل رد نداء، أو صفحة نجاح نهائية — فهي [AuthHandoff](./auth-handoff.md)، وهي ترسم قواعد `.s-auth-card` نفسها داخل [AuthScreen](./auth-screen.md).
- البطاقة إطار، لا نظام نماذج: فالحقول وأشرطة التحقق وزر الإرسال ترميز المضيف، وتخطيط فتحات البطاقة هو العقد كله (ترويسة / متن / تذييل، كما هو موصوف أدناه).
- والبطاقة لا تشحن **أي ورقة أنماط خاصة بها**. فمقاييسها هي مفردات `s-*` الخاصة بالمصادقة في `packages/vue/src/styles/admin-tokens.scss`؛ والمضيف الذي يرسم الشكل الـ Rust عليه تحميل طبقة زخرفة `vue-admin-tokens` كي تُرسم البطاقة إطلاقاً.

## الاستيراد

```tsx
import { HkAuthCard } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AuthCard
use hikari_components::prelude::*; // AuthCardProps, rsx!, VNode
```

الشكل الـ Rust دالة عادية، `AuthCard(AuthCardProps { … })`؛ وداخل `rsx!` شكل العنصر `AuthCard { … }`. والفتحات الأربع تُقابَل واحدة بواحدة: ففتحة `logo` في Vue هي `logo`، والفتحة الافتراضية هي `children` (ولها افتراض، فهي `Element` مجرّدة — اكتب `children: rsx! { … }`، لا `Some(…)`)، و`footer` هي `footer`، وهي `Option<Element>`، فتلك تأخذ `Some(rsx! { … })`.

## الإطار، وما تناله كل فتحة

الجذر غلاف، `div.s-auth-card-height`، حول `div.s-auth-card` — والغلاف موجود لعقد الارتفاع الموصوف في القسم التالي ولا شيء غيره. وداخل البطاقة الصفوف ثابتة: `div.s-auth-header` (الشعار، و`h1.s-auth-title`، و`p.s-auth-subtitle` فقط حين يكون العنوان الفرعي غير فارغ)، و`div.s-auth-form` للمتن، و`div.s-auth-footer` حين تُعطى فتحة تذييل.

و`footer` **عمود** flex مقاس على أوسع صفوفه وموسّط في البطاقة: فكل طفل فتحة صفّه هو، والصفوف تتشارك حافة يسرى واحدة. والصف الذي يجب أن يُقرأ سطراً واحداً يجب أن يكون عنصراً طفلاً واحداً — فالطفلان في المستوى الأعلى لا يتشاركان سطراً أبداً. وكتلة `methods` المتقاعدة بين النموذج والتذييل زالت (فاختيار الطريقة يعيش في مجموعة مقاطع التدفّق، لا في صفوف مرصوصة تحت نموذج).

وحد العرض خاصية مخصّصة واحدة، `--hk-auth-card-max-width` (بديلها `28rem`): اضبطها على أي سلف لتحدّ كل أسطح المصادقة دفعةً واحدة.

```hikari tsx
import { HkAuthCard, HkButton, HkCheckbox, HkInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const field: CSSProperties = { display: "grid", gap: "12px" };
const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center" };

export default () => (
  <HkAuthCard
    title="Sign in"
    subtitle="Continue to your workspace"
    v-slots={{
      logo: () => <span style={{ fontWeight: "700" }}>Celestia</span>,
      default: () => (
        <div style={field}>
          <HkInput label="Email" type="email" placeholder="you@example.com" />
          <HkButton variant="primary" block>Continue</HkButton>
        </div>
      ),
      footer: () => [
        <span style={row}>
          <HkCheckbox modelValue={false} label="Remember me" />
        </span>,
        <a href="#reset">Forgot your password?</a>,
      ],
    }}
  />
);
```

```hikari rust
rsx! {
    AuthCard {
        title: "Sign in".to_string(),
        subtitle: Some("Continue to your workspace".to_string()),
        logo: Some(rsx! { span { style: "font-weight:700", "Celestia" } }),
        children: rsx! {
            div { style: "display:grid;gap:12px",
                Input {
                    label: Some("Email".to_string()),
                    input_type: Some("email".to_string()),
                    placeholder: Some("you@example.com".to_string()),
                }
                Button { variant: ButtonVariant::Primary, block: true, "Continue" }
            }
        },
        footer: Some(rsx! {
            span { style: "display:flex;gap:8px;align-items:center",
                Checkbox { checked: false, label: Some("Remember me".to_string()) }
            }
            a { href: "#reset", "Forgot your password?" }
        }),
    }
}
```

## عقد الانسياب السلس للارتفاع

محتوى البطاقة يقوده المستهلك — تبويبات قنوات تبدّل المتون، وأشرطة تحقق تظهر، وتبديل لغة يعيد تدفّق التسميات — وإلا لانطوى ارتفاعها بين تخطيطين. والغلاف يملك `height` صريحاً ويُحرِّك نحوه نحو ارتفاع البطاقة الطبيعي:

- **عند التركيب**: يهيّئ الغلاف ارتفاعه من `offsetHeight` بينما حالة التحريك مستحيلة، فلا يتحرّك الرسم الأول أبداً؛
- و`ResizeObserver` على البطاقة (لا الغلاف) يُطلَق عند تغيّر يقوده المحتوى؛ والتغيّرات تحت 1px تُتجاهل كي لا تبدأ ضجيج التقريب دورةَ حركة؛
- والتغيّر الحقيقي يضيف `s-auth-card--measuring` — الموضع الوحيد الذي يُطبَّق فيه `overflow: hidden` — ثم يعيد كتابة الارتفاع، ويُحرِّك انتقال CSS الغلاف؛
- والقص يُحرَّر عبر `transitionend` الخاص بالغلاف (`propertyName === "height"`) وإن لم يصل فبمؤقّت احتياطي 450ms. وبين الحركات لا تحمل البطاقة أي قص، فلا يُقطَع ظلها وحلقات تركيزها ومنبثقاتها عند السكون أبداً؛
- و`prefers-reduced-motion: reduce` يعطّل الانتقال، فيكتب المراقب الارتفاع مباشرةً **دون** فتح نافذة قياس (فالقص المحتفَظ به للمؤقّت الاحتياطي كان سيقطع الظل بلا حركة تحجبه).

و`smoothHeight: false` ينسحب كلياً: فالغلاف ما زال يُرسم (فشكل DOM يبقى مستقراً) لكن لا نمط ارتفاع ولا مراقب ولا مستمعات تُنصَّب. والخاصية تُقرأ **مرة واحدة عند التركيب** — فالقلبات وقت التشغيل تُتجاهل، فأعِد التركيب بـ `:key` مغيّر لتطبيق قيمة جديدة. وبلا `ResizeObserver` يتدهور المكوّن بالطريقة نفسها.

`[D]` يقبل الـ Rust `AuthCard` الخاصية `smooth_height` وهي **خاملة**: فلا نظير له اقتران المرجع والمراقب لكل عنصر، فلا يُهيَّأ ارتفاع وتنطبق تغيّرات الارتفاع فجأةً. وغلاف `.s-auth-card-height` ما زال يُرسم، فتظل محددات المضيف التي تسمّي `.s-auth-card` كطفل مباشر عاملة، وتبقى حركة الورقة وانسحاب الحركة المخفّضة غير ضارّين بدون ذلك.

```hikari tsx
import { HkAuthCard } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "16px" }}>
    <HkAuthCard title="Animated" subtitle="The wrapper tracks the natural height">
      <p>Short body.</p>
    </HkAuthCard>
    <HkAuthCard smoothHeight={false} title="Static" subtitle="Height changes snap">
      <p>Short body.</p>
    </HkAuthCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        AuthCard {
            title: "Animated".to_string(),
            subtitle: Some("The wrapper tracks the natural height".to_string()),
            children: rsx! { p { "Short body." } },
        }
        AuthCard {
            title: "Static".to_string(),
            subtitle: Some("Height changes snap".to_string()),
            smooth_height: false,
            children: rsx! { p { "Short body." } },
        }
    }
}
```

## حدود العرض: خاصية واحدة، ثلاثة إعدادات

ينشر Vue الحد **كخاصية مخصّصة فقط**. ويضيف الشكل الـ Rust `max_width`، وهي تأخذ `sm` (22rem)، أو `md` (المرجعية `28rem`)، أو `lg` (36rem)، أو أي قيمة `max-width` في CSS تُمرَّر حرفياً؛ والنظير يحسم الإعداد وينشر `--hk-auth-card-max-width` نفسها مضمّنةً على الغلاف، فيبقى الغلاف والبطاقة على رقم واحد بالبناء. و`max_width` الفارغة أو المكوّنة من فراغات تُعدّ غير مضبوطة: فلا تُصدر سمة `style` إطلاقاً وتحكم الورقة باحتياطها `28rem` — وهو الشكل نفسه عندما يضبط Vue الخاصية على لا شيء.

و`class` خاصية صريحة في Rust تُضاف إلى الغلاف (وفي Vue يتسرّب `attrs.class` إلى الموضع نفسه)؛ وتمرير `style` الخام المتقاعد حلّ محلّه `max_width`.

```hikari tsx
import { HkAuthCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const three: CSSProperties = { display: "grid", gap: "16px", gridTemplateColumns: "repeat(3, minmax(0, 1fr))" };

export default () => (
  <div style={three}>
    <HkAuthCard title="Default" subtitle="28rem">
      <p>Body.</p>
    </HkAuthCard>
    <HkAuthCard title="Capped" subtitle="The sheet's own cap">
      <p>Body.</p>
    </HkAuthCard>
    <HkAuthCard title="Footer" subtitle="Rows share one left edge" v-slots={{ footer: () => <span>Terms</span> }}>
      <p>Body.</p>
    </HkAuthCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;grid-template-columns:repeat(3,minmax(0,1fr))",
        AuthCard {
            title: "Default".to_string(),
            subtitle: Some("28rem".to_string()),
            children: rsx! { p { "Body." } },
        }
        AuthCard {
            title: "Capped".to_string(),
            subtitle: Some("18rem via the property".to_string()),
            max_width: Some("18rem".to_string()),
            children: rsx! { p { "Body." } },
        }
        AuthCard {
            title: "Footer".to_string(),
            subtitle: Some("Rows share one left edge".to_string()),
            children: rsx! { p { "Body." } },
            footer: Some(rsx! { span { "Terms" } }),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `title` | `String` | — | ✓ |
| `subtitle` | `String` | `""` | — |
| `smoothHeight` | `Boolean` | `true` | — |

### Rust

**الخصائص** — `AuthCard`

| الخاصية | النوع | الافتراضي | الوصف |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Header title (Vue: `title`, required). |
| `subtitle` | `Option<String>` | `None` | Header subtitle; empty/absent renders no line. |
| `logo` | `Option<Element>` | `None` | Header logo slot (Vue: the `logo` slot), rendered before the title inside `.s-auth-header`. |
| `children` | `Element` | `(empty)` | Card body — Vue's default slot, rendered inside `.s-auth-form`. |
| `footer` | `Option<Element>` | `None` | The `footer` slot: one centered row per child under the card body. |
| `smooth_height` | `bool` | `true` | Vue: `smoothHeight` (default true). |
| `max_width` | `Option<String>` | `None` | Card cap: a preset name (`sm` / `md` / `lg`) or any CSS `max-width` value; unset keeps the sheet's own `28rem` fallback. |
| `class` | `String` | `""` | Host class, appended to the `.s-auth-card-height` wrapper (Vue falls `attrs.class` through to the root element). |

<!-- api:end -->

## إمكانية الوصول

- الترويسة عنوان البطاقة: فـ `title` يصير عنصر `h1`، فصفحة ببطاقة مصادقة واحدة لها عنوان أعلى واحد بالضبط. أما السطح الذي يملك `h1` بالفعل (صدَف له عنوان صفحته) فينال عنواناً ثانياً — فالبطاقة لا مقبض لمستوى العنوان.
- و`subtitle` عنصر `<p>` لا عنوان، ويُتخطّى كلياً حين يكون فارغاً، فالسلسلة الفارغة لا تترك فقرة فارغة في شجرة إمكانية الوصول أبداً.
- والبطاقة لا تضيف معلماً ولا دور ARIA خاصاً بها: التسمية والتجميع يأتيان من ما يضعه المضيف بالداخل. فغلّف المتن في `<form>` حقيقي لتنال دلالات النموذج؛ والتذييل `div` عادي صفوفه ما كتبه المضيف.
- فتحة الشعار تُرسم **قبل** `h1` في الترويسة نفسها، فيُقرأ شعار نصي قبل العنوان. وشعار `<img>` يحتاج إلى `alt` خاص به؛ والعلامة الزخرفية ينبغي أن تأخذ `alt=""` كي تُتخطّى.
- `--hk-auth-card-max-width` تغيّر العرض المرسوم وحده؛ ولا تضيف عقد إعادة تدفّق، والبطاقة لا تمرّر داخلياً أبداً — فتذييل طويل يجعل البطاقة أطول، لا قابلة للتمرير.
- غلاف الارتفاع السلس `div` عادي بانتقال. وقصّه أثناء القياس يدوم انتقالاً واحداً كحد أقصى (أو 450ms)، ولا يُطبَّق عند السكون أبداً، فلا يستطيع أن يخفي عنصراً مركَّزاً عن شجرة إمكانية الوصول أو عن المؤشر أطول من الحركة.

## المكوّنات ذات الصلة

- [AuthScreen](./auth-screen.md) — صدَف الصفحة الكاملة الذي يوسّط هذه البطاقة بين شريط ترويسة وتذييل امتثال.
- [AuthHandoff](./auth-handoff.md) — شاشات تسجيل الدخول بلا نموذج (إعادة توجيه، واكتمال، ونجاح، وفشل، وانتهاء).
- [AuthSubmitButton](./auth-submit-button.md) — عنصر الإرسال الذي ينتمي إلى متن البطاقة.
