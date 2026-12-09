---
title: صدَف المصادقة
icon: monitor
component:
  layer: layer3
  group: auth-identity
  order: 20
  vue: HkAuthScreen
---

# AuthScreen صدَف المصادقة

`HkAuthScreen` هو صدَف الصفحة لكل صفحة مصادقة في Celestia — تسجيل الدخول، والتسجيل، وتفويض OAuth. وهو ثلاثة صفوف flex مرصوصة: شريط ترويسة، ومسرح يحمل بطاقة المصادقة، وتذييل يحمل أسطر الامتثال. والمسرح الصف المرن الوحيد، فالتوسيط الرأسي بنيوي: أيّاً كان ما تنمو إليه الترويسة والتذييل، تجلس البطاقة في وسط ما يبقى.

- استعمله حين يكون السطح صفحة كاملة لا لوحاً: فهو يشغل `min-height: 100dvh` ويملك هندسة الترويسة/التذييل التي يجب ألا تملكها بطاقة نموذج.
- عقد التوسيط هو سبب وجود الصدَف. فقد انحرف المضيفون (فتطبيق يثبّت البطاقة أعلى بهامش `2rem auto 0`، وآخر يستنبط صيغة `calc(100dvh - footer - strip)` من زخرفته هو)؛ فالهندسة الموحّدة للعائلة تعيش هنا بدل ذلك.
- والمسرح لا يحدّ عرض أبنائه أبداً — فالبطاقة تحمل حدّها الخاص (`--hk-auth-card-max-width`، انظر [AuthCard](./auth-card.md)). والصدَف الذي يضيّق مسرحه طفله كان سيُشعّب ذلك العقد.
- هذا المكوّن **خاص بـ Vue**. فلا نظير `AuthScreen` في crate الـ Rust، فصفحة تسجيل دخول مرسومة بـ Rust تبني الصفوف الثلاثة بنفسها.

## الاستيراد

```tsx
import { HkAuthScreen, type HkAuthScreenComplianceEntry } from "@celestia-island/hikari";
```

`HkAuthScreen` له خاصيتان وثلاث فتحات، وكلها اختيارية — فـ `<HkAuthScreen />` الفارغ مسرح موسّط صالح بلا ترويسة وبلا تذييل.

## الصفوف الثلاثة، ومتى يُرسم الصف

تُقرَّر الصفوف كلٌّ على حدة:

- `div.hk-auth-screen-header` يُرسم **فقط** حين تُعطى فتحة `header`. وهو شريط كامل العرض عادي: صف العلامة، ومنتقي اللغة، وأي شيء يضعه المضيف هناك.
- `main.hk-auth-screen-stage` يُرسم دائماً. وهو الصف الأوسط المرن (`flex: 1 1 auto`) بـ `align-items: center` و`justify-content: center`، وبحشو `var(--space-24, 1.5rem)`، ويحمل الفتحة الافتراضية.
- `div.hk-auth-screen-footer` يُرسم حين تُعطى فتحة `footer` **أو** يكون لـ `compliance` مداخل. ويأتي محتوى فتحة التذييل أولاً، ثم كتلة الامتثال.

وذلك الشرط الأخير هو الجدير بالمعرفة: فأسطر الامتثال وحدها كافية لإنتاج تذييل، وفتحة تذييل وحدها تنتج واحداً أيضاً. وبلا أي منهما لا يوجد عنصر تذييل إطلاقاً — لا شريط فارغ بحشو في أسفل مساحة العرض.

```hikari tsx
import { HkAuthCard, HkAuthScreen } from "@celestia-island/hikari";

export default () => (
  <div style={{ height: "420px", overflow: "hidden", border: "1px solid var(--border-faint, #e5e5e5)", borderRadius: "8px" }}>
    <HkAuthScreen
      v-slots={{
        header: () => <div style={{ padding: "12px 16px", fontWeight: "700" }}>Celestia</div>,
        default: () => (
          <HkAuthCard title="Sign in" subtitle="Continue to your workspace">
            <p>The stage centres whatever the card is.</p>
          </HkAuthCard>
        ),
      }}
    />
  </div>
);
```

يحيط المثال الصدَف بصندوق، لأن الورقة تشغل `min-height: 100dvh` على الجذر: ففي مسرح مستندي كان الصدَف سيأخذ منطقة المعاينة كلها بدل أن يجلس فيها. والمستهلك الوحيد في الشجرة، [AuthHandoff](./auth-handoff.md)، يستخدمه على العكس — بلا صندوق، كالصفحة كلها — وهو الاستخدام المقصود. و`min-height` هو سبب عمل المثال المحاط بصندوق على أي حال: فالجذر ينمو إلى الحاوية بدل أن يهرب منها، فالمضيف الذي يركّب الصدَف داخل لوحة محدودة ينال صدَفاً بطول اللوحة بالضبط، لا غلافاً بحجم صفحة.

## تذييل الامتثال

`compliance` قائمة مداخل `{ title, url? }` — رقم تسجيل ICP، أو تسجيل أمن عام، أو اسم نظام. وكل مدخل يُرسم سطراً واحداً من نص باهت بحجم `0.75rem`، موسّطاً، في عموده الخاص، فلا يلتفّ رقم تسجيل في منتصف تسلسله.

والمدخل الذي له `url` يُرسم `<a>` يفتح في تبويب جديد بـ `rel="noopener noreferrer"`؛ والذي بلا `url` يُرسم `<span>`. والقائمة كلها `nav.hk-auth-screen-compliance`، واسمها الميسَّر من `complianceAriaLabel` — ويبقى المعلَم بلا تسمية حين لا تُضبط الخاصية، وذلك متعمّد (فـ `nav` من روابط التسجيل يوصف نفسه) وهو الشيء الوحيد الذي ينبغي أن يمرّره مضيف قارئ الشاشة الذي له صياغة مترجمة خاصة.

والنشر يستمد القيم من تهيئته الخاصة؛ فـ hikari يرسم ما يُعطاه ولا يتحقّق من شيء.

```hikari tsx
import { HkAuthScreen, type HkAuthScreenComplianceEntry } from "@celestia-island/hikari";

const filings: HkAuthScreenComplianceEntry[] = [
  { title: "Example ICP filing 12345-1", url: "https://example.com/registry" },
  { title: "Example public-security filing 67890" },
];

export default () => (
  <div style={{ height: "300px", overflow: "hidden", border: "1px solid var(--border-faint, #e5e5e5)", borderRadius: "8px" }}>
    <HkAuthScreen complianceAriaLabel="Filings" compliance={filings}>
      <p>Stage content sits between the two strips.</p>
    </HkAuthScreen>
  </div>
);
```

## تركيب صفحة تسجيل دخول

صفحة مصادقة كاملة هي الصدَف زائد [AuthCard](./auth-card.md) في المسرح زائد ما يريد المضيف من زخرفة في الشريطين. وفتحة التذييل هي حيث يذهب رابط "هل تحتاج حساباً؟" أو منتقي اللغة، فوق التسجيلات.

وهناك نتيجتان لنموذج flex:

- ارتفاع المسرح هو "الباقي"، فبطاقة طويلة جداً تجعل الصفحة تمرّر بدل أن تضغط البطاقة — فلا حاوية تمرير خاصة بالصدَف؛
- و`100dvh` (لا `100vh`) يمنع زخرفة متصفح الهاتف من قصّ التذييل، فيتبع الصدَف مساحة العرض المرئية حين ينطوي شريط العنوان.

```hikari tsx
import { HkAuthCard, HkAuthScreen, HkButton, HkInput } from "@celestia-island/hikari";

export default () => (
  <div style={{ height: "420px", overflow: "hidden", border: "1px solid var(--border-faint, #e5e5e5)", borderRadius: "8px" }}>
    <HkAuthScreen
      v-slots={{
        header: () => <div style={{ padding: "12px 16px", fontWeight: "700" }}>Celestia</div>,
        default: () => (
          <HkAuthCard
            title="Sign in"
            subtitle="Continue to your workspace"
            v-slots={{ footer: () => <a href="#register">Need an account?</a> }}
          >
            <div style={{ display: "grid", gap: "12px" }}>
              <HkInput label="Email" type="email" placeholder="you@example.com" />
              <HkButton variant="primary" block>Continue</HkButton>
            </div>
          </HkAuthCard>
        ),
        footer: () => <span style={{ opacity: "0.7" }}>Example deployment</span>,
      }}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**الخصائص**

| الاسم | النوع | الافتراضي | مطلوب |
| --- | --- | --- | --- |
| `compliance` | `Array as PropType<HkAuthScreenComplianceEntry[]>` | `() => []` | — |
| `complianceAriaLabel` | `String` | `undefined` | — |

<!-- api:end -->

## إمكانية الوصول

- المسرح عنصر `<main>` حقيقي، فالصفحة التي صدَفها الجذر تنال معلَم `main` مجاناً. وتركيب صدَفين في صفحة واحدة ينتج معلَمَي `main`، وهذا ما لا ينبغي أن تحدثه أي صفحة — صدَف واحد لكل مستند.
- شريط الترويسة `<header>` والتذييل `<footer>`: وفي المستوى الأعلى من المستند يُقابلان معلَمَي `banner` و`contentinfo`. وتعشيش الصدَف داخل مقال أو قسم يقيّدهما بدلاً من ذلك، فأبقِ الصدَف خارج أي منطقة معلَم أخرى.
- كتلة الامتثال `nav` بلا اسم ما لم تُمرَّر `complianceAriaLabel`. والصفحة التي فيها عدة معالم `nav` (التسجيلات زائد قائمة ترويسة) ينبغي أن تسمّي هذا كي تستطيع قفزة المعلَم التمييز بينها.
- روابط التسجيل مرتكزات عادية تفتح تبويباً جديداً. ولا شيء يعلن التبويب الجديد في نص الرابط — فـ `rel="noopener noreferrer"` عقد أمني، لا تلميح. وإن كانت الصياغة تهمّ، ضعها في `title` ("opens the registry in a new tab").
- التذييل كله مرسوم بـ `color-mix(in srgb, rgb(var(--color-text)) 55%, transparent)` — حبر باهت، لا رمز حبر ضعيف مخصص. وفي صفحة خلفيتها نفسها طلية مصبوغة، يكون ذلك أهدأ نص على الشاشة — فافحص التباين إن كانت التسجيلات شيئاً يجب على الزائر قراءته.
- الصدَف لا يضيف إدارة تركيز ولا معالجة لوحة مفاتيح: فترتيب التركيز هو ببساطة ترتيب قراءة الصفوف الثلاثة، وهو كذلك الترتيب المرئي.

## المكوّنات ذات الصلة

- [AuthCard](./auth-card.md) — البطاقة التي تنتمي إلى المسرح.
- [AuthHandoff](./auth-handoff.md) — شاشات تسجيل الدخول بلا نموذج، وهي تركّب هذا الصدَف بالفعل.
- [CornerText](./corner-text.md) — مسار النص الهادئ نفسه لزاوية ترويسة أو تذييل في صفحة داخل التطبيق.
